import { Color, Vector3, type Matrix4 } from 'three';
import type { Kart } from './Kart.ts';
import { KartStreaks, type Streak } from './KartStreaks.ts';

/** Karts further away than this throw up nothing that one would see. */
const FAR = 34;
const WATER = new Color(0.8, 0.88, 0.95);

/** Water behind the wheels: thin streaks that shoot out low, and a haze of the finest drops that hangs in the air a moment longer. */
export class KartSpray {
  private readonly streaks = new KartStreaks(320, 'Spray');
  readonly mesh = this.streaks.mesh;
  private readonly debt: number[] = [];
  private readonly v = new Vector3();
  private readonly kind: Streak = { size: 0, seconds: 0, grow: 0, clear: 0, fall: 0, drag: 0, specks: 1 };

  /** `bright` is how much light there is for the water to catch. Returns how much of it reaches the lens, 0..1. */
  update(dt: number, karts: readonly Kart[], frames: readonly Matrix4[], count: number, bright: number): number {
    const me = karts[0]!;
    let lens = 0;
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      const d = Math.hypot(kart.x - me.x, kart.y - me.y, kart.z - me.z);
      if (kart.spray <= 0 || kart.airborne || d > FAR) {
        this.debt[i] = 0;
        continue;
      }
      const fast = Math.min(1, kart.speed / 17);
      // Of its own wheels a little reaches the lens; right behind somebody else it is a shower.
      const ahead = (kart.x - me.x) * Math.sin(me.course) + (kart.z - me.z) * Math.cos(me.course);
      lens = Math.max(lens, fast * (i === 0 ? 0.62 : ahead > 0 ? Math.max(0, 1 - d / 9) : 0));
      this.debt[i] = Math.min(14, (this.debt[i] ?? 0) + (i === 0 ? 260 : 120) * fast * dt);
      while (this.debt[i]! >= 1) {
        this.debt[i]!--;
        this.drop(kart, frames[i]!, fast);
      }
    }
    this.streaks.move(dt, bright);
    return lens;
  }

  private drop(kart: Kart, frame: Matrix4, fast: number): void {
    const { v, streaks, kind } = this;
    const dice = (): number => streaks.random();
    const haze = dice() < 0.45;
    const side = dice() < 0.5 ? 1 : -1;
    // Most of it comes off the rear wheels, some is pushed aside by the front ones.
    const front = dice() < 0.28;
    v.set(side * (0.56 + 0.12 * dice()), 0.04 + (haze ? 0.1 : 0), (front ? 0.55 : -0.55) - 0.12 * dice()).applyMatrix4(frame);
    const out = side * fast * (front ? 2.6 + 2.2 * dice() : 0.5 + 1.7 * dice());
    const up = fast * (haze ? 1.5 + 1.8 * dice() : 1.5 + 3.2 * dice() ** 1.5);
    const drag = kart.speed * (haze ? 0.5 : 0.42 + 0.3 * dice());
    const [sin, cos] = [Math.sin(kart.course), Math.cos(kart.course)];
    kind.seconds = haze ? 0.6 + 0.6 * dice() : 0.32 + 0.3 * dice();
    kind.size = haze ? 0.34 + 0.3 * dice() : 0.012 + 0.016 * dice();
    kind.grow = haze ? 2.6 : 0;
    kind.clear = haze ? 0.8 : 0.95;
    kind.fall = haze ? 0.7 : 8.5;
    kind.drag = haze ? 3.4 : 0.7;
    streaks.add(v, sin * drag + cos * out, up, cos * drag - sin * out, WATER, kind);
  }

  clear(): void {
    this.streaks.clear();
    this.debt.length = 0;
  }
}
