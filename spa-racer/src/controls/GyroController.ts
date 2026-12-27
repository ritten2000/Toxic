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
  /** Tilt in degrees that maps to full lock at sensitivity 1. */
  fullLockDegrees = 28;
  sensitivity = 1;
  deadzoneDegrees = 1.2;
  /** Low-pass time constant, seconds. */
  smoothing = 0.055;

  private zero = 0;
  private raw = 0;
  private pendingCalibration = true;
  private lastTime = 0;

  constructor() {
    this.status = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window ? 'idle' : 'unsupported';
  }

  /** Must run inside a user gesture: iOS only shows its permission sheet from one. */
  async enable(): Promise<GyroStatus> {
    if (this.status === 'unsupported' || this.status === 'active') return this.status;
    const ctor = window.DeviceOrientationEvent as unknown as PermissionedOrientationEvent;
    if (typeof ctor.requestPermission === 'function') {
      try {
        if ((await ctor.requestPermission()) !== 'granted') {
          this.status = 'denied';
          return this.status;
        }
      } catch {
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
    const degrees = this.raw - this.zero;
    const live = Math.max(0, Math.abs(degrees) - this.deadzoneDegrees) / (this.fullLockDegrees - this.deadzoneDegrees);
    const target = MathUtils.clamp(Math.sign(degrees) * live * this.sensitivity, -1, 1);
    const dt = this.lastTime > 0 ? Math.min(0.1, (e.timeStamp - this.lastTime) / 1000) : 0.016;
    this.lastTime = e.timeStamp;
    this.value += (target - this.value) * (1 - Math.exp(-dt / this.smoothing));
  };

  private static screenAngle(): number {
    const legacy = (window as Window & { orientation?: number }).orientation;
    return (screen.orientation as ScreenOrientation | undefined)?.angle ?? legacy ?? 0;
  }

  /** Degrees the screen's right edge sits below horizontal. */
  static screenTilt(beta: number, gamma: number, screenAngle: number): number {
    const b = beta * MathUtils.DEG2RAD;
    const g = gamma * MathUtils.DEG2RAD;
    const a = screenAngle * MathUtils.DEG2RAD;
    // Gravity in device axes (x right, y top, z out of the screen).
    const gx = Math.cos(b) * Math.sin(g);
    const gy = -Math.sin(b);
    const right = gx * Math.cos(a) - gy * Math.sin(a);
    return Math.asin(MathUtils.clamp(right, -1, 1)) * MathUtils.RAD2DEG;
  }
}
