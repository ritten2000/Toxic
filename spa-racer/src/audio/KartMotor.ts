import { MathUtils } from 'three';
import { KART_TAKE } from './KartTake.ts';

/** Revs of a kart that stands still and of one at full speed on the flat, and the pitch of its engine there, Hz. */
const REVS = [4300, 9500] as const;
const NOTE = [80, 208] as const;
/** Full speed on the flat, m/s, and the highest the pitch can go on the scale above. */
const FLAT = 19;
const MOST = 1.04;
/** Between these pitches the recording at tick-over hands over to the one at full throttle. */
const HANDOVER = [98, 140] as const;
/** The exhaust opens with the throttle, Hz. */
const TONE = [3800, 18_000] as const;
/** Weight of the exhaust: a boost below this pitch, Hz and dB, and how loud the same engine runs along an octave lower at speed. */
const BODY = { below: 190, boost: 5, octave: 0.6 } as const;
/** The recording at tick-over has high peaks and is therefore stored softer than the others. */
const IDLE = 1.28;

export type KartLoop = keyof typeof KART_TAKE;

/** Pitch of the engine at `rpm`, Hz. */
export function kartNote(rpm: number): number {
  return NOTE[0] * (NOTE[1] / NOTE[0]) ** MathUtils.clamp((rpm - REVS[0]) / (REVS[1] - REVS[0]), -0.1, MOST);
}

/**
 * Revs at `speed`, m/s. Up to full speed on the flat they go with the wheels; faster than that, down the shaft or out of the
 * looping, the engine runs into its limiter: a recording that is played much faster sounds like a toy.
 */
export function kartRevs(speed: number): number {
  const flat = Math.min(speed, FLAT);
  return REVS[0] + (REVS[1] - REVS[0]) * (flat / 21) + 420 * (1 - Math.exp(-(speed - flat) / 4));
}

/** A stretch of the kart recordings that goes on for ever. `phase` is where in it to begin, 0..1. */
export function kartLoop(c: BaseAudioContext, buffer: AudioBuffer, name: KartLoop, into: AudioNode, phase = 0): AudioBufferSourceNode {
  const [start, length] = KART_TAKE[name];
  const source = new AudioBufferSourceNode(c, { buffer, loop: true, loopStart: start, loopEnd: start + length });
  source.connect(into);
  source.start(0, start + phase * length);
  return source;
}

/** One engine without gears: the revs go with the wheels, so two recordings slide up and down and into each other. */
export class KartMotor {
  readonly level: GainNode;
  /** How far the exhaust opens with speed, 0 for not at all. */
  open = 1;
  readonly out: AudioNode;
  private readonly c: BaseAudioContext;
  private readonly tone: BiquadFilterNode;
  private readonly low: GainNode;
  private readonly high: GainNode;
  private readonly deep: GainNode;
  private readonly fast: 'full' | 'rival';
  private sources: readonly [AudioBufferSourceNode, AudioBufferSourceNode, AudioBufferSourceNode] | null = null;

  /** `fast` is the recording at full throttle: an opponent has another engine than the player. */
  constructor(c: BaseAudioContext, out: AudioNode, fast: 'full' | 'rival') {
    this.c = c;
    this.fast = fast;
    this.out = out;
    this.tone = new BiquadFilterNode(c, { type: 'lowpass', frequency: TONE[0], Q: 0.3 });
    this.low = new GainNode(c, { gain: 1 });
    this.high = new GainNode(c, { gain: 0 });
    this.level = new GainNode(c, { gain: 0 });
    this.low.connect(this.tone);
    this.high.connect(this.tone);
    this.deep = new GainNode(c, { gain: 0 });
    this.deep.connect(this.tone);
    const body = new BiquadFilterNode(c, { type: 'lowshelf', frequency: BODY.below, gain: BODY.boost });
    this.tone.connect(body).connect(this.level).connect(out);
  }

  /** `phase` keeps two karts from sounding as one. */
  attach(buffer: AudioBuffer, phase: number): void {
    this.sources = [kartLoop(this.c, buffer, 'idle', this.low, phase), kartLoop(this.c, buffer, this.fast, this.high, phase), kartLoop(this.c, buffer, 'idle', this.deep, (phase + 0.3) % 1)];
  }

  set(now: number, rpm: number, speed: number, load: number, doppler = 1): void {
    if (!this.sources) return;
    const note = kartNote(rpm);
    const high = MathUtils.smoothstep(note, ...HANDOVER);
    const [low, full, deep] = this.sources;
    low.playbackRate.setTargetAtTime((note * doppler) / KART_TAKE.idle[2], now, 0.03);
    full.playbackRate.setTargetAtTime((note * doppler) / KART_TAKE[this.fast][2], now, 0.03);
    deep.playbackRate.setTargetAtTime((note * doppler) / KART_TAKE.idle[2] / 2, now, 0.03);
    this.deep.gain.setTargetAtTime(BODY.octave * high * (0.5 + 0.5 * load), now, 0.05);
    this.low.gain.setTargetAtTime(IDLE * Math.cos((high * Math.PI) / 2), now, 0.03);
    this.high.gain.setTargetAtTime(Math.sin((high * Math.PI) / 2), now, 0.03);
    // Dull at walking pace, and brighter all the way up to full speed.
    const fast = MathUtils.clamp(speed / FLAT, 0, 1);
    this.tone.frequency.setTargetAtTime(MathUtils.lerp(...TONE, load) * (0.55 + 0.45 * high) * (1 - 0.42 * this.open * (1 - fast)), now, 0.05);
  }
}
