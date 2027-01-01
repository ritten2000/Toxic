import type { DataTexture, Material, Object3D, Texture } from 'three';
import {
  BoxGeometry, CapsuleGeometry, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, OctahedronGeometry, Shape, SphereGeometry,
  Vector2, Vector3,
} from 'three';
import { Batter, CHOCOLATE, CREAM, CRUST, PEARL, place, sheet, SKIN, STEEL, SUGAR, SYRUP, then, type Form, type Recipe } from './KartBatter.ts';
import { buildIron, buildKitchen, butter, jug, plates } from './KartIron.ts';
import { createBatter, createBunting, createSteam, createWisps, Cutlery, SugarCaster, SugarSnow } from './KartKitchen.ts';
import { crumbs, darkWaffles, dipped, dusted, fruity, forked, pair, pouredStack, sandwich, wrapped } from './KartPatisserie.ts';
import { buildGate, GATE } from './KartGate.ts';
import { chunks, spread } from './KartChunks.ts';
import { KartKid, loadSculpture } from './KartKid.ts';
import { cakeStand, serve } from './KartServing.ts';
import { buildSquare } from './KartSquare.ts';
import { SHADE_GLSL, SHADED_GLSL, type KartShade, type Point } from './KartShade.ts';
import { PAVED } from './KartTowns.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';
import type { Roadside } from './Roadside.ts';

/** The sugared ground: middle, and half its length and width. */
const GROUND = { x: 108, z: 71, a: 95, b: 39 } as const;
/** Is this spot of the ground sugared? The grass asks the same and leaves it out. */
export const SUGAR_GLSL = /* glsl */ `
  bool sugared(sampler2D grain, vec2 at, out float drift) {
    drift = texture2D(grain, at * 0.021).r;
    float far = length((at - vec2(${GROUND.x.toFixed(1)}, ${GROUND.z.toFixed(1)})) / vec2(${GROUND.a.toFixed(1)}, ${GROUND.b.toFixed(1)}));
    return far + 0.16 * (drift - 0.5) < 0.95 && at.y < (at.x > ${PAVED[1][0].toFixed(1)} ? ${PAVED[1][2].toFixed(1)} : ${PAVED[0][2].toFixed(1)});
  }`;

/** Chocolate that ran over an edge: `w` metres wide, the drips hang down from the origin. */
function sauce(b: Batter, w: number, most = 1.1): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-w / 2, 0.25);
  shape.lineTo(-w / 2, -0.2);
  const n = Math.max(3, Math.round(w / 0.75));
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + ((k + 0.5) / n) * w;
    const half = (w / n) * 0.36;
    const long = 0.3 + most * b.random();
    shape.lineTo(x - half, -0.2);
    shape.lineTo(x - half, -long);
    shape.quadraticCurveTo(x - half, -long - half * 1.5, x, -long - half * 1.5);
    shape.quadraticCurveTo(x + half, -long - half * 1.5, x + half, -long);
    shape.lineTo(x + half, -0.2);
  }
  shape.lineTo(w / 2, -0.2);
  shape.lineTo(w / 2, 0.25);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 4 });
}

/** A tall guild house of Brussels waffles with a stepped gable; the front faces +Z. */
function guild(b: Batter, m: Matrix4, floors: number, look: number): number {
  const [w, d] = [6.6, 6.4];
  const cell = w / 7;
  const rows = 3 + floors * 3;
  const h = rows * cell;
  const at = (...local: Matrix4[]): Matrix4 => then(m, ...local);
  const base = { crust: CRUST.brussels, pit: 0.3, smooth: true, dust: 0.5 } as const;
  const front = place(0, h / 2, d / 2);
  const night = (c: number, r: number): boolean => (r < 3 ? r > 0 && (look % 2 === 0 ? c < 4 : c > 2) && c % 3 !== 0 : r % 3 !== 2 && c % 2 === 1 && (c * 5 + Math.floor(r / 3) * 3 + look) % 7 < 5);
  const door = look % 2 === 0 ? 5 : 1;
  b.waffle(at(front), w, h, 0.8, { ...base, cols: 7, rows, lit: night, skip: (c, r) => c === door && r < 2 });
  b.add(new BoxGeometry(cell * 1.02, cell * 2, 0.4).translate((door - 3) * cell, cell, d / 2), CHOCOLATE, SKIN.chocolate, m);
  b.ball(at(place((door - 2.68) * cell, cell * 0.95, d / 2 + 0.24)), 0.07, 0xc99a45, SKIN.brass);
  const step = cell * 1.2;
  for (let k = 1; k <= 3; k++) {
    const wide = cell * (7 - 2 * k);
    b.waffle(at(place(0, h + (k - 0.5) * step, d / 2)), wide, step * 1.02, 0.74, { ...base, cols: 7 - 2 * k, rows: 1, lit: (c) => k === 1 && c === 2 });
    // Icing sugar stays on every step.
    for (const side of [-1, 1]) b.heap(at(place(side * (wide / 2 + cell * 0.48), h + (k - 1) * step - 0.06, d / 2), new Matrix4().makeScale(1, 1, 0.75)), cell * 0.62, 0.36);
  }
  const top = h + 3 * step;
  b.cream(at(place(0, top - 0.12, d / 2)), 0.62);
  if (look % 3 === 0) b.berry(at(place(0, top + 0.5, d / 2)), 0.42);
  for (const side of [-1, 1]) b.waffle(at(place(side * (w / 2), h / 2, 0, (side * Math.PI) / 2)), d, h, 0.6, { ...base, cols: 6, rows: Math.round(rows * 0.7), pit: 0.22, lit: (c, r) => c % 3 === 1 && r % 3 === 1 && b.random() < 0.6 });
  b.waffle(at(place(0, h / 2, -d / 2, Math.PI)), w, h, 0.6, { ...base, cols: 6, rows: Math.round(rows * 0.7), pit: 0.22, lit: 0.12 });
  // The roof lies under a thick, soft layer that hangs over the gutters.
  const rise = step * 2.55;
  const seed = b.random() * 40;
  b.add(sheet(16, 9, (u, v, out) => {
    const [x, z] = [u * 2 - 1, v * 2 - 1];
    const lip = Math.max(0, (Math.abs(x) - 0.88) / 0.12) ** 2;
    const back = Math.max(0, (-z - 0.88) / 0.12) ** 2;
    const lump = 0.17 * b.noise.simplex2(x * 2.4 + seed, z * 2.6) + 0.08 * b.noise.simplex2(x * 6 + seed, z * 6);
    return out.set(x * (w / 2 + 0.42 - 0.14 * lip), h + rise * (1 - Math.abs(x) ** 1.15) + 0.42 + lump - lip * (0.75 + 0.35 * Math.sin(z * 9 + seed)) - back * 0.7, z * (d / 2 - 0.12) - 0.2 - 0.25 * (1 - back));
  }), SUGAR, SKIN.sugar, m);
  // A chimney of cream.
  const stack = at(place(w * 0.24, h + rise * 0.62, -d * 0.16));
  b.waffle(then(stack, place(0, 0.8, 0)), 1.1, 1.9, 0.9, { cols: 2, rows: 3, crust: CRUST.liege, pit: 0.12, smooth: true });
  b.cream(then(stack, place(0, 1.65, 0)), 0.66);
  if (look % 3 === 1) b.add(sauce(b, w + 0.1, 1.5), CHOCOLATE, SKIN.chocolate, at(place(0, h + 0.05, d / 2 + 0.36)));
  else for (let k = 0; k < 9; k++) b.cream(at(place((k / 8 - 0.5) * w, h - 0.1, d / 2 + 0.32)), 0.3);
  // A striped awning over the shop.
  const middle = (look % 2 === 0 ? -1.5 : 1.5) * cell;
  for (let k = 0; k < 8; k++) b.add(new BoxGeometry(cell * 0.58, 0.07, 1.25).rotateX(0.5).translate(middle + (k - 3.5) * cell * 0.58, cell * 3.05, d / 2 + 0.92), k % 2 === 0 ? CREAM : look % 2 === 0 ? 0xc9414f : 0x4a2414, SKIN.cloth, m);
  return top;
}

/** A round, leaning house of one Liège waffle, with lumps of pearl sugar baked into it. */
function liege(b: Batter, m: Matrix4, r: number, h: number): void {
  const seed = b.random() * 60;
  const reach = (a: number): number => (Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3) ** (-1 / 3) * (1 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 5 + seed * 2));
  const wall = (a: number, v: number, sink: number, out: Vector3): Vector3 => {
    const q = r * reach(a) * (1 + 0.05 * Math.sin(v * 7 + seed) - 0.26 * v ** 4) - sink;
    return out.set(Math.cos(a) * q + 0.7 * v * v * Math.sin(seed), v * h, Math.sin(a) * q + 0.4 * v * v * Math.cos(seed));
  };
  const cols = 15;
  const rows = Math.round(h / 1.15);
  const front = Math.floor(cols * 0.25);
  b.face((u, v, depth, out) => wall((1 - u) * Math.PI * 2, v, depth, out).applyMatrix4(m), {
    cols, rows, crust: CRUST.liege, pit: 0.34, ridge: 0.17, lit: (c, k) => k > 0 && k < rows - 1 && (c + k) % 3 === 0 && b.random() < 0.7, skip: (c, k) => k < 2 && c === cols - 1 - front,
  });
  const p = new Vector3();
  const a0 = ((front + 0.5) / cols) * Math.PI * 2;
  wall(a0, 0.12, 0.16, p);
  b.add(new CapsuleGeometry(0.62, 1.2, 4, 12).scale(1, 1, 0.32), CHOCOLATE, SKIN.chocolate, then(m, place(p.x, 1.05, p.z, Math.PI / 2 - a0)));
  const lump = new Matrix4();
  for (let k = 0; k < 90; k++) {
    wall(b.random() * Math.PI * 2, 0.04 + 0.92 * b.random(), 0.02, p);
    const s = 0.1 + 0.17 * b.random() ** 2;
    lump.makeRotationY(b.random() * 6).multiply(new Matrix4().makeRotationX(b.random() * 6)).scale(new Vector3(s, s * 0.8, s * 1.2)).setPosition(p);
    b.add(new OctahedronGeometry(1), PEARL, [0.18, 0, 0], then(m, lump));
  }
  // Glaze first, sugar over it.
  const dome = (over: number, drip: number, high: number) => (u: number, v: number, out: Vector3): Vector3 => {
    const a = u * Math.PI * 2;
    const t = (v * Math.PI) / 2;
    wall(a, 1, 0, out);
    const [cx, cz] = [0.7 * Math.sin(seed), 0.4 * Math.cos(seed)];
    const k = Math.cos(t) ** 0.7 * over;
    const y = h - 0.15 - (v === 0 ? drip * Math.max(0, Math.sin(a * 5 + seed) + 0.4 * Math.sin(a * 11)) : 0) + high * Math.sin(t) + 0.12 * Math.sin(a * 4 + v * 5 + seed) * Math.cos(t);
    return out.set(cx + (out.x - cx) * k, y, cz + (out.z - cz) * k);
  };
  b.add(sheet(40, 6, dome(1.07, 1.4, 1.1)), SYRUP, SKIN.syrup, m);
  b.add(sheet(26, 7, dome(1.02, 0.2, 1.9)), SUGAR, SKIN.sugar, m);
  const crown = then(m, place(0.7 * Math.sin(seed), h + 1.55, 0.4 * Math.cos(seed)));
  b.cream(crown, r * 0.42);
  b.berry(then(crown, place(0, r * 0.4, 0)), r * 0.2);
}

/** An oval bakery cottage of a soft, pale waffle. */
function cottage(b: Batter, m: Matrix4, w: number, h: number, d: number): void {
  const up = h * 0.4;
  const recipe: Recipe = { cols: 7, rows: 6, crust: CRUST.suzy, pit: 0.26, smooth: true, lit: (c, r) => (r === 2 || r === 3) && (c === 1 || c === 5 || (r === 3 && c === 3)) };
  b.waffle(then(m, place(0, up, d / 2)), w, h, 0.75, recipe, 0.85);
  b.waffle(then(m, place(0, up, -d / 2, Math.PI)), w, h, 0.75, { ...recipe, lit: 0.1 }, 0.85);
  const round: Form = (u, v, depth, out) => {
    const a = Math.PI * (1.2 - 1.4 * u);
    return out.set(Math.cos(a) * (w * 0.475 - depth), up + Math.sin(a) * (h * 0.475 - depth), (v - 0.5) * d).applyMatrix4(m);
  };
  b.face(round, { cols: 13, rows: 5, crust: CRUST.suzy, pit: 0.24, lit: (c, r) => (c === 2 || c === 10) && r % 2 === 1 });
  const seed = b.random() * 40;
  b.add(sheet(18, 8, (u, v, out) => {
    const a = Math.PI * (0.9 - 0.8 * u);
    const [x, z] = [Math.abs(u * 2 - 1), v * 2 - 1];
    const thick = 0.36 * (1 - x ** 8) * (1 - 0.6 * Math.abs(z) ** 8) + 0.12 * b.noise.simplex2(u * 5 + seed, v * 4);
    return out.set(Math.cos(a) * (w * 0.485 + thick), up + Math.sin(a) * (h * 0.485 + thick) - (x > 0.99 ? 0.35 * (1 + Math.sin(v * 21 + seed)) : 0), z * (d / 2 + 0.3));
  }), SUGAR, SKIN.sugar, m);
  b.add(new CapsuleGeometry(0.6, 0.9, 4, 14).scale(1, 1, 0.3).translate(0, 0.9, d / 2 + 0.36), CHOCOLATE, SKIN.chocolate, m);
  b.ball(then(m, place(0.34, 0.95, d / 2 + 0.58)), 0.07, 0xc99a45, SKIN.brass);
  b.rod(then(m, place(w * 0.2, up + h * 0.4, -d * 0.1)), 0.34, 1.3, 0xb98a52, SKIN.wood);
  b.cream(then(m, place(w * 0.2, up + h * 0.4 + 1.2, -d * 0.1)), 0.5);
}

/** A tower of thin waffles with warm caramel between them that runs down its sides. */
function syrupTower(b: Batter, m: Matrix4, r: number, floors: number): void {
  const [wafer, gap] = [0.4, 0.17];
  let y = 0;
  let [ox, oz] = [0, 0];
  for (let k = 0; k < floors; k++) {
    const size = r * (0.97 + 0.06 * b.random());
    [ox, oz] = [(b.random() - 0.5) * 0.3, (b.random() - 0.5) * 0.3];
    const at = then(m, place(ox, y, oz));
    const line = ([[0.5, 0], [0.97, 0], [1, 0.1], [1, wafer - 0.1], [0.97, wafer], [0.5, wafer]] as const).map(([a, h]) => new Vector2(a * size, h));
    b.bake(new LatheGeometry(line, 30), k % 2 === 0 ? 0xc27a2f : 0xb56d28, at);
    y += wafer;
    if (k === floors - 1) break;
    const bulge = ([[0.86, -0.02], [0.985, 0.02], [1.01, gap / 2], [0.985, gap - 0.02], [0.86, gap + 0.02]] as const).map(([a, h]) => new Vector2(a * r, h));
    b.add(new LatheGeometry(bulge, 30), SYRUP, SKIN.syrup, then(m, place(0, y, 0)));
    for (let n = 0; n < 4; n++) {
      const a = b.random() * Math.PI * 2;
      const long = 0.25 + 1.1 * b.random() ** 2;
      b.add(new CapsuleGeometry(0.1 + 0.05 * b.random(), long, 3, 8), SYRUP, SKIN.syrup, then(m, place(Math.cos(a) * r * 1.02, y - long / 2 + 0.05, Math.sin(a) * r * 1.02)));
    }
    y += gap;
  }
  // Windows between the layers, with a frame of chocolate and a sill that caught the sugar.
  for (let f = 0; f < Math.floor(floors / 4); f++) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + f * 0.6 + 0.3;
      const local = then(m, place(Math.cos(a) * r * 0.99, 1.75 + f * 2.28, Math.sin(a) * r * 0.99, Math.PI / 2 - a));
      b.add(new BoxGeometry(1.02, 1.36, 0.36), CHOCOLATE, SKIN.chocolate, local);
      for (const [x, h] of [[-0.23, 0.29], [0.23, 0.29], [-0.23, -0.29], [0.23, -0.29]] as const) {
        const pane = ([[-0.18, -0.24], [0.18, -0.24], [0.18, 0.24], [-0.18, 0.24]] as const).map(([dx, dy]) => new Vector3(x + dx, h + dy, 0.19).applyMatrix4(local));
        b.shine(pane as [Vector3, Vector3, Vector3, Vector3]);
      }
      b.heap(then(local, place(0, -0.7, 0.18), new Matrix4().makeScale(1, 1, 0.45)), 0.6, 0.16);
    }
  }
  const roof = then(m, new Matrix4().makeTranslation(ox, y + 0.25, oz), new Matrix4().makeRotationZ(0.06), new Matrix4().makeRotationX(-Math.PI / 2));
  b.waffle(roof, r * 2.35, r * 2.35, 0.5, { cols: 11, rows: 11, crust: CRUST.crisp, pit: 0.11, smooth: true }, 1);
  b.heap(then(m, place(ox, y + 0.35, oz)), r * 0.98, r * 0.5);
  b.cream(then(m, place(ox, y + r * 0.42, oz)), r * 0.42);
}

/** The highest pile: thick Liège waffles, cream and a strawberry like a balloon. */
function pile(b: Batter, m: Matrix4, count: number, r: number): number {
  let y = 0;
  for (let k = 0; k < count; k++) {
    const thick = 1.35 + 0.25 * b.random();
    const size = r * 2 * (1 - k * 0.055);
    const lie = then(m, new Matrix4().makeTranslation((b.random() - 0.5) * 0.7, y + thick / 2, (b.random() - 0.5) * 0.7), new Matrix4().makeRotationY(b.random() * 6), new Matrix4().makeRotationX(-Math.PI / 2 + (b.random() - 0.5) * 0.1));
    b.waffle(lie, size, size * 0.86, thick, { cols: 6, rows: 5, crust: CRUST.liege, pit: 0.36, ridge: 0.16, smooth: k < count - 1 }, 0.9, 0.035);
    for (let s = 0; s < 30; s++) {
      const a = b.random() * Math.PI * 2;
      const big = 0.12 + 0.12 * b.random();
      b.add(new OctahedronGeometry(big).rotateX(a * 3).translate(Math.cos(a) * size * 0.45, Math.sin(a) * size * 0.385, (b.random() - 0.5) * thick * 0.8), PEARL, [0.18, 0, 0], lie);
    }
    y += thick * 0.93;
  }
  b.cream(then(m, place(0, y - 0.2, 0)), r * 0.72);
  b.berry(then(m, place(0, y + r * 0.62, 0)), r * 0.36);
  return y + r * 1.4;
}

/** A cone with scoops of ice cream, on its point. */
function cone(b: Batter, m: Matrix4, h: number, scoops: readonly number[]): void {
  const r = h * 0.27;
  // The wafer is baked flat with slanting pits and rolled up.
  const wall: Form = (u, v, depth, out) => {
    const a = u * Math.PI * 2 + v * 1.5;
    const q = Math.max(0.03, r * (0.04 + 0.96 * v) - depth * (0.2 + 0.8 * v));
    return out.set(Math.cos(-a) * q, v * h, Math.sin(-a) * q).applyMatrix4(m);
  };
  b.face(wall, { cols: 13, rows: 8, crust: CRUST.crisp, pit: 0.13, ridge: 0.1 });
  b.bake(new CylinderGeometry(r * 1.13, r * 1.02, h * 0.09, 24, 1, true).translate(0, h * 0.99, 0), 0xb9772c, m);
  let y = h * 1.12;
  scoops.forEach((colour, k) => {
    const size = r * (1.02 - k * 0.14);
    const ball = new SphereGeometry(size, 20, 14);
    const at = ball.attributes.position!;
    for (let v = 0; v < at.count; v++) {
      const [x, z] = [at.getX(v), at.getZ(v)];
      const low = at.getY(v) < -size * 0.25 ? 1.1 + 0.07 * Math.sin(Math.atan2(z, x) * 7 + k) : 1 + 0.03 * b.noise.simplex2(x * 2.2 + k * 9, at.getY(v) * 2.2 + z);
      at.setXYZ(v, x * low, at.getY(v), z * low);
    }
    ball.computeVertexNormals();
    b.add(ball, colour, SKIN.ice, then(m, place(0, y, 0)));
    y += size * 1.12;
  });
  // A rolled wafer stuck into the top.
  b.bake(new CylinderGeometry(h * 0.035, h * 0.035, h * 0.42, 10).rotateZ(-0.35).translate(h * 0.12, y + h * 0.05, 0), 0xc98f3f, m);
}

/** A street lamp like a sugar shaker. */
function shaker(b: Batter, m: Matrix4): void {
  b.rod(m, 0.06, 3.1, 0x2a2420, SKIN.iron, 0.12);
  b.add(new CylinderGeometry(0.34, 0.2, 0.12, 14).translate(0, 3.1, 0), STEEL, SKIN.steel, m);
  b.lamp(then(m, place(0, 3.52, 0), new Matrix4().makeScale(0.9, 1.35, 0.9)), 0.33);
  b.add(new LatheGeometry(([[0.36, 0], [0.37, 0.1], [0.33, 0.13], [0.3, 0.3], [0.16, 0.42], [0, 0.45]] as const).map(([a, y]) => new Vector2(a, y)), 16).translate(0, 3.9, 0), STEEL, SKIN.steel, m);
  for (let k = 0; k < 6; k++) b.ball(then(m, place(0.17 * Math.cos(k * 1.047), 4.29, 0.17 * Math.sin(k * 1.047))), 0.032, 0x17130f, SKIN.cloth);
}

/** Icing sugar that was swept against the barriers, down to the ground beside the hill. */
function banks(b: Batter, track: KartTrack, from: number, to: number): void {
  const spot = KartTrack.createSpot();
  const n = Math.round((to - from) / 1.2);
  for (const side of [-1, 1]) {
    b.add(sheet(n, 4, (u, v, out) => {
      const s = from + u * (to - from);
      track.sample(s, spot);
      const edge = spot.y + spot.bank * side * 4.9;
      const lump = 0.5 + 0.5 * b.noise.simplex2(s * 0.23, side * 9 + v * 1.4);
      const foot = 5.7 + 0.9 * Math.max(0, edge) + 0.5 * lump;
      const lat = side * (4.79 + (foot - 4.79) * v);
      const y = v === 0 ? edge + 0.2 : v === 1 ? -0.08 : Math.max(0, edge + 0.3 * lump + 0.08) * Math.cos((v * Math.PI) / 2) ** 0.8;
      return out.set(spot.x - spot.tz * lat, y, spot.z + spot.tx * lat);
    }), SUGAR, SKIN.sugar);
  }
}

/** Instead of a wall: half waffles that stick out of the whipped cream on both sides of the road, shoulder to shoulder. */
function fence(track: KartTrack, [crumb, sauce]: readonly MeshStandardMaterial[], grain: DataTexture, time: { value: number }): InstancedMesh[] {
  const kit = new Batter();
  const up = new Matrix4();
  // Half a waffle from the iron, with its cut side in the ground.
  const half = (b: Batter, crust: Recipe['crust'], w: number, dust: number): void => {
    const thick = 0.2;
    const side = (sign: number): Form => (u, v, depth, out) => {
      const x = (sign > 0 ? u : 1 - u) * 2 - 1;
      const [a, c] = [x * Math.sqrt(1 - (v * v) / 2), v * Math.sqrt(1 - (x * x) / 2)];
      const rim = Math.max(Math.abs(x), v);
      return out.set((a * w) / 2, (c * w) / 2, sign * Math.max(0.02, (thick / 2) * (1 - 0.4 * rim ** 6) - depth));
    };
    b.face(side(1), { cols: 6, rows: 3, crust, pit: 0.07, ridge: 0.15, dust });
    b.face(side(-1), { cols: 3, rows: 2, crust, pit: 0 });
    b.edge(side(1), (u, v, depth, out) => side(-1)(1 - u, v, depth, out), crust, 6);
  };
  const bakers: readonly ((b: Batter) => void)[] = [
    (b) => { half(b, CRUST.golden, 1.46, 0.3); },
    (b) => { b.dough(up, 1.42, 1.42, 0.26, { across: 4, dip: 0.38, fine: 20 }); },
    (b) => { half(b, CRUST.dark, 1.4, 0.45); },
    (b) => { b.dough(up, 1.46, 1.4, 0.26, { across: 4, salt: 14, fine: 20 }); },
  ];
  const order = [0, 1, 0, 3, 0, 1, 2, 3] as const;
  const places: Matrix4[][] = bakers.map(() => []);
  const [from, to] = track.waffles;
  const n = Math.round((to - from) / 0.98);
  for (const side of [1, -1]) for (let k = 0; k < n; k++) {
    // Each leans its own way, like biscuits that somebody pushed in by hand.
    const [a, c, d] = [0, 1, 2].map((i) => kit.noise.hash(k * 3 + i + (side > 0 ? 0 : 5000)) - 0.5) as [number, number, number];
    const lie = track.frame(from + (k + 0.5) * ((to - from) / n), side * (HALF_WIDTH + 0.2 + (k % 2) * 0.09), 0, new Matrix4());
    lie.multiply(new Matrix4().makeRotationY((side * Math.PI) / 2 + 0.24 * a)).multiply(new Matrix4().makeRotationX(-0.1 + 0.12 * c)).multiply(new Matrix4().makeRotationZ(0.2 * d));
    places[order[(k + (side > 0 ? 0 : 3)) % order.length]!]!.push(lie.scale(new Vector3(1, 1 + 0.22 * d, 1)));
  }
  return bakers.flatMap((bake, i) => {
    const b = new Batter();
    bake(b);
    return b.build(grain, time).slice(0, 2).flatMap(({ geometry }, k) => {
      if (geometry.attributes.position!.count === 0) return [];
      const mesh = new InstancedMesh(geometry, k === 0 ? crumb : sauce, places[i]!.length);
      places[i]!.forEach((m, j) => { mesh.setMatrixAt(j, m); });
      mesh.receiveShadow = true;
      mesh.name = 'WaffleFence';
      return spread(mesh, 26);
    });
  });
}

/** Icing sugar over caramel, with the shadows of the town on it. */
function soil(grain: DataTexture, shade: KartShade): Mesh {
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: grain }, ...shade.uniforms() });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSoil;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSoil = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uGrain;\nvarying vec2 vSoil;\n${SUGAR_GLSL}\n${SHADE_GLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `
        float fine = texture2D(uGrain, vSoil * 0.27).r;
        float drift;
        if (!sugared(uGrain, vSoil, drift)) discard;
        float lit_ = sunlit(vec3(vSoil.x, 0.0, vSoil.y));
        diffuseColor.rgb = mix(vec3(0.3, 0.125, 0.035), vec3(0.74, 0.69, 0.62), smoothstep(0.36, 0.56, drift + 0.25 * (fine - 0.5))) * (0.72 + 0.4 * fine);`)
      .replace('#include <lights_fragment_end>', SHADED_GLSL);
  };
  const ground = new Mesh(new CircleGeometry(1, 56).rotateX(-Math.PI / 2).scale(GROUND.a, 1, GROUND.b).translate(GROUND.x, -0.035, GROUND.z), material);
  ground.receiveShadow = true;
  ground.name = 'SugarGround';
  return ground;
}

export interface WaffleTown {
  readonly parts: readonly Object3D[];
  /** The half waffles along the road: far too small to see from anywhere else. */
  readonly fences: readonly InstancedMesh[];
  /** The sugar that snows goes along with the eye. */
  readonly snow: SugarSnow;
  readonly cutlery: Cutlery;
  /** One swallows the road, the other sits over the gate. */
  readonly kids: readonly KartKid[];
  readonly caster: SugarCaster;
  /** Moves the lid of the iron. */
  bake(): void;
  /** What chocolate, copper and syrup reflect. */
  reflect(sky: Texture): void;
}

/** Waffletown: every kind of waffle as large as a building, along the road, over it and round it. */
export function buildWaffles(side: Roadside, grain: DataTexture, time: { value: number }, shade: KartShade): WaffleTown {
  const { track } = side;
  const [from, to] = track.waffles;
  const b = new Batter();
  const spot = KartTrack.createSpot();
  const across = (s: number): Matrix4 => {
    track.sample(s, spot);
    return place(spot.x, 0, spot.z, Math.atan2(-spot.tx, -spot.tz));
  };
  const outline = (m: Matrix4, w: number, d: number): Point[] => ([[-w, -d], [w, -d], [w, d], [-w, d]] as const).map(([x, z]) => {
    const p = new Vector3(x / 2, 0, z / 2).applyMatrix4(m);
    return [p.x, p.z];
  });
  const ring = (x: number, z: number, r: number): Point[] => Array.from({ length: 10 }, (_, k) => [x + r * Math.cos(k * 0.6283), z + r * Math.sin(k * 0.6283)]);

  const doorway = across(from + 1);
  const chips = then(across(from - 14), place(-9.6, 0, 0, 0.75));
  const name = buildGate(b, doorway, chips);
  for (const end of [-1, 1]) shade.cast(outline(then(doorway, place(end * 9.6, 0, 0)), 7.6, GATE.deep), 0, 11);
  shade.cast(outline(doorway, 12, GATE.deep), GATE.low - 1, GATE.low);
  shade.cast(outline(chips, 5.8, 3.6), 0, 4);
  const press = new Batter();
  const { hearth, close } = buildIron(b, press, side, shade);
  const square = buildSquare(b, side, grain, shade, SUGAR_GLSL);
  const warm = { burst: hearth.burst, steam: [...hearth.steam, ...square.steam], fire: hearth.fire };
  buildKitchen(b, shade);

  // Out through the mouth of somebody who likes waffles.
  const kids = [new KartKid(across(track.kid), grain, time, 'road'), new KartKid(doorway, grain, time, 'gate')];
  for (const s of [track.kid, from + 1]) {
    track.sample(s, spot);
    shade.cast(ring(spot.x, spot.z, s === track.kid ? 7.5 : 4.4), s === track.kid ? 3 : 8, s === track.kid ? 20 : 19);
  }

  // Downhill the road goes through a waffle that was rolled while it was warm.
  const lie = new Matrix4();
  const [length, r] = [17, HALF_WIDTH + 2.1];
  // And in the far bend through one that was dipped in chocolate.
  const tubes = [track.iron + 21, track.nearest(171, 87)];
  const inTube = (s: number, more: number): boolean => tubes.some((enter) => track.within([enter - more, enter + length + more], s));
  tubes.forEach((enter, dark) => {
    const roll = (skin: number): Form => (u, v, depth, at) => {
      const a = Math.PI * (skin > 0 ? 1 - u : u) * 1.1 - 0.05 * Math.PI;
      const q = r + skin - (skin > 0 ? depth : -depth);
      const { elements } = track.frame(enter + v * length, Math.cos(a) * q, Math.sin(a) * q * 1.06 - 0.6 * Math.max(0, -Math.sin(a)), lie);
      return at.set(elements[12], elements[13], elements[14]);
    };
    const crust = dark ? CRUST.dark : CRUST.crisp;
    const rolled: Recipe = { cols: 17, rows: 13, crust, pit: 0.2, ridge: 0.11 };
    b.face(roll(0.55), rolled);
    b.face(roll(0), { ...rolled, lit: (c, k) => c % 4 === 2 && k % 3 === 1 });
    b.edge(roll(0.55), (u, v, depth, at) => roll(0)(1 - u, v, depth, at), crust, 17);
    for (let k = 0; k < 6; k++) {
      track.sample(enter + (k + 0.5) * (length / 6), spot);
      shade.cast(outline(place(spot.x, 0, spot.z, Math.atan2(spot.tx, spot.tz)), r * 2, length / 5), 0, spot.y + 5.8);
    }
  });

  // Everything else looks for a free spot.
  const taken: [number, number, number][] = [];
  // The road of the other world does not show here, so its place is free.
  const elsewhere = [track.throat + 9, track.loop[0] - 22] as const;
  const claim = (x: number, z: number, reach: number): boolean => !side.road(x, z, HALF_WIDTH + 1 + reach, 99, elsewhere) && !taken.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + reach) && taken.push([x, z, reach]) > 0;
  const iron = (s: number): boolean => track.within([track.iron - 16.5, track.iron + 16.5], s);
  track.sample(track.kid, spot);
  // Its head, and the hands in front of it.
  taken.push([spot.x, spot.z, 10.5], [spot.x - spot.tx * 9, spot.z - spot.tz * 9, 11]);
  taken.push([72.6, 70.4, 6.4], [83, 66, 5], [82, 45, 17]);
  // First the largest: in the middle of the bend a pile that can be seen from everywhere.
  taken.push([84, 80.5, 6]);
  shade.cast(ring(84, 80.5, 5), 0, pile(b, place(84, 0, 80.5), 7, 5.6));
  jug(b, place(94.5, 0, 68.5, -2.6), 5.2, true);
  jug(b, place(91.2, 0, 73.4, -1.9), 4.3, false);
  shade.cast(ring(94.5, 68.5, 1.9), 0, 5);
  shade.cast(ring(91.2, 73.4, 1.5), 0, 4.2);
  const pillar = plates(b, place(97.2, 0, 73.6), 1.9, 6);
  butter(b, place(97.2, pillar + 0.15, 73.6, 0.6), 0.85);
  // On a cake stand, leaning towards whoever comes in.
  const stand = place(78.6, 0, 72.6, -1.95);
  const servings = [cakeStand(b, stand, 4.5, 6.4, 0.46)];
  taken.push([78.6, 72.6, 3]);
  shade.cast(ring(78.6, 72.6, 6), 5.6, 9);
  const cutlery = new Cutlery([[91, 63.6], [77, 62.6]], time);
  taken.push([94.5, 68.5, 2.4], [91.2, 73.4, 2], [97.2, 73.6, 2.3]);

  const ices = [0xf1ddb0, 0xd8748a, 0x4a2414, 0xf3ead8, 0xe0a24e];
  let n = 0;
  for (const { m, x, z, s } of side.beside([from + 11, to - 11], 1.6, HALF_WIDTH + 5.8)) {
    const at = track.nearest(x, z);
    if (iron(s) || inTube(at, 3) || !claim(x, z, 3.75)) continue;
    const kind = [0, 5, 1, 6, 3, 0, 7, 2, 11, 12, 8, 9, 13, 1, 6, 0, 2, 5, 3, 10][n % 20]!;
    const look = n++;
    if (kind === 0) shade.cast(outline(m, 6.6, 6.4), 0, guild(b, m, 2 + (look % 3 === 0 ? 1 : 0), look) - 1.6);
    else if (kind === 1) {
      const h = 6.4 + 1.2 * (look % 3);
      liege(b, m, 2.95, h);
      shade.cast(ring(x, z, 3.1), 0, h + 1.2);
    } else if (kind === 2) {
      cottage(b, m, 7, 6.4, 5.6);
      shade.cast(outline(m, 6.4, 5.8), 0, 5);
    } else if (kind === 3) {
      syrupTower(b, m, 2.75, 15 + (look % 2) * 3);
      shade.cast(ring(x, z, 2.9), 0, 10);
    } else if (kind === 5) {
      dipped(b, m, 6.6, true);
      shade.cast(outline(m, 6.6, 2), 0, 6.4);
    } else if (kind === 6) {
      servings.push(cakeStand(b, m, 2.5, 2.3, 0.5));
      shade.cast(ring(x, z, 3.2), 1.6, 3.8);
    } else if (kind === 7) {
      darkWaffles(b, m, 2.75);
      shade.cast(ring(x, z, 2.8), 0, 4);
    } else if (kind === 8) shade.cast(outline(m, 4.3, 4), 0, sandwich(b, m, 4.3, 3));
    else if (kind === 9) {
      wrapped(b, m, 5.4);
      shade.cast(outline(m, 5, 1.6), 0, 7);
    } else if (kind === 12) {
      pair(b, m, 4.4);
      shade.cast(ring(x, z, 2.6), 0, 3);
    } else if (kind === 13) {
      dusted(b, m, 6);
      shade.cast(outline(m, 6, 4), 0, 3);
    } else if (kind === 11) {
      fruity(b, m, 6);
      shade.cast(outline(m, 6, 4), 0, 3);
    } else if (kind === 10) {
      forked(b, m, 5.2);
      shade.cast(ring(x, z, 2.4), 0, 2.4);
    } else for (const [dx, h, k] of [[-2, 7.4, 0], [1.9, 6, 1]] as const) {
      cone(b, then(m, place(dx, 0, k * 1.2, k)), h, [ices[(n + k) % 5]!, ices[(n + k + 2) % 5]!, ...(k === 0 ? [ices[(n + 3) % 5]!] : [])]);
      const p = new Vector3(dx, 0, k * 1.2).applyMatrix4(m);
      shade.cast(ring(p.x, p.z, h * 0.22), h * 0.5, h * 1.5);
    }
  }
  // Behind them more and more of it, so that nowhere an empty field shows.
  let far = 0;
  for (const out of [13.4, 20, 27]) for (const { m, x, z, s } of side.beside([from + 6, to - 6], 1.9, HALF_WIDTH + out)) {
    const inTown = Math.hypot((x - GROUND.x) / (GROUND.a - 6), (z - GROUND.z) / (GROUND.b - 5)) < 1 && !(x < 65 && z < 47) && !(x > 98 && x < 134 && z < 50) && z > 38 && z < (x > PAVED[1][0] ? PAVED[1][2] : PAVED[0][2]) - 5;
    if (!inTown || iron(s) || !claim(x, z, 3.1)) continue;
    const kind = far++ % 10;
    const turned = then(m, place(0, 0, 0, (b.random() - 0.5) * 0.7));
    if (kind === 0 || kind === 4) dipped(b, turned, 5.8 + b.random(), false);
    else if (kind === 1) sandwich(b, turned, 4.4, 3 + (far % 3));
    else if (kind === 2) syrupTower(b, turned, 2.4, 17 + (far % 3) * 3);
    else if (kind === 3) pouredStack(b, turned, 4.4);
    else if (kind === 5) cone(b, turned, 8.5, [ices[far % 5]!, ices[(far + 2) % 5]!, ices[(far + 3) % 5]!]);
    else if (kind === 6) fruity(b, turned, 5.4);
    else if (kind === 8) dusted(b, turned, 5.6);
    else if (kind === 9) pair(b, turned, 4.2);
    else wrapped(b, turned, 5.2);
    shade.cast(ring(x, z, 2.5), 0, kind === 2 ? 11 : 6);
  }
  // Between them, close to the road: crisps on their side, jugs, plates, butter and lamps.
  let small = 0;
  for (const { m, x, z, s } of side.beside([from + 9, to - 9], 1.5, HALF_WIDTH + 2.3)) {
    if (iron(s) || inTube(s, 1.5) || !claim(x, z, 0.95)) continue;
    const kind = small++ % 9;
    if (kind === 0 || kind === 5) shaker(b, m);
    else if (kind === 3) crumbs(b, m, 0);
    else if (kind === 4) b.dough(then(m, new Matrix4().makeTranslation(0, 0.92, 0), new Matrix4().makeRotationZ(b.random()), new Matrix4().makeRotationX(-0.2)), 2.1, 1.95, 0.4, { across: 4, dip: small % 2 === 0 ? 0 : undefined, salt: 12, fine: 24 });
    else if (kind === 6) crumbs(b, m, 2);
    else if (kind === 7) crumbs(b, m, 1);
    else if (kind === 1) jug(b, then(m, place(0, 0, 0, b.random() * 2 - 1)), 1.9, small % 2 === 0);
    else if (kind === 2) for (let k = 0; k < 3; k++) {
      const h = 3.1 - k * 0.3;
      b.waffle(then(m, new Matrix4().makeTranslation((b.random() - 0.5) * 0.4, h / 2 - 0.12, 0.4 - k * 0.42), new Matrix4().makeRotationX(-0.13), new Matrix4().makeRotationZ((b.random() - 0.5) * 0.12)), 2.05, h, 0.2, { cols: 6, rows: 9, crust: CRUST.crisp, pit: 0.06, ridge: 0.1, smooth: true }, 0.62, 0.008);
    } else {
      const y = plates(b, m, 0.95, 4);
      butter(b, then(m, place(0, y + 0.1, 0, 0.5)), 0.5);
    }
    shade.cast(ring(x, z, 0.5), 0, 1.8);
  }
  banks(b, track, from - 2, track.iron - 11.5);
  banks(b, track, track.iron + 11.5, to + 4);

  const lines: { m: Matrix4; reach: number; high: number }[] = [];
  for (let s = from + 13; s < to - 10; s += 9) {
    if (iron(s) || inTube(s, 4)) continue;
    lines.push({ m: across(s).setPosition(spot.x, spot.y, spot.z), reach: HALF_WIDTH + 2.1, high: 5.2 });
  }
  shade.cast(ring(92, 76, 4.6), 17, 30);
  shade.finish();

  const cakes = b.build(grain, time);
  const lid = press.build(grain, time);
  for (const o of lid) {
    o.matrixAutoUpdate = false;
    o.name = 'IronLid';
  }
  const moves = { value: -99 };
  const materials = [...cakes, ...lid].map((o) => o.material);
  const town = cakes.flatMap((o) => chunks(o, 45));
  const served = new Group();
  const pool = createBatter(grain, time);
  const caster = new SugarCaster(92, 19, 76, grain, time);
  const snow = new SugarSnow(time, [GROUND.x, GROUND.z, GROUND.a, GROUND.b]);
  const fences = fence(track, materials as MeshStandardMaterial[], grain, time);
  return {
    fences,
    parts: [soil(grain, shade), ...square.parts, ...town, ...lid, ...fences, pool, name, createBunting(lines, time), createSteam(warm, grain, time, moves), createWisps(hearth, time), snow.points, cutlery.group, ...kids.map((kid) => kid.group), caster.group, served],
    bake: () => {
      const shut = close(time.value, lid[0]!.matrix);
      for (const o of lid.slice(1)) o.matrix.copy(lid[0]!.matrix);
      for (const o of lid) o.matrixWorldNeedsUpdate = true;
      moves.value = shut;
    },
    snow,
    cutlery,
    kids,
    caster,
    reflect: (sky) => {
      for (const material of [...materials, ...[pool, ...cutlery.group.children.filter((o) => o instanceof Mesh)].map((o) => o.material as Material), ...caster.materials()]) if (material instanceof MeshStandardMaterial) {
        material.envMap = sky;
        material.envMapIntensity = 0.85;
      }
      void loadSculpture('kid').then((model) => {
        if (model) for (const kid of kids) kid.fill(model, sky);
      });
      void loadSculpture('waffles').then((model) => {
        if (model) served.add(...serve(model, servings, materials[0]!, materials[1]!));
      });
    },
  };
}
