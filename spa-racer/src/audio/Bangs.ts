/** Different bangs, so that two in a row are never the same. */
const KINDS = 6;
const LENGTH = 0.42;

/** One bang at a fixed loudness: `random` gives numbers from 0 to 1. */
export function bang(rate: number, random: () => number): Float32Array<ArrayBuffer> {
  const n = Math.round(rate * LENGTH);
  const out = new Float32Array(n);
  const vary = (spread: number): number => 1 + spread * (random() * 2 - 1);
  const deep = 88 * vary(0.12);
  const sweep = 330 * vary(0.2);
  const thump = 0.052 * vary(0.2);
  const pipe = Math.round(rate * 0.0047 * vary(0.2));
  const low = (hz: number): number => 1 - Math.exp((-2 * Math.PI * hz) / rate);
  const [soft, dull] = [low(2600 * vary(0.2)), low(420)];
  let phase = 0;
  let body = 0;
  let rumble = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const hiss = random() * 2 - 1;
    body += (hiss - body) * soft;
    rumble += (hiss - rumble) * dull;
    // The pressure wave drops in pitch; small speakers get their thump from its first, higher part.
    phase += (2 * Math.PI * (deep + sweep * Math.exp(-t / 0.017))) / rate;
    const wave = Math.sin(phase) * Math.exp(-t / thump);
    const flame = body * Math.exp(-t / 0.024) * 1.9 + (hiss - body) * Math.exp(-t / 0.0035) * 0.9;
    const tail = rumble * Math.exp(-t / 0.095) * 1.5;
    // The pipe throws part of it back, which gives the hollow ring of an exhaust.
    const ring = i >= pipe ? out[i - pipe]! * 0.42 : 0;
    out[i] = (wave + flame + tail) * Math.min(1, t / 0.0006) + ring;
  }
  let peak = 0;
  for (let i = 0; i < n; i++) {
    out[i] = Math.tanh(out[i]! * 1.9) * Math.min(1, (n - i) / (rate * 0.03));
    peak = Math.max(peak, Math.abs(out[i]!));
  }
  for (let i = 0; i < n; i++) out[i] = out[i]! / peak;
  return out;
}

/** Bangs in the exhaust, made once and then only played, so that every one lands with the same punch. */
export class Bangs {
  private readonly context: BaseAudioContext;
  private readonly out: AudioNode;
  private readonly buffers: AudioBuffer[];
  private readonly random: () => number;
  private last = 0;

  constructor(context: BaseAudioContext, out: AudioNode, random: () => number) {
    this.context = context;
    this.out = out;
    this.random = random;
    this.buffers = Array.from({ length: KINDS }, () => {
      const samples = bang(context.sampleRate, random);
      const buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      return buffer;
    });
  }

  /** `pitch` above 1 makes a bang smaller and shorter. */
  play(at: number, level: number, pitch: number): void {
    this.last = (this.last + 1 + Math.floor(this.random() * (KINDS - 1))) % KINDS;
    const source = new AudioBufferSourceNode(this.context, { buffer: this.buffers[this.last]!, playbackRate: pitch });
    const gain = new GainNode(this.context, { gain: level });
    source.connect(gain).connect(this.out);
    source.onended = () => gain.disconnect();
    source.start(at);
  }
}
