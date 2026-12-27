import { Color, MathUtils } from 'three';
import type { VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { WHEEL_LAYOUT, type CarRig } from './CarBuilder.ts';

const DRS_OPEN_ANGLE = -0.56;
const COMPOUND_DRY = new Color(0xe8c420);
const COMPOUND_WET = new Color(0x1f6fe0);

/** Drives every moving part of the car from the physics state. */
export class Articulation {
  private readonly rig: CarRig;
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
    // Travel is a few millimetres in reality; exaggerate slightly so it reads on screen.
    rig.body.position.y = -heave * 1.15;
    rig.body.rotation.set(MathUtils.lerp(a.pitch, b.pitch, alpha) * 1.6, 0, MathUtils.lerp(a.roll, b.roll, alpha) * 2.2);

    for (let i = 0; i < 4; i++) {
      const wheel = car.wheels[i]!;
      const layout = WHEEL_LAYOUT[i]!;
      const hub = rig.hubs[i]!;
      hub.position.y = layout.radius + MathUtils.clamp(wheel.surface.bump, -0.02, 0.03);
      if (layout.front) hub.rotation.y = -car.steerAngle;
      this.spin[i] = (this.spin[i]! + (car.u / wheel.radius) * (1 + MathUtils.clamp(wheel.slipRatio, -0.98, 1)) * dt) % (Math.PI * 2);
      rig.wheels[i]!.rotation.x = this.spin[i]!;

      // The wishbone follows the hub while its root stays on the moving chassis.
      const arm = rig.suspension[i]!;
      const drop = -heave - MathUtils.lerp(a.pitch, b.pitch, alpha) * layout.z;
      arm.position.y = 0.38 + drop;
      const reach = Math.abs(layout.x) - Math.abs(arm.position.x);
      arm.rotation.z = Math.sign(layout.x) * Math.atan2(hub.position.y - layout.radius - drop, reach);

      // Incandescence of carbon discs: visible from ~450 C, yellow-white near 1000 C.
      const heat = MathUtils.clamp((wheel.brakeTemp - 430) / 520, 0, 1.2);
      const m = rig.discMaterials[i]!;
      m.emissiveIntensity = heat * heat * 7;
      m.emissive.setRGB(1, 0.06 + 0.24 * heat, 0.006 + 0.07 * heat * heat);
    }

    this.drs += ((car.drsOpen ? 1 : 0) - this.drs) * (1 - Math.exp(-dt * 16));
    rig.drsFlap.rotation.x = DRS_OPEN_ANGLE * this.drs;
    rig.steeringWheel.rotation.z = MathUtils.clamp(car.steerAngle * 7, -2, 2);
    rig.driver.rotation.z = MathUtils.clamp(car.gLat * 0.012, -0.06, 0.06);

    // Rain light: 4 Hz flash in the wet, steady under the pit limiter, off otherwise.
    this.flash = (this.flash + dt * 4) % 1;
    const lit = car.inPitLane || (rainMode && this.flash < 0.5);
    rig.rainLight.color.setRGB(lit ? 7 : 0.12, lit ? 0.12 : 0.004, lit ? 0.09 : 0.004);
    rig.tyreBand.color.copy(rainMode ? COMPOUND_WET : COMPOUND_DRY);
  }
}
