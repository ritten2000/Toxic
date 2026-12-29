import { bestCompound, COMPOUNDS, lineWetness, type CompoundId } from '../physics/Tyres.ts';
import type { TrackCondition } from '../physics/TrackSurface.ts';
import type { VehiclePhysics } from '../physics/VehiclePhysics.ts';

/** Seconds the car stands still for new tyres. */
export const PIT_STOP_TIME = 3;
/** Wear from which the crew calls the driver in. */
export const PIT_CALL_WEAR = 0.62;

export type TyreChoice = CompoundId | 'auto';

/** The player's pit crew: changes tyres when the car stands in the pit lane, and says when a stop makes sense. */
export class PitBox {
  /** Tyres the driver asks for; 'auto' leaves it to the crew, and so does a choice that does not suit the road. */
  choice: TyreChoice = 'auto';
  /** Seconds left of the stop in progress. */
  remaining = 0;
  private served = false;

  /** 0 before the stop, 1 once it is done. */
  get progress(): number {
    return this.remaining > 0 ? 1 - this.remaining / PIT_STOP_TIME : this.served ? 1 : 0;
  }

  /** True on the step the new tyres are on. `ready` is false while the car waits in the lane, away from its own box. */
  update(dt: number, car: VehiclePhysics, road: TrackCondition, lapsLeft: number, ready = true): boolean {
    if (!car.inPitLane) {
      this.served = false;
      this.remaining = 0;
      return false;
    }
    if (this.remaining > 0) {
      this.remaining -= dt;
      if (this.remaining > 0) return false;
      this.remaining = 0;
      car.freshTyres(this.pick(road, lapsLeft));
      return true;
    }
    if (ready && !this.served && car.speed < 0.5) {
      this.served = true;
      this.remaining = PIT_STOP_TIME;
    }
    return false;
  }

  pick(road: TrackCondition, lapsLeft: number): CompoundId {
    const best = bestCompound(road.wetness, road.dryLine, lapsLeft);
    return this.choice === 'auto' || (this.choice === 'wet') !== (best === 'wet') ? best : this.choice;
  }

  /** Advice over the radio, or an empty string when the tyres are fine. */
  static advice(car: VehiclePhysics, road: TrackCondition, lapsLeft: number): string {
    if (car.inPitLane || lapsLeft < 1) return '';
    const water = lineWetness(road.wetness, road.dryLine);
    if (water > 0.32 && car.compound !== 'wet') return 'Box, box: wet road, wet tyres';
    if (water < 0.18 && car.compound === 'wet') return 'Box, box: dry line, slicks';
    if (car.tyreWear > PIT_CALL_WEAR && lapsLeft > 1) return `${COMPOUNDS[car.compound].label} tyres are worn: box this lap`;
    return '';
  }
}
