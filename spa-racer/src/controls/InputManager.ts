import { MathUtils } from 'three';
import { CAR, type DriverInput, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { SpaSpline, type TrackFrame } from '../track/SpaSpline.ts';
import { DriverAids } from './DriverAids.ts';
import { GyroController } from './GyroController.ts';

export type InputAction = 'camera' | 'reset' | 'panel' | 'pause' | 'map' | 'pit' | 'finish';
export type SteerMode = 'tilt' | 'touch';

const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

/** Drag cannot be beaten beyond this, m/s. */
const TOP = 112;

/** Pixels the thumb slides down from where it landed to the lightest pressure, and that pressure. */
const PEDAL = { travel: 80, slack: 10, least: 0.2 } as const;

/** Pressure on a screen pedal: all of it where the thumb lands, less the further it slides down. `room` is what is left below it. */
export function pedalPressure(down: number, room: number): number {
  const travel = MathUtils.clamp(room - PEDAL.slack - 8, 25, PEDAL.travel);
  return 1 - (1 - PEDAL.least) * MathUtils.clamp((down - PEDAL.slack) / travel, 0, 1);
}

/** Grip-limited speed along the racing line. */
export class SpeedProfile {
  private readonly spline: SpaSpline;
  private readonly target: Float32Array;
  private readonly curvature: Float32Array;

  constructor(spline: SpaSpline) {
    this.spline = spline;
    const n = spline.count;
    this.target = new Float32Array(n);
    this.curvature = new Float32Array(n);
    const x = (i: number): number => spline.px[i % n]! - spline.tz[i % n]! * spline.racingLine[i % n]!;
    const z = (i: number): number => spline.pz[i % n]! + spline.tx[i % n]! * spline.racingLine[i % n]!;
    const h = 6;
    for (let i = 0; i < n; i++) {
      const ax = x(i) - x(i + n - h);
      const az = z(i) - z(i + n - h);
      const bx = x(i + h) - x(i);
      const bz = z(i + h) - z(i);
      const la = Math.hypot(ax, az);
      const lb = Math.hypot(bx, bz);
      this.curvature[i] = Math.asin(MathUtils.clamp((ax * bz - az * bx) / (la * lb), -1, 1)) / ((la + lb) / 2);
    }
    this.solve(1);
  }

  /** Quasi-steady cornering limit followed by a backward braking pass. */
  solve(grip: number, downforce = 1): void {
    const n = this.spline.count;
    const ds = this.spline.spacing;
    const mu = 1.42 * grip;
    const aero = (0.6125 * CAR.liftArea * downforce) / CAR.mass;
    for (let i = 0; i < n; i++) {
      const k = Math.abs(this.curvature[i]!);
      const denom = k - mu * (aero + this.spline.vertCurvature[i]!);
      this.target[i] = denom <= 1e-5 ? TOP : Math.min(TOP, Math.sqrt((mu * 9.81) / denom));
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n - 1; i >= 0; i--) {
        const next = this.target[(i + 1) % n]!;
        const decel = Math.min(46, mu * (9.81 + aero * next * next) * 0.78 + 0.001 * next * next);
        this.target[i] = Math.min(this.target[i]!, Math.sqrt(next * next + 2 * decel * ds));
      }
    }
  }

  at(s: number): number {
    const f = this.spline.wrap(s) / this.spline.spacing;
    const i = Math.floor(f) % this.target.length;
    const a = this.target[i]!;
    return a + (this.target[(i + 1) % this.target.length]! - a) * (f - Math.floor(f));
  }
}

/** Follows the racing line on a precomputed grip-limited speed profile. */
export class Autopilot {
  readonly profile: SpeedProfile;
  /** Sideways distance from the racing line and highest speed, set by the race to pass other cars. */
  readonly guide = { offset: 0, limit: Infinity };
  private readonly spline: SpaSpline;
  private readonly frame: TrackFrame = SpaSpline.createFrame();

  constructor(spline: SpaSpline) {
    this.spline = spline;
    this.profile = new SpeedProfile(spline);
  }

  solve(grip: number, downforce = 1): void {
    this.profile.solve(grip, downforce);
  }

  /** Steering that keeps the car `offset` metres beside the racing line, -1..1. */
  steerFor(car: VehiclePhysics, offset: number): number {
    const v = Math.max(0, car.u);
    const f = this.spline.sample(car.projection.s + 7 + v * 0.32, this.frame);
    const room = f.halfWidth - 1.1;
    const line = Math.abs(f.racingLine + offset) > room && offset !== 0
      ? MathUtils.clamp(f.racingLine + offset, Math.min(-room, f.racingLine), Math.max(room, f.racingLine)) : f.racingLine + offset;
    const gx = f.x - f.tz * line - car.pose.x;
    const gz = f.z + f.tx * line - car.pose.z;
    const sin = Math.sin(car.pose.yaw);
    const cos = Math.cos(car.pose.yaw);
    const ahead = gx * sin + gz * cos;
    const right = -gx * cos + gz * sin;
    const d2 = Math.max(9, ahead * ahead + right * right);
    const angle = Math.atan((2 * 3.6 * right) / d2) * (1 + 0.0009 * v * v * 0.25);
    return MathUtils.clamp(angle / Math.max(0.02, car.steerLock), -1, 1);
  }

  drive(car: VehiclePhysics, out: DriverInput): void {
    const { s, lat } = car.projection;
    const v = Math.max(0, car.u);
    out.steer = this.steerFor(car, this.guide.offset);
    const { halfWidth } = this.frame;

    const error = Math.min(this.guide.limit, this.profile.at(s + v * 0.06) * (1 - 0.012 * Math.abs(this.guide.offset))) - v;
    out.throttle = error > 0 ? MathUtils.clamp(0.25 + error * 0.35, 0, 1) : 0;
    out.brake = error < -0.6 ? MathUtils.clamp(-error * 0.28, 0, 1) : 0;
    if (Math.abs(lat) > halfWidth + 1) out.throttle = Math.min(out.throttle, 0.5);
    out.drs = car.drsAvailable && !car.drsOpen && out.throttle > 0.9 && Math.abs(out.steer) < 0.3;
  }
}

/** Merges keyboard, touch pads, touch steering and tilt into one DriverInput. */
export class InputManager {
  readonly state: DriverInput = { steer: 0, throttle: 0, brake: 0, drs: false };
  readonly gyro = new GyroController();
  readonly autopilot: Autopilot;
  readonly aids: DriverAids;
  autopilotOn = false;
  steerMode: SteerMode = 'touch';
  /** Written by the on-screen controls. The pedals are where the thumb wants them; the car gets them a moment later. */
  readonly touch = { steer: 0, throttle: 0, brake: 0, drs: false };

  private readonly keys = new Set<string>();
  private readonly listeners: ((a: InputAction) => void)[] = [];
  private touchThrottle = 0;
  private touchBrake = 0;
  private keySteer = 0;
  private keyThrottle = 0;
  private keyBrake = 0;

  constructor(spline: SpaSpline) {
    this.autopilot = new Autopilot(spline);
    this.aids = new DriverAids(this.autopilot);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  onAction(fn: (a: InputAction) => void): void {
    this.listeners.push(fn);
  }

  emit(action: InputAction): void {
    for (const fn of this.listeners) fn(action);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyC') this.emit('camera');
      else if (e.code === 'KeyM') this.emit('map');
      else if (e.code === 'KeyB') this.emit('pit');
      else if (e.code === 'KeyR') this.emit('reset');
      else if (e.code === 'Tab' || e.code === 'KeyH') {
        e.preventDefault();
        this.emit('panel');
      } else if (e.code === 'KeyP' || e.code === 'Escape') this.emit('pause');
    }
    this.keys.add(e.code);
  };

  private down(...codes: string[]): boolean {
    return codes.some((c) => this.keys.has(c));
  }

  update(dt: number, car: VehiclePhysics): DriverInput {
    const s = this.state;
    if (this.autopilotOn) {
      this.autopilot.drive(car, s);
      return s;
    }
    const steer = (this.down('ArrowRight', 'KeyD') ? 1 : 0) - (this.down('ArrowLeft', 'KeyA') ? 1 : 0);
    // Digital keys ramp in, and self-centre faster than they load up.
    const rate = steer === 0 ? 7 : Math.sign(steer) !== Math.sign(this.keySteer) ? 9 : 3.6;
    this.keySteer = approach(this.keySteer, steer, rate * dt);
    this.keyThrottle = approach(this.keyThrottle, this.down('ArrowUp', 'KeyW') ? 1 : 0, 6 * dt);
    this.keyBrake = approach(this.keyBrake, this.down('ArrowDown', 'KeyS') ? 1 : 0, 8 * dt);

    // A foot needs a moment too: without it every touch is a blow on the brakes.
    this.touchThrottle = approach(this.touchThrottle, this.touch.throttle, (this.touch.throttle > this.touchThrottle ? 7 : 12) * dt);
    this.touchBrake = approach(this.touchBrake, this.touch.brake, (this.touch.brake > this.touchBrake ? 11 : 9) * dt);

    let analog = this.touch.steer;
    if (this.steerMode === 'tilt' && this.gyro.status === 'active') analog = GyroController.shape(this.gyro.value, car.u);
    s.steer = MathUtils.clamp(this.keySteer + analog, -1, 1);
    s.throttle = Math.max(this.keyThrottle, this.touchThrottle);
    s.brake = Math.max(this.keyBrake, this.touchBrake);
    s.drs = this.down('Space', 'KeyF') || this.touch.drs;
    this.aids.apply(car, s);
    return s;
  }
}

function approach(value: number, target: number, step: number): number {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}
