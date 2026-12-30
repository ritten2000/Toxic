import type { DataTexture , BufferGeometry} from 'three';
import {
  BoxGeometry, BufferAttribute, CapsuleGeometry, CircleGeometry, ConeGeometry, CustomBlending, CylinderGeometry, DstColorFactor, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, SrcColorFactor, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { Picture } from '../core/Picture.ts';
import { Batter, place, sheet, SKIN, STEEL, then, type Skin } from './KartBatter.ts';
import type { Bumper, KartPranks } from './KartPranks.ts';
import { buildGate, GATE } from './KartGate.ts';
import { KartKid } from './KartKid.ts';
import type { KartShade, Point } from './KartShade.ts';
import { KartTrack } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';

const FELT: Skin = [0.7, 0, 0];
const PLASTIC: Skin = [0.28, 0, 0];
const STONE: Skin = [0.82, 0, 0];
const BLACK = 0x111113;
const CRATE = 0xc4161c;
const GREEN = 0x234e3d;
/** Pictures of the atlas: column, row, and how many of them wide and high. The atlas has 4 by 4. */
const PRINT = { left: [0, 0, 1, 0.5], right: [1, 0, 1, 0.5], ahead: [2, 0, 1, 0.5], back: [3, 0, 1, 0.5], board: [0, 1, 2, 0.5], feast: [0, 1.5, 2, 0.5], menu: [2, 1, 1, 1], night: [3, 1, 1, 2], brick: [0, 2, 3, 1] } as const;
type Print = keyof typeof PRINT;

function atlas(noise: Noise): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const font = '"Barlow Condensed", "Arial Narrow", sans-serif';
  // Signs for a detour. Each of them is sure of itself.
  (['left', 'right', 'ahead', 'back'] as const).forEach((way, k) => {
    const x = k * 256;
    g.fillStyle = '#101010';
    g.fillRect(x, 0, 256, 128);
    g.fillStyle = '#ef7d13';
    g.fillRect(x + 5, 5, 246, 118);
    g.fillStyle = '#101010';
    g.font = `700 54px ${font}`;
    g.fillText('OMLEIDING', x + 128, 36, 230);
    g.save();
    g.translate(x + 128, 88);
    g.strokeStyle = '#101010';
    g.lineWidth = 13;
    if (way === 'left') g.scale(-1, 1);
    if (way === 'ahead') g.rotate(-Math.PI / 2);
    g.beginPath();
    if (way === 'back') {
      g.moveTo(-34, 24);
      g.lineTo(-34, 0);
      g.arc(-10, 0, 24, Math.PI, 0);
      g.lineTo(14, 6);
    } else {
      const half = way === 'ahead' ? 26 : 80;
      g.moveTo(-half, 0);
      g.lineTo(half - 20, 0);
    }
    g.stroke();
    if (way === 'back') g.translate(14, 4);
    else g.translate(way === 'ahead' ? 6 : 60, 0);
    if (way === 'back') g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(0, -24);
    g.lineTo(27, 0);
    g.lineTo(0, 24);
    g.fill();
    g.restore();
  });
  // The chip stand.
  g.fillStyle = '#e8b923';
  g.fillRect(0, 256, 512, 128);
  g.strokeStyle = '#b3241d';
  g.lineWidth = 8;
  g.strokeRect(10, 266, 492, 108);
  g.fillStyle = '#b3241d';
  g.font = `800 112px ${font}`;
  g.fillText('FRITUUR', 256, 324, 440);
  // Over the yellow gate.
  g.fillStyle = '#f3e6c4';
  g.fillRect(0, 384, 512, 128);
  g.strokeStyle = '#234e3d';
  g.strokeRect(10, 394, 492, 108);
  g.fillStyle = '#234e3d';
  g.font = `800 92px ${font}`;
  g.fillText('SMAKELIJK', 256, 452, 440);
  g.fillStyle = '#17211b';
  g.fillRect(512, 256, 256, 256);
  g.fillStyle = '#f0e8d2';
  g.font = `600 27px ${font}`;
  g.textAlign = 'left';
  ['KLEINE FRIET', 'GROTE FRIET', 'TE GROTE FRIET', 'MAYONAISE', 'ANDALOUSE', 'GEEN KETCHUP'].forEach((line, k) => {
    g.fillText(line, 528, 284 + k * 40, 160);
    g.fillText(['3', '4', '9', '1', '1', '7'][k]!, 730, 284 + k * 40);
  });
  // What one sees through the door in the air: a clear night, by day.
  const sky = g.createLinearGradient(0, 256, 0, 768);
  sky.addColorStop(0, '#050b1f');
  sky.addColorStop(0.7, '#16305c');
  sky.addColorStop(1, '#40608a');
  g.fillStyle = sky;
  g.fillRect(768, 256, 256, 512);
  for (let i = 0; i < 190; i++) {
    g.fillStyle = `rgb(255 250 225 / ${0.3 + 0.7 * noise.hash(i * 4)})`;
    const r = 0.6 + 1.5 * noise.hash(i * 4 + 1) ** 4;
    g.beginPath();
    g.arc(770 + 252 * noise.hash(i * 4 + 2), 258 + 430 * noise.hash(i * 4 + 3), r, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#fff6d8';
  g.beginPath();
  g.arc(908, 392, 44, 0.6, 0.6 + Math.PI);
  g.quadraticCurveTo(906, 384, 944, 417);
  g.fill();
  // A wall of brick at the end of the road.
  for (let row = 0; row < 32; row++) for (let k = -1; k < 24; k++) {
    const v = noise.hash(row * 31 + k * 7 + 900);
    g.fillStyle = `rgb(${112 + 46 * v} ${52 + 26 * v} ${38 + 20 * v})`;
    const x = Math.max(0, k * 32 + (row % 2) * 16) + 1;
    g.fillRect(x, 512 + row * 8 + 1, Math.min(30, 767 - x), 6.5);
  }
  return c;
}

/** Collects panels with a part of the atlas. */
class Prints {
  private readonly parts: BufferGeometry[] = [];

  add(name: Print, w: number, h: number, m: Matrix4): void {
    const [x, y, across, down] = PRINT[name];
    const g = new PlaneGeometry(w, h);
    const uv = g.attributes.uv!;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 0.01 + uv.getX(i) * (across - 0.02)) / 4, 1 - (y + (1 - uv.getY(i)) * down) / 4);
    this.parts.push(g.applyMatrix4(m));
  }

  build(): BufferGeometry {
    return mergeGeometries(this.parts);
  }
}

/** A bowler hat; its brim lies on the origin of `m`. */
export function bowler(b: Batter, m: Matrix4, r: number): void {
  const line = ([[0, 0.98], [0.3, 0.95], [0.52, 0.82], [0.62, 0.6], [0.64, 0.3], [0.65, 0.06], [0.7, 0.02], [0.86, 0.02], [0.97, 0.1], [1, 0.12], [0.98, 0.06], [0.86, -0.03], [0.6, -0.02]] as const).map(([a, y]) => new Vector2(a * r, y * r));
  const g = new LatheGeometry(line, 26);
  const p = g.attributes.position!;
  // Longer than it is wide, and the brim dips in front and behind.
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.86, p.getY(i) - 0.12 * r * (Math.hypot(p.getX(i), p.getZ(i)) > 0.7 * r ? (p.getZ(i) / r) ** 2 : 0), p.getZ(i));
  g.computeVertexNormals();
  b.add(g, 0x1b1a1c, FELT, m);
  b.add(new CylinderGeometry(0.662 * r, 0.668 * r, 0.2 * r, 26, 1, true).scale(0.86, 1, 1).translate(0, 0.16 * r, 0), 0x060607, [0.35, 0, 0], m);
}

/** A paper bag of chips, `h` high without the chips. */
function chips(b: Batter, m: Matrix4, h: number): void {
  const wall = (out_: number) => (u: number, v: number, out: Vector3): Vector3 => {
    const a = u * Math.PI * 2;
    const r = h * (0.2 + 0.24 * v) + out_;
    return out.set(Math.cos(a) * r, v * h * (1 + 0.1 * Math.sin(a) * v), Math.sin(a) * r * 0.86);
  };
  b.add(sheet(28, 4, wall(0)), 0xf1ede2, FELT, m);
  // Broad stripes, as on the bags of the fair.
  for (let k = 0; k < 7; k++) b.add(sheet(2, 4, (u, v, out) => wall(0.008)((k + u * 0.5) / 7, v, out)), 0xb8231f, FELT, m);
  for (let k = 0; k < 46; k++) {
    const a = k * 2.4;
    const r = h * 0.4 * Math.sqrt(k / 46);
    const long = h * (0.42 + 0.35 * b.random());
    const lean = new Matrix4().makeRotationZ(-Math.cos(a) * 0.35 * (r / h) * 2 + 0.3 * (b.random() - 0.5)).multiply(new Matrix4().makeRotationX(Math.sin(a) * 0.35 * (r / h) * 2 + 0.3 * (b.random() - 0.5)));
    b.add(new BoxGeometry(h * 0.075, long, h * 0.075), k % 5 === 0 ? 0xc98a2c : 0xe6b440, [0.5, 0, 0], then(m, place(Math.cos(a) * r, h * (0.98 + 0.22 * (1 - r / h)), Math.sin(a) * r * 0.86), lean));
  }
}

/** A dollop of sauce with a curl on top. */
function dollop(b: Batter, colour: number, r: number): void {
  const g = new SphereGeometry(r, 26, 20);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const up = Math.max(0, y / r);
    const twist = 1 + 0.1 * Math.cos(Math.atan2(z, x) * 5 + (y / r) * 5);
    const thin = twist * (1 - 0.45 * up * up);
    p.setXYZ(i, x * thin + 0.24 * r * up ** 5, y * (1 + 0.55 * up ** 3) * (y < 0 ? 0.72 : 1), z * thin);
  }
  g.computeVertexNormals();
  b.add(g, colour, [0.16, 0, 0], place(0, r * 0.75, 0));
}

/** A crate for 24 bottles, standing on its short side; `w`, `h` and `d` metres. */
function crate(b: Batter, m: Matrix4, w: number, h: number, d: number): void {
  const t = 0.12;
  b.add(new BoxGeometry(w - 0.5, h - 0.2, d - 0.5), 0x7d0d11, PLASTIC, then(m, place(0, h / 2, 0)));
  for (const side of [0, 1, 2, 3]) {
    const wide = side % 2 === 0 ? w : d;
    const out = (side % 2 === 0 ? d : w) / 2;
    const at = then(m, place(0, 0, 0, (side * Math.PI) / 2));
    for (const [y, high] of [[0.16, 0.32], [h * 0.34, 0.16], [h * 0.62, 0.16], [h - 0.17, 0.34]] as const) b.add(new BoxGeometry(wide, high, t).translate(0, y, out), CRATE, PLASTIC, at);
    const n = Math.round(wide / 0.55);
    for (let k = 0; k <= n; k++) b.add(new BoxGeometry(k % n === 0 ? 0.24 : 0.09, h, t * 1.3).translate((k / n - 0.5) * (wide - 0.2), h / 2, out), CRATE, PLASTIC, at);
    // The grip in the side.
    b.add(new BoxGeometry(wide * 0.36, 0.42, 0.05).translate(0, h * 0.82, out + 0.05), 0x2a0506, FELT, at);
    b.add(new BoxGeometry(wide * 0.42, 0.13, 0.2).translate(0, h * 0.82 + 0.27, out + 0.05), CRATE, PLASTIC, at);
  }
}

/** Where houses have to stay away, x, z and metres, and where something else is built. */
export function follies(track: KartTrack): { readonly kept: readonly (readonly [number, number, number])[]; readonly at: (s: number, lat: number) => Matrix4 } {
  const spot = KartTrack.createSpot();
  /** Stands `lat` metres right of the middle, with +Z towards whoever is coming. */
  const at = (s: number, lat: number): Matrix4 => {
    track.sample(s, spot);
    return place(spot.x - spot.tz * lat, 0, spot.z + spot.tx * lat, Math.atan2(-spot.tx, -spot.tz));
  };
  const near = (s: number, lat: number, far: number): readonly [number, number, number] => {
    const { elements } = at(s, lat);
    return [elements[12]!, elements[14]!, far];
  };
  return {
    at,
    kept: [
      [135, 87, 12], near(STAND(track), 9.4, 6.6), near(ARCH(track), 8, 8.5), near(ARCH(track), -8, 8.5), near(track.pis, 7.3, 4), near(BRIDGE(track), 7.6, 4.8), near(BRIDGE(track), -7.6, 4.8), near(APPLE(track), 10.4, 5.4), near(track.roof, 7, 5.2), near(track.roof, -7, 5.2), [WALL.x, WALL.z, 8],
    ],
  };
}
/** The bridge that goes nowhere, the apple between two houses, and the wall where all the detours end. */
const BRIDGE = (track: KartTrack): number => track.square[0] + 21;
/** The yellow gate stands where Bruges begins. */
const ARCH = (track: KartTrack): number => track.town[0] - 6;
const STAND = (track: KartTrack): number => track.frites + 13;
const APPLE = (track: KartTrack): number => track.square[0] + 46;
const WALL = { x: -8.5, z: 102 } as const;

/** Belgium with a screw loose: everything looks as if it had always been there. */
export class KartFolly {
  readonly group = new Group();
  private readonly pranks: KartPranks;
  private readonly time: { value: number };
  private readonly hats: InstancedMesh;
  private readonly hang: readonly (readonly [Vector3, number])[];
  private readonly roller: Group;
  private readonly rollerSpot: number;
  private readonly bumpers: readonly (readonly [Mesh, Bumper])[];
  private readonly jet: ShaderMaterial;
  private readonly wet: Mesh;
  private readonly m = new Matrix4();
  private readonly spot = KartTrack.createSpot();
  private readonly track: KartTrack;
  private readonly kid: KartKid;

  constructor(side: Roadside, grain: DataTexture, time: { value: number }, pranks: KartPranks, shade: KartShade) {
    this.pranks = pranks;
    this.time = time;
    const { track } = side;
    this.track = track;
    const { at } = follies(track);
    const noise = new Noise(WORLD_SEED + 611);
    const b = new Batter();
    const signs = new Prints();
    const bright = new Prints();
    /** One mesh with the materials of the bakery: they know felt, plastic and brass as well. */
    let stuff: MeshStandardMaterial | null = null;
    const cast = (kit: Batter, name: string): Mesh<BufferGeometry, MeshStandardMaterial> => {
      const mesh = kit.build(grain, time)[1] as Mesh<BufferGeometry, MeshStandardMaterial>;
      stuff ??= mesh.material;
      mesh.material = stuff;
      mesh.name = name;
      return mesh;
    };

    // Detours. All of them lead to a wall.
    const wall = place(WALL.x, 0, WALL.z, Math.PI / 2 - 0.12);
    b.add(new BoxGeometry(11, 4.2, 0.6).translate(0, 2.1, -0.32), 0x6d3a2c, STONE, wall);
    b.add(new BoxGeometry(11.4, 0.22, 0.9).translate(0, 4.3, -0.3), 0x8d8a82, STONE, wall);
    signs.add('brick', 11, 4.2, then(wall, place(0, 2.1, 0)));
    const ways: readonly Print[] = ['left', 'right', 'ahead', 'right', 'back', 'left', 'ahead', 'ahead', 'right', 'left', 'back', 'ahead', 'left', 'right'];
    ways.forEach((way, k) => {
      const [x, z] = [(k % 7) * 1.45 - 4.35 + 0.5 * (noise.hash(k) - 0.5), 1.4 + Math.floor(k / 7) * 1.5 + 0.5 * noise.hash(k + 40)];
      const high = 1.5 + 1.35 * noise.hash(k + 80) + (k < 7 ? 0.9 : 0);
      const lean = then(wall, place(x, 0, z, 0.9 * (noise.hash(k + 120) - 0.5)), new Matrix4().makeRotationZ(0.16 * (noise.hash(k + 160) - 0.5)));
      b.rod(lean, 0.035, high + 0.35, 0x9a9da0, SKIN.steel);
      b.add(new BoxGeometry(1.5, 0.75, 0.03).translate(0, high, 0.03), 0x55585b, SKIN.steel, lean);
      signs.add(way, 1.5, 0.75, then(lean, place(0, high, 0.055)));
    });
    // One that means it: up the roof.
    for (const [s, lat, way] of [[track.roof - 17, 5.9, 'ahead'], [track.roof - 11, -5.9, 'ahead'], [track.frites - 24, 6, 'back']] as const) {
      const post = at(s, lat);
      b.rod(post, 0.045, 2.6, 0x9a9da0, SKIN.steel);
      signs.add(way, 1.9, 0.95, then(post, place(0, 2.2, 0.06)));
      b.add(new BoxGeometry(1.9, 0.95, 0.04).translate(0, 2.2, 0.02), 0x55585b, SKIN.steel, post);
    }

    // The gate, with somebody behind it who is hungry.
    const gate = at(ARCH(track), 0);
    buildGate(b, gate);
    for (const end of [1, -1]) {
      const board = then(gate, new Matrix4().makeTranslation(0, GATE.high - 0.55, end * (GATE.deep / 2 + 0.62)), new Matrix4().makeRotationY(end > 0 ? 0 : Math.PI));
      b.add(new BoxGeometry(7.4, 1.7, 0.2).translate(0, 0, -0.12), GREEN, [0.4, 0, 0], board);
      signs.add('feast', 7, 1.45, board);
    }
    this.kid = new KartKid(then(gate, new Matrix4().makeTranslation(0, GATE.high + 0.7, -0.9), new Matrix4().makeScale(0.66, 0.66, 0.66)), grain, time, 'bite');
    const outline = (m: Matrix4, w: number, d: number): Point[] => ([[-w, -d], [w, -d], [w, d], [-w, d]] as const).map(([x, z]) => {
      const p = new Vector3(x / 2, 0, z / 2).applyMatrix4(m);
      return [p.x, p.z];
    });
    shade.cast(outline(gate, GATE.half * 2, GATE.deep), 0, GATE.high);
    shade.cast(outline(gate, 8.5, 7.5), GATE.high, GATE.high + 9.5);
    shade.cast(outline(at(STAND(track), 9.4), 3, 6.4), 0, 3.4);
    shade.cast(outline(at(APPLE(track), 10.4), 5, 5), 0.6, 6.6);
    shade.cast(outline(at(BRIDGE(track), 0), 21, 4.6), 6, 7.6);
    for (const lat of [-7.4, 7.4]) shade.cast(outline(at(BRIDGE(track), lat), 3.6, 3), 0, 6);

    // Cones with a hat on, very correct.
    const cone = (m: Matrix4, k: number): void => {
      b.add(new BoxGeometry(0.5, 0.05, 0.5).translate(0, 0.03, 0), 0xd9480f, PLASTIC, m);
      for (const [low, high, colour] of [[0.05, 0.3, 0xe2500f], [0.3, 0.46, 0xeeeae0], [0.46, 0.6, 0xe2500f], [0.6, 0.72, 0xeeeae0], [0.72, 0.86, 0xe2500f]] as const) b.add(new CylinderGeometry(0.2 - high * 0.19, 0.2 - low * 0.19, high - low, 16, 1, true).translate(0, (low + high) / 2, 0), colour, PLASTIC, m);
      bowler(b, then(m, place(0, 0.8, 0, k)), 0.2);
    };
    for (let k = 0; k < 11; k++) cone(then(wall, place(k * 1.05 - 5.2, 0, 5.4 + 0.5 * noise.hash(k + 7))), k);
    for (let k = 0; k < 9; k++) for (const lat of [-5.35, 5.35]) cone(at(track.roof - 24 + k * 1.7, lat), k + lat);

    // The ends of the roof that the road goes over: gables of brick with a window, a chimney, an aerial.
    track.sample(track.roof, this.spot);
    for (const s of [-1, 1]) {
      const gable = then(at(track.roof, s * 4.95), place(0, 0, 0, (s * Math.PI) / 2));
      b.add(new BoxGeometry(1.1, 1.3, 0.12).translate(0, 0.85, 0), 0xe7dfca, SKIN.wood, gable);
      b.lamp(then(gable, new Matrix4().makeTranslation(0, 0.85, 0.05), new Matrix4().makeScale(1, 1.2, 0.09)), 0.52);
      b.add(new BoxGeometry(0.07, 1.2, 0.1).translate(0, 0.85, 0.06), 0xe7dfca, SKIN.wood, gable);
      const stack = at(track.roof + s * 3.2, s * 5.6);
      b.add(new BoxGeometry(0.9, 3.4, 0.9).translate(0, 1.7, 0), 0x7f4030, STONE, stack);
      b.add(new BoxGeometry(1.1, 0.16, 1.1).translate(0, 3.45, 0), 0xb5a88f, STONE, stack);
      for (const x of [-0.2, 0.2]) b.rod(then(stack, place(x, 3.5, 0)), 0.13, 0.5, 0xa9573a, STONE, 0.16);
    }

    // The chip stand, green, lit, and never closed.
    const stand = then(at(STAND(track), 9.4), place(0, 0, 0, -Math.PI / 2));
    const [w, h, d] = [6.4, 2.9, 3];
    b.add(new BoxGeometry(w, h, d).translate(0, h / 2 + 0.2, 0), GREEN, [0.4, 0, 0], stand);
    for (let x = -w / 2; x <= w / 2; x += 0.4) b.add(new BoxGeometry(0.05, h, 0.04).translate(x, h / 2 + 0.2, d / 2), 0x174b30, [0.4, 0, 0], stand);
    b.add(new BoxGeometry(w + 0.8, 0.14, d + 1).translate(0, h + 0.27, 0.1), 0xd9d4c5, [0.5, 0, 0], stand);
    b.shine([[-2.4, 1.25], [1.3, 1.25], [1.3, 2.5], [-2.4, 2.5]].map(([x, y]) => new Vector3(x, y, d / 2 + 0.04).applyMatrix4(stand)) as [Vector3, Vector3, Vector3, Vector3]);
    b.add(new BoxGeometry(4.1, 0.09, 0.6).translate(-0.55, 1.2, d / 2 + 0.3), STEEL, SKIN.steel, stand);
    for (const x of [-1.6, -0.5, 0.6]) b.add(new BoxGeometry(0.06, 1.25, 0.06).translate(x, 1.87, d / 2 + 0.06), GREEN, [0.4, 0, 0], stand);
    // Somebody is in there, in a hat.
    b.add(new CapsuleGeometry(0.32, 0.5, 4, 12).translate(-1.05, 1.5, d / 2 - 0.02), 0x20242a, FELT, stand);
    b.add(new SphereGeometry(0.2, 14, 10).translate(-1.05, 2.07, d / 2 + 0.06), 0xd9a889, [0.6, 0, 0], stand);
    bowler(b, then(stand, place(-1.05, 2.18, d / 2 + 0.06)), 0.27);
    for (let k = 0; k < 9; k++) b.add(new BoxGeometry(0.48, 0.05, 1.1).rotateX(0.42).translate(-2.45 + k * 0.48, 2.75, d / 2 + 0.55), k % 2 === 0 ? 0xe8b923 : 0xb3241d, SKIN.cloth, stand);
    bright.add('board', 5, 1.25, then(stand, place(0, h + 1.02, d / 2 + 0.3)));
    b.add(new BoxGeometry(5.1, 1.35, 0.1).translate(0, h + 1.02, d / 2 + 0.23), 0x5e1713, [0.5, 0, 0], stand);
    bright.add('menu', 1.15, 1.15, then(stand, place(2.35, 1.85, d / 2 + 0.05)));
    chips(b, then(stand, new Matrix4().makeTranslation(2.1, h + 0.35, -0.5), new Matrix4().makeRotationZ(-0.12)), 2.1);

    // The apple.
    const apple = then(at(APPLE(track), 10.4), new Matrix4().makeTranslation(0, 3.6, 0), new Matrix4().makeRotationZ(0.13), new Matrix4().makeRotationX(0.1));
    const flesh = new SphereGeometry(1, 48, 36);
    const p = flesh.attributes.position!;
    const rgb = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const flat = Math.hypot(x, z);
      const turn = Math.atan2(z, x);
      const dent = 0.42 * Math.exp(-(flat * flat) / 0.07) * Math.sign(y);
      const wide = (1 + 0.1 * y - 0.04 * y * y) * (1 + 0.025 * Math.cos(turn * 5) * (1 - y));
      p.setXYZ(i, MathUtils.clamp(x * wide * 3.55, -3.25, 3.25), (y - dent) * 3.75, z * wide * 3.5);
      const speck = 0.88 + 0.16 * noise.simplex2(turn * 5, y * 2) + 0.2 * noise.hash(i) ** 8;
      const red = Math.max(0, noise.simplex2(turn * 0.8 + 3, y * 1.2)) * 0.12;
      rgb.set([0.17 * speck + red, 0.36 * speck, 0.035 * speck], i * 3);
    }
    flesh.computeVertexNormals();
    b.coat(flesh.applyMatrix4(apple), rgb, [0.2, 0, 0]);
    b.add(new CylinderGeometry(0.16, 0.1, 1.3, 9).rotateZ(-0.25).translate(0.12, 2.9, 0), 0x3f2a18, SKIN.wood, apple);
    b.add(sheet(10, 6, (u, v, out) => out.set(0.3 + u * 2.4, 3.3 + 0.7 * Math.sin(u * 2.6) + 0.35 * (v * 2 - 1) ** 2, (v - 0.5) * 1.5 * Math.sin(Math.PI * u ** 0.8))), 0x2f6b22, SKIN.leaf, apple);

    // A bridge for a road that never came, on two beer crates.
    const span = at(BRIDGE(track), 0);
    for (const x of [-7.4, 7.4]) {
      crate(b, then(span, place(x, 0, 0)), 3.6, 2.95, 3);
      crate(b, then(span, place(x + 0.12, 2.95, 0.06, 0.05)), 3.6, 2.95, 3);
      for (let k = 0; k < 6; k++) b.rod(then(span, place(x - 1.25 + (k % 3) * 1.25, 5.85, k < 3 ? -0.6 : 0.7)), 0.15, 0.02, 0x4a2c10, [0.1, 0, 0], 0.34);
    }
    b.add(new BoxGeometry(21, 0.75, 4.6).translate(1.2, 6.4, 0), 0x9a958a, STONE, span);
    for (const z of [-2.2, 2.2]) {
      b.add(new BoxGeometry(21, 0.95, 0.24).translate(1.2, 7.2, z), 0xa8a398, STONE, span);
      for (let x = -8; x < 11; x += 1.5) b.add(new BoxGeometry(0.05, 0.6, 0.28).translate(x, 7.2, z), 0x7f7a70, STONE, span);
    }
    for (let k = 0; k < 14; k++) for (const end of [-1, 1]) b.add(new CylinderGeometry(0.025, 0.025, 1 + 0.9 * noise.hash(k + 300), 5).rotateZ(Math.PI / 2 + 0.4 * (noise.hash(k + 330) - 0.5)).translate(1.2 + end * 10.9, 6.2 + 0.4 * (k % 2), -2 + k * 0.31), 0x6b3a20, STONE, span);

    // A lamp post that got tired, and brought an umbrella.
    for (const [s, lat, lean] of [[track.roof + 17, 6.1, 0.262], [track.square[0] + 62, -6.1, -0.262]] as const) {
      const post = then(at(s, lat), new Matrix4().makeRotationZ(lean));
      b.rod(post, 0.07, 4.4, 0x16271f, SKIN.iron, 0.17);
      b.add(new CylinderGeometry(0.2, 0.28, 0.5, 12).translate(0, 0.25, 0), 0x16271f, SKIN.iron, post);
      b.lamp(then(post, new Matrix4().makeTranslation(0, 4.75, 0), new Matrix4().makeScale(0.8, 1.2, 0.8)), 0.3);
      b.add(new ConeGeometry(0.36, 0.34, 6).translate(0, 5.22, 0), 0x16271f, SKIN.iron, post);
      // An arm of iron holds the umbrella upright over the lamp.
      const way = Math.sign(lat);
      b.add(new CylinderGeometry(0.05, 0.05, 1.1, 8).rotateZ(way * 1.1).translate(way * 0.5, 3.5, 0), 0x16271f, SKIN.iron, post);
      const grip = then(post, new Matrix4().makeTranslation(way * 1, 3.75, 0), new Matrix4().makeRotationZ(-lean * 1.5));
      b.rod(grip, 0.03, 2.5, 0x3a2414, SKIN.wood);
      b.add(new TorusGeometry(0.14, 0.03, 6, 12, Math.PI).rotateX(Math.PI).translate(0.14, 0, 0), 0x3a2414, SKIN.wood, grip);
      b.add(sheet(40, 6, (u, v, out) => {
        const a = u * Math.PI * 2;
        const rib = Math.abs(Math.sin(a * 4));
        const t = v * 1.15;
        const r = 1.55 * Math.sin(t) * (1 - 0.06 * rib * v);
        return out.set(Math.cos(a) * r, 1.55 + Math.cos(t) * 1.05 + 0.1 * rib * v * v, -Math.sin(a) * r);
      }), BLACK, [0.45, 0, 0], grip);
    }

    // The boy on the corner, in the raincoat that he wears today.
    const { fountain } = pranks;
    track.sample(fountain.s, this.spot);
    const boy = then(place(fountain.x, 0, fountain.z, Math.atan2(this.spot.tz, -this.spot.tx)));
    const bronze: Skin = [0.36, 0.9, 0];
    b.add(new LatheGeometry(([[1.1, 0], [1.1, 0.3], [0.9, 0.36], [0.72, 0.6], [0.7, 1.5], [0.86, 1.7], [0.9, 1.9], [0, 1.92]] as const).map(([a, y]) => new Vector2(a, y)), 8), 0xa39a88, STONE, boy);
    b.add(new BoxGeometry(2.7, 4.4, 0.4).translate(0, 2.2, -1.25), 0xb3aa97, STONE, boy);
    b.add(new CylinderGeometry(1.35, 1.35, 0.4, 24, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 4.4, -1.25), 0xb3aa97, STONE, boy);
    b.add(new CylinderGeometry(1, 1, 3.6, 20, 1, true, Math.PI / 2, Math.PI).translate(0, 3, -0.95), 0x716a5d, STONE, boy);
    const figure = then(boy, new Matrix4().makeTranslation(0, 1.92, 0), new Matrix4().makeScale(1.15, 1.15, 1.15));
    for (const x of [-0.13, 0.13]) {
      b.add(new CapsuleGeometry(0.1, 0.5, 4, 10).translate(x, 0.32, 0), 0x6d4a24, bronze, figure);
      b.add(new CapsuleGeometry(0.1, 0.14, 4, 10).rotateX(Math.PI / 2).translate(x, 0.08, 0.07), 0x2a2622, [0.3, 0, 0], figure);
    }
    b.add(new CylinderGeometry(0.2, 0.42, 0.95, 18, 1, true).translate(0, 0.92, 0), 0xd9a514, [0.3, 0, 0], figure);
    b.add(new SphereGeometry(0.21, 14, 8).translate(0, 1.38, 0), 0xd9a514, [0.3, 0, 0], figure);
    for (const x of [-1, 1]) b.add(new CapsuleGeometry(0.09, 0.42, 4, 10).rotateZ(x * 0.5).rotateX(-0.7).translate(x * 0.27, 1.1, 0.16), 0xc99710, [0.3, 0, 0], figure);
    b.add(new SphereGeometry(0.21, 18, 14).scale(0.95, 1.08, 1).translate(0, 1.72, 0.02), 0x7a5228, bronze, figure);
    b.add(new SphereGeometry(0.04, 8, 6).translate(0, 1.7, 0.23), 0x7a5228, bronze, figure);
    bowler(b, then(figure, place(0, 1.8, 0)), 0.29);

    // The easel over the road. Whoever painted this looked very well.
    const easel = at(track.canvas, 0);
    const [pw, ph, py] = [9.3, 4.9, 2.75];
    for (const x of [-1, 1]) {
      const leg = then(easel, new Matrix4().makeTranslation(x * 5.75, 0, 0.1), new Matrix4().makeRotationZ(x * 0.1));
      b.add(new BoxGeometry(0.24, 7, 0.24).translate(0, 3.5, 0), 0x9a6b3c, SKIN.wood, leg);
      b.add(new BoxGeometry(0.2, 6.6, 0.2).rotateX(-0.4).translate(0, 3.1, -1.4), 0x9a6b3c, SKIN.wood, leg);
      b.add(new BoxGeometry(0.11, ph + 0.1, 0.16).translate(x * (pw / 2 + 0.02), py, 0), 0xe9e4d6, SKIN.cloth, easel);
      for (let y = 0; y < 10; y++) b.add(new CylinderGeometry(0.035, 0.035, 0.03, 8).rotateZ(Math.PI / 2).translate(x * (pw / 2 + 0.09), 0.5 + y * 0.5, 0), 0x8d8f92, SKIN.steel, easel);
    }
    b.add(new BoxGeometry(pw + 0.15, 0.11, 0.16).translate(0, py + ph / 2, 0), 0xe9e4d6, SKIN.cloth, easel);
    b.add(new BoxGeometry(11.2, 0.26, 0.3).translate(0, 6.05, 0.05), 0x9a6b3c, SKIN.wood, easel);
    b.add(new BoxGeometry(0.5, 1.4, 0.34).translate(0, 5.9, 0.08), 0x9a6b3c, SKIN.wood, easel);
    // And a small one at the water.
    const small = place(120.5, 0.55, 111.6, 2.5);
    b.add(new BoxGeometry(2.5, 0.07, 0.1).translate(0, 2.32, 0), 0xe9e4d6, SKIN.cloth, small);
    for (const x of [-1, 1]) {
      b.add(new BoxGeometry(0.07, 1.65, 0.1).translate(x * 1.24, 1.5, 0), 0xe9e4d6, SKIN.cloth, small);
      b.add(new BoxGeometry(0.1, 2.9, 0.1).rotateZ(x * -0.16).translate(x * 0.75, 1.2, -0.14), 0x9a6b3c, SKIN.wood, small);
    }
    b.add(new BoxGeometry(2.7, 0.1, 0.26).translate(0, 0.64, 0.02), 0x9a6b3c, SKIN.wood, small);
    const canvasOf = (m: Matrix4, wide: number, high: number, y: number): BufferGeometry => {
      const g = new PlaneGeometry(wide, high).translate(0, y, 0.02);
      return g.setAttribute('uv', new BufferAttribute(Float32Array.from({ length: 8 }, (_, i) => g.attributes.uv!.array[i]! * (i % 2 === 0 ? wide : high)), 2)).applyMatrix4(m);
    };
    // The painting is what stands behind it, seen through strokes of a brush: that way it fits from every side.
    const painting = new Mesh(mergeGeometries([canvasOf(easel, pw, ph, py), canvasOf(small, 2.42, 1.6, 1.5)]), new ShaderMaterial({
      transparent: true, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: DstColorFactor, blendDst: SrcColorFactor,
      uniforms: { uGrain: { value: grain } },
      vertexShader: 'varying vec2 vAt;\nvoid main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uGrain;
        varying vec2 vAt;
        void main() {
          // Short strokes, each patch in a direction of its own.
          float turn = 6.28 * texture2D(uGrain, vAt * 0.031).r;
          vec2 along = vec2(cos(turn), sin(turn));
          float stroke = texture2D(uGrain, vec2(dot(vAt, along) * 0.1, dot(vAt, vec2(-along.y, along.x)) * 0.62)).r;
          float dab = texture2D(uGrain, vAt * 0.17 + 0.4).r;
          vec2 weave = abs(sin(vAt * 150.0));
          float close_ = 1.0 - smoothstep(0.004, 0.02, fwidth(vAt.x));
          float paint = 1.0 + 0.95 * (stroke - 0.5) + 0.4 * (dab - 0.5) + 0.09 * (weave.x + weave.y - 1.0) * close_;
          // Oil and varnish: warmer, and a little richer than the world.
          gl_FragColor = vec4(vec3(1.1, 1.0, 0.86) * paint * 0.54, 1.0);
        }`,
    }));
    painting.renderOrder = 3;
    painting.name = 'Painting';

    // A door in the air over the canal, ajar.
    const door = place(129.5, 1.35, 119.4, 1.95);
    for (const x of [-0.86, 0.86]) b.add(new BoxGeometry(0.2, 3.5, 0.3).translate(x, 1.75, 0), 0xe8e2d2, SKIN.wood, door);
    b.add(new BoxGeometry(2.1, 0.24, 0.36).translate(0, 3.58, 0), 0xe8e2d2, SKIN.wood, door);
    b.add(new BoxGeometry(2, 0.1, 0.5).translate(0, -0.02, 0.05), 0x8d8a82, STONE, door);
    b.add(new BoxGeometry(1.2, 0.05, 0.6).translate(0, 0.05, 0.62), 0x6b5230, SKIN.cloth, door);
    bright.add('night', 1.54, 3.44, then(door, place(0, 1.74, -0.02)));
    const leaf = then(door, new Matrix4().makeTranslation(-0.77, 0, 0.12), new Matrix4().makeRotationY(-1.15));
    b.add(new BoxGeometry(1.52, 3.4, 0.09).translate(0.76, 1.73, 0), 0x23503f, [0.3, 0, 0], leaf);
    for (const [y, high] of [[0.75, 1.1], [2.45, 1.5]] as const) for (const x of [0.4, 1.12]) b.add(new BoxGeometry(0.52, high, 0.13).translate(x, y, 0), 0x1c4335, [0.3, 0, 0], leaf);
    b.ball(then(leaf, place(1.38, 1.65, 0.11)), 0.07, 0xc99a45, SKIN.brass);

    const print = new Picture(atlas(noise), SRGBColorSpace, 8);
    const boards = new Mesh(signs.build(), new MeshStandardMaterial({ map: print, roughness: 0.5, side: 2 }));
    boards.receiveShadow = true;
    boards.name = 'Detours';
    const lit = new Mesh(bright.build(), new MeshBasicMaterial({ map: print, side: 2 }));
    lit.name = 'FollyLight';

    const all = b.build(grain, time);
    const still = all[1] as Mesh<BufferGeometry, MeshStandardMaterial>;
    stuff = still.material;
    still.name = 'Follies';

    // Hats that wait in the air, in rows, at a loss for heads.
    const hatKit = new Batter();
    bowler(hatKit, new Matrix4(), 1);
    const hat = cast(hatKit, 'Hat');
    const hang: (readonly [Vector3, number])[] = [];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++) hang.push([new Vector3(4 + k * 4.4 + (row % 2) * 2.2, 5.6 + row * 3.4 + 0.8 * noise.hash(k + row * 9), 112.5 + row * 7.5 + 2 * noise.hash(k + row * 9 + 50)), 0.55 + 0.2 * noise.hash(k + row * 9 + 90)]);
    for (let s = track.town[0] + 10; s < track.square[0] - 6; s += 6.5) {
      const { elements } = at(s, 5 * (noise.hash(s) - 0.5) * 2);
      hang.push([new Vector3(elements[12], 6.6 + 2.4 * noise.hash(s + 1), elements[14]), 0.5]);
    }
    this.hang = hang;
    this.hats = new InstancedMesh(hat.geometry, stuff, hang.length);
    this.hats.instanceMatrix.setUsage(DynamicDrawUsage);
    this.hats.frustumCulled = false;
    this.hats.name = 'Hats';

    // The smallest road roller of the department of works, three metres up.
    const works = new Batter();
    const yellow = 0xe0a411;
    works.add(new BoxGeometry(0.62, 0.42, 1).translate(0, 0.62, -0.2), yellow, [0.35, 0, 0]);
    works.add(new BoxGeometry(0.5, 0.2, 0.7).translate(0, 0.52, 0.6), yellow, [0.35, 0, 0]);
    works.add(new CylinderGeometry(0.34, 0.34, 0.78, 28).rotateZ(Math.PI / 2).translate(0, 0.34, 0.86), STEEL, SKIN.steel);
    for (const x of [-0.32, 0.32]) {
      works.add(new CylinderGeometry(0.33, 0.33, 0.2, 22).rotateZ(Math.PI / 2).translate(x, 0.33, -0.55), 0x1a1a1c, STONE);
      works.add(new CylinderGeometry(0.16, 0.16, 0.22, 16).rotateZ(Math.PI / 2).translate(x, 0.33, -0.55), yellow, [0.35, 0, 0]);
      works.add(new BoxGeometry(0.05, 0.12, 1).translate(x * 1.3, 0.4, 0.62), yellow, [0.35, 0, 0]);
      for (const z of [-0.6, 0.18]) works.rod(place(x * 0.85, 0.8, z), 0.018, 0.85, 0x1a1a1c, SKIN.iron);
    }
    works.add(new BoxGeometry(0.7, 0.05, 1).translate(0, 1.67, -0.2), yellow, [0.35, 0, 0]);
    works.add(new TorusGeometry(0.13, 0.018, 6, 16).rotateX(-1).translate(0, 1.05, 0.12), 0x1a1a1c, PLASTIC);
    works.add(new BoxGeometry(0.3, 0.08, 0.3).translate(0, 0.88, -0.3), 0x1a1a1c, PLASTIC);
    works.add(new SphereGeometry(0.05, 8, 6).translate(0, 1.74, -0.2), 0xff7a10, PLASTIC);
    this.roller = new Group();
    this.roller.add(cast(works, 'RoadRoller'));
    this.roller.scale.setScalar(1.25);
    this.rollerSpot = track.square[0] + 36;

    this.bumpers = pranks.bumpers.map((bumper) => {
      const kit = new Batter();
      if (bumper.kind === 'fries') chips(kit, new Matrix4(), 1.75);
      else dollop(kit, bumper.kind === 'mayonnaise' ? 0xf2e3a4 : 0xe08a4e, 0.62);
      const mesh = cast(kit, bumper.kind);
      mesh.castShadow = true;
      return [mesh, bumper] as const;
    });

    // The water: a bent rope of it, drops where it lands, and a wet spot that goes along.
    const rope = new CylinderGeometry(1, 1, 1, 9, 26, true).translate(0, 0.5, 0);
    const drops = 70;
    const spray = new InstancedBufferGeometry();
    const ball = new SphereGeometry(1, 6, 4);
    spray.index = ball.index;
    spray.setAttribute('position', ball.attributes.position!);
    spray.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: drops * 3 }, (_, i) => noise.hash(i + 700)), 3));
    spray.instanceCount = drops;
    const uniforms = { uTime: time, uFrom: { value: new Vector3(fountain.x + this.spot.tz * 0.55, 3.05, fountain.z - this.spot.tx * 0.55) }, uTo: { value: new Vector3() }, uGrain: { value: grain } };
    const water = (vertex: string): ShaderMaterial => new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms,
      vertexShader: `uniform float uTime;\nuniform vec3 uFrom, uTo;\nvarying vec3 vN;\nvarying vec3 vLook;\n${vertex}`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uGrain;
        uniform float uTime;
        varying vec3 vN;
        varying vec3 vLook;
        void main() {
          float rim = pow(1.0 - abs(normalize(vN).z), 1.6);
          float run = texture2D(uGrain, vec2(vLook.x * 0.3, vLook.y * 0.5 - uTime * 0.9)).r;
          vec3 c = mix(vec3(0.42, 0.58, 0.68), vec3(1.0), clamp(rim + smoothstep(0.55, 0.75, run), 0.0, 1.0));
          gl_FragColor = vec4(c, clamp(0.38 + 0.5 * rim + 0.5 * smoothstep(0.5, 0.75, run), 0.0, 0.92) * vLook.z);
          #include <colorspace_fragment>
        }`,
    });
    this.jet = water(/* glsl */ `
      vec3 way(float t) { return mix(uFrom, uTo, t) + vec3(0.0, 4.0 * 0.95 * t * (1.0 - t), 0.0); }
      void main() {
        float t = position.y;
        vec3 p = way(t);
        vec3 ahead = normalize(way(t + 0.01) - p);
        vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)));
        vec3 up = cross(side, ahead);
        float r = 0.045 + 0.09 * t * t + 0.02 * sin(t * 40.0 - uTime * 30.0);
        vec3 n = side * position.x + up * position.z;
        vN = mat3(viewMatrix) * n;
        vLook = vec3(atan(position.x, position.z), t * 5.0, 1.0 - 0.35 * t);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + n * r, 1.0);
      }`);
    const beam = new Mesh(rope, this.jet);
    const splash = new Mesh(spray, water(/* glsl */ `
      attribute vec3 aSeed;
      void main() {
        float t = fract(uTime * (1.5 + aSeed.z) + aSeed.x);
        float a = aSeed.y * 6.283;
        vec3 p = uTo + vec3(cos(a) * (0.3 + 1.1 * aSeed.z) * t, (1.2 + 2.2 * aSeed.x) * t - 3.6 * t * t + 0.03, sin(a) * (0.3 + 1.1 * aSeed.z) * t);
        vN = mat3(viewMatrix) * position;
        vLook = vec3(aSeed.xy * 9.0, 1.0 - t * t);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + position * (0.02 + 0.035 * aSeed.z), 1.0);
      }`));
    beam.name = 'Jet';
    splash.name = 'JetSpray';
    for (const mesh of [beam, splash]) {
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
    }
    this.wet = new Mesh(new CircleGeometry(1.6, 28).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.05, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    this.wet.name = 'WetSpot';
    this.wet.receiveShadow = true;

    this.group.add(still, all[2]!, boards, lit, painting, this.hats, this.roller, ...this.bumpers.map(([mesh]) => mesh), this.wet, beam, splash, this.kid.group, KartFolly.clouds(track, at, grain, noise));
    this.group.name = 'Folly';
  }

  /** Clouds that came down to have a look: soft balls that are lit from one side. */
  private static clouds(track: KartTrack, at: (s: number, lat: number) => Matrix4, grain: DataTexture, noise: Noise): Mesh {
    const from: number[] = [];
    const seed: number[] = [];
    let n = 0;
    const cloud = (x: number, y: number, z: number, big: number): void => {
      for (let k = 0; k < 13; k++) {
        const a = noise.hash(n * 5) * 6.283;
        const r = Math.sqrt(noise.hash(n * 5 + 1));
        const size = big * (0.95 - 0.5 * r) * (0.75 + 0.5 * noise.hash(n * 5 + 2));
        from.push(x + Math.cos(a) * r * big * 1.9, y + (size - big * 0.55) * 0.55, z + Math.sin(a) * r * big * 0.9, size);
        seed.push(noise.hash(n * 5 + 3), noise.hash(n * 5 + 4));
        n++;
      }
    };
    for (let k = 0; k < 8; k++) {
      const { elements } = at(track.town[0] + 14 + k * 34, (k % 2 === 0 ? 1 : -1) * (3 + 3 * noise.hash(k + 70)));
      cloud(elements[12]!, 7.2 + 2.2 * noise.hash(k + 80), elements[14]!, 1.5 + 0.7 * noise.hash(k + 90));
    }
    for (const [x, y, z, big] of [[12, 9, 122, 2.6], [30, 11.5, 130, 3], [22, 7.6, 116, 1.7]] as const) cloud(x, y, z, big);
    const g = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(2, 2);
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position!);
    g.setAttribute('aFrom', new InstancedBufferAttribute(new Float32Array(from), 4));
    g.setAttribute('aSeed', new InstancedBufferAttribute(new Float32Array(seed), 2));
    g.instanceCount = n;
    const mesh = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uGrain: { value: grain } },
      vertexShader: /* glsl */ `
        attribute vec4 aFrom;
        attribute vec2 aSeed;
        varying vec2 vAt;
        varying vec3 vLook;
        void main() {
          vec4 view = viewMatrix * vec4(aFrom.xyz, 1.0);
          vAt = position.xy;
          vLook = vec3(aSeed * 7.0, smoothstep(1.5, 6.0, -view.z));
          view.xy += position.xy * aFrom.w;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uGrain;
        varying vec2 vAt;
        varying vec3 vLook;
        void main() {
          float r = length(vAt);
          if (r > 1.0) discard;
          float curl = texture2D(uGrain, vAt * 0.09 + vLook.xy).r + 0.5 * texture2D(uGrain, vAt * 0.27 + vLook.yx).r;
          float body = smoothstep(0.0, 0.55, (1.0 - r) + 0.55 * (curl - 0.75));
          float light = clamp(0.62 + 0.42 * vAt.y - 0.12 * vAt.x + 0.5 * (curl - 0.75), 0.0, 1.0);
          gl_FragColor = vec4(mix(vec3(0.56, 0.62, 0.7), vec3(1.0, 0.97, 0.92), light), body * 0.8 * vLook.z * smoothstep(1.0, 0.8, r));
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.name = 'LowClouds';
    return mesh;
  }

  update(eye: Vector3): void {
    this.kid.update(eye);
    const { m, pranks, spot, track, wet } = this;
    const t = this.time.value;
    this.hang.forEach(([p, size], i) => {
      m.makeRotationY(0.4 * Math.sin(t * 0.2 + i)).scale(HAT.setScalar(size)).setPosition(p.x, p.y + 0.35 * Math.sin(t * 0.6 + i * 1.7), p.z);
      this.hats.setMatrixAt(i, m);
    });
    this.hats.instanceMatrix.needsUpdate = true;
    // It rolls to and fro over nothing.
    const s = this.rollerSpot + 6 * Math.sin(t * 0.22);
    track.sample(s, spot);
    this.roller.position.set(spot.x + spot.tz * 1.6, 3 + 0.14 * Math.sin(t * 1.3), spot.z - spot.tx * 1.6);
    this.roller.rotation.set(0.05 * Math.sin(t * 1.1), Math.atan2(spot.tx, spot.tz), 0.04 * Math.sin(t * 0.9));
    this.roller.updateMatrix();
    for (const [mesh, b] of this.bumpers) {
      // It gives way, and shakes until it has come to rest.
      const hit = Math.exp(-b.since * 3.2) * Math.sin(b.since * 21) * (b.since < 3 ? 1 : 0);
      const idle = 0.05 * Math.sin(pranks.time * 3.1 + b.s);
      const flat = 1 - 0.32 * hit + (b.kind === 'fries' ? 0.02 : 0.09) * Math.sin(pranks.time * 5 + b.s);
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.set(idle + 0.25 * hit, b.s, 0.06 * Math.cos(pranks.time * 2.6 + b.s) + 0.2 * hit);
      mesh.scale.set(1 / Math.sqrt(flat), flat, 1 / Math.sqrt(flat));
      mesh.updateMatrix();
    }
    const { x, y, z } = pranks.splash;
    (this.jet.uniforms.uTo!.value as Vector3).set(x, y + 0.02, z);
    wet.position.set(x, y + 0.012, z);
    wet.updateMatrix();
  }
}

const HAT = new Vector3();
