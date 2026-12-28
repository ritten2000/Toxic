import {
  BufferAttribute, CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, SRGBColorSpace, Vector2, Vector3, Vector4,
  type BufferGeometry, type IUniform, type Material, type Matrix4, type Mesh, type Texture,
} from 'three';
import { AssetManager } from '../core/AssetManager.ts';
import { BOARD_GLSL, sponsorBoards } from '../track/SponsorBoards.ts';
import { createCarbonMaterial } from '../shaders/CarbonFiber.ts';
import { DARK_TINT_LIFT, LIVERIES, type Art, type ArtPanel, type CoatName, type Livery } from './Liveries.ts';

const COATS: readonly CoatName[] = ['body', 'secondary', 'accent', 'detail'];
/** Canvas ink per coat: one colour channel each, black for the body. The shader turns ink into paint. */
const INK: Readonly<Record<CoatName, string>> = { body: '#000', secondary: '#f00', accent: '#0f0', detail: '#00f' };

/** Index order of the aPanel vertex attribute. The first three have artwork. */
export const PANELS = ['chassis', 'engineCover', 'sidepods', 'wings', 'endplates', 'mirrors', 'halo'] as const;
type Panel = (typeof PANELS)[number];

/** Extent of each art panel in metres: z range, height range, range of distance from the centre line. */
const BOUNDS: Readonly<Record<ArtPanel, readonly [number, number, number, number, number, number]>> = {
  chassis: [-2.2, 2.95, 0.02, 0.72, -0.02, 0.4],
  engineCover: [-2.2, -0.2, 0.25, 1.02, -0.01, 0.2],
  sidepods: [-1.8, 0.75, 0.02, 0.68, 0.05, 0.83],
};
const ART_PANELS: readonly ArtPanel[] = ['chassis', 'engineCover', 'sidepods'];
const MAP_WIDTH = 1024;

/**
 * Metal flakes: small tiles, each lying at its own angle under the smooth clear coat. The tiles grow with the distance so
 * that they never fall below a pixel, which would shimmer, and fade once they would look coarse.
 */
const FLAKE_GLSL = /* glsl */ `
  uniform float uFlake[4];
  vec4 flakeTile(vec3 p, float size) {
    vec3 q = fract(floor(p / size) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yxz + 33.33);
    vec4 r = fract((q.xxyz + q.yzzx) * q.zyxy);
    return vec4(r.xyz * 2.0 - 1.0, r.w);
  }
  /** xyz tilt of the flake, w its random rank. */
  vec4 flakes(vec3 p, float pixel) {
    float level = log2(max(pixel * 0.75 / 0.0008, 1.0));
    float size = 0.0008 * exp2(floor(level));
    return mix(flakeTile(p, size), flakeTile(p, size * 2.0), smoothstep(0.3, 0.7, fract(level)));
  }`;
const ROW = 256;

/** Car paint. Changing livery repaints one canvas and sets uniforms; no mesh or shader is rebuilt. */
export class LiverySystem {
  readonly paint = new MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.05 });
  readonly helmet = new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  readonly helmetTrim = new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  readonly suit = new MeshStandardMaterial({ roughness: 0.9 });
  /** Cells of the board atlas on the car, -1 for none: sidepods and rear wing, engine cover. */
  readonly sponsors = new Vector2(-1, -1);
  readonly numberMaterial: MeshPhysicalMaterial;
  readonly carbon = createCarbonMaterial();
  readonly rim: MeshPhysicalMaterial;
  readonly spokes: MeshStandardMaterial;
  /** Halo tubes: carbon or painted, depending on the livery. */
  readonly halo: Mesh<BufferGeometry, Material | Material[]>[] = [];
  private readonly tints = COATS.map(() => new Color());
  private readonly finishes = COATS.map(() => new Vector4());
  private readonly flakes = new Float32Array(COATS.length);
  private readonly panelCoats = new Float32Array(PANELS.length);
  private readonly pattern: IUniform<number> = { value: -1 };
  private readonly art: HTMLCanvasElement;
  private readonly artPen: CanvasRenderingContext2D;
  private readonly artTexture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;
  private readonly numberTexture: CanvasTexture;

  constructor(brushed: Texture) {
    let canvas: HTMLCanvasElement;
    [canvas, this.pen] = AssetManager.canvas(256, 256);
    this.numberTexture = new CanvasTexture(canvas);
    this.numberTexture.colorSpace = SRGBColorSpace;
    this.numberTexture.anisotropy = 8;
    this.numberMaterial = new MeshPhysicalMaterial({
      map: this.numberTexture, transparent: true, roughness: 0.35, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    this.rim = new MeshPhysicalMaterial({ roughness: 0.34, metalness: 0.85, normalMap: brushed, clearcoat: 0.4, side: DoubleSide });
    this.spokes = new MeshStandardMaterial({ roughness: 0.3, metalness: 0.95, normalMap: brushed });

    [this.art, this.artPen] = AssetManager.canvas(MAP_WIDTH, ROW * ART_PANELS.length * 2);
    this.artTexture = new CanvasTexture(this.art);
    this.artTexture.colorSpace = NoColorSpace;
    this.artTexture.flipY = false;
    this.artTexture.anisotropy = 8;

    const uniforms = {
      uTint: { value: this.tints }, uFinish: { value: this.finishes }, uFlake: { value: this.flakes }, uPanelCoat: { value: this.panelCoats }, uPattern: this.pattern,
      uArt: { value: this.artTexture }, uSponsors: { value: this.sponsors }, uBoards: { value: sponsorBoards().texture },
      uBounds: { value: ART_PANELS.map((p) => new Vector4(...(BOUNDS[p].slice(0, 4) as [number, number, number, number]))) },
      uAcross: { value: ART_PANELS.map((p) => new Vector4(BOUNDS[p][4], BOUNDS[p][5], 0, 0)) },
    };
    this.paint.name = 'Paint';
    this.paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aCar;\nattribute float aPanel;\nvarying vec3 vCar;\nvarying float vUp;\nflat varying float vPanel;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = aCar;\nvUp = normal.y;\nvPanel = aPanel;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          varying vec3 vCar;
          varying float vUp;
          flat varying float vPanel;
          uniform vec3 uTint[4];
          /** roughness, metalness, clearcoat, clearcoat roughness */
          uniform vec4 uFinish[4];
          uniform float uPanelCoat[${PANELS.length}];
          uniform vec4 uBounds[3], uAcross[3];
          uniform sampler2D uArt;
          uniform float uPattern;
          uniform vec2 uSponsors;
          ${BOARD_GLSL}
          /** Sticker colour, and how much of the paint it covers. */
          vec4 sticker(float panel) {
            vec3 dx = dFdx(vCar), dy = dFdy(vCar);
            float side = vCar.x > 0.0 ? -1.0 : 1.0;
            float cell = -1.0;
            // Centre in car space, then the directions of reading and of up, one over the size of the sticker.
            vec3 at = vec3(0.0), along = vec3(0.0), up = vec3(0.0);
            if (panel == 2.0) {
              if (vUp < 0.68 && abs(vCar.x) > 0.25) cell = uSponsors.x;
              at.yz = vec2(0.395, -0.12);
              along.z = side / 1.12;
              up.y = 1.0 / 0.28;
            } else if (panel == 1.0) {
              if (vUp < 0.8) cell = uSponsors.y;
              at.yz = vec2(0.655, -0.98);
              along.z = side / 0.72;
              up.y = 1.0 / 0.18;
            } else if (panel == 4.0) {
              if (vCar.z < -1.8 && abs(vCar.x) > 0.499) cell = uSponsors.x;
              at.yz = vec2(0.865, -2.12);
              along.z = side / 0.5;
              up.y = 1.0 / 0.125;
            } else if (panel == 3.0) {
              if (vCar.z < -2.0 && vUp < 0.0) cell = uSponsors.x;
              at.y = 0.928;
              along.x = -1.0 / 0.52;
              up.y = 1.0 / 0.105;
            }
            vec3 p = vCar - at;
            vec2 q = vec2(dot(p, along), dot(p, up));
            vec4 slope = vec4(dot(dx, along), dot(dx, up), dot(dy, along), dot(dy, up));
            // The ends lean like the rest of the graphics.
            vec2 rim = abs(vec2(q.x - q.y * 0.05, q.y)) - vec2(0.47, 0.5);
            vec2 soft = max(abs(slope.xy) + abs(slope.zw), 1e-5);
            vec2 cover = 1.0 - smoothstep(-0.5 * soft, 0.5 * soft, rim);
            return vec4(boardColour(max(cell, 0.0), q + 0.5, slope), cell < -0.5 ? 0.0 : cover.x * cover.y);
          }
          ${FLAKE_GLSL}
          // Anti-aliased "d < 0" mask.
          float inside(float d) { return 1.0 - smoothstep(-0.5, 0.5, d / max(fwidth(d), 1e-5)); }
          float band(float d, float halfWidth) { return inside(abs(d) - halfWidth); }`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          // Share of secondary, accent and detail; the rest is body colour.
          vec3 share = vec3(0.0);
          {
            // Car space: x left, y up, z forward, metres.
            float ax = abs(vCar.x);
            int panel = int(vPanel + 0.5);
            // Sampled for every panel, so that the texture derivatives stay defined.
            int row = min(panel, 2);
            vec4 bounds = uBounds[row];
            float along = (vCar.z - bounds.x) / (bounds.y - bounds.x);
            vec2 height = clamp(vec2(vCar.y - bounds.z, ax - uAcross[row].x) / vec2(bounds.w - bounds.z, uAcross[row].y - uAcross[row].x), 0.01, 0.99);
            vec3 side = texture2D(uArt, vec2(along, (float(row * 2) + height.x) / 6.0)).rgb;
            vec3 top = texture2D(uArt, vec2(along, (float(row * 2 + 1) + height.y) / 6.0)).rgb;
            if (uPattern < -0.5) {
              if (panel < 3) share = mix(side, top, smoothstep(0.6, 0.78, vUp));
              else {
                float coat = uPanelCoat[panel];
                share = vec3(coat > 0.5 && coat < 1.5, coat > 1.5 && coat < 2.5, coat > 2.5);
              }
            } else {
              float second = 0.0, accent = 0.0;
              if (uPattern < 0.5) {
                float w = 0.075 + 0.02 * vCar.z;
                second = band(vCar.x, w);
                accent = band(ax - w - 0.022, 0.011);
              } else if (uPattern < 1.5) {
                float d = vCar.z + 0.3 + (vCar.y - 0.4) * 1.5 - ax * 0.35;
                second = inside(d);
                accent = band(d - 0.07, 0.03) + band(vCar.z - 2.42 + ax * 0.8, 0.05);
              } else if (uPattern < 2.5) {
                float d = vCar.y - 0.3 - 0.05 * sin(vCar.z * 1.6 + 0.6);
                second = inside(d);
                accent = band(d - 0.022, 0.01) + inside(2.7 - vCar.z);
              } else if (uPattern < 3.5) {
                float d = vCar.z + ax * 1.35;
                second = inside(d + 0.55) + band(d - 2.62, 0.06);
                accent = band(d + 0.42, 0.05) + band(d + 0.24, 0.025) + band(d - 2.45, 0.045);
              } else {
                float d = vCar.z + 0.85 + vCar.y * 0.6;
                second = inside(d);
                accent = band(d - 0.05, 0.02) + band(d - 0.13, 0.012) + band(ax - 0.05, 0.012) * inside(1.0 - vCar.z);
              }
              accent = saturate(accent);
              share = vec3(saturate(second) * (1.0 - accent), accent, 0.0);
            }
          }
          float bodyShare = saturate(1.0 - share.r - share.g - share.b);
          diffuseColor.rgb = uTint[0] * bodyShare + uTint[1] * share.r + uTint[2] * share.g + uTint[3] * share.b;
          vec4 finish = uFinish[0] * bodyShare + uFinish[1] * share.r + uFinish[2] * share.g + uFinish[3] * share.b;
          float pixel = length(fwidth(vCar));
          float flakeAmount = (uFlake[0] * bodyShare + uFlake[1] * share.r + uFlake[2] * share.g + uFlake[3] * share.b) * (1.0 - smoothstep(0.0015, 0.009, pixel));
          vec4 flake = flakes(vCar, pixel);
          vec4 sponsor = sticker(floor(vPanel + 0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, sponsor.rgb, sponsor.a);
          finish = mix(finish, vec4(0.42, 0.0, 0.7, 0.08), sponsor.a);
          flakeAmount *= 1.0 - sponsor.a;`)
        // Only the base coat is grainy; the clear coat keeps the smooth normal.
        .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
          vec3 smoothNormal = normal;
          vec3 flakeTilt = mat3(viewMatrix) * flake.xyz;
          normal = normalize(normal + flakeTilt * 0.1 * flakeAmount);
          // Flip-flop: flakes lie flat, so the colour is light seen straight on and deep at a glancing angle.
          float facing = saturate(dot(smoothNormal, normalize(vViewPosition)));
          diffuseColor.rgb *= mix(1.0, mix(0.6, 1.15, facing * facing) * (0.94 + 0.12 * flake.w), flakeAmount);`)
        .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            // The few flakes that happen to mirror the sun flash up.
            vec3 halfway = normalize(directionalLights[0].direction + normalize(vViewPosition));
            float glint = pow(saturate(dot(normalize(smoothNormal + flakeTilt * 0.42), halfway)), 420.0) * step(0.35, flake.w);
            reflectedLight.directSpecular += directLight.color * saturate(dot(smoothNormal, directionalLights[0].direction)) * mix(vec3(1.0), diffuseColor.rgb, 0.5) * glint * flakeAmount * 2.2;
          #endif`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = finish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = finish.y;')
        .replace('#include <lights_physical_fragment>', /* glsl */ `#include <lights_physical_fragment>
          material.clearcoat = saturate(finish.z);
          material.clearcoatRoughness = min(max(finish.w, 0.0525) + geometryRoughness, 1.0);`)
        // Shut lines and undersides see less sky than the top surfaces.
        .replace('#include <aomap_fragment>', /* glsl */ `
          float bodyOcclusion = mix(0.45, 1.0, smoothstep(0.02, 0.42, vCar.y));
          reflectedLight.indirectDiffuse *= bodyOcclusion;
          reflectedLight.indirectSpecular *= mix(bodyOcclusion, 1.0, 0.4);`);
    };
    this.apply(LIVERIES.nordicSlate);
  }

  apply(livery: Livery): void {
    COATS.forEach((name, i) => {
      const c = livery.coats[name];
      const tint = this.tints[i]!.set(c.color);
      if (livery.pattern === undefined) tint.multiplyScalar(DARK_TINT_LIFT / (1 + (DARK_TINT_LIFT - 1) * Math.max(tint.r, tint.g, tint.b)));
      this.flakes[i] = c.flake ?? c.metalness;
      this.finishes[i]!.set(c.roughness, c.metalness, c.clearcoat, c.clearcoatRoughness);
    });
    PANELS.forEach((name, i) => {
      const coat = livery.panels[name];
      this.panelCoats[i] = coat === 'carbon' ? 0 : COATS.indexOf(coat);
    });
    this.pattern.value = livery.pattern ?? -1;
    if (livery.pattern === undefined) this.drawArt(livery);
    for (const mesh of this.halo) mesh.material = livery.panels.halo === 'carbon' ? this.carbon : this.paint;
    this.carbon.color.set(livery.carbon.color);
    this.carbon.roughness = livery.carbon.roughness;
    this.rim.color.set(livery.rims.color);
    this.spokes.color.set(livery.rims.spokes);
    this.helmet.color.set(livery.helmet);
    this.helmetTrim.color.set(livery.coats.accent.color);
    this.suit.color.set(livery.coats.secondary.color);
    // A black suit would be lost in the dark cockpit.
    const { r, g: green, b } = this.suit.color;
    if (Math.max(r, green, b) < 0.12) this.suit.color.set(0xb9bdc2);

    const g = this.pen;
    g.clearRect(0, 0, 256, 256);
    g.font = 'italic 800 190px "Helvetica Neue", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 20;
    g.strokeStyle = livery.numberInk.outline;
    g.fillStyle = livery.numberInk.fill;
    g.strokeText(String(livery.number), 124, 138, 230);
    g.fillText(String(livery.number), 124, 138, 230);
    this.numberTexture.needsUpdate = true;
  }

  /** Two rows per panel, side view then top view, each scaled to the panel's own extent. */
  private drawArt(livery: Livery): void {
    const g = this.artPen;
    ART_PANELS.forEach((panel, p) => {
      const [z0, z1, y0, y1, x0, x1] = BOUNDS[panel];
      for (const [v, view] of (['side', 'top'] as const).entries()) {
        const lo = view === 'side' ? y0 : x0;
        const hi = view === 'side' ? y1 : x1;
        const top = (p * 2 + v) * ROW;
        g.save();
        g.beginPath();
        g.rect(0, top, MAP_WIDTH, ROW);
        g.clip();
        g.fillStyle = INK[livery.panels[panel]];
        g.fillRect(0, top, MAP_WIDTH, ROW);
        // From here on the pen works in metres, so stripe widths are true to scale.
        const sx = MAP_WIDTH / (z1 - z0);
        const sy = ROW / (hi - lo);
        g.transform(sx, 0, 0, sy, -z0 * sx, top - lo * sy);
        for (const a of livery.art) if (a.panel === panel && a.view === view) LiverySystem.drawShape(g, a, z0, z1, lo, hi);
        g.restore();
      }
    });
    this.artTexture.needsUpdate = true;
  }

  private static drawShape(g: CanvasRenderingContext2D, a: Art, z0: number, z1: number, lo: number, hi: number): void {
    const p = a.points;
    g.beginPath();
    g.moveTo(p[0]![0], p[0]![1]);
    // Catmull-Rom through the points, as Bezier segments.
    for (let i = 0; i < p.length - 1; i++) {
      const before = p[Math.max(0, i - 1)]!;
      const from = p[i]!;
      const to = p[i + 1]!;
      const after = p[Math.min(p.length - 1, i + 2)]!;
      g.bezierCurveTo(
        from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6,
        to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6, to[0], to[1]);
    }
    if (a.width) {
      g.strokeStyle = INK[a.coat];
      g.lineWidth = a.width;
      g.stroke();
    }
    if (a.fill) {
      const first = p[0]!;
      const last = p[p.length - 1]!;
      if (a.fill === 'above' || a.fill === 'below') {
        const edge = a.fill === 'above' ? hi : lo;
        g.lineTo(last[0], edge);
        g.lineTo(first[0], edge);
      } else {
        const edge = a.fill === 'ahead' ? z1 : z0;
        g.lineTo(edge, last[1]);
        g.lineTo(edge, first[1]);
      }
      g.closePath();
      g.fillStyle = INK[a.coat];
      g.fill();
    }
  }

  /** Stores the car-space position and panel of every vertex; `toCar` maps mesh-local to car space at rest. */
  static bake(geometry: BufferGeometry, toCar: Matrix4, node: string): void {
    const p = geometry.attributes.position!;
    const car = new Float32Array(p.count * 3);
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(toCar).toArray(car, i * 3);
    geometry.setAttribute('aCar', new BufferAttribute(car, 3));

    const byNode: Record<string, Panel> = {
      EngineCover: 'engineCover', Sidepods: 'sidepods', FrontWing: 'wings', RearWing: 'endplates', RearWing_DRS_Flap: 'wings', Mirrors: 'mirrors', Halo: 'halo',
    };
    const panel = PANELS.indexOf(byNode[node] ?? 'chassis');
    const ids = new Float32Array(p.count).fill(panel);
    if (node === 'FrontWing' && geometry.index) {
      // Flaps and endplates share a mesh. Endplate triangles lie entirely in the outer plane, flap triangles never do.
      const index = geometry.index;
      const flap = new Uint8Array(p.count);
      for (let i = 0; i < index.count; i += 3) {
        const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
        if (corners.some((c) => Math.abs(car[c * 3]!) < 0.94)) for (const c of corners) flap[c] = 1;
      }
      for (let i = 0; i < p.count; i++) if (!flap[i]) ids[i] = PANELS.indexOf('endplates');
    }
    geometry.setAttribute('aPanel', new BufferAttribute(ids, 1));
  }
}
