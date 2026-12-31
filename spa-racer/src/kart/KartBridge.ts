import { MathUtils } from 'three';

/**
 * The old drawbridge of the port: two leaves that meet in the middle of the canal. `lane` is where the leaves end, metres
 * right of the middle; left of it lies a pontoon, always open, that dips `dip` metres. `open` is how far the leaves go up,
 * radians, and `cycle` how long they stay down, take to rise, stay up and take to come down, seconds.
 */
export const BRIDGE = { long: 11, lane: -1.05, dip: 0.45, open: 0.22, cycle: [5.5, 1.3, 3.6, 1.3], fast: 12, push: 0.5 } as const;

/** How much higher than the road one stands on the bridge, and its rise per metre. */
export interface Lift {
  up: number;
  tilt: number;
}

export class KartBridge {
  readonly from: number;
  readonly to: number;
  /** How far the leaves are up, radians. */
  angle = 0;
  /** -1 going down, 1 going up, 0 still. */
  moving = 0;
  private readonly lift: Lift = { up: 0, tilt: 0 };

  constructor(from: number) {
    this.from = from;
    this.to = from + BRIDGE.long;
  }

  /** The leaves follow the clock of the race, so everybody meets the same bridge. */
  set(time: number): void {
    const [down, rise, up, fall] = BRIDGE.cycle;
    let t = time % (down + rise + up + fall);
    this.moving = 0;
    let much = 0;
    if (t >= down) {
      t -= down;
      if (t < rise) {
        this.moving = 1;
        much = t / rise;
      } else if (t < rise + up) much = 1;
      else {
        this.moving = -1;
        much = 1 - (t - rise - up) / fall;
      }
    }
    this.angle = BRIDGE.open * MathUtils.smoothstep(much, 0, 1);
  }

  has(s: number): boolean {
    return s > this.from && s < this.to;
  }

  /** What a kart at `s` and `lat`, `high` metres above the road, has under its wheels. */
  under(s: number, lat: number, high: number): Lift {
    const { lift, from, to } = this;
    lift.up = lift.tilt = 0;
    if (s <= from || s >= to) return lift;
    if (lat > BRIDGE.lane) {
      const tilt = Math.tan(this.angle);
      const rising = s - from < to - s;
      const up = tilt * Math.min(s - from, to - s);
      // Far below the leaf one is on the pontoon still.
      if (up < high + 0.5) {
        lift.up = up;
        lift.tilt = rising ? tilt : -tilt;
        return lift;
      }
    }
    const u = (Math.PI * (s - from)) / BRIDGE.long;
    lift.up = -BRIDGE.dip * Math.sin(u) ** 2;
    lift.tilt = (-BRIDGE.dip * Math.PI * Math.sin(2 * u)) / BRIDGE.long;
    return lift;
  }
}
