/** Written by tools/bake_shifts.py: every gear down in public/audio/shifts.wav, its start in seconds and its engine note in Hz. */
export const SHIFT_LENGTH = 0.15;
export const SHIFT_TAKE: readonly (readonly [start: number, note: number])[] = [
  [0.0000, 640],
  [0.1700, 650],
  [0.3400, 642],
  [0.5100, 620],
  [0.6800, 610],
];
