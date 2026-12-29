import { MathUtils } from 'three';

export type CompoundId = 'soft' | 'medium' | 'wet';

export interface Compound {
  readonly label: string;
  /** Colour of the sidewall band. */
  readonly band: number;
  /** Grip multiplier on a dry road, and with a full film of water. */
  readonly dry: number;
  readonly wet: number;
  /** Best working temperature and how far from it the grip loss is complete, degrees. */
  readonly optimum: number;
  readonly window: number;
  /** Temperature out of the tyre blankets. */
  readonly start: number;
  /** Relative speed of heating up. */
  readonly heating: number;
  /** Relative wear. 1 lasts about `TYRE_LIFE_LAPS` laps. */
  readonly wear: number;
  /** Extra wear on a road without water. */
  readonly dryWear: number;
}

/** Rough life of a medium in racing laps before the grip falls off the cliff. */
export const TYRE_LIFE_LAPS = 11;
/** Grip lost at the edge of the temperature window. */
export const COLD_LOSS = 0.16;
/** Steady grip loss over the life of a tyre, and the extra drop once it is worn out. */
export const WEAR_LOSS = 0.1;
export const CLIFF_LOSS = 0.17;
export const CLIFF_START = 0.68;

export const COMPOUNDS: Readonly<Record<CompoundId, Compound>> = {
  soft: { label: 'Soft', band: 0xe0342b, dry: 1.045, wet: 0.76, optimum: 90, window: 58, start: 86, heating: 1.12, wear: 1.9, dryWear: 1 },
  medium: { label: 'Medium', band: 0xe8c420, dry: 1, wet: 0.8, optimum: 92, window: 60, start: 78, heating: 1, wear: 1, dryWear: 1 },
  wet: { label: 'Wet', band: 0x1f6fe0, dry: 0.87, wet: 1.04, optimum: 52, window: 60, start: 54, heating: 1, wear: 0.75, dryWear: 3.4 },
};

export const COMPOUND_IDS: readonly CompoundId[] = ['soft', 'medium', 'wet'];

/** How well the rubber suits the water on the road; 1 is a medium in the dry. */
export function compoundGrip(id: CompoundId, wetness: number): number {
  const c = COMPOUNDS[id];
  // Slicks lose their grip on the first film already.
  return MathUtils.lerp(c.dry, c.wet, MathUtils.smoothstep(wetness, 0.05, 0.6));
}

export function temperatureGrip(id: CompoundId, temperature: number): number {
  const c = COMPOUNDS[id];
  const off = Math.min(1, Math.abs(temperature - c.optimum) / c.window);
  return 1 - COLD_LOSS * off * off * (3 - 2 * off);
}

/** Gentle at first, then a clear cliff that tells the driver to stop for new tyres. */
export function wearGrip(wear: number): number {
  return 1 - WEAR_LOSS * wear - CLIFF_LOSS * MathUtils.smoothstep(wear, CLIFF_START, 1);
}

/** Grip a driver can count on for `line` water on the racing line, with tyres that suit it. */
export function roadGrip(line: number): number {
  return 1 - 0.21 * line;
}

/** Water left on the racing line, which is what decides the tyre. */
export function lineWetness(wetness: number, dryLine: number): number {
  return wetness * (1 - 0.8 * dryLine);
}

/** No DRS for anybody while the road is wet, not even once a dry line appears. */
export function tooWetForDrs(wetness: number): boolean {
  return wetness >= 0.25;
}

/** Sensible choice for the road as it is now. */
export function bestCompound(wetness: number, dryLine: number, laps = Infinity): CompoundId {
  if (lineWetness(wetness, dryLine) > 0.27) return 'wet';
  return laps <= TYRE_LIFE_LAPS / COMPOUNDS.soft.wear ? 'soft' : 'medium';
}
