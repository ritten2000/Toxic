import { MathUtils } from 'three';
import { PAINTED_RUNOFF, PIT_LANE, smoothPeriodic, type SpaSpline, type TrackFrame } from '../track/SpaSpline.ts';

/** Tyre stacks line the rail wherever the gravel trap is wider than this. */
export const STACK_MIN_GRAVEL = 5;
/** Rail to inner face of the stacks, in metres. */
export const STACK_DEPTH = 1;

export const Surface = {
  Tarmac: 0,
  Kerb: 1,
  Runoff: 2,
  Grass: 3,
  Gravel: 4,
  Pit: 5,
} as const;
export type SurfaceId = (typeof Surface)[keyof typeof Surface];

export interface SurfaceSample {
  id: SurfaceId;
  /** Friction multiplier relative to dry tarmac. */
  grip: number;
  /** Rolling-resistance coefficient. */
  rolling: number;
  /** Local standing water, 0..1. */
  water: number;
  /** Local wetness, 0..1. */
  wet: number;
  /** Road surface displacement under the wheel, metres. */
  bump: number;
}

export interface TrackCondition {
  /** Global film of water, 0..1. */
  wetness: number;
  /** Fill level of the puddle field, 0..1. */
  puddles: number;
  /** How far the racing line has dried relative to the rest, 0..1. */
  dryLine: number;
}

const DRY_GRIP: Record<SurfaceId, number> = { 0: 1, 1: 0.93, 2: 0.97, 3: 0.46, 4: 0.5, 5: 0.98 };
const WET_GRIP: Record<SurfaceId, number> = { 0: 0.84, 1: 0.6, 2: 0.79, 3: 0.32, 4: 0.46, 5: 0.84 };
const ROLLING: Record<SurfaceId, number> = { 0: 0.012, 1: 0.016, 2: 0.013, 3: 0.09, 4: 0.34, 5: 0.012 };

export const KERB_WIDTH = 1.4;

/**
 * Tileable noise shared by the CPU (grip) and the GPU (AsphaltPBR samples it as a texture),
 * so the puddles the player sees are exactly the ones the tyres feel.
 */
export class PuddleField {
  readonly size = 128;
  /** World metres covered by one tile. */
  readonly tile = 25;
  readonly data: Uint8Array;

  constructor() {
    const n = this.size;
    this.data = new Uint8Array(n * n);
    const values = new Float32Array(n * n);
    let seed = 1337;
    const rnd = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    let amp = 1;
    for (const cells of [4, 8, 16, 32]) {
      const grid = Float32Array.from({ length: cells * cells }, rnd);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const gx = (x / n) * cells;
          const gy = (y / n) * cells;
          const ix = Math.floor(gx);
          const iy = Math.floor(gy);
          const fx = MathUtils.smoothstep(gx - ix, 0, 1);
          const fy = MathUtils.smoothstep(gy - iy, 0, 1);
          const g = (a: number, b: number): number => grid[(b % cells) * cells + (a % cells)]!;
          const top = MathUtils.lerp(g(ix, iy), g(ix + 1, iy), fx);
          const bot = MathUtils.lerp(g(ix, iy + 1), g(ix + 1, iy + 1), fx);
          values[y * n + x]! += amp * MathUtils.lerp(top, bot, fy);
        }
      }
      amp *= 0.5;
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of values) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let i = 0; i < values.length; i++) this.data[i] = Math.round(((values[i]! - lo) / (hi - lo)) * 255);
  }

  private bilinear(u: number, v: number): number {
    const n = this.size;
    // Texel centres sit at +0.5, as in GL linear filtering.
    const x = (u - Math.floor(u)) * n - 0.5;
    const y = (v - Math.floor(v)) * n - 0.5;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const at = (a: number, b: number): number => this.data[((b + n) % n) * n + ((a + n) % n)]! / 255;
    return MathUtils.lerp(
      MathUtils.lerp(at(ix, iy), at(ix + 1, iy), fx),
      MathUtils.lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx),
      fy,
    );
  }

  /** Must stay in lock-step with puddleMask() in AsphaltPBR.ts. */
  depth(x: number, z: number, level: number): number {
    if (level <= 0.001) return 0;
    const u = x / this.tile;
    const v = z / this.tile;
    const n = this.bilinear(u, v) * 0.7 + this.bilinear(u * 0.37 + 0.31, v * 0.37 + 0.77) * 0.3;
    const threshold = 0.86 - level * 0.28;
    return MathUtils.smoothstep(n, threshold - 0.035, threshold + 0.06);
  }
}

/** Per-sample lateral layout of the circuit, shared by the mesh builder and the physics. */
export class TrackSurface {
  readonly spline: SpaSpline;
  readonly puddles = new PuddleField();
  readonly kerbL: Float32Array;
  readonly kerbR: Float32Array;
  /** Paved width beyond the track edge; never less than the kerb foundation. */
  readonly runoffL: Float32Array;
  readonly runoffR: Float32Array;
  /** Gravel width beyond the run-off. */
  readonly gravelL: Float32Array;
  readonly gravelR: Float32Array;
  /** How far tyre stacks stand in front of the rail, eased in and out so a sliding car never meets a step. */
  readonly stackL: Float32Array;
  readonly stackR: Float32Array;
  readonly condition: TrackCondition = { wetness: 0, puddles: 0, dryLine: 0 };

  constructor(spline: SpaSpline) {
    this.spline = spline;
    const n = spline.count;
    const make = (): Float32Array => new Float32Array(n);
    this.kerbL = make();
    this.kerbR = make();
    this.runoffL = make();
    this.runoffR = make();
    this.gravelL = make();
    this.gravelR = make();

    const outL = make();
    const outR = make();
    for (let i = 0; i < n; i++) {
      const k = spline.curvature[i]!;
      const severity = MathUtils.smoothstep(Math.abs(k), 1 / 420, 1 / 110);
      if (severity <= 0) continue;
      // Run-off opens before the apex and stays open well past the exit.
      const dst = k > 0 ? outL : outR;
      for (let o = -30; o <= 45; o++) {
        const j = (i + o + n) % n;
        const fall = 1 - MathUtils.smoothstep(o < 0 ? -o / 30 : o / 45, 0.45, 1);
        dst[j] = Math.max(dst[j]!, severity * fall);
      }
    }
    for (let i = 0; i < n; i++) {
      const hw = spline.halfWidth[i]!;
      const line = spline.racingLine[i]!;
      const curved = Math.max(Math.abs(spline.curvature[i]!), Math.abs(spline.curvature[(i + 12) % n]!),
        Math.abs(spline.curvature[(i - 12 + n) % n]!));
      const reach = (d: number): number =>
        (1 - MathUtils.smoothstep(d, 2.1, 3)) * MathUtils.smoothstep(curved, 1 / 650, 1 / 400);
      this.kerbR[i] = reach(hw - line);
      this.kerbL[i] = reach(hw + line);
      const roomL = spline.extentL[i]! - hw - 2;
      const roomR = spline.extentR[i]! - hw - 2;
      this.runoffL[i] = Math.max(KERB_WIDTH, Math.min(outL[i]! * 9, roomL * 0.5));
      this.runoffR[i] = Math.max(KERB_WIDTH, Math.min(outR[i]! * 9, roomR * 0.5));
      this.gravelL[i] = Math.min(outL[i]! * 14, Math.max(0, roomL - this.runoffL[i]! - 2));
      this.gravelR[i] = Math.min(outR[i]! * 14, Math.max(0, roomR - this.runoffR[i]! - 2));
      const s = i * spline.spacing;
      const painted = MathUtils.smoothstep(Math.min(s - PAINTED_RUNOFF.from, PAINTED_RUNOFF.to - s), 0, PAINTED_RUNOFF.ease);
      if (painted > 0) {
        this.runoffL[i] = MathUtils.lerp(this.runoffL[i]!, roomL + 1.5, painted);
        this.gravelL[i] = 0;
      }
      const pit = spline.pitBlend(i * spline.spacing);
      if (pit > 0) {
        this.kerbR[i] = 0;
        this.runoffR[i] = Math.max(KERB_WIDTH, pit * (PIT_LANE.inner + PIT_LANE.width - hw));
        this.gravelR[i] = 0;
      }
    }
    const depth = (gravel: Float32Array): Float32Array => {
      const raw = make();
      for (let i = 0; i < n; i++) {
        for (let o = -7; o <= 7; o++) if (gravel[(i + o + n) % n]! > STACK_MIN_GRAVEL) raw[i] = STACK_DEPTH;
      }
      return smoothPeriodic(raw, 3, 2);
    };
    this.stackL = depth(this.gravelL);
    this.stackR = depth(this.gravelR);
  }

  static createSample(): SurfaceSample {
    return { id: Surface.Tarmac, grip: 1, rolling: 0.012, water: 0, wet: 0, bump: 0 };
  }

  sample(frame: TrackFrame, s: number, lat: number, x: number, z: number, out: SurfaceSample): SurfaceSample {
    const i = Math.floor(this.spline.wrap(s) / this.spline.spacing) % this.spline.count;
    const right = lat > 0;
    const beyond = Math.abs(lat) - frame.halfWidth;
    let id: SurfaceId = Surface.Tarmac;
    if (beyond > 0) {
      const kerb = right ? this.kerbR[i]! : this.kerbL[i]!;
      const runoff = right ? this.runoffR[i]! : this.runoffL[i]!;
      const gravel = right ? this.gravelR[i]! : this.gravelL[i]!;
      if (right && lat > PIT_LANE.wall && this.spline.pitBlend(s) >= 1 && beyond < runoff) id = Surface.Pit;
      else if (kerb > 0.5 && beyond < KERB_WIDTH) id = Surface.Kerb;
      else if (beyond < runoff) id = Surface.Runoff;
      else if (beyond < runoff + gravel) id = Surface.Gravel;
      else id = Surface.Grass;
    }
    out.id = id;

    const c = this.condition;
    const offLine = (lat - frame.racingLine) / 1.7;
    const dried = c.dryLine * Math.exp(-offLine * offLine);
    const wet = c.wetness * (1 - dried);
    const paved = id !== Surface.Grass && id !== Surface.Gravel;
    const water = paved ? this.puddles.depth(x, z, c.puddles) * (1 - dried) : 0;
    out.wet = wet;
    out.water = water;
    // The first film of water costs the most grip; standing water then aquaplanes.
    const film = 1 - (1 - wet) * (1 - wet);
    out.grip = MathUtils.lerp(DRY_GRIP[id], WET_GRIP[id], film) * (1 - 0.2 * water);
    out.rolling = ROLLING[id] + water * 0.015;

    let bump = 0.0011 * Math.sin(s * 1.93 + lat) + 0.0014 * Math.sin(s * 0.71);
    if (id === Surface.Kerb) bump += 0.014 + 0.008 * Math.sin(s * 7.1);
    else if (id === Surface.Grass) bump += 0.009 * Math.sin(s * 1.3 + lat * 2.1) + 0.006 * Math.sin(s * 3.7);
    else if (id === Surface.Gravel) bump += -0.02 + 0.011 * Math.sin(s * 2.9 + lat * 3.3);
    out.bump = bump;
    return out;
  }
}
