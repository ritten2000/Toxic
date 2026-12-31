/** Written by tools/bake_kart.py: start and length of every loop in public/audio/kart.mp3, seconds, and its pitch in Hz. */
export const KART_TAKE = {
  idle: [0.1200, 5.4895, 79],
  full: [5.8495, 2.8229, 200],
  rival: [8.9124, 2.5171, 164],
  around: [11.6695, 21.4968, 0],
} as const;
/** Changes with the recording. */
export const KART_STAMP = '5156d4a4';
/** Slides of the tyres: where one begins, the stretch that goes round, its whole length, and where its end stands. */
export const SKID_TAKE: readonly (readonly [start: number, loopStart: number, loopEnd: number, length: number, tail: number])[] = [
  [33.3063, 33.7363, 34.4863, 1.4800, 34.6063],
  [34.9763, 35.2163, 35.8463, 1.4200, 35.9663],
  [36.5863, 36.8263, 37.1463, 0.8300, 37.2663],
  [37.6063, 38.0563, 38.7563, 2.1500, 38.8763],
];
