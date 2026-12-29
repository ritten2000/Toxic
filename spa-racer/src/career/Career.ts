import { formatTime } from '../physics/LapTiming.ts';
import { FULL_TUNE, type CarTune, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { RACE_DEFAULTS, type RaceSettings } from '../race/RaceWeekend.ts';

const STORAGE_KEY = 'spa-racer.career.v1';
/** Marks a backup code, with the version of what is in it. */
const CODE_MARK = 'SB1.';

export type PartId = 'engine' | 'gearbox' | 'body';
/** Parts that wear or break, and the price of repairing one per cent of the smallest car. */
export const PARTS: Readonly<Record<PartId, { readonly label: string; readonly price: number }>> = {
  engine: { label: 'Engine', price: 14 },
  gearbox: { label: 'Gearbox', price: 11 },
  body: { label: 'Bodywork', price: 12 },
};
export const PART_IDS = Object.keys(PARTS) as PartId[];

export type UpgradeId = 'power' | 'traction' | 'brakes' | 'grip';
/** Share of the best car in its class at each step. */
export const UPGRADES: Readonly<Record<UpgradeId, { readonly label: string; readonly gain: string; readonly steps: readonly [number, number, number, number] }>> = {
  power: { label: 'Engine', gain: 'Top speed', steps: [0.88, 0.92, 0.96, 1] },
  traction: { label: 'Drivetrain', gain: 'Acceleration', steps: [0.82, 0.88, 0.94, 1] },
  brakes: { label: 'Brakes', gain: 'Braking', steps: [0.84, 0.9, 0.95, 1] },
  grip: { label: 'Suspension', gain: 'Grip', steps: [0.955, 0.97, 0.985, 1] },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
/** For the smallest car. */
const UPGRADE_PRICES = [700, 1800, 4000] as const;

/** Wear per kilometre at full throttle, per gear change, and per m/s of a hit above the harmless ones. */
const WEAR = { engine: 0.0042, shift: 0.0003, hit: 0.012, harmless: 1.5, worstHit: 0.2 } as const;
/** What a part that is used up costs in performance. */
const WORN = { power: 0.18, drive: 0.22, downforce: 0.16, drag: 0.14 } as const;

export type EventKind = 'race' | 'duel' | 'knockout' | 'endurance' | 'time' | 'speed';
export const KINDS: Readonly<Record<EventKind, string>> = {
  race: 'Race', duel: 'Duel', knockout: 'Knockout', endurance: 'Endurance', time: 'Time attack', speed: 'Speed run',
};

export interface CareerEvent {
  readonly id: string;
  readonly kind: EventKind;
  readonly settings: Partial<RaceSettings>;
  /** Gold, silver and bronze: lap time in seconds or speed in km/h. Races go by position. */
  readonly targets?: readonly [number, number, number];
}

/** What is driven in a series, compared with the car of the other race modes. */
export interface CarClass {
  readonly name: string;
  readonly note: string;
  /** Outer size. */
  readonly size: number;
  readonly tune: Readonly<CarTune>;
}

export interface Series {
  readonly name: string;
  readonly car: CarClass;
  /** Stars that open this series. */
  readonly stars: number;
  /** Speed of the opponents as a part of the grip limit. */
  readonly pace: number;
  /** Money for gold. */
  readonly prize: number;
  readonly events: readonly CareerEvent[];
}

export const SERIES: readonly Series[] = [
  {
    name: 'Rookie',
    car: { name: 'Formula Rookie', note: '380 hp', size: 0.9, tune: { power: 0.46, drive: 0.62, brake: 0.75, grip: 0.95, downforce: 0.72, drag: 0.76, gears: 0.8 } },
    stars: 0, pace: 0.82, prize: 1200, events: [
      { id: 'r1', kind: 'race', settings: { laps: 2, opponents: 3 } },
      { id: 'r2', kind: 'duel', settings: { laps: 2, opponents: 1 } },
      { id: 'r3', kind: 'speed', settings: { laps: 1, opponents: 0 }, targets: [284, 276, 264] },
      { id: 'r4', kind: 'knockout', settings: { knockoutCars: 6, knockoutStep: 30 } },
      { id: 'r5', kind: 'time', settings: { laps: 3, opponents: 0 }, targets: [143, 149, 160] },
      { id: 'r6', kind: 'race', settings: { laps: 3, opponents: 6 } },
    ],
  },
  {
    name: 'Challenger',
    car: { name: 'Formula Challenger', note: '620 hp', size: 0.95, tune: { power: 0.67, drive: 0.8, brake: 0.88, grip: 0.98, downforce: 0.87, drag: 0.87, gears: 0.9 } },
    stars: 8, pace: 0.87, prize: 2200, events: [
      { id: 'c1', kind: 'race', settings: { laps: 3, opponents: 6 } },
      { id: 'c2', kind: 'duel', settings: { laps: 3, opponents: 1, weather: 'drizzle' } },
      { id: 'c3', kind: 'knockout', settings: { knockoutCars: 8, knockoutStep: 45 } },
      { id: 'c4', kind: 'time', settings: { laps: 3, opponents: 0 }, targets: [129, 134, 142] },
      { id: 'c5', kind: 'endurance', settings: { minutes: 5, opponents: 6 } },
      { id: 'c6', kind: 'race', settings: { laps: 5, opponents: 6, weather: 'changeable' } },
    ],
  },
  {
    name: 'Master',
    car: { name: 'Formula Master', note: '1,100 hp', size: 1, tune: FULL_TUNE },
    stars: 20, pace: 0.92, prize: 4000, events: [
      { id: 'm1', kind: 'race', settings: { laps: 5, opponents: 12 } },
      { id: 'm2', kind: 'duel', settings: { laps: 3, opponents: 1 } },
      { id: 'm3', kind: 'speed', settings: { laps: 1, opponents: 0 }, targets: [354, 347, 338] },
      { id: 'm4', kind: 'knockout', settings: { knockoutCars: 10, knockoutStep: 45 } },
      { id: 'm5', kind: 'time', settings: { laps: 3, opponents: 0 }, targets: [116, 120, 127] },
      { id: 'm6', kind: 'endurance', settings: { minutes: 10, opponents: 12, weather: 'changeable' } },
    ],
  },
];

/** 1 gold, 2 silver, 3 bronze, 0 none. */
export type Medal = 0 | 1 | 2 | 3;
export const MEDALS = ['No medal', 'Gold', 'Silver', 'Bronze'] as const;
/** Share of the prize per medal; without one there is a little for taking part. */
const SHARE = [0.2, 1, 0.65, 0.45] as const;
/** Share for a medal that you already had. */
const AGAIN = 0.4;
/** Extra for a drive without hits and without leaving the road with four wheels. */
const CLEAN = 0.25;
/** The opponents follow your results: how much faster or slower they get at most. */
const FORM = { limit: 0.06, won: 0.012, lost: -0.015 } as const;

export interface CarState {
  /** 1 as new .. 0 used up. */
  condition: Record<PartId, number>;
  upgrades: Record<UpgradeId, number>;
}

export interface CareerState {
  money: number;
  /** One car for each series. */
  cars: CarState[];
  medals: Record<string, Medal>;
  form: number;
}

/** What one event brought. */
export interface Outcome {
  readonly medal: Medal;
  readonly prize: number;
  readonly bonus: number;
  /** Name of the series that this result opened. */
  readonly opened: string | null;
}

function fresh(): CareerState {
  return {
    money: 500,
    cars: SERIES.map(() => ({ condition: { engine: 1, gearbox: 1, body: 1 }, upgrades: { power: 0, traction: 0, brakes: 0, grip: 0 } })),
    medals: {}, form: 0,
  };
}

const within = (v: unknown, low: number, high: number, otherwise: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : otherwise);

/** Keeps what is usable of saved or pasted data. */
function read(data: unknown): CareerState | null {
  if (typeof data !== 'object' || data === null) return null;
  const from = data as Partial<Record<keyof CareerState, unknown>>;
  if (typeof from.money !== 'number') return null;
  const state = fresh();
  const part = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  state.money = Math.round(within(from.money, 0, 1e9, 0));
  state.form = within(from.form, -FORM.limit, FORM.limit, 0);
  state.cars.forEach((car, i) => {
    // The first version had one car for everything.
    const saved = Array.isArray(from.cars) ? part(from.cars[i]) : part(data);
    for (const id of PART_IDS) car.condition[id] = within(part(saved.condition)[id], 0, 1, 1);
    for (const id of UPGRADE_IDS) car.upgrades[id] = Math.round(within(part(saved.upgrades)[id], 0, 3, 0));
  });
  const medals = part(from.medals);
  for (const { events } of SERIES) {
    for (const { id } of events) {
      const medal = medals[id];
      if (medal === 1 || medal === 2 || medal === 3) state.medals[id] = medal;
    }
  }
  return state;
}

export const money = (n: number): string => `${Math.round(n).toLocaleString('en')} cr`;

/** The career: events that earn money and stars, and a car that wears, is repaired and gets better. Kept on this device. */
export class Career {
  state: CareerState = fresh();
  event: CareerEvent = SERIES[0]!.events[0]!;
  /** Series of the car in the workshop. */
  garage: Series = SERIES[0]!;
  /** What was measured in the event that is going on. */
  private readonly run = { best: 0, top: 0, clean: true };
  private gear = 1;
  private sinceHit = 0;

  constructor() {
    try {
      this.state = read(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')) ?? fresh();
    } catch {
      // Storage missing or unreadable: a new career.
    }
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Storage unavailable: the career lasts for this session.
    }
  }

  get stars(): number {
    return Career.starsOf(this.state);
  }

  private static starsOf(state: CareerState): number {
    return Object.values(state.medals).reduce<number>((sum, m) => sum + (m > 0 ? 4 - m : 0), 0);
  }

  isOpen(series: Series): boolean {
    return this.stars >= series.stars;
  }

  get series(): Series {
    return SERIES.find((s) => s.events.includes(this.event))!;
  }

  /** Chooses an event, and with it the car. */
  choose(event: CareerEvent): void {
    this.event = event;
    this.garage = this.series;
  }

  /** The car in the workshop. */
  get car(): CarState {
    return this.state.cars[SERIES.indexOf(this.garage)]!;
  }

  /** Prices compared with those of the smallest car. */
  private get price(): number {
    return this.garage.prize / SERIES[0]!.prize;
  }

  settings(): RaceSettings {
    return { ...RACE_DEFAULTS, qualifying: false, format: this.event.kind === 'knockout' || this.event.kind === 'endurance' ? this.event.kind : 'race', ...this.event.settings, pace: this.series.pace + this.state.form, tune: this.series.car.tune, size: this.series.car.size };
  }

  /** The car as it is now. */
  tune(): CarTune {
    const { condition: c, upgrades: u } = this.car;
    const base = this.garage.car.tune;
    const step = (id: UpgradeId): number => UPGRADES[id].steps[u[id]]!;
    return {
      power: base.power * step('power') * (1 - WORN.power * (1 - c.engine)),
      drive: base.drive * step('traction') * (1 - WORN.drive * (1 - c.gearbox)),
      brake: base.brake * step('brakes'),
      grip: base.grip * step('grip'),
      downforce: base.downforce * (1 - WORN.downforce * (1 - c.body)),
      drag: base.drag * (1 + WORN.drag * (1 - c.body)),
      gears: base.gears,
    };
  }

  begin(): void {
    Object.assign(this.run, { best: 0, top: 0, clean: true });
    this.gear = 1;
    this.sinceHit = 0;
  }

  /** Follows the car through the event. Returns true when a hit did damage. */
  step(dt: number, car: VehiclePhysics, offTrack: boolean): boolean {
    const { condition } = this.car;
    const { speed } = car;
    this.run.top = Math.max(this.run.top, speed * 3.6);
    if (offTrack && speed > 8) this.run.clean = false;
    condition.engine = Math.max(0, condition.engine - ((speed * dt) / 1000) * WEAR.engine * (0.35 + 0.65 * car.throttle));
    if (car.gear !== this.gear) condition.gearbox = Math.max(0, condition.gearbox - WEAR.shift);
    this.gear = car.gear;
    this.sinceHit += dt;
    const hit = car.impact.strength - WEAR.harmless;
    if (hit <= 0 || this.sinceHit < 0.4) return false;
    this.sinceHit = 0;
    this.run.clean = false;
    condition.body = Math.max(0, condition.body - Math.min(WEAR.worstHit, hit * WEAR.hit));
    return true;
  }

  lap(time: number, valid: boolean): void {
    if (valid && (this.run.best === 0 || time < this.run.best)) this.run.best = time;
  }

  private medal(position: number): Medal {
    const { targets, kind } = this.event;
    if (kind === 'duel') return position === 1 ? 1 : 0;
    if (!targets) return position <= 3 ? (position as Medal) : 0;
    const { best, top } = this.run;
    const place = targets.findIndex((t) => (kind === 'time' ? best > 0 && best <= t : top >= t));
    return (place + 1) as Medal;
  }

  /** Pays out the event. */
  finish(position: number): Outcome {
    const { state, event, series } = this;
    const medal = this.medal(position);
    const had = state.medals[event.id] ?? 0;
    const better = medal > 0 && (had === 0 || medal < had);
    const prize = Math.round((series.prize * SHARE[medal] * (medal > 0 && !better ? AGAIN : 1)) / 10) * 10;
    const bonus = medal > 0 && this.run.clean ? Math.round((prize * CLEAN) / 10) * 10 : 0;
    const closed = SERIES.filter((s) => !this.isOpen(s));
    if (better) state.medals[event.id] = medal;
    state.money += prize + bonus;
    if (!event.targets) state.form = within(state.form + (medal === 1 ? FORM.won : medal === 0 ? FORM.lost : 0), -FORM.limit, FORM.limit, 0);
    this.save();
    return { medal, prize, bonus, opened: closed.find((s) => this.isOpen(s))?.name ?? null };
  }

  /** The measured result of an event with a target. */
  get measured(): string {
    return this.event.kind === 'time' ? (this.run.best > 0 ? formatTime(this.run.best) : 'no clean lap') : `${Math.floor(this.run.top)} km/h`;
  }

  repairPrice(id: PartId): number {
    return Math.round(Math.ceil(Math.round((1 - this.car.condition[id]) * 1000) / 10) * PARTS[id].price * this.price);
  }

  /** Repairs a part, or as much of it as there is money for. */
  repair(id: PartId): void {
    const { state, car } = this;
    const price = this.repairPrice(id);
    if (price === 0 || state.money <= 0) return;
    const paid = Math.min(price, state.money);
    car.condition[id] += (1 - car.condition[id]) * (paid / price);
    state.money -= paid;
    this.save();
  }

  /** Null when there is nothing left to buy. */
  upgradePrice(id: UpgradeId): number | null {
    const price = UPGRADE_PRICES[this.car.upgrades[id]];
    return price === undefined ? null : Math.round((price * this.price) / 100) * 100;
  }

  upgrade(id: UpgradeId): void {
    const price = this.upgradePrice(id);
    if (price === null || price > this.state.money) return;
    this.state.money -= price;
    this.car.upgrades[id]++;
    this.save();
  }

  /** The whole career as text, to keep somewhere else or move to another phone. */
  get code(): string {
    return CODE_MARK + btoa(JSON.stringify(this.state));
  }

  /** Reads a backup code. Null when it is not one. */
  static decode(code: string): { readonly state: CareerState; readonly stars: number } | null {
    const text = code.replace(/\s/g, '');
    if (!text.startsWith(CODE_MARK)) return null;
    try {
      const state = read(JSON.parse(atob(text.slice(CODE_MARK.length))));
      return state && { state, stars: Career.starsOf(state) };
    } catch {
      return null;
    }
  }

  restore(state: CareerState): void {
    this.state = state;
    this.save();
  }
}

/** What an event asks, in one line. */
export function describeEvent(e: CareerEvent): string {
  const s = { ...RACE_DEFAULTS, ...e.settings };
  const wet = s.weather === 'dry' ? '' : s.weather === 'changeable' ? ', changeable weather' : ', on a wet road';
  const laps = `${s.laps} lap${s.laps === 1 ? '' : 's'}`;
  switch (e.kind) {
    case 'race': return `${laps} against ${s.opponents} cars${wet}`;
    case 'duel': return `${laps} against one rival${wet}: only a win counts`;
    case 'knockout': return `${s.knockoutCars} cars, the last one goes out every ${s.knockoutStep} s${wet}`;
    case 'endurance': return `As far as you can in ${s.minutes} minutes, against ${s.opponents} cars${wet}`;
    case 'time': return `Best clean lap out of ${s.laps}: gold ${formatTime(e.targets![0])}, bronze ${formatTime(e.targets![2])}`;
    case 'speed': return `Highest speed in one lap: gold ${e.targets![0]} km/h, bronze ${e.targets![2]} km/h`;
  }
}
