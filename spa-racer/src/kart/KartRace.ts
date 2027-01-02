import { collide, Kart, type KartInput } from './Kart.ts';
import { KartPilot, PACE, type Pace } from './KartPilot.ts';
import { KartPranks } from './KartPranks.ts';
import { KartQuay } from './KartQuay.ts';
import { KartTrack } from './KartTrack.ts';

/** Metres from the start of the track to the line. */
export const LINE = 24;
/** A place on the grid, from 0: metres before the line and metres right of the middle. */
export const GRID = (row: number): readonly [number, number] => [2.2 + row * 2.3, row % 2 === 0 ? -1.5 : 1.5];
export const KART_LAPS = [1, 2, 3] as const;
/** Karts on the grid, the player included. */
export const FIELD = 6;
/** Three lights, one a beat, then off. */
const BEAT = 0.85;
const LIGHTS = 3;

export interface KartResult {
  readonly kart: number;
  readonly time: number;
  readonly best: number;
}

export interface KartRules {
  /** 0 is practice: alone, for as long as you like. */
  readonly laps: number;
  readonly pace: Pace;
  /** Brakes for the corners and steers along a little. */
  readonly help?: boolean;
  /** Against people elsewhere: the place on the grid of every kart, this player's first. */
  readonly live?: readonly number[];
}

/** What happened in the last step, for sound and messages. */
export type KartEvent = 'light' | 'go' | 'lap' | 'best' | 'last' | 'finish';

/** The karts, the start, the laps and the result. Kart 0 is the player. */
export class KartRace {
  readonly karts: readonly Kart[];
  phase: 'grid' | 'race' | 'done' = 'grid';
  rules: KartRules = { laps: 2, pace: 'medium' };
  /** Seconds since the lights went out. */
  time = 0;
  lights = 0;
  /** Against people elsewhere the real time counts, also while the phone was busy with something else: seconds since the lights went out. */
  clock: () => number = () => 0;
  best = Infinity;
  lapTime = 0;
  lastLap = 0;
  readonly results: KartResult[] = [];
  onEvent: (event: KartEvent) => void = () => undefined;
  /** Moves the kart of somebody elsewhere. */
  remote: (kart: Kart, i: number, dt: number) => void = () => undefined;

  readonly pranks: KartPranks;
  readonly quay: KartQuay;
  private readonly track: KartTrack;
  private readonly pilots: readonly KartPilot[];
  private readonly laps = new Array<number>(FIELD).fill(0);
  private readonly lapStart = new Array<number>(FIELD).fill(0);
  private readonly fastest = new Array<number>(FIELD).fill(Infinity);
  private readonly order = Array.from({ length: FIELD }, (_, i) => i);
  private wait = 0;
  private readonly idle: KartInput = { steer: 0, throttle: 0, brake: 1, slide: false, flip: false };

  constructor(track: KartTrack) {
    this.track = track;
    this.pranks = new KartPranks(track);
    this.quay = new KartQuay(track);
    this.karts = Array.from({ length: FIELD }, () => new Kart(track));
    this.pilots = this.karts.map((_, i) => new KartPilot(track, [0, 0.3, -0.35, 0.55, -0.15, 0.1][i]!));
  }

  /** Karts that take part: all of them, or only the player. */
  get field(): number {
    return this.rules.live?.length ?? (this.rules.laps === 0 ? 1 : FIELD);
  }

  /** Lap the player is in, from 1. */
  get lap(): number {
    return Math.max(1, this.laps[0]!);
  }

  /** Metres the player has driven in this lap. */
  get along(): number {
    return this.karts[0]!.progress - (this.lap - 1) * this.track.length;
  }

  get position(): number {
    return this.rank().indexOf(0) + 1;
  }

  /** Kart numbers from first to last. */
  rank(): readonly number[] {
    const done = (i: number): number => this.results.findIndex((r) => r.kart === i);
    return this.order.sort((a, b) => {
      // Karts that do not take part come last.
      if (a >= this.field || b >= this.field) return Number(a >= this.field) - Number(b >= this.field);
      const [x, y] = [done(a), done(b)];
      if (x >= 0 || y >= 0) return (x < 0 ? 99 : x) - (y < 0 ? 99 : y);
      const gone = Number(this.karts[a]!.absent) - Number(this.karts[b]!.absent);
      return gone || this.karts[b]!.progress - this.karts[a]!.progress;
    });
  }

  start(rules: KartRules): void {
    this.rules = rules;
    this.phase = 'grid';
    this.time = this.lapTime = this.lastLap = this.lights = 0;
    this.best = Infinity;
    this.results.length = 0;
    this.wait = -1.2;
    this.pranks.reset();
    this.quay.reset();
    this.karts.forEach((kart, i) => {
      // The player starts fourth: there is something to win and somebody to stay ahead of.
      const row = rules.live ? (rules.live[i] ?? i) : rules.laps === 0 ? 0 : [3, 0, 1, 2, 4, 5][i]!;
      const [back, lat] = GRID(row);
      kart.reset(LINE - back, lat);
      kart.progress = -back;
      const line = this.track.sample(LINE, KartTrack.createSpot()).line;
      this.pilots[i]!.reset(lat - line);
      // Everybody is a little different, the front row quickest.
      const pace = PACE[rules.pace];
      const form = 1.012 - 0.012 * row;
      this.pilots[i]!.skill = pace.corners * form;
      this.pilots[i]!.push = i === 0 ? 0 : pace.push;
      kart.motor = i === 0 ? 1 : pace.motor * form;
      this.laps[i] = 0;
      this.lapStart[i] = 0;
      this.fastest[i] = Infinity;
    });
  }

  /** The best way round, for the show behind the menu and after the finish. */
  drive(dt: number): KartInput {
    return this.pilots[0]!.update(dt, this.karts[0]!, this.karts);
  }

  step(dt: number, input: KartInput): void {
    const { karts, field } = this;
    if (this.phase === 'grid') {
      this.wait += dt;
      const lights = Math.min(LIGHTS, Math.max(0, Math.floor(this.wait / BEAT) + 1));
      if (lights > this.lights) {
        this.lights = lights;
        this.onEvent('light');
      }
      if (this.wait >= LIGHTS * BEAT) {
        this.phase = 'race';
        this.lights = 0;
        this.onEvent('go');
      }
      for (const kart of karts) kart.step(dt, this.idle);
      return;
    }
    const live = this.rules.live !== undefined;
    this.time += dt;
    if (live) this.time = Math.max(this.time, this.clock());
    this.lapTime = this.time - this.lapStart[0]!;
    for (let i = 0; i < field; i++) {
      const kart = karts[i]!;
      if (live && i > 0) {
        this.remote(kart, i, dt);
        continue;
      }
      kart.tow = this.slipstream(i);
      const before = kart.progress;
      if (i === 0 && this.phase === 'race' && this.rules.help) this.pilots[0]!.help(dt, kart);
      kart.step(dt, i === 0 && this.phase === 'race' ? input : this.pilots[i]!.update(dt, kart, karts));
      const next = this.laps[i]! * this.track.length;
      if (before < next && kart.progress >= next) this.crossLine(i, this.time - (dt * (kart.progress - next)) / Math.max(1e-6, kart.progress - before));
    }
    // Two phones never agree on who hit whom: karts of people elsewhere go through each other, and each has the cars and crates for itself.
    const near = live ? 1 : field;
    for (let i = 0; i < near; i++) for (let k = i + 1; k < near; k++) collide(karts[i]!, karts[k]!);
    this.pranks.step(dt, karts, near);
    this.quay.step(dt, karts, near);
  }

  private slipstream(i: number): number {
    const me = this.karts[i]!;
    let tow = 0;
    for (let k = 0; k < this.field; k++) {
      if (k === i || this.karts[k]!.absent) continue;
      const other = this.karts[k]!;
      const gap = this.track.between(me.place.s, other.place.s);
      if (gap < 1.2 || gap > 9 || Math.abs(other.place.lat - me.place.lat) > 1) continue;
      tow = Math.max(tow, 1 - (gap - 1.2) / 7.8);
    }
    return tow;
  }

  private crossLine(i: number, at: number): void {
    const lap = this.laps[i]!;
    this.laps[i] = lap + 1;
    const { laps } = this.rules;
    if (lap > 0) {
      const time = at - this.lapStart[i]!;
      const record = time < this.fastest[i]!;
      if (record) this.fastest[i] = time;
      if (i === 0) {
        this.lastLap = time;
        this.best = this.fastest[0]!;
        this.onEvent(record && lap > 1 ? 'best' : 'lap');
      }
    }
    // The first lap also counts the way from the grid.
    this.lapStart[i] = lap === 0 ? 0 : at;
    if (i === 0) this.lapTime = this.time - this.lapStart[0]!;
    if (laps === 0) return;
    if (lap === laps && !this.results.some((r) => r.kart === i)) {
      this.results.push({ kart: i, time: at, best: this.fastest[i]! });
      if (i === 0) this.finish();
    } else if (i === 0 && lap === laps - 1 && laps > 1) this.onEvent('last');
  }

  /** Somebody elsewhere came over the line. */
  arrive(i: number, time: number, best: number): void {
    if (this.results.some((r) => r.kart === i)) return;
    this.results.push({ kart: i, time, best });
    this.results.sort((a, b) => a.time - b.time);
  }

  /** The others keep the order they are in; what they still have to drive is added at their own average. */
  private finish(): void {
    // People elsewhere tell themselves when they are there.
    if (!this.rules.live) for (const i of [...this.rank()]) {
      if (this.results.some((r) => r.kart === i)) continue;
      const total = this.rules.laps * this.track.length;
      this.results.push({ kart: i, time: (this.time * total) / Math.max(1, this.karts[i]!.progress), best: this.fastest[i]! });
    }
    this.results.sort((a, b) => a.time - b.time);
    this.phase = 'done';
    this.onEvent('finish');
  }
}
