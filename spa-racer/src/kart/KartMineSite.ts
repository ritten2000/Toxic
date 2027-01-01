import { BoxGeometry, BufferAttribute, CatmullRomCurve3, ConeGeometry, CylinderGeometry, IcosahedronGeometry, MathUtils, Matrix4, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { Noise } from '../core/Noise.ts';
import { place, then } from './KartBatter.ts';
import { ARCHES, GROTTO, KartMine, TIMBER } from './KartMine.ts';
import { STUFF, type LampKind, type MineKit, type MineLight, type Stuff } from './KartMineLight.ts';
import { trestle } from './KartMineTrain.ts';
import { HALF_WIDTH, MINE, type KartTrack } from './KartTrack.ts';

const PAINT = { timber: 0x5a4029, beam: 0x6e5236, steel: 0x3f4347, dark: 0x24272a, rust: 0x74432a, coal: 0x0c0d0f, red: 0xa62a1c, blue: 0x2d5876, orange: 0xb4591f, yellow: 0xc79a1f, rock: 0x8d8983, rubber: 0x141414, lamp: 0xffffff } as const;

export interface Site {
  readonly track: KartTrack;
  readonly kit: MineKit;
  readonly light: MineLight;
  readonly noise: Noise;
  /** Where miners stand, by what they do. */
  readonly posts: { readonly dig: Matrix4[]; readonly wave: Matrix4[] };
  readonly free: (x: number, z: number, y: number, reach: number) => boolean;
  readonly inside: (step: number) => Iterable<number>;
}

const turn = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeRotationX(x).premultiply(new Matrix4().makeRotationY(y)).premultiply(new Matrix4().makeRotationZ(z));
const spot = (m: Matrix4, x = 0, y = 0, z = 0): Vector3 => new Vector3(x, y, z).applyMatrix4(m);

export function box(kit: MineKit, m: Matrix4, size: readonly [number, number, number], at: readonly [number, number, number], colour: number, stuff: Stuff, roll = 0): void {
  kit.add(new BoxGeometry(...size).rotateZ(roll).translate(...at), colour, stuff, m);
}

/** A bar of a square section between two points. */
export function bar(kit: MineKit, a: Vector3, b: Vector3, thick: number, colour: number, stuff: Stuff): void {
  const way = b.clone().sub(a);
  const long = way.length();
  const m = new Matrix4().lookAt(new Vector3(), way, Math.abs(way.y) > long * 0.98 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)).setPosition(a.clone().add(b).multiplyScalar(0.5));
  kit.add(new BoxGeometry(thick, thick, long), colour, stuff, m);
}

function pipe(kit: MineKit, points: Vector3[], r: number, colour: number, stuff: Stuff, sides = 7): void {
  kit.add(new TubeGeometry(new CatmullRomCurve3(points), points.length * 2, r, sides), colour, stuff);
}

/** Puts everything in the mine: lamps first, because the rest stands in their light. */
export function furnish(site: Site): void {
  grotto(site);
  arches(site);
  timber(site);
  trestle(site);
  frames(site);
  carts(site);
  heaps(site);
}

/** Where a gallery is along its inside: `t` from the left foot, 0, to the right, 1. */
function lining({ track }: Site, s: number, t: number, inset: number): Vector3 {
  const [lat, up] = KartMine.arch(t, inset);
  return new Vector3().setFromMatrixPosition(track.frame(s, -lat, up, new Matrix4()));
}

/** One rib of a gallery: a flat bar on its edge that follows the arch. */
function rib(site: Site, s: number, wide: number, deep: number, colour: number, stuff: Stuff, steps = 22): void {
  const { kit, track } = site;
  const m = track.frame(s, 0, 0, new Matrix4());
  const at: number[] = [];
  const nrm: number[] = [];
  const quad = (p: readonly (readonly [number, number, number])[], n: readonly [number, number, number]): void => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      at.push(...p[k]!);
      nrm.push(...n);
    }
  };
  for (let k = 0; k < steps; k++) {
    const [a, b] = [k / steps, (k + 1) / steps].map((t) => {
      const [x, y] = KartMine.arch(t, deep);
      const [ox, oy] = KartMine.arch(t, 0.01);
      return { i: [-x, y] as const, o: [-ox, oy] as const };
    }) as [{ i: readonly [number, number]; o: readonly [number, number] }, { i: readonly [number, number]; o: readonly [number, number] }];
    const w = wide / 2;
    const long = Math.hypot(a.i[0] - a.o[0], a.i[1] - a.o[1]) || 1;
    const inward = [(a.i[0] - a.o[0]) / long, (a.i[1] - a.o[1]) / long, 0] as const;
    quad([[...a.i, -w], [...a.i, w], [...b.i, w], [...b.i, -w]], inward);
    quad([[...a.i, w], [...a.o, w], [...b.o, w], [...b.i, w]], [0, 0, 1]);
    quad([[...a.i, -w], [...a.o, -w], [...b.o, -w], [...b.i, -w]], [0, 0, -1]);
  }
  const g = new BoxGeometry().toNonIndexed();
  g.deleteAttribute('uv');
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  kit.add(g, colour, stuff, m);
}

/** A floodlight on three legs that looks along +Z of `m`. */
function flood({ kit, light }: Site, m: Matrix4, high: number, power: number, reach: number, kind: LampKind = 'flood'): void {
  const top = spot(m, 0, high, 0);
  for (let k = 0; k < 3; k++) bar(kit, spot(m, Math.cos(k * 2.09) * 0.75, 0, Math.sin(k * 2.09) * 0.75), top, 0.05, PAINT.yellow, STUFF.paint);
  box(kit, m, [0.62, 0.44, 0.16], [0, high, 0.02], PAINT.dark, STUFF.paint);
  box(kit, m, [0.54, 0.36, 0.03], [0, high, 0.12], PAINT.lamp, STUFF.lamp);
  light.add(kind, spot(m, 0, high, 0.6), power, reach, false, 1.6);
}

function stone(noise: Noise, r: number, seed: number): IcosahedronGeometry {
  const g = new IcosahedronGeometry(r, 1);
  const at = g.attributes.position!;
  for (let v = 0; v < at.count; v++) {
    const k = 0.8 + 0.42 * noise.value3((at.getX(v) / r) * 1.3 + seed, (at.getY(v) / r) * 1.3, (at.getZ(v) / r) * 1.3 + seed);
    at.setXYZ(v, at.getX(v) * k * 1.15, at.getY(v) * k * 0.75, at.getZ(v) * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A heap of broken rock, with loose lumps on it and round it. */
function rubble({ kit, noise }: Site, x: number, y: number, z: number, r: number, colour: number, stuff: Stuff, lumps: number): void {
  const g = new ConeGeometry(1, 1, 26, 9);
  const at = g.attributes.position!;
  for (let v = 0; v < at.count; v++) {
    const [a, b, c] = [at.getX(v), at.getY(v), at.getZ(v)];
    const k = 1 + 0.28 * noise.simplex2(a * 1.9 + x, c * 1.9 + z);
    at.setXYZ(v, a * k * r, (b + 0.5) ** 1.25 * r * 0.55 * (0.88 + 0.2 * noise.value3(a * 5 + x, b * 5, c * 5)) - 0.12, c * k * r);
  }
  g.computeVertexNormals();
  kit.add(g, colour, stuff, place(x, y, z));
  for (let i = 0; i < lumps; i++) {
    const dice = (k: number): number => noise.hash(Math.round(x * 31 + z * 17) + i * 7 + k + 90000);
    const out = r * (0.15 + 1.05 * Math.sqrt(dice(1)));
    const a = dice(2) * Math.PI * 2;
    const size = 0.1 + 0.34 * dice(3) ** 2;
    kit.add(stone(noise, size, dice(4) * 40), colour, stuff, then(place(x + Math.cos(a) * out, y + Math.max(0, 1 - out / r) ** 1.25 * r * 0.55 + size * 0.25, z + Math.sin(a) * out), turn(dice(5) * 3, dice(6) * 6, 0)));
  }
}

/** A belt on a truss from `a` up to `b`, with rollers, on legs. */
function conveyor({ kit, noise }: Site, a: Vector3, b: Vector3, ground: number): void {
  const way = b.clone().sub(a);
  const long = way.length();
  const m = new Matrix4().lookAt(way, new Vector3(), new Vector3(0, 1, 0)).setPosition(a);
  for (const side of [-0.55, 0.55]) {
    for (const y of [-0.55, 0]) box(kit, m, [0.09, 0.09, long], [side, y, long / 2], PAINT.rust, STUFF.rust);
    const n = Math.round(long / 0.95);
    for (let k = 0; k < n; k++) {
      const [z0, z1] = [(k / n) * long, ((k + 1) / n) * long];
      bar(kit, spot(m, side, k % 2 ? 0 : -0.55, z0), spot(m, side, k % 2 ? -0.55 : 0, z1), 0.055, PAINT.rust, STUFF.rust);
    }
  }
  box(kit, m, [0.95, 0.04, long + 0.4], [0, 0.14, long / 2], PAINT.rubber, STUFF.rubber);
  for (const z of [-0.2, long + 0.2]) kit.add(new CylinderGeometry(0.2, 0.2, 1.05, 12).rotateZ(Math.PI / 2).translate(0, 0, z), PAINT.steel, STUFF.steel, m);
  for (let k = 0; k < long * 1.6; k++) kit.add(stone(noise, 0.12 + 0.12 * noise.hash(k + 77), k), PAINT.rock, STUFF.rock, then(m, place((noise.hash(k * 3 + 1) - 0.5) * 0.5, 0.24, (k / (long * 1.6)) * long)));
  for (const t of [0.42, 0.9]) {
    for (const side of [-0.55, 0.55]) {
      const top = spot(m, side, -0.5, long * t);
      const out = spot(m, side * 2.1, 0, long * t);
      bar(kit, top, new Vector3(out.x, ground, out.z), 0.11, PAINT.rust, STUFF.rust);
    }
  }
}

/** The funnel that everything is tipped into, on a frame of steel. */
function hopper({ kit }: Site, m: Matrix4): void {
  for (const x of [-1.5, 1.5]) {
    for (const z of [-1.2, 1.2]) {
      box(kit, m, [0.2, 3, 0.2], [x, 1.5, z], PAINT.timber, STUFF.wood);
      bar(kit, spot(m, x, 0.3, z), spot(m, x, 2.7, -z), 0.08, PAINT.rust, STUFF.rust);
    }
    bar(kit, spot(m, -1.5, 0.3 + (x + 1.5) * 0.8, x * 0.8), spot(m, 1.5, 2.7 - (x + 1.5) * 0.8, x * 0.8), 0.08, PAINT.rust, STUFF.rust);
  }
  kit.add(new CylinderGeometry(2.6, 0.75, 1.7, 4, 1, true).rotateY(Math.PI / 4).scale(1, 1, 0.8).translate(0, 3.2, 0), PAINT.blue, STUFF.rust, m);
  box(kit, m, [3.86, 0.95, 0.09], [0, 4.45, 1.48], PAINT.blue, STUFF.rust);
  box(kit, m, [3.86, 0.95, 0.09], [0, 4.45, -1.48], PAINT.blue, STUFF.rust);
  for (const x of [-1.9, 1.9]) box(kit, m, [0.09, 0.95, 2.96], [x, 4.45, 0], PAINT.blue, STUFF.rust);
  for (let x = -1.5; x < 1.6; x += 0.75) for (const z of [-1.55, 1.55]) box(kit, m, [0.1, 1, 0.08], [x, 4.45, z], PAINT.dark, STUFF.rust);
}

/** The hall of rock: machines in the middle of the bend, cold floodlights on the walls, and one warm lamp over the ground. */
function grotto(site: Site): void {
  const { kit, light, track, noise, posts } = site;
  const y = MINE - 0.28;
  hopper(site, place(113, y, 14, 0.5));
  conveyor(site, new Vector3(112.2, y + 1.1, 12.6), new Vector3(103.5, y + 5.2, 6.6), y);
  conveyor(site, new Vector3(115.8, y + 0.7, 19.6), new Vector3(114, y + 5, 15.6), y);
  rubble(site, 102.8, y, 6, 3.6, PAINT.rock, STUFF.rock, 70);
  rubble(site, 118.2, y, 13, 3.4, PAINT.rock, STUFF.rock, 60);
  rubble(site, 108, y, 20.5, 2.4, PAINT.rock, STUFF.rock, 40);
  flood(site, place(118.4, y, 21, 2.5), 3.4, 5.2, 34);
  flood(site, place(108, y, 3.6, 0.6), 3.2, 4.6, 32);
  flood(site, place(100.5, y, 16, 2.2), 3.6, 4.6, 32);
  posts.dig.push(place(119.6, y, 9, 2.2), place(105.5, y, 9.2, -2));
  posts.wave.push(place(120.6, y, 15.6, 1.4));
  // Along the outside of the bend, close to the wall, so that the rock lights up.
  const m = new Matrix4();
  for (let s = GROTTO[0] - 2; s <= GROTTO[1] + 2; s += 14.5) {
    track.frame(s, 0, 0, m);
    const [a, b] = [spot(m, 7.3, 0, 0), spot(m, -7.3, 0, 0)];
    const out = Math.hypot(a.x - 108, a.z - 13) > Math.hypot(b.x - 108, b.z - 13) ? a : b;
    const back = Math.atan2(spot(m).x - out.x, spot(m).z - out.z);
    flood(site, place(out.x, out.y - 0.28, out.z, back + 0.9), 2.7, 3.6, 24);
    if (noise.hash(Math.round(s)) < 0.6) rubble(site, out.x + Math.cos(back) * 3.4, out.y - 0.4, out.z - Math.sin(back) * 3.4, 1.3, PAINT.rock, STUFF.rock, 16);
  }
  light.add('amber', new Vector3(121.5, y + 3.2, 5.5), 2.6, 22, false, 1.1);
  kit.add(new SphereGeometry(0.18, 10, 8).translate(121.5, y + 3.2, 5.5), 0xff9a30, STUFF.lamp);
  bar(kit, new Vector3(121.5, y, 5.5), new Vector3(121.5, y + 3.1, 5.5), 0.08, PAINT.dark, STUFF.paint);
}

/** The gallery of steel arches: a row of lamps under a cable tray, a red pipe, slack cables, and spare arches in heaps. */
function arches(site: Site): void {
  const { kit, light, track, noise, posts } = site;
  const [from, to] = ARCHES;
  const m = new Matrix4();
  let n = 0;
  for (let s = from + 0.4; s < to; s += 1.5, n++) {
    rib(site, s, 0.17, 0.24, PAINT.steel, STUFF.steel);
    // The flange behind, and the clamps where two pieces overlap.
    rib(site, s, 0.34, 0.07, PAINT.steel, STUFF.steel, 16);
    for (const t of [0.17, 0.2, 0.8, 0.83]) {
      const p = lining(site, s, t, 0.17);
      kit.add(new BoxGeometry(0.34, 0.12, 0.42), PAINT.dark, STUFF.steel, new Matrix4().makeRotationY(Math.atan2(track.tx[Math.round(s / track.spacing)]!, track.tz[Math.round(s / track.spacing)]!)).setPosition(p));
    }
  }
  const run = (t: number, inset: number, sag = 0): Vector3[] => Array.from({ length: Math.round((to - from) / 2) + 1 }, (_, k) => {
    const p = lining(site, from + 0.2 + k * 1.98, t, inset);
    p.y -= sag * (k % 2);
    return p;
  });
  pipe(kit, run(0.36, 0.42), 0.12, PAINT.red, STUFF.paint, 9);
  pipe(kit, run(0.41, 0.36), 0.07, PAINT.red, STUFF.paint);
  for (const [t, sag] of [[0.3, 0.14], [0.315, 0.2], [0.7, 0.16], [0.685, 0.1]] as const) pipe(kit, run(t, 0.32, sag), 0.028, PAINT.rubber, STUFF.rubber, 5);
  // The tray, a ladder on its back, with a lamp under it every nine metres.
  for (const t of [0.53, 0.575]) pipe(kit, run(t, 0.5), 0.035, PAINT.steel, STUFF.steel, 4);
  for (let s = from + 0.6; s < to; s += 0.6) bar(kit, lining(site, s, 0.53, 0.5), lining(site, s, 0.575, 0.5), 0.03, PAINT.steel, STUFF.steel);
  for (let s = from + 4; s < to - 1; s += 9) {
    track.frame(s, 0, 0, m);
    const p = lining(site, s, 0.552, 0.74);
    const lie = m.clone().setPosition(p);
    box(kit, lie, [0.2, 0.09, 1.15], [0, 0, 0], PAINT.lamp, STUFF.lamp);
    box(kit, lie, [1.5, 0.05, 0.05], [0, 0.1, 0], PAINT.steel, STUFF.steel);
    light.add('strip', p.add(new Vector3(0, -0.4, 0)), 2.9, 17, true, 0.95);
  }
  // Spare arches, one inside the other, in piles on either side.
  for (let s = from + 7, k = 0; s < to - 5; s += 12.5, k++) {
    for (const side of [1, -1]) {
      if (noise.hash(k * 2 + side + 4000) < 0.2) continue;
      const layers = 7 + Math.floor(noise.hash(k * 5 + side + 4100) * 6);
      for (let j = 0; j < layers; j++) {
        track.frame(s + (noise.hash(k + j * 3) - 0.5) * 0.16, side * 7.05, -0.2 + j * 0.115, m);
        kit.add(new TorusGeometry(1.72 - 0.015 * j, 0.052, 4, 15, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(side, 1, 1.5), j % 3 ? PAINT.rust : PAINT.steel, STUFF.rust, m);
      }
    }
  }
  posts.wave.push(track.frame(from + 33, 5.75, -0.25, new Matrix4()).multiply(place(0, 0, 0, Math.PI + 0.5)));
}

/** The gallery of timber: lamps low on one side, violet light from the other, and people at work. */
function timber(site: Site): void {
  const { kit, light, track, noise, posts } = site;
  const [from, to] = TIMBER;
  const m = new Matrix4();
  for (let s = from + 0.3; s < to; s += 2) rib(site, s, 0.2, 0.2, PAINT.rust, STUFF.rust);
  for (const t of [0.12, 0.25, 0.75, 0.88]) {
    const points = Array.from({ length: Math.round((to - from) / 2) }, (_, k) => lining(site, from + 0.5 + k * 2, t, 0.24));
    pipe(kit, points, 0.05, PAINT.rust, STUFF.rust, 4);
  }
  pipe(kit, Array.from({ length: Math.round((to - from) / 2) }, (_, k) => lining(site, from + 0.5 + k * 2, 0.6, 0.45).add(new Vector3(0, k % 2 ? -0.2 : 0, 0))), 0.04, PAINT.rubber, STUFF.rubber, 5);
  let n = 0;
  for (let s = from + 5; s < to - 2; s += 9.5, n++) {
    const side = n % 2 ? -1 : 1;
    // On the ground, half hidden: it throws long shadows up the planks.
    track.frame(s, side * 6.1, 0, m);
    box(kit, m, [0.4, 0.34, 0.4], [0, 0.1, 0], PAINT.dark, STUFF.paint);
    box(kit, m, [0.3, 0.2, 0.3], [0, 0.34, 0], 0xffb040, STUFF.lamp);
    light.add('amber', spot(m, 0, 0.75, 0), 4.3, 13, true, 0.8);
    if (n % 2 === 0) {
      const p = lining(site, s + 5, side > 0 ? 0.2 : 0.8, 0.5);
      kit.add(new SphereGeometry(0.13, 10, 8), 0xd9b8ff, STUFF.lamp, place(p.x, p.y, p.z));
      light.add('violet', p, 4.2, 15, true, 1.5);
    }
    // Somebody in front of the light, so that it draws his outline.
    const who = track.frame(s + 2.6, side * 5.75, -0.26, new Matrix4()).multiply(place(0, 0, 0, side * (n % 3 ? -2.5 : -0.7)));
    if (n % 3 === 2) posts.wave.push(who);
    else posts.dig.push(who);
    // Rails on the ground, props, and what one needs when something burns.
    track.frame(s + 4, -side * 6, -0.2, m);
    for (const rail of [-0.35, 0.35]) box(kit, m, [0.06, 0.1, 7], [rail, 0.08, 0], PAINT.steel, STUFF.steel);
    for (let k = -3; k <= 3; k++) box(kit, m, [1.15, 0.08, 0.2], [0, 0, k], PAINT.timber, STUFF.wood);
    track.frame(s + 0.6, -side * 6.45, 0, m);
    kit.add(new CylinderGeometry(0.13, 0.13, 0.62, 12).translate(0, 0.75, 0), PAINT.red, [0.35, 0.1], m);
    kit.add(new CylinderGeometry(0.03, 0.06, 0.16, 8).translate(0, 1.14, 0), PAINT.dark, STUFF.steel, m);
    if (noise.hash(n + 700) < 0.6) for (let k = 0; k < 4; k++) box(kit, track.frame(s - 2.5, side * (6.2 + 0.12 * k), 0, m), [0.12, 2.6, 0.2], [0, 1.1, k * 0.23], PAINT.beam, STUFF.wood, side * -0.2);
  }
}

/** Timber frames over the open road with a lamp in the middle. */
function frames({ track, kit, light, noise, free, inside }: Site): void {
  const m = new Matrix4();
  const within = (s: number, [a, b]: readonly [number, number], room: number): boolean => s > a - room && s < b + room;
  let last = -99;
  for (const i of inside(1)) {
    const s = i * track.spacing;
    if (i - last < 18 || within(s, GROTTO, 6) || within(s, ARCHES, 4) || within(s, TIMBER, 4)) continue;
    const [x, y, z, tx, tz] = [track.px[i]!, track.py[i]!, track.pz[i]!, track.tx[i]!, track.tz[i]!];
    const w = HALF_WIDTH + 0.95;
    if (![1, -1].every((side) => free(x - tz * side * w, z + tx * side * w, y, HALF_WIDTH + 0.6))) continue;
    last = i;
    m.makeBasis(new Vector3(-tz, 0, tx), new Vector3(0, 1, 0), new Vector3(-tx, 0, -tz)).setPosition(x, y, z);
    const tilt = (noise.hash(i) - 0.5) * 0.05;
    for (const side of [1, -1]) {
      kit.add(new CylinderGeometry(0.17, 0.21, 6.4, 9, 6).rotateZ(side * 0.03 + tilt).translate(side * w, 1.6, 0), PAINT.timber, STUFF.wood, m);
      box(kit, m, [0.22, 2.1, 0.22], [side * (w - 0.75), 3.95, 0], PAINT.beam, STUFF.wood, side * 0.78);
      box(kit, m, [0.46, 0.09, 0.46], [side * w, 4.55, 0], PAINT.dark, STUFF.steel);
    }
    kit.add(new CylinderGeometry(0.2, 0.2, w * 2 + 1.2, 9, 12).rotateZ(Math.PI / 2 + tilt).translate(0, 4.85, 0), PAINT.beam, STUFF.wood, m);
    box(kit, m, [0.03, 0.4, 0.03], [0, 4.5, 0], PAINT.dark, STUFF.steel);
    kit.add(new ConeGeometry(0.24, 0.2, 12, 1, true).translate(0, 4.3, 0), PAINT.dark, STUFF.paint, m);
    kit.add(new SphereGeometry(0.1, 10, 8).translate(0, 4.2, 0), 0xffc070, STUFF.lamp, m);
    light.add('bulb', new Vector3(x, y + 3.95, z), 2.6, 19, false, 0.75);
    // At every other frame a lamp shines up the wall behind the props.
    if (Math.round(s / 9) % 2) continue;
    const side = noise.hash(i + 5) < 0.5 ? 1 : -1;
    const at = new Vector3(x - tz * side * 7.4, y + 0.6, z + tx * side * 7.4);
    if (free(at.x, at.z, y, HALF_WIDTH + 2)) light.add(s > 780 ? 'flood' : 'amber', at, 2.4, 15, false, 0.9);
  }
}

/** Wagons with coal on a stretch of rail wherever there is room beside the road. */
function carts({ track, kit, noise, free, inside }: Site): void {
  const m = new Matrix4();
  let last = -200;
  for (const i of inside(6)) {
    const s = i * track.spacing;
    if (i - last < 70 || track.py[i]! > MINE + 3 || (s > ARCHES[0] - 6 && s < ARCHES[1] + 6) || (s > TIMBER[0] - 6 && s < TIMBER[1] + 6)) continue;
    for (const side of [1, -1]) {
      const out = side * (HALF_WIDTH + 2);
      const [x, z] = [track.px[i]! - track.tz[i]! * out, track.pz[i]! + track.tx[i]! * out];
      if (!free(x, z, track.py[i]!, HALF_WIDTH + 1.7)) continue;
      last = i;
      m.makeRotationY(Math.atan2(track.tx[i]!, track.tz[i]!)).setPosition(x, track.py[i]! - 0.1, z);
      for (const rail of [-0.45, 0.45]) box(kit, m, [0.07, 0.1, 9], [rail, 0.05, 0], PAINT.steel, STUFF.steel);
      for (let k = -4; k <= 4; k++) box(kit, m, [1.5, 0.06, 0.2], [0, 0, k], PAINT.timber, STUFF.wood);
      for (const at of [-1.6, 0.9]) {
        // The tub is wider at the top.
        kit.add(new CylinderGeometry(0.95, 0.68, 0.85, 4, 1).rotateY(Math.PI / 4).scale(0.95, 1, 1.5).translate(0, 0.82, at), PAINT.rust, STUFF.rust, m);
        for (const x1 of [-0.64, 0.64]) box(kit, m, [0.08, 0.08, 2.1], [x1, 1.24, at], PAINT.dark, STUFF.steel);
        for (const z1 of [-1.02, 1.02]) box(kit, m, [1.36, 0.08, 0.08], [0, 1.24, at + z1], PAINT.dark, STUFF.steel);
        for (const a of [-0.45, 0.45]) for (const b of [-0.6, 0.6]) kit.add(new CylinderGeometry(0.19, 0.19, 0.08, 14).rotateZ(Math.PI / 2).translate(a, 0.26, at + b), PAINT.steel, STUFF.steel, m);
        for (let k = 0; k < 16; k++) kit.add(stone(noise, 0.2 + 0.1 * noise.hash(i + k), k), PAINT.coal, STUFF.coal, then(m, place((noise.hash(i + k * 3) - 0.5) * 0.85, 1.22 + 0.14 * noise.hash(i + k * 5), at + (k / 15 - 0.5) * 1.6)));
      }
      break;
    }
  }
}

/** Coal along the walls. */
function heaps(site: Site): void {
  const { track, noise, free, inside } = site;
  for (const i of inside(19)) {
    const s = i * track.spacing;
    if (s < GROTTO[1] + 4 || (s > ARCHES[0] - 4 && s < ARCHES[1] + 4) || (s > TIMBER[0] - 4 && s < TIMBER[1] + 4)) continue;
    const side = noise.hash(i) < 0.5 ? 1 : -1;
    const out = side * (HALF_WIDTH + 2.6 + noise.hash(i + 1));
    const [x, z] = [track.px[i]! - track.tz[i]! * out, track.pz[i]! + track.tx[i]! * out];
    if (free(x, z, track.py[i]!, HALF_WIDTH + 2)) rubble(site, x, track.py[i]! - 0.3, z, MathUtils.lerp(1.1, 1.9, noise.hash(i + 2)), PAINT.coal, STUFF.coal, 14);
  }
}
