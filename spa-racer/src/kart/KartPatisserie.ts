import { BoxGeometry, CapsuleGeometry, CylinderGeometry, LatheGeometry, Matrix4, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { BERRY, CHOCOLATE, CRUST, place, sheet, SKIN, STEEL, then, type Batter } from './KartBatter.ts';
import { jug } from './KartIron.ts';

const GLAZE = 0x8a3a08;
const PISTACHIO = 0x9aa038;
const lay = (tilt = 0, turn = 0): Matrix4 => new Matrix4().makeRotationY(turn).multiply(new Matrix4().makeRotationX(-Math.PI / 2 + tilt));

/** A plate with a blue rim, `r` across from the middle. */
export function dish(b: Batter, m: Matrix4, r: number): void {
  b.add(new LatheGeometry(([[0, 0.04], [0.6, 0.04], [0.68, 0.06], [1, 0.15], [1, 0.18], [0.66, 0.1], [0, 0.09]] as const).map(([a, y]) => new Vector2(a * r, y * r * 0.8)), 40), 0xeef0ee, SKIN.china, m);
  for (const [k, thick] of [[0.985, 0.012], [0.9, 0.006]] as const) b.add(new TorusGeometry(r * k, r * thick, 4, 44).rotateX(Math.PI / 2).translate(0, r * (k > 0.95 ? 0.14 : 0.122), 0), 0x274a86, SKIN.china, m);
}

/** A quarter of a strawberry, cut side up. */
function slice(b: Batter, m: Matrix4, r: number): void {
  const half = new SphereGeometry(r, 12, 7, 0, Math.PI).scale(0.72, 1.15, 0.6);
  b.add(half, BERRY, SKIN.berry, m);
  b.add(new CylinderGeometry(r * 0.72, r * 0.72, 0.03, 14).rotateX(Math.PI / 2).scale(1, 1.6, 1), 0xe0605a, SKIN.berry, m);
  b.add(new CylinderGeometry(r * 0.3, r * 0.3, 0.05, 10).rotateX(Math.PI / 2).scale(1, 2, 1), 0xf2c3b4, SKIN.berry, m);
}

/** Something thick poured over a round top: it lies in a puddle and runs down the side in tongues. */
function poured(b: Batter, m: Matrix4, r: number, long: number, colour: number, skin: readonly [number, number, number]): void {
  const seed = b.random() * 60;
  b.add(sheet(54, 7, (u, v, out) => {
    const a = u * Math.PI * 2;
    const run = Math.max(0, Math.sin(a * 5 + seed) * 0.7 + Math.sin(a * 11 + seed) * 0.5 - 0.15);
    const reach = v < 0.6 ? (v / 0.6) * r : r * (1.015 + 0.02 * Math.sin(((v - 0.6) / 0.4) * Math.PI));
    const y = v < 0.6 ? 0.1 * (1 - (v / 0.6) ** 4) : -((v - 0.6) / 0.4) * (0.1 + run * long);
    return out.set(Math.cos(a) * reach, y, -Math.sin(a) * reach);
  }), colour, skin, m);
}

/** Two Liège waffles as high as a house, half dipped in chocolate, with grains of salt; there is a door in the first one. */
export function dipped(b: Batter, m: Matrix4, w: number, home: boolean): void {
  const h = w * 0.98;
  const front = then(m, new Matrix4().makeTranslation(0, h * 0.46, 0.5), new Matrix4().makeRotationX(-0.07));
  b.dough(front, w, h, w * 0.17, { across: 5, dip: 0.1, angle: 1.15 + b.random() * 0.6, salt: 34 });
  const back = then(m, new Matrix4().makeTranslation(w * 0.26, h * 0.47, -w * 0.2), new Matrix4().makeRotationZ(0.5), new Matrix4().makeRotationX(-0.1));
  b.dough(back, w * 0.92, h * 0.92, w * 0.16, { across: 5, dip: -0.05, angle: 2.4, salt: 16 });
  if (!home) return;
  b.add(new CapsuleGeometry(0.62, 1.1, 4, 14).scale(1, 1, 0.4).translate(0, 1.05, 0.62 + w * 0.085), 0x5b2f16, SKIN.wood, m);
  b.ball(then(m, place(0.36, 1.1, 0.95 + w * 0.085)), 0.07, 0xc99a45, SKIN.brass);
  for (const x of [-0.29, 0.29]) {
    b.add(new BoxGeometry(1.02, 1.02, 0.5).translate(x * w * 0.75, h * 0.42, 0.45 + w * 0.08), 0x4a2612, SKIN.wood, m);
    b.heap(then(m, place(x * w * 0.75, h * 0.42 - 0.55, 0.72 + w * 0.08), new Matrix4().makeScale(1, 1, 0.4)), 0.6, 0.18);
    const pane = [[-0.36, -0.36], [0.36, -0.36], [0.36, 0.36], [-0.36, 0.36]].map(([a, c]) => new Vector3(x * w * 0.75 + a!, h * 0.42 + c!, 0.72 + w * 0.08).applyMatrix4(m));
    b.shine(pane as [Vector3, Vector3, Vector3, Vector3]);
  }
}

/** Four Brussels waffles on a plate, strawberries on top, and a jug in the air that never stops pouring syrup. */
export function pouredStack(b: Batter, m: Matrix4, w: number): void {
  dish(b, m, w * 0.78);
  const thick = w * 0.17;
  let y = w * 0.09;
  for (let k = 0; k < 4; k++) {
    b.waffle(then(m, new Matrix4().makeTranslation((b.random() - 0.5) * w * 0.14, y + thick / 2, (b.random() - 0.5) * w * 0.14), lay((b.random() - 0.5) * 0.07, (b.random() - 0.5) * 0.5)), w, w, thick, { cols: 5, rows: 5, crust: CRUST.golden, pit: thick * 0.3, ridge: 0.14, dust: 0.3, smooth: k < 3 }, 0.12, 0.012);
    y += thick * 0.98;
  }
  const top = then(m, place(0, y, 0));
  poured(b, top, w * 0.47, w * 0.34, GLAZE, SKIN.syrup);
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4;
    const r = w * 0.06 * Math.sqrt(k);
    slice(b, then(top, place(Math.cos(a) * r, w * (0.13 - 0.012 * k), Math.sin(a) * r, a), new Matrix4().makeRotationX(-0.9 + b.random())), w * 0.1);
  }
  // The jug hangs in the air, tilted; its lip is where the stream begins.
  const lip = y + w * 0.72;
  b.add(new CylinderGeometry(w * 0.022, w * 0.012, w * 0.62, 10).translate(w * 0.1, y + w * 0.41, 0), GLAZE, SKIN.syrup, m);
  const high = w * 0.62;
  jug(b, then(m, new Matrix4().makeTranslation(w * 0.1 + high * 1.02, lip - high * 0.1, 0), new Matrix4().makeRotationY(-Math.PI / 2), new Matrix4().makeRotationX(1.12)), high, true);
}

/** Round waffles of dark chocolate with three scoops of vanilla and sauce over everything. */
export function darkWaffles(b: Batter, m: Matrix4, r: number): void {
  dish(b, m, r * 1.3);
  const thick = r * 0.3;
  let y = r * 0.12;
  for (let k = 0; k < 2; k++) {
    b.waffle(then(m, place((b.random() - 0.5) * r * 0.1, y + thick / 2, 0), lay(0, b.random())), r * 2, r * 2, thick, { cols: 9, rows: 9, crust: CRUST.dark, pit: thick * 0.32, ridge: 0.15, smooth: k === 0 }, 1);
    y += thick * 0.97;
  }
  const scoops = [[-0.3, 0.16, 0.34], [0.32, 0.12, 0.32], [0.02, -0.3, 0.33]] as const;
  // Its front one lies nearest to the road.
  for (const [x, z, size] of scoops) {
    const at = then(m, place(x * r, y + size * r * 0.72, -z * r));
    const ball = new SphereGeometry(size * r, 24, 16);
    const p = ball.attributes.position!;
    for (let v = 0; v < p.count; v++) {
      const low = p.getY(v) < -size * r * 0.35 ? 1.16 + 0.1 * Math.sin(Math.atan2(p.getZ(v), p.getX(v)) * 6) : 1 + 0.035 * b.noise.simplex2(p.getX(v) * 2 + x * 9, p.getY(v) * 3 + p.getZ(v));
      p.setXYZ(v, p.getX(v) * low, p.getY(v), p.getZ(v) * low);
    }
    ball.computeVertexNormals();
    b.add(ball, 0xf1e0ba, SKIN.ice, at);
    // Threads of sauce hug the ball.
    for (let k = 0; k < 7; k++) {
      const turn = k * 0.9 + x * 5;
      const long = 0.9 + 1.1 * b.random();
      b.add(sheet(9, 2, (u, v, out) => {
        const t = 0.12 + u * long;
        const wide = (v - 0.5) * 0.16 * (1 - 0.35 * u);
        const q = size * r * (1.02 + 0.03 * Math.sin(v * Math.PI));
        const a = turn + 0.25 * Math.sin(u * 5 + k) + wide / Math.max(0.3, Math.sin(t));
        return out.set(Math.cos(a) * Math.sin(t) * q, Math.cos(t) * q, Math.sin(a) * Math.sin(t) * q);
      }), CHOCOLATE, SKIN.chocolate, at);
    }
  }
  poured(b, then(m, place(0, y - 0.04, 0)), r * 1.0, r * 0.3, CHOCOLATE, SKIN.chocolate);
  for (let k = 0; k < 7; k++) {
    const a = k * 0.93;
    b.add(new SphereGeometry(1, 10, 5).scale(r * (0.08 + 0.07 * b.random()), 0.05, r * 0.07), CHOCOLATE, SKIN.chocolate, then(m, place(Math.cos(a) * r * 1.12, r * 0.115, Math.sin(a) * r * 1.12, a)));
  }
}

/** A tower of chocolate waffles with a thick green pistachio filling, chocolate running down one corner. */
export function sandwich(b: Batter, m: Matrix4, w: number, layers: number): number {
  let y = 0.05;
  const [bread, fill] = [w * 0.13, w * 0.24];
  const slab = (k: number, last: boolean): void => {
    b.waffle(then(m, place((b.random() - 0.5) * 0.12, y + bread / 2, 0), lay(0, (b.random() - 0.5) * 0.12)), w, w * 0.94, bread, { cols: 5, rows: 5, crust: CRUST.dark, pit: bread * 0.42, ridge: 0.15, smooth: !last }, 0.22 + 0.02 * k);
    y += bread * 0.92;
  };
  for (let k = 0; k < layers; k++) {
    slab(k, false);
    const seed = b.random() * 40;
    // The filling is a tangle of fine threads.
    b.add(sheet(60, 6, (u, v, out) => {
      const a = u * Math.PI * 2;
      const box = (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** -0.2;
      const q = w * 0.47 * box * (0.96 + 0.07 * Math.sin(v * Math.PI)) + 0.09 * b.noise.simplex2(u * 34 + seed, v * 5);
      return out.set(Math.cos(a) * q, v * fill, -Math.sin(a) * q);
    }), PISTACHIO, SKIN.cloth, then(m, place(0, y, 0)));
    for (let n = 0; n < 26; n++) {
      const side = Math.floor(b.random() * 4);
      const local = then(m, place(0, y + fill * (0.15 + 0.7 * b.random()), 0, (side * Math.PI) / 2), new Matrix4().makeTranslation((b.random() - 0.5) * w * 0.86, 0, w * 0.485), new Matrix4().makeRotationZ(b.random() * 3));
      b.add(new CapsuleGeometry(0.035, 0.4 + 0.5 * b.random(), 2, 5), n % 3 === 0 ? 0xb9b657 : 0x7f8a2c, SKIN.cloth, local);
    }
    y += fill;
  }
  slab(layers, true);
  poured(b, then(m, place(w * 0.22, y, w * 0.2)), w * 0.3, w * 0.75, 0x4a2110, SKIN.chocolate);
  return y;
}

/** A sheet of newspaper round a warm Liège waffle; what it says is nobody's business. */
export function wrapped(b: Batter, m: Matrix4, w: number): void {
  b.dough(then(m, new Matrix4().makeTranslation(0, w * 0.86, 0.05), new Matrix4().makeRotationZ(0.75), new Matrix4().makeRotationX(-0.08)), w, w * 0.92, w * 0.18, { across: 5, salt: 18, burnt: 1 });
  const paper = (side: number, out_: number) => (u: number, v: number, out: Vector3): Vector3 => {
    const x = (u - 0.5) * 2;
    const reach = w * (0.12 + 0.62 * v);
    const fold = 0.05 * w * Math.sin(u * 9 + side) * v;
    return out.set(x * reach, v * w * (side > 0 ? 0.78 - 0.3 * u : 1.05 + 0.24 * u), side * (w * (0.07 + 0.13 * Math.sqrt(Math.max(0, 1 - x * x)) * (0.4 + v)) + fold + out_));
  };
  for (const side of [1, -1]) {
    b.add(sheet(16, 8, paper(side, 0)), 0xd9d5c9, SKIN.cloth, m);
    // Rows of print, with a heading and a hole where a picture was.
    for (let row = 0; row < 15; row++) for (let col = 0; col < 3; col++) {
      if (row > 8 && row < 13 && col === 1) continue;
      const [v0, thick, u0] = [0.2 + row * 0.052, row === 14 ? 0.032 : 0.017, 0.08 + col * 0.3];
      b.add(sheet(5, 1, (u, v, out) => paper(side, 0.02)(u0 + u * (0.2 + 0.05 * Math.sin(row * 7 + col)), v0 + v * thick, out)), row === 14 ? 0x3c3b39 : 0x8b8880, SKIN.cloth, m);
    }
  }
}

/** A Liège waffle on its napkin, with a fork of two teeth in it as large as a lamp post. */
export function forked(b: Batter, m: Matrix4, w: number): void {
  b.add(sheet(8, 8, (u, v, out) => out.set((u - 0.5) * w * 1.5, 0.08 + 0.07 * Math.sin(u * 7) * Math.cos(v * 5), (v - 0.5) * w * 1.3)), 0xf0eeea, SKIN.cloth, m);
  b.dough(then(m, place(0, w * 0.27, -w * 0.06), lay(0.32, 0.2)), w, w * 0.9, w * 0.2, { across: 5, salt: 20, burnt: 0.5 });
  const fork = then(m, place(w * 0.12, w * 0.24, w * 0.3), new Matrix4().makeRotationY(0.5), new Matrix4().makeRotationX(0.95));
  for (const x of [-0.045, 0.045]) b.add(new CylinderGeometry(w * 0.013, w * 0.009, w * 0.55, 8).translate(x * w, w * 0.2, 0), STEEL, SKIN.steel, fork);
  b.add(new TorusGeometry(w * 0.045, w * 0.013, 6, 12, Math.PI).translate(0, w * 0.475, 0), STEEL, SKIN.steel, fork);
  b.add(new CylinderGeometry(w * 0.024, w * 0.016, w * 0.6, 10).translate(0, w * 0.81, 0), STEEL, SKIN.steel, fork);
}

/** Loose things on the ground: lumps of chocolate, sugar, strawberries. */
export function crumbs(b: Batter, m: Matrix4, kind: number): void {
  const n = 3 + Math.floor(b.random() * 3);
  for (let k = 0; k < n; k++) {
    const s = 0.28 + 0.3 * b.random();
    const at = then(m, place((b.random() - 0.5) * 1.7, k > 2 ? s * 1.4 : s * 0.45, (b.random() - 0.5) * 1.1, b.random() * 6));
    if (kind === 0) {
      b.add(new BoxGeometry(s * 1.5, s * 0.8, s * 1.5), CHOCOLATE, SKIN.chocolate, at);
      b.add(new CylinderGeometry(s * 0.55, s * 0.95, s * 0.2, 4).rotateY(Math.PI / 4).translate(0, s * 0.5, 0), 0x3d1c0c, SKIN.chocolate, at);
    } else if (kind === 1) b.add(new OctahedronGeometry(s * 0.8).scale(1.1, 0.8, 1), 0xf6f1e6, [0.2, 0, 0], at);
    else b.berry(then(at, new Matrix4().makeRotationZ(1.75)), s * 0.72);
  }
}

/** Two Brussels waffles on a grey plate under icing sugar, with a row of whipped cream and fruit of the wood. */
export function fruity(b: Batter, m: Matrix4, w: number): void {
  const d = w * 0.6;
  b.add(new LatheGeometry(([[0, 0.03], [0.8, 0.03], [0.95, 0.09], [1, 0.13], [0.99, 0.16], [0.93, 0.13], [0.78, 0.075], [0, 0.07]] as const).map(([a, y]) => new Vector2(a * w * 0.72, y * w * 0.6)), 40), 0x77716b, [0.22, 0, 0], m);
  const thick = w * 0.13;
  const recipe = { cols: 6, rows: 4, crust: CRUST.golden, pit: thick * 0.42, ridge: 0.11, dust: 0.85 } as const;
  b.waffle(then(m, place(0, w * 0.05 + thick / 2, 0), lay(0, 0.35)), w, d, thick, { ...recipe, smooth: true });
  const top = then(m, new Matrix4().makeTranslation(0, w * 0.075 + thick * 1.5, -w * 0.02), new Matrix4().makeRotationX(0.16), new Matrix4().makeRotationY(-0.12));
  b.waffle(then(top, lay()), w, d, thick, { ...recipe, smooth: true });
  // The seam between the two halves of the iron holds sugar too.
  const on = then(top, place(0, thick * 0.42, 0, 0.42));
  for (let k = 0; k < 6; k++) b.cream(then(on, place((k - 2.5) * w * 0.125, 0, 0), new Matrix4().makeRotationZ(-0.35)), w * 0.095);
  const fruit = [0xa3122c, 0x20131f, 0x2f4470, 0xc4152a] as const;
  for (let k = 0; k < 13; k++) {
    const kind = k % 4;
    const at = then(on, place((k / 12 - 0.5) * w * 0.84, w * (0.07 + 0.05 * b.random()), (k % 2 === 0 ? 1 : -1) * w * (0.05 + 0.05 * b.random()), k));
    if (kind === 2) {
      b.add(new SphereGeometry(w * 0.045, 14, 10), fruit[2], [0.5, 0, 0], at);
      b.add(new TorusGeometry(w * 0.014, w * 0.006, 5, 10).rotateX(Math.PI / 2).translate(0, w * 0.043, 0), 0x18243f, [0.5, 0, 0], at);
    } else if (kind === 3) b.add(new SphereGeometry(w * 0.028, 12, 9), fruit[3], SKIN.berry, at);
    else for (let n = 0; n < 26; n++) {
      // Raspberries and blackberries are bunches of drops.
      const y = 1 - (n / 25) * 2;
      const q = Math.sqrt(1 - y * y) * (1 + 0.15 * y);
      b.add(new SphereGeometry(w * 0.0165, 6, 4), fruit[kind]!, SKIN.berry, then(at, place(Math.cos(n * 2.4) * q * w * 0.036, y * w * 0.045, Math.sin(n * 2.4) * q * w * 0.036)));
    }
  }
  for (const [x, turn] of [[-0.05, 0.4], [0.03, 2.2]] as const) b.add(new SphereGeometry(w * 0.05, 10, 5).scale(1, 0.12, 0.5).rotateZ(0.4), 0x4f8a35, SKIN.leaf, then(on, place(x * w, w * 0.15, 0, turn)));
}

/** Two Liège waffles with their pale rim on a plate, the one leaning on the other. */
export function pair(b: Batter, m: Matrix4, w: number): void {
  dish(b, m, w * 1.05);
  b.dough(then(m, place(-w * 0.26, w * 0.2, w * 0.1), lay(0, 0.3)), w * 1.05, w * 0.95, w * 0.2, { across: 5, salt: 12, burnt: 0.7 });
  b.dough(then(m, place(w * 0.3, w * 0.44, -w * 0.05), new Matrix4().makeRotationZ(-0.25), lay(0.75, -0.2)), w, w * 0.92, w * 0.2, { across: 5, salt: 12, burnt: 0.3 });
}

/** Brussels waffles fresh from the iron, thick with icing sugar: one on the plate, one across it, standing up a little. */
export function dusted(b: Batter, m: Matrix4, w: number): void {
  dish(b, m, w * 0.78);
  const thick = w * 0.15;
  const recipe = { cols: 5, rows: 3, crust: CRUST.golden, pit: thick * 0.45, ridge: 0.1, dust: 1, smooth: true } as const;
  b.waffle(then(m, place(-w * 0.05, w * 0.07 + thick / 2, w * 0.12), lay(0, 0.5)), w, w * 0.6, thick, recipe);
  b.waffle(then(m, place(w * 0.02, w * 0.33, -w * 0.1), lay(0.62, -0.28)), w, w * 0.6, thick, recipe);
  // What fell beside it.
  for (let k = 0; k < 7; k++) b.heap(then(m, place((b.random() - 0.5) * w * 1.1, w * 0.07, (b.random() - 0.5) * w, b.random() * 6)), w * (0.07 + 0.06 * b.random()), 0.12);
}
