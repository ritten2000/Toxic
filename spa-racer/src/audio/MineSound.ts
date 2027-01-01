import { MathUtils } from 'three';

/** What can be heard of the train: how near, on which side, how fast, and how far it has rolled. */
export interface TrainNews {
  readonly near: number;
  /** -1 left .. 1 right. */
  readonly side: number;
  readonly speed: number;
  readonly rolled: number;
  readonly hoot: boolean;
}

const LEVEL = { deep: 0.17, roll: 0.5, clack: 0.5, iron: 0.16, drip: 0.05, horn: 0.15 } as const;
/** Metres of rail between two joints, and between the axles of one wagon. */
const RAILS = 2.75;
const AXLE = 1.5;

/** The coal mine: a deep hum of air, pickaxes that ring somewhere, drops of water, and a train. Everything comes back from the rock. */
export class MineSound {
  private readonly context: AudioContext;
  private readonly out: GainNode;
  private readonly cave: GainNode;
  private readonly noise: AudioBuffer;
  private readonly deep: GainNode;
  private readonly roll: GainNode;
  private readonly rollTone: BiquadFilterNode;
  private readonly squeal: GainNode;
  private readonly pan: StereoPannerNode;
  private wait = 0.6;
  private joint = 0;
  private level = 0;

  constructor(context: AudioContext, node: AudioNode) {
    this.context = context;
    this.out = new GainNode(context, { gain: 0 });
    this.out.connect(node);
    // Two echoes of different length that feed themselves, duller every time.
    this.cave = new GainNode(context, { gain: 0.5 });
    for (const [long, back, side] of [[0.173, 0.46, -0.6], [0.271, 0.42, 0.6]] as const) {
      const delay = new DelayNode(context, { delayTime: long, maxDelayTime: 0.5 });
      const dull = new BiquadFilterNode(context, { type: 'lowpass', frequency: 2100 });
      const again = new GainNode(context, { gain: back });
      this.cave.connect(delay).connect(dull).connect(again).connect(delay);
      dull.connect(new StereoPannerNode(context, { pan: side })).connect(this.out);
    }
    const rate = context.sampleRate;
    this.noise = context.createBuffer(1, rate * 3, rate);
    const data = this.noise.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = brown * 0.985 + (Math.random() * 2 - 1) * 0.12;
      data[i] = brown + (Math.random() * 2 - 1) * 0.16;
    }
    // The ends of the loop meet.
    const fade = Math.round(rate * 0.1);
    for (let i = 0; i < fade; i++) data[i] = MathUtils.lerp(data[data.length - fade + i]!, data[i]!, i / fade);
    const loop = { buffer: this.noise, loop: true, loopEnd: 3 - 0.1 };
    const hum = new AudioBufferSourceNode(context, loop);
    this.deep = new GainNode(context, { gain: LEVEL.deep });
    hum.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: 170, Q: 1.2 })).connect(this.deep).connect(this.out);
    const train = new AudioBufferSourceNode(context, { ...loop, playbackRate: 0.8 });
    this.rollTone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 300, Q: 0.8 });
    this.roll = new GainNode(context, { gain: 0 });
    this.pan = new StereoPannerNode(context);
    train.connect(this.rollTone).connect(this.roll).connect(this.pan);
    const flange = new AudioBufferSourceNode(context, { ...loop, playbackRate: 1.1 });
    this.squeal = new GainNode(context, { gain: 0 });
    flange.connect(new BiquadFilterNode(context, { type: 'bandpass', frequency: 2350, Q: 16 })).connect(this.squeal).connect(this.pan);
    this.pan.connect(this.out);
    this.pan.connect(this.cave);
    for (const source of [hum, train, flange]) source.start(0, Math.random() * 2);
  }

  /** Whether this was made for that context; a phone may have thrown the old one away. */
  fits(context: BaseAudioContext): boolean {
    return this.context === context;
  }

  /** `inside` 0..1: how far into the mine one is. */
  update(dt: number, inside: number, train: TrainNews): void {
    const { context } = this;
    const t = context.currentTime;
    if (Math.abs(inside - this.level) > 0.004) this.out.gain.setTargetAtTime((this.level = inside), t, 0.15);
    const close = train.near < 90 ? 1 / (1 + (train.near / 13) ** 2) : 0;
    const fast = MathUtils.clamp(train.speed / 16, 0, 1.2);
    this.roll.gain.setTargetAtTime(LEVEL.roll * close * fast, t, 0.08);
    this.rollTone.frequency.setTargetAtTime(170 + 650 * close * fast, t, 0.08);
    this.squeal.gain.setTargetAtTime(0.5 * close * close * fast, t, 0.2);
    this.pan.pan.setTargetAtTime(train.side * 0.75, t, 0.08);
    if (inside < 0.05) return;
    if (train.hoot) this.horn();
    // Two axles over every joint: ka-dunk, ka-dunk.
    const joint = Math.floor(train.rolled / RAILS);
    if (joint !== this.joint && close > 0.04) for (const late of [0, AXLE / Math.max(4, train.speed)]) this.knock(t + late, LEVEL.clack * close * (late ? 0.75 : 1));
    this.joint = joint;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.45 + 1.1 * Math.random();
    if (Math.random() < 0.62) this.pick();
    else this.drip();
  }

  /** A wheel on a joint: a dull blow with a little iron in it. */
  private knock(t: number, loud: number): void {
    this.blow(t, 260, 1.1, 0.11, loud * 1.7, this.pan);
    this.ring(t, [172, 431], 0.09, loud * 0.22, this.pan);
  }

  /** Somebody swings a pickaxe, two or three times. */
  private pick(): void {
    const { context } = this;
    const side = new StereoPannerNode(context, { pan: Math.random() * 1.6 - 0.8 });
    const gain = new GainNode(context, { gain: 0.35 + 0.65 * Math.random() });
    gain.connect(side);
    side.connect(this.out);
    side.connect(this.cave);
    const base = 1750 + 900 * Math.random();
    const times = 1 + Math.floor(Math.random() * 3);
    let last = 0;
    for (let k = 0; k < times; k++) {
      last = context.currentTime + 0.02 + k * (0.52 + 0.05 * Math.random());
      // Steel in rock: a crack, a short ring that is not a chord, and crumbs that fall.
      this.blow(last, 3400, 0.9, 0.035, LEVEL.iron * 1.5, gain);
      this.blow(last, 420, 0.8, 0.07, LEVEL.iron * 1.4, gain);
      this.ring(last, [base, base * 1.48, base * 2.31], 0.16, LEVEL.iron * 0.36, gain);
      this.blow(last + 0.09 + 0.05 * Math.random(), 2400, 1.5, 0.12, LEVEL.iron * 0.22, gain);
    }
    setTimeout(() => side.disconnect(), (last - context.currentTime + 1) * 1000);
  }

  private drip(): void {
    const { context } = this;
    const t = context.currentTime + 0.02;
    const from = 900 + 500 * Math.random();
    const tone = new OscillatorNode(context, { frequency: from });
    tone.frequency.exponentialRampToValueAtTime(from * 1.9, t + 0.05);
    const gain = this.swell(t, 0.07, LEVEL.drip);
    tone.connect(gain);
    gain.connect(this.out);
    gain.connect(this.cave);
    tone.start(t);
    tone.stop(t + 0.1);
    tone.onended = () => gain.disconnect();
  }

  /** Two blasts on a flute with two pipes. */
  private horn(): void {
    const { context } = this;
    for (const [start, long] of [[0.02, 0.22], [0.34, 0.75]] as const) {
      const t = context.currentTime + start;
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(LEVEL.horn, t + 0.05);
      gain.gain.setValueAtTime(LEVEL.horn, t + long);
      gain.gain.linearRampToValueAtTime(0, t + long + 0.12);
      const soft = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1250 });
      for (const pitch of [311, 369.5, 466]) {
        const tone = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch * 0.97 });
        tone.frequency.linearRampToValueAtTime(pitch, t + 0.07);
        tone.connect(new GainNode(context, { gain: 0.3 })).connect(soft);
        tone.start(t);
        tone.stop(t + long + 0.15);
        tone.onended = () => gain.disconnect();
      }
      const air = new AudioBufferSourceNode(context, { buffer: this.noise });
      air.connect(new BiquadFilterNode(context, { type: 'bandpass', frequency: 900, Q: 1 })).connect(new GainNode(context, { gain: 0.5 })).connect(soft);
      air.start(t, Math.random(), long + 0.15);
      soft.connect(gain).connect(this.pan);
    }
  }

  private swell(t: number, long: number, loud: number): GainNode {
    const gain = new GainNode(this.context, { gain: 0 });
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(loud, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(loud * 0.002, t + long);
    gain.gain.linearRampToValueAtTime(0, t + long + 0.01);
    return gain;
  }

  private blow(t: number, pitch: number, q: number, long: number, loud: number, to: AudioNode): void {
    const source = new AudioBufferSourceNode(this.context, { buffer: this.noise });
    const gain = this.swell(t, long, loud * 2.4);
    source.connect(new BiquadFilterNode(this.context, { type: 'bandpass', frequency: pitch, Q: q })).connect(gain).connect(to);
    source.start(t, Math.random() * 2, long + 0.03);
    source.onended = () => gain.disconnect();
  }

  private ring(t: number, pitches: readonly number[], long: number, loud: number, to: AudioNode): void {
    pitches.forEach((frequency, i) => {
      const tone = new OscillatorNode(this.context, { frequency });
      const gain = this.swell(t, long / (1 + i * 0.5), loud / (1 + i * 0.6));
      tone.connect(gain).connect(to);
      tone.start(t);
      tone.stop(t + long + 0.02);
      tone.onended = () => gain.disconnect();
    });
  }
}
