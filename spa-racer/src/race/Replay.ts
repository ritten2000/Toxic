import type { VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { COMPOUND_IDS } from '../physics/Tyres.ts';
import type { SpaSpline } from '../track/SpaSpline.ts';
import type { Field } from './Opponents.ts';

/** Physics steps between two stored moments: twenty a second, enough to follow the springs, with a curve in between. */
const EVERY = 6;
const STEP = EVERY / 120;
/** Twenty minutes; after that the oldest part makes room. */
const LENGTH = 24_000;
/** The arrays grow by this many moments at a time. */
const BLOCK = 3_000;
/** Values stored for your own car, and for each opponent. */
const OWN = 20;
const RIVAL = 6;
/** Metres in one stored step that no car can drive: it was put back on the road, so nothing moves in between. */
const JUMP = 8;

/** Remembers a drive and shows it again: the same cars, moved by the recording instead of the physics. */
export class Replay {
  /** Red start lights at the moment on show. */
  lights = 0;
  private blocks: Float32Array[] = [];
  private stride = OWN;
  private rivals = 0;
  private count = 0;
  private tick = 0;
  private readonly spline: SpaSpline;
  private now: Float32Array = new Float32Array(OWN);

  constructor(spline: SpaSpline) {
    this.spline = spline;
  }

  /** Seconds that can be shown. */
  get length(): number {
    return Math.max(0, Math.min(this.count, LENGTH) - 1) * STEP;
  }

  begin(rivals: number): void {
    this.rivals = rivals;
    this.stride = OWN + rivals * RIVAL;
    this.blocks = [];
    this.count = this.tick = 0;
  }

  /** Call on every physics step. */
  record(car: VehiclePhysics, field: Field, lights: number): void {
    if (this.tick++ % EVERY !== 0) return;
    const at = this.count++ % LENGTH;
    const b = Math.floor(at / BLOCK);
    this.write((this.blocks[b] ??= new Float32Array(BLOCK * this.stride)), (at % BLOCK) * this.stride, car, field, lights);
  }

  /** Holds the present, so that the game can go on where it was. */
  keep(car: VehiclePhysics, field: Field, lights: number): void {
    this.now = new Float32Array(this.stride);
    this.write(this.now, 0, car, field, lights);
  }

  restore(car: VehiclePhysics, field: Field): void {
    const { now } = this;
    this.pose(car, field, now, 0, now, 0, now, 0, now, 0, 0, true);
  }

  private write(d: Float32Array, o: number, car: VehiclePhysics, field: Field, lights: number): void {
    const p = car.pose;
    let slip = 0;
    let spin = 0;
    for (const w of car.wheels) {
      if (Math.abs(w.slipAngle) > Math.abs(slip)) slip = w.slipAngle;
      if (Math.abs(w.slipRatio) > Math.abs(spin)) spin = w.slipRatio;
    }
    d[o] = p.x;
    d[o + 1] = p.z;
    d[o + 2] = p.yaw;
    d[o + 3] = p.pitch;
    d[o + 4] = p.roll;
    d[o + 5] = p.heave;
    d[o + 6] = car.u;
    d[o + 7] = car.w;
    d[o + 8] = car.steerAngle;
    d[o + 9] = car.throttle;
    d[o + 10] = car.brake;
    d[o + 11] = car.rpm;
    d[o + 12] = car.gLong;
    d[o + 13] = car.gLat;
    d[o + 14] = slip;
    d[o + 15] = spin;
    d[o + 16] = car.wheels[0].brakeTemp;
    // From here on values that switch rather than glide.
    d[o + 17] = car.gear;
    d[o + 18] = COMPOUND_IDS.indexOf(car.compound) + (car.drsOpen ? 10 : 0);
    d[o + 19] = lights;
    for (let i = 0; i < this.rivals; i++) {
      const c = field.all[i];
      if (!c) break;
      const r = o + OWN + i * RIVAL;
      d[r] = c.s;
      d[r + 1] = c.lat;
      d[r + 2] = c.yaw;
      d[r + 3] = c.v;
      d[r + 4] = (c.drs ? 1 : 0) + (c.braking ? 2 : 0) + (c.pitting ? 4 : 0) + (field.cars.includes(c) ? 0 : 8);
      d[r + 5] = COMPOUND_IDS.indexOf(c.compound);
    }
  }

  /** Puts every car where it was `time` seconds after the start of the recording. `cut` is a jump rather than playing on. */
  show(time: number, car: VehiclePhysics, field: Field, cut: boolean): void {
    const total = Math.min(this.count, LENGTH);
    if (total < 2) return;
    const first = this.count > LENGTH ? this.count % LENGTH : 0;
    const f = Math.min(Math.max(time / STEP, 0), total - 1.001);
    const i = Math.floor(f);
    const block = (n: number): Float32Array => this.blocks[Math.floor(this.slot(first, n, total) / BLOCK)]!;
    const offset = (n: number): number => (this.slot(first, n, total) % BLOCK) * this.stride;
    this.pose(car, field, block(i - 1), offset(i - 1), block(i), offset(i), block(i + 1), offset(i + 1), block(i + 2), offset(i + 2), f - i, cut);
  }

  private slot(first: number, n: number, total: number): number {
    return (first + Math.min(Math.max(n, 0), total - 1)) % LENGTH;
  }

  private pose(car: VehiclePhysics, field: Field, z: Float32Array, zo: number, a: Float32Array, ao: number, b: Float32Array, bo: number, c: Float32Array, co: number, u: number, cut: boolean): void {
    const jump = Math.hypot(b[bo]! - a[ao]!, b[bo + 1]! - a[ao + 1]!) > JUMP;
    const near = jump ? 0 : u;
    const line = (k: number): number => a[ao + k]! + (b[bo + k]! - a[ao + k]!) * near;
    const curve = (k: number): number => {
      if (jump) return a[ao + k]!;
      const p1 = a[ao + k]!;
      const p2 = b[bo + k]!;
      const far = k < 2 ? JUMP : 1;
      // A neighbour on the other side of a jump would bend the curve.
      const p0 = Math.abs(z[zo + k]! - p1) > far ? p1 : z[zo + k]!;
      const p3 = Math.abs(c[co + k]! - p2) > far ? p2 : c[co + k]!;
      return p1 + 0.5 * near * (p2 - p0 + near * (2 * p0 - 5 * p1 + 4 * p2 - p3 + near * (3 * (p1 - p2) + p3 - p0)));
    };
    car.u = line(6);
    car.w = line(7);
    car.steerAngle = line(8);
    car.throttle = line(9);
    car.brake = line(10);
    car.rpm = line(11);
    car.gLong = line(12);
    car.gLat = line(13);
    for (const w of car.wheels) {
      w.slipAngle = line(14);
      w.slipRatio = line(15);
      w.brakeTemp = line(16);
    }
    car.gear = a[ao + 17]!;
    const kind = a[ao + 18]!;
    car.compound = COMPOUND_IDS[kind % 10] ?? car.compound;
    car.drsOpen = kind >= 10;
    this.lights = a[ao + 19]!;
    car.show(curve(0), curve(1), curve(2), curve(3), curve(4), curve(5), cut || jump);
    for (let i = 0; i < this.rivals; i++) {
      const rival = field.all[i];
      if (!rival) break;
      const p = ao + OWN + i * RIVAL;
      const q = bo + OWN + i * RIVAL;
      const step = this.spline.delta(a[p]!, b[q]!);
      const v0 = a[p + 3]! * STEP;
      const v1 = b[q + 3]! * STEP;
      // Hermite with the stored speeds, so a car does not jerk from one moment to the next.
      const s = Math.abs(step) > JUMP ? 0 : u * (v0 + u * (3 * step - 2 * v0 - v1 + u * (v0 + v1 - 2 * step)));
      rival.prevS = cut ? this.spline.wrap(a[p]! + s) : rival.s;
      rival.prevLat = rival.lat;
      rival.prevYaw = rival.yaw;
      rival.s = this.spline.wrap(a[p]! + s);
      rival.lat = a[p + 1]! + (b[q + 1]! - a[p + 1]!) * u;
      rival.yaw = a[p + 2]! + (b[q + 2]! - a[p + 2]!) * u;
      if (cut) {
        rival.prevLat = rival.lat;
        rival.prevYaw = rival.yaw;
      }
      rival.v = a[p + 3]! + (b[q + 3]! - a[p + 3]!) * u;
      const flags = a[p + 4]!;
      rival.drs = (flags & 1) > 0;
      rival.braking = (flags & 2) > 0;
      rival.pitting = (flags & 4) > 0;
      // Whoever was knocked out later is back in the earlier part of the film.
      field.setPresent(rival, (flags & 8) === 0);
      rival.compound = COMPOUND_IDS[a[p + 5]!] ?? rival.compound;
    }
  }
}
