import type { Kart } from './Kart.ts';
import { KartTrack } from './KartTrack.ts';

/** One pipe on its wire: way along the track, metres right of the middle, and where that is in the world. */
export interface Pipe {
  readonly s: number;
  readonly lat: number;
  readonly x: number;
  readonly z: number;
  readonly fluo: boolean;
  /** Seconds since it broke; below 0 it hangs there whole. */
  since: number;
  /** How fast the kart was that broke it. */
  speed: number;
}

/** The racks: metres past the way in of the first one, between two of them, how many; pipes on each and metres between those. */
export const RACK = { from: 14, step: 7, count: 7, pipes: 4, apart: 0.95, high: 3.35 } as const;
/** The great prize: how far past the way in it lands, how high it sits before, how wide it is, and the push it gives. */
export const PRIZE = { past: 78, high: 6.1, r: 1.9, push: 0.9, gravity: 15 } as const;
/** Half a kart and a bit: what it takes along. */
const WIDE = 0.78;
/** Metres between the player and the stall before everything is hung up again. */
const AWAY = 260;

/** The shooting gallery seen from the pellet: whoever hits a pipe on every rack wins the bear, which comes down on the road. */
export class KartGallery {
  readonly pipes: readonly Pipe[];
  /** Seconds since the bear let go; below 0 it still sits up there. */
  fallen = -1;
  /** Metres above the road, and seconds since the last kart went through it. */
  high: number = PRIZE.high;
  squeezed = 9;
  /** What happened to the player since somebody looked: white pipes, fluorescent ones, the prize won, and driven through. */
  readonly news = { white: 0, fluo: 0, won: false, soft: false };
  private readonly racks = new Uint8Array(RACK.count);
  private readonly track: KartTrack;
  private used = false;

  constructor(track: KartTrack) {
    this.track = track;
    const spot = KartTrack.createSpot();
    this.pipes = Array.from({ length: RACK.count * RACK.pipes }, (_, i): Pipe => {
      const row = Math.floor(i / RACK.pipes);
      const s = track.shoot[0] + RACK.from + row * RACK.step;
      const lat = KartGallery.middle(row) + ((i % RACK.pipes) - (RACK.pipes - 1) / 2) * RACK.apart;
      track.sample(s, spot);
      return { s, lat, x: spot.x - spot.tz * lat, z: spot.z + spot.tx * lat, fluo: (i + row) % 2 === 0, since: -1, speed: 0 };
    });
  }

  /** Where the pipes of a rack hang: they wind from one side to the other, slowly enough to follow. */
  static middle(row: number): number {
    return 1.7 * Math.sin(row * 0.72 + 0.5);
  }

  /** How many racks the player has hit. */
  get hits(): number {
    return this.racks.reduce((a, b) => a + b, 0);
  }

  reset(): void {
    for (const pipe of this.pipes) pipe.since = -1;
    this.racks.fill(0);
    this.fallen = -1;
    this.high = PRIZE.high;
    this.squeezed = 9;
    this.used = false;
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    const { track, pipes, racks, news } = this;
    const [from] = track.shoot;
    if (this.used && Math.abs(track.between(from, karts[0]!.place.s)) > AWAY) this.reset();
    if (this.used) for (const pipe of pipes) if (pipe.since >= 0) pipe.since += dt;
    this.squeezed += dt;
    if (this.fallen >= 0) {
      this.fallen += dt;
      this.high = Math.max(0, PRIZE.high - (2 + PRIZE.gravity * 0.5 * this.fallen) * this.fallen);
    }
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      const far = track.between(from, kart.place.s);
      if (far < 0 || far > PRIZE.past + 6 || kart.y > 2) continue;
      this.used = true;
      for (let k = 0; k < pipes.length; k++) {
        const pipe = pipes[k]!;
        if (Math.abs(pipe.lat - kart.place.lat) > WIDE || Math.abs(track.between(pipe.s, kart.place.s) + 0.5) > 0.6) continue;
        // A rack that somebody else emptied counts just the same.
        if (i === 0) racks[Math.floor(k / RACK.pipes)] = 1;
        if (pipe.since >= 0) continue;
        pipe.since = 0;
        pipe.speed = kart.speed;
        if (i === 0) news[pipe.fluo ? 'fluo' : 'white']++;
      }
      if (i === 0 && this.fallen < 0 && racks.every((hit) => hit === 1)) {
        this.fallen = 0;
        news.won = true;
      }
      if (this.fallen < 0 || this.high > 1.5 || Math.abs(far - PRIZE.past) > PRIZE.r || Math.abs(kart.place.lat) > PRIZE.r + 0.5) continue;
      if (this.squeezed > 0.35) {
        this.squeezed = 0;
        if (i === 0) news.soft = true;
      }
      kart.boost = Math.max(kart.boost, PRIZE.push);
    }
  }
}
