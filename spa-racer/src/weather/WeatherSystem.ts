import { MathUtils } from 'three';
import { worldNoise } from '../core/Noise.ts';
import type { TrackCondition } from '../physics/TrackSurface.ts';

export type WeatherId = 'dry' | 'drizzle' | 'heavy' | 'drying';

interface WeatherTarget {
  readonly label: string;
  readonly rain: number;
  readonly cover: number;
  readonly storm: number;
  readonly fog: number;
  /** Seconds the automatic cycle stays here. */
  readonly hold: number;
  readonly next: WeatherId;
}

export const WEATHER: Record<WeatherId, WeatherTarget> = {
  dry: { label: 'Dry', rain: 0, cover: 0.15, storm: 0, fog: 0.00032, hold: 150, next: 'drizzle' },
  drizzle: { label: 'Drizzle', rain: 0.35, cover: 0.85, storm: 0.45, fog: 0.00085, hold: 60, next: 'heavy' },
  heavy: { label: 'Heavy rain', rain: 1, cover: 1, storm: 1, fog: 0.0019, hold: 100, next: 'drying' },
  drying: { label: 'Drying line', rain: 0, cover: 0.62, storm: 0.2, fog: 0.0007, hold: 140, next: 'dry' },
};

/**
 * Weather state machine. States only set targets; water on the road is integrated from
 * rainfall, drainage, evaporation and passing traffic, and feeds grip and rendering alike.
 */
export class WeatherSystem {
  state: WeatherId = 'dry';
  auto = false;
  /** Current rainfall, 0..1. */
  rain = 0;
  cover = WEATHER.dry.cover;
  storm = 0;
  fogDensity = WEATHER.dry.fog;
  /** Slow surge of wind and rain, about -1..1. */
  gust = 0;
  private clock = 0;
  private timer = 0;
  private readonly condition: TrackCondition;

  constructor(condition: TrackCondition) {
    this.condition = condition;
  }

  get label(): string {
    return WEATHER[this.state].label;
  }

  get wetTyres(): boolean {
    return this.condition.wetness > 0.3;
  }

  set(state: WeatherId): void {
    this.state = state;
    this.timer = 0;
  }

  /** Jumps to the settled condition of a state, for the debug panel and tests. */
  snap(state: WeatherId): void {
    this.set(state);
    const t = WEATHER[state];
    this.rain = t.rain;
    this.cover = t.cover;
    this.storm = t.storm;
    this.fogDensity = t.fog;
    const c = this.condition;
    [c.wetness, c.puddles, c.dryLine] = { dry: [0, 0, 0], drizzle: [0.6, 0.3, 0], heavy: [1, 1, 0], drying: [0.75, 0.5, 0.85] }[state] as [number, number, number];
  }

  /** Rain as it falls at this moment: showers come in waves. Water on the road follows the average instead. */
  get shower(): number {
    return MathUtils.clamp(this.rain * (0.86 + 0.42 * this.gust), 0, 1);
  }

  /** Fog banks: thicker and thinner patches that drift over the circuit when the weather is bad. */
  fogAt(x: number, z: number): number {
    const bank = worldNoise.fbm3(x / 520, z / 520, this.clock * 0.014, 2);
    return this.fogDensity * (1 + 0.75 * bank * Math.max(this.storm, this.cover * 0.4));
  }

  update(dt: number): void {
    this.timer += dt;
    this.clock += dt;
    this.gust = worldNoise.fbm2(this.clock * 0.16, 3.7, 3);
    if (this.auto && this.timer > WEATHER[this.state].hold) this.set(WEATHER[this.state].next);
    const t = WEATHER[this.state];
    const ease = 1 - Math.exp(-dt / 5);
    this.rain += (t.rain - this.rain) * (1 - Math.exp(-dt / 3.5));
    if (this.rain < 0.002 && t.rain === 0) this.rain = 0;
    this.cover += (t.cover - this.cover) * ease;
    this.storm += (t.storm - this.storm) * ease;
    this.fogDensity += (t.fog - this.fogDensity) * ease;

    const c = this.condition;
    const sun = 1 - this.storm;
    // Drizzle can only hold a partial film; heavy rain saturates the surface and fills hollows.
    const filmCap = MathUtils.clamp(this.rain * 1.8, 0, 1);
    if (c.wetness < filmCap) c.wetness = Math.min(filmCap, c.wetness + this.rain * 0.075 * dt);
    else c.wetness = Math.max(filmCap, c.wetness - (0.004 + 0.0055 * sun) * dt);
    const poolCap = MathUtils.smoothstep(this.rain, 0.08, 0.95);
    if (c.puddles < poolCap) c.puddles = Math.min(poolCap, c.puddles + this.rain * 0.03 * dt);
    else c.puddles = Math.max(poolCap, c.puddles - (0.003 + 0.004 * sun) * dt);
    // Cars sweep the line clear once the rain stops, and it floods again when it returns.
    if (this.rain < 0.05 && c.wetness > 0.01) c.dryLine = Math.min(1, c.dryLine + 0.017 * dt);
    else c.dryLine = Math.max(0, c.dryLine - (0.02 + this.rain * 0.2) * dt);
    if (c.wetness <= 0.01) c.dryLine = 0;
  }
}
