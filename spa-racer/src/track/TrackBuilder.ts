import {
  BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, MathUtils, Matrix4,
  Mesh, MeshStandardMaterial, PlaneGeometry, BoxGeometry, Quaternion, SRGBColorSpace, Vector2, Vector3, type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { AssetManager, mulberry, type SurfaceTextures } from '../core/AssetManager.ts';
import { worldNoise } from '../core/Noise.ts';
import { KERB_WIDTH, type TrackSurface } from '../physics/TrackSurface.ts';
import { breakTiling } from '../shaders/Meadow.ts';
import { addParallax, heightFromMap } from '../shaders/Parallax.ts';
import { createAsphaltMaterial, type AsphaltUniforms } from '../shaders/AsphaltPBR.ts';
import { cornerAdvice, cornerArrow, type CornerTip } from './CornerGuide.ts';
import { LIVERY_IDS } from '../cars/Liveries.ts';
import { CORNERS, BOX_LAT, PIT_LANE, pitBox, SpaSpline, type TrackFrame } from './SpaSpline.ts';
import { LedScreen } from './LedScreen.ts';
import { PitExit } from './PitExit.ts';
import { StartLights } from './StartLights.ts';
import { BRIDGE_ASPECT, BRIDGE_V, sponsorBoards } from './SponsorBoards.ts';

/** Skirt beyond the barrier that tucks the verge into the terrain. */
export const SKIRT_WIDTH = 13;
export const SKIRT_DROP = 4.5;
const CHUNK = 128;
/** Boards with advice for the next corner are readable from about 90 m on a phone. */
const TIP_WIDTH = 6.4;
/** Width of the boards that count down to a corner, and of the arrows along its outside. */
const COUNT_WIDTH = 4.2;
const CHEVRON_WIDTH = 3.2;

/** From the braking point to just past the apex, in lap metres. */
function brakingZones(tips: readonly CornerTip[]): Vector2[] {
  return tips.flatMap((tip) => (tip.brakeAt === null || tip.apex < tip.brakeAt ? [] : [new Vector2(tip.brakeAt - 6, tip.apex + 14)]));
}

/** Growable vertex store for one material inside one chunk. */
class Strip {
  readonly pos: number[] = [];
  readonly uv: number[] = [];
  readonly colour: number[] = [];
  readonly track: number[] = [];
  readonly index: number[] = [];

  /** Appends a quad between two consecutive cross-sections; a and b are the left and right edges. */
  quad(v0: number, v1: number, v2: number, v3: number): void {
    // v0/v1 = left/right at s, v2/v3 = left/right at s + ds. Up-facing winding.
    this.index.push(v0, v1, v2, v1, v3, v2);
  }

  geometry(withTrack: boolean): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    if (this.colour.length > 0) g.setAttribute('color', new Float32BufferAttribute(this.colour, 3));
    if (withTrack) g.setAttribute('aTrack', new Float32BufferAttribute(this.track, 4));
    g.setIndex(new BufferAttribute(new Uint32Array(this.index), 1));
    g.computeVertexNormals();
    return g;
  }
}

interface Station {
  lat: number;
  y: number;
}

/** Builds the ribbon mesh: tarmac, kerbs, run-off, gravel, verge, pit lane, paint and signage. */
export class TrackBuilder {
  readonly group = new Group();
  /** Road-surface meshes, hidden while rendering the planar reflection. */
  readonly road: Mesh[] = [];
  /** Repeated signage, for the instance counter. */
  readonly instanced: InstancedMesh[] = [];
  readonly asphaltUniforms: AsphaltUniforms;
  readonly startLights = new StartLights();
  readonly ledScreen = new LedScreen();
  readonly pitExit: PitExit;
  private readonly spline: SpaSpline;
  private readonly surface: TrackSurface;
  private readonly guide: readonly CornerTip[];
  private readonly wetMaterials: { material: MeshStandardMaterial; dry: number; wet: number; colour: Color }[] = [];

  constructor(spline: SpaSpline, surface: TrackSurface, textures: SurfaceTextures, guide: readonly CornerTip[]) {
    this.guide = guide;
    this.spline = spline;
    this.pitExit = new PitExit(spline);
    this.group.add(this.pitExit.group);
    this.surface = surface;
    this.group.name = 'Track';
    const asphalt = createAsphaltMaterial(textures, surface.puddles, brakingZones(guide));
    this.asphaltUniforms = asphalt.uniforms;

    const kerb = new MeshStandardMaterial({
      map: textures.kerbMap, normalMap: textures.kerbNormal, aoMap: textures.kerbOrm, roughnessMap: textures.kerbOrm, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    });
    // The same bars as in the normal map of the kerb.
    addParallax(kerb, 'kerb', 0.03, 'smoothstep(0.14, 0.34, abs(fract(uv.y * 8.0) - 0.5))');
    const gravel = addParallax(new MeshStandardMaterial({ map: textures.gravelMap, normalMap: textures.gravelNormal, roughness: 0.95, vertexColors: true }), 'gravel', 0.035, heightFromMap(2.4));
    const grass = addParallax(breakTiling(new MeshStandardMaterial({ map: textures.grassMap, normalMap: textures.grassNormal, roughness: 0.95, vertexColors: true })), 'grass', 0.05, heightFromMap(6.5));
    for (const [material, wet] of [[kerb, 0.16], [gravel, 0.6], [grass, 0.62]] as const) {
      this.wetMaterials.push({ material, dry: material.roughness, wet, colour: material.color.clone() });
    }
    this.buildRibbon(asphalt.material, kerb, gravel, grass);
    this.buildPaint();
    this.buildBoards();
  }

  /** Verge and kerbs darken and gloss over with the same wetness as the tarmac. */
  setWetness(wetness: number): void {
    for (const m of this.wetMaterials) {
      m.material.roughness = MathUtils.lerp(m.dry, m.wet, wetness);
      m.material.color.copy(m.colour).multiplyScalar(1 - 0.38 * wetness);
    }
  }

  private buildRibbon(asphalt: Material, kerb: Material, gravel: Material, grass: Material): void {
    const { spline } = this;
    const n = spline.count;
    const frame = SpaSpline.createFrame();
    for (let start = 0; start < n; start += CHUNK) {
      const end = Math.min(n, start + CHUNK);
      const strips = { asphalt: new Strip(), kerb: new Strip(), gravel: new Strip(), grass: new Strip() };
      let prev: number[] | null = null;
      for (let i = start; i <= end; i++) {
        const row = this.crossSection(i % n, i, frame, strips);
        if (prev) {
          const before = (i - 1 + n) % n;
          this.link(strips, prev, row, before, i % n);
        }
        prev = row;
      }
      const add = (strip: Strip, material: Material, isRoad: boolean): void => {
        if (strip.index.length === 0) return;
        const mesh = new Mesh(strip.geometry(isRoad), material);
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        this.group.add(mesh);
        this.road.push(mesh);
      };
      add(strips.asphalt, asphalt, true);
      add(strips.kerb, kerb, false);
      add(strips.gravel, gravel, false);
      add(strips.grass, grass, false);
    }
  }

  private readonly stationsScratch: Station[] = Array.from({ length: 17 }, () => ({ lat: 0, y: 0 }));

  /**
   * Emits one cross-section into every strip and returns the vertex indices.
   * Layout per side: edge, kerb end, paved end, gravel end, barrier, skirt.
   */
  private crossSection(i: number, unwrapped: number, frame: TrackFrame, strips: Record<'asphalt' | 'kerb' | 'gravel' | 'grass', Strip>): number[] {
    const { spline, surface } = this;
    const s = i * spline.spacing;
    spline.sample(s, frame);
    const hw = frame.halfWidth;
    const st = this.stationsScratch;
    const side = (sign: number, paved: number, gravelW: number, extent: number, base: number, dir: number): void => {
      const e1 = hw + KERB_WIDTH;
      const e2 = Math.max(e1, hw + paved);
      const e3 = Math.max(e2, hw + paved + gravelW);
      const e4 = Math.max(e3 + 0.3, extent + 0.8);
      const lats = [hw, e1, e2, e3, e4, e4 + SKIRT_WIDTH];
      for (let k = 0; k < 6; k++) {
        const p = st[base + dir * k]!;
        p.lat = sign * lats[k]!;
        p.y = spline.heightAt(frame, p.lat) - (k === 5 ? SKIRT_DROP : 0);
      }
    };
    side(-1, surface.runoffL[i]!, surface.gravelL[i]!, frame.extentL, 5, -1);
    side(1, surface.runoffR[i]!, surface.gravelR[i]!, frame.extentR, 11, 1);
    for (let k = 1; k < 6; k++) {
      const p = st[5 + k]!;
      p.lat = MathUtils.lerp(-hw, hw, k / 6);
      p.y = spline.heightAt(frame, p.lat);
    }
    // Interior stations 6..10 sit between the edges at 5 and 11.
    const row: number[] = [];
    const along = unwrapped * spline.spacing;
    const push = (strip: Strip, p: Station, dy: number, u: number, v: number, tint: number): number => {
      const x = frame.x - frame.tz * p.lat;
      const z = frame.z + frame.tx * p.lat;
      strip.pos.push(x, p.y + dy, z);
      strip.uv.push(u, v);
      strip.colour.push(tint, tint, tint);
      strip.track.push(p.lat, frame.racingLine, frame.halfWidth, along);
      return strip.pos.length / 3 - 1;
    };
    // Asphalt: stations 3..13 (paved end to paved end).
    for (let k = 3; k <= 13; k++) {
      const p = st[k]!;
      // Laid in stretches over the years: long patches, slightly darker or lighter.
      const age = 1 + 0.1 * worldNoise.fbm2(along * 0.011, p.lat * 0.09 + 40, 3);
      row.push(push(strips.asphalt, p, 0, 0, 0, (Math.abs(p.lat) > hw + 0.01 ? 1.28 : 1) * age));
    }
    const ground = (strip: Strip, k: number, tile: number): number => {
      const p = st[k]!;
      const x = frame.x - frame.tz * p.lat;
      const z = frame.z + frame.tx * p.lat;
      // The verge is mown up and down, which leaves broad stripes across it.
      const mown = strip === strips.grass ? 0.075 * MathUtils.clamp(6 * Math.sin((along * Math.PI) / 12), -1, 1) : 0;
      const tint = 0.98 + 0.2 * worldNoise.fbm2(x * 0.008, z * 0.008, 4) + mown;
      return push(strip, p, 0, x / tile, z / tile, tint);
    };
    // Gravel cells then grass cells, left and right.
    for (const k of [2, 3, 13, 14]) row.push(ground(strips.gravel, k, 1.5));
    for (const k of [0, 1, 2, 14, 15, 16]) row.push(ground(strips.grass, k, 3.4));
    // Kerb profile: flush lip, crown, outer drop.
    const kerb = (k0: number, k1: number, amount: number): void => {
      const a = st[k0]!;
      const b = st[k1]!;
      const heights = [0.006, 0.045, 0.07, 0.006];
      const stops = [0, 0.3, 0.86, 1];
      for (let q = 0; q < 4; q++) {
        const f = stops[q]!;
        const p = { lat: MathUtils.lerp(a.lat, b.lat, f), y: MathUtils.lerp(a.y, b.y, f) };
        row.push(push(strips.kerb, p, heights[q]! * amount, f, along / 3, 1));
      }
    };
    kerb(5, 4, surface.kerbL[i]!);
    kerb(11, 12, surface.kerbR[i]!);
    return row;
  }

  private link(strips: Record<'asphalt' | 'kerb' | 'gravel' | 'grass', Strip>, a: number[], b: number[], ia: number, ib: number): void {
    const s = this.surface;
    const join = (strip: Strip, p: number, q: number): void => strip.quad(a[p]!, a[q]!, b[p]!, b[q]!);
    for (let k = 0; k < 10; k++) join(strips.asphalt, k, k + 1);
    if (Math.max(s.gravelL[ia]!, s.gravelL[ib]!) > 0.05) join(strips.gravel, 11, 12);
    if (Math.max(s.gravelR[ia]!, s.gravelR[ib]!) > 0.05) join(strips.gravel, 13, 14);
    join(strips.grass, 15, 16);
    join(strips.grass, 16, 17);
    join(strips.grass, 18, 19);
    join(strips.grass, 19, 20);
    if (Math.min(s.kerbL[ia]!, s.kerbL[ib]!) > 0.2) for (let k = 0; k < 3; k++) join(strips.kerb, 21 + k + 1, 21 + k);
    if (Math.min(s.kerbR[ia]!, s.kerbR[ib]!) > 0.2) for (let k = 0; k < 3; k++) join(strips.kerb, 25 + k, 25 + k + 1);
  }

  /** World transform of a point on the track surface, axes: x = right, y = up, z = backwards. */
  place(s: number, lat: number, height: number, out: Matrix4, scale = new Vector3(1, 1, 1), yaw = 0): Matrix4 {
    const f = this.spline.sample(s, SpaSpline.createFrame());
    const p = new Vector3(f.x - f.tz * lat, this.spline.heightAt(f, lat) + height, f.z + f.tx * lat);
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), f.heading + Math.PI + yaw);
    return out.compose(p, q, scale);
  }

  /** Start line, grid slots and pit lane markings as thin decals. */
  private buildPaint(): void {
    const material = new MeshStandardMaterial({
      color: 0xd8d8d6, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    this.wetMaterials.push({ material, dry: 0.6, wet: 0.2, colour: material.color.clone() });
    const strip = new Strip();
    const red = new Strip();
    const f = SpaSpline.createFrame();
    const quad = (s0: number, s1: number, l0: number, l1: number, into = strip): void => {
      const base = into.pos.length / 3;
      for (const [s, l] of [[s0, l0], [s0, l1], [s1, l0], [s1, l1]] as const) {
        this.spline.sample(s, f);
        into.pos.push(f.x - f.tz * l, this.spline.heightAt(f, l) + 0.006, f.z + f.tx * l);
        into.uv.push(l, s);
      }
      into.quad(base, base + 1, base + 2, base + 3);
    };
    const hw = this.spline.sample(0, f).halfWidth - 0.4;
    // Chequered start line, two rows.
    for (let row = 0; row < 2; row++) {
      for (let c = 0; c < 24; c++) if ((c + row) % 2 === 0) quad(row * 0.55, (row + 1) * 0.55, -hw + (c * hw) / 12, -hw + ((c + 1) * hw) / 12);
    }
    // Twenty staggered grid boxes, 8 m apart.
    for (let g = 0; g < 20; g++) {
      const s = -10 - g * 8;
      const l = g % 2 === 0 ? 2.5 : -2.5;
      quad(s, s + 0.16, l - 1.25, l + 1.25);
      quad(s - 1.1, s, l - 1.25, l - 1.1);
      quad(s - 1.1, s, l + 1.1, l + 1.25);
    }
    // Pit lane edge lines and box markings.
    const from = PIT_LANE.start + PIT_LANE.taper;
    const total = this.spline.length - from + PIT_LANE.end - PIT_LANE.taper;
    const inner = PIT_LANE.inner - 0.8;
    // A red band between white lines keeps the fast lane apart from the garages.
    const band = [PIT_LANE.inner + 3.7, PIT_LANE.inner + 4.4] as const;
    const apron = PIT_LANE.inner + PIT_LANE.width - 0.42;
    for (let d = 0; d < total - 4; d += 4) {
      quad(from + d, from + d + 4, inner, inner + 0.14);
      quad(from + d, from + d + 4, ...band, red);
      quad(from + d, from + d + 4, band[0] - 0.14, band[0]);
      quad(from + d, from + d + 4, band[1], band[1] + 0.14);
      quad(from + d, from + d + 4, apron, apron + 0.12);
    }
    // A box for every team, with the line where the front wheels stop.
    for (let team = 0; team < LIVERY_IDS.length; team++) {
      const at = pitBox(team);
      for (const end of [-3.6, 3.6]) quad(at + end, at + end + 0.12, BOX_LAT - 1.35, BOX_LAT + 1.35);
      for (const side of [-1.35, 1.23]) quad(at - 3.6, at + 3.72, BOX_LAT + side, BOX_LAT + side + 0.12);
      quad(at + 2.4, at + 2.6, BOX_LAT - 0.55, BOX_LAT + 0.55);
    }
    // Closed at both ends, with a line across for the speed limit.
    for (const s of [from, from + total - 0.3]) {
      quad(s, s + 0.14, band[0] - 0.14, band[1] + 0.14);
      quad(s, s + 0.2, inner, apron);
    }
    const paint = material.clone();
    paint.color.set(0xb3222a);
    this.wetMaterials.push({ material: paint, dry: 0.6, wet: 0.2, colour: paint.color.clone() });
    for (const [part, look] of [[strip, material], [red, paint]] as const) {
      const mesh = new Mesh(part.geometry(false), look);
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.road.push(mesh);
    }
  }

  /** One InstancedMesh for all copies; `fade` is the spread of the per-instance brightness. */
  private instance(geometry: BufferGeometry, material: Material, matrices: readonly Matrix4[], fade: number, parent: Group = this.group): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, matrices.length);
    const random = mulberry(matrices.length * 31 + 7);
    const tint = new Color();
    matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      if (fade > 0) mesh.setColorAt(i, tint.setScalar(1 - random() * fade));
    });
    mesh.computeBoundingSphere();
    parent.add(mesh);
    this.instanced.push(mesh);
    return mesh;
  }

  /** Metres before the corner at which its large board stands: as early as the corner before it allows. */
  private tipDistance(tip: CornerTip, before: CornerTip): number | undefined {
    const free = this.spline.wrap(tip.turnIn - before.apex) - 40;
    return [300, 250, 200, 150, 100, 50].find((d) => d <= free);
  }

  /**
   * Counts down to every corner on the outside, the side you look at when you turn in: arrow and metres at 200, 150, 100
   * and 50, then a row of arrows along the bend itself. All share one texture and one draw call.
   */
  private buildCountdown(posts: Matrix4[]): void {
    const STEPS = [200, 150, 100, 50] as const;
    const W = 256;
    const [canvas, g] = AssetManager.canvas(W * STEPS.length, W * 3);
    for (const [row, side] of [[0, 1], [1, -1]] as const) {
      STEPS.forEach((d, i) => {
        g.save();
        g.translate(i * W, row * W);
        g.fillStyle = '#f6f5ef';
        g.fillRect(0, 0, W, W);
        // The bars every racing driver counts: three, two, one.
        g.fillStyle = '#c8201c';
        g.fillRect(0, 0, W, 20);
        g.fillRect(0, W - 20, W, 20);
        g.fillStyle = '#101215';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '800 104px "Helvetica Neue", Arial, sans-serif';
        g.fillText(String(d), W / 2, 86, 226);
        g.translate(W / 2, 184);
        g.scale(side, 1);
        g.strokeStyle = '#c8201c';
        g.lineWidth = 24;
        g.lineCap = g.lineJoin = 'round';
        g.stroke(new Path2D('M-76 0H72M34 -36L76 0L34 36'));
        g.restore();
      });
      g.save();
      g.translate(row * W, 2 * W);
      g.fillStyle = '#c8201c';
      g.fillRect(0, 0, W, W);
      g.translate(W / 2, W / 2);
      g.scale(side, 1);
      g.fillStyle = '#f6f5ef';
      g.fill(new Path2D('M-84 -100H0L84 0L0 100H-84L0 0Z'));
      g.restore();
    }
    const parts: BufferGeometry[] = [];
    const backs: BufferGeometry[] = [];
    const size = new Vector3();
    const add = (s: number, side: 1 | -1, width: number, height: number, column: number, row: number, from: number): void => {
      const f = this.spline.sample(s, SpaSpline.createFrame());
      const lat = side * Math.min((side > 0 ? f.extentR : f.extentL) - width / 2 - 0.2, f.halfWidth + 6.5);
      const matrix = this.place(s, lat, height, new Matrix4());
      // Turned towards the driver who comes from `from`.
      const eye = new Vector3().setFromMatrixPosition(this.place(from, 0, 1, new Matrix4()));
      const at = new Vector3().setFromMatrixPosition(matrix);
      matrix.makeRotationY(Math.atan2(eye.x - at.x, eye.z - at.z)).setPosition(at);
      const face = new PlaneGeometry(width, width);
      const uv = face.attributes.uv!;
      for (let v = 0; v < uv.count; v++) uv.setXY(v, (column + uv.getX(v)) / STEPS.length, 1 - (row + 1 - uv.getY(v)) / 3);
      backs.push(new PlaneGeometry(width, width).rotateY(Math.PI).applyMatrix4(matrix));
      parts.push(face.applyMatrix4(matrix));
      for (const d of [-0.34, 0.34]) {
        size.set(d * width, 0.7 - height, -0.06).applyMatrix4(matrix);
        posts.push(new Matrix4().makeTranslation(size.x, size.y, size.z));
      }
    };
    this.guide.forEach((tip, i) => {
      const before = this.guide[(i + this.guide.length - 1) % this.guide.length]!;
      const outside = tip.side > 0 ? -1 : 1;
      const row = tip.side > 0 ? 0 : 1;
      const large = this.tipDistance(tip, before) ?? 0;
      const free = this.spline.wrap(tip.turnIn - before.apex) - 15;
      STEPS.forEach((d, column) => {
        // The large board already stands there, or the corner before is still going on.
        if (d <= free && Math.abs(d - large) > 20) add(tip.turnIn - d, outside, COUNT_WIDTH, 1 + COUNT_WIDTH / 2, column, row, tip.turnIn - d - 90);
      });
      if (tip.speed > 235) return;
      const length = MathUtils.clamp(this.spline.wrap(tip.apex - tip.turnIn) + 14, 26, 70);
      for (let d = 6; d <= length; d += 11) add(tip.turnIn + d, outside, CHEVRON_WIDTH, 0.7 + CHEVRON_WIDTH / 2, row, 2, tip.turnIn - 40);
    });
    const map = new Picture(canvas, SRGBColorSpace, 8);
    for (const mesh of [
      new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ map, roughness: 0.5 })),
      new Mesh(mergeGeometries(backs), new MeshStandardMaterial({ color: 0x9a9ea0, roughness: 0.6, metalness: 0.3 })),
    ]) {
      mesh.castShadow = true;
      this.group.add(mesh);
    }
  }

  /** Large boards well before each corner: distance, direction, name, gear and speed. All share one texture and one draw call. */
  private buildTips(posts: Matrix4[]): void {
    const W = 512;
    const H = 256;
    const COLUMNS = 4;
    const rows = Math.ceil(this.guide.length / COLUMNS);
    const [canvas, g] = AssetManager.canvas(W * COLUMNS, H * rows);
    const parts: BufferGeometry[] = [];
    const backs: BufferGeometry[] = [];
    this.guide.forEach((tip, i) => {
      const before = this.guide[(i + this.guide.length - 1) % this.guide.length]!;
      const distance = this.tipDistance(tip, before);
      if (distance === undefined) return;
      const x = (i % COLUMNS) * W;
      const y = Math.floor(i / COLUMNS) * H;
      g.save();
      g.translate(x, y);
      g.fillStyle = '#10141a';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#f4c327';
      g.lineWidth = 8;
      g.strokeRect(9, 9, W - 18, H - 18);
      g.save();
      g.translate(tip.side > 0 ? 18 : 192, 28);
      g.scale(tip.side * 7.25, 7.25);
      g.lineWidth = 3.4;
      g.lineCap = g.lineJoin = 'round';
      g.stroke(new Path2D(cornerArrow(tip)));
      g.restore();
      g.textBaseline = 'middle';
      const line = (text: string, size: number, at: number, colour: string): void => {
        g.fillStyle = colour;
        g.font = `800 ${size}px "Helvetica Neue", Arial, sans-serif`;
        g.fillText(text, 206, at, 284);
      };
      line(`${distance} m`, 96, 80, '#ffffff');
      line(tip.name, 48, 152, '#ffffff');
      line(cornerAdvice(tip), 40, 206, '#f4c327');
      g.restore();

      const s = tip.turnIn - distance;
      const f = this.spline.sample(s, SpaSpline.createFrame());
      const side = -tip.side;
      const lat = side * Math.min((side > 0 ? f.extentR : f.extentL) - TIP_WIDTH / 2 - 0.2, f.halfWidth + 5.5);
      const face = new PlaneGeometry(TIP_WIDTH, TIP_WIDTH / 2);
      const uv = face.attributes.uv!;
      for (let v = 0; v < uv.count; v++) uv.setXY(v, (x + uv.getX(v) * W) / (W * COLUMNS), 1 - (y + (1 - uv.getY(v)) * H) / (H * rows));
      const matrix = this.place(s, lat, 1.2 + TIP_WIDTH / 4, new Matrix4());
      backs.push(new PlaneGeometry(TIP_WIDTH, TIP_WIDTH / 2).rotateY(Math.PI).applyMatrix4(matrix));
      parts.push(face.applyMatrix4(matrix));
      for (const d of [-0.36, 0.36]) for (const h of [0.7, 2.1]) posts.push(this.place(s + 0.06, lat + d * TIP_WIDTH, h, new Matrix4()));
    });
    const map = new Picture(canvas, SRGBColorSpace, 8);
    for (const mesh of [
      new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ map, roughness: 0.5 })),
      new Mesh(mergeGeometries(backs), new MeshStandardMaterial({ color: 0x9a9ea0, roughness: 0.6, metalness: 0.3 })),
    ]) {
      mesh.castShadow = true;
      this.group.add(mesh);
    }
  }

  /** Braking distance boards, corner names, altitude markers and the start bridge. */
  private buildBoards(): void {
    const face = new PlaneGeometry(1.3, 0.95);
    const postGeometry = new BoxGeometry(0.07, 1.5, 0.07);
    const posts: Matrix4[] = [];
    const backs: Matrix4[] = [];
    const materials = new Map<string, Material>();
    const boards = new Map<Material, Matrix4[]>();
    const boardMaterial = (text: string, bg: string, fg: string): Material => {
      const key = `${text}|${bg}`;
      let m = materials.get(key);
      if (!m) {
        const [c, g] = AssetManager.canvas(256, 188);
        g.fillStyle = bg;
        g.fillRect(0, 0, 256, 188);
        g.strokeStyle = fg;
        g.lineWidth = 8;
        g.strokeRect(8, 8, 240, 172);
        g.fillStyle = fg;
        const size = text.length <= 3 ? 118 : text.length <= 6 ? 66 : 40;
        g.font = `800 ${size}px "Helvetica Neue", Arial, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, 128, 100, 220);
        const t = new Picture(c, SRGBColorSpace, 8);
        m = new MeshStandardMaterial({ map: t, roughness: 0.5 });
        materials.set(key, m);
      }
      return m;
    };
    const board = (s: number, wish: number, text: string, bg: string, fg: string, height = 1.75, scale = 1): void => {
      // Where the pit lane runs beside the road there is only room on the other side.
      const side = wish > 0 && this.spline.pitBlend(s) > 0 ? -1 : wish;
      const f = this.spline.sample(s, SpaSpline.createFrame());
      const room = side > 0 ? f.extentR : f.extentL;
      const lat = side * Math.min(room - 0.5, f.halfWidth + 5.5);
      const material = boardMaterial(text, bg, fg);
      const matrix = this.place(s, lat, height, new Matrix4(), new Vector3(scale, scale, 1));
      const same = boards.get(material);
      if (same) same.push(matrix);
      else boards.set(material, [matrix]);
      backs.push(matrix);
      posts.push(this.place(s + 0.06, lat, 0.7, new Matrix4()));
    };
    for (const tip of this.guide) {
      if (tip.brakeAt === null || tip.speed > 150 || this.spline.wrap(tip.turnIn - tip.brakeAt) > 200) continue;
      board(tip.brakeAt, tip.side, 'BRAKE', '#c8201c', '#ffffff', 2.1, 1.7);
    }
    this.buildTips(posts);
    this.buildCountdown(posts);
    for (const c of CORNERS) board(c.s - 34, 1, c.name, '#174a2c', '#f4f4f0', 1.8);
    const f = SpaSpline.createFrame();
    for (let s = 500; s < this.spline.length; s += 500) {
      board(s, -1, `${Math.round(this.spline.sample(s, f).y + 360)} m`, '#24476e', '#f4f4f0');
    }
    // Boards with the same lettering share one draw call; each has faded a little differently.
    for (const [material, matrices] of boards) this.instance(face, material, matrices, 0.14).castShadow = true;
    this.instance(postGeometry, new MeshStandardMaterial({ color: 0x8b9094, roughness: 0.5, metalness: 0.6 }), posts, 0.3);
    // Plain aluminium backs, so the lettering never shows mirrored from behind.
    this.instance(face.clone().rotateY(Math.PI), new MeshStandardMaterial({ color: 0x9a9ea0, roughness: 0.6, metalness: 0.3 }), backs, 0.2);

    // Start gantry with the five columns of lights.
    const gantry = new Group();
    const steel = new MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.45, metalness: 0.7 });
    // The beam is a banner on both sides; its other faces take the plain ground colour from the edge of the picture.
    const height = 19 / BRIDGE_ASPECT;
    const bridge = new BoxGeometry(19, height, 0.5);
    const uv = bridge.attributes.uv!;
    for (let v = 0; v < uv.count; v++) {
      const front = Math.abs(bridge.attributes.normal!.getZ(v)) > 0.5;
      uv.setXY(v, front ? uv.getX(v) : 0.004, MathUtils.lerp(BRIDGE_V[0], BRIDGE_V[1], front ? 0.01 + 0.98 * uv.getY(v) : 0.5));
    }
    const beam = new Mesh(bridge, new MeshStandardMaterial({ map: sponsorBoards().texture, roughness: 0.55 }));
    beam.position.y = 6.25 + height / 2;
    gantry.add(beam);
    for (const x of [-9.4, 9.4]) {
      const leg = new Mesh(new BoxGeometry(0.45, 6.6, 0.45), steel);
      leg.position.set(x, 3.3, 0);
      gantry.add(leg);
    }
    this.startLights.group.position.set(0, 5.3, 0.62);
    this.ledScreen.group.position.set(0, 6.2, 0.4);
    gantry.add(this.startLights.group, this.ledScreen.group);
    this.place(1, 0, 0, gantry.matrix);
    gantry.matrixAutoUpdate = false;
    gantry.traverse((o) => {
      o.castShadow = true;
    });
    this.group.add(gantry);
  }
}
