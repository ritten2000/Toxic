import type { Kart } from './Kart.ts';
import { KartTrack } from './KartTrack.ts';

/** Somewhere beside or on the road that takes part in the race. */
export interface Bumper {
  readonly kind: 'fries' | 'mayonnaise' | 'andalouse';
  readonly s: number;
  /** Metres right of the middle, how far it swings from there and how fast. */
  readonly lat: number;
  readonly swing: number;
  readonly pace: number;
  readonly r: number;
  x: number;
  y: number;
  z: number;
  /** Seconds since a kart ran into it. */
  since: number;
}

/** The fountain: how far past the wet spot its gate stands, how high the boy stands on it, how tall he is, and how wide the jet is where it lands. */
export const FOUNTAIN = { past: 9, floor: 4.7, tall: 9, wet: 1.6, slick: 0.6 } as const;

/** What Bruges and Brussels do to a race: paper bags of chips and dollops of sauce that bounce karts away, and a fountain that is a shower over the road. */
export class KartPranks {
  time = 0;
  readonly bumpers: readonly Bumper[];
  /** Where the jet of the fountain comes down. */
  readonly splash = { x: 0, y: 0, z: 0 };
  private readonly track: KartTrack;
  private readonly spot = KartTrack.createSpot();

  constructor(track: KartTrack) {
    this.track = track;
    const { spot } = this;
    const at = track.frites;
    const side = (s: number): number => (track.sample(s, spot).line > 0 ? -1 : 1);
    const bag = (s: number): Bumper => ({ kind: 'fries', s, lat: side(s) * 3.75, swing: 0, pace: 0, r: 0.62, x: 0, y: 0, z: 0, since: 9 });
    const sauce = (kind: Bumper['kind'], s: number, pace: number): Bumper => ({ kind, s, lat: 0, swing: 3, pace, r: 0.4, x: 0, y: 0, z: 0, since: 9 });
    this.bumpers = [bag(at - 9), bag(at + 1), bag(at + 11), sauce('mayonnaise', at - 4, 0.8), sauce('andalouse', at + 6, 1.05)];
    this.move();
  }

  private move(): void {
    const { track, spot, time, splash } = this;
    for (const b of this.bumpers) {
      const lat = b.lat + b.swing * Math.sin(time * b.pace);
      track.sample(b.s, spot);
      b.x = spot.x - spot.tz * lat;
      b.z = spot.z + spot.tx * lat;
      b.y = spot.y + (b.swing > 0 ? 0.35 + 0.2 * Math.sin(time * 2.6 + b.s) : 0);
    }
    // It sweeps to and fro over the line that everybody drives.
    track.sample(track.pis + 1.2 * Math.sin(time * 0.7), spot);
    const lat = Math.min(2, Math.max(-2, spot.line)) + 2.2 * Math.sin(time * 1.15);
    splash.x = spot.x - spot.tz * lat;
    splash.y = spot.y;
    splash.z = spot.z + spot.tx * lat;
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    this.time += dt;
    this.move();
    const { bumpers, splash, track } = this;
    for (const b of bumpers) b.since += dt;
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      if (!track.within(track.town, kart.place.s)) continue;
      if (!kart.airborne && Math.hypot(kart.x - splash.x, kart.z - splash.z) < FOUNTAIN.wet) kart.slick = FOUNTAIN.slick;
      for (const b of bumpers) {
        const dx = kart.x - b.x;
        const dz = kart.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d >= b.r + 0.6 || d < 1e-4 || Math.abs(kart.y - b.y) > 1.1) continue;
        if (b.since > 0.25) b.since = 0;
        kart.bounce(dx / d, dz / d, b.r + 0.6 - d);
      }
    }
  }

  /** How much of the shower comes down on a kart at `s`, 0..1. */
  static shower(track: KartTrack, s: number): number {
    return Math.max(0, Math.min(1, 2 - Math.abs(track.between(track.pis, s)) / 1.4));
  }
}
