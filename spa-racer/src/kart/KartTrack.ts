import { MathUtils } from 'three';

/** The hall: half its length and width, and the height of the roof, metres. */
export const HALL = { x: 61, z: 41, roof: 13 } as const;
/** Sideways grip of the slicks on the polished floor. */
export const GRIP = 1.85;
/** Half the width of the track between the barriers. */
export const HALF_WIDTH = 3.9;

/** Middle of the track: x, z and height in metres, in driving order. It starts on the long straight and crosses over itself once. */
const PLAN: readonly (readonly [number, number, number])[] = [
  [-30, -31, 0], [-10, -31, 0], [12, -31, 0], [32, -31, 0],
  // Up the ramp round the far end, then over the bridge.
  [47, -27, 0.3], [53, -15, 1.4], [49, -3, 2.7], [37, 1.5, 3.9], [22, 1, 4.6], [3, 0, 4.7],
  // Down the big drop to the left end.
  [-13, -0.5, 4.2], [-28, -1, 1.7], [-41, 0.5, 0.25], [-51, 8, 0], [-52, 20, 0], [-44, 29, 0],
  // The rollers along the back wall.
  [-31, 32, 0.15], [-23, 32, 1.5], [-15, 32, 0.1], [-7, 32, 1.6], [1, 32, 0.1], [10, 32, 1.8], [20, 32, 0.3],
  // Hairpin, a jump, and down under the bridge.
  [33, 32.5, 0], [42, 27, 0], [41, 18.5, 0], [32, 15, 0.5], [22, 15.5, 2.1], [12, 16, 0.4], [3.5, 12, 0], [1, 3, 0], [0, -7, 0],
  // Through the bubble tunnel and back.
  [-6, -14.5, 0], [-17, -16, 0], [-31, -15, 0], [-43, -15, 0], [-50.5, -20, 0], [-49, -28, 0], [-41, -31, 0],
];

const STEP = 0.5;

export interface KartSpot {
  x: number;
  y: number;
  z: number;
  /** Unit vector along the track, flat. */
  tx: number;
  tz: number;
  /** Rise per metre. */
  slope: number;
  /** Curvature of the line to follow and its distance from the middle, positive to the right. */
  line: number;
}

/** Where a kart is: metres from the start and metres right of the middle. */
export interface KartPlace {
  s: number;
  lat: number;
}

const at3 = (p0: number, p1: number, p2: number, p3: number, t: number): number =>
  0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

/** The indoor circuit as evenly spaced samples. Right of the middle is (-tz, tx), as on the big circuit. */
export class KartTrack {
  readonly count: number;
  readonly spacing: number;
  readonly length: number;
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly pz: Float32Array;
  readonly tx: Float32Array;
  readonly tz: Float32Array;
  readonly slope: Float32Array;
  readonly line: Float32Array;
  /** Speed that the grip allows along the line, m/s, for a driver who uses all of it. */
  readonly pace: Float32Array;
  /** The stretch under the arches of the tunnel. */
  readonly tunnel: readonly [number, number];

  constructor() {
    const n = PLAN.length;
    const fine: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [PLAN[(i + n - 1) % n]!, PLAN[i]!, PLAN[(i + 1) % n]!, PLAN[(i + 2) % n]!];
      for (let k = 0; k < 40; k++) {
        const t = k / 40;
        fine.push([at3(a[0], b[0], c[0], d[0], t), at3(a[1], b[1], c[1], d[1], t), Math.max(0, at3(a[2], b[2], c[2], d[2], t))]);
      }
    }
    fine.push(fine[0]!);
    const along = [0];
    for (let i = 1; i < fine.length; i++) along.push(along[i - 1]! + Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]));
    this.length = along[along.length - 1]!;
    this.count = Math.round(this.length / STEP);
    this.spacing = this.length / this.count;
    const make = (): Float32Array => new Float32Array(this.count);
    [this.px, this.py, this.pz, this.tx, this.tz, this.slope, this.line, this.pace] = [make(), make(), make(), make(), make(), make(), make(), make()];
    for (let i = 0, k = 0; i < this.count; i++) {
      const s = i * this.spacing;
      while (along[k + 1]! < s) k++;
      const t = (s - along[k]!) / (along[k + 1]! - along[k]!);
      this.px[i] = MathUtils.lerp(fine[k]![0], fine[k + 1]![0], t);
      this.pz[i] = MathUtils.lerp(fine[k]![1], fine[k + 1]![1], t);
      this.py[i] = MathUtils.lerp(fine[k]![2], fine[k + 1]![2], t);
    }
    // Round off what is left of the corners between the points of the plan.
    for (const values of [this.px, this.pz, this.py]) this.smooth(values, 5, 3);
    for (let i = 0; i < this.count; i++) {
      const a = this.wrapIndex(i - 1);
      const b = this.wrapIndex(i + 1);
      const dx = this.px[b]! - this.px[a]!;
      const dz = this.pz[b]! - this.pz[a]!;
      const d = Math.hypot(dx, dz);
      this.tx[i] = dx / d;
      this.tz[i] = dz / d;
      this.slope[i] = (this.py[b]! - this.py[a]!) / d;
    }
    this.findLine();
    this.findPace();
    this.tunnel = [this.nearest(-13, -16), this.nearest(-39, -14.8)];
  }

  wrap(s: number): number {
    const r = s % this.length;
    return r < 0 ? r + this.length : r;
  }

  private wrapIndex(i: number): number {
    return ((i % this.count) + this.count) % this.count;
  }

  private smooth(values: Float32Array, reach: number, times: number): void {
    for (let pass = 0; pass < times; pass++) {
      const from = values.slice();
      for (let i = 0; i < this.count; i++) {
        let sum = 0;
        for (let k = -reach; k <= reach; k++) sum += from[this.wrapIndex(i + k)]!;
        values[i] = sum / (reach * 2 + 1);
      }
    }
  }

  /** Way along the track of the spot nearest to a point on the ground. */
  nearest(x: number, z: number): number {
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < this.count; i++) {
      const d = (this.px[i]! - x) ** 2 + (this.pz[i]! - z) ** 2;
      if (d < least) [least, best] = [d, i];
    }
    return best * this.spacing;
  }

  /** Pulls a string through the track: every point moves to where the path bends least. */
  private findLine(): void {
    const { count: n, line } = this;
    const room = HALF_WIDTH - 1.05;
    const h = 8;
    for (let pass = 0; pass < 900; pass++) {
      for (let i = pass % 2; i < n; i += 2) {
        const a = this.wrapIndex(i - h);
        const b = this.wrapIndex(i + h);
        const x = (this.px[a]! - this.tz[a]! * line[a]! + this.px[b]! - this.tz[b]! * line[b]!) / 2 - this.px[i]!;
        const z = (this.pz[a]! + this.tx[a]! * line[a]! + this.pz[b]! + this.tx[b]! * line[b]!) / 2 - this.pz[i]!;
        const want = -x * this.tz[i]! + z * this.tx[i]!;
        line[i] = MathUtils.clamp(line[i]! + (want - line[i]!) * 0.6, -room, room);
      }
    }
    this.smooth(line, 4, 2);
  }

  /** The speed a corner allows, then backwards through the braking. */
  private findPace(): void {
    const { count: n, pace, line } = this;
    const x = (i: number): number => this.px[this.wrapIndex(i)]! - this.tz[this.wrapIndex(i)]! * line[this.wrapIndex(i)]!;
    const z = (i: number): number => this.pz[this.wrapIndex(i)]! + this.tx[this.wrapIndex(i)]! * line[this.wrapIndex(i)]!;
    const h = 5;
    for (let i = 0; i < n; i++) {
      const [ax, az, bx, bz] = [x(i) - x(i - h), z(i) - z(i - h), x(i + h) - x(i), z(i + h) - z(i)];
      const la = Math.hypot(ax, az);
      const lb = Math.hypot(bx, bz);
      const k = Math.abs(Math.asin(MathUtils.clamp((ax * bz - az * bx) / (la * lb), -1, 1))) / ((la + lb) / 2);
      pace[i] = Math.min(30, Math.sqrt((GRIP * 0.95 * 9.81) / Math.max(k, 1e-4)));
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n - 1; i >= 0; i--) pace[i] = Math.min(pace[i]!, Math.sqrt(pace[(i + 1) % n]! ** 2 + 2 * 7 * this.spacing));
    }
  }

  static createSpot(): KartSpot {
    return { x: 0, y: 0, z: 0, tx: 0, tz: 1, slope: 0, line: 0 };
  }

  sample(s: number, out: KartSpot): KartSpot {
    const f = this.wrap(s) / this.spacing;
    const i = Math.floor(f) % this.count;
    const j = (i + 1) % this.count;
    const t = f - Math.floor(f);
    out.x = this.px[i]! + (this.px[j]! - this.px[i]!) * t;
    out.y = this.py[i]! + (this.py[j]! - this.py[i]!) * t;
    out.z = this.pz[i]! + (this.pz[j]! - this.pz[i]!) * t;
    const tx = this.tx[i]! + (this.tx[j]! - this.tx[i]!) * t;
    const tz = this.tz[i]! + (this.tz[j]! - this.tz[i]!) * t;
    const d = Math.hypot(tx, tz);
    out.tx = tx / d;
    out.tz = tz / d;
    out.slope = this.slope[i]! + (this.slope[j]! - this.slope[i]!) * t;
    out.line = this.line[i]! + (this.line[j]! - this.line[i]!) * t;
    return out;
  }

  /**
   * Follows a point that was at `place` a moment ago. It looks only close to there: where the track crosses itself, the
   * nearest piece may be the one on the other floor.
   */
  follow(x: number, z: number, place: KartPlace): KartPlace {
    let i = Math.round(this.wrap(place.s) / this.spacing) % this.count;
    const gap = (k: number): number => (this.px[k]! - x) ** 2 + (this.pz[k]! - z) ** 2;
    let least = gap(i);
    for (let moved = 0; moved < 24; moved++) {
      const next = this.wrapIndex(i + 1);
      const back = this.wrapIndex(i - 1);
      const a = gap(next);
      const b = gap(back);
      if (a >= least && b >= least) break;
      i = a < b ? next : back;
      least = Math.min(a, b);
    }
    const dx = x - this.px[i]!;
    const dz = z - this.pz[i]!;
    place.s = this.wrap(i * this.spacing + dx * this.tx[i]! + dz * this.tz[i]!);
    place.lat = -dx * this.tz[i]! + dz * this.tx[i]!;
    return place;
  }

  /** Signed way from `a` to `b` by the shortest side, metres. */
  between(a: number, b: number): number {
    const d = this.wrap(b - a);
    return d > this.length / 2 ? d - this.length : d;
  }
}
