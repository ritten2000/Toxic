import { MathUtils } from 'three';
import type { Kart } from './Kart.ts';
import { KartTrack } from './KartTrack.ts';

/** One car on the floor: metres ahead of the way in and right of the middle, where it points (0 is ahead, positive to the right) and how it moves. */
export interface Scooter {
  ahead: number;
  lat: number;
  turn: number;
  /** Speed ahead and to the right, and how fast it spins after a blow. */
  va: number;
  vl: number;
  spin: number;
  /** Seconds since something hit it. */
  since: number;
}

/** How many, how large, how fast they wander. */
export const SCOOTER = { count: 9, r: 1.05, speed: 3.4, size: 1.2 } as const;
const KART = 0.62;
/** What a blow does to a kart at most, m/s: enough to feel, not enough to turn it round. */
const KICK = 4.2;

/** Bumper cars that wander over the floor. They keep to no line; whoever touches one is thrown back, and so is the car. */
export class KartScooters {
  readonly cars: readonly Scooter[] = Array.from({ length: SCOOTER.count }, () => ({ ahead: 0, lat: 0, turn: 0, va: 0, vl: 0, spin: 0, since: 9 }));
  private time = 0;
  private readonly track: KartTrack;
  private readonly long: number;
  private readonly x: number;
  private readonly z: number;
  private readonly tx: number;
  private readonly tz: number;

  constructor(track: KartTrack) {
    this.track = track;
    this.long = track.floor[1] - track.floor[0];
    const from = track.sample(track.floor[0], KartTrack.createSpot());
    const to = track.sample(track.floor[1], KartTrack.createSpot());
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    [this.x, this.z, this.tx, this.tz] = [from.x, from.z, (to.x - from.x) / d, (to.z - from.z) / d];
    this.reset();
  }

  reset(): void {
    this.time = 0;
    this.cars.forEach((car, i) => {
      // Well apart, and none in the way in.
      Object.assign(car, { ahead: 15 + ((i * 5.1) % (this.long - 27)), lat: [-5, 1.5, 5.5, -2][i % 4]! + (i % 3) - 1, turn: i * 2.4, va: 0, vl: 0, spin: 0, since: 9 });
    });
  }

  /** Where in the world a place on the floor is. */
  at(ahead: number, lat: number): readonly [number, number] {
    return [this.x + this.tx * ahead - this.tz * lat, this.z + this.tz * ahead + this.tx * lat];
  }

  /** Nose of a car that points to `turn`, as a turn round Y. */
  heading(turn: number): number {
    return Math.atan2(this.tx, this.tz) - turn;
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    const { cars, long, track } = this;
    this.time += dt;
    // Nobody looks at them from the far side of the lap.
    let near = false;
    for (let i = 0; i < count && !near; i++) near = Math.abs(track.between(track.floor[0], karts[i]!.place.s)) < 220;
    if (!near) return;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]!;
      c.since += dt;
      const room = track.half(track.floor[0] + c.ahead) - SCOOTER.r;
      // They wander; near the edge they turn back to the middle.
      let way = 0.9 * Math.sin(this.time * (0.5 + 0.07 * i) + i * 2.1) + 0.5 * Math.sin(this.time * 1.3 + i * 4);
      if (Math.abs(c.lat) > room - 2.6 || c.ahead < 13 || c.ahead > long - 13) {
        const to = Math.atan2(-c.lat, long / 2 - c.ahead) - c.turn;
        way = 2.6 * Math.sign(Math.sin(to)) * Math.min(1, Math.abs(Math.sin(to)) * 2 + (Math.cos(to) < 0 ? 1 : 0));
      }
      c.spin *= Math.exp(-dt * 1.9);
      c.turn += (way * Math.min(1, c.since) + c.spin) * dt;
      // After a blow it slides, and then the motor takes hold again.
      const hold = 1 - Math.exp(-dt * (c.since < 1 ? 0.9 : 2.4));
      c.va += (Math.cos(c.turn) * SCOOTER.speed - c.va) * hold;
      c.vl += (Math.sin(c.turn) * SCOOTER.speed - c.vl) * hold;
      c.ahead += c.va * dt;
      c.lat += c.vl * dt;
      if (Math.abs(c.lat) > room) {
        c.lat = Math.sign(c.lat) * room;
        if (c.vl * c.lat > 0) c.vl *= -0.6;
      }
      if (c.ahead < 11 || c.ahead > long - 11) {
        c.ahead = MathUtils.clamp(c.ahead, 11, long - 11);
        if (c.va * (c.ahead - long / 2) > 0) c.va *= -0.6;
      }
      for (let k = 0; k < i; k++) this.meet(c, cars[k]!);
    }
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      if (!track.within(track.floor, kart.place.s)) continue;
      for (const c of cars) {
        const [x, z] = this.at(c.ahead, c.lat);
        const [dx, dz] = [kart.x - x, kart.z - z];
        const d = Math.hypot(dx, dz);
        const reach = SCOOTER.r + KART;
        if (d >= reach || d < 1e-4) continue;
        const [nx, nz] = [dx / d, dz / d];
        const into = -(Math.sin(kart.course) * nx + Math.cos(kart.course) * nz) * kart.speed;
        const [na, nl] = [nx * this.tx + nz * this.tz, -nx * this.tz + nz * this.tx];
        // The car makes way, unless it stands against the rubber.
        const stuck = Math.abs(c.lat) > track.half(track.floor[0] + c.ahead) - SCOOTER.r - 0.05 ? 0.5 : 0;
        c.ahead -= na * (reach - d) * (1 - stuck);
        c.lat -= nl * (reach - d) * (1 - stuck);
        const fresh = c.since > 0.3;
        if (fresh || stuck > 0) kart.bounce(nx, nz, (reach - d) * stuck, fresh ? KICK : 0);
        if (into <= 0 || !fresh) continue;
        // It gets most of the blow as well: it is the one that flies.
        const much = Math.min(19, 2.5 + into * 0.95);
        c.va = -na * much;
        c.vl = -nl * much;
        c.spin = (nl >= 0 ? 1 : -1) * Math.min(7, 1.5 + into * 0.5);
        c.since = 0;
      }
    }
  }

  private meet(a: Scooter, b: Scooter): void {
    const [da, dl] = [b.ahead - a.ahead, b.lat - a.lat];
    const d = Math.hypot(da, dl);
    if (d >= SCOOTER.r * 2 || d < 1e-4) return;
    const [na, nl, half] = [da / d, dl / d, (SCOOTER.r * 2 - d) / 2];
    a.ahead -= na * half;
    a.lat -= nl * half;
    b.ahead += na * half;
    b.lat += nl * half;
    const into = (a.va - b.va) * na + (a.vl - b.vl) * nl;
    if (into <= 0) return;
    a.va -= na * into * 1.1;
    a.vl -= nl * into * 1.1;
    b.va += na * into * 1.1;
    b.vl += nl * into * 1.1;
    a.spin += into * 0.5;
    b.spin -= into * 0.5;
    a.since = b.since = Math.min(a.since, 0.4);
  }
}
