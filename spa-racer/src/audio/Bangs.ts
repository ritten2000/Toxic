import { POP_TAKE } from './PopTake.ts';

/** Seconds of the recording before the bang itself. */
const LEAD = 0.004;
const DEEP = POP_TAKE.length - 1;

/** Recorded bangs of a racing exhaust, picked in turn so that two in a row are never the same. */
export class Bangs {
  private readonly context: BaseAudioContext;
  private readonly out: AudioNode;
  private readonly random: () => number;
  private last = 0;
  /** The recording; until it has arrived the exhaust is silent. */
  take: AudioBuffer | null = null;

  constructor(context: BaseAudioContext, out: AudioNode, random: () => number) {
    this.context = context;
    this.out = out;
    this.random = random;
  }

  /** `pitch` above 1 makes a pop smaller and shorter. */
  pop(at: number, level: number, pitch: number): void {
    this.last = (this.last + 1 + Math.floor(this.random() * (DEEP - 1))) % DEEP;
    this.play(this.last, at, level, pitch);
  }

  /** The heavy one, for a gear down at high revs. */
  deep(at: number, level: number, pitch: number): void {
    this.play(DEEP, at, level, pitch);
  }

  private play(kind: number, at: number, level: number, pitch: number): void {
    if (!this.take) return;
    const [start, length] = POP_TAKE[kind]!;
    const source = new AudioBufferSourceNode(this.context, { buffer: this.take, playbackRate: pitch });
    const gain = new GainNode(this.context, { gain: level });
    source.connect(gain).connect(this.out);
    source.onended = () => gain.disconnect();
    source.start(Math.max(this.context.currentTime, at - LEAD / pitch), start, length);
  }
}
