import { WEATHER } from '../weather/WeatherSystem.ts';
import { cleanName } from './Ghost.ts';
import type { RaceWeather } from './Records.ts';

const STORAGE_KEY = 'spa-racer.distances.v1';
/** Drives kept per duration. */
const KEEP = 10;

export interface LoggedDistance {
  readonly metres: number;
  readonly minutes: number;
  readonly weather: RaceWeather;
  readonly opponents: number;
  readonly stops: number;
  readonly driver: string;
  /** Milliseconds since 1970. */
  readonly date: number;
}

function isDistance(v: unknown): v is LoggedDistance {
  const d = v as LoggedDistance | null;
  return typeof d === 'object' && d !== null && Number.isFinite(d.metres) && d.metres > 0 && Number.isInteger(d.minutes) && d.minutes > 0
    && (d.weather in WEATHER || d.weather === 'changeable') && Number.isInteger(d.opponents) && Number.isInteger(d.stops) && typeof d.driver === 'string' && Number.isFinite(d.date);
}

/** The furthest drives of the endurance race, kept on this device per duration. */
export class DistanceLog {
  private drives: LoggedDistance[] = [];

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown;
      if (Array.isArray(saved)) this.drives = saved.filter(isDistance);
    } catch {
      // Storage missing or unreadable: start with an empty list.
    }
  }

  /** Furthest first. */
  best(minutes: number): LoggedDistance[] {
    return this.drives.filter((d) => d.minutes === minutes).sort((a, b) => b.metres - a.metres);
  }

  /** Adds a drive. Returns its place among those of the same duration, or 0 when it is not kept. */
  add(drive: LoggedDistance): number {
    const added = { ...drive, driver: cleanName(drive.driver) };
    this.drives.push(added);
    const kept = this.best(drive.minutes).slice(0, KEEP);
    this.drives = [...this.drives.filter((d) => d.minutes !== drive.minutes), ...kept];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.drives));
    } catch {
      // Storage unavailable: the list lasts for this session.
    }
    return kept.indexOf(added) + 1;
  }
}

export function formatDistance(metres: number): string {
  return `${(metres / 1000).toFixed(3)} km`;
}
