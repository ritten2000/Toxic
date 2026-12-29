/** Written by tools/bake_voice.py: start and length in seconds of every sentence in public/audio/radio.mp3. */
export const RADIO_TAKE = {
  best: [0.25, 1.357],
  box: [1.857, 0.622],
  catch: [2.728, 1.805],
  drs: [4.783, 1.353],
  dry: [6.386, 1.972],
  hit: [8.608, 1.813],
  keep: [10.671, 1.77],
  last: [12.691, 1.191],
  lead: [14.132, 1.7],
  near: [16.082, 0.841],
  push: [17.173, 1.102],
  rain: [18.526, 1.536],
  slicks: [20.312, 1.827],
  storm: [22.389, 1.684],
  two: [24.323, 1.672],
  wets: [26.244, 1.648],
  win: [28.142, 1.34],
  worn: [29.732, 1.822],
} as const satisfies Record<string, readonly [number, number]>;
export type Sentence = keyof typeof RADIO_TAKE;
