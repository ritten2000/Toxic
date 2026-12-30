import { formatTime } from '../physics/LapTiming.ts';
import type { LiveryId } from '../cars/Liveries.ts';
import { worldNoise } from '../core/Noise.ts';
import type { TrackCondition } from '../physics/TrackSurface.ts';
import { FULL_TUNE, type CarTune, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import type { SpaSpline } from '../track/SpaSpline.ts';
import { bestCompound } from '../physics/Tyres.ts';
import { Field, LEVELS, type KnownDriver, type Level, type Opponent, type Racer } from './Opponents.ts';
import { DRAG } from '../track/DragStrip.ts';
import { formatDistance } from './DistanceLog.ts';
import type { RaceWeather } from './Records.ts';

export const RACE_LAPS = [3, 5, 10, 20] as const;
export type RaceLaps = (typeof RACE_LAPS)[number];

export const OPPONENTS = [0, 3, 6, 12] as const;
export type OpponentCount = (typeof OPPONENTS)[number];

/** A fixed distance; the last car goes out every so often; or as far as possible in a fixed time; or a few short runs side by side. */
export type Format = 'race' | 'knockout' | 'endurance' | 'drag';
export const FORMATS: readonly { readonly id: Format; readonly label: string }[] = [{ id: 'race', label: 'Laps' }, { id: 'knockout', label: 'Knockout' }, { id: 'endurance', label: 'Endurance' }];
/** Cars at the start of a knockout race, yourself included. */
export const KNOCKOUT_CARS = [6, 8, 10] as const;
/** Seconds between two knockouts. */
export const KNOCKOUT_STEPS = [30, 45, 60, 90] as const;
/** Extra seconds before the first car goes, so the start can sort itself out. */
export const KNOCKOUT_GRACE = 30;
/** Minutes of an endurance race. */
export const ENDURANCE_MINUTES = [5, 10, 20, 30, 60] as const;
/** Seconds of a usual racing lap, to estimate how many laps fit in a race against the clock. */
const USUAL_LAP = 110;

/** From this distance on every driver must come in for tyres at least once. */
export const STOP_FROM_LAPS = 20;
/** Seconds added to the race time of a driver who did not make the compulsory stop; a stop costs about 25. */
export const STOP_PENALTY = 60;
/** A free drive lasts until the driver ends it, so its length only has to be out of reach. */
const FREE_LAPS = 60;

/** Seconds of qualifying. A lap that is under way when the clock runs out still counts. */
export const QUALIFYING_TIME = 300;
/** Distance between two time marks used for the gaps, metres. */
const MARK = 50;
const LIGHT_STEP = 0.85;
/** Runs to win in a drag race, seconds between the finish of a run and the next, and what it costs to press the gas before the lights go out. */
export const DRAG_WINS = 2;
const DRAG_REST = 3;
const TOO_EARLY = 0.7;

export interface RaceSettings {
  /** Free drive: the same start, no fixed distance, and no result. */
  readonly free: boolean;
  readonly opponents: number;
  readonly laps: number;
  readonly format: Format;
  readonly knockoutCars: (typeof KNOCKOUT_CARS)[number];
  readonly knockoutStep: (typeof KNOCKOUT_STEPS)[number];
  readonly minutes: (typeof ENDURANCE_MINUTES)[number];
  readonly qualifying: boolean;
  readonly weather: RaceWeather;
  readonly level: Level;
  /** Speed of the opponents as a part of the grip limit, in place of the level. */
  readonly pace?: number;
  /** What the opponents drive, when it is not the full car. */
  readonly tune?: Readonly<CarTune>;
  /** The opponents by name, the fastest first; without it they are drawn by lot. */
  readonly rivals?: readonly LiveryId[];
  readonly size?: number;
  /** Real people who take the places of the opponents, the fastest first. */
  readonly friends?: readonly KnownDriver[];
}

export const RACE_DEFAULTS: RaceSettings = {
  free: false, opponents: 3, laps: 5, qualifying: true, weather: 'dry', level: 'relaxed', format: 'race', knockoutCars: 8, knockoutStep: 45, minutes: 10,
};

/** Name under which the results of this kind of race are kept. */
export function recordKind(s: RaceSettings): number | string {
  return s.format === 'knockout' ? `knockout${s.knockoutCars}` : s.laps;
}

export type Phase = 'idle' | 'qualifying' | 'grid' | 'racing' | 'finished';

/** One line of the classification. */
export class Entry {
  readonly livery: LiveryId;
  /** Null for the player. */
  readonly car: Opponent | null;
  readonly racer: Racer;
  grid = 0;
  position = 0;
  qualifying = Infinity;
  bestLap = 0;
  lastLap = 0;
  /** Race time at the flag, 0 while still driving. */
  finish = 0;
  /** Seconds added for a missed compulsory stop. */
  penalty = 0;
  /** Race time at which this car was knocked out, 0 while it is in. */
  out = 0;
  /** Metres at the end of an endurance race, 0 before. */
  metres = 0;
  /** Laps completed. */
  laps = 0;
  /** Runs won in a drag race, and the fastest one in seconds, 0 without one. */
  wins = 0;
  run = 0;
  private lapStart = 0;
  private marks = new Float32Array(0);
  private lastMark = -1;

  constructor(livery: LiveryId, racer: Racer, car: Opponent | null) {
    this.livery = livery;
    this.racer = racer;
    this.car = car;
  }

  /** Empty for the player. */
  get name(): string {
    return this.car?.name ?? '';
  }

  reset(metres: number): void {
    this.bestLap = this.lastLap = this.finish = this.penalty = this.laps = this.lapStart = this.out = this.metres = 0;
    this.marks = new Float32Array(Math.ceil(metres / MARK) + 4);
    this.lastMark = -1;
  }

  /** Follows the car through one step. True when it completed a lap. */
  track(before: number, time: number, dt: number, lap: number): boolean {
    const now = this.racer.total;
    if (now <= before) return false;
    const at = (metres: number): number => time - dt * ((now - metres) / (now - before));
    for (let m = this.lastMark + 1; m * MARK <= now && m < this.marks.length; m++) {
      this.marks[m] = at(m * MARK);
      this.lastMark = m;
    }
    const line = (this.laps + 1) * lap;
    if (now < line) return false;
    this.laps++;
    const crossed = at(line);
    const lapTime = crossed - this.lapStart;
    this.lastLap = lapTime;
    if (this.bestLap === 0 || lapTime < this.bestLap) this.bestLap = lapTime;
    this.lapStart = crossed;
    return true;
  }

  get crossed(): number {
    return this.lapStart;
  }

  /** Race time at which this car passed a point, or -1 when it is not there yet. */
  timeAt(metres: number): number {
    if (metres < 0) return -1;
    const f = metres / MARK;
    const m = Math.floor(f);
    if (m + 1 > this.lastMark) return -1;
    return this.marks[m]! + (this.marks[m + 1]! - this.marks[m]!) * (f - m);
  }
}

/** A place on the starting grid; two cars share a row. */
export interface GridSlot {
  readonly position: number;
  readonly row: number;
  readonly player: boolean;
  readonly livery: LiveryId;
  /** Empty for the player. */
  readonly name: string;
  readonly time: string;
}

export interface ResultLine {
  readonly position: number;
  readonly livery: LiveryId;
  /** Empty for the player. */
  readonly name: string;
  readonly player: boolean;
  /** Total time of the winner, or the gap to them. */
  readonly time: string;
  readonly bestLap: number;
  readonly stops: number;
  readonly grid: number;
  readonly penalty: number;
}

export interface WeekendEvents {
  message(text: string, tone: 'warn' | 'good' | 'info', seconds: number): void;
  /** Qualifying is over: show the order; `toGrid` goes on from there. */
  standings(): void;
  /** Puts the player's car on track: at rest on the grid, or rolling into a qualifying lap. */
  place(s: number, lat: number, speed: number): void;
  phase(phase: Phase): void;
}

/** Qualifying, grid, lights, race and classification. Pure logic: it draws nothing and knows no DOM. */
export class RaceWeekend {
  phase: Phase = 'idle';
  settings: RaceSettings = { ...RACE_DEFAULTS, free: true, opponents: 0, qualifying: false };
  readonly field: Field;
  /** Sorted by position. */
  readonly order: Entry[] = [];
  /** Race clock, or what is left of qualifying. */
  time = 0;
  /** Red lights that are on, 0..5. */
  lights = 0;
  stops = 0;
  player: Entry | null = null;
  /** True once the autopilot took part: such a result is not kept. */
  assisted = false;

  private readonly spline: SpaSpline;
  private readonly events: WeekendEvents;
  private readonly racer: Racer = { s: 0, lat: 0, v: 0, total: 0, pitting: false };
  private readonly before: number[] = [];
  private road: TrackCondition = { wetness: 0, puddles: 0, dryLine: 0 };
  private gridTime = 0;
  private hold = 0;
  private races = 0;
  private flag = false;
  /** Race time of the next knockout. */
  private knockoutAt = Infinity;
  /** Seconds since somebody finished the run of a drag race, and seconds the player is held for pressing too early. */
  private rest = 0;
  private held = 0;
  /** The player pressed the gas in this run. */
  private launched = false;
  private sortTimer = 0;
  private contactTimer = 0;

  constructor(spline: SpaSpline, events: WeekendEvents) {
    this.spline = spline;
    this.events = events;
    this.field = new Field(spline);
  }

  get active(): boolean {
    return this.phase !== 'idle';
  }

  /** Opponents are on track. */
  get raceOn(): boolean {
    return this.phase === 'grid' || this.phase === 'racing' || this.phase === 'finished';
  }

  /** The camera shows the grid; the start lights wait. */
  get touring(): boolean {
    return this.phase === 'grid' && this.gridTime < 0;
  }

  /** Seconds until the start procedure, while the camera shows the grid. */
  get tourLeft(): number {
    return Math.max(0, -this.gridTime);
  }

  /** Puts so many seconds before the start procedure; 0 ends the tour at once. */
  tour(seconds: number): void {
    if (this.phase === 'grid') this.gridTime = -seconds;
  }

  /** The car must not move before the lights go out. */
  get locked(): boolean {
    return this.phase === 'grid' || (this.phase === 'racing' && this.time < this.held);
  }

  /** Which run of a drag race this is, from 1. */
  get runNumber(): number {
    return this.order.reduce((n, e) => n + e.wins, 1);
  }

  /** Driving without a fixed distance or a result. */
  get free(): boolean {
    return this.active && this.settings.free;
  }

  /** Other cars are on track. */
  get traffic(): boolean {
    return this.raceOn && this.field.all.length > 0;
  }

  get format(): Format {
    return this.settings.free ? 'race' : this.settings.format;
  }

  /** Seconds a race against the clock can last. */
  private get duration(): number {
    return this.format === 'endurance' ? this.settings.minutes * 60 : KNOCKOUT_GRACE + this.settings.knockoutStep * (this.settings.knockoutCars - 1);
  }

  /** Seconds to the next knockout or to the end of an endurance race; Infinity when there is no clock. */
  get countdown(): number {
    if (this.format === 'race' || this.format === 'drag') return Infinity;
    return Math.max(0, (this.format === 'endurance' ? this.duration : this.knockoutAt) - this.time);
  }

  /** Cars that are still in the race. */
  get remaining(): number {
    let n = 0;
    for (const e of this.order) if (e.out === 0) n++;
    return n;
  }

  /** The player is the one who would be knocked out now. */
  get inDanger(): boolean {
    return this.format === 'knockout' && this.phase === 'racing' && this.player !== null && this.player.position === this.remaining;
  }

  get laps(): number {
    if (this.settings.free) return FREE_LAPS;
    if (this.format === 'drag') return 1;
    return this.format === 'race' ? this.settings.laps : Math.ceil(this.duration / USUAL_LAP);
  }

  get lapsLeft(): number {
    if (this.phase !== 'racing' || !this.player || this.settings.free) return Infinity;
    if (this.format === 'drag') return 0;
    return this.format === 'race' ? this.laps - this.player.laps - 1 : Math.floor((this.duration - this.time) / USUAL_LAP);
  }

  /** Stops every driver has to make in this race. */
  get stopsNeeded(): number {
    return !this.settings.free && this.format === 'race' && this.settings.laps >= STOP_FROM_LAPS ? 1 : 0;
  }

  /** The player still has to come in. */
  get stopDue(): boolean {
    return this.phase === 'racing' && this.stops < this.stopsNeeded;
  }

  start(settings: RaceSettings, livery: LiveryId, liveries: readonly LiveryId[], road: TrackCondition): void {
    this.settings = settings;
    this.assisted = false;
    this.races++;
    const rivals = liveries.filter((id) => id !== livery);
    // A fixed shuffle per race: every weekend has another favourite.
    const key = (id: LiveryId): number => worldNoise.hash(liveries.indexOf(id) * 17 + this.races * 101);
    rivals.sort((a, b) => key(a) - key(b));
    const drag = this.format === 'drag';
    this.field.drsToFollow = !drag;
    this.field.tune = settings.tune ?? FULL_TUNE;
    this.field.size = settings.size ?? 1;
    this.field.build(settings.rivals ?? rivals.slice(0, this.format === 'knockout' ? settings.knockoutCars - 1 : settings.opponents), settings.pace ?? LEVELS[settings.level].pace, settings.friends);
    this.player = new Entry(livery, this.racer, null);
    this.order.length = 0;
    this.order.push(this.player, ...this.field.cars.map((car) => new Entry(car.livery, car, car)));
    if (!drag) {
      const times = this.field.qualify(road);
      for (const e of this.order) if (e.car) e.qualifying = times[e.car.index]!;
    }
    if (drag || settings.free || !settings.qualifying) {
      this.toGrid(road);
      return;
    }
    this.time = QUALIFYING_TIME;
    this.setPhase('qualifying');
    this.rank((a, b) => a.qualifying - b.qualifying);
    const s = this.spline.length - 700;
    this.events.place(s, NaN, 62);
    this.events.message('Qualifying: set a flying lap', 'info', 6);
  }

  quit(): void {
    this.field.stop();
    this.field.clear();
    this.order.length = 0;
    this.player = null;
    this.lights = 0;
    this.setPhase('idle');
  }

  /** The player finished a timed lap in qualifying. */
  qualified(time: number, valid: boolean): void {
    if (this.phase !== 'qualifying' || !this.player) return;
    if (valid && time < this.player.qualifying) this.player.qualifying = time;
    this.rank((a, b) => a.qualifying - b.qualifying);
    if (this.time <= 0) {
      this.events.standings();
      return;
    }
    if (valid) this.events.message(`P${this.player.position} on the grid`, this.player.position <= 3 ? 'good' : 'info', 6);
    else this.events.message('Lap deleted: track limits', 'warn', 5);
  }

  /** The grid as it stands in qualifying, best time first. */
  grid(): GridSlot[] {
    return this.order.map((e, i) => ({
      position: i + 1, row: Math.floor(i / 2) + 1, player: e.car === null, livery: e.livery, name: e.name, time: Number.isFinite(e.qualifying) ? formatTime(e.qualifying) : 'No time',
    }));
  }

  /** Ends qualifying and lines everybody up. Without a time you start last. */
  toGrid(road: TrackCondition): void {
    const player = this.player;
    if (!player) return;
    const drag = this.format === 'drag';
    if (!drag) this.rank((a, b) => a.qualifying - b.qualifying);
    // Every run on the other side of the road.
    const swap = drag && this.runNumber % 2 === 0;
    for (const car of this.field.all) this.field.setPresent(car, true);
    this.field.laps = this.laps;
    this.field.minStops = this.stopsNeeded;
    this.field.stop();
    // Against the clock the fastest may well get further than the estimate.
    const metres = this.laps * (this.format === 'race' ? 1 : 1.4) * this.spline.length;
    this.order.forEach((e, i) => {
      e.grid = i + 1;
      e.reset(metres);
      const s = drag ? DRAG.start : -14 - i * 8;
      const lat = drag ? ((e === player) !== swap ? DRAG.lane : -DRAG.lane) : i % 2 === 0 ? 2.5 : -2.5;
      if (e.car) {
        this.field.place(e.car, s, lat);
        e.car.compound = bestCompound(road.wetness, road.dryLine, this.laps);
        if (drag) {
          e.car.total = 0;
          e.car.lane = lat;
          e.car.reaction = 0.18 + 0.24 * worldNoise.hash(this.races * 31 + this.runNumber * 7);
        }
      } else {
        this.events.place(this.spline.wrap(s), lat, 0);
        this.racer.s = this.spline.wrap(s);
        this.racer.lat = lat;
        this.racer.v = 0;
        this.racer.total = drag ? 0 : s;
      }
    });
    this.flag = false;
    if (drag) this.rank(this.byRace);
    this.knockoutAt = this.format === 'knockout' ? KNOCKOUT_GRACE + this.settings.knockoutStep : Infinity;
    this.stops = 0;
    this.time = 0;
    this.lights = 0;
    this.gridTime = 0;
    this.hold = 0.7 + 1.5 * worldNoise.hash(this.races * 53 + 11);
    this.rest = this.held = 0;
    this.launched = false;
    this.setPhase('grid');
    if (drag) this.events.message(this.runNumber === 1 ? 'Press the gas when the lights go out, not before' : `Run ${this.runNumber}`, 'info', 6);
    else if (this.format === 'knockout') this.events.message(`Last car out every ${this.settings.knockoutStep} seconds`, 'info', 5);
    else if (this.format === 'endurance') this.events.message(`As far as you can in ${this.settings.minutes} minutes`, 'info', 5);
    else if (this.stopsNeeded > 0) this.events.message('One pit stop is compulsory', 'info', 5);
    else if (this.order.length > 1) this.events.message(`You start P${player.grid}, row ${Math.ceil(player.grid / 2)}`, 'info', 4);
  }

  /** Runs at the physics rate, right after the player's car has moved. */
  update(dt: number, car: VehiclePhysics, road: TrackCondition): void {
    if (this.phase === 'idle' || !this.player) return;
    if (this.phase === 'qualifying') {
      const before = this.time;
      this.time = Math.max(0, this.time - dt);
      if (before > 0 && this.time === 0) this.events.message('Time is up: finish this lap', 'info', 6);
      return;
    }
    if (this.phase === 'grid') {
      this.gridTime += dt;
      const t = this.gridTime - 1.4;
      this.lights = Math.max(0, Math.min(5, Math.ceil(t / LIGHT_STEP)));
      this.field.step(dt, road, this.racer);
      if (t < 4 * LIGHT_STEP + this.hold + 0.3) return;
      this.lights = 0;
      this.field.release();
      this.setPhase('racing');
      this.time = 0;
      if (this.format === 'drag' && car.throttle > 0.1) {
        this.held = TOO_EARLY;
        this.launched = true;
        this.events.message('Too early!', 'warn', 2.5);
      } else this.events.message('Go', 'good', 1.6);
      return;
    }

    const p = this.racer;
    const f = car.frame;
    const sin = Math.sin(car.pose.yaw);
    const cos = Math.cos(car.pose.yaw);
    this.before.length = this.order.length;
    for (let i = 0; i < this.order.length; i++) this.before[i] = this.order[i]!.racer.total;
    p.total += this.spline.delta(p.s, car.projection.s);
    p.s = car.projection.s;
    p.lat = car.projection.lat;
    p.v = car.u * (sin * f.tx + cos * f.tz) - car.w * (-sin * f.tz + cos * f.tx);
    p.pitting = car.inPitLane;
    this.field.step(dt, road, p);
    this.road = road;
    this.contactTimer = Math.max(0, this.contactTimer - dt);
    if (this.field.collide(car) > 5 && this.contactTimer === 0) {
      this.contactTimer = 4;
      this.events.message('Contact', 'warn', 1.5);
    }
    const tow = this.field.playerTow(p);
    car.slipstream += (tow - car.slipstream) * (1 - Math.exp(-dt * 4));

    this.time += dt;
    if (this.format === 'drag') {
      this.stepRun(dt, car);
      return;
    }
    const lap = this.spline.length;
    let done: Entry | null = null;
    for (let i = 0; i < this.order.length; i++) {
      const e = this.order[i]!;
      if (e.finish > 0 || e.out > 0 || !e.track(this.before[i]!, this.time, dt, lap)) continue;
      if (this.format !== 'race') continue;
      // Everyone finishes the lap they are on once the winner is home.
      if (e.laps >= this.laps || this.flag) {
        e.finish = e.crossed;
        if ((e.car ? e.car.stops : this.stops) < this.stopsNeeded) e.penalty = STOP_PENALTY;
        this.flag = true;
        if (e === this.player) done = e;
      } else if (e === this.player && e.laps === this.laps - 1) {
        this.events.message('Last lap', 'info', 5);
      }
    }
    if (this.format === 'knockout' && this.time >= this.knockoutAt) done = this.knockOut();
    if (this.format === 'endurance' && !this.flag && this.time >= this.duration) {
      this.flag = true;
      for (const e of this.order) {
        e.finish = this.duration;
        e.metres = Math.max(0, e.racer.total);
      }
      done = this.player;
    }
    this.sortTimer -= dt;
    if (this.sortTimer <= 0 || done) {
      this.sortTimer = 0.1;
      this.rank(this.byRace);
    }
    if (done && this.phase === 'racing') {
      this.setPhase('finished');
      if (this.format === 'knockout') this.events.message(done.out > 0 ? `You are out: P${done.position}` : 'Last one standing: you win!', done.out > 0 ? 'warn' : 'good', 8);
      else if (this.format === 'endurance') this.events.message(`Time: ${formatDistance(done.metres)}`, 'good', 8);
      else if (done.penalty > 0) this.events.message(`No pit stop: ${STOP_PENALTY} s added, P${done.position}`, 'warn', 8);
      else if (this.order.length === 1) this.events.message('Finished', 'good', 8);
      else this.events.message(done.position === 1 ? 'You win!' : `You finish P${done.position}`, done.position <= 3 ? 'good' : 'info', 8);
    }
  }

  /** A run of the drag race: who is first over the line, and then the next one. */
  private stepRun(dt: number, car: VehiclePhysics): void {
    if (this.phase !== 'racing') return;
    if (!this.launched && car.throttle > 0.1) {
      this.launched = true;
      this.events.message(`Reaction ${this.time.toFixed(2)} s`, this.time < 0.35 ? 'good' : 'info', 2.5);
    }
    for (let i = 0; i < this.order.length; i++) {
      const e = this.order[i]!;
      if (e.finish > 0 || !e.track(this.before[i]!, this.time, dt, DRAG.metres)) continue;
      e.finish = e.crossed;
      if (e.run === 0 || e.finish < e.run) e.run = e.finish;
    }
    if (this.rest === 0) {
      let first: Entry | null = null;
      for (const e of this.order) if (e.finish > 0 && (!first || e.finish < first.finish)) first = e;
      if (first) {
        first.wins++;
        this.rest = dt;
        const mine = first === this.player;
        this.events.message(mine ? `You win this run: ${first.finish.toFixed(2)} s` : `${first.name} wins this run: ${first.finish.toFixed(2)} s`, mine ? 'good' : 'info', DRAG_REST);
      }
      this.rank(this.byRace);
      return;
    }
    this.rest += dt;
    const decided = this.order.some((e) => e.wins >= DRAG_WINS);
    // The last run also ends when the second one never arrives.
    if (this.rest < DRAG_REST) return;
    if (!decided) {
      this.toGrid(this.road);
      return;
    }
    this.flag = true;
    this.rank(this.byRace);
    this.setPhase('finished');
    this.events.message(this.player!.position === 1 ? 'You win the drag race!' : `${this.order[0]!.name} wins the drag race`, this.player!.position === 1 ? 'good' : 'info', 8);
  }

  /** Takes the last car out. Returns the player when that ends their race: out, or the only one left. */
  private knockOut(): Entry | null {
    this.rank(this.byRace);
    this.knockoutAt += this.settings.knockoutStep;
    const last = this.order[this.remaining - 1]!;
    last.out = this.time;
    if (last.car) this.field.setPresent(last.car, false);
    const left = this.remaining;
    if (left <= 1) this.knockoutAt = Infinity;
    if (last === this.player || !this.player) return last;
    if (this.player.out > 0) return null;
    if (left === 1) {
      this.player.finish = this.time;
      return this.player;
    }
    this.events.message(`${last.name} is out, ${left} left`, 'info', 3.5);
    return null;
  }

  /** Insertion sort: the order hardly changes between two calls, and nothing is allocated. */
  private rank(compare: (a: Entry, b: Entry) => number): void {
    const o = this.order;
    for (let i = 1; i < o.length; i++) {
      const e = o[i]!;
      let j = i - 1;
      while (j >= 0 && compare(o[j]!, e) > 0) {
        o[j + 1] = o[j]!;
        j--;
      }
      o[j + 1] = e;
    }
    for (let i = 0; i < o.length; i++) o[i]!.position = i + 1;
  }

  /** Laps a car will have when it takes the flag. */
  private lapsAtFlag(e: Entry): number {
    if (e.finish > 0) return e.laps;
    return this.flag ? Math.min(this.laps, e.laps + 1) : this.laps;
  }

  /** Race time including penalties; for a car still on track the time it is heading for. */
  private total(e: Entry): number {
    const race = this.laps * this.spline.length;
    return (e.finish || this.time + (race - e.racer.total) / Math.max(35, e.racer.total / Math.max(1, this.time))) + e.penalty;
  }

  private readonly byRace = (a: Entry, b: Entry): number => {
    if (a.out !== b.out) return a.out === 0 ? -1 : b.out === 0 ? 1 : b.out - a.out;
    if (this.format === 'drag') return this.flag ? b.wins - a.wins : a.finish > 0 && b.finish > 0 ? a.finish - b.finish : b.racer.total - a.racer.total;
    if (this.format !== 'race') return a.metres > 0 || b.metres > 0 ? b.metres - a.metres : b.racer.total - a.racer.total;
    if (a.finish === 0 && b.finish === 0) return b.racer.total - a.racer.total;
    const laps = this.lapsAtFlag(b) - this.lapsAtFlag(a);
    if (laps !== 0) return laps;
    if ((a.finish > 0 && b.finish > 0) || a.penalty + b.penalty > 0) return this.total(a) - this.total(b);
    return a.finish > 0 ? -1 : 1;
  };

  /** Seconds between two cars, positive when `a` is ahead of `b`. */
  gap(a: Entry, b: Entry): number {
    const back = a.racer.total >= b.racer.total ? b : a;
    const front = back === b ? a : b;
    const passed = front.timeAt(back.racer.total);
    const seconds = passed < 0 ? (front.racer.total - back.racer.total) / Math.max(20, back.racer.v) : Math.max(0, this.time - passed);
    return front === a ? seconds : -seconds;
  }

  results(): ResultLine[] {
    const winner = this.order[0];
    if (!winner) return [];
    const reference = this.total(winner);
    const { format } = this;
    return this.order.map((e) => {
      const behind = this.lapsAtFlag(winner) - this.lapsAtFlag(e);
      const gap = Math.max(0, this.total(e) - reference);
      return {
        position: e.position, livery: e.livery, name: e.name, player: e.car === null, bestLap: format === 'drag' ? e.run : e.bestLap, grid: e.grid, penalty: e.penalty,
        stops: e.car ? e.car.stops : this.stops,
        time: format === 'drag' ? `${e.wins}` : format === 'endurance' ? formatDistance(e.metres) : format === 'knockout' ? (e.out > 0 ? `Out at ${clock(e.out)}` : this.remaining === 1 ? 'Winner' : 'Still in') : e === winner ? raceTime(reference) : behind > 0 ? `+${behind} lap${behind > 1 ? 's' : ''}` : `+${gap.toFixed(1)}`,
      };
    });
  }

  private setPhase(phase: Phase): void {
    this.phase = phase;
    this.events.phase(phase);
  }
}

/** Whole seconds as minutes and seconds. */
export function clock(t: number): string {
  const s = Math.ceil(t - 0.01);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function raceTime(t: number): string {
  const s = Math.floor(t);
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return `${h > 0 ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}.${String(Math.floor((t - s) * 10))}`;
}
