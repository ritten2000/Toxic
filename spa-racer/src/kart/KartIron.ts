import { BoxGeometry, CapsuleGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Matrix4, Shape, SphereGeometry, SplineCurve, TorusGeometry, Vector2, Vector3 } from 'three';
import { CHOCOLATE, COPPER, CRUST, CREAM, place, sheet, SKIN, STEEL, then, type Batter, type Form, type Skin } from './KartBatter.ts';
import type { KartShade } from './KartShade.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';

/** The iron: half its length along the road, from and to across it (outside is positive), and the height of its lower plate. */
const IRON = { long: 12.4, inner: -10.4, outer: 12.6, top: 1.5, stud: 0.42, open: 0.62 } as const;
const BLACK = 0x1c1d1f;
const WOOD = 0x6b3a1c;
const BRASS = 0xc99a45;

/** How the lid moves: from nearly shut to wide open, radians, and in one round the seconds it opens, waits, falls and bakes. */
const LID = { shut: 0.27, wide: 0.98, up: 3, wait: 0.7, down: 0.75, bake: 2.05 } as const;

/** The bowl with batter, and the lip of the ladle that fills it. */
export const BOWL = { x: 72.6, z: 70.4, r: 4, high: 3.1, level: 2.45 } as const;
export const POUR = { x: BOWL.x + 0.4, z: BOWL.z - 1.1, y: 7.3 } as const;

/** Where steam leaves the iron, in the world, and where the fire shows. */
export interface Hearth {
  readonly steam: readonly Vector3[];
  readonly fire: readonly Vector3[];
  /** Round the edge: here it is blown out when the lid comes down. */
  readonly burst: readonly Vector3[];
}

export interface Iron {
  readonly hearth: Hearth;
  /** Puts the lid where it belongs at this time, and tells when it last came down. */
  readonly close: (time: number, lid: Matrix4) => number;
}

export const board = (w: number, d: number, r: number): Shape => {
  const [x, y] = [w / 2, d / 2];
  const s = new Shape();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
};

/** A turned wooden grip with brass rings on an iron stem, along +Z from the origin. */
export function grip(b: Batter, m: Matrix4, long: number, r: number): void {
  const lie = then(m, new Matrix4().makeRotationX(Math.PI / 2));
  b.rod(lie, r * 0.55, long * 0.34, BLACK, SKIN.iron, r * 0.8);
  const line = ([[0, 0], [0.72, 0], [0.86, 0.04], [0.8, 0.12], [1.05, 0.4], [0.98, 0.7], [0.78, 0.86], [1, 0.94], [0.7, 0.99], [0, 1]] as const).map(([x, y]) => new Vector2(x * r, y * long * 0.7));
  b.add(new LatheGeometry(line, 18).translate(0, long * 0.32, 0), WOOD, SKIN.wood, lie);
  for (const t of [0.33, 0.94]) b.add(new CylinderGeometry(r * 0.95, r * 0.95, 0.3, 18).translate(0, long * t, 0), BRASS, SKIN.brass, lie);
}

/** A waffle iron as large as a square: the road runs over its lower plate, between the two. Its lid goes into `press`, seen from its pin. */
export function buildIron(b: Batter, press: Batter, side: Roadside, shade: KartShade): Iron {
  const { track } = side;
  const spot = track.sample(track.iron, KartTrack.createSpot());
  // Z of this place looks to the outside of the bend.
  const m = place(spot.x, 0, spot.z, Math.atan2(spot.tz, -spot.tx));
  const { long, inner, outer, top, stud, open } = IRON;
  const [wide, deep, middle] = [long * 2, outer - inner, (outer + inner) / 2];
  const p = new Vector3();
  const [cols, rows] = [15, 14];
  const covered = (c: number, r: number): boolean => {
    p.set(((c + 0.5) / cols) * wide - long, 0, inner + ((r + 0.5) / rows) * deep).applyMatrix4(m);
    return side.road(p.x, p.z, HALF_WIDTH - 0.5);
  };
  const recipe = { cols, rows, crust: CRUST.iron, pit: -stud, ridge: 0.07, heat: [0.4, 0, 0] as const };
  const lower: Form = (u, v, depth, out) => out.set(u * wide - long, top - depth, inner + v * deep).applyMatrix4(m);
  b.face(lower, { ...recipe, skip: covered });
  const slab = (thick: number): ExtrudeGeometry => new ExtrudeGeometry(board(wide + 1.6, deep + 1.6, 1.6), { depth: thick, bevelEnabled: true, bevelSize: 0.28, bevelThickness: 0.28, bevelSegments: 2, curveSegments: 5 });
  b.add(slab(top - 0.6).rotateX(-Math.PI / 2).translate(0, 0.26, middle), BLACK, SKIN.iron, m);
  // A rim round the studs, as on the real thing.
  const rim = (at: Matrix4, y: number, into = b): void => {
    for (const x of [-1, 1]) into.add(new BoxGeometry(0.5, 0.42, deep + 1).translate(x * (long + 0.35), y, middle), BLACK, SKIN.iron, at);
    into.add(new BoxGeometry(wide + 1.2, 0.42, 0.5).translate(0, y, outer + 0.35), BLACK, SKIN.iron, at);
  };
  rim(m, top + 0.1);
  b.add(new BoxGeometry(wide + 1.2, 0.42, 0.5).translate(0, top + 0.1, inner - 0.35), BLACK, SKIN.iron, m);

  // The lid turns round a pin on the outside, over the road.
  const pin = { y: top + 1.7, z: outer + 1.1 };
  const lid = then(m, new Matrix4().makeTranslation(0, pin.y, pin.z), new Matrix4().makeRotationX(open), new Matrix4().makeTranslation(0, 0, -pin.z));
  const own = new Matrix4().makeTranslation(0, 0, -pin.z);
  press.face((u, v, depth, out) => out.set(u * wide - long, depth, inner + v * deep).applyMatrix4(own), recipe);
  press.add(slab(1.1).rotateX(-Math.PI / 2).translate(0, 0.32, middle), BLACK, SKIN.iron, own);
  rim(own, -0.12, press);
  press.add(new BoxGeometry(wide + 1.2, 0.42, 0.5).translate(0, -0.12, inner - 0.35), BLACK, SKIN.iron, own);
  // Cast ornaments on its back.
  for (const r of [3.2, 5.6]) press.add(new TorusGeometry(r, 0.24, 6, 40).rotateX(Math.PI / 2).translate(0, 1.76, middle), BLACK, SKIN.iron, own);
  for (let k = 0; k < 8; k++) press.add(new CapsuleGeometry(0.22, 1.9, 3, 8).rotateX(Math.PI / 2).translate(0, 1.76, 4.4).rotateY((k * Math.PI) / 4).translate(0, 0, middle), BLACK, SKIN.iron, own);
  for (const x of [-9.8, 9.8]) press.add(new BoxGeometry(0.5, 0.5, deep - 2).translate(x, 1.76, middle), BLACK, SKIN.iron, own);

  // Hinges as thick as a man is tall.
  for (const x of [-8.4, 8.4]) {
    for (const [dx, colour, skin] of [[-1.15, BLACK, SKIN.iron], [0, BLACK, SKIN.iron], [1.15, BLACK, SKIN.iron], [-1.9, STEEL, SKIN.steel], [1.9, STEEL, SKIN.steel]] as const) {
      const cap = Math.abs(dx) > 1.5;
      b.add(new CylinderGeometry(cap ? 0.55 : 1.15, cap ? 0.55 : 1.15, cap ? 0.5 : 1.02, 20).rotateZ(Math.PI / 2).translate(x + dx, pin.y, pin.z), colour, skin, m);
    }
    b.add(new BoxGeometry(3.2, pin.y, 1.5).translate(x, pin.y / 2, pin.z), BLACK, SKIN.iron, m);
    press.add(new BoxGeometry(1, 0.9, 3).translate(x, 0.55, outer), BLACK, SKIN.iron, own);
  }
  grip(press, then(own, new Matrix4().makeTranslation(0, 0.8, inner - 0.8), new Matrix4().makeRotationY(Math.PI)), 10, 0.85);
  grip(b, then(m, new Matrix4().makeTranslation(0, 1, inner - 0.8), new Matrix4().makeRotationY(Math.PI)), 9.4, 0.85);

  const corner = (x: number, z: number, at: Matrix4, y: number): Vector3 => new Vector3(x, y, z).applyMatrix4(at);
  const foot = ([[-long, inner], [long, inner], [long, outer + 2], [-long, outer + 2]] as const).map(([x, z]) => corner(x, z, m, 0));
  shade.cast(foot.map((c) => [c.x, c.z] as const), 0, top);
  shade.plate(([[-long, inner], [long, inner], [long, outer], [-long, outer]] as const).map(([x, z]) => corner(x, z, lid, 1).toArray()));

  const steam: Vector3[] = [];
  const fire: Vector3[] = [];
  for (let k = 0; k <= 8; k++) {
    const x = (k / 8) * wide - long;
    steam.push(corner(x, inner - 0.6, m, top), corner(x, outer - 0.5, m, top + 0.6));
    if (k % 2 === 0) fire.push(corner(x * 0.8, outer - 3, m, top + 1.6));
  }
  for (const x of [-long, long]) for (let k = 1; k < 6; k++) steam.push(corner(x, inner + (k / 6) * deep, lid, -0.2));
  const burst: Vector3[] = [];
  for (let k = 0; k <= 12; k++) burst.push(corner((k / 12) * wide - long, inner - 0.6, m, top + 1.4), corner((k / 12) * wide - long, outer, m, top + 1));
  for (const x of [-long - 0.6, long + 0.6]) for (let k = 0; k < 7; k++) burst.push(corner(x, inner + ((k + 0.5) / 7) * deep, m, top + 2.6));
  const hinge = then(m, new Matrix4().makeTranslation(0, pin.y, pin.z));
  const turn = new Matrix4();
  const round = LID.up + LID.wait + LID.down + LID.bake;
  const close = (time: number, at: Matrix4): number => {
    const t = ((time % round) + round) % round;
    const fallen = t - LID.up - LID.wait - LID.down;
    let far: number;
    // Slowly up, a moment to look inside, and down with its own weight; it bounces once.
    if (t < LID.up) far = 0.5 - 0.5 * Math.cos((t / LID.up) * Math.PI);
    else if (t < LID.up + LID.wait) far = 1;
    else if (fallen < 0) far = 1 - (1 + fallen / LID.down) ** 2;
    else far = 0.05 * Math.abs(Math.sin(fallen * 9)) * Math.exp(-fallen * 5);
    at.multiplyMatrices(hinge, turn.makeRotationX(LID.shut + (LID.wide - LID.shut) * far));
    return time - fallen - (fallen < 0 ? round : 0);
  };
  return { hearth: { steam, fire, burst }, close };
}

/** A ladle; its cup has its middle on the origin and its stem goes up. */
function ladle(b: Batter, m: Matrix4, r: number, long: number, colour: number, skin: Skin): void {
  b.add(new SphereGeometry(r, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), colour, skin, m);
  b.add(new SphereGeometry(r * 0.94, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), colour, skin, m);
  b.add(new TorusGeometry(r * 0.97, r * 0.045, 6, 28).rotateX(Math.PI / 2), colour, skin, m);
  b.add(new BoxGeometry(r * 0.34, long, r * 0.1).translate(0, long / 2 - r * 0.3, -r * 0.98), colour, skin, m);
  b.add(new TorusGeometry(r * 0.26, r * 0.07, 6, 16, Math.PI * 1.6).translate(0, long - r * 0.1, -r * 0.98), colour, skin, m);
}

/** Beside the iron: a mixing bowl like a swimming pool, and ladles on a rack of rolling pins. */
export function buildKitchen(b: Batter, shade: KartShade): void {
  const { x, z, r, high } = BOWL;
  const bowl = ([[0, 0.02], [0.45, 0.02], [0.5, 0.1], [0.82, 0.42], [1, 1], [1.06, 1.02], [1.05, 1.08], [0.98, 1.06], [0.94, 0.98], [0.76, 0.44], [0.3, 0.16]] as const).map(([a, y]) => new Vector2(a * r, y * high));
  b.add(new LatheGeometry(bowl, 40), STEEL, SKIN.steel, place(x, 0, z));
  shade.cast(Array.from({ length: 12 }, (_, k) => [x + r * Math.cos(k * 0.5236), z + r * Math.sin(k * 0.5236)] as const), 0, high);
  const rack = { y: 13.2, z: 6 };
  for (const end of [-1, 1]) {
    const post = place(x, 0, z + end * rack.z);
    b.rod(post, 0.62, 11.6, 0xb98a52, SKIN.wood);
    for (const [y, long, thick] of [[11.6, 0.3, 0.4], [11.9, 1.6, 0.32], [13.4, 0.5, 0.42]] as const) b.add(new CylinderGeometry(thick, thick, long, 14).translate(0, y + long / 2, 0), 0x8f5f33, SKIN.wood, post);
    shade.cast([[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]].map(([a, c]) => [x + a!, z + end * rack.z + c!] as const), 0, 13);
  }
  b.add(new CylinderGeometry(0.2, 0.2, rack.z * 2 + 1.2, 10).rotateX(Math.PI / 2), 0x3a2414, SKIN.wood, place(x, rack.y - 0.6, z));
  // The copper one is pouring, so its lip is low; it hangs from its stem.
  const tip = then(place(POUR.x, POUR.y + 0.55, POUR.z + 1.35, Math.PI), new Matrix4().makeRotationX(0.42));
  ladle(b, tip, 1.5, 6.2, COPPER, SKIN.copper);
  b.add(new CylinderGeometry(1.34, 1.34, 0.05, 22).translate(0, -0.2, 0), 0xf0cf86, SKIN.syrup, tip);
  ladle(b, place(x, 7.6, z + 3.4, Math.PI / 2), 1.05, 5.4, STEEL, SKIN.steel);
  ladle(b, place(x, 8.6, z - 3.9, Math.PI / 2), 0.85, 4.3, COPPER, SKIN.copper);
}

/** A jug on the ground with milk or chocolate in it, `h` metres high; its spout points to +Z. */
export function jug(b: Batter, m: Matrix4, h: number, chocolate: boolean): void {
  const r = h * 0.36;
  const line = ([[0, 0.01], [0.72, 0.01], [0.8, 0.05], [1, 0.3], [0.94, 0.52], [0.66, 0.78], [0.72, 0.96], [0.78, 1], [0.7, 0.97], [0.6, 0.8], [0.1, 0.8]] as const).map(([a, y]) => new Vector2(a * r, y * h));
  const g = new LatheGeometry(new SplineCurve(line).getPoints(36), 40);
  const at = g.attributes.position!;
  for (let v = 0; v < at.count; v++) {
    const [px, py, pz] = [at.getX(v), at.getY(v), at.getZ(v)];
    const lip = Math.max(0, py / h - 0.8) * 5 * Math.max(0, pz / r - 0.45);
    at.setXYZ(v, px * (1 - lip * 0.5), py + lip * h * 0.06, pz * (1 + lip));
  }
  g.computeVertexNormals();
  b.add(g, 0xe9e6dc, SKIN.china, m);
  b.add(new TorusGeometry(h * 0.23, h * 0.045, 8, 18, Math.PI * 1.15).rotateZ(-Math.PI * 0.575).rotateY(Math.PI / 2).translate(0, h * 0.55, -r * 0.72), 0xe9e6dc, SKIN.china, m);
  b.add(new CylinderGeometry(r * 0.66, r * 0.66, 0.03, 22).translate(0, h * 0.9, 0), chocolate ? CHOCOLATE : CREAM, SKIN.syrup, m);
  for (const y of [0.14, 0.18]) b.add(new TorusGeometry(r * (0.87 + (y - 0.14) * 1.4), h * 0.008, 4, 26).rotateX(Math.PI / 2).translate(0, h * y, 0), chocolate ? 0x5a2c16 : 0x274a86, SKIN.china, m);
}

/** Plates in a pile, with a blue rim. */
export function plates(b: Batter, m: Matrix4, r: number, n: number): number {
  for (let k = 0; k < n; k++) {
    const at = then(m, place((b.random() - 0.5) * r * 0.12, k * r * 0.13, (b.random() - 0.5) * r * 0.12));
    b.add(new LatheGeometry(([[0, 0.03], [0.55, 0.03], [0.62, 0.05], [1, 0.17], [1, 0.2], [0.6, 0.09], [0, 0.08]] as const).map(([a, y]) => new Vector2(a * r, y * r)), 28), 0xeef0ee, SKIN.china, at);
    b.add(new TorusGeometry(r * 0.98, r * 0.018, 4, 28).rotateX(Math.PI / 2).translate(0, r * 0.185, 0), 0x274a86, SKIN.china, at);
  }
  return n * r * 0.13;
}

/** Butter, scraped off in one curl, `r` metres across. */
export function butter(b: Batter, m: Matrix4, r: number): void {
  b.add(sheet(34, 3, (u, v, out) => {
    const a = u * Math.PI * 4.4;
    const out_ = r * (0.22 + 0.78 * u);
    return out.set((v - 0.5) * r * 2 * (1 - 0.25 * u) + 0.12 * r * Math.sin(u * 9), r + Math.sin(a) * out_ * (1 + 0.04 * Math.sin(v * 25)), Math.cos(a) * out_);
  }), 0xf2d47a, SKIN.butter, m);
}
