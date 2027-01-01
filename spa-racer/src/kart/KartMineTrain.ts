import { BoxGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, TorusGeometry, Vector3, type BufferGeometry, type DataTexture } from 'three';
import type { Kart } from './Kart.ts';
import { place, then } from './KartBatter.ts';
import { kitMaterial, MineKit, MineLight, STUFF } from './KartMineLight.ts';
import { bar, box, type Site } from './KartMineSite.ts';
import { HALF_WIDTH, KartTrack, MINE } from './KartTrack.ts';

const PAINT = { timber: 0x6b4c2e, beam: 0x7d5a37, steel: 0x50555a, dark: 0x24272a, rust: 0x8a4a2b, coal: 0x0c0d0f, yellow: 0xd9a21c, red: 0xb02a1c } as const;
/**
 * Out of the rock on the right, down and round the outside of the long bend, where whoever drives there looks, then up and
 * over the road, and gone behind the machines: x, z and the top of the rails above the floor. Over the road a kart and its camera have room to spare.
 */
const LINE = new CatmullRomCurve3([[85, 50.5, 5.4], [88.6, 45.4, 5.3], [95.5, 40.2, 4.6], [109.6, 38.6, 3.8], [123.4, 34.1, 3.7], [129.9, 29.2, 3.7], [134.5, 22.5, 3.7], [136.8, 14.4, 3.7], [136, 5.9, 3.7], [132.7, -1.6, 3.8], [127, -7, 4.4], [121, -7.8, 5.6], [114.5, -4.4, 6.5], [106.5, 0, 6.5], [99, 4.4, 6.2], [93.5, 10.5, 6], [90, 17.5, 6], [88, 24, 6]].map(([x, z, y]) => new Vector3(x, MINE + y!, z)), false, 'centripetal');
const TURN = new Euler();
const LENGTH = LINE.getLength();
/** Where the line goes into the rock at either end, metres along it. */
export const HOLES = [11.5, LENGTH - 12.5] as const;
const GAUGE = 0.55;
const WAGONS = 6;
/** From the nose of the engine to the middle of each vehicle, and how far apart the axles are. */
const NOSE = 1.9;
const GAP = 2.75;
const AXLES = 0.75;

function on(d: number, out: Vector3): Vector3 {
  return LINE.getPointAt(MathUtils.clamp(d / LENGTH, 0, 1), out);
}

/** The line lies on a trestle of timber; over the road it hangs in two trusses. */
export function trestle({ kit, free, light }: Site): void {
  const m = new Matrix4();
  const [p, q] = [new Vector3(), new Vector3()];
  const at = (d: number): Matrix4 => {
    on(d, p);
    on(d + 0.1, q).sub(on(d - 0.1, new Vector3()));
    return m.makeRotationFromEuler(TURN.set(-Math.atan2(q.y, Math.hypot(q.x, q.z)), Math.atan2(q.x, q.z), 0, 'YXZ')).setPosition(p);
  };
  for (let d = 0; d < LENGTH; d += 0.5) {
    at(d + 0.25);
    box(kit, m, [2.3, 0.14, 0.24], [0, -0.22, 0], PAINT.timber, STUFF.wood);
    for (const x of [-GAUGE, GAUGE]) box(kit, m, [0.08, 0.15, 0.53], [x, -0.075, 0], PAINT.steel, STUFF.steel);
  }
  // Long timbers under the sleepers, a rail at the height of a hand, and a cross in every bay.
  const bay = 2;
  for (let d = 0; d < LENGTH - bay; d += bay) {
    const [a, b] = [at(d).clone(), at(d + bay).clone()];
    const spot = (w: Matrix4, x: number, y: number): Vector3 => new Vector3(x, y, 0).applyMatrix4(w);
    for (const x of [-0.95, 0.95]) {
      bar(kit, spot(a, x, -0.45), spot(b, x, -0.45), 0.3, PAINT.beam, STUFF.wood);
      bar(kit, spot(a, x * 1.16, 0.62), spot(b, x * 1.16, 0.62), 0.09, PAINT.beam, STUFF.wood);
      bar(kit, spot(a, x * 1.16, -0.4), spot(a, x * 1.16, 0.66), 0.11, PAINT.timber, STUFF.wood);
      bar(kit, spot(a, x * 1.16, -0.35), spot(b, x * 1.16, 0.6), 0.07, PAINT.timber, STUFF.wood);
    }
  }
  for (let d = HOLES[0] + 1; d < HOLES[1]; d += 1) {
    if ((Math.round(d) % 5) !== 0) continue;
    at(d);
    m.makeRotationY(Math.atan2(q.x, q.z)).setPosition(p);
    const high = p.y - MINE;
    // Both feet beside the road, or none at all.
    const splay = 0.95 + 0.125 * high;
    const feet = [-splay, splay].map((x) => new Vector3(x, 0, 0).applyMatrix4(m));
    if (!feet.every((f) => free(f.x, f.z, MINE, HALF_WIDTH + 1.15))) continue;
    const local = (x: number, y: number): Vector3 => new Vector3(x, y, 0).applyMatrix4(m);
    for (const side of [-1, 1]) bar(kit, local(side * 0.95, -0.5), local(side * splay, -high - 0.4), 0.3, PAINT.beam, STUFF.wood);
    const rows = Math.round((high - 0.7) / 1.9);
    const wide = (y: number): number => MathUtils.lerp(0.95, splay, (-y - 0.5) / high);
    for (const [y, x] of Array.from({ length: rows }, (_, k) => [-0.68 - k * 1.9, wide(-0.68 - k * 1.9) + 0.25] as const)) bar(kit, local(-x, y), local(x, y), 0.2, PAINT.timber, STUFF.wood);
    for (let y = -0.8; y > 2 - high; y -= 1.9) for (const side of [-1, 1]) bar(kit, local(side * wide(y), y), local(-side * wide(y - 1.7), y - 1.7), 0.13, PAINT.timber, STUFF.wood);
  }
  // A mouth of heavy timber where the line comes out of the rock; behind it nothing is to be seen.
  for (const [d, way] of [[HOLES[0], 1], [HOLES[1], -1]] as const) {
    at(d);
    const face = m.clone().multiply(new Matrix4().makeRotationY(way === 1 ? 0 : Math.PI));
    box(kit, face, [3.4, 3.5, 0.1], [0, 1.2, -0.5], 0x000000, [1, 0, 1]);
    for (const x of [-1.75, 1.75]) kit.add(new CylinderGeometry(0.24, 0.28, 4.1, 9).translate(x, 1.1, 0), PAINT.timber, STUFF.wood, face);
    kit.add(new CylinderGeometry(0.27, 0.27, 4.5, 9).rotateZ(Math.PI / 2).translate(0, 3.15, 0), PAINT.beam, STUFF.wood, face);
    for (const x of [-1, 1]) box(kit, face, [0.2, 1.4, 0.2], [x * 1.25, 2.6, 0], PAINT.beam, STUFF.wood, x * 0.8);
    for (const x of [-1.1, 1.1]) {
      box(kit, face, [0.24, 0.24, 0.16], [x, 3.15, 0.34], 0xff3018, STUFF.lamp);
      light.add('warn', new Vector3(x, 3.15, 0.7).applyMatrix4(face), 1.1, 9, false, 0.7);
    }
  }
}

/** A tub with coal: wider at the top, on four wheels. */
function tub(): MineKit {
  const kit = new MineKit();
  const m = new Matrix4();
  kit.add(new CylinderGeometry(1.2, 0.82, 1.1, 4, 1).rotateY(Math.PI / 4).scale(0.92, 1, 1.32).translate(0, 1, 0), PAINT.rust, STUFF.rust, m);
  for (const x of [-0.79, 0.79]) box(kit, m, [0.1, 0.1, 2.3], [x, 1.55, 0], PAINT.dark, STUFF.steel);
  for (const z of [-1.13, 1.13]) box(kit, m, [1.66, 0.1, 0.1], [0, 1.55, z], PAINT.dark, STUFF.steel);
  for (const x of [-0.72, 0.72]) for (const z of [-0.55, 0, 0.55]) box(kit, m, [0.08, 1.05, 0.1], [x, 1, z], PAINT.dark, STUFF.steel, x > 0 ? -0.24 : 0.24);
  wheels(kit, m);
  for (const z of [-1.3, 1.3]) box(kit, m, [0.16, 0.14, 0.34], [0, 0.48, z], PAINT.dark, STUFF.steel);
  for (let k = 0; k < 26; k++) {
    const r = (n: number): number => MathUtils.euclideanModulo(Math.sin(k * 12.99 + n * 78.2) * 43758.5, 1);
    const [x, z] = [(r(1) - 0.5) * 1.35, (r(2) - 0.5) * 1.95];
    const size = 0.19 + 0.13 * r(3);
    kit.add(new BoxGeometry(size * 1.5, size, size * 1.3).rotateY(r(4) * 6), PAINT.coal, STUFF.coal, then(place(x, 1.56 + 0.34 * (1 - Math.abs(x)) * (1 - Math.abs(z) * 0.7) + 0.05 * r(5), z), new Matrix4().makeRotationX(r(6) * 3)));
  }
  return kit;
}

function wheels(kit: MineKit, m: Matrix4): void {
  for (const x of [-GAUGE, GAUGE]) for (const z of [-AXLES, AXLES]) {
    kit.add(new CylinderGeometry(0.25, 0.25, 0.1, 16).rotateZ(Math.PI / 2).translate(x, 0.25, z), PAINT.steel, STUFF.steel, m);
    kit.add(new CylinderGeometry(0.31, 0.31, 0.03, 16).rotateZ(Math.PI / 2).translate(x - Math.sign(x) * 0.07, 0.25, z), PAINT.dark, STUFF.steel, m);
  }
  box(kit, m, [0.8, 0.16, 2.2], [0, 0.42, 0], PAINT.dark, STUFF.steel);
}

/** The engine: a low, fat thing with one big lamp, a bell, and a bumper in stripes. */
function engine(): MineKit {
  const kit = new MineKit();
  const m = new Matrix4();
  wheels(kit, m);
  box(kit, m, [1.5, 0.95, 2.1], [0, 1, 0.55], PAINT.yellow, STUFF.paint);
  box(kit, m, [1.24, 0.2, 1.9], [0, 1.55, 0.5], PAINT.yellow, STUFF.paint);
  for (const x of [-0.76, 0.76]) for (let k = 0; k < 5; k++) box(kit, m, [0.03, 0.5, 0.12], [x, 1.05, -0.1 + k * 0.3], PAINT.dark, STUFF.paint);
  // The cab: a floor, four posts and a roof.
  box(kit, m, [1.5, 0.75, 1.1], [0, 0.9, -1.05], PAINT.yellow, STUFF.paint);
  for (const x of [-0.68, 0.68]) for (const z of [-1.52, -0.58]) box(kit, m, [0.1, 1.15, 0.1], [x, 1.8, z], PAINT.dark, STUFF.paint);
  box(kit, m, [1.66, 0.12, 1.3], [0, 2.4, -1.05], PAINT.red, STUFF.paint);
  box(kit, m, [0.95, 0.12, 0.1], [0, 2.3, -1.64], 0xff3018, STUFF.lamp);
  // The bumper.
  for (let k = 0; k < 6; k++) box(kit, m, [0.27, 0.34, 0.16], [-0.675 + k * 0.27, 0.5, 1.68], k % 2 ? PAINT.dark : PAINT.yellow, STUFF.paint);
  kit.add(new CylinderGeometry(0.33, 0.38, 0.3, 20).rotateX(Math.PI / 2).translate(0, 1.3, 1.7), PAINT.dark, STUFF.steel, m);
  kit.add(new CylinderGeometry(0.28, 0.28, 0.05, 20).rotateX(Math.PI / 2).translate(0, 1.3, 1.87), 0xfff0cc, STUFF.lamp, m);
  kit.add(new TorusGeometry(0.33, 0.045, 6, 20).translate(0, 1.3, 1.86), PAINT.steel, STUFF.steel, m);
  kit.add(new ConeGeometry(0.19, 0.3, 14, 1, true).translate(0, 1.98, 0.85), 0xe0b040, [0.25, 0.9], m);
  kit.add(new CylinderGeometry(0.12, 0.16, 0.62, 12).translate(0.35, 1.9, 1.15), PAINT.dark, STUFF.rust, m);
  return kit;
}

/** A coal train that comes out of the rock as the player enters the great hall, and races along above the road. */
export class KartMineTrain {
  readonly group = new Group();
  /** Metres from the player to the nearest vehicle, Infinity when there is none; how fast it goes; where it is. */
  near = Infinity;
  speed = 0;
  readonly at = new Vector3();
  /** Set when it comes out of the rock; whoever makes the sound puts it back. */
  hoot = false;
  /** Metres it has rolled, for the joints in the rails. */
  rolled = 0;
  private readonly track: KartTrack;
  private readonly light: MineLight;
  private readonly cars: readonly InstancedMesh[];
  private readonly halo: InstancedMesh;
  /** Nose of the engine, metres along the line; below zero it waits. */
  private head = -1;
  private rest = 0;
  /** Where the line comes alongside the road and where it goes over it: metres along the road and along the line. */
  private readonly over: readonly [[number, number], [number, number]];
  private readonly m = new Matrix4();
  private readonly a = new Vector3();
  private readonly b = new Vector3();

  constructor(track: KartTrack, light: MineLight, grain: DataTexture) {
    this.track = track;
    this.light = light;
    this.over = [this.beside(376), this.beside(430, 452)];
    const material = kitMaterial(grain);
    this.cars = [[engine(), 1], [tub(), WAGONS]].map(([kit, count]) => {
      const g: BufferGeometry = (kit as MineKit).build(new MineLight());
      for (const name of ['aGlow', 'aFrom']) g.setAttribute(name, new InstancedBufferAttribute(new Float32Array((count as number) * 3), 3).setUsage(DynamicDrawUsage));
      const mesh = new InstancedMesh(g, material, count as number);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.name = 'MineTrain';
      return mesh;
    });
    const lamp = new MineLight();
    lamp.add('bulb', new Vector3(), 0, 0, false, 1.9);
    lamp.add('warn', new Vector3(), 0, 0, false, 0.7);
    this.halo = lamp.glare();
    this.halo.frustumCulled = false;
    this.halo.name = 'MineTrain';
    this.group.add(...this.cars, this.halo);
    this.group.name = 'MineTrain';
    this.group.visible = false;
  }

  /** Where the line is closest to the road between two places. */
  private beside(from: number, to = from + 0.1): [number, number] {
    const spot = KartTrack.createSpot();
    let best = Infinity;
    const found: [number, number] = [from, 0];
    const p = new Vector3();
    for (let d = 0; d < LENGTH; d += 0.5) {
      on(d, p);
      for (let s = from; s < to; s += 0.5) {
        this.track.sample(s, spot);
        const far = Math.hypot(spot.x - p.x, spot.z - p.z);
        if (far < best) [best, found[0], found[1]] = [far, s, d];
      }
    }
    return found;
  }

  /** `alone`: nobody drives here, so it goes round at its own pace. */
  update(dt: number, me: Kart, alone: boolean): void {
    const { track, over, group } = this;
    const { s } = me.place;
    const here = track.within([track.shaft[0] + 20, 492], s);
    const long = NOSE + GAP * (WAGONS + 0.5);
    this.rest -= dt;
    if (this.head < 0 && here && this.rest <= 0 && s > 340 && s < 452) {
      this.head = alone || s > 360 ? 1 : Math.max(0.5, this.wanted(s, long));
      this.hoot = true;
    }
    if (this.head >= 0) {
      const ease = alone || s > over[1][0] + 12 || me.speed < 4 ? 12 : MathUtils.clamp(me.speed * 0.95 + (this.wanted(s, long) - this.head) * 1.1, 6, 27);
      this.speed += (ease - this.speed) * (1 - Math.exp(-dt * (this.hoot ? 99 : 3)));
      this.head += this.speed * dt;
      this.rolled += this.speed * dt;
      if (this.head > LENGTH + long || !here) {
        this.head = -1;
        this.rest = here ? 5 : 0;
        this.speed = 0;
      }
    }
    group.visible = this.head >= 0;
    this.near = Infinity;
    if (!group.visible) return;
    const { a, b, m } = this;
    for (let k = 0; k <= WAGONS; k++) {
      const mesh = this.cars[k === 0 ? 0 : 1]!;
      const i = k === 0 ? 0 : k - 1;
      const d = this.head - NOSE - GAP * k - (k > 0 ? 0.45 : 0);
      on(d + AXLES, a);
      on(d - AXLES, b);
      if (d < 1 || d > LENGTH - 1) m.makeScale(0, 0, 0);
      else {
        // Every joint in the rails gives a nod.
        const nod = 0.02 * Math.sin(d * 3.1 + k);
        m.makeRotationFromEuler(TURN.set(-Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)), Math.atan2(a.x - b.x, a.z - b.z), 0, 'YXZ')).setPosition(a.add(b).multiplyScalar(0.5));
        m.elements[13]! += nod;
        const far = Math.hypot(a.x - me.x, a.z - me.z);
        if (far < this.near) {
          this.near = far;
          this.at.copy(a);
        }
        const { sum, way } = this.light.at(a.x, a.y + 1, a.z, false);
        const { aGlow, aFrom } = mesh.geometry.attributes as Record<string, InstancedBufferAttribute>;
        aGlow!.setXYZ(i, sum.x + 0.12, sum.y + 0.1, sum.z + 0.08);
        aFrom!.setXYZ(i, way.x, way.y, way.z);
        aGlow!.needsUpdate = aFrom!.needsUpdate = true;
      }
      mesh.setMatrixAt(i, m);
      mesh.instanceMatrix.needsUpdate = true;
      if (k > 0) continue;
      const { elements } = m;
      for (const [n, y, z, size] of [[0, 1.3, 1.95, 9.5], [1, 2.3, -1.75, 3.5]] as const) {
        const show = elements[0] === 0 && elements[2] === 0 ? 0 : size;
        b.set(0, y, z).applyMatrix4(m);
        this.halo.setMatrixAt(n, HALO.makeScale(show, show, show).setPosition(b));
      }
      this.halo.instanceMatrix.needsUpdate = true;
    }
  }

  private wanted(s: number, long: number): number {
    const [[s0, d0], [s1, d1]] = this.over;
    const t = (s - s0) / (s1 - s0);
    // In the bend it runs ahead, where one can see it; at the end the last wagons go over the player.
    return d0 + (d1 - d0) * t + MathUtils.lerp(long + 9, long * 0.62, MathUtils.smoothstep(t, 0.35, 1));
  }
}
const HALO = new Matrix4();
