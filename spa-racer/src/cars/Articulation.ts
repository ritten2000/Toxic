import { MathUtils } from 'three';
import { worldNoise } from '../core/Noise.ts';
import { COMPOUNDS } from '../physics/Tyres.ts';
import type { VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { drawnSpin, spinBlur } from '../shaders/TyreTread.ts';
import { FLASH_RATE, flashLevel } from '../vfx/TailLights.ts';
import { WHEEL_LAYOUT, type CarRig } from './CarBuilder.ts';

/**
 * A racing car moves only millimetres on its springs. On screen the body sits on softer ones, which follow the real ride
 * and overshoot: it dives, squats, leans and settles. `omega` in rad/s; the limits keep the floor above the road.
 */
const SHOW = { omega: 15, damping: 0.36, heave: 1.7, pitch: 3.4, roll: 3.2, down: 0.032, up: 0.045, pitchMax: 0.021, rollMax: 0.034 } as const;

/** Nearly the same for small values, and never more than `limit`: the load of the wings leaves room for bumps. */
const soft = (x: number, limit: number): number => limit * Math.tanh(x / limit);

const DRS_OPEN_ANGLE = -0.56;

/** Drives every moving part of the car from the physics state. */
export class Articulation {
  private readonly rig: CarRig;
  /** Body on its springs as shown: height in metres, nose-down pitch and roll in radians. */
  readonly ride = { heave: 0, pitch: 0, roll: 0 };
  private readonly rate = { heave: 0, pitch: 0, roll: 0 };
  private rolled = 0;
  private drs = 0;
  private flash = 0;
  /** Rolling angles are integrated here so interpolation never runs backwards. */
  private readonly spin = [0, 0, 0, 0];

  constructor(rig: CarRig) {
    this.rig = rig;
  }

  update(dt: number, car: VehiclePhysics, alpha: number, rainMode: boolean): void {
    const { rig } = this;
    const a = car.prevPose;
    const b = car.pose;
    const heave = MathUtils.lerp(a.heave, b.heave, alpha);
    // The road is never quite flat: small waves that come faster with speed.
    this.rolled = (this.rolled + Math.abs(car.u) * dt) % 10_000;
    const rough = MathUtils.smoothstep(Math.abs(car.u), 6, 55);
    const wave = (scale: number, row: number): number => worldNoise.simplex2(this.rolled * scale, row) * rough;
    this.spring(dt, 'heave', -soft(heave * SHOW.heave, 0.021) + 0.0055 * wave(0.16, 3), -SHOW.down, SHOW.up);
    this.spring(dt, 'pitch', MathUtils.lerp(a.pitch, b.pitch, alpha) * SHOW.pitch + 0.0028 * wave(0.13, 17), -SHOW.pitchMax, SHOW.pitchMax);
    this.spring(dt, 'roll', soft(MathUtils.lerp(a.roll, b.roll, alpha) * SHOW.roll, 0.027) + 0.005 * wave(0.11, 41), -SHOW.rollMax, SHOW.rollMax);
    const { ride } = this;
    rig.body.position.y = ride.heave;
    rig.body.rotation.set(ride.pitch, 0, ride.roll);

    for (let i = 0; i < 4; i++) {
      const wheel = car.wheels[i]!;
      const layout = WHEEL_LAYOUT[i]!;
      const hub = rig.hubs[i]!;
      hub.position.y = layout.radius + MathUtils.clamp(wheel.surface.bump * 1.5, -0.02, 0.045);
      if (layout.front) hub.rotation.y = -car.steerAngle;
      this.spin[i] = (this.spin[i]! + drawnSpin((car.u / wheel.radius) * (1 + MathUtils.clamp(wheel.slipRatio, -0.98, 1))) * dt) % (Math.PI * 2);
      rig.wheels[i]!.rotation.x = this.spin[i]!;

      // The wishbone follows the hub while its root stays on the moving chassis.
      const arm = rig.suspension[i]!;
      const drop = ride.heave - ride.pitch * layout.z + ride.roll * arm.position.x;
      arm.position.y = 0.38 + drop;
      const reach = Math.abs(layout.x) - Math.abs(arm.position.x);
      arm.rotation.z = Math.sign(layout.x) * Math.atan2(hub.position.y - layout.radius - drop, reach);

      // Incandescence of carbon discs: visible from ~450 C, yellow-white near 1000 C.
      const heat = MathUtils.clamp((wheel.brakeTemp - 430) / 520, 0, 1.2);
      const m = rig.discMaterials[i]!;
      m.emissiveIntensity = heat * heat * 7;
      m.emissive.setRGB(1, 0.06 + 0.24 * heat, 0.006 + 0.07 * heat * heat);
    }

    rig.tyreBlur.value = spinBlur(car.u / WHEEL_LAYOUT[0].radius);

    this.drs += ((car.drsOpen ? 1 : 0) - this.drs) * (1 - Math.exp(-dt * 16));
    rig.drsFlap.rotation.x = DRS_OPEN_ANGLE * this.drs;
    rig.steeringWheel.rotation.z = MathUtils.clamp(car.steerAngle * 7, -2, 2);
    rig.driver.rotation.z = MathUtils.clamp(car.gLat * 0.012, -0.06, 0.06);
    rig.figure.update(dt, car.steerAngle, car.gLat);

    // Rear light: steady under the pit limiter, flashing in the wet and while slowing down charges the battery.
    const harvest = car.u > 25 && (car.brake > 0.1 || car.throttle < 0.05);
    const flashing = rainMode || harvest;
    // Each flash starts with the light on.
    this.flash = flashing ? (this.flash + dt * FLASH_RATE) % 1 : 0;
    rig.rainLight.value = car.inPitLane ? 1 : flashing ? flashLevel(this.flash) : 0;
    rig.tyreBand.color.set(COMPOUNDS[car.compound].band);
  }

  /** One damped spring of the body towards its goal, with soft stops at both ends. */
  private spring(dt: number, axis: 'heave' | 'pitch' | 'roll', goal: number, low: number, high: number): void {
    const { ride, rate } = this;
    for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      rate[axis] += (SHOW.omega * SHOW.omega * (goal - ride[axis]) - 2 * SHOW.damping * SHOW.omega * rate[axis]) * h;
      ride[axis] += rate[axis] * h;
    }
    if (ride[axis] < low || ride[axis] > high) {
      ride[axis] = MathUtils.clamp(ride[axis], low, high);
      rate[axis] *= -0.2;
    }
  }
}
