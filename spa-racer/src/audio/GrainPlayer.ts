import { ENGINE_TAKE, FRAME } from './EngineTake.ts';

/** Seconds between two grains; every grain lasts four times as long, so four of them always overlap. */
const HOP = 0.0116;
const OVERLAP = 4;
/** Loudness of the output, root mean square. */
const LEVEL = 0.2;
/** How far a stretch may be played from its own pitch before a better one is looked up. */
const REACH = 1.25;
/** Below the lowest recorded note the lowest stretches are slowed down as far as needed. */
const LOWEST = 400;
const LOWEST_SOURCE = 520;
/** Frames of a stretch that should still be ahead when it is chosen. */
const AHEAD = 20;
/** Offsets tried on each side when a grain is lined up with the sound before it. */
const TRIES = 20;

/**
 * Plays the recorded engine at any pitch. The recording is cut into short overlapping grains; each grain comes from a
 * spot where the real engine ran at nearly the wanted speed and is lined up with the wave that is already sounding.
 * As long as the pitch fits, grains follow each other as recorded, so the life in the recording stays.
 */
export class GrainPlayer {
  private readonly samples: Float32Array;
  /** Of the recording, and how many of its samples go by for each one that is played at the same pitch. */
  private readonly rate: number;
  private readonly ratio: number;
  private readonly hop: number;
  private readonly window: Float32Array;
  private readonly tail: Float32Array;
  private readonly grain: Float32Array;
  private position = 0;
  private stretch = -1;
  private emitted = 0;
  private silent = true;
  private dice: number;

  /** `rate` belongs to the recording and `out` to the phone: these are often not the same. */
  constructor(samples: Float32Array, rate: number, seed: number, out = rate) {
    this.samples = samples;
    this.rate = rate;
    this.ratio = rate / out;
    this.dice = seed;
    this.hop = Math.round(out * HOP);
    const size = this.hop * OVERLAP;
    this.window = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    this.tail = new Float32Array(size);
    this.grain = new Float32Array(size);
  }

  /** Fills `out` with the engine at `note` Hz; 0 is silence. */
  render(out: Float32Array, note: number): void {
    const { tail, hop } = this;
    if (note < 1) {
      out.fill(0);
      if (!this.silent) tail.fill(0);
      this.silent = true;
      this.stretch = -1;
      this.emitted = 0;
      return;
    }
    for (let i = 0; i < out.length; i++) {
      if (this.silent || this.emitted === hop) this.next(note);
      out[i] = tail[this.emitted++]!;
    }
  }

  private next(note: number): void {
    const { tail, grain, window, hop, samples } = this;
    const size = tail.length;
    if (!this.silent) tail.copyWithin(0, hop);
    tail.fill(0, this.silent ? 0 : size - hop);
    const fits = this.follow(note);
    const source = fits > 0 ? fits : this.choose(note);
    const step = (note / source) * this.ratio;
    if (!this.silent) this.position = this.align(step, this.rate / source);
    this.silent = false;
    this.emitted = 0;

    let power = 0;
    for (let i = 0; i < size; i++) {
      const at = this.position + i * step;
      const k = Math.floor(at);
      const a = samples[k] ?? 0;
      const y = a + ((samples[k + 1] ?? 0) - a) * (at - k);
      grain[i] = y;
      power += y * y;
    }
    // Four overlapping windows add up to two.
    const gain = LEVEL / 2 / (Math.sqrt(power / size) + 1e-4);
    for (let i = 0; i < size; i++) tail[i] = tail[i]! + grain[i]! * window[i]! * gain;
    this.position += hop * step;
  }

  /** Recorded pitch at the current spot, or 0 when the stretch ends here or no longer fits. */
  private follow(note: number): number {
    const stretch = ENGINE_TAKE[this.stretch];
    if (!stretch) return 0;
    const source = stretch.notes[Math.max(0, Math.round((this.position / this.rate - stretch.start) / FRAME))];
    if (source === undefined) return 0;
    if (note < LOWEST) return source < LOWEST_SOURCE ? source : 0;
    return note < source * REACH && note > source / REACH ? source : 0;
  }

  private choose(note: number): number {
    let best = Infinity;
    let pitch = LOWEST;
    for (let s = 0; s < ENGINE_TAKE.length; s++) {
      const { start, level, notes } = ENGINE_TAKE[s]!;
      const near = 0.1 * Math.log(level);
      for (let i = 0; i < notes.length; i++) {
        const source = notes[i]!;
        const short = 1 - Math.min(1, (notes.length - i) / AHEAD);
        // A little chance keeps the same spot from returning all the time.
        const cost = Math.abs(Math.log(note / source)) - near + 0.5 * short + 0.12 * this.random();
        if (cost >= best) continue;
        best = cost;
        pitch = source;
        this.stretch = s;
        this.position = (start + i * FRAME) * this.rate;
      }
    }
    return pitch;
  }

  /** Shifts the next grain by at most one wave so that it falls in step with the sound that is fading out. */
  private align(step: number, wave: number): number {
    const { samples, tail, hop, position } = this;
    const length = tail.length - hop;
    let best = -Infinity;
    let found = position;
    for (let n = -TRIES; n <= TRIES; n++) {
      const from = position + (n / TRIES) * wave;
      let match = 0;
      let power = 1e-6;
      for (let i = 0; i < length; i += 2) {
        const y = samples[Math.round(from + i * step)] ?? 0;
        match += y * tail[i]!;
        power += y * y;
      }
      const score = match / Math.sqrt(power);
      if (score <= best) continue;
      best = score;
      found = from;
    }
    return found;
  }

  private random(): number {
    this.dice = (Math.imul(this.dice, 1664525) + 1013904223) >>> 0;
    return this.dice / 2 ** 32;
  }
}

/** Pitch of a recorded engine at the rev limit and top speed. */
const TOP_NOTE = 650;

/**
 * Pitch of the engine in Hz. The close gears of the car keep the crank between 9,000 and 11,700 rpm, less than five
 * semitones, so true pitch hardly tells how fast you go. Here every gear sweeps nearly twice as far, and the whole
 * range climbs with the speed of the car, m/s.
 */
export function engineNote(rpm: number, speed: number): number {
  const x = Math.max(0, rpm) / 12_000;
  const idle = 0.35;
  const sweep = x < idle ? (0.34 * x) / idle : 0.34 + 0.66 * ((x - idle) / (1 - idle)) ** 1.9;
  return TOP_NOTE * sweep * (0.8 + 0.2 * Math.min(1, Math.abs(speed) / 100));
}
