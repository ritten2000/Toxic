import { cleanName } from './Ghost.ts';
import { COMPOUNDS, type CompoundId } from '../physics/Tyres.ts';
import { WEATHER, type WeatherId } from '../weather/WeatherSystem.ts';

const STORAGE_KEY = 'spa-racer.laps.v1';
/** Recent laps that are kept, besides the best ones. */
const KEEP = 200;
/** Length of the list of best laps per kind of weather. */
export const BEST = 10;

export interface LoggedLap {
  readonly time: number;
  readonly sectors: readonly [number, number, number];
  readonly weather: WeatherId;
  readonly tyres: CompoundId;
  /** Driven by yourself, in one kind of weather and within the track limits. Only such a lap can be a best lap. */
  readonly valid: boolean;
  /** Among other cars, where a tow helps and traffic hinders. */
  readonly race: boolean;
  readonly driver: string;
  /** Milliseconds since 1970. */
  readonly date: number;
}

export interface LapTotals {
  laps: number;
  valid: number;
}

/** Every lap you complete, kept on this device, with a list of the best per kind of weather. */
export class LapLog {
  readonly totals: LapTotals = { laps: 0, valid: 0 };
  private laps: LoggedLap[] = [];

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as { totals?: LapTotals; laps?: unknown[] };
      this.laps = (saved.laps ?? []).filter(isLap);
      const count = (v: unknown): number => (Number.isInteger(v) && Number(v) > 0 ? Number(v) : 0);
      this.totals.laps = Math.max(this.laps.length, count(saved.totals?.laps));
      this.totals.valid = Math.min(this.totals.laps, count(saved.totals?.valid));
    } catch {
      // Storage missing or unreadable: start with an empty book.
    }
  }

  /** Adds a lap. Returns its place among the best in this weather, or 0 when it is not one of them. */
  add(lap: LoggedLap): number {
    this.laps.push({ ...lap, driver: cleanName(lap.driver) });
    this.totals.laps++;
    if (lap.valid) this.totals.valid++;
    const added = this.laps.at(-1)!;
    const place = this.best(lap.weather).indexOf(added) + 1;
    this.trim();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ totals: this.totals, laps: this.laps }));
    } catch {
      // Storage unavailable: the book lasts for this session.
    }
    return place;
  }

  /** Fastest valid laps, best first. */
  best(weather: WeatherId): LoggedLap[] {
    return this.laps.filter((l) => l.valid && l.weather === weather).sort((a, b) => a.time - b.time).slice(0, BEST);
  }

  /** Newest first. */
  recent(count: number): LoggedLap[] {
    return this.laps.slice(-count).reverse();
  }

  private trim(): void {
    if (this.laps.length <= KEEP) return;
    const best = new Set((Object.keys(WEATHER) as WeatherId[]).flatMap((w) => this.best(w)));
    const from = this.laps.length - KEEP;
    this.laps = this.laps.filter((l, i) => i >= from || best.has(l));
  }
}

function isLap(value: unknown): value is LoggedLap {
  const l = value as Partial<LoggedLap> | null;
  return typeof l === 'object' && l !== null && typeof l.time === 'number' && l.time > 0 && Array.isArray(l.sectors) && l.sectors.length === 3
    && String(l.weather) in WEATHER && String(l.tyres) in COMPOUNDS && typeof l.driver === 'string' && typeof l.date === 'number';
}
