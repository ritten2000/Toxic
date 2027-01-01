import { MathUtils } from 'three';
import type { Kart, KartInput } from './Kart.ts';
import { HALF_WIDTH, KartTrack, type KartSpot } from './KartTrack.ts';

/** Corner speed, motor and push out of corners of the others, by choice of the player. */
export const PACE = {
  easy: { corners: 0.8, motor: 0.84, push: 0 },
  medium: { corners: 0.89, motor: 0.94, push: 0.35 },
  fast: { corners: 0.98, motor: 1.02, push: 0.7 },
} as const;
export type Pace = keyof typeof PACE;

/** Drives a kart along the line and goes round whoever is slower. */
export class KartPilot {
  readonly input: KartInput = { steer: 0, throttle: 0, brake: 0, slide: false, flip: false };
  /** Share of the possible corner speed, set by the race. */
  skill = 1;
  /** Seconds of push out of every slow corner, as others earn it with a slide. */
  push = 0;
  private inCorner = 0;
  /** Metres beside the line. */
  private offset = 0;
  private want = 0;
  private timer = 0;
  private readonly spot: KartSpot = KartTrack.createSpot();
  private readonly track: KartTrack;
  private readonly habit: number;

  constructor(track: KartTrack, habit: number) {
    this.track = track;
    this.habit = habit;
  }

  reset(offset: number): void {
    this.offset = this.want = offset;
    // Karts leave the grid in their own lane before they look for the line.
    this.timer = 1.1;
    this.inCorner = 0;
  }

  /** Steering that brings a kart to `lat` metres beside the middle, a little further on. */
  static aim(kart: Kart, spot: KartSpot, lat: number): number {
    const gx = spot.x - spot.tz * lat - kart.x;
    const gz = spot.z + spot.tx * lat - kart.z;
    const right = -gx * Math.cos(kart.course) + gz * Math.sin(kart.course);
    return MathUtils.clamp((2 * right) / Math.max(4, gx * gx + gz * gz) / kart.reach(), -1, 1);
  }

  /** In the looping there is no point ahead to look at: back to `lat` metres beside the middle, and straight on. */
  static hold(kart: Kart, lat: number): number {
    const off = kart.course - Math.atan2(kart.spot.tx, kart.spot.tz);
    return MathUtils.clamp((lat - kart.place.lat) * 0.12 + Math.atan2(Math.sin(off), Math.cos(off)) * 2.4, -1, 1);
  }

  /**
   * Help for the player: slows down in time for a corner, without the brake pedal and so without a slide, and turns the
   * wheel into a choice of direction: how far across the road the kart points. The road itself is followed for the most
   * part, so late hands never end in swinging from side to side, and close to a barrier the kart comes back by itself.
   */
  help(dt: number, kart: Kart): void {
    const { track, spot } = this;
    track.sample(kart.place.s + 1 + kart.speed * 0.09, spot);
    if (kart.airborne) {
      // Straightens out for the landing.
      const off = Math.atan2(spot.tx, spot.tz) - kart.course;
      kart.course += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 3.5);
      return;
    }
    if (kart.sliding === 0) {
      const road = Math.atan2(spot.tx, spot.tz);
      // Positive when it points to the right of the road.
      const off = -Math.atan2(Math.sin(kart.course - road), Math.cos(kart.course - road));
      const room = track.half(kart.place.s) - 1.15;
      const { lat } = kart.place;
      const wish = MathUtils.clamp(kart.steer * 0.54, Math.max(-0.54, (-room - lat) * 0.24), Math.min(0.54, (room - lat) * 0.24));
      const total = spot.bend * 0.86 + (wish - MathUtils.clamp(off, -0.8, 0.8)) * 0.4;
      kart.guide = total - kart.steer * kart.reach();
    }
    if (kart.boost > 0) return;
    const i = Math.floor(track.wrap(kart.place.s + kart.speed * 0.12) / track.spacing) % track.count;
    const over = kart.speed - track.pace[i]! * 0.97;
    if (over > 0) kart.drag = Math.min(8, over * 5);
  }

  update(dt: number, kart: Kart, all: readonly Kart[]): KartInput {
    const { track, input, spot } = this;
    const { s, lat } = kart.place;
    const ahead = 2.6 + kart.speed * 0.36;
    track.sample(s + ahead, spot);
    const room = HALF_WIDTH - 1;
    this.timer -= dt;
    let limit = Infinity;
    if (this.timer <= 0) {
      this.want = this.habit;
      for (const other of all) {
        if (other === kart) continue;
        const gap = track.between(s, other.place.s);
        if (gap < -1 || gap > 9 || other.speed > kart.speed + 1.5) continue;
        const beside = other.place.lat - lat;
        if (Math.abs(beside) > 1.9) continue;
        // Round the side with the most room, and hold back while there is none.
        const side = other.place.lat > 0 ? -1 : 1;
        this.want = MathUtils.clamp(other.place.lat + side * 2.1, -room, room) - spot.line;
        if (gap > 0.8 && gap < 3 && Math.abs(beside) < 1.3) limit = Math.min(limit, other.speed + 0.4);
      }
    }
    this.offset += MathUtils.clamp(this.want - this.offset, -2.6 * dt, 2.6 * dt);
    const goal = MathUtils.clamp(spot.line + this.offset, -room, room);
    input.steer = kart.looping ? KartPilot.hold(kart, goal) : KartPilot.aim(kart, spot, goal);
    const i = Math.floor(track.wrap(s + kart.speed * 0.1) / track.spacing) % track.count;
    const error = Math.min(limit, track.pace[i]! * this.skill) - kart.speed;
    input.slide = kart.canFlip && this.push > 0.3 && kart.flight > 0.2;
    input.throttle = MathUtils.clamp(0.35 + error * 0.6, 0, 1);
    input.brake = error < -0.7 && kart.sliding === 0 ? Math.min(1, -error * 0.3) : 0;
    // The brakes would throw the tail out: the others drive without tricks.
    if (input.brake > 0.24 && Math.abs(kart.steer) > 0.3) input.brake = 0.24;
    if (Math.abs(kart.bend) > 0.075) this.inCorner += dt;
    else {
      if (this.inCorner > 0.9 && this.push > 0) kart.boost = Math.max(kart.boost, this.push);
      this.inCorner = 0;
    }
    return input;
  }
}
