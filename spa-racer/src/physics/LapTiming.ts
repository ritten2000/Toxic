import { SECTOR_ENDS, type SpaSpline } from '../track/SpaSpline.ts';
import { Surface } from './TrackSurface.ts';
import type { VehiclePhysics } from './VehiclePhysics.ts';

export type SplitColour = 'none' | 'best' | 'slower';

const BIN = 10;
const STORAGE_KEY = 'spa-racer.best-laps.v2';
const NO_TIMES: readonly [number, number, number] = [0, 0, 0];

interface StoredBest {
  time: number;
  sectors: [number, number, number];
  trace: number[];
}

/** Lap, sector and live-delta timing with track-limits detection. */
export class LapTiming {
  lap = 0;
  time = 0;
  lastLap = 0;
  bestLap = 0;
  /** Current-lap sector times, 0 until completed. */
  readonly sectors: [number, number, number] = [0, 0, 0];
  readonly sectorColour: [SplitColour, SplitColour, SplitColour] = ['none', 'none', 'none'];
  sector = 0;
  /** Seconds against the best lap at the same track position. */
  delta = 0;
  hasDelta = false;
  lapValid = true;
  offTrack = false;
  running = false;
  /** Called on crossing the line, with the seconds since the exact crossing. */
  onLapStart: (over: number) => void = () => undefined;
  onLapFinish: (time: number, valid: boolean) => void = () => undefined;

  private readonly spline: SpaSpline;
  private readonly trace: Float32Array;
  private readonly bestTrace: Float32Array;
  private readonly bestSectors: [number, number, number] = [0, 0, 0];
  private readonly records: Record<string, StoredBest> = {};
  private category = 'solo-dry';
  /** False once the conditions change during a lap: such a lap belongs to no table. */
  private uniform = true;
  private prevS = 0;
  /** Distance driven since the last line crossing; guards against reversing over the line. */
  private progress = 0;
  private sectorStart = 0;
  private lastBin = -1;

  constructor(spline: SpaSpline) {
    this.spline = spline;
    const bins = Math.ceil(spline.length / BIN) + 1;
    this.trace = new Float32Array(bins);
    this.bestTrace = new Float32Array(bins);
    this.load();
  }

  /**
   * Chooses the table a lap counts for, such as 'solo-dry', 'race-heavy' or 'auto-dry'. Every kind of weather has its
   * own best, and laps by the autopilot never touch yours.
   */
  setCategory(category: string): void {
    if (category === this.category) return;
    this.category = category;
    this.uniform = false;
    this.show();
  }

  /** The lap under way still counts: inside the white lines and driven in one way and one kind of weather. */
  get counts(): boolean {
    return this.lapValid && this.uniform;
  }

  private show(): void {
    const best = this.records[this.category];
    this.bestLap = best?.time ?? 0;
    this.bestSectors.splice(0, 3, ...(best?.sectors ?? NO_TIMES));
    this.bestTrace.fill(0);
    if (best) this.bestTrace.set(best.trace);
  }

  /** Call after teleporting the car. Abandons the current lap. */
  restart(s: number): void {
    this.prevS = s;
    this.running = false;
    this.time = 0;
    this.progress = 0;
    this.hasDelta = false;
    this.clearLap();
  }

  private clearLap(): void {
    this.sectors.fill(0);
    this.sectorColour.fill('none');
    this.sector = 0;
    this.sectorStart = 0;
    this.lapValid = true;
    this.uniform = true;
    this.lastBin = -1;
  }

  update(dt: number, car: VehiclePhysics): void {
    const s = car.projection.s;
    const ds = this.spline.delta(this.prevS, s);

    // All four wheels beyond the white line and kerb is a cut.
    this.offTrack = !car.inPitLane && car.wheels.every((w) => w.surface.id !== Surface.Tarmac && w.surface.id !== Surface.Kerb);
    if (this.offTrack && this.running && car.speed > 8) this.lapValid = false;

    if (this.running) {
      this.time += dt;
      this.progress += ds;
    }
    const crossed = ds > 0 && this.prevS > this.spline.length * 0.75 && s < this.spline.length * 0.25;
    if (crossed) {
      // Fraction of this step spent after the line, for sub-step accuracy.
      const over = ds > 1e-6 ? (s / ds) * dt : 0;
      if (this.running && this.progress > this.spline.length * 0.9 && this.sector === 2) this.finishLap(this.time - over);
      this.clearLap();
      this.running = true;
      this.lap++;
      this.time = over;
      this.progress = s;
      this.onLapStart(over);
    } else if (this.running) {
      this.updateSplits(s);
    }
    this.prevS = s;
  }

  private updateSplits(s: number): void {
    if (this.sector < 2 && s > SECTOR_ENDS[this.sector as 0 | 1] && this.progress > SECTOR_ENDS[this.sector as 0 | 1] * 0.9) {
      this.closeSector(this.sector as 0 | 1, this.time);
      this.sector++;
    }
    const bin = Math.floor(s / BIN);
    if (bin > this.lastBin && bin - this.lastBin < 12) {
      for (let b = this.lastBin + 1; b <= bin; b++) this.trace[b] = this.time;
      this.lastBin = bin;
    }
    const f = s / BIN;
    const a = this.bestTrace[bin] ?? 0;
    const b = this.bestTrace[bin + 1] ?? 0;
    this.hasDelta = this.bestLap > 0 && b > 0;
    if (this.hasDelta) this.delta = this.time - (a + (b - a) * (f - bin));
  }

  private closeSector(i: 0 | 1 | 2, now: number): void {
    const t = now - this.sectorStart;
    this.sectors[i] = t;
    this.sectorStart = now;
    const best = this.bestSectors[i];
    this.sectorColour[i] = best === 0 || t < best ? 'best' : 'slower';
  }

  private finishLap(time: number): void {
    this.closeSector(2, time);
    this.lastLap = time;
    this.onLapFinish(time, this.lapValid);
    if (!this.lapValid || !this.uniform) return;
    for (const i of [0, 1, 2] as const) {
      if (this.bestSectors[i] === 0 || this.sectors[i] < this.bestSectors[i]) this.bestSectors[i] = this.sectors[i];
    }
    if (this.bestLap === 0 || time < this.bestLap) {
      this.bestLap = time;
      this.bestTrace.set(this.trace);
      for (let b = this.lastBin + 1; b < this.bestTrace.length; b++) this.bestTrace[b] = time;
      this.save();
    }
  }

  private save(): void {
    this.records[this.category] = { time: this.bestLap, sectors: [...this.bestSectors], trace: Array.from(this.bestTrace, (t) => Math.round(t * 1000) / 1000) };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch {
      // Private browsing or a full quota: the best lap simply stays in memory.
    }
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      for (const [category, best] of Object.entries(JSON.parse(raw) as Record<string, StoredBest>)) {
        if (best.trace.length === this.bestTrace.length && best.time > 0) this.records[category] = best;
      }
      this.show();
    } catch {
      // Storage missing, blocked by a sandboxed frame, or unreadable: start without a best lap.
    }
  }
}

export function formatTime(t: number): string {
  if (!(t > 0)) return '--:--.---';
  const ms = Math.round(t * 1000);
  const m = Math.floor(ms / 60000);
  return `${m}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
