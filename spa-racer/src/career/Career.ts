import { LIVERIES, LIVERY_IDS, type LiveryId } from '../cars/Liveries.ts';
import { formatTime } from '../physics/LapTiming.ts';
import type { StyleId } from '../cars/CarStyle.ts';
import { FULL_TUNE, type CarTune, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { friendColours, type Friend } from './Friends.ts';
import { Mission, type MissionKind } from './Missions.ts';
import { RACE_DEFAULTS, type RaceSettings } from '../race/RaceWeekend.ts';

/** What the boss pays for a mission, compared with gold; and the warmth he asks for, which a light car reaches less easily. */
const MISSION_PRIZE = 0.3;
const WARM = [74, 78, 83] as const;

const STORAGE_KEY = 'spa-racer.career.v1';
/** Power and drive of the opponent in a drag race, compared with the best car of the series. */
const DRAG_CAR = { power: 0.81, drive: 0.8 } as const;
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

export type EventKind = 'race' | 'duel' | 'knockout' | 'endurance' | 'time' | 'speed' | 'drag' | 'cup';
export const KINDS: Readonly<Record<EventKind, string>> = {
  race: 'Race', duel: 'Duel', knockout: 'Knockout', endurance: 'Endurance', time: 'Time attack', speed: 'Speed run', drag: 'Drag race', cup: 'Cup',
};

export interface CareerEvent {
  readonly id: string;
  readonly kind: EventKind;
  readonly settings: Partial<RaceSettings>;
  /** Gold, silver and bronze: lap time in seconds or speed in km/h. Races go by position. */
  readonly targets?: readonly [number, number, number];
  /** The races of a cup, each with its own changes to the settings. */
  readonly rounds?: readonly Partial<RaceSettings>[];
  /** Real people to race against, in a car just like yours, the fastest first. */
  readonly friends?: readonly Friend[];
}

/** A duel against one friend, or a race against them all. */
export function friendEvent(friends: readonly Friend[]): CareerEvent {
  const [first] = friends;
  const alone = friends.length === 1;
  return { id: alone ? `friend:${first!.name}` : 'friends', kind: alone ? 'duel' : 'race', settings: { laps: 3, opponents: friends.length }, friends };
}

export type SetupId = 'wing' | 'engine' | 'balance';
/** Choices that cost nothing: each step gives something and takes something. */
export const SETUP: Readonly<Record<SetupId, { readonly label: string; readonly less: string; readonly more: string }>> = {
  wing: { label: 'Wings', less: 'Faster straights', more: 'More grip in fast corners' },
  engine: { label: 'Engine', less: 'Wears less', more: 'More power' },
  balance: { label: 'Balance', less: 'Calm rear', more: 'Turns in sharper' },
};
export const SETUP_IDS = Object.keys(SETUP) as SetupId[];
/** Steps to either side of the middle. */
export const SETUP_RANGE = 2;
/** What one step changes. A sharper nose takes smaller steps: the rear lets go much sooner than it settles. */
const STEP = { downforce: 0.05, drag: 0.05, power: 0.025, wear: 0.3, calm: 0.018, sharp: 0.008 } as const;

/** Points for the places in a race of a cup. */
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1] as const;
/** Events of a series with a star that open its cup. */
export const CUP_FROM = 3;
/** Prize of one race in a cup and of the cup itself, compared with the other events. */
const CUP_PRIZE = { race: 0.5, cup: 2 } as const;

/** What is driven in a series, compared with the car of the other race modes. */
export interface CarClass {
  readonly name: string;
  readonly note: string;
  /** Outer size. */
  readonly size: number;
  /** Bodywork. */
  readonly style: StyleId;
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
    car: { name: 'Formula Rookie', note: '380 hp', size: 0.9, style: 'rookie', tune: { power: 0.46, drive: 0.62, brake: 0.75, grip: 0.95, downforce: 0.72, drag: 0.76, gears: 0.8, balance: 0 } },
    stars: 0, pace: 0.82, prize: 1200, events: [
      { id: 'r1', kind: 'race', settings: { laps: 2, opponents: 3 } },
      { id: 'r2', kind: 'duel', settings: { laps: 2, opponents: 1 } },
      { id: 'r3', kind: 'speed', settings: { laps: 1, opponents: 0 }, targets: [284, 276, 264] },
      { id: 'r4', kind: 'knockout', settings: { knockoutCars: 6, knockoutStep: 30 } },
      { id: 'r5', kind: 'time', settings: { laps: 3, opponents: 0 }, targets: [143, 149, 160] },
      { id: 'r6', kind: 'race', settings: { laps: 3, opponents: 6 } },
      { id: 'r8', kind: 'drag', settings: { laps: 1, opponents: 1 } },
      { id: 'r7', kind: 'cup', settings: { opponents: 5 }, rounds: [{ laps: 2 }, { laps: 2, weather: 'drizzle' }, { laps: 3 }] },
    ],
  },
  {
    name: 'Challenger',
    car: { name: 'Formula Challenger', note: '620 hp', size: 0.95, style: 'challenger', tune: { power: 0.67, drive: 0.8, brake: 0.88, grip: 0.98, downforce: 0.87, drag: 0.87, gears: 0.9, balance: 0 } },
    stars: 8, pace: 0.87, prize: 2200, events: [
      { id: 'c1', kind: 'race', settings: { laps: 3, opponents: 6 } },
      { id: 'c2', kind: 'duel', settings: { laps: 3, opponents: 1, weather: 'drizzle' } },
      { id: 'c3', kind: 'knockout', settings: { knockoutCars: 8, knockoutStep: 45 } },
      { id: 'c4', kind: 'time', settings: { laps: 3, opponents: 0 }, targets: [129, 134, 142] },
      { id: 'c5', kind: 'endurance', settings: { minutes: 5, opponents: 6 } },
      { id: 'c6', kind: 'race', settings: { laps: 5, opponents: 6, weather: 'changeable' } },
      { id: 'c8', kind: 'drag', settings: { laps: 1, opponents: 1 } },
      { id: 'c7', kind: 'cup', settings: { opponents: 7 }, rounds: [{ laps: 2 }, { laps: 3, weather: 'changeable' }, { laps: 3 }] },
    ],
  },
  {
    name: 'Master',
    car: { name: 'Formula Master', note: '1,100 hp', size: 1, style: 'master', tune: FULL_TUNE },
    stars: 20, pace: 0.92, prize: 4000, events: [
      { id: 'm1', kind: 'race', settings: { laps: 5, opponents: 12 } },
      { id: 'm2', kind: 'duel', settings: { laps: 3, opponents: 1 } },
      { id: 'm3', kind: 'speed', settings: { laps: 1, opponents: 0 }, targets: [354, 347, 338] },
      { id: 'm4', kind: 'knockout', settings: { knockoutCars: 10, knockoutStep: 45 } },
      { id: 'm5', kind: 'time', settings: { laps: 3, opponents: 0 }, targets: [116, 120, 127] },
      { id: 'm6', kind: 'endurance', settings: { minutes: 10, opponents: 12, weather: 'changeable' } },
      { id: 'm8', kind: 'drag', settings: { laps: 1, opponents: 1 } },
      { id: 'm7', kind: 'cup', settings: { opponents: 9 }, rounds: [{ laps: 3 }, { laps: 3, weather: 'heavy' }, { laps: 4 }] },
    ],
  },
];

/** Stars of an event are earned one at a time, each with its own goal. */
export const STARS = [1, 2, 3] as const;
export type Star = (typeof STARS)[number];
/** Every star makes the opponents this much faster, and the rival of a drag race this much stronger. */
const RISE = { pace: 0.015, drag: 0.02 } as const;

/** What has to be done for a star, in a few words. */
export function describeGoal(e: CareerEvent, star: Star): string {
  switch (e.kind) {
    case 'duel': return (['Win the duel', 'Beat a faster rival', 'Beat an even faster one and stay on the road'] as const)[star - 1]!;
    case 'drag': return (['Win the drag race', 'Win without losing a run', 'The same against a stronger car'] as const)[star - 1]!;
    case 'cup': return (['Finish the cup in the top 3', 'Win the cup', 'Win it against faster cars'] as const)[star - 1]!;
    case 'time': return `A clean lap of ${formatTime(e.targets![3 - star]!)} or faster`;
    case 'speed': return `Reach ${e.targets![3 - star]!} km/h`;
    default: return (['Finish in the top 3', 'Win against faster cars', 'Win against even faster cars and stay on the road'] as const)[star - 1]!;
  }
}

/** 1 gold, 2 silver, 3 bronze, 0 none. As a saved result of an event it stands for three stars, two stars and one. */
export type Medal = 0 | 1 | 2 | 3;
/** Share of the prize per medal; without one there is a little for taking part. */
const SHARE = [0.2, 1, 0.65, 0.45] as const;
/** Share for a drive that earns no new star. */
const AGAIN = 0.4;
/** Extra for a drive without hits and without leaving the road with four wheels. */
const CLEAN = 0.25;
/** The opponents follow your results: how much faster or slower they get at most. */
const FORM = { limit: 0.06, won: 0.012, lost: -0.015 } as const;

export interface CarState {
  /** 1 as new .. 0 used up. */
  condition: Record<PartId, number>;
  upgrades: Record<UpgradeId, number>;
  setup: Record<SetupId, number>;
  /** Wear of the tyres it came home on, 0..1. Every event starts on new ones. */
  tyres: number;
}

/** A cup that is going on. */
export interface CupRun {
  /** Races driven. */
  round: number;
  mine: number;
  /** The same opponents in every race, the fastest first, and their points. */
  rivals: { livery: LiveryId; points: number }[];
}

/** A line of the points table; no livery is the player. */
export interface CupLine {
  readonly livery: LiveryId | null;
  readonly points: number;
}

export interface CareerState {
  money: number;
  /** One car for each series. */
  cars: CarState[];
  medals: Record<string, Medal>;
  /** By the id of the cup. */
  cups: Record<string, CupRun>;
  /** Friends beaten in a duel, with the lap time they had then: a friend who gets faster has to be beaten again. */
  beaten: Record<string, number>;
  form: number;
}

/** What one event brought. */
export interface Outcome {
  readonly medal: Medal;
  /** The star that this drive earned, or 0. */
  readonly star: Star | 0;
  readonly prize: number;
  readonly bonus: number;
  /** Name of the series that this result opened. */
  readonly opened: string | null;
  /** The table after a race of a cup. */
  readonly table: readonly CupLine[] | null;
  /** This race decided the cup. */
  readonly decided: boolean;
  /** What the boss paid for his mission; null when he asked nothing. */
  readonly mission: number | null;
}

/** Names kept of friends that were beaten. */
const MOST_BEATEN = 40;

function fresh(): CareerState {
  return {
    money: 500,
    cars: SERIES.map(() => ({ condition: { engine: 1, gearbox: 1, body: 1 }, upgrades: { power: 0, traction: 0, brakes: 0, grip: 0 }, setup: { wing: 0, engine: 0, balance: 0 }, tyres: 0 })),
    medals: {}, cups: {}, beaten: {}, form: 0,
  };
}

const within = (v: unknown, low: number, high: number, otherwise: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : otherwise);

/** A cup that was going on, or null when it is not complete: then it begins again. */
function readCup(event: CareerEvent, data: unknown): CupRun | null {
  if (typeof data !== 'object' || data === null) return null;
  const { round, mine, rivals } = data as Partial<Record<keyof CupRun, unknown>>;
  if (!Array.isArray(rivals) || rivals.length !== event.settings.opponents) return null;
  const most = POINTS[0] * event.rounds!.length;
  const read = rivals.map((rival: unknown) => {
    const { livery, points } = (rival ?? {}) as { livery?: unknown; points?: unknown };
    return { livery: LIVERY_IDS.find((id) => id === livery), points: Math.round(within(points, 0, most, 0)) };
  });
  const known = read.filter((e): e is CupRun['rivals'][number] => e.livery !== undefined);
  if (new Set(known.map((e) => e.livery)).size !== rivals.length) return null;
  return { round: Math.round(within(round, 0, event.rounds!.length - 1, 0)), mine: Math.round(within(mine, 0, most, 0)), rivals: known };
}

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
    car.tyres = within(saved.tyres, 0, 1, 0);
    for (const id of SETUP_IDS) car.setup[id] = Math.round(within(part(saved.setup)[id], -SETUP_RANGE, SETUP_RANGE, 0));
    for (const id of UPGRADE_IDS) car.upgrades[id] = Math.round(within(part(saved.upgrades)[id], 0, 3, 0));
  });
  const medals = part(from.medals);
  for (const [name, time] of Object.entries(part(from.beaten)).slice(0, MOST_BEATEN)) {
    if (name.length <= 16 && typeof time === 'number' && time > 0) state.beaten[name] = time;
  }
  for (const { events } of SERIES) {
    for (const event of events) {
      const { id } = event;
      const medal = medals[id];
      if (medal === 1 || medal === 2 || medal === 3) state.medals[id] = medal;
      const cup = event.rounds && readCup(event, part(from.cups)[id]);
      if (cup) state.cups[id] = cup;
    }
  }
  return state;
}

export const money = (n: number): string => `${Math.round(n).toLocaleString('en')} cr`;

/** The career: events that earn money and stars, and a car that wears, is repaired and gets better. Kept on this device. */
export class Career {
  state: CareerState = fresh();
  /** Called after every save on this device. */
  onSave: () => void = () => undefined;
  event: CareerEvent = SERIES[0]!.events[0]!;
  /** Colours of the player, which nobody else wears. */
  private colours: LiveryId | null = null;
  /** Series of the car in the workshop. */
  garage: Series = SERIES[0]!;
  /** What was measured in the event that is going on. */
  private readonly run = { best: 0, top: 0, clean: true, road: true };
  /** What the boss asks in each event, until it has been driven. */
  private readonly missions = new Map<string, Mission>();
  private lastMission: MissionKind | null = null;
  private gear = 1;
  private sinceHit = 0;

  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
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
    this.onSave();
  }

  get stars(): number {
    return Career.starsOf(this.state);
  }

  private static starsOf(state: CareerState): number {
    return Object.values(state.medals).reduce<number>((sum, m) => sum + (m > 0 ? 4 - m : 0), 0);
  }

  /** Stars of one event. */
  starsFor(event: CareerEvent): 0 | Star {
    const medal = this.state.medals[event.id] ?? 0;
    return medal === 0 ? 0 : ((4 - medal) as Star);
  }

  starsIn(series: Series): number {
    return series.events.reduce((sum, e) => sum + this.starsFor(e), 0);
  }

  /** The star to drive for; with all three the last one stays the goal. */
  nextStar(event: CareerEvent): Star {
    return Math.min(3, this.starsFor(event) + 1) as Star;
  }

  isOpen(series: Series): boolean {
    return this.stars >= series.stars;
  }

  /** Can this event be driven now? A cup asks for some medals of its series first. */
  isReady(event: CareerEvent): boolean {
    if (event.friends) return true;
    const series = SERIES.find((s) => s.events.includes(event))!;
    return this.isOpen(series) && (event.kind !== 'cup' || this.medalsIn(series) >= CUP_FROM);
  }

  /** Has this friend been beaten since their last improvement? */
  hasBeaten({ name, time }: Pick<Friend, 'name' | 'time'>): boolean {
    return (this.state.beaten[name] ?? Infinity) <= time;
  }

  medalsIn(series: Series): number {
    return series.events.filter((e) => e.kind !== 'cup' && (this.state.medals[e.id] ?? 0) > 0).length;
  }

  /** The table of a cup that is going on, best first; on equal points the player is named first. */
  table(event: CareerEvent = this.event): CupLine[] | null {
    const run = this.state.cups[event.id];
    if (!run) return null;
    return [{ livery: null, points: run.mine }, ...run.rivals].sort((a, b) => b.points - a.points);
  }

  /** Race of the cup that comes next, from 0. */
  get round(): number {
    return this.state.cups[this.event.id]?.round ?? 0;
  }

  /** Gets a cup ready for its next race: draws the opponents, and gives way when the player took the colours of one. */
  enter(livery: LiveryId): void {
    this.colours = livery;
    const { event, state } = this;
    if (!event.rounds) return;
    const run = (state.cups[event.id] ??= {
      round: 0, mine: 0,
      rivals: LIVERY_IDS.filter((id) => id !== livery).map((id) => ({ id, key: this.random() })).sort((a, b) => a.key - b.key)
        .slice(0, event.settings.opponents).map(({ id }) => ({ livery: id, points: 0 })),
    });
    const same = run.rivals.find((r) => r.livery === livery);
    if (same) same.livery = LIVERY_IDS.find((id) => id !== livery && !run.rivals.some((r) => r.livery === id))!;
  }

  get series(): Series {
    // Friends are raced in the best car there is.
    return SERIES.find((s) => s.events.includes(this.event)) ?? SERIES.filter((s) => this.isOpen(s)).at(-1)!;
  }

  /** The car on track. Lap times on the list were driven in the full car, so friends race in that one, and it costs nothing. */
  get look(): Pick<CarClass, 'size' | 'style'> {
    return this.event.friends ? { size: 1, style: 'master' } : this.garage.car;
  }

  /** What the car on track does. */
  get pace(): Readonly<CarTune> {
    return this.event.friends ? FULL_TUNE : this.tune();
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
    const { rounds, kind } = this.event;
    const { tune } = this.series.car;
    const level = this.nextStar(this.event) - 1;
    const theirs = kind === 'drag' ? { ...tune, power: tune.power * DRAG_CAR.power * (1 + RISE.drag * level), drive: tune.drive * DRAG_CAR.drive * (1 + RISE.drag * level) } : tune;
    const run = this.state.cups[this.event.id];
    // Every race another of the three fastest is the one to beat.
    const names = run?.rivals.map((r) => r.livery);
    const rivals = names && [...names.slice(0, 3).map((_, i) => names[(i + run!.round) % 3]!), ...names.slice(3)];
    return { ...RACE_DEFAULTS, qualifying: false, format: this.event.kind === 'knockout' || this.event.kind === 'endurance' || this.event.kind === 'drag' ? this.event.kind : 'race', ...this.event.settings, ...rounds?.[this.round], ...(rivals && { rivals }), ...(this.event.friends && { rivals: friendColours(this.event.friends, this.colours) }), pace: this.series.pace + this.state.form + RISE.pace * level, tune: this.event.friends ? FULL_TUNE : theirs, size: this.look.size, ...(this.event.friends && { friends: this.event.friends }) };
  }

  /** The car as it is now. */
  tune(): CarTune {
    const { condition: c, upgrades: u, setup } = this.car;
    const base = this.garage.car.tune;
    const step = (id: UpgradeId): number => UPGRADES[id].steps[u[id]]!;
    return {
      power: base.power * step('power') * (1 - WORN.power * (1 - c.engine)) * (1 + STEP.power * setup.engine),
      drive: base.drive * step('traction') * (1 - WORN.drive * (1 - c.gearbox)),
      brake: base.brake * step('brakes'),
      grip: base.grip * step('grip'),
      downforce: base.downforce * (1 - WORN.downforce * (1 - c.body)) * (1 + STEP.downforce * setup.wing),
      drag: base.drag * (1 + WORN.drag * (1 - c.body)) * (1 + STEP.drag * setup.wing),
      gears: base.gears,
      balance: base.balance + setup.balance * (setup.balance < 0 ? STEP.calm : STEP.sharp),
    };
  }

  /** What the car does with an upgrade, 1 is the best of its class as new; `extra` steps further than now. */
  strength(id: UpgradeId, extra = 0): number {
    const { condition: c, upgrades } = this.car;
    const worn = id === 'power' ? 1 - WORN.power * (1 - c.engine) : id === 'traction' ? 1 - WORN.drive * (1 - c.gearbox) : 1;
    return UPGRADES[id].steps[Math.min(3, upgrades[id] + extra)]! * worn;
  }

  /** Moves one choice of the setup a step. */
  adjust(id: SetupId, by: number): void {
    const { setup } = this.car;
    setup[id] = Math.min(SETUP_RANGE, Math.max(-SETUP_RANGE, setup[id] + by));
    this.save();
  }

  /** The wish of the boss for the chosen event; none when there is nobody to race. */
  get mission(): Mission | null {
    const { event } = this;
    if (event.kind === 'drag') return null;
    const waiting = this.missions.get(event.id);
    if (waiting) return waiting;
    const { weather, laps } = this.settings();
    const dry = weather === 'dry';
    const kinds: MissionKind[] = [];
    if (dry && event.kind !== 'speed') kinds.push('warm');
    if (!event.targets) {
      kinds.push('tow');
      if (dry) kinds.push('patience');
      if (event.kind !== 'duel' && !event.friends) kinds.push('rival');
      if ((event.kind === 'race' || event.kind === 'cup') && laps > 1) kinds.push('fastest');
    }
    const fresh = kinds.filter((k) => k !== this.lastMission);
    const from = fresh.length > 0 ? fresh : kinds;
    const kind = from[Math.floor(this.random() * from.length)];
    if (!kind) return null;
    const mission = new Mission(kind, WARM[SERIES.indexOf(this.series)]!);
    this.missions.set(event.id, mission);
    return mission;
  }

  get missionPrize(): number {
    return Math.round((this.series.prize * MISSION_PRIZE) / 10) * 10;
  }

  /** Names the car to beat: the best of the others in a cup, otherwise one from the front of the grid. */
  nameRival(grid: readonly LiveryId[]): void {
    if (this.mission) this.mission.target = this.table()?.find((l) => l.livery !== null && l.points > 0)?.livery ?? grid[Math.floor(this.random() * Math.min(2, grid.length))] ?? null;
  }

  begin(): void {
    this.mission?.begin();
    Object.assign(this.run, { best: 0, top: 0, clean: true, road: true });
    this.gear = 1;
    this.sinceHit = 0;
  }

  /** Follows the car through the event. Returns true when a hit did damage. */
  step(dt: number, car: VehiclePhysics, offTrack: boolean): boolean {
    const { condition } = this.car;
    const { speed } = car;
    this.run.top = Math.max(this.run.top, speed * 3.6);
    if (offTrack && speed > 8) this.run.clean = this.run.road = false;
    if (this.event.friends) {
      if (car.impact.strength > WEAR.harmless) this.run.clean = false;
      return false;
    }
    this.car.tyres = Math.round(car.tyreWear * 100) / 100;
    condition.engine = Math.max(0, condition.engine - ((speed * dt) / 1000) * WEAR.engine * (1 + STEP.wear * this.car.setup.engine) * (0.35 + 0.65 * car.throttle));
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

  /** Wear of the tyres under the car in use, 0..1. */
  get tyres(): number {
    return this.car.tyres;
  }

  /** State of the paint of the car in use, 1 as new. */
  get bodywork(): number {
    return this.car.condition.body;
  }

  lap(time: number, valid: boolean): void {
    if (valid && (this.run.best === 0 || time < this.run.best)) this.run.best = time;
  }

  private medal(position: number, lost: number): Medal {
    const { targets, kind } = this.event;
    if (kind === 'duel') return position === 1 ? 1 : 0;
    // Gold without losing a run, silver when it took the last one, bronze for winning one.
    if (kind === 'drag') return position === 1 ? (lost === 0 ? 1 : 2) : lost > 0 ? 3 : 0;
    if (!targets) return position <= 3 ? (position as Medal) : 0;
    const { best, top } = this.run;
    const place = targets.findIndex((t) => (kind === 'time' ? best > 0 && best <= t : top >= t));
    return (place + 1) as Medal;
  }

  /** Was the goal of this star reached? */
  private reached(star: Star, place: Medal): boolean {
    if (place === 0) return false;
    const { kind, targets } = this.event;
    if (targets) return 4 - place >= star;
    if (kind === 'drag') return place <= (star === 1 ? 2 : 1);
    if (star === 1) return true;
    return place === 1 && (star === 2 || kind === 'cup' || this.run.road);
  }

  /** Pays out the event. A cup also needs the order at the flag; the player's own place in it is skipped.
   * `lost`: runs of a drag race won by the one who came second. */
  finish(position: number, order: readonly (LiveryId | null)[] = [], fastestLap = false, lost = 0): Outcome {
    const { mission, missionPrize } = this;
    const pleased = mission?.settle((livery) => order.indexOf(livery) > position - 1, fastestLap) ?? false;
    if (mission) this.lastMission = mission.kind;
    this.missions.delete(this.event.id);
    const { state, event, series } = this;
    const closed = SERIES.filter((s) => !this.isOpen(s));
    const place = this.medal(position, lost);
    let medal = place;
    let prize = 0;
    let table: CupLine[] | null = null;
    const run = event.rounds && state.cups[event.id];
    if (run) {
      run.round++;
      run.mine += POINTS[position - 1] ?? 0;
      for (const rival of run.rivals) rival.points += POINTS[order.indexOf(rival.livery)] ?? 0;
      table = this.table();
      prize = series.prize * SHARE[place] * CUP_PRIZE.race;
      const rank = 1 + run.rivals.filter((r) => r.points > run.mine).length;
      medal = run.round === event.rounds!.length && rank <= 3 ? (rank as Medal) : 0;
    }
    const decided = run?.round === event.rounds?.length && run !== undefined;
    const had = this.starsFor(event);
    const next = this.nextStar(event);
    const rival = event.kind === 'duel' ? event.friends?.[0] : undefined;
    const better = event.friends ? rival !== undefined && medal > 0 && !this.hasBeaten(rival) : had < 3 && this.reached(next, medal);
    if (!run || decided) prize += series.prize * SHARE[medal] * (medal > 0 && !better ? AGAIN : 1) * (run ? CUP_PRIZE.cup : 1);
    prize = Math.round(prize / 10) * 10;
    const bonus = place > 0 && this.run.clean ? Math.round((prize * CLEAN) / 10) * 10 : 0;
    if (better && rival) {
      // The latest win goes last, so that the oldest names give way.
      const others = Object.entries(state.beaten).filter(([name]) => name !== rival.name);
      state.beaten = Object.fromEntries([...others, [rival.name, rival.time] as const].slice(-MOST_BEATEN));
    } else if (better) state.medals[event.id] = (4 - next) as Medal;
    if (decided) state.cups = Object.fromEntries(Object.entries(state.cups).filter(([id]) => id !== event.id));
    state.money += prize + bonus + (pleased ? missionPrize : 0);
    if (!event.targets && !event.friends && event.kind !== 'drag') state.form = within(state.form + (place === 1 ? FORM.won : place === 0 ? FORM.lost : 0), -FORM.limit, FORM.limit, 0);
    this.save();
    return { medal, star: better && !event.friends ? next : 0, prize, bonus, opened: closed.find((s) => this.isOpen(s))?.name ?? null, table, decided, mission: mission && (pleased ? missionPrize : 0) };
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

  /** Something has been won or bought: a career worth keeping. */
  get begun(): boolean {
    return JSON.stringify(this.state) !== JSON.stringify(fresh());
  }

  /** Checks data from elsewhere, such as the online storage. */
  static check(data: unknown): CareerState | null {
    return read(data);
  }

  static describe(state: CareerState): string {
    const stars = Career.starsOf(state);
    return `${stars} star${stars === 1 ? '' : 's'}, ${money(state.money)}`;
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

  /** Takes over the career of another device. */
  adopt(state: CareerState): void {
    const { onSave } = this;
    // It comes from the storage, so it need not go back there.
    this.onSave = () => undefined;
    this.restore(state);
    this.onSave = onSave;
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
  if (e.friends) return e.friends.length === 1 ? `${laps} against ${e.friends[0]!.name}, who drives ${formatTime(e.friends[0]!.time)} here` : `${laps} against ${e.friends.length} friends, each at the pace of their best lap`;
  switch (e.kind) {
    case 'race': return `${laps} against ${s.opponents} cars${wet}`;
    case 'duel': return `${laps} against one rival${wet}`;
    case 'knockout': return `${s.knockoutCars} cars, the last one goes out every ${s.knockoutStep} s${wet}`;
    case 'endurance': return `As far as you can in ${s.minutes} minutes, against ${s.opponents} cars${wet}`;
    case 'drag': return `A quarter mile from standstill, two wins needed: gas when the lights go out, not before, then DRS${wet}`;
    case 'cup': return `${e.rounds!.length} races against the same ${s.opponents} cars, points decide. Opens with stars in ${CUP_FROM} events`;
    case 'time': return `Your best clean lap out of ${s.laps}`;
    case 'speed': return `The highest speed in one lap`;
  }
}

/** A points table in one sentence; `most` places, and always the player. */
export function describeTable(table: readonly CupLine[], most = 4): string {
  const lines = table.map(({ livery, points }, i) => `${livery ? LIVERIES[livery].name : i === 0 ? 'you' : `you (P${i + 1})`} ${points}`);
  const me = table.findIndex((l) => l.livery === null);
  return [...lines.slice(0, most), ...(me >= most ? [lines[me]!] : [])].join(', ');
}
