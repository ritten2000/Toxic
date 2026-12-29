/** Written by tools/bake_voice.py: start and length in seconds of every sentence in public/audio/radio.mp3. */
export const RADIO_TAKE = {
  box: [0.25, 0.622],
  drs: [1.122, 1.353],
  last: [2.725, 1.191],
  near: [4.165, 0.841],
  push: [5.257, 1.102],
  win: [6.609, 1.34],
} as const satisfies Record<string, readonly [number, number]>;
export type Sentence = keyof typeof RADIO_TAKE;
