import type { LiveryId } from '../cars/Liveries.ts';
import { formatTime, type LapTiming } from '../physics/LapTiming.ts';
import type { VehiclePhysics } from '../physics/VehiclePhysics.ts';
import type { SpaSpline } from '../track/SpaSpline.ts';
import { WEATHER, type WeatherId } from '../weather/WeatherSystem.ts';
import { GhostRecorder, decodeGhost, encodeGhost, ghostAt, ghostTimeAt, type Ghost, type GhostPose } from './Ghost.ts';

const STORAGE_KEY = 'spa-racer.ghosts.v1';
const HASH_KEY = 'ghost';

export type RivalId = 'off' | 'own' | 'link';

/** State of the lap being driven that decides whether it may be shared. */
export interface LapConditions {
  readonly weather: WeatherId;
  readonly livery: LiveryId;
  readonly autopilot: boolean;
}

export interface LapResult {
  readonly message: string;
  readonly good: boolean;
  /** The lap is your best in this weather, or it beat the ghost. */
  readonly share: Ghost | null;
}

/** Records your laps, keeps the best per weather, and plays back a rival. */
export class GhostRace {
  rival: RivalId = 'off';
  /** Ghost from the link, once it has been read. */
  linked: Ghost | null = null;
  private readonly spline: SpaSpline;
  private readonly timing: LapTiming;
  private readonly recorder: GhostRecorder;
  private readonly own = new Map<WeatherId, Ghost>();
  private readonly codes: Partial<Record<WeatherId, string>> = {};
  private conditions: LapConditions = { weather: 'dry', livery: 'nordicSlate', autopilot: false };
  private clean = false;
  private readonly pose: GhostPose = { s: 0, lat: 0, yaw: 0 };

  constructor(spline: SpaSpline, timing: LapTiming, car: VehiclePhysics, onResult: (result: LapResult) => void) {
    this.spline = spline;
    this.timing = timing;
    this.recorder = new GhostRecorder(spline);
    timing.onLapStart = (over) => {
      this.clean = true;
      this.recorder.begin(over, car.projection.s, car.projection.lat, car.pose.yaw - car.frame.heading);
    };
    timing.onLapFinish = (time, valid) => {
      const result = this.finish(time, valid);
      if (result) onResult(result);
    };
  }

  /** Call after every timing step. */
  update(car: VehiclePhysics, now: LapConditions): void {
    if (!this.timing.running) {
      this.recorder.cancel();
      this.conditions = now;
      return;
    }
    // A lap counts only when you drove all of it yourself, in one kind of weather.
    if (now.autopilot || now.weather !== this.conditions.weather) this.clean = false;
    this.conditions = now;
    this.recorder.record(this.timing.time, car.projection.s, car.projection.lat, car.pose.yaw - car.frame.heading);
  }

  /** Your best shareable lap in this weather. */
  best(weather: WeatherId): Ghost | null {
    return this.own.get(weather) ?? null;
  }

  opponent(): Ghost | null {
    return this.rival === 'link' ? this.linked : this.rival === 'own' ? this.best(this.conditions.weather) : null;
  }

  /** Where the opponent is now, or null when there is nothing to show. */
  position(): GhostPose | null {
    const g = this.opponent();
    if (!g || !this.timing.running || this.timing.time > g.time) return null;
    return ghostAt(g, this.timing.time, this.pose);
  }

  /** Seconds behind (+) or ahead (-) of the opponent at this point of the lap. */
  gap(s: number): number | null {
    const g = this.opponent();
    return g && this.timing.running ? this.timing.time - ghostTimeAt(g, s) : null;
  }

  private finish(time: number, valid: boolean): LapResult | null {
    const { weather, livery } = this.conditions;
    const lap = this.recorder.finish(time, { weather, livery, name: '' });
    const opponent = this.opponent();
    if (!valid || !this.clean) return null;
    const previous = this.own.get(weather);
    const improved = lap !== null && (!previous || time < previous.time);
    if (improved) {
      this.own.set(weather, lap);
      void this.save(weather, lap);
    }
    if (opponent) {
      const margin = time - opponent.time;
      const won = margin < 0;
      const who = this.rival === 'link' ? ghostName(opponent) : 'your best lap';
      const message = won ? `You beat ${who} by ${(-margin).toFixed(3)} s` : `${(who[0] ?? '').toUpperCase()}${who.slice(1)} was ${margin.toFixed(3)} s faster`;
      return { message, good: won, share: won || improved ? lap : null };
    }
    return improved ? { message: `Best lap: ${formatTime(time)}`, good: true, share: lap } : null;
  }

  async link(g: Ghost, name: string): Promise<string> {
    const code = await encodeGhost({ ...g, name }, this.spline.length);
    return `${location.origin}${location.pathname}#${HASH_KEY}=${code}`;
  }

  /** Reads the ghost in the address. Resolves to false when there is none; throws when it is damaged. */
  async readLink(hash: string): Promise<boolean> {
    const code = new URLSearchParams(hash.replace(/^#/, '')).get(HASH_KEY);
    if (!code) return false;
    this.linked = await decodeGhost(code, this.spline.length);
    this.rival = 'link';
    return true;
  }

  async load(): Promise<void> {
    let saved: Partial<Record<WeatherId, unknown>>;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Record<WeatherId, unknown>>;
    } catch {
      // Storage blocked or unreadable: begin without earlier laps.
      return;
    }
    for (const weather of Object.keys(WEATHER) as WeatherId[]) {
      const code = saved[weather];
      if (typeof code !== 'string') continue;
      try {
        this.own.set(weather, await decodeGhost(code, this.spline.length));
        this.codes[weather] = code;
      } catch (error) {
        console.warn(`[GhostRace] The saved ${weather} lap could not be read and is ignored.`, error);
      }
    }
  }

  private async save(weather: WeatherId, g: Ghost): Promise<void> {
    this.codes[weather] = await encodeGhost(g, this.spline.length);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.codes));
    } catch {
      // Storage unavailable: the lap can still be shared during this session.
    }
  }
}

export function ghostName(g: Ghost): string {
  return g.name || 'your friend';
}
