import type { Kart } from './Kart.ts';
import { KartGallery } from './KartGallery.ts';
import { KartSlapstick } from './KartSlapstick.ts';
import { KartScooters } from './KartScooters.ts';
import { KartTrack } from './KartTrack.ts';

/** Somewhere beside or on the road that takes part in the race. */
export interface Bumper {
  readonly s: number;
  /** Metres right of the middle. */
  readonly lat: number;
  readonly r: number;
  x: number;
  y: number;
  z: number;
  /** Seconds since a kart ran into it. */
  since: number;
}

/** The fountain: how far past the wet spot its gate stands, how high the boy stands on it, how tall he is, and how wide the jet is where it lands. */
export const FOUNTAIN = { past: 9, floor: 4.7, tall: 9, wet: 1.6, slick: 0.6 } as const;

/** What Bruges and Brussels do to a race: paper bags of chips that bounce karts away, and a fountain that is a shower over the road. */
export class KartPranks {
  time = 0;
  readonly bumpers: readonly Bumper[];
  /** Where the jet of the fountain comes down. */
  readonly splash = { x: 0, y: 0, z: 0 };
  readonly scooters: KartScooters;
  readonly gallery: KartGallery;
  readonly gags: KartSlapstick;
  private readonly track: KartTrack;
  private readonly spot = KartTrack.createSpot();

  constructor(track: KartTrack) {
    this.track = track;
    this.scooters = new KartScooters(track);
    this.gallery = new KartGallery(track);
    this.gags = new KartSlapstick(track);
    const { spot } = this;
    const at = track.frites;
    const side = (s: number): number => (track.sample(s, spot).line > 0 ? -1 : 1);
    const bag = (s: number): Bumper => ({ s, lat: side(s) * 3.75, r: 0.62, x: 0, y: 0, z: 0, since: 9 });
    this.bumpers = [bag(at - 9), bag(at + 1), bag(at + 11)];
    for (const b of this.bumpers) {
      track.sample(b.s, spot);
      b.x = spot.x - spot.tz * b.lat;
      b.y = spot.y;
      b.z = spot.z + spot.tx * b.lat;
    }
    this.move();
  }

  private move(): void {
    const { track, spot, time, splash } = this;
    // It sweeps to and fro over the line that everybody drives.
    track.sample(track.pis + 1.2 * Math.sin(time * 0.7), spot);
    const lat = Math.min(2, Math.max(-2, spot.line)) + 2.2 * Math.sin(time * 1.15);
    splash.x = spot.x - spot.tz * lat;
    splash.y = spot.y;
    splash.z = spot.z + spot.tx * lat;
  }

  /** Everything back where it was at the start. */
  reset(): void {
    this.time = 0;
    this.scooters.reset();
    this.gallery.reset();
    this.gags.reset();
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    this.scooters.step(dt, karts, count);
    this.gallery.step(dt, karts, count);
    this.gags.step(dt, karts, count);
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
