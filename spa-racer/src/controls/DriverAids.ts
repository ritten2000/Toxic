import { MathUtils } from 'three';
import type { DriverInput, VehiclePhysics } from '../physics/VehiclePhysics.ts';
import type { Autopilot } from './InputManager.ts';

export type AidLevel = 'off' | 'low' | 'high';
export const AID_LEVELS: readonly { id: AidLevel; label: string }[] = [{ id: 'off', label: 'Off' }, { id: 'low', label: 'Low' }, { id: 'high', label: 'High' }];

export function isAidLevel(value: unknown): value is AidLevel {
  return AID_LEVELS.some((l) => l.id === value);
}

export type BrakeLevel = 'off' | 'light' | 'medium' | 'strong' | 'full';
export const BRAKE_LEVELS: readonly { id: BrakeLevel; label: string }[] = [
  { id: 'off', label: 'Off' }, { id: 'light', label: 'Light' }, { id: 'medium', label: 'Medium' }, { id: 'strong', label: 'Strong' }, { id: 'full', label: 'Full' },
];

/** Reads a saved level; earlier saves only knew low and high. */
export function readBrakeLevel(value: unknown): BrakeLevel | null {
  if (value === 'low') return 'medium';
  if (value === 'high') return 'full';
  return BRAKE_LEVELS.find((l) => l.id === value)?.id ?? null;
}

/** Share of the steering the help takes over, and how firmly it leads back to the racing line. */
const STEERING = { low: { share: 0.5, hold: 0.93 }, high: { share: 0.72, hold: 0.85 } } as const;
/** Speeds in m/s between which the steering help starts to hold the driver back again. */
const SLOW = { from: 20, to: 36 } as const;
/**
 * Corner speed the brake help allows, as a part of the grip limit; how many seconds ahead it looks; the most brake it
 * gives; and how far it lifts the throttle. Light only takes the edge off a missed braking point, full brakes for you.
 */
const BRAKING = {
  light: { speed: 1.12, ahead: 0, most: 0.45, lift: 0.5 },
  medium: { speed: 1.05, ahead: 0.04, most: 0.75, lift: 0.8 },
  strong: { speed: 0.99, ahead: 0.08, most: 1, lift: 1 },
  full: { speed: 0.93, ahead: 0.12, most: 1, lift: 1 },
} as const;

/**
 * Optional help for the driver, on top of traction control and ABS. The steering help adds part of the angle the bend
 * needs; the brake help slows the car down for a corner. Both leave the last word to the driver.
 */
export class DriverAids {
  steering: AidLevel = 'off';
  braking: BrakeLevel = 'off';
  /** Hold the driver's own lane instead of leading back to the racing line; used among other cars. */
  keepLane = false;
  /** Brake pressure added by the help in the last step, 0..1. */
  added = 0;
  private readonly pilot: Autopilot;

  constructor(pilot: Autopilot) {
    this.pilot = pilot;
  }

  get active(): boolean {
    return this.steering !== 'off' || this.braking !== 'off';
  }

  apply(car: VehiclePhysics, out: DriverInput): void {
    this.added = 0;
    if (!this.active || car.inPitLane) return;
    const f = car.frame;
    const along = Math.sin(car.pose.yaw) * f.tx + Math.cos(car.pose.yaw) * f.tz;
    // No help while spinning, reversing or far off the road: there the driver knows best.
    const beyond = Math.abs(car.projection.lat) - f.halfWidth;
    if (car.u < 6 || along < 0.5 || beyond > 6) return;
    const ease = MathUtils.smoothstep(car.u, 6, 14);

    if (this.steering !== 'off') {
      const { share, hold } = STEERING[this.steering];
      const ideal = this.pilot.steerFor(car, (car.projection.lat - f.racingLine) * (this.keepLane ? 1 : hold));
      // Steering further than the bend needs is a decision, such as passing someone: then the help gives way.
      const beyondIdeal = Math.max(0, (out.steer - ideal) * Math.sign(out.steer));
      // In a slow bend turning in further is always right: there the help adds steering but never takes any away.
      const tighter = beyondIdeal > 0 && ideal * out.steer > 0 ? MathUtils.smoothstep(car.u, SLOW.from, SLOW.to) : 1;
      out.steer += (ideal - out.steer) * share * ease * tighter * (1 - 0.6 * MathUtils.smoothstep(beyondIdeal, 0.25, 0.9));
    }

    if (this.braking !== 'off') {
      const { speed, ahead, most, lift } = BRAKING[this.braking];
      const over = car.u - this.pilot.profile.at(car.projection.s + car.u * ahead) * speed;
      const brake = MathUtils.clamp((over - 0.6) * 0.28, 0, most) * ease;
      if (brake > out.brake) {
        this.added = brake;
        out.brake = brake;
      }
      out.throttle = Math.min(out.throttle, 1 - lift * (1 - MathUtils.clamp(0.5 - over * 0.35, 0, 1)));
    }
  }
}
