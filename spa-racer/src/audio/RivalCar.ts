import { MathUtils } from 'three';
import { CAR } from '../physics/VehiclePhysics.ts';

/** How much nearer another car has to be before the ear goes over to it, metres. */
const LOYAL = 5;
const REV_LIMIT = 12_000;

/** One car as the ear follows it. */
interface Heard {
  readonly index: number;
  readonly v: number;
}

/**
 * The opponent that is heard: the nearest one, but not another one every moment in a pack; and its gearbox, which changes
 * up and down at different speeds, so that the engine does not jump to and fro when a car holds its speed.
 */
export class RivalCar {
  /** Index of the car; -1 for nobody. */
  index = -1;
  rpm = 0;
  private gear = 0;

  /** Chooses among `cars`; `distance` says how far each one is. Call once per frame. */
  follow<T extends Heard>(dt: number, cars: readonly T[], distance: (car: T) => number, gears = 1): T | null {
    let best: T | null = null;
    let score = Infinity;
    for (const car of cars) {
      const d = distance(car) - (car.index === this.index ? LOYAL : 0);
      if (d >= score) continue;
      score = d;
      best = car;
    }
    if (!best) {
      this.index = -1;
      return null;
    }
    const fresh = best.index !== this.index;
    if (fresh) this.gear = 0;
    this.index = best.index;
    const v = Math.abs(best.v) * 3.6 / gears;
    const last = CAR.gears.length - 1;
    while (this.gear < last && v > CAR.gears[this.gear]! * 0.975) this.gear++;
    while (this.gear > 0 && v < CAR.gears[this.gear - 1]! * 0.86) this.gear--;
    const target = MathUtils.clamp((v / CAR.gears[this.gear]!) * REV_LIMIT, 4200, REV_LIMIT);
    this.rpm = fresh ? target : MathUtils.damp(this.rpm, target, 24, dt);
    return best;
  }
}
