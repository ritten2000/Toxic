import { MathUtils } from 'three';
import type { Autopilot } from '../controls/InputManager.ts';
import type { DriverInput, VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { LANE_LAT, PIT_LANE, SpaSpline, boxLine, pitBox } from '../track/SpaSpline.ts';
import { PIT_SPEED, type Opponent } from './Opponents.ts';

/** The crew takes over from here, metres along the lap: out of the last corner, just before the lane begins. */
export const PIT_CALL = PIT_LANE.start - 20;
/** Beyond this point the turn into the lane would be too late. */
const LAST_CALL = PIT_LANE.start + 15;
/** The car is handed back here: just behind the end of the lane, before the braking point of La Source. */
const RELEASE = PIT_LANE.end + 10;

/** Brings the player's car in, to its box and out again. The driver only has to ask for the stop. */
export class PitPilot {
  state: 'off' | 'called' | 'in' | 'out' = 'off';
  /** The player's own team: decides in front of which garage the car stops. */
  team = 0;
  private readonly spline: SpaSpline;
  private readonly pilot: Autopilot;
  private readonly frame = SpaSpline.createFrame();

  constructor(spline: SpaSpline, pilot: Autopilot) {
    this.spline = spline;
    this.pilot = pilot;
  }

  get driving(): boolean {
    return this.state === 'in' || this.state === 'out';
  }

  /** Asks for a stop at the end of this lap, or takes the request back. */
  toggle(): void {
    if (!this.driving) this.state = this.state === 'off' ? 'called' : 'off';
  }

  cancel(): void {
    this.state = 'off';
  }

  /** Follows the car; `served` is true once the new tyres are on. */
  update(car: VehiclePhysics, served: boolean): void {
    const { s } = car.projection;
    if (this.state === 'called' && this.spline.inRange(s, PIT_CALL, LAST_CALL) && !car.inPitLane) this.state = 'in';
    else if (this.state === 'called' && car.inPitLane) this.state = this.toBox(s) > 4 ? 'in' : 'off';
    else if (this.state === 'in' && served) this.state = 'out';
    else if (this.state === 'out' && this.spline.inRange(s, RELEASE, RELEASE + 400)) this.state = 'off';
  }

  /** Seconds until the wheel changes hands, in either direction; Infinity when that is not in sight. */
  countdown(car: VehiclePhysics): number {
    const { s } = car.projection;
    const to = this.state === 'called' ? this.spline.delta(s, PIT_CALL) : this.state === 'out' ? this.spline.delta(s, RELEASE) : -1;
    return to > 0 ? to / Math.max(car.speed, 8) : Infinity;
  }

  /** Metres to the own box, negative behind it. */
  toBox(s: number): number {
    return this.spline.delta(s, pitBox(this.team));
  }

  /** Metres until the crew takes over, all the way round the lap. */
  distance(s: number): number {
    return (((PIT_CALL - s) % this.spline.length) + this.spline.length) % this.spline.length;
  }

  /** Sideways position to aim for at `s`. */
  private lane(s: number): number {
    const f = this.spline.sample(s, this.frame);
    const inside = this.driving ? boxLine(this.toBox(s)) : LANE_LAT;
    return this.spline.pitLine(s, f.racingLine, inside);
  }

  drive(car: VehiclePhysics, rivals: readonly Opponent[], out: DriverInput): void {
    const { s, lat } = car.projection;
    const v = Math.max(0, car.u);
    // Close by the garage it looks less far ahead, to stop straight and in the middle.
    const look = Math.abs(this.toBox(s)) < 30 ? 2.2 + v * 0.22 : 6 + v * 0.3;
    const line = this.lane(s + look);
    const f = this.spline.sample(s + look, this.frame);
    const gx = f.x - f.tz * line - car.pose.x;
    const gz = f.z + f.tx * line - car.pose.z;
    const sin = Math.sin(car.pose.yaw);
    const cos = Math.cos(car.pose.yaw);
    const ahead = gx * sin + gz * cos;
    const right = -gx * cos + gz * sin;
    out.steer = MathUtils.clamp((Math.atan((7.2 * right) / Math.max(9, ahead * ahead + right * right)) * (1 + 0.000225 * v * v)) / Math.max(0.02, car.steerLock), -1, 1);

    let target = this.pilot.profile.at(s + v * 0.06) * 0.96;
    const entry = this.spline.delta(s, PIT_LANE.start - 6);
    if (entry > 0) target = Math.min(target, Math.sqrt(PIT_SPEED * PIT_SPEED + 2 * 18 * entry));
    else if (this.spline.delta(s, PIT_LANE.end) > 0) target = Math.min(target, PIT_SPEED);
    if (this.state === 'in') {
      const box = this.toBox(s);
      if (box < 200) target = Math.min(target, Math.sqrt(2 * 7 * Math.max(0, box)));
    }
    for (const rival of rivals) {
      const gap = this.spline.delta(s, rival.s);
      if (rival.pitting && gap > 0 && gap < 24 && Math.abs(rival.lat - lat) < 2.1) target = Math.min(target, Math.max(0, rival.v + (gap - 7.5) * 0.8));
    }
    const error = target - v;
    out.throttle = error > 0 ? MathUtils.clamp(0.2 + error * 0.3, 0, 1) : 0;
    // A firm push at walking pace, or the car would creep past its box.
    out.brake = error < -0.4 && v > 0.05 ? MathUtils.clamp(-error * 0.28 + (target < 1 ? 0.3 : 0), 0, 1) : 0;
    if (target < 0.6 && v < 0.6) {
      out.throttle = 0;
      out.brake = 0;
    }
    out.drs = false;
  }
}
