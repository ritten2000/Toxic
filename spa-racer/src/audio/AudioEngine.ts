import { MathUtils } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';

// ---------------------------------------------------------------------------------------------------------------------
// Tuning. Pairs in square brackets run from the first value (idle, closed throttle or standstill) to the second
// (rev limit, full throttle or top speed), unless noted otherwise. Frequencies in Hz, times in seconds.
// ---------------------------------------------------------------------------------------------------------------------

/** Loudness of every layer before the compressor. `master` is the default position of the volume slider. */
export const AUDIO_GAIN = {
  master: 0.6,
  engine: 0.5,
  /** Bangs in the exhaust: shifting and overrun. */
  shiftCrack: 1.1,
  shiftPlop: 1.5,
  crackle: 1.05,
  /** Turbine whistle, electric whine and rushing air of the turbo; keep these low. */
  turbo: 0.011,
  hybrid: 0.009,
  turboAir: 0.07,
  tyres: 0.34,
  roll: 0.42,
  wind: 0.4,
  rain: 0.15,
  kerbNoise: 1.5,
  kerbSub: 0.55,
  impact: 0.95,
  rival: 0.24,
} as const;

/** 1. Combustion: detuned oscillators, chopped by the uneven strokes of the six cylinders. */
const CORE = {
  /** Level of the ignition note, its detuned twin and the square one octave down. */
  saw: 0.5,
  twin: 0.42,
  sub: 0.4,
  /** Detune of the twin and the sub in cents. */
  twinDetune: 17,
  subDetune: -8,
  /** Random wobble of the pitch in cents: no two strokes are alike. */
  jitter: 26,
  /** Breath of burning gas, let through on every ignition. */
  gas: 0.5,
  /** Depth of the amplitude modulation at one engine cycle (two turns of the crank), before the distortion: grit. */
  chop: [0.85, 0.55],
  /** The same beat again after the distortion, which would otherwise flatten it: the knocking you hear. */
  rattle: [0.75, 0.6],
} as const;

/** 2. Overdrive and exhaust. */
const EXHAUST = {
  /** Steepness of the distortion curve, and its lean to one side, which adds the even harmonics of a pipe. */
  curve: 3,
  lean: 0.28,
  /** Level into the distortion, by throttle: more is dirtier. */
  drive: [0.45, 1.35],
  /** Low-pass: closed throttle and open throttle, both at the rev limit; lower revs close it further. */
  lowpass: [1300, 7800],
  lowpassQ: 0.8,
  /** The howl: a resonance that climbs with the revs; boost in dB by throttle. */
  peak: [900, 2300],
  peakQ: 2.4,
  peakBoost: [4, 11],
  /** Second, fixed resonance of the metal. */
  ring: 3400,
  ringQ: 3,
  ringBoost: 5,
  /** Echo inside the tailpipe, seconds and level; colours the note differently at every speed. */
  pipe: 0.0017,
  pipeLevel: 0.45,
  /** Loudness with a closed throttle, relative to full power. */
  coast: 0.38,
} as const;

/** 3. Gear changes and limiter. */
const SHIFT = {
  /** Ignition cut on the way up and what is left of the engine during it. */
  cut: 0.07,
  cutLevel: 0.03,
  crack: 1900,
  crackDecay: 0.014,
  plop: 170,
  plopDecay: 0.022,
  /** Throttle blip on the way down: added revs (share), added throttle and how fast it dies away. */
  blipRevs: 0.07,
  blipLoad: 0.9,
  blipDecay: 0.085,
} as const;

const LIMITER = {
  /** The audio stutters by itself above this engine speed; the game can also ask for it. */
  rpm: 11_900,
  rate: 21,
  /** Share of the sound that is cut away. */
  depth: 0.92,
} as const;

/** 4. Overrun, turbo and hybrid. */
const OVERRUN = {
  /** Crackles need more revs and less throttle than this. */
  rpm: 6000,
  load: 0.15,
  /** Average number of pops per second at full revs. */
  rate: 17,
  /** Range of the pitch and the decay of a pop, picked at random. */
  pitch: [420, 1500],
  decay: [0.006, 0.022],
} as const;

const HYBRID = {
  whistle: [2600, 7600],
  /** Whine per m/s of road speed, on top of `whineBase`. */
  whineBase: 700,
  whinePerSpeed: 34,
  air: [1500, 5200],
} as const;

/** 5. Air, tyres and kerbs. */
const AIR = {
  wind: [170, 1050],
  /** How much the wind buffets, 0..1. */
  buffet: 0.35,
  roll: [140, 900],
  squeal: [720, 1250],
  squealQ: 4,
  rain: 2600,
} as const;

const KERB = {
  /** Metres between two teeth, and the range in which the beats stay separate beats. */
  tooth: 2,
  beat: [13, 34],
  noise: 230,
  sub: 52,
} as const;

/** Compressor on the sum of everything, then a fast limiter that catches the peaks. */
const BUS = {
  threshold: -16,
  knee: 12,
  ratio: 3,
  attack: 0.005,
  release: 0.16,
  /** Level into the limiter and its ceiling in dB. */
  push: 0.68,
  ceiling: -7,
} as const;

/** Four-stroke V6: three ignitions per turn of the crank. */
const IGNITIONS = 3;
const REV_LIMIT = 12_000;
/** Updates per second of the slow layers; the ramps in between are smooth. The engine follows every frame. */
const RATE = 30;
/** Voices for short bangs, reused in turn. */
const BURSTS = 5;

/** Everything the synthesizer listens to, rewritten by the game each frame. */
export interface SoundScene {
  rpm: number;
  /** Current gear; a change of one or two steps sounds as a shift. */
  gear: number;
  /** Throttle, 0..1. */
  load: number;
  /** Ignition is being cut by a limiter: launch or pit lane. */
  limiter: boolean;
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
  return {
    rpm: 4200, gear: 1, load: 0, limiter: false, speed: 0, slip: 0, loose: 0, kerb: 0, wet: 0, rain: 0, gust: 0,
    rivalDistance: Infinity, rivalSpeed: 0, rivalClosing: 0, rivalSide: 0,
  };
}

type Range = readonly [number, number];

function mix(range: Range, t: number): number {
  return MathUtils.lerp(range[0], range[1], t);
}

/** Glides a parameter to `value`; about 95 % of the way after three times `time`. */
function glide(param: AudioParam, value: number, now: number, time = 0.035): void {
  param.setTargetAtTime(value, now, time);
}

interface Voice {
  readonly gain: GainNode;
  readonly filter: BiquadFilterNode;
}

/** Endless noise in stereo with unrelated channels, which makes it sound wide. */
interface NoiseBuffers {
  readonly white: AudioBuffer;
  readonly pink: AudioBuffer;
}

function createNoise(c: BaseAudioContext): NoiseBuffers {
  const length = c.sampleRate * 3;
  const white = c.createBuffer(2, length, c.sampleRate);
  const pink = c.createBuffer(2, length, c.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const noise = new Noise(WORLD_SEED + 7 + channel);
    const w = white.getChannelData(channel);
    const p = pink.getChannelData(channel);
    let a = 0;
    let b = 0;
    let d = 0;
    for (let i = 0; i < length; i++) {
      const x = noise.hash(Math.imul(i, 40503) >>> 7) * 2 - 1;
      w[i] = x;
      // Three leaky sums approximate a slope of 3 dB per octave.
      a = 0.99765 * a + x * 0.099046;
      b = 0.963 * b + x * 0.2965164;
      d = 0.57 * d + x * 1.0526913;
      p[i] = (a + b + d + x * 0.1848) * 0.22;
    }
  }
  return { white, pink };
}

function oscillator(c: BaseAudioContext, type: OscillatorType, frequency: number, into: AudioNode, level = 1, detune = 0): OscillatorNode {
  const osc = new OscillatorNode(c, { type, frequency, detune });
  const gain = new GainNode(c, { gain: level });
  osc.connect(gain).connect(into);
  osc.start();
  return osc;
}

function distortion(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(1025);
  const rest = Math.tanh(EXHAUST.lean);
  for (let i = 0; i < curve.length; i++) curve[i] = (Math.tanh((i / 512 - 1) * EXHAUST.curve + EXHAUST.lean) - rest) / (1 + rest);
  return curve;
}

/** One complete V6: combustion, overdrive and exhaust. Used for the player and for the nearest opponent. */
class Motor {
  /** After the distortion, so a cut really is silent. */
  readonly cut: GainNode;
  readonly level: GainNode;
  private readonly saw: OscillatorNode;
  private readonly twin: OscillatorNode;
  private readonly sub: OscillatorNode;
  private readonly cycle: OscillatorNode;
  private readonly chop: GainNode;
  private readonly chopDepth: GainNode;
  private readonly rattle: GainNode;
  private readonly rattleDepth: GainNode;
  private readonly drive: GainNode;
  private readonly lowpass: BiquadFilterNode;
  private readonly peak: BiquadFilterNode;
  private readonly stutter: GainNode;
  private readonly stutterDepth: GainNode;
  private limited = false;

  constructor(c: AudioContext, noise: NoiseBuffers, curve: Float32Array<ArrayBuffer>, out: AudioNode) {
    // Combustion. Every cylinder pushes a little differently, so the sum is chopped once per engine cycle.
    this.chop = new GainNode(c, { gain: 0.6, channelCount: 1, channelCountMode: 'explicit' });
    this.chopDepth = new GainNode(c, { gain: 0.4 });
    this.chopDepth.connect(this.chop.gain);
    this.cycle = new OscillatorNode(c, { frequency: 35 });
    this.cycle.setPeriodicWave(c.createPeriodicWave(new Float32Array([0, 0.55, 0.1, 0.5, 0.2]), new Float32Array([0, 0.5, 0.6, 0.15, 0.25])));
    this.cycle.connect(this.chopDepth);
    this.rattle = new GainNode(c, { gain: 0.7 });
    this.rattleDepth = new GainNode(c, { gain: 0.3 });
    this.cycle.connect(this.rattleDepth).connect(this.rattle.gain);
    this.cycle.start();

    this.saw = oscillator(c, 'sawtooth', 210, this.chop, CORE.saw);
    this.twin = oscillator(c, 'sawtooth', 210, this.chop, CORE.twin, CORE.twinDetune);
    this.sub = oscillator(c, 'square', 105, this.chop, CORE.sub, CORE.subDetune);

    const wobble = new AudioBufferSourceNode(c, { buffer: noise.white, loop: true });
    const slow = new BiquadFilterNode(c, { type: 'lowpass', frequency: 90, Q: 0.5 });
    // Filtering leaves little of the noise; the factor restores its strength.
    const cents = new GainNode(c, { gain: CORE.jitter * 16, channelCount: 1, channelCountMode: 'explicit' });
    wobble.connect(slow).connect(cents);
    for (const osc of [this.saw, this.twin, this.sub]) cents.connect(osc.detune);
    wobble.start();

    const gas = new AudioBufferSourceNode(c, { buffer: noise.white, loop: true, playbackRate: 0.9 });
    const gasBand = new BiquadFilterNode(c, { type: 'bandpass', frequency: 1700, Q: 0.6 });
    const gasGate = new GainNode(c, { gain: 0 });
    this.saw.connect(new GainNode(c, { gain: CORE.gas })).connect(gasGate.gain);
    gas.connect(gasBand).connect(gasGate).connect(this.chop);
    gas.start(0, 1.1);

    // Overdrive, then the pipe.
    this.drive = new GainNode(c, { gain: EXHAUST.drive[0] });
    const shaper = new WaveShaperNode(c, { curve, oversample: '4x' });
    const block = new BiquadFilterNode(c, { type: 'highpass', frequency: 45, Q: 0.5 });
    this.lowpass = new BiquadFilterNode(c, { type: 'lowpass', frequency: 900, Q: EXHAUST.lowpassQ });
    this.peak = new BiquadFilterNode(c, { type: 'peaking', frequency: EXHAUST.peak[0], Q: EXHAUST.peakQ, gain: EXHAUST.peakBoost[0] });
    const ring = new BiquadFilterNode(c, { type: 'peaking', frequency: EXHAUST.ring, Q: EXHAUST.ringQ, gain: EXHAUST.ringBoost });
    const pipe = new DelayNode(c, { delayTime: EXHAUST.pipe, maxDelayTime: 0.02 });
    this.chop.connect(this.drive).connect(shaper).connect(block).connect(this.rattle);
    this.stutter = new GainNode(c, { gain: 1 });
    this.stutterDepth = new GainNode(c, { gain: 0 });
    // Rounded edges keep the stutter from clicking.
    const edge = new BiquadFilterNode(c, { type: 'lowpass', frequency: 260, Q: 0.5 });
    oscillator(c, 'square', LIMITER.rate, edge);
    edge.connect(this.stutterDepth).connect(this.stutter.gain);
    this.cut = new GainNode(c, { gain: 1 });
    this.level = new GainNode(c, { gain: 0 });
    this.rattle.connect(this.peak);
    this.rattle.connect(pipe).connect(new GainNode(c, { gain: EXHAUST.pipeLevel })).connect(this.peak);
    this.peak.connect(ring).connect(this.lowpass).connect(this.stutter).connect(this.cut).connect(this.level).connect(out);
  }

  set(now: number, rpm: number, load: number, pitch = 1): void {
    const f = ignitionFrequency(rpm) * pitch;
    const revs = MathUtils.clamp(rpm / REV_LIMIT, 0, 1.05);
    glide(this.saw.frequency, f, now, 0.01);
    glide(this.twin.frequency, f, now, 0.01);
    glide(this.sub.frequency, f / 2, now, 0.01);
    glide(this.cycle.frequency, f / (IGNITIONS * 2), now, 0.01);
    const depth = mix(CORE.chop, revs) / 2;
    glide(this.chop.gain, 1 - depth, now);
    glide(this.chopDepth.gain, depth, now);
    const beat = mix(CORE.rattle, revs) / 2;
    glide(this.rattle.gain, 1 - beat, now);
    glide(this.rattleDepth.gain, beat, now);
    glide(this.drive.gain, mix(EXHAUST.drive, load), now, 0.02);
    glide(this.lowpass.frequency, mix(EXHAUST.lowpass, load) * (0.35 + 0.65 * revs), now, 0.02);
    glide(this.peak.frequency, mix(EXHAUST.peak, revs), now, 0.03);
    glide(this.peak.gain, mix(EXHAUST.peakBoost, load), now, 0.03);
  }

  limit(now: number, on: boolean): void {
    if (on === this.limited) return;
    this.limited = on;
    const depth = on ? LIMITER.depth / 2 : 0;
    glide(this.stutter.gain, 1 - depth, now, 0.006);
    glide(this.stutterDepth.gain, depth, now, 0.006);
  }

  /** Ignition off for a moment. */
  interrupt(now: number, seconds: number): void {
    const { gain } = this.cut;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(SHIFT.cutLevel, now, 0.0025);
    gain.setTargetAtTime(1, now + seconds, 0.004);
  }
}

/** All nodes of the running synthesizer. */
interface Graph {
  readonly context: AudioContext;
  /** Volume and mute; what leaves this node goes to the speaker. */
  readonly master: GainNode;
  readonly motor: Motor;
  readonly rival: Motor;
  readonly rivalAir: BiquadFilterNode;
  readonly rivalPan: StereoPannerNode;
  readonly bursts: readonly Voice[];
  readonly whistle: OscillatorNode;
  readonly whistleGain: GainNode;
  readonly whine: OscillatorNode;
  readonly whineGain: GainNode;
  readonly turboAir: Voice;
  readonly squeal: Voice;
  readonly roll: Voice;
  readonly wind: Voice;
  readonly rain: Voice;
  readonly kerbBeat: OscillatorNode;
  readonly kerbGain: GainNode;
  readonly crunch: Voice;
  readonly thud: OscillatorNode;
  readonly thudGain: GainNode;
}

/**
 * Procedural sound: oscillators and loops of noise, no samples to download. All nodes are created once by `start`,
 * which must be called from a tap or key press; after that only parameters move.
 */
export class AudioEngine {
  readonly scene = createSoundScene();
  private volume: number = AUDIO_GAIN.master;
  private muted = false;
  private wanted = false;
  private graph: Graph | null = null;
  private readonly noise = new Noise(WORLD_SEED + 11);
  private gear = 1;
  private blip = 0;
  private spool = 0;
  private timer = 0;
  private quiet = 0;
  private time = 0;
  private nextBurst = 0;
  private dice = 0;

  /** Analyser access for meters and tests; null until the sound has started. */
  get output(): { readonly context: AudioContext; readonly node: AudioNode } | null {
    return this.graph ? { context: this.graph.context, node: this.graph.master } : null;
  }

  get supported(): boolean {
    return typeof AudioContext !== 'undefined';
  }

  /** Builds the graph on the first call. Browsers only allow this inside a user gesture. */
  start(): void {
    this.wanted = true;
    if (!this.supported) return;
    if (!this.graph) {
      try {
        this.graph = this.build(new AudioContext({ latencyHint: 'interactive' }));
      } catch (error) {
        // The game is complete without sound, so a refused audio device must not stop it.
        console.warn('[Audio] Sound is not available.', error);
        return;
      }
      this.gear = this.scene.gear;
      this.applyVolume();
    }
    void this.graph.context.resume();
  }

  /** Follows the game loop: silent while paused, hidden or without graphics. */
  setRunning(on: boolean): void {
    const c = this.graph?.context;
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
    if (!this.graph) return;
    // Loudness is felt on a curve: half the slider should sound half as loud.
    glide(this.graph.master.gain, this.muted ? 0 : this.volume ** 1.6, this.graph.context.currentTime, 0.04);
  }

  /** Releases the audio device for good. */
  dispose(): void {
    const c = this.graph?.context;
    this.wanted = false;
    this.graph = null;
    if (c && c.state !== 'closed') void c.close();
  }

  private build(c: AudioContext): Graph {
    const noise = createNoise(c);
    const curve = distortion();

    // Volume comes last, so the mix sounds the same at every setting.
    const bus = new DynamicsCompressorNode(c, { threshold: BUS.threshold, knee: BUS.knee, ratio: BUS.ratio, attack: BUS.attack, release: BUS.release });
    const push = new GainNode(c, { gain: BUS.push });
    const limiter = new DynamicsCompressorNode(c, { threshold: BUS.ceiling, knee: 0, ratio: 20, attack: 0.001, release: 0.06 });
    const master = new GainNode(c, { gain: 0 });
    bus.connect(push).connect(limiter).connect(master).connect(c.destination);

    let offset = 0;
    const hiss = (buffer: AudioBuffer, type: BiquadFilterType, frequency: number, q: number, rate = 1, out: AudioNode = bus): Voice => {
      const source = new AudioBufferSourceNode(c, { buffer, loop: true, playbackRate: rate });
      const filter = new BiquadFilterNode(c, { type, frequency, Q: q });
      const gain = new GainNode(c, { gain: 0 });
      source.connect(filter).connect(gain).connect(out);
      source.start(0, (offset += 0.37) % 3);
      return { gain, filter };
    };
    const silent = (out: AudioNode = bus): GainNode => {
      const gain = new GainNode(c, { gain: 0 });
      gain.connect(out);
      return gain;
    };

    const whistleGain = silent();
    const whineGain = silent();
    const thudGain = silent();

    // Kerb: noise and a deep tone behind one gate that opens on every tooth.
    const kerbGain = silent();
    const gate = new GainNode(c, { gain: 0.5 });
    gate.connect(kerbGain);
    const edge = new BiquadFilterNode(c, { type: 'lowpass', frequency: 150, Q: 0.5 });
    const kerbBeat = oscillator(c, 'square', KERB.beat[0], edge, 0.5);
    edge.connect(gate.gain);
    hiss(noise.pink, 'lowpass', KERB.noise, 1.4, 0.8, gate).gain.gain.value = AUDIO_GAIN.kerbNoise;
    oscillator(c, 'triangle', KERB.sub, gate, AUDIO_GAIN.kerbSub);

    const rivalPan = new StereoPannerNode(c, { pan: 0 });
    // Distance takes the high notes first.
    const rivalAir = new BiquadFilterNode(c, { type: 'lowpass', frequency: 900, Q: 0.4 });
    rivalAir.connect(rivalPan).connect(bus);

    return {
      context: c, master, whistleGain, whineGain, thudGain, kerbGain, kerbBeat, rivalPan, rivalAir,
      motor: new Motor(c, noise, curve, bus),
      rival: new Motor(c, noise, curve, rivalAir),
      bursts: Array.from({ length: BURSTS }, () => hiss(noise.white, 'bandpass', 1000, 0.9)),
      whistle: oscillator(c, 'sine', HYBRID.whistle[0], whistleGain),
      whine: oscillator(c, 'sine', HYBRID.whineBase, whineGain),
      turboAir: hiss(noise.white, 'bandpass', HYBRID.air[0], 1.6),
      squeal: hiss(noise.white, 'bandpass', AIR.squeal[0], AIR.squealQ),
      roll: hiss(noise.pink, 'lowpass', AIR.roll[0], 0.5, 0.7),
      wind: hiss(noise.pink, 'lowpass', AIR.wind[0], 0.6, 1),
      rain: hiss(noise.white, 'highpass', AIR.rain, 0.3, 1.2),
      crunch: hiss(noise.white, 'lowpass', 850, 0.6, 0.7),
      thud: oscillator(c, 'sine', 62, thudGain),
    };
  }

  /** Call once per frame with the fresh `scene`. */
  update(dt: number): void {
    const g = this.graph;
    const x = this.scene;
    const steps = x.gear - this.gear;
    this.gear = x.gear;
    if (!g || g.context.state !== 'running' || dt <= 0) return;
    const now = g.context.currentTime;
    this.time += dt;
    this.quiet = Math.max(0, this.quiet - dt);

    // A larger jump is the car being put back on track, not a shift.
    if (steps === 1 || steps === 2) this.upshift(g, now);
    else if (steps === -1 || steps === -2) this.blip = 1;
    this.blip *= Math.exp(-dt / SHIFT.blipDecay);

    const load = MathUtils.clamp(x.load + this.blip * SHIFT.blipLoad, 0, 1);
    const rpm = x.rpm * (1 + this.blip * SHIFT.blipRevs);
    const revs = MathUtils.clamp(rpm / REV_LIMIT, 0, 1.05);
    g.motor.set(now, rpm, load);
    g.motor.limit(now, x.limiter || (x.rpm > LIMITER.rpm && x.load > 0.5));
    const power = EXHAUST.coast + (1 - EXHAUST.coast) * load;
    glide(g.motor.level.gain, AUDIO_GAIN.engine * power * (0.55 + 0.45 * revs), now, 0.02);
    this.overrun(g, now, dt);

    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 1 / RATE;
    this.updateHybrid(g, now, load, revs);
    this.updateRoad(g, now);
    this.updateRival(g, now);
  }

  private upshift(g: Graph, now: number): void {
    g.motor.interrupt(now, SHIFT.cut);
    const force = 0.35 + 0.65 * this.scene.load;
    this.burst(g, now + 0.006, SHIFT.plop, AUDIO_GAIN.shiftPlop * force, SHIFT.plopDecay);
    this.burst(g, now + SHIFT.cut * 0.55, SHIFT.crack, AUDIO_GAIN.shiftCrack * force, SHIFT.crackDecay);
  }

  /** Unburnt fuel popping in the hot exhaust after lifting off at high revs. */
  private overrun(g: Graph, now: number, dt: number): void {
    const x = this.scene;
    if (x.load > OVERRUN.load || x.rpm < OVERRUN.rpm) return;
    const heat = MathUtils.clamp((x.rpm - OVERRUN.rpm) / (REV_LIMIT - OVERRUN.rpm), 0, 1);
    // Pops come in clusters with holes in between, never in a steady row.
    const cluster = MathUtils.smoothstep(this.noise.value2(this.time * 5, 3), 0.25, 0.75) * 1.7 + 0.3;
    if (this.random() > OVERRUN.rate * (0.3 + 0.7 * heat) * cluster * Math.min(dt, 0.05)) return;
    const size = this.random();
    this.burst(g, now + this.random() * 0.02, mix(OVERRUN.pitch, 1 - size), AUDIO_GAIN.crackle * (0.25 + 0.75 * size * size) * (0.4 + 0.6 * heat), mix(OVERRUN.decay, size));
  }

  private updateHybrid(g: Graph, now: number, load: number, revs: number): void {
    const speed = Math.abs(this.scene.speed);
    // The turbo needs a moment to spin up and sighs when you lift.
    this.spool += (load * revs - this.spool) * (load > this.spool ? 0.09 : 0.05);
    const boost = this.spool * this.spool;
    glide(g.whistle.frequency, mix(HYBRID.whistle, this.spool), now, 0.08);
    glide(g.whistleGain.gain, AUDIO_GAIN.turbo * boost, now);
    glide(g.turboAir.filter.frequency, mix(HYBRID.air, this.spool), now, 0.08);
    glide(g.turboAir.gain.gain, AUDIO_GAIN.turboAir * this.spool, now);
    // The electric motor follows the wheels; it pushes on power and harvests under braking.
    glide(g.whine.frequency, HYBRID.whineBase + speed * HYBRID.whinePerSpeed, now, 0.05);
    glide(g.whineGain.gain, AUDIO_GAIN.hybrid * MathUtils.clamp(speed / 60, 0, 1) * (0.3 + 0.7 * Math.abs(load - 0.3)), now);
  }

  private updateRoad(g: Graph, now: number): void {
    const x = this.scene;
    const speed = Math.abs(x.speed);
    const fast = MathUtils.clamp(speed / 95, 0, 1);
    const buffet = 1 + AIR.buffet * (this.noise.value2(this.time * 3.1, 9) * 2 - 1 + 0.4 * x.gust);
    glide(g.wind.gain.gain, AUDIO_GAIN.wind * (fast * fast + x.rain * 0.12) * buffet, now, 0.09);
    glide(g.wind.filter.frequency, mix(AIR.wind, fast) * buffet, now, 0.12);

    const slide = MathUtils.smoothstep(x.slip, 0.18, 0.9) * MathUtils.smoothstep(speed, 4, 14);
    // A sliding tyre grabs and lets go, so its squeal flutters.
    const flutter = 0.7 + 0.6 * this.noise.value2(this.time * 17, 21);
    glide(g.squeal.gain.gain, AUDIO_GAIN.tyres * slide * flutter * (1 - 0.85 * x.wet) * (1 - x.loose), now);
    glide(g.squeal.filter.frequency, mix(AIR.squeal, 0.6 * slide + 0.4 * fast) * (0.94 + 0.08 * flutter), now);
    glide(g.roll.gain.gain, AUDIO_GAIN.roll * (fast * (0.6 + 0.5 * slide + 0.7 * x.wet) + x.loose * MathUtils.smoothstep(speed, 2, 22) * 1.8), now);
    glide(g.roll.filter.frequency, mix(AIR.roll, fast) + 1800 * x.wet * fast + 500 * x.loose, now);
    glide(g.rain.gain.gain, AUDIO_GAIN.rain * x.rain * (0.82 + 0.18 * x.gust), now, 0.25);

    glide(g.kerbBeat.frequency, MathUtils.clamp(speed / KERB.tooth, KERB.beat[0], KERB.beat[1]), now);
    glide(g.kerbGain.gain, x.kerb > 0 ? (0.5 + 0.5 * x.kerb) * MathUtils.smoothstep(speed, 3, 25) : 0, now, 0.012);
  }

  private updateRival(g: Graph, now: number): void {
    const x = this.scene;
    const near = x.rivalDistance < 140 ? 1 / (1 + (x.rivalDistance / 11) ** 2) : 0;
    glide(g.rival.level.gain, AUDIO_GAIN.rival * near * MathUtils.smoothstep(x.rivalSpeed, 1, 12), now, 0.06);
    if (near === 0) return;
    const doppler = 343 / (343 - MathUtils.clamp(x.rivalClosing, -120, 120));
    // Opponents have no gearbox; a saw over their speed gives believable shifts.
    g.rival.set(now, 8200 + 3400 * ((x.rivalSpeed / 11) % 1), 0.85, doppler);
    glide(g.rivalAir.frequency, 900 + 6000 * near, now);
    glide(g.rivalPan.pan, MathUtils.clamp(x.rivalSide, -0.8, 0.8), now, 0.06);
  }

  /** Short bang of filtered noise. */
  private burst(g: Graph, at: number, frequency: number, level: number, decay: number): void {
    const { gain, filter } = g.bursts[this.nextBurst]!;
    this.nextBurst = (this.nextBurst + 1) % BURSTS;
    filter.frequency.cancelScheduledValues(at);
    filter.frequency.setValueAtTime(frequency, at);
    gain.gain.cancelScheduledValues(at);
    // A low band holds less of the noise, so it needs more level to be heard.
    gain.gain.setTargetAtTime(level * Math.sqrt(1500 / frequency), at, 0.0007);
    gain.gain.setTargetAtTime(0, at + 0.004, decay);
  }

  private random(): number {
    return this.noise.hash(this.dice++);
  }

  /** Thud with a crunch on top; `strength` is the speed of the hit in m/s. */
  impact(strength: number): void {
    const g = this.graph;
    if (!g || g.context.state !== 'running' || this.quiet > 0 || strength < 0.8) return;
    this.quiet = 0.12;
    const now = g.context.currentTime;
    const level = AUDIO_GAIN.impact * MathUtils.clamp(0.12 + strength / 14, 0, 1);
    const strike = (gain: AudioParam, peak: number, decay: number): void => {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(peak, now, 0.004);
      gain.setTargetAtTime(0, now + 0.025, decay);
    };
    strike(g.thudGain.gain, level, 0.09);
    strike(g.crunch.gain.gain, level * 0.6, 0.06 + Math.min(0.12, strength * 0.008));
    const pitch = g.thud.frequency;
    pitch.cancelScheduledValues(now);
    pitch.setTargetAtTime(92, now, 0.003);
    pitch.setTargetAtTime(44, now + 0.02, 0.07);
  }
}

/** Fundamental of the exhaust note in Hz. */
export function ignitionFrequency(rpm: number): number {
  return (Math.max(0, rpm) / 60) * IGNITIONS;
}
