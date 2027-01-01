import { MathUtils, Matrix4, Vector2, Vector3, type PerspectiveCamera } from 'three';
import type { Kart } from './Kart.ts';
import { HALF_WIDTH } from './KartTrack.ts';

/**
 * Everything that makes speed felt. None of it touches how the kart drives: it only reads the kart, and the camera, the
 * lens, the particles, the road and the sound do something with it. The panel in KartTuning.ts changes these live.
 */
export const FEEL = {
  /** Speed that counts as flat out, m/s: a little more than a kart reaches on the flat, so that a push still adds to it. */
  top: 24,
  /** Angle of view standing still and flat out, degrees, and how quickly it follows, 1/s. */
  fovSlow: 65,
  fovFast: 85,
  fovEase: 4,
  /** Metres that the camera stays behind for every m/s it has to catch up, and the seconds that takes. */
  lag: 0.16,
  lagTime: 0.45,
  /** How far the picture leans at full grip, degrees. */
  roll: 3.2,
  /** Trembling during a push, and over a kerb. */
  shakeBoost: 0.16,
  shakeKerb: 0.3,
  /** How much the camera feels of the road below and of a landing, 0 for nothing. */
  ground: 1,
  /** Share of the top speed from which the lines and the radial blur begin. */
  from: 0.7,
  lines: 0.3,
  radial: 0.35,
  /** Thousandths of a second that the shutter stays open. */
  shutter: 11,
  /** Dust, crumbs and sparks of a slide, and the streaks of air during a push. */
  grit: 1,
  wind: 1,
  /** Bands, seams and dashes on the road. */
  marks: 1,
  /** How strongly every world has its own colours, 0 for none of it. */
  grade: 1,
  /** Wind round the helmet, how far its tone opens, and how far the exhaust opens with speed. */
  air: 1,
  hiss: 1,
  open: 1,
};
export type Feel = typeof FEEL;
export type FeelKey = keyof Feel;
export const FEEL_DEFAULTS: Readonly<Feel> = { ...FEEL };
const SAVE = 'spabrace.kart.feel.v1';

export function readFeel(): void {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE) ?? '{}') as Record<string, unknown>;
    for (const key of Object.keys(FEEL) as FeelKey[]) {
      const value = saved[key];
      if (typeof value === 'number' && Number.isFinite(value)) FEEL[key] = value;
    }
  } catch {
    // Nothing saved, or not readable: the defaults are fine.
  }
}

export function saveFeel(): void {
  try {
    // Only what differs, so that better defaults still arrive.
    localStorage.setItem(SAVE, JSON.stringify(Object.fromEntries((Object.keys(FEEL) as FeelKey[]).filter((key) => FEEL[key] !== FEEL_DEFAULTS[key]).map((key) => [key, FEEL[key]]))));
  } catch {
    // A private window keeps nothing.
  }
}

/** What the lens has to know about the way the picture moves. */
export interface Rush {
  /** From a place seen by the camera now to where it was in the picture before. */
  readonly back: Matrix4;
  /** Half the picture at one metre. */
  readonly ray: Vector2;
  /** The way up as the camera sees it, and how high above the road it hangs. */
  readonly up: Vector3;
  high: number;
  /** Where the kart goes to, in the picture, 0..1. */
  readonly focus: Vector2;
  /** Share of the way between two pictures that is blurred, strength of the radial blur and of the lines. */
  shutter: number;
  radial: number;
  lines: number;
}

/** Follows the kart of the player and turns its speed into numbers for the rest. */
export class KartFeel {
  readonly rush: Rush = { back: new Matrix4(), ray: new Vector2(1, 1), up: new Vector3(0, 1, 0), high: 1.2, focus: new Vector2(0.5, 0.5), shutter: 0, radial: 0, lines: 0 };
  /** Speed as a share of the top, 0..1, and how far that is above the speed from which lines show, 0..1. */
  pace = 0;
  over = 0;
  /** How much the kart rides on a kerb, 0..1. */
  kerb = 0;
  /** Metres that the camera hangs back. */
  behind = 0;
  /** Lean of the picture, radians. */
  roll = 0;
  private slow = 0;
  private push = 0;
  private readonly was = new Matrix4();
  private readonly eye = new Vector3();
  private readonly v = new Vector3();
  private known = false;

  update(dt: number, me: Kart, cut: boolean): void {
    this.pace = MathUtils.clamp(me.speed / FEEL.top, 0, 1);
    this.over = MathUtils.clamp((this.pace - FEEL.from) / Math.max(0.01, 1 - FEEL.from), 0, 1);
    if (cut) {
      this.slow = me.speed;
      this.roll = this.push = 0;
      this.known = false;
    }
    this.slow += (me.speed - this.slow) * (1 - Math.exp(-dt / Math.max(0.05, FEEL.lagTime)));
    this.behind = MathUtils.clamp((me.speed - this.slow) * FEEL.lag, -0.4, 0.75);
    const { spot, place } = me;
    // The kerb lies on the inside of a bend; the kart is a metre and a half wide.
    const inside = Math.abs(spot.bend) > 0.016 && Math.sign(place.lat) === Math.sign(spot.bend);
    const on = inside && !me.airborne && me.track.half(place.s) === HALF_WIDTH && !me.looping ? MathUtils.smoothstep(Math.abs(place.lat) + 0.62, HALF_WIDTH - 0.42, HALF_WIDTH - 0.2) * MathUtils.smoothstep(me.speed, 3, 12) : 0;
    this.kerb += (on - this.kerb) * (1 - Math.exp(-dt * 18));
    this.push += ((me.boost > 0 ? 1 : 0) - this.push) * (1 - Math.exp(-dt * 6));
    // A kart pulls about two g: that is the full lean.
    const pull = me.airborne || me.looping ? 0 : MathUtils.clamp((me.bend * me.speed * me.speed) / 19, -1, 1);
    this.roll += (pull * MathUtils.degToRad(FEEL.roll) - this.roll) * (1 - Math.exp(-dt * 4.5));
  }

  /** Trembling that goes on for as long as its cause does, 0..1. */
  get shake(): number {
    return this.push * FEEL.shakeBoost + this.kerb * FEEL.shakeKerb;
  }

  /** The angle of view at this speed: straight up with it. */
  get fov(): number {
    return MathUtils.lerp(FEEL.fovSlow, FEEL.fovFast, this.pace);
  }

  /** Call when the camera stands where the next picture is taken from. `still` for a view that is not a drive. */
  look(dt: number, me: Kart, camera: PerspectiveCamera, still: boolean): void {
    const { rush, was, eye, v } = this;
    camera.updateMatrixWorld();
    const jump = eye.distanceToSquared(camera.position) > 9;
    eye.copy(camera.position);
    const moving = this.known && !jump && !still;
    rush.back.multiplyMatrices(camera.projectionMatrix, was).multiply(camera.matrixWorld);
    was.copy(camera.matrixWorldInverse);
    this.known = true;
    rush.ray.y = Math.tan(MathUtils.degToRad(camera.fov) / 2);
    rush.ray.x = rush.ray.y * camera.aspect;
    rush.up.copy(camera.up).transformDirection(camera.matrixWorldInverse);
    rush.high = Math.max(0.5, v.set(me.x, me.y, me.z).sub(camera.position).dot(camera.up) * -1);
    // In slow motion or on a slow phone the shutter stays open just as long.
    rush.shutter = moving ? Math.min(1.5, FEEL.shutter / 1000 / Math.max(dt, 1 / 240)) : 0;
    rush.radial = still ? 0 : this.over * FEEL.radial * (1 + 0.5 * this.push);
    rush.lines = still ? 0 : this.over * FEEL.lines * (1 + 0.7 * this.push);
    v.set(Math.sin(me.course), me.airborne || me.looping ? 0 : me.spot.slope, Math.cos(me.course)).multiplyScalar(40).add(camera.position).project(camera);
    const ahead = !me.looping && v.z < 1;
    rush.focus.x += ((ahead ? MathUtils.clamp(v.x * 0.5 + 0.5, 0.25, 0.75) : 0.5) - rush.focus.x) * 0.25;
    rush.focus.y += ((ahead ? MathUtils.clamp(v.y * 0.5 + 0.5, 0.35, 0.75) : 0.5) - rush.focus.y) * 0.25;
  }
}
