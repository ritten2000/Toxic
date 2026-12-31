/** Poses per second, and the longest lap that is kept. */
const RATE = 15;
const LONGEST = 360;
/** Stored per pose: x, y, z and distance in centimetres, heading in thousandths of a radian. */
const FIELDS = 5;
const SCALE = [100, 100, 100, 1000, 100] as const;

export interface GhostPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** What is needed of a kart: where it is, and how far into the lap. */
export interface Rider extends Readonly<GhostPose> {
  readonly along: number;
}

/** One lap as a row of poses at a fixed rate. */
export class GhostLap {
  readonly time: number;
  private readonly data: readonly number[];
  private readonly count: number;

  private constructor(time: number, data: readonly number[]) {
    this.time = time;
    this.data = data;
    this.count = data.length / FIELDS;
  }

  static from(time: number, data: readonly number[]): GhostLap | null {
    const whole = data.length >= FIELDS * 2 && data.length % FIELDS === 0 && data.length <= FIELDS * (LONGEST * RATE + 2);
    return whole && time > 5 && time <= LONGEST && data.every((v) => Number.isFinite(v)) ? new GhostLap(time, data) : null;
  }

  static parse(text: string | null): GhostLap | null {
    if (text === null) return null;
    try {
      const { time, data } = JSON.parse(text) as { time?: unknown; data?: unknown };
      return typeof time === 'number' && Array.isArray(data) ? GhostLap.from(time, data as number[]) : null;
    } catch {
      // Not readable: the next good lap takes its place.
      return null;
    }
  }

  toString(): string {
    return JSON.stringify({ time: this.time, data: this.data });
  }

  private value(i: number, field: number): number {
    return this.data[i * FIELDS + field]! / SCALE[field]!;
  }

  /** Share of the way from pose `i` to the next; the last one was taken on the line, sooner than the others. */
  private share(i: number, t: number): number {
    const from = i / RATE;
    const to = i === this.count - 2 ? this.time : (i + 1) / RATE;
    return to > from ? Math.min(1, Math.max(0, (t - from) / (to - from))) : 1;
  }

  /** Where the ghost is, `t` seconds into the lap. False once it has finished. */
  at(t: number, out: GhostPose): boolean {
    if (t < 0 || t >= this.time) return false;
    const i = Math.min(this.count - 2, Math.floor(t * RATE));
    const f = this.share(i, t);
    const mix = (field: number): number => this.value(i, field) + (this.value(i + 1, field) - this.value(i, field)) * f;
    out.x = mix(0);
    out.y = mix(1);
    out.z = mix(2);
    const turn = this.value(i + 1, 3) - this.value(i, 3);
    out.yaw = this.value(i, 3) + Math.atan2(Math.sin(turn), Math.cos(turn)) * f;
    return true;
  }

  /** How far into the lap it is after `t` seconds. */
  along(t: number): number {
    const i = Math.min(this.count - 2, Math.max(0, Math.floor(t * RATE)));
    return this.value(i, 4) + (this.value(i + 1, 4) - this.value(i, 4)) * this.share(i, t);
  }

  /** The moment at which the ghost was this far into the lap. */
  when(along: number): number {
    let low = 0;
    let high = this.count - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (this.value(mid, 4) <= along) low = mid;
      else high = mid;
    }
    const step = this.value(high, 4) - this.value(low, 4);
    const f = step > 0.001 ? Math.min(1, Math.max(0, (along - this.value(low, 4)) / step)) : 0;
    const to = low === this.count - 2 ? this.time : (low + 1) / RATE;
    return low / RATE + (to - low / RATE) * f;
  }
}

/** Writes down the lap that is being driven. */
export class GhostRecorder {
  private readonly data: number[] = [];
  private whole = false;
  /** A kart that is knocked back has already been this far. */
  private furthest = 0;

  /** A new lap starts; one that began on the grid is no good as a ghost, so `whole` is false there. */
  begin(whole: boolean): void {
    this.data.length = 0;
    this.furthest = 0;
    this.whole = whole;
  }

  add(t: number, kart: Rider): void {
    this.furthest = Math.max(this.furthest, kart.along);
    const n = this.data.length / FIELDS;
    if (!this.whole || t < n / RATE) return;
    if (t > LONGEST) {
      this.begin(false);
      return;
    }
    this.push(kart);
  }

  /** The lap is over after `time` seconds. */
  end(time: number, kart: Rider): GhostLap | null {
    if (!this.whole) return null;
    this.push(kart);
    return GhostLap.from(time, [...this.data]);
  }

  private push(kart: Rider): void {
    [kart.x, kart.y, kart.z, kart.yaw, Math.max(this.furthest, kart.along)].forEach((v, k) => this.data.push(Math.round(v * SCALE[k]!)));
  }
}
