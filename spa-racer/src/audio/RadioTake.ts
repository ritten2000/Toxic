/** Written by tools/bake_voice.py: start and length in seconds of every sentence in public/audio/radio.mp3. */
export const RADIO_TAKE = {
  best: [0.25, 1.357],
  box: [1.857, 0.622],
  catch: [2.728, 1.805],
  drs: [4.783, 1.353],
  dry: [6.386, 1.972],
  keep: [8.608, 1.77],
  last: [10.628, 1.191],
  lead: [12.069, 1.7],
  near: [14.019, 0.841],
  push: [15.11, 1.102],
  rain: [16.463, 1.536],
  slicks: [18.249, 1.827],
  storm: [20.326, 1.684],
  two: [22.26, 1.672],
  wets: [24.181, 1.648],
  win: [26.079, 1.34],
  worn: [27.669, 1.822],
} as const satisfies Record<string, readonly [number, number]>;
export type Sentence = keyof typeof RADIO_TAKE;
