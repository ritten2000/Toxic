import type { WeatherId } from '../weather/WeatherSystem.ts';

const STORAGE_KEY = 'spa-racer.records.v1';

export type RaceWeather = WeatherId | 'changeable';

export interface RaceRecord {
  starts: number;
  wins: number;
  podiums: number;
  best: number;
}

/** Race results driven by yourself, kept per weather and race length. */
export class Records {
  private readonly races: Record<string, RaceRecord> = {};

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, RaceRecord>;
      for (const [key, r] of Object.entries(saved)) if (r.starts > 0 && r.best > 0) this.races[key] = r;
    } catch {
      // Storage missing or unreadable: start with empty statistics.
    }
  }

  /** `kind` is the number of laps, or a name for another sort of race. */
  get(weather: RaceWeather, kind: number | string): RaceRecord | null {
    return this.races[`${weather}-${kind}`] ?? null;
  }

  add(weather: RaceWeather, kind: number | string, position: number): RaceRecord {
    const r = (this.races[`${weather}-${kind}`] ??= { starts: 0, wins: 0, podiums: 0, best: position });
    r.starts++;
    if (position === 1) r.wins++;
    if (position <= 3) r.podiums++;
    r.best = Math.min(r.best, position);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.races));
    } catch {
      // Storage unavailable: the statistics last for this session.
    }
    return r;
  }
}
