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
  /** How fast the kart or the pellet was that broke it. */
  speed: number;
}

/** A duck of tin that slides over the road on its rail. */
export interface Duck {
  /** Metres past the way in. */
  readonly past: number;
  readonly gold: boolean;
  readonly start: number;
  lat: number;
  /** 1 when it swims to the right. */
  way: number;
  /** Seconds since it fell over; below 0 it stands. */
  since: number;
}

/** A pellet on its way: metres past the way in and right of the middle, and how fast either of those grows. */
export interface Pellet {
  past: number;
  lat: number;
  va: number;
  vl: number;
  live: boolean;
}

/** The racks: metres past the way in of the first one, between two of them, how many; pipes on each and metres between those. */
export const RACK = { from: 14, step: 7, count: 7, pipes: 4, apart: 0.95, high: 3.35 } as const;
/** The rails of the ducks: the first one, metres between two, how many, ducks on each, how far they swim, and how fast. */
export const FLOCK = { from: 68, step: 11, count: 6, ducks: 3, wide: 4.1, speed: 2.1 } as const;
/** The great prize: how far past the way in it lands, how high it sits before, how wide it is, and the push it gives; what it costs in points. */
export const PRIZE = { past: 138, high: 6.1, r: 1.9, push: 0.9, gravity: 15, points: 50 } as const;
/** The air rifle on the kart: pellets on their way at most, seconds between two, how fast they are, and how far they carry. */
export const RIFLE = { pellets: 10, every: 0.15, speed: 48, far: 46, wide: 0.52 } as const;
const WORTH = { white: 1, fluo: 2, duck: 3, gold: 10 } as const;
/** Half a kart and a bit: what it takes along. */
const WIDE = 0.78;
/** Metres between the player and the stall before everything is hung up again. */
const AWAY = 260;

/** The shooting gallery. The kart carries an air rifle: pipes break and ducks fall for a pellet as well as for the kart itself, and enough points win the bear, which comes down on the road. */
export class KartGallery {
  readonly pipes: readonly Pipe[];
  readonly ducks: readonly Duck[];
  readonly pellets: readonly Pellet[] = Array.from({ length: RIFLE.pellets }, () => ({ past: 0, lat: 0, va: 0, vl: 0, live: false }));
  /** The player holds the trigger. */
  trigger = false;
  points = 0;
  /** Seconds since the bear let go; below 0 it still sits up there. */
  fallen = -1;
  /** Metres above the road, and seconds since the last kart went through it. */
  high: number = PRIZE.high;
  squeezed = 9;
  /** Whether the rifle is out, and seconds since its last shot. */
  armed = false;
  shot = 9;
  /** What happened to the player since somebody looked: white pipes, fluorescent ones, ducks, golden ones, shots, the prize won, and driven through. */
  readonly news = { white: 0, fluo: 0, duck: 0, gold: 0, shots: 0, won: false, soft: false };
  private readonly track: KartTrack;
  private readonly spot = KartTrack.createSpot();
  private used = false;
  private loading = 0;
  private next = 0;

  constructor(track: KartTrack) {
    this.track = track;
    const { spot } = this;
    this.pipes = Array.from({ length: RACK.count * RACK.pipes }, (_, i): Pipe => {
      const row = Math.floor(i / RACK.pipes);
      const s = track.shoot[0] + RACK.from + row * RACK.step;
      const lat = KartGallery.middle(row) + ((i % RACK.pipes) - (RACK.pipes - 1) / 2) * RACK.apart;
      track.sample(s, spot);
      return { s, lat, x: spot.x - spot.tz * lat, z: spot.z + spot.tx * lat, fluo: (i + row) % 2 === 0, since: -1, speed: 0 };
    });
    this.ducks = Array.from({ length: FLOCK.count * FLOCK.ducks }, (_, i): Duck => {
      const row = Math.floor(i / FLOCK.ducks);
      return { past: FLOCK.from + row * FLOCK.step, gold: row % 2 === 1 && i % FLOCK.ducks === 1, start: -FLOCK.wide + ((i % FLOCK.ducks) * 2.7 + row * 1.3) % (FLOCK.wide * 2), lat: 0, way: 1, since: -1 };
    });
    this.reset();
  }

  /** Where the pipes of a rack hang: they wind from one side to the other, slowly enough to follow. */
  static middle(row: number): number {
    return 1.7 * Math.sin(row * 0.72 + 0.5);
  }

  reset(): void {
    for (const pipe of this.pipes) pipe.since = -1;
    this.ducks.forEach((duck, i) => Object.assign(duck, { lat: duck.start, way: Math.floor(i / FLOCK.ducks) % 2 ? -1 : 1, since: -1 }));
    for (const pellet of this.pellets) pellet.live = false;
    this.points = 0;
    this.fallen = -1;
    this.high = PRIZE.high;
    this.squeezed = 9;
    this.used = false;
  }

  /** A pipe breaks, for the player or for somebody else. */
  private smash(k: number, speed: number, mine: boolean): void {
    const pipe = this.pipes[k]!;
    if (pipe.since >= 0) return;
    pipe.since = 0;
    pipe.speed = speed;
    if (!mine) return;
    const kind = pipe.fluo ? 'fluo' : 'white';
    this.news[kind]++;
    this.points += WORTH[kind];
  }

  private topple(duck: Duck, mine: boolean): void {
    duck.since = 0;
    if (!mine) return;
    const kind = duck.gold ? 'gold' : 'duck';
    this.news[kind]++;
    this.points += WORTH[kind];
  }

  private shoot(dt: number, me: Kart, far: number): void {
    const { pellets, track, spot, pipes, ducks } = this;
    this.loading = Math.max(0, this.loading - dt);
    this.shot += dt;
    this.armed = far > -12 && far < PRIZE.past - 8;
    if (this.trigger && this.armed && this.loading === 0) {
      this.shot = 0;
      this.loading = RIFLE.every;
      const pellet = pellets[this.next]!;
      this.next = (this.next + 1) % pellets.length;
      track.sample(me.place.s, spot);
      const off = Math.atan2(spot.tx, spot.tz) - me.yaw;
      // Mostly straight on: whoever steers aims, whoever bounces does not miss the whole stall.
      Object.assign(pellet, { past: far + 1, lat: me.place.lat, va: me.speed + RIFLE.speed, vl: Math.sin(off) * 0.6 * (me.speed + RIFLE.speed), live: true });
      this.news.shots++;
    }
    for (const pellet of pellets) {
      if (!pellet.live) continue;
      const before = pellet.past;
      pellet.past += pellet.va * dt;
      pellet.lat += pellet.vl * dt;
      if (pellet.past - far > RIFLE.far || Math.abs(pellet.lat) > 5 || pellet.past > PRIZE.past) pellet.live = false;
      for (let k = 0; k < pipes.length && pellet.live; k++) {
        const pipe = pipes[k]!;
        const at = RACK.from + Math.floor(k / RACK.pipes) * RACK.step;
        if (pipe.since >= 0 || at < before || at > pellet.past || Math.abs(pipe.lat - pellet.lat) > RIFLE.wide) continue;
        this.smash(k, 9, true);
        pellet.live = false;
      }
      for (const duck of ducks) {
        if (!pellet.live) break;
        if (duck.since >= 0 || duck.past < before || duck.past > pellet.past || Math.abs(duck.lat - pellet.lat) > 0.85) continue;
        this.topple(duck, true);
        pellet.live = false;
      }
    }
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    const { track, pipes, ducks, news } = this;
    const [from] = track.shoot;
    const mine = track.between(from, karts[0]!.place.s);
    if (this.used && Math.abs(mine) > AWAY) this.reset();
    if (this.used) for (const pipe of pipes) if (pipe.since >= 0) pipe.since += dt;
    for (const duck of ducks) {
      if (duck.since >= 0) {
        duck.since += dt;
        continue;
      }
      duck.lat += duck.way * FLOCK.speed * (duck.gold ? 1.9 : 1) * dt;
      if (Math.abs(duck.lat) > FLOCK.wide) {
        duck.lat = Math.sign(duck.lat) * FLOCK.wide;
        duck.way = -Math.sign(duck.lat);
      }
    }
    this.squeezed += dt;
    if (this.fallen >= 0) {
      this.fallen += dt;
      this.high = Math.max(0, PRIZE.high - (2 + PRIZE.gravity * 0.5 * this.fallen) * this.fallen);
    }
    if (Math.abs(mine) < AWAY) this.shoot(dt, karts[0]!, mine);
    else this.armed = false;
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      const far = track.between(from, kart.place.s);
      if (far < 0 || far > PRIZE.past + 6 || kart.y > 2) continue;
      this.used = true;
      for (let k = 0; k < pipes.length; k++) {
        const pipe = pipes[k]!;
        if (Math.abs(pipe.lat - kart.place.lat) > WIDE || Math.abs(track.between(pipe.s, kart.place.s) + 0.5) > 0.6) continue;
        this.smash(k, kart.speed, i === 0);
      }
      for (const duck of ducks) if (duck.since < 0 && Math.abs(far + 0.8 - duck.past) < 0.5 && Math.abs(duck.lat - kart.place.lat) < 1.15) this.topple(duck, i === 0);
      if (i === 0 && this.fallen < 0 && this.points >= PRIZE.points) {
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
