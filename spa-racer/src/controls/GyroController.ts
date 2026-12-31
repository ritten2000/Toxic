import { MathUtils } from 'three';

export type GyroStatus = 'unsupported' | 'idle' | 'denied' | 'waiting' | 'active';

interface PermissionedOrientationEvent {
  requestPermission?: () => Promise<PermissionState>;
}

/**
 * Tilt steering. The gravity vector is rebuilt from beta/gamma and rotated into screen space,
 * so the reading is free of gimbal flips and works in either landscape direction.
 */
export class GyroController {
  /** Filtered steering, -1..1. */
  value = 0;
  status: GyroStatus;
  /** The phone did not even ask, because it did not count this as a tap: the next real tap may ask again. */
  unasked = false;
  /** Tilt in degrees that maps to full lock at sensitivity 1. */
  fullLockDegrees = 25;
  sensitivity = 1;
  deadzoneDegrees = 1;
  /** Low-pass time constants in seconds: calm hands get the slow one, a quick turn of the device the fast one. */
  smoothing = { still: 0.085, quick: 0.03 };
  /** While true the centre follows the hands; the game sets it until the car first moves. */
  settling = false;

  private zero = 0;
  private raw = 0;
  private pendingCalibration = true;
  private lastTime = 0;
  /** Speed of the device in steering units per second, smoothed. */
  private rate = 0;

  constructor() {
    this.status = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window ? 'idle' : 'unsupported';
  }

  /** Must run inside a user gesture: iOS only shows its permission sheet from one. */
  async enable(): Promise<GyroStatus> {
    if (this.status === 'unsupported' || this.status === 'active') return this.status;
    this.unasked = false;
    const ctor = window.DeviceOrientationEvent as unknown as PermissionedOrientationEvent;
    if (typeof ctor.requestPermission === 'function') {
      try {
        if ((await ctor.requestPermission()) !== 'granted') {
          this.status = 'denied';
          return this.status;
        }
      } catch {
        this.unasked = true;
        this.status = 'denied';
        return this.status;
      }
    }
    window.removeEventListener('deviceorientation', this.onOrientation);
    window.addEventListener('deviceorientation', this.onOrientation);
    this.pendingCalibration = true;
    this.status = 'waiting';
    return this.status;
  }

  disable(): void {
    if (this.status === 'unsupported') return;
    window.removeEventListener('deviceorientation', this.onOrientation);
    this.status = 'idle';
    this.value = 0;
  }

  /** Takes the current holding angle as straight ahead. */
  calibrate(): void {
    this.pendingCalibration = true;
  }

  private readonly onOrientation = (e: DeviceOrientationEvent): void => {
    if (e.beta === null || e.gamma === null) return;
    this.status = 'active';
    this.raw = GyroController.screenTilt(e.beta, e.gamma, GyroController.screenAngle());
    if (this.pendingCalibration) {
      this.zero = this.raw;
      this.pendingCalibration = false;
    }
    const dt = this.lastTime > 0 ? MathUtils.clamp((e.timeStamp - this.lastTime) / 1000, 0.001, 0.1) : 0.016;
    this.lastTime = e.timeStamp;
    if (this.settling && Math.abs(this.raw - this.zero) < 20) this.zero += (this.raw - this.zero) * (1 - Math.exp(-dt / 0.5));
    this.follow(this.raw - this.zero, dt);
  };

  /** Filters one reading, in degrees from the centre. */
  follow(degrees: number, dt: number): void {
    const live = Math.max(0, Math.abs(degrees) - this.deadzoneDegrees) / (this.fullLockDegrees - this.deadzoneDegrees);
    const target = MathUtils.clamp(Math.sign(degrees) * live * this.sensitivity, -1, 1);
    // Trembling hands move little and often; a real steering movement keeps going.
    this.rate += ((target - this.value) / 0.1 - this.rate) * (1 - Math.exp(-dt / 0.03));
    const quick = MathUtils.smoothstep(Math.abs(this.rate), 0.6, 2.6);
    const smoothing = MathUtils.lerp(this.smoothing.still, this.smoothing.quick, quick);
    this.value += (target - this.value) * (1 - Math.exp(-dt / smoothing));
  }

  /**
   * Steering curve for tilt: calm around the centre and full lock at the end. The faster the car, the less the same
   * angle should do, so the calm part grows with the speed in m/s. In a hairpin a small turn of the wrists reaches full lock.
   */
  static shape(value: number, speed: number): number {
    const slow = 1 - MathUtils.smoothstep(speed, 15, 38);
    const calm = 0.3 - 0.15 * slow + 0.48 * MathUtils.smoothstep(speed, 15, 80);
    const turn = MathUtils.clamp(value * (1 + 0.35 * slow), -1, 1);
    return turn * (1 - calm + calm * turn * turn);
  }

  private static screenAngle(): number {
    const legacy = (window as Window & { orientation?: number }).orientation;
    return (screen.orientation as ScreenOrientation | undefined)?.angle ?? legacy ?? 0;
  }

  /**
   * Degrees the device is turned like a steering wheel. Held upright this is the angle of the horizon; leaned back, gravity
   * pulls less along the screen and the reading is scaled up again, so a relaxed grip steers as far as a stiff one.
   */
  static screenTilt(beta: number, gamma: number, screenAngle: number): number {
    const b = beta * MathUtils.DEG2RAD;
    const g = gamma * MathUtils.DEG2RAD;
    const a = screenAngle * MathUtils.DEG2RAD;
    // Gravity in device axes (x right, y top, z out of the screen).
    const gx = Math.cos(b) * Math.sin(g);
    const gy = -Math.sin(b);
    const right = gx * Math.cos(a) - gy * Math.sin(a);
    const down = Math.abs(gx * Math.sin(a) + gy * Math.cos(a));
    return Math.atan2(right, Math.max(0.64, down)) * MathUtils.RAD2DEG;
  }
}
