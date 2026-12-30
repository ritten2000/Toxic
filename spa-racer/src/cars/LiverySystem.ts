import {
  BufferAttribute, Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, SRGBColorSpace, Vector3, Vector4,
  type BufferGeometry, type IUniform, type Material, type Matrix4, type Mesh, type Texture,
} from 'three';
import { Picture } from '../core/Picture.ts';
import { AssetManager } from '../core/AssetManager.ts';
import { BRAND_RED, Decals } from './Decals.ts';
import { HelmetArt } from './HelmetArt.ts';
import { OCCLUSION_GLSL } from './Occlusion.ts';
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
  readonly helmetArt: MeshPhysicalMaterial;
  /** Sponsors and the driver's name, painted into the coat. */
  readonly decals = new Decals();
  private readonly filled = new Vector3();
  private readonly headgear = new HelmetArt();
  private current: Livery = LIVERIES.nordicSlate;
  private number = 0;
  private name = '';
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
  /** How far the paint has worn off the edges, 0..1. */
  private readonly worn: IUniform<number> = { value: 0 };
  private readonly art: HTMLCanvasElement;
  private readonly artPen: CanvasRenderingContext2D;
  private readonly artTexture: Picture;
  private readonly pen: CanvasRenderingContext2D;
  private readonly numberTexture: Picture;

  constructor(brushed: Texture) {
    let canvas: HTMLCanvasElement;
    [canvas, this.pen] = AssetManager.canvas(256, 256);
    this.numberTexture = new Picture(canvas, SRGBColorSpace, 8);
    this.numberMaterial = new MeshPhysicalMaterial({
      map: this.numberTexture, transparent: true, roughness: 0.35, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    this.helmetArt = new MeshPhysicalMaterial({ map: this.headgear.texture, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
    this.rim = new MeshPhysicalMaterial({ roughness: 0.34, metalness: 0.85, normalMap: brushed, clearcoat: 0.4, side: DoubleSide });
    this.spokes = new MeshStandardMaterial({ roughness: 0.3, metalness: 0.95, normalMap: brushed });

    [this.art, this.artPen] = AssetManager.canvas(MAP_WIDTH, ROW * ART_PANELS.length * 2);
    this.artTexture = new Picture(this.art, NoColorSpace, 8, false);

    const uniforms = {
      uTint: { value: this.tints }, uFinish: { value: this.finishes }, uFlake: { value: this.flakes }, uPanelCoat: { value: this.panelCoats }, uPattern: this.pattern, uWorn: this.worn,
      uArt: { value: this.artTexture }, uDecals: { value: this.decals.texture }, uFilled: { value: this.filled }, uOwn: { value: this.decals.accents }, uRed: { value: new Color(BRAND_RED) },
      uBounds: { value: ART_PANELS.map((p) => new Vector4(...(BOUNDS[p].slice(0, 4) as [number, number, number, number]))) },
      uAcross: { value: ART_PANELS.map((p) => new Vector4(BOUNDS[p][4], BOUNDS[p][5], 0, 0)) },
    };
    this.paint.name = 'Paint';
    this.paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aCar;\nattribute float aPanel;\nvarying vec3 vCar;\nvarying float vUp;\nflat varying float vPanel;\n' + OCCLUSION_GLSL.vertexHead)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = aCar;\nvUp = normal.y;\nvPanel = aPanel;\n' + OCCLUSION_GLSL.vertexBody);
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
          uniform float uPattern, uWorn;
          float chipHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float chips(vec3 p) {
            vec3 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            vec2 o = vec2(0.0, 1.0);
            return mix(
              mix(mix(chipHash(i), chipHash(i + o.yxx), f.x), mix(chipHash(i + o.xyx), chipHash(i + o.yyx), f.x), f.y),
              mix(mix(chipHash(i + o.xxy), chipHash(i + o.yxy), f.x), mix(chipHash(i + o.xyy), chipHash(i + o.yyy), f.x), f.y), f.z);
          }
          uniform sampler2D uDecals;
          uniform vec3 uFilled;
          /** The brands' own colours, main and second. */
          uniform vec3 uOwn[2], uRed;
          /** Lettering at this point: x the contrasting ink, y the brand's own colour, z red, w which of the two brands. */
          vec4 decal(float panel) {
            vec3 dx = dFdx(vCar), dy = dFdy(vCar);
            float side = vCar.x > 0.0 ? -1.0 : 1.0;
            float row = -1.0;
            // Position on the logo and its derivatives; the logo is 1 wide and 1 high around the origin.
            vec2 q = vec2(0.0);
            vec4 slope = vec4(1.0);
            if (panel == 2.0) {
              // Follows the pod: lower and smaller towards the tail, like the air along it.
              if (vUp < 0.72 && abs(vCar.x) > 0.25) row = 0.0;
              float z = vCar.z + 0.2;
              float size = 1.0 + 0.2 * z;
              float fall = 0.075;
              q = vec2(side * z / 1.14, (vCar.y - 0.392 - fall * z) / (0.285 * size));
              slope = vec4(side * dx.z / 1.14, (dx.y - fall * dx.z) / (0.285 * size), side * dy.z / 1.14, (dy.y - fall * dy.z) / (0.285 * size));
            } else if (panel == 1.0) {
              if (vUp < 0.8) row = 1.0;
              float z = vCar.z + 0.94;
              float fall = 0.2;
              q = vec2(side * z / 0.92, (vCar.y - 0.67 - fall * z) / 0.23);
              slope = vec4(side * dx.z / 0.92, (dx.y - fall * dx.z) / 0.23, side * dy.z / 0.92, (dy.y - fall * dy.z) / 0.23);
            } else if (panel == 4.0) {
              if (vCar.z < -1.8 && abs(vCar.x) > 0.499) row = 0.0;
              q = vec2(side * (vCar.z + 2.12) / 0.56, (vCar.y - 0.855) / 0.14);
              slope = vec4(side * dx.z / 0.56, dx.y / 0.14, side * dy.z / 0.56, dy.y / 0.14);
            } else if (panel == 3.0) {
              if (vCar.z < -2.0 && vUp < 0.0) row = 0.0;
              q = vec2(-vCar.x / 0.6, (vCar.y - 0.928) / 0.12);
              slope = vec4(-dx.x / 0.6, dx.y / 0.12, -dy.x / 0.6, dy.y / 0.12);
            } else if (panel == 0.0) {
              if (vUp < 0.6 && abs(vCar.x) > 0.08) row = 2.0;
              float z = vCar.z - 1.0;
              float fall = -0.07;
              q = vec2(side * z / 0.42, (vCar.y - 0.475 - fall * z) / 0.105);
              slope = vec4(side * dx.z / 0.42, (dx.y - fall * dx.z) / 0.105, side * dy.z / 0.42, (dy.y - fall * dy.z) / 0.105);
            }
            vec2 at = clamp(q + 0.5, 0.004, 0.996);
            vec2 size = vec2(1.0, 1.0 / 3.0);
            vec3 ink = textureGrad(uDecals, vec2(at.x, (2.0 - max(row, 0.0) + at.y) / 3.0), slope.xy * size, slope.zw * size).rgb;
            float there = row < -0.5 || abs(q.x) > 0.495 || abs(q.y) > 0.495 ? 0.0 : row < 0.5 ? uFilled.x : row < 1.5 ? uFilled.y : uFilled.z;
            return vec4(ink * there, row == 1.0 ? 1.0 : 0.0);
          }
          ${FLAKE_GLSL}
          // Anti-aliased "d < 0" mask.
          float inside(float d) { return 1.0 - smoothstep(-0.5, 0.5, d / max(fwidth(d), 1e-5)); }
          float band(float d, float halfWidth) { return inside(abs(d) - halfWidth); }
          ${OCCLUSION_GLSL.fragmentHead}
          /** Gap between two body parts, d metres away, with screws every so often along it. x gap, y its lit edge, z screw head, w slot of the screw. */
          vec4 joint(float d, float along, float pixel) {
            float wide = max(0.0013, pixel * 0.6);
            float gap = (1.0 - smoothstep(wide, wide + pixel, abs(d))) * min(1.0, 0.0034 / pixel);
            float edge = (1.0 - smoothstep(0.0, pixel + 0.0012, abs(d - wide - 0.0012))) * min(1.0, 0.0016 / pixel);
            vec2 screw = vec2(d + 0.0135, (fract(along / 0.085) - 0.5) * 0.085);
            float r = length(screw);
            float near = 1.0 - smoothstep(0.002, 0.005, pixel);
            float head = (1.0 - smoothstep(0.0042, 0.0042 + pixel, r)) * near;
            float slot = (1.0 - smoothstep(0.0012, 0.0012 + pixel, r)) * near + (1.0 - smoothstep(0.0, pixel + 0.0006, abs(r - 0.0048))) * near * 0.7;
            return vec4(gap, edge * (1.0 - gap), head, min(slot, 1.0));
          }
          /** The joints of the bodywork, by panel. */
          vec4 joints(float panel, float pixel) {
            float ax = abs(vCar.x);
            float along = vUp > 0.72 ? vCar.x + 0.0425 : vCar.y;
            vec4 all = vec4(0.0);
            if (panel == 0.0) {
              all = max(joint(vCar.z - 1.56, along, pixel), joint(vCar.z - 0.8, along, pixel));
              // Hatch over the pedals.
              if (vUp > 0.6) {
                vec2 q = abs(vec2(vCar.x, vCar.z - 1.17)) - vec2(0.115, 0.17);
                all = max(all, joint(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), q.x > q.y ? vCar.z : vCar.x, pixel));
              }
            } else if (panel == 1.0) {
              all = max(joint(vCar.z + 0.4, along, pixel), joint(vCar.z + 1.5 - 0.35 * (vCar.y - 0.5), along, pixel));
            } else if (panel == 2.0) {
              all = max(joint(vCar.z - 0.43, along, pixel), joint(vCar.z + 0.95 + 0.3 * (vCar.y - 0.3), along, pixel));
              if (vUp < 0.5 && vCar.z < 0.43) all = max(all, joint(vCar.y - 0.2 - 0.045 * vCar.z, vCar.z, pixel));
            } else if (panel == 4.0) {
              // Screws that hold the wing between its plates.
              if (vCar.z < -1.8 && vCar.y > 0.6) all.zw = joint(vCar.y - 0.795 - 0.12 * (vCar.z + 2.0), vCar.z, pixel).zw;
              else if (vCar.z > 1.8) all.zw = joint(vCar.y - 0.105, vCar.z, pixel).zw;
            }
            return all;
          }`)
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          // Share of secondary, accent and detail; the rest is body colour.
          vec3 share = vec3(0.0);
          // The same paint without pinstripes; lettering looks at this one, or the stripes would cut the letters.
          vec3 field = vec3(0.0);
          bool striped = false;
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
              striped = true;
              field = mix(uTint[0], uTint[1], saturate(second));
            }
          }
          float fine = length(fwidth(vCar));
          vec4 built = joints(floor(vPanel + 0.5), max(fine * 0.7, 0.0002));
          float bodyShare = saturate(1.0 - share.r - share.g - share.b);
          diffuseColor.rgb = uTint[0] * bodyShare + uTint[1] * share.r + uTint[2] * share.g + uTint[3] * share.b;
          vec4 finish = uFinish[0] * bodyShare + uFinish[1] * share.r + uFinish[2] * share.g + uFinish[3] * share.b;
          float pixel = length(fwidth(vCar));
          float flakeAmount = (uFlake[0] * bodyShare + uFlake[1] * share.r + uFlake[2] * share.g + uFlake[3] * share.b) * (1.0 - smoothstep(0.0015, 0.009, pixel));
          vec4 flake = flakes(vCar, pixel);
          vec4 mark = decal(floor(vPanel + 0.5));
          // Dark ink on light paint and the other way round, so a logo stays readable across a stripe.
          if (!striped) field = diffuseColor.rgb;
          float paintLight = dot(field, vec3(0.2126, 0.7152, 0.0722));
          vec3 ink = mix(vec3(0.84, 0.83, 0.79), vec3(0.012, 0.014, 0.018), smoothstep(0.16, 0.24, paintLight));
          vec3 own = mark.w > 0.5 ? uOwn[1] : uOwn[0];
          // A brand colour too close to the paint gives way to the ink.
          own = mix(ink, own, smoothstep(0.06, 0.2, distance(own, field)));
          // Judged by the whole livery, so that a word keeps one colour where the paint changes.
          vec3 red = mix(ink, uRed, smoothstep(0.1, 0.3, min(distance(uRed, uTint[0]), distance(uRed, uTint[1]))));
          float sum = mark.x + mark.y + mark.z;
          float cover = saturate(sum);
          diffuseColor.rgb = mix(diffuseColor.rgb, (ink * mark.x + own * mark.y + red * mark.z) / max(sum, 0.001), cover);
          // Under the same clear coat as the paint around it.
          finish = mix(finish, vec4(0.42, 0.0, max(finish.z, 0.6), min(finish.w, 0.12)), cover);
          flakeAmount *= 1.0 - cover;
          // Joints and screws lie in the paint.
          diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.5 + 0.03, vec3(1.0)), built.y * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.33, 0.34), built.z);
          finish = mix(finish, vec4(0.38, 0.9, 0.0, 0.3), built.z);
          float hollow = max(built.x, built.w);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006), hollow);
          finish = mix(finish, vec4(0.9, 0.0, 0.0, 0.5), hollow);
          flakeAmount *= 1.0 - max(built.z, hollow);
          if (uWorn > 0.01) {
            // Stones and barriers take the paint off low down, at the nose and along the wings first; scratches run with the car.
            float low = 1.0 - smoothstep(0.12, 0.52, vCar.y);
            float front = smoothstep(1.2, 2.6, vCar.z);
            float place = 0.16 + 0.26 * low + 0.2 * front + 0.12 * step(2.5, vPanel);
            float spots = 0.6 * chips(vCar * vec3(34.0, 34.0, 13.0)) + 0.4 * chips(vCar * vec3(95.0, 95.0, 30.0));
            float off = smoothstep(0.0, 0.05, spots - (1.0 - uWorn * place * 1.15));
            float dust = uWorn * (0.1 + 0.3 * low) * chips(vCar * 7.0);
            diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.16, 0.14, 0.12), dust), vec3(0.035, 0.037, 0.04), off);
            finish = mix(finish, vec4(0.62, 0.0, 0.1, 0.5), max(off, dust));
            flakeAmount *= 1.0 - off;
          }`)
        // Only the base coat is grainy; the clear coat keeps the smooth normal.
        .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
          vec3 smoothNormal = normal;
          vec3 flakeTilt = mat3(viewMatrix) * flake.xyz;
          normal = normalize(normal + flakeTilt * 0.045 * flakeAmount);
          // Flip-flop: flakes lie flat, so the colour is light seen straight on and deep at a glancing angle.
          float facing = saturate(dot(smoothNormal, normalize(vViewPosition)));
          diffuseColor.rgb *= mix(1.0, mix(0.6, 1.15, facing * facing) * (0.975 + 0.05 * flake.w), flakeAmount);`)
        .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            // The few flakes that happen to mirror the sun flash up.
            vec3 halfway = normalize(directionalLights[0].direction + normalize(vViewPosition));
            float glint = pow(saturate(dot(normalize(smoothNormal + flakeTilt * 0.42), halfway)), 420.0) * step(0.35, flake.w);
            reflectedLight.directSpecular += directLight.color * saturate(dot(smoothNormal, directionalLights[0].direction)) * mix(vec3(1.0), diffuseColor.rgb, 0.5) * glint * flakeAmount * 0.9;
          #endif`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = finish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = finish.y;')
        .replace('#include <lights_physical_fragment>', /* glsl */ `#include <lights_physical_fragment>
          material.clearcoat = saturate(finish.z);
          material.clearcoatRoughness = min(max(finish.w, 0.0525) + geometryRoughness, 1.0);`)
        .replace('#include <aomap_fragment>', OCCLUSION_GLSL.apply);
    };
    this.apply(LIVERIES.nordicSlate);
  }

  /** Race number and name of the driver; 0 keeps the number that belongs to the livery. */
  setDriver(number: number, name: string): void {
    this.number = number;
    this.name = name;
    this.decals.setName(name);
    this.filled.set(...this.decals.filled);
    this.drawNumber();
  }

  /** Brands as numbered in BRAND, -1 for none: sidepods and rear wing, engine cover. */
  setSponsors(main: number, second: number): void {
    this.decals.setSponsors(main, second);
    this.filled.set(...this.decals.filled);
  }

  /** 0 as new, 1 when the bodywork is at its end. */
  wear(amount: number): void {
    this.worn.value = amount;
  }

  apply(livery: Livery): void {
    this.current = livery;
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

    this.drawNumber();
  }

  private drawNumber(): void {
    const livery = this.current;
    const number = this.number || livery.number;
    this.headgear.draw(livery, number, this.name);
    const g = this.pen;
    g.clearRect(0, 0, 256, 256);
    g.font = 'italic 800 190px "Helvetica Neue", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 20;
    g.strokeStyle = livery.numberInk.outline;
    g.fillStyle = livery.numberInk.fill;
    g.strokeText(String(number), 124, 138, 230);
    g.fillText(String(number), 124, 138, 230);
    this.numberTexture.refresh();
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
    this.artTexture.refresh();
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
