import type { Object3D } from 'three';
import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CircleGeometry, Color, CylinderGeometry, type DataTexture, ExtrudeGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry,
  Quaternion, SphereGeometry, SRGBColorSpace, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Picture } from '../core/Picture.ts';
import { COPPER, CREAM, CRUST, place, sheet, SKIN, SUGAR, then, type Batter, type Crust, type Skin } from './KartBatter.ts';
import { bowler } from './KartFolly.ts';
import { lantern } from './KartGate.ts';
import { board, grip } from './KartIron.ts';
import { SHADE_GLSL, SHADED_GLSL, type KartShade, type Point } from './KartShade.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';
import { BUMP_GLSL } from './Sweep.ts';

/** The square before the gate: from and to, x and z. The grass leaves it out. */
export const SQUARE = [-34, 40, 41.2, 98] as const;
/** Is this spot part of the square? */
export const SQUARE_GLSL = /* glsl */ `
  bool onSquare(vec2 at) { return at.x > ${SQUARE[0].toFixed(1)} && at.x < ${SQUARE[1].toFixed(1)} && at.y > ${SQUARE[2].toFixed(1)} && at.y < ${SQUARE[3].toFixed(1)}; }`;

const STONE = 0xc4b698;
const ROUGH: Skin = [0.86, 0, 0];
const PAINTED: Skin = [0.4, 0, 0];
const GLASS: Skin = [0.06, 0.2, 0];
const POST: Skin = [0.42, 0.45, 0];
const BLACK = 0x1c1d1f;
const BATTER = 0xe2b766;
/** Middle of the great iron, the way it opens, and half its size. */
const IRON = { x: 5.5, z: 63, turn: -1.12, half: 5.6 } as const;

interface House {
  readonly w: number;
  readonly floors: number;
  readonly crust: Crust;
  readonly shop: number;
  readonly awning: number;
}

/** One sash of dark wood with a cross in it, a stone sill and sugar on the sill. */
function sash(b: Batter, m: Matrix4, w: number, h: number, lit: boolean): void {
  const wood = 0x3f2614;
  b.add(new BoxGeometry(w + 0.2, h + 0.2, 0.16), wood, PAINTED, m);
  if (lit) b.shine([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => new Vector3(x, y, 0.095).applyMatrix4(m)) as [Vector3, Vector3, Vector3, Vector3]);
  else b.add(new PlaneGeometry(w, h).translate(0, 0, 0.095), 0x2a3a44, GLASS, m);
  b.add(new BoxGeometry(0.09, h, 0.08).translate(0, 0, 0.11), wood, PAINTED, m);
  b.add(new BoxGeometry(w, 0.09, 0.08).translate(0, h * 0.14, 0.11), wood, PAINTED, m);
  b.add(new BoxGeometry(w + 0.5, 0.15, 0.42).translate(0, -h / 2 - 0.16, 0.12), STONE, ROUGH, m);
  b.add(new BoxGeometry(w + 0.36, 0.09, 0.34).translate(0, -h / 2 - 0.05, 0.14), SUGAR, SKIN.sugar, m);
}

/** A house with a stepped gable, baked: walls of waffle, a roof of red tiles under icing sugar and a shop below. The front faces +Z. */
function gabled(b: Batter, m: Matrix4, { w, floors, crust, shop, awning }: House): number {
  const [ground, storey, d] = [3.5, 2.9, 5];
  const h = ground + floors * storey;
  const front = then(m, place(0, 0, d / 2));
  const cell = 0.62;
  const cols = Math.round(w / cell);
  const [rows, bays] = [Math.round((h - ground) / cell), w > 6.2 ? 3 : 2];
  const bay = (k: number): number => ((k + 0.5) / bays - 0.5) * (w - 0.5);
  b.bake(new BoxGeometry(w - 0.06, h, d - 0.4).translate(0, h / 2, -0.15), crust[2], m);
  // No pits where a window comes.
  b.waffle(then(front, place(0, (h + ground) / 2, 0)), w, h - ground, 0.5, {
    cols, rows, crust, pit: 0.2, ridge: 0.17, smooth: true,
    skip: (c, r) => {
      const [x, y] = [((c + 0.5) / cols - 0.5) * w, ((r + 0.5) / rows) * (h - ground)];
      const high = (y % storey) - 1.45;
      return Math.abs(high) < 0.72 && Array.from({ length: bays }, (_, k) => bay(k)).some((at) => Math.abs(at - x) < 0.42);
    },
  });
  for (let f = 0; f < floors; f++) {
    for (let k = 0; k < bays; k++) sash(b, then(front, place(bay(k), ground + f * storey + 1.45, 0.26)), 1.08, 1.75, b.random() < 0.34);
    b.add(new BoxGeometry(w + 0.12, 0.2, 0.34).translate(0, ground + f * storey, 0.2), STONE, ROUGH, front);
  }
  // The steps, each with a stone on top and sugar on the stone.
  const steps = 5;
  const rise = 0.86;
  for (let k = 0; k < steps; k++) {
    const wide = w * (1 - (k + 0.35) / (steps + 0.6));
    const y = h + k * rise;
    b.waffle(then(front, place(0, y + rise / 2, 0)), wide, rise + 0.02, 0.5, { cols: Math.max(2, Math.round(wide / cell)), rows: 1, crust, pit: 0.18, ridge: 0.17, smooth: true });
    const below = k === 0 ? w : w * (1 - (k - 0.65) / (steps + 0.6));
    const ledge = (below - wide) / 2;
    for (const side of [-1, 1]) {
      const at = side * (wide / 2 + ledge / 2);
      b.add(new BoxGeometry(ledge + 0.16, 0.13, 0.72).translate(at, y + 0.05, 0), STONE, ROUGH, front);
      b.add(new SphereGeometry(0.5, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(ledge + 0.12, 0.42, 0.72).translate(at, y + 0.1, 0), SUGAR, SKIN.sugar, front);
    }
  }
  const top = h + steps * rise;
  const crown = w * (1 - (steps - 0.65) / (steps + 0.6));
  b.add(new BoxGeometry(crown + 0.2, 0.16, 0.74).translate(0, top + 0.05, 0), STONE, ROUGH, front);
  b.heap(then(front, place(0, top + 0.12, 0)), crown * 0.5, 0.34);
  sash(b, then(front, place(0, h + 1.35, 0.26)), 0.95, 1.3, b.random() < 0.5);

  // Pantiles, white where the sugar did not slide off yet.
  const seed = b.random() * 70;
  const [tile, dark, white, tint] = [new Color(0xa14526), new Color(0x74301d), new Color(SUGAR), new Color()];
  const peak = steps * rise - 0.35;
  for (const side of [-1, 1]) {
    const [nu, nv] = [26, 12];
    const rgb = new Float32Array((nu + 1) * (nv + 1) * 3);
    let i = 0;
    const g = sheet(nu, nv, (u, v, out) => {
      const cover = b.noise.simplex2(u * 2.6 + seed, v * 2.2 + side * 9) + 0.45 * b.noise.simplex2(u * 9 + seed, v * 6) + 1.1 * v - 0.42;
      const snow = Math.min(1, Math.max(0, cover * 3));
      tint.copy(i % 2 === 0 ? tile : dark).lerp(white, snow).toArray(rgb, i++ * 3);
      const wave = 0.05 * Math.cos(u * nu * Math.PI) * (1 - snow);
      const k = side > 0 ? u : 1 - u;
      return out.set(side * (1 - v) * (w / 2 + 0.28), h - 0.12 + v * peak + wave + 0.16 * snow, d / 2 - 0.3 - k * (d + 0.4));
    });
    b.coat(g.applyMatrix4(m), rgb, [0.78, 0, 0]);
  }
  roofs(b, m, w, h, peak, seed);

  // The shop: painted wood, a window with light behind it, a door and a striped awning.
  b.add(new BoxGeometry(w, ground, 0.4).translate(0, ground / 2, 0), shop, PAINTED, front);
  b.add(new BoxGeometry(w + 0.1, 0.5, 0.56).translate(0, 0.25, 0.04), 0x8f8470, ROUGH, front);
  b.add(new BoxGeometry(w + 0.1, 0.55, 0.3).translate(0, ground - 0.35, 0.16), shop, PAINTED, front);
  const door = b.random() < 0.5 ? -1 : 1;
  sash(b, then(front, place(-door * w * 0.16, 1.62, 0.2)), w * 0.5, 1.7, true);
  b.add(new BoxGeometry(1.15, 2.5, 0.16).translate(door * w * 0.33, 1.25, 0.2), 0x3a2010, PAINTED, front);
  b.shine([[-0.34, 1.35], [0.34, 1.35], [0.34, 2.25], [-0.34, 2.25]].map(([x, y]) => new Vector3(door * w * 0.33 + x!, y!, 0.29).applyMatrix4(front)) as [Vector3, Vector3, Vector3, Vector3]);
  const n = Math.round(w / 0.46);
  for (let k = 0; k < n; k++) b.add(new BoxGeometry(w / n, 0.05, 1.5).rotateX(0.46).translate(((k + 0.5) / n - 0.5) * w, 2.72, 0.92), k % 2 === 0 ? CREAM : awning, SKIN.cloth, front);
  return top;
}

/** The chimney, and the ridge under a roll of sugar. */
function roofs(b: Batter, m: Matrix4, w: number, h: number, peak: number, seed: number): void {
  b.add(new CylinderGeometry(0.2, 0.2, 5, 8).rotateX(Math.PI / 2).translate(0, h + peak - 0.02, -0.2), SUGAR, SKIN.sugar, m);
  const at = then(m, place((seed % 2 < 1 ? -1 : 1) * w * 0.24, h + peak * 0.5, -0.9));
  b.add(new BoxGeometry(0.95, 2.9, 0.8).translate(0, 0.9, 0), 0x8d4a31, ROUGH, at);
  b.add(new BoxGeometry(1.12, 0.2, 0.96).translate(0, 2.3, 0), STONE, ROUGH, at);
  b.heap(then(at, place(0, 2.38, 0)), 0.5, 0.26);
  for (const x of [-0.24, 0.24]) b.add(new CylinderGeometry(0.13, 0.16, 0.5, 8).translate(x, 2.6, 0), 0xa85f3f, ROUGH, at);
}

/** A waffle iron as wide as a house, open, with the waffle still in it; the handles point along +Z. Returns where it steams. */
function openIron(b: Batter, m: Matrix4, half: number): Vector3[] {
  const wide = half * 2;
  const plate = (thick: number): BufferGeometry => new ExtrudeGeometry(board(wide, wide, 1.1), { depth: thick, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.22, bevelSegments: 3, curveSegments: 6 }).rotateX(-Math.PI / 2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(new CylinderGeometry(0.5, 0.62, 0.7, 12).translate(x * half * 0.78, 0.3, z * half * 0.78), BLACK, SKIN.iron, m);
  b.add(plate(1.1).translate(0, 0.75, 0), BLACK, SKIN.iron, m);
  for (const [w, d, x, z] of [[wide, 0.5, 0, 1], [wide, 0.5, 0, -1], [0.5, wide, 1, 0], [0.5, wide, -1, 0]] as const) b.add(new BoxGeometry(w * 0.97, 0.34, d * 0.97).translate(x * (half - 0.18), 2.2, z * (half - 0.18)), 0x26272a, SKIN.iron, m);
  // Four waffles in one, thick, brown, and still steaming.
  b.waffle(then(m, new Matrix4().makeTranslation(0, 2.45, 0), new Matrix4().makeRotationX(-Math.PI / 2)), wide - 0.9, wide - 0.9, 1.1, { cols: 10, rows: 10, crust: CRUST.golden, pit: 0.36, ridge: 0.13 });
  // Batter that ran over the edge, slow and shining.
  for (const [k, long, fat] of [[-0.78, 1.7, 0.42], [-0.44, 2.3, 0.6], [-0.1, 1.3, 0.36], [0.3, 2.1, 0.55], [0.72, 1.5, 0.45]] as const) for (const turn of [0, -Math.PI / 2]) {
    const at = then(m, place(0, 0, 0, turn), place(k * half, 2.32, half - 0.35));
    b.add(sheet(8, 12, (u, v, out) => {
      const a = (u - 0.5) * Math.PI;
      const run = v * (long + 0.7);
      const girth = fat * (0.75 + 0.35 * v ** 3) * (v > 0.93 ? Math.sqrt(Math.max(0, 1 - ((v - 0.93) / 0.07) ** 2)) : 1);
      const over = Math.min(run, 0.7);
      return out.set(Math.sin(a) * girth * (1 + 0.9 * Math.max(0, 0.35 - v)), -Math.max(0, run - 0.7) + 0.1 * Math.cos(a), over + 0.16 + Math.cos(a) * girth * 0.5);
    }), BATTER, SKIN.butter, at);
  }

  // The lid leans back on its hinge and shows its studs, in four fields.
  const lid = then(m, new Matrix4().makeTranslation(0, 2.6, -half - 0.35), new Matrix4().makeRotationX(-1.24), new Matrix4().makeTranslation(0, 0, half + 0.35));
  b.add(plate(0.85).translate(0, 0.35, 0), BLACK, SKIN.iron, lid);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const mid = half * 0.485;
    const reach = half * 0.88;
    b.face((u, v, depth, out) => out.set(x * mid + (u - 0.5) * reach, 0.1 + depth, z * mid + (v - 0.5) * reach).applyMatrix4(lid), { cols: 5, rows: 5, crust: CRUST.iron, pit: -0.42, ridge: 0.12, heat: [0, 0, 0] });
  }
  for (const [w, d, x, z] of [[wide, 0.55, 0, 1], [wide, 0.55, 0, -1], [0.55, wide, 1, 0], [0.55, wide, -1, 0], [wide, 0.34, 0, 0], [0.34, wide, 0, 0]] as const) b.add(new BoxGeometry(w * 0.97, 0.5, d * 0.97).translate(x * (half - 0.2), 0, z * (half - 0.2)), 0x26272a, SKIN.iron, lid);
  for (const x of [-0.55, 0.55]) {
    b.add(new CylinderGeometry(0.62, 0.62, 1.7, 18).rotateZ(Math.PI / 2).translate(x * wide * 0.5, 2.3, -half - 0.45), BLACK, SKIN.iron, m);
    b.add(new CylinderGeometry(0.28, 0.28, 2.1, 12).rotateZ(Math.PI / 2).translate(x * wide * 0.5, 2.3, -half - 0.45), 0xc99a45, SKIN.brass, m);
  }
  // A bow of iron with a wooden grip on the lid, and a grip on the plate below.
  for (const x of [-1, 1]) b.add(new BoxGeometry(0.42, 0.5, 2.5).rotateY(x * -0.12).translate(x * 1.75, 0.7, half + 1), BLACK, SKIN.iron, lid);
  b.add(new CylinderGeometry(0.42, 0.42, 3.6, 16).rotateZ(Math.PI / 2).translate(0, 0.7, half + 2.2), 0x6b3a1c, SKIN.wood, lid);
  for (const x of [-1.75, 1.75]) b.add(new SphereGeometry(0.52, 14, 10).translate(x, 0.7, half + 2.2), 0xc99a45, SKIN.brass, lid);
  grip(b, then(m, new Matrix4().makeTranslation(0, 1.3, half + 0.1)), 4.4, 0.55);
  return Array.from({ length: 9 }, (_, k) => new Vector3(((k % 3) - 1) * half * 0.7, 2.7, (Math.floor(k / 3) - 1) * half * 0.7).applyMatrix4(m));
}

/** A copper ladle, its bowl on the ground at the origin and its handle up in the air along +X. */
function ladle(b: Batter, m: Matrix4, r: number, long: number): void {
  const line = Array.from({ length: 10 }, (_, k) => new Vector2(Math.max(0.001, r * Math.sin((k / 9) * 1.5)), r * (1 - Math.cos((k / 9) * 1.5)) * 0.8));
  b.add(new LatheGeometry(line, 26), COPPER, SKIN.copper, m);
  b.add(new CircleGeometry(r * 0.9, 24).rotateX(-Math.PI / 2).translate(0, r * 0.56, 0), BATTER, SKIN.butter, m);
  const bar = then(m, new Matrix4().makeTranslation(r * 0.93, r * 0.7, 0), new Matrix4().makeRotationZ(-0.42));
  b.add(new CylinderGeometry(r * 0.09, r * 0.13, long, 12).scale(1, 1, 1.7).translate(0, long / 2, 0), COPPER, SKIN.copper, bar);
  b.add(new CylinderGeometry(r * 0.2, r * 0.2, 0.14, 14).rotateX(Math.PI / 2).translate(0, long, 0), COPPER, SKIN.copper, bar);
}

/** A stone balustrade along both sides of the road: it goes down the hill with it. */
function balustrade(b: Batter, track: KartTrack, from: number, to: number): void {
  const lie = new Matrix4();
  const out = HALF_WIDTH + 0.34;
  const belly = ([[0.1, 0.12], [0.13, 0.16], [0.07, 0.24], [0.13, 0.4], [0.11, 0.52], [0.06, 0.62], [0.1, 0.7]] as const).map(([x, y]) => new Vector2(x, y));
  const n = Math.round((to - from) / 4);
  const step = (to - from) / n;
  for (const side of [1, -1]) for (let k = 0; k <= n; k++) {
    track.frame(from + k * step, side * out, 0, lie);
    b.add(new BoxGeometry(0.44, 1.15, 0.52).translate(0, 0.5, 0), STONE, ROUGH, lie);
    b.add(new BoxGeometry(0.56, 0.12, 0.64).translate(0, 1.1, 0), 0xd3c6a8, ROUGH, lie);
    b.add(new SphereGeometry(0.5, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.5, 0.26, 0.58).translate(0, 1.15, 0), SUGAR, SKIN.sugar, lie);
    if (k === n) break;
    for (let i = 1; i < 8; i++) b.add(new LatheGeometry(belly, 7), STONE, ROUGH, track.frame(from + (k + i / 8) * step, side * out, 0, lie));
    for (let i = 0; i < 2; i++) {
      track.frame(from + (k + (i + 0.5) / 2) * step, side * out, 0, lie);
      const long = step / 2 + 0.03;
      b.add(new BoxGeometry(0.34, 0.2, long).translate(0, 0.04, 0), 0xa99a7e, ROUGH, lie);
      b.add(new BoxGeometry(0.34, 0.15, long).translate(0, 0.77, 0), STONE, ROUGH, lie);
      b.add(new BoxGeometry(0.25, 0.07, long).translate(0, 0.87, 0), SUGAR, SKIN.sugar, lie);
    }
  }
}

/** A street lamp of green cast iron. */
function streetLamp(b: Batter, m: Matrix4, h: number): void {
  const green = 0x24352c;
  const line = ([[0.34, 0], [0.34, 0.25], [0.2, 0.4], [0.24, 0.9], [0.13, 1.1], [0.09, h * 0.55], [0.14, h * 0.57], [0.08, h * 0.6], [0.06, h * 0.92], [0.17, h * 0.95], [0.12, h]] as const).map(([x, y]) => new Vector2(x, y));
  b.add(new LatheGeometry(line, 10), green, POST, m);
  b.add(new BoxGeometry(1.1, 0.06, 0.06).translate(0, h * 0.86, 0), green, POST, m);
  lantern(b, then(m, place(0, h, 0)), 1.35);
}

/** Leaves of a beech in October, on a card. */
function foliage(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const colours = ['#e8a02c', '#d4801f', '#b85c17', '#f0bb45', '#96470f', '#c9741a'];
  const dice = (k: number): number => (Math.sin(k * 127.1) * 43758.5453) % 1;
  for (let k = 0; k < 230; k++) {
    const [a, r] = [Math.abs(dice(k)) * 6.283, Math.sqrt(Math.abs(dice(k + 500))) * 108];
    g.save();
    g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    g.rotate(Math.abs(dice(k + 900)) * 6.283);
    g.fillStyle = colours[k % colours.length]!;
    g.beginPath();
    g.moveTo(-13, 0);
    g.quadraticCurveTo(-3, -10, 13, 0);
    g.quadraticCurveTo(-3, 10, -13, 0);
    g.fill();
    g.restore();
  }
  return c;
}

/** Crowns of golden leaves; the trunks are baked with the rest. */
function crowns(b: Batter, spots: readonly (readonly [number, number, number])[]): InstancedMesh {
  const CARDS = 74;
  const cards: BufferGeometry[] = [];
  const [turn, away, at, up] = [new Quaternion(), new Vector3(), new Vector3(), new Vector3(0, 0, 1)];
  const [low, high, tint] = [new Color(0.42, 0.34, 0.3), new Color(1.15, 1.1, 1), new Color()];
  for (let k = 0; k < CARDS; k++) {
    // Even over a ball, in clumps, and hollow inside.
    const y = 1 - ((k + 0.5) / CARDS) * 2;
    const a = k * 2.39996;
    const flat = Math.sqrt(1 - y * y);
    away.set(Math.cos(a) * flat, y, Math.sin(a) * flat);
    const r = 0.62 + 0.38 * b.random();
    at.copy(away).multiplyScalar(r).multiply(new Vector3(1, 0.86, 1));
    turn.setFromUnitVectors(up, away.clone().add(new Vector3(b.random() - 0.5, b.random() - 0.5, b.random() - 0.5).multiplyScalar(1.3)).normalize());
    const card = new PlaneGeometry(0.82, 0.82).applyQuaternion(turn).translate(at.x, at.y, at.z);
    const { position, normal } = card.attributes;
    const rgb = new Float32Array(12);
    for (let i = 0; i < 4; i++) {
      // Lit as one round crown, darker towards the middle and below.
      const p = new Vector3().fromBufferAttribute(position!, i);
      tint.copy(low).lerp(high, Math.min(1, Math.max(0, p.length() * 0.75 + p.y * 0.35 - 0.1))).toArray(rgb, i * 3);
      p.normalize().toArray(normal!.array, i * 3);
    }
    cards.push(card.setAttribute('color', new BufferAttribute(rgb, 3)));
  }
  const leaves = new Picture(foliage(), SRGBColorSpace, 4);
  const mesh = new InstancedMesh(mergeGeometries(cards), new MeshStandardMaterial({ map: leaves, vertexColors: true, alphaTest: 0.42, side: 2, roughness: 0.8 }), spots.length);
  const m = new Matrix4();
  spots.forEach(([x, z, h], k) => {
    const r = h * 0.33;
    mesh.setMatrixAt(k, m.makeRotationY(k * 1.9).scale(new Vector3(r, r * 1.08, r)).setPosition(x, h * 0.67, z));
    mesh.setColorAt(k, new Color().setHSL(0.09 + 0.025 * Math.sin(k * 2.3), 0.35, 0.78));
    const trunk = place(x, -0.1, z, k);
    b.rod(trunk, h * 0.018, h * 0.55, 0x4a3524, SKIN.wood, h * 0.032);
    for (let i = 0; i < 4; i++) b.rod(then(trunk, new Matrix4().makeTranslation(0, h * (0.36 + 0.04 * i), 0), new Matrix4().makeRotationY(i * 1.7), new Matrix4().makeRotationZ(0.75)), h * 0.006, h * 0.27, 0x4a3524, SKIN.wood, h * 0.014);
  });
  mesh.name = 'AutumnTrees';
  mesh.computeBoundingSphere();
  return mesh;
}

/** Large dark setts, wet, with icing sugar blown together on them. */
function setts(grain: DataTexture, shade: KartShade, sugar: string): Mesh {
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, ...shade.uniforms() });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSett;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSett = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vSett;\nfloat dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n${sugar}\n${SHADE_GLSL}\n${BUMP_GLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `
        float drift;
        if (sugared(uGrain, vSett, drift)) discard;
        vec2 sett = vSett / vec2(0.36, 0.52);
        sett.y += 0.5 * mod(floor(sett.x), 2.0) + 0.12 * sin(floor(sett.x) * 2.3);
        vec2 inSett = fract(sett);
        vec2 joint = min(inSett, 1.0 - inSett) * vec2(0.36, 0.52);
        float aa = max(fwidth(vSett.x), fwidth(vSett.y));
        float close_ = 1.0 - smoothstep(0.05, 0.2, aa);
        float crown = mix(0.82, smoothstep(0.006, 0.07 + aa, min(joint.x, joint.y)), close_);
        float cloud = texture2D(uGrain, vSett * 0.041).r;
        float fine = texture2D(uGrain, vSett * 0.37).r;
        float toast = dice(floor(sett));
        vec3 stone = mix(vec3(0.085, 0.065, 0.055), vec3(0.23, 0.165, 0.12), toast) * (0.5 + 0.5 * fine + 0.4 * cloud) * (0.25 + 0.85 * crown);
        float snow = smoothstep(0.55, 0.68, drift + 0.3 * (fine - 0.5) + 0.12 * (1.0 - crown));
        snow = max(snow, 0.6 * (1.0 - crown) * close_ * smoothstep(0.45, 0.6, cloud));
        float wet_ = (1.0 - snow) * smoothstep(0.35, 0.7, 0.6 * cloud + 0.4 * toast);
        diffuseColor.rgb = mix(stone, vec3(0.8, 0.76, 0.69) * (0.75 + 0.35 * fine), snow * 0.92);
        float height_ = 0.6 * crown * close_ * (1.0 - 0.7 * snow);
        float lit_ = sunlit(vec3(vSett.x, 0.0, vSett.y));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.62 + 0.38 * snow - 0.42 * wet_, 0.08, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = embossed(-vViewPosition, normal, vec2(dFdx(height_), dFdy(height_)) * 0.05);')
      .replace('#include <lights_fragment_end>', SHADED_GLSL);
  };
  material.customProgramCacheKey = () => 'square';
  const [x0, x1, z0, z1] = SQUARE;
  const mesh = new Mesh(new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -0.045, (z0 + z1) / 2), material);
  mesh.receiveShadow = true;
  mesh.name = 'Square';
  return mesh;
}

/** The square one drives down to, with the gate at its end. What is baked goes into `b`; the rest is returned, with the places where it steams. */
export function buildSquare(b: Batter, side: Roadside, grain: DataTexture, shade: KartShade, sugar: string): { parts: Object3D[]; steam: Vector3[] } {
  const { track } = side;
  const [from, gate] = track.court;
  const spot = KartTrack.createSpot();
  const block = (m: Matrix4, w: number, d: number): Point[] => ([[-w, -d], [w, -d], [w, d], [-w, d]] as const).map(([x, z]) => {
    const p = new Vector3(x / 2, 0, z / 2).applyMatrix4(m);
    return [p.x, p.z];
  });
  const middle = (x: number): number => {
    track.sample(track.nearest(x, 80), spot);
    return spot.z;
  };
  const crusts = [CRUST.golden, CRUST.liege, CRUST.suzy, CRUST.brussels] as const;
  const shops = [0x24503f, 0x6e2a20, 0x2c3f52, 0x4b2f1c] as const;
  const awnings = [0xb23a34, 0x2f6a52, 0xb23a34, 0xc98a2c] as const;
  let k = 0;
  const row = (start: number, end: number, base: (x: number) => number, turn: number, tall: number): void => {
    for (let x = start; x < end;) {
      const w = 6 + 1.1 * b.random();
      const at = x + w / 2;
      x += w + 0.05;
      const floors = tall + (b.random() < 0.45 ? 1 : 0);
      const m = then(place(at, 0, base(at), turn), new Matrix4().makeRotationZ((b.random() - 0.5) * 0.03));
      const top = gabled(b, m, { w, floors, crust: crusts[k % 4]!, shop: shops[(k * 3) % 4]!, awning: awnings[k % 4]! });
      shade.cast(block(m, w, 5), 0, top - 2.4);
      k++;
    }
  };
  // On the right with their backs to Brussels, on the left before the wall of the hall.
  row(-20, 27, (x) => middle(x) + 11.4 + Math.max(0, x - 14) * 0.13, Math.PI, 3);
  row(-28, 57, () => 45.6, 0, 3);

  const stand = place(IRON.x, 0, IRON.z, IRON.turn);
  const steam = openIron(b, stand, IRON.half);
  shade.cast(block(stand, IRON.half * 2, IRON.half * 2), 0, 2.4);
  for (const [x, z, turn, r, long] of [[-2.8, 71.3, 2.4, 1.5, 7], [-5.6, 66.6, 2.9, 1.25, 6.4]] as const) {
    ladle(b, place(x, 0.02, z, turn), r, long);
    b.add(sheet(26, 5, (u, v, out) => {
      const a = u * Math.PI * 2;
      const q = Math.sin((v * Math.PI) / 2) * r * (1.75 + 0.25 * Math.sin(a * 3 + x) + 0.16 * Math.sin(a * 5 + z));
      return out.set(x + Math.cos(a) * q, 0.09 * Math.cos((v * Math.PI) / 2), z - Math.sin(a) * q * 0.8);
    }), BATTER, SKIN.butter);
  }

  balustrade(b, track, from + 1, gate - 5.4);
  const trees: [number, number, number][] = [];
  const free = (x: number, z: number, reach: number): boolean => !side.road(x, z, HALF_WIDTH + 1 + reach);
  for (const [x, z, h] of [[-21, 71, 11.5], [-13, 58, 12], [-7, 53.5, 10], [15.5, 54, 11], [24, 55, 9.5], [-22, 55, 11], [-9, 88.6, 9], [9.5, 85.9, 8]] as const) if (free(x, z, 0.6)) {
    trees.push([x, z, h]);
    shade.cast(Array.from({ length: 8 }, (_, i): Point => [x + h * 0.27 * Math.cos(i * 0.785), z + h * 0.27 * Math.sin(i * 0.785)]), h * 0.42, h * 0.95);
  }
  for (const [x, z] of [[-14, 87.8], [-1, 87.4], [15.6, 85.4], [-15, 74.6], [14.4, 72.8], [25.2, 73]] as const) if (free(x, z, 0.2)) streetLamp(b, place(x, 0, z), 5.6);
  // Hats without heads, high over the square.
  for (const [x, y, z, r, lean] of [[15, 19.5, 67, 1.35, 0.2], [24, 23, 89.5, 1.5, -0.24], [19, 16.5, 61, 0.9, -0.15], [31, 18.4, 94, 0.95, 0.18]] as const) bowler(b, then(place(x, y, z), new Matrix4().makeRotationZ(lean), new Matrix4().makeRotationX(0.16)), r);
  // Drifts against the kerb.
  for (let s = gate - 24; s < gate - 6; s += 2.3) for (const end of [1, -1]) {
    track.sample(s, spot);
    if (spot.y > 0.6) continue;
    const out = end * (HALF_WIDTH + 1.5 + b.random());
    b.heap(place(spot.x - spot.tz * out, -0.05, spot.z + spot.tx * out), 0.8 + 0.7 * b.random(), 0.28 + 0.2 * b.random());
  }
  return { parts: [setts(grain, shade, sugar), crowns(b, trees)], steam };
}
