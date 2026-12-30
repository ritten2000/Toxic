import { MathUtils } from 'three';
import { KART_TAKE } from './KartTake.ts';

/** Revs of a kart that stands still and of one at full speed on the flat, and the pitch of its engine there, Hz. */
const REVS = [4300, 9500] as const;
const NOTE = [80, 208] as const;
/** Between these pitches the recording at tick-over hands over to the one at full throttle. */
const HANDOVER = [98, 140] as const;
/** The exhaust opens with the throttle, Hz. */
const TONE = [1500, 9000] as const;

export type KartLoop = keyof typeof KART_TAKE;
/** Four slides of the tyres, so that no two corners sound the same. */
export const SKIDS: readonly KartLoop[] = ['tyres', 'tyres2', 'tyres3', 'tyres4'];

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
  readonly out: AudioNode;
  private readonly c: BaseAudioContext;
  private readonly tone: BiquadFilterNode;
  private readonly low: GainNode;
  private readonly high: GainNode;
  private readonly fast: 'full' | 'rival';
  private sources: readonly [AudioBufferSourceNode, AudioBufferSourceNode] | null = null;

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
    this.tone.connect(this.level).connect(out);
  }

  /** `phase` keeps two karts from sounding as one. */
  attach(buffer: AudioBuffer, phase: number): void {
    this.sources = [kartLoop(this.c, buffer, 'idle', this.low, phase), kartLoop(this.c, buffer, this.fast, this.high, phase)];
  }

  set(now: number, rpm: number, _speed: number, load: number, doppler = 1): void {
    if (!this.sources) return;
    const note = NOTE[0] * (NOTE[1] / NOTE[0]) ** MathUtils.clamp((rpm - REVS[0]) / (REVS[1] - REVS[0]), -0.1, 1.3);
    const high = MathUtils.smoothstep(note, ...HANDOVER);
    this.sources.forEach((source, i) => source.playbackRate.setTargetAtTime((note * doppler) / KART_TAKE[i === 0 ? 'idle' : this.fast][2], now, 0.03));
    this.low.gain.setTargetAtTime(Math.cos((high * Math.PI) / 2), now, 0.03);
    this.high.gain.setTargetAtTime(Math.sin((high * Math.PI) / 2), now, 0.03);
    this.tone.frequency.setTargetAtTime(MathUtils.lerp(...TONE, load) * (0.55 + 0.45 * high), now, 0.05);
  }
}
