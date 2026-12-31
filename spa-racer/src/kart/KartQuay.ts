import { MathUtils, Vector4 } from 'three';
import type { Kart } from './Kart.ts';
import { BRIDGE } from './KartBridge.ts';
import { KartTrack } from './KartTrack.ts';

/**
 * The crane over the road. `ahead`: metres before its middle where the load hangs; `trolley`: how high the cables begin;
 * `size`: how large the load is beside the crane; `deep`: from the hook block to the bottom of the load, `r`: room it takes.
 * `beat`: seconds between two dips, of which it hangs low for `low`.
 */
export const CRANE = { ahead: 8.47, trolley: 22, size: 0.62, deep: 6.22, r: 1.35, swing: 2.35, pace: 0.95, beat: 8.5, low: 3.4, high: 3.1 } as const;
/** A post with a hat between the leaves and the pontoon. */
export const POST = { before: 1.1, r: 0.34 } as const;

export interface Puddle {
  readonly s: number;
  readonly lat: number;
  /** Half its length along the road and half its width. */
  readonly long: number;
  readonly wide: number;
}

/** What the port does to a race: a drawbridge that is also a ramp, a load that swings low over the road, and water to slide through. */
export class KartQuay {
  time = 0;
  readonly puddles: readonly Puddle[];
  /** The load: metres along the track and beside the middle, how high its underside is, and how much its shadow shows. */
  readonly load = new Vector4();
  private readonly track: KartTrack;
  private readonly spot = KartTrack.createSpot();
  private readonly post = { x: 0, z: 0 };

  constructor(track: KartTrack) {
    this.track = track;
    const [from] = track.yard;
    const pool = (s: number, lat: number, long: number, wide: number): Puddle => ({ s, lat, long, wide });
    this.puddles = [
      pool(from + 52, 2.6, 5, 1.6), pool(from + 82, 1.2, 6, 2.2), pool(from + 128, 0.4, 5, 1.9), pool(track.stack[1] + 6, 1.4, 4.5, 1.8),
      pool(track.crane + 24, 2.4, 6, 1.7), pool(track.crane + 47, 2, 6.5, 2.1),
    ];
    const { spot, post } = this;
    track.sample(track.bridge.from - POST.before, spot);
    post.x = spot.x - spot.tz * BRIDGE.lane;
    post.z = spot.z + spot.tx * BRIDGE.lane;
    this.reset();
  }

  reset(): void {
    this.time = 0;
    this.move();
  }

  private move(): void {
    const { time, track, load } = this;
    track.bridge.set(time);
    const t = time % CRANE.beat;
    const low = MathUtils.smoothstep(t, 1.6, 2.8) * (1 - MathUtils.smoothstep(t, 2.8 + CRANE.low, 4 + CRANE.low));
    load.set(track.crane - CRANE.ahead + 0.5 * Math.sin(time * 1.31), CRANE.swing * Math.sin(time * CRANE.pace), MathUtils.lerp(CRANE.high, 0.28, low), MathUtils.lerp(0.45, 0.9, low));
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    this.time += dt;
    this.move();
    const { track, load, puddles, post } = this;
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      const { s, lat } = kart.place;
      if (!track.within(track.yard, s)) continue;
      const { tx, tz } = kart.spot;
      this.cross(kart);
      // Beside the leaves there is the pontoon, and between them a post.
      const [px, pz] = [kart.x - post.x, kart.z - post.z];
      const near = Math.hypot(px, pz);
      if (near < POST.r + 0.6 && near > 1e-4 && kart.y < 1) kart.bounce(px / near, pz / near, POST.r + 0.6 - near);
      // The load: soft enough to send a kart aside, as everything in this port is.
      const [along, beside] = [track.between(load.x, s), lat - load.y];
      const d = Math.hypot(along, beside);
      if (d < CRANE.r + 0.6 && d > 1e-4 && kart.y - kart.spot.y < load.z + CRANE.deep * 0.4 && kart.y - kart.spot.y + 1.05 > load.z) {
        const [a, b] = [along / d, beside / d];
        kart.bounce(a * tx - b * tz, a * tz + b * tx, CRANE.r + 0.6 - d);
      }
      if (kart.airborne) continue;
      for (const p of puddles) {
        if ((track.between(p.s, s) / p.long) ** 2 + ((lat - p.lat) / p.wide) ** 2 > 1) continue;
        kart.slick = Math.max(kart.slick, 0.12);
        if (kart.speed > 4) kart.spray = 0.12;
        // A slide through the water counts for more.
        if (kart.sliding !== 0) kart.slideTime += dt * 0.8;
      }
    }
  }

  /** Over the top of open leaves with some speed: a push. Whoever ends up below them goes back to the pontoon. */
  private cross(kart: Kart): void {
    const { bridge } = this.track;
    const { s, lat } = kart.place;
    if (!bridge.has(s) || lat < BRIDGE.lane) return;
    const middle = (bridge.from + bridge.to) / 2;
    const high = kart.y - kart.spot.y;
    if (bridge.angle > BRIDGE.open * 0.5 && kart.speed > BRIDGE.fast && Math.abs(s - middle) < 0.8 && high > 0.5) kart.boost = Math.max(kart.boost, BRIDGE.push);
    if (Math.tan(bridge.angle) * Math.min(s - bridge.from, bridge.to - s) > high + 0.5) kart.bounce(kart.spot.tz, -kart.spot.tx, 0.05);
  }
}
