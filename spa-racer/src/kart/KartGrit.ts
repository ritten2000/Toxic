import { Color, MathUtils, Vector3, type Matrix4 } from 'three';
import type { Kart } from './Kart.ts';
import { FEEL } from './KartFeel.ts';
import { KartStreaks, type Streak } from './KartStreaks.ts';

const RUBBER = new Color(0x0b0b0c);
const SPARK = [new Color(0xffd08a).multiplyScalar(3.2), new Color(0xff9a40).multiplyScalar(2.6)] as const;
const AIR = new Color(0xeaf3ff);
/** What lies on the road, place by place. */
export const DUST = { plain: new Color(0xa39c90), earth: new Color(0x9a7a52), coal: new Color(0x4b4640), sugar: new Color(0xf3e9d8) } as const;
export type Dust = keyof typeof DUST;

/** What a slide throws up, dust and crumbs of rubber, sparks when the floor of the kart touches, and the air that rushes past during a push. */
export class KartGrit {
  private readonly streaks = new KartStreaks(200, 'Grit');
  /** Sparks give their own light and the air is no dust: they are not dimmed in the dark. */
  private readonly bright = new KartStreaks(110, 'Sparks');
  readonly meshes = [this.streaks.mesh, this.bright.mesh];
  private readonly v = new Vector3();
  private readonly debt = { dust: 0, rubber: 0, sparks: 0, wind: 0 };
  private readonly kind: Streak = { size: 0, seconds: 0, grow: 0, clear: 0, fall: 0, drag: 0, specks: 0 };

  /** `dust` is null where nothing can blow up, `hit` how hard the floor just touched, 0..1, `light` how much daylight there is. */
  update(dt: number, kart: Kart, frame: Matrix4, dust: Dust | null, kerb: number, hit: number, light: number): void {
    const { debt } = this;
    const fast = MathUtils.clamp(kart.speed / 18, 0, 1);
    const grip = !kart.airborne && !kart.looping;
    const slide = grip ? (kart.sliding !== 0 ? 1 : kart.screech > 0.55 ? 0.35 * kart.screech : 0) * fast : 0;
    const { grit, wind } = FEEL;
    debt.dust += dt * grit * (dust && dust !== 'plain' ? 34 : dust ? 20 : 0) * slide;
    debt.rubber += dt * grit * 26 * slide;
    debt.sparks += grit * (dt * (kart.sliding !== 0 && grip ? 16 * kart.level * fast : 0) + dt * 18 * kerb * fast + 16 * hit);
    debt.wind += dt * wind * (kart.boost > 0 && !kart.looping ? 46 : 0);
    const [sin, cos] = [Math.sin(kart.course), Math.cos(kart.course)];
    for (; debt.dust >= 1; debt.dust--) this.puff(kart, frame, sin, cos, DUST[dust ?? 'plain']);
    for (; debt.rubber >= 1; debt.rubber--) this.crumb(kart, frame, sin, cos);
    for (debt.sparks = Math.min(18, debt.sparks); debt.sparks >= 1; debt.sparks--) this.spark(kart, frame, sin, cos);
    for (; debt.wind >= 1; debt.wind--) this.gust(kart, frame, sin, cos);
    this.streaks.move(dt, light);
    this.bright.move(dt, 1);
  }

  private wheel(frame: Matrix4, up: number): number {
    const { v, streaks } = this;
    const side = streaks.random() < 0.5 ? 1 : -1;
    v.set(side * (0.5 + 0.14 * streaks.random()), up, -0.58 - 0.12 * streaks.random()).applyMatrix4(frame);
    return side;
  }

  private puff(kart: Kart, frame: Matrix4, sin: number, cos: number, tint: Color): void {
    const { streaks, kind } = this;
    const out = this.wheel(frame, 0.1) * (0.3 + 0.8 * streaks.random());
    Object.assign(kind, { size: 0.16 + 0.14 * streaks.random(), seconds: 0.5 + 0.4 * streaks.random(), grow: 1.5, clear: 0.26, fall: -0.35, drag: 2.8 });
    const drag = kart.speed * 0.34;
    streaks.add(this.v, sin * drag + cos * out, 0.25 + 0.5 * streaks.random(), cos * drag - sin * out, tint, kind);
  }

  private crumb(kart: Kart, frame: Matrix4, sin: number, cos: number): void {
    const { streaks, kind } = this;
    const out = this.wheel(frame, 0.05) * (0.4 + 1.6 * streaks.random());
    Object.assign(kind, { size: 0.016 + 0.018 * streaks.random(), seconds: 0.3 + 0.3 * streaks.random(), grow: 0, clear: 1, fall: 9.8, drag: 0.6 });
    const drag = kart.speed * (0.3 + 0.35 * streaks.random());
    streaks.add(this.v, sin * drag + cos * out, 1 + 1.8 * streaks.random(), cos * drag - sin * out, RUBBER, kind);
  }

  private spark(kart: Kart, frame: Matrix4, sin: number, cos: number): void {
    const { bright, kind } = this;
    const out = this.wheel(frame, 0.04) * 1.4 * bright.random();
    Object.assign(kind, { size: 0.008 + 0.007 * bright.random(), seconds: 0.18 + 0.3 * bright.random(), grow: 0, clear: 1, fall: 9.8, drag: 0.9 });
    const drag = kart.speed * (0.45 + 0.35 * bright.random());
    bright.add(this.v, sin * drag + cos * out, 0.7 + 2 * bright.random() ** 2, cos * drag - sin * out, SPARK[bright.random() < 0.5 ? 0 : 1], kind);
  }

  /** A thread of air somewhere round the kart, never in front of the driver. */
  private gust(kart: Kart, frame: Matrix4, sin: number, cos: number): void {
    const { bright, kind, v } = this;
    const turn = (bright.random() * 1.3 - 0.15) * Math.PI;
    const wide = 1.5 + 2.2 * bright.random();
    v.set(Math.cos(turn) * wide, Math.max(0.15, 0.6 + Math.sin(turn) * wide * 0.75), 4 + 9 * bright.random()).applyMatrix4(frame);
    Object.assign(kind, { size: 0.01 + 0.008 * bright.random(), seconds: 0.2 + 0.16 * bright.random(), grow: 0, clear: 0.34, fall: 0, drag: 0 });
    const rush = -14 - kart.speed * 0.9;
    bright.add(v, sin * rush, 0, cos * rush, AIR, kind);
  }

  clear(): void {
    this.streaks.clear();
    this.bright.clear();
    Object.assign(this.debt, { dust: 0, rubber: 0, sparks: 0, wind: 0 });
  }
}
