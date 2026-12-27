import { MathUtils } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';

/** Loudness of every voice before the master volume: the values to tune first. */
export const AUDIO_GAIN = {
  master: 0.6,
  engine: 0.34,
  turbo: 0.035,
  hybrid: 0.022,
  tyres: 0.3,
  roll: 0.13,
  wind: 0.2,
  rain: 0.17,
  kerb: 0.5,
  impact: 0.95,
  rival: 0.2,
} as const;

/** Four-stroke V6: three ignitions per turn of the crank. */
const IGNITIONS = 3;
/** Parameter changes per second; the ramps in between are smooth. */
const RATE = 30;

/** Everything the synthesizer listens to, rewritten by the game each frame. */
export interface SoundScene {
  rpm: number;
  /** Throttle, 0..1. */
  load: number;
  /** m/s. */
  speed: number;
  /** Hardest working tyre: 0 rolls cleanly, 1 slides. */
  slip: number;
  /** Share of tyres on grass or gravel. */
  loose: number;
  /** Share of tyres on a kerb. */
  kerb: number;
  wet: number;
  rain: number;
  /** Gust strength, -1..1. */
  gust: number;
  /** Closest opponent: distance in metres (Infinity for none), speed and closing speed in m/s, side -1..1. */
  rivalDistance: number;
  rivalSpeed: number;
  rivalClosing: number;
  rivalSide: number;
}

export function createSoundScene(): SoundScene {
  return { rpm: 4200, load: 0, speed: 0, slip: 0, loose: 0, kerb: 0, wet: 0, rain: 0, gust: 0, rivalDistance: Infinity, rivalSpeed: 0, rivalClosing: 0, rivalSide: 0 };
}

interface Voice {
  readonly gain: GainNode;
  readonly filter: BiquadFilterNode;
}

/**
 * Procedural sound: oscillators and one loop of noise, no samples to download. All nodes are created once by `start`,
 * which must be called from a tap or key press; after that only parameters move.
 */
export class AudioEngine {
  readonly scene = createSoundScene();
  private volume: number = AUDIO_GAIN.master;
  private muted = false;
  private wanted = false;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private engine: Voice | null = null;
  private rival: Voice | null = null;
  private rivalPan: StereoPannerNode | null = null;
  private firing: OscillatorNode[] = [];
  private rivalFiring: OscillatorNode | null = null;
  private turbo: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private hybrid: OscillatorNode | null = null;
  private hybridGain: GainNode | null = null;
  private squeal: Voice | null = null;
  private roll: Voice | null = null;
  private wind: Voice | null = null;
  private rain: Voice | null = null;
  private kerb: OscillatorNode | null = null;
  private kerbGain: GainNode | null = null;
  private thud: OscillatorNode | null = null;
  private thudGain: GainNode | null = null;
  private crunch: Voice | null = null;
  private spool = 0;
  private timer = 0;
  private quiet = 0;

  /** Analyser access for meters and tests; null until the sound has started. */
  get output(): { readonly context: AudioContext; readonly node: AudioNode } | null {
    return this.context && this.master ? { context: this.context, node: this.master } : null;
  }

  get supported(): boolean {
    return typeof AudioContext !== 'undefined';
  }

  /** Builds the graph on the first call. Browsers only allow this inside a user gesture. */
  start(): void {
    this.wanted = true;
    if (!this.supported) return;
    if (!this.context) {
      try {
        this.build(new AudioContext({ latencyHint: 'interactive' }));
      } catch (error) {
        // The game is complete without sound, so a refused audio device must not stop it.
        console.warn('[Audio] Sound is not available.', error);
        return;
      }
    }
    void this.context?.resume();
  }

  /** Follows the game loop: silent while paused, hidden or without graphics. */
  setRunning(on: boolean): void {
    const c = this.context;
    if (!c || c.state === 'closed') return;
    if (on && this.wanted) void c.resume();
    else void c.suspend();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolume();
  }

  setVolume(volume: number): void {
    this.volume = MathUtils.clamp(volume, 0, 1);
    this.applyVolume();
  }

  private applyVolume(): void {
    if (!this.context || !this.master) return;
    // Loudness is felt on a curve: half the slider should sound half as loud.
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * this.volume * 1.6, this.context.currentTime, 0.04);
  }

  /** Releases the audio device for good. */
  dispose(): void {
    const c = this.context;
    this.wanted = false;
    this.context = this.master = null;
    if (c && c.state !== 'closed') void c.close();
  }

  private build(c: AudioContext): void {
    this.context = c;
    const limiter = new DynamicsCompressorNode(c, { threshold: -14, ratio: 8, attack: 0.004, release: 0.18 });
    this.master = new GainNode(c, { gain: 0 });
    this.master.connect(limiter).connect(c.destination);
    const out = this.master;

    // Two seconds of white noise, shared by every noise voice at its own playback speed.
    const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buffer.getChannelData(0);
    const noise = new Noise(WORLD_SEED + 7);
    for (let i = 0; i < data.length; i++) data[i] = noise.hash(Math.imul(i, 40503) >>> 7) * 2 - 1;
    const hiss = (type: BiquadFilterType, frequency: number, q: number, rate: number): Voice => {
      const source = new AudioBufferSourceNode(c, { buffer, loop: true, playbackRate: rate });
      const filter = new BiquadFilterNode(c, { type, frequency, Q: q });
      const gain = new GainNode(c, { gain: 0 });
      source.connect(filter).connect(gain).connect(out);
      source.start(0, rate * 0.4);
      return { gain, filter };
    };
    const tone = (type: OscillatorType, frequency: number, into: AudioNode, level: number): OscillatorNode => {
      const oscillator = new OscillatorNode(c, { type, frequency });
      const gain = new GainNode(c, { gain: level });
      oscillator.connect(gain).connect(into);
      oscillator.start();
      return oscillator;
    };

    // Engine: ignition pulse, half order and third order, driven into soft distortion and opened by the throttle.
    const curve = new Float32Array(257);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / 128) - 1) * 2.6);
    const drive = new WaveShaperNode(c, { curve, oversample: '2x' });
    const engineFilter = new BiquadFilterNode(c, { type: 'lowpass', frequency: 900, Q: 0.9 });
    const engineGain = new GainNode(c, { gain: 0 });
    drive.connect(engineFilter).connect(engineGain).connect(out);
    this.engine = { gain: engineGain, filter: engineFilter };
    this.firing = [tone('sawtooth', 210, drive, 0.55), tone('triangle', 105, drive, 0.5), tone('sawtooth', 317, drive, 0.2)];
    this.turboGain = new GainNode(c, { gain: 0 });
    this.turboGain.connect(out);
    this.turbo = tone('sine', 2400, this.turboGain, 1);
    this.hybridGain = new GainNode(c, { gain: 0 });
    this.hybridGain.connect(out);
    this.hybrid = tone('triangle', 600, this.hybridGain, 1);

    this.squeal = hiss('bandpass', 980, 5, 1);
    this.roll = hiss('lowpass', 320, 0.4, 0.55);
    this.wind = hiss('bandpass', 420, 0.5, 0.8);
    this.rain = hiss('highpass', 2600, 0.3, 1.25);
    this.crunch = hiss('lowpass', 850, 0.6, 0.7);

    this.kerbGain = new GainNode(c, { gain: 0 });
    this.kerbGain.connect(out);
    this.kerb = tone('triangle', 60, this.kerbGain, 1);
    this.thudGain = new GainNode(c, { gain: 0 });
    this.thudGain.connect(out);
    this.thud = tone('sine', 62, this.thudGain, 1);

    this.rivalPan = new StereoPannerNode(c, { pan: 0 });
    const rivalFilter = new BiquadFilterNode(c, { type: 'lowpass', frequency: 700, Q: 0.7 });
    const rivalGain = new GainNode(c, { gain: 0 });
    rivalFilter.connect(rivalGain).connect(this.rivalPan).connect(out);
    this.rival = { gain: rivalGain, filter: rivalFilter };
    this.rivalFiring = tone('sawtooth', 300, rivalFilter, 1);
    this.applyVolume();
  }

  /** Call once per frame with the fresh `scene`. */
  update(dt: number): void {
    const c = this.context;
    if (!c || c.state !== 'running' || dt <= 0) return;
    this.quiet = Math.max(0, this.quiet - dt);
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 1 / RATE;
    const x = this.scene;
    const now = c.currentTime;
    const ease = 0.035;
    const to = (param: AudioParam, value: number, time = ease): void => {
      param.setTargetAtTime(value, now, time);
    };
    const speed = Math.abs(x.speed);
    const fast = MathUtils.clamp(speed / 90, 0, 1);

    const f = ignitionFrequency(x.rpm);
    const revs = MathUtils.clamp(x.rpm / 12_000, 0, 1.05);
    to(this.firing[0]!.frequency, f, 0.018);
    to(this.firing[1]!.frequency, f * 0.5, 0.018);
    to(this.firing[2]!.frequency, f * 1.503, 0.018);
    to(this.engine!.filter.frequency, 380 + 900 * revs + 3400 * x.load * revs);
    to(this.engine!.gain.gain, AUDIO_GAIN.engine * (0.3 + 0.28 * revs + 0.42 * x.load));
    // The turbo needs a moment to spin up and sighs when you lift.
    this.spool += (x.load * revs - this.spool) * (x.load > this.spool ? 0.09 : 0.05);
    to(this.turbo!.frequency, 1700 + 5200 * this.spool, 0.08);
    to(this.turboGain!.gain, AUDIO_GAIN.turbo * this.spool * this.spool);
    // Electric drive: pitch follows the wheels, louder when it pushes or harvests.
    to(this.hybrid!.frequency, 240 + speed * 21, 0.05);
    to(this.hybridGain!.gain, AUDIO_GAIN.hybrid * fast * (0.35 + 0.65 * Math.abs(x.load - 0.35)));

    const slide = MathUtils.smoothstep(x.slip, 0.18, 0.9) * MathUtils.smoothstep(speed, 4, 14);
    to(this.squeal!.gain.gain, AUDIO_GAIN.tyres * slide * (1 - 0.85 * x.wet) * (1 - x.loose));
    to(this.squeal!.filter.frequency, 760 + 420 * slide + 260 * fast);
    to(this.roll!.gain.gain, AUDIO_GAIN.roll * (fast * (1 + x.wet) + x.loose * MathUtils.smoothstep(speed, 2, 22) * 2.6));
    to(this.roll!.filter.frequency, 220 + 520 * fast + 1300 * x.wet * fast + 500 * x.loose);
    to(this.wind!.gain.gain, AUDIO_GAIN.wind * (fast * fast * (1 + 0.18 * x.gust) + x.rain * (0.12 + 0.08 * x.gust)), 0.12);
    to(this.wind!.filter.frequency, 300 + 620 * fast + 90 * x.gust, 0.15);
    to(this.rain!.gain.gain, AUDIO_GAIN.rain * x.rain * (0.82 + 0.18 * x.gust), 0.25);
    // Kerb teeth pass at the speed of the car, which gives the familiar rattle.
    to(this.kerb!.frequency, MathUtils.clamp(speed * 1.13, 12, 130));
    to(this.kerbGain!.gain, AUDIO_GAIN.kerb * x.kerb * MathUtils.smoothstep(speed, 3, 30), 0.015);

    const near = x.rivalDistance < 140 ? 1 / (1 + (x.rivalDistance / 11) ** 2) : 0;
    const doppler = 343 / (343 - MathUtils.clamp(x.rivalClosing, -120, 120));
    to(this.rivalFiring!.frequency, ignitionFrequency(7200 + 4300 * ((x.rivalSpeed / 15) % 1)) * doppler, 0.03);
    to(this.rival!.gain.gain, AUDIO_GAIN.rival * near * MathUtils.smoothstep(x.rivalSpeed, 1, 12), 0.06);
    to(this.rival!.filter.frequency, 500 + 1700 * near);
    to(this.rivalPan!.pan, MathUtils.clamp(x.rivalSide, -0.8, 0.8), 0.06);
  }

  /** Thud with a crunch on top; `strength` is the speed of the hit in m/s. */
  impact(strength: number): void {
    const c = this.context;
    if (!c || c.state !== 'running' || this.quiet > 0 || strength < 0.8) return;
    this.quiet = 0.12;
    const now = c.currentTime;
    const level = AUDIO_GAIN.impact * MathUtils.clamp(0.12 + strength / 14, 0, 1);
    const strike = (gain: AudioParam, peak: number, decay: number): void => {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(peak, now, 0.004);
      gain.setTargetAtTime(0, now + 0.025, decay);
    };
    strike(this.thudGain!.gain, level, 0.09);
    strike(this.crunch!.gain.gain, level * 0.6, 0.06 + Math.min(0.12, strength * 0.008));
    const pitch = this.thud!.frequency;
    pitch.cancelScheduledValues(now);
    pitch.setTargetAtTime(92, now, 0.003);
    pitch.setTargetAtTime(44, now + 0.02, 0.07);
  }
}

/** Fundamental of the exhaust note in Hz. */
export function ignitionFrequency(rpm: number): number {
  return (Math.max(0, rpm) / 60) * IGNITIONS;
}
