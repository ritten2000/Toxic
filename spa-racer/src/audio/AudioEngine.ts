import { MathUtils } from 'three';
import { Noise, WORLD_SEED } from '../core/Noise.ts';
import { engineNote } from './GrainPlayer.ts';
import { BELL_STAMP, BELL_TAKE } from './BellTake.ts';
import { KART_STAMP, KART_TAKE, SKID_TAKE } from './KartTake.ts';
import { KartMotor, kartLoop, kartNote } from './KartMotor.ts';
import { MUSIC_TAKE } from './MusicTake.ts';
import { RADIO_STAMP, RADIO_TAKE, type Sentence } from './RadioTake.ts';
import { SHIFT_LENGTH, SHIFT_TAKE } from './ShiftTake.ts';
import { SoundFile, complain, tell, type Clip } from './SoundFiles.ts';
import workletUrl from './engineWorklet.ts?worker&url';

// ---------------------------------------------------------------------------------------------------------------------
// Tuning. Pairs in square brackets run from the first value (idle, closed throttle or standstill) to the second
// (rev limit, full throttle or top speed), unless noted otherwise. Frequencies in Hz, times in seconds.
// ---------------------------------------------------------------------------------------------------------------------

/** Loudness of every layer before the compressor. `master` is the default position of the volume slider. */
export const AUDIO_GAIN = {
  master: 0.6,
  engine: 1.1,
  /** Recorded gear down, relative to the engine. */
  shiftDown: 1.2,
  tyres: 0.34,
  roll: 0.16,
  wind: 0.19,
  rain: 0.15,
  kerbNoise: 1.5,
  kerbSub: 0.55,
  impact: 0.95,
  /** Each of the four guns at a pit stop. */
  wheelGun: 0.2,
  /** Tones of the start lights. */
  signal: 0.32,
  radio: 0.55,
  voice: 1.9,
  rival: 0.55,
  /** Recorded tyres of a kart, and other karts far away outside. */
  kartTyres: 1.15,
  around: 0.2,
  /** The belfry right above, and lace that whips round a kart. */
  bells: 2.1,
  cloth: 1.1,
  /** Loose planks under the wheels. */
  planks: 0.5,
  /** All that happens beside the road of the karts. */
  extras: 3.3,
  /** The tune of the garage: in the background. */
  music: 0.42,
} as const;

/** 1. Engine: a real recording (see GrainPlayer), shaped by the throttle. */
const ENGINE = {
  /** Low-pass by throttle. A racing engine stays bright on the brakes; if it went dull, every gear down would open it with a thump. */
  lowpass: [8200, 9900],
  /** Body of the exhaust: a fixed, wide boost in dB. */
  body: 420,
  bodyQ: 0.9,
  bodyBoost: 5,
  /** Loudness with a closed throttle and at standstill revs, relative to full power at the limit. */
  coast: 0.7,
  low: 0.45,
} as const;

/** 2. Gear changes and limiter. */
const SHIFT = {
  /** Ignition cut on the way up and what is left of the engine during it. */
  cut: 0.042,
  cutLevel: 0.22,
  /** Surge when the power comes back, and how fast it dies away. */
  kick: 1.35,
  kickDecay: 0.03,
  /** Throttle blip on the way down: added revs (share), added throttle and how fast it dies away. */
  blipRevs: 0.045,
  blipLoad: 0.5,
  blipDecay: 0.07,
  /** Down: a recording takes over from the engine for a moment, in tune with it, above this many revs. */
  downRevs: 5500,
  downDuck: 0.2,
} as const;

const LIMITER = {
  /** The audio stutters by itself above this engine speed; the game can also ask for it. */
  rpm: 11_900,
  rate: 21,
  /** Share of the sound that is cut away. */
  depth: 0.5,
} as const;

/** 3. Air, tyres and kerbs. */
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
  stone: 0.7,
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

const REV_LIMIT = 12_000;
/** Updates per second of the slow layers; the ramps in between are smooth. The engine follows every frame. */
const RATE = 30;
/** Voices for short bangs, reused in turn. */
const BURSTS = 5;

/** Everything the sound listens to, rewritten by the game each frame. */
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
  /** How uneven the cobbles under the tyres are, 0..1. */
  cobbles: number;
  wet: number;
  rain: number;
  /** Gust strength, -1..1. */
  gust: number;
  /** Closest opponent: distance in metres (Infinity for none), speed and closing speed in m/s, side -1..1. */
  rivalDistance: number;
  rivalSpeed: number;
  rivalClosing: number;
  rivalSide: number;
  /** Its engine speed. */
  rivalRpm: number;
  /** Which opponent it is, so that another one fades in instead of the same engine jumping to another pitch. */
  rivalId: number;
  /** Share of the sounds of a kart track in the open that can be heard. */
  around: number;
  /** How close the bells of the belfry are, 0..1; at 0 nobody rings them. */
  bells: number;
  /** Only for a kart: loudness and tone of the wind, and how far the exhaust opens with speed; 1 is as it was made. */
  air: number;
  hiss: number;
  open: number;
  /** Something that stands close to the road goes by, 0..1. */
  pass: number;
}

export function createSoundScene(): SoundScene {
  return {
    rpm: 4200, gear: 1, load: 0, limiter: false, speed: 0, slip: 0, loose: 0, kerb: 0, cobbles: 0, wet: 0, rain: 0, gust: 0,
    rivalDistance: Infinity, rivalSpeed: 0, rivalClosing: 0, rivalSide: 0, rivalRpm: 0, rivalId: 0, around: 0, bells: 0, air: 1, hiss: 1, open: 1, pass: 0,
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

/** Call tone of the team radio: start, pitch and length of each tone, and when the channel closes; seconds and Hz. */
const RADIO = { tones: [[0.07, 1180, 0.07], [0.17, 1570, 0.13]], close: 0.42, duck: 0.3 } as const;

/** What a car and a kart have in common. */
interface Machine {
  readonly level: GainNode;
  readonly out: AudioNode;
  set(now: number, rpm: number, speed: number, load: number, doppler?: number): void;
}

/** One car's engine: its share of the recording, then exhaust, limiter and gear changes. */
class Motor implements Machine {
  readonly level: GainNode;
  readonly out: AudioNode;
  /** The recording is connected here once it has arrived. */
  readonly input: BiquadFilterNode;
  private note: AudioParam | null = null;
  private readonly cut: GainNode;
  private readonly lowpass: BiquadFilterNode;
  private readonly stutter: GainNode;
  private readonly stutterDepth: GainNode;
  private limited = false;
  private resting = true;

  constructor(c: BaseAudioContext, out: AudioNode) {
    this.out = out;
    this.input = new BiquadFilterNode(c, { type: 'peaking', frequency: ENGINE.body, Q: ENGINE.bodyQ, gain: ENGINE.bodyBoost });
    this.lowpass = new BiquadFilterNode(c, { type: 'lowpass', frequency: ENGINE.lowpass[0], Q: 0 });
    this.stutter = new GainNode(c, { gain: 1 });
    this.stutterDepth = new GainNode(c, { gain: 0 });
    // Rounded edges keep the stutter from clicking.
    const edge = new BiquadFilterNode(c, { type: 'lowpass', frequency: 260, Q: 0.5 });
    oscillator(c, 'square', LIMITER.rate, edge);
    edge.connect(this.stutterDepth).connect(this.stutter.gain);
    this.cut = new GainNode(c, { gain: 1 });
    this.level = new GainNode(c, { gain: 0 });
    this.input.connect(this.lowpass).connect(this.stutter).connect(this.cut).connect(this.level).connect(out);
  }

  attach(node: AudioWorkletNode, output: number, name: string): void {
    this.note = node.parameters.get(name) ?? null;
    node.connect(this.input, output);
  }

  set(now: number, rpm: number, speed: number, load: number, doppler = 1): void {
    const note = engineNote(rpm, speed) * doppler;
    // A sleeping engine wakes at the right pitch instead of climbing up from zero.
    if (this.resting) this.note?.setValueAtTime(note, now);
    else if (this.note) glide(this.note, note, now, 0.008);
    this.resting = this.note === null;
    // Higher revs also sound brighter.
    glide(this.lowpass.frequency, mix(ENGINE.lowpass, load) * (0.6 + 0.4 * Math.min(1, rpm / REV_LIMIT)), now, 0.02);
  }

  /** Costs nothing until the next `set`. */
  rest(now: number): void {
    if (this.resting) return;
    this.resting = true;
    this.note?.cancelScheduledValues(now);
    this.note?.setValueAtTime(0, now);
  }

  limit(now: number, on: boolean): void {
    if (on === this.limited) return;
    this.limited = on;
    const depth = on ? LIMITER.depth / 2 : 0;
    glide(this.stutter.gain, 1 - depth, now, 0.006);
    glide(this.stutterDepth.gain, depth, now, 0.006);
  }

  /** Makes room for the recording of a gear down, then comes back under its tail. */
  gap(now: number): void {
    const { gain } = this.cut;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(SHIFT.downDuck, now, 0.004);
    gain.setTargetAtTime(1, now + SHIFT_LENGTH * 0.55, 0.022);
  }

  /** Power off for a moment, then back with a kick. */
  interrupt(now: number, load: number): void {
    const { gain } = this.cut;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(SHIFT.cutLevel, now, 0.0025);
    gain.setTargetAtTime(1 + (SHIFT.kick - 1) * load, now + SHIFT.cut, 0.002);
    gain.setTargetAtTime(1, now + SHIFT.cut + 0.01, SHIFT.kickDecay);
  }
}

/** All nodes of the running sound. */
interface Graph {
  readonly context: AudioContext;
  /** Volume and mute; what leaves this node goes to the speaker. */
  readonly master: GainNode;
  /** Everything that sounds beside the kart: it has a way of its own past the motor. */
  readonly extras: GainNode;
  /** Everything but bangs, tones and the radio; goes down while the engineer speaks. */
  readonly mix: GainNode;
  readonly motor: Machine;
  /** Everything that belongs to driving passes here; shut in the garage. */
  readonly track: GainNode;
  readonly music: GainNode;
  readonly pink: AudioBuffer;
  /** Voices keep their punch and only lose the tips that would clip. */
  readonly voice: AudioNode;
  readonly rival: Machine;
  readonly tyres: GainNode;
  readonly around: GainNode;
  readonly rivalAir: BiquadFilterNode;
  readonly rivalPan: StereoPannerNode;
  readonly bursts: readonly Voice[];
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
 * The engines are a recording of real Formula 1 cars; everything around them is made of oscillators and loops of noise.
 * All nodes are created once by `start`, which must be called from a tap or key press; after that only parameters move.
 */
export class AudioEngine {
  readonly scene = createSoundScene();
  private readonly kart: boolean;
  private volume: number = AUDIO_GAIN.master;
  private muted = false;
  private wanted = false;
  private graph: Graph | null = null;
  private readonly noise = new Noise(WORLD_SEED + 11);
  private readonly files = {
    kart: new SoundFile('kart.mp3', 2, 44_100, KART_STAMP), engine: new SoundFile('engine.mp3', 1, 44_100), shifts: new SoundFile('shifts.wav', 1, 44_100),
    voice: new SoundFile('radio.mp3', 1, 32_000, RADIO_STAMP), tune: new SoundFile('garage.mp3', 2, 32_000), smallTune: new SoundFile('garage.mp3', 1, 24_000),
    bells: new SoundFile('belfort.mp3', 1, 32_000, BELL_STAMP),
  } as const;
  private player: AudioBufferSourceNode | null = null;
  /** Web Audio is missing or refuses to run: ordinary audio elements play instead. */
  private blocked = false;
  /** The recordings of the engines are in the graph. */
  private attached = false;
  private running = true;
  private testing = false;
  private watch = 0;
  /** Sounds of the audio elements: one-offs, and what goes on for as long as the game drives. */
  private readonly clips = new Set<Clip>();
  private readonly hums: { low: Clip | null; high: Clip | null; tyres: Clip | null; tune: Clip | null } = { low: null, high: null, tyres: null, tune: null };
  private inGarage = false;
  private musical = true;
  /** The bells, while they can be heard. */
  private wood: readonly AudioBuffer[] | null = null;
  private tower: { readonly source: AudioBufferSourceNode; readonly air: BiquadFilterNode; readonly gain: GainNode } | null = null;
  /** The opponent that is heard, and the seconds of silence between two of them. */
  private heardRival = 0;
  private hush = 0;
  /** Web Audio has run on this phone. */
  private proven = false;
  private lastShift = 0;
  private speech: AudioBufferSourceNode | null = null;
  private skid: { readonly source: AudioBufferSourceNode; readonly gain: GainNode; readonly take: number } | null = null;
  private lastSkid = 0;
  private gear = 1;
  private blip = 0;
  private timer = 0;
  private quiet = 0;
  private time = 0;
  private nextBurst = 0;
  private dice = 0;

  /** The sound of a Formula 1 car, or of a kart. */
  constructor(kind: 'car' | 'kart' = 'car') {
    this.kart = kind === 'kart';
  }

  /** Analyser access for meters and tests; null until the sound has started. */
  get output(): { readonly context: AudioContext; readonly node: AudioNode } | null {
    return this.graph ? { context: this.graph.context, node: this.graph.extras } : null;
  }

  get supported(): boolean {
    return typeof AudioContext !== 'undefined';
  }

  /** Web Audio is running; as long as it is not, every tap may try again. */
  get awake(): boolean {
    return this.graph?.context.state === 'running';
  }

  /** Sound comes out at this moment, one way or the other. */
  get heard(): boolean {
    return this.awake || this.blocked;
  }

  /** Builds the graph on the first call and wakes it on every other. Browsers only allow this inside a tap or a key press; see `unlockAudio`. */
  start(): void {
    this.wanted = true;
    this.session();
    if (!this.graph && this.supported) {
      try {
        const context = new AudioContext({ latencyHint: 'interactive' });
        this.graph = this.build(context);
        context.onstatechange = () => {
          tell(`the sound is ${context.state}`);
          if (context.state !== 'running') return;
          this.proven = true;
          this.unblock();
        };
        this.gear = this.scene.gear;
        this.applyVolume();
      } catch (error) {
        // The game is complete without sound, so a refused audio device must not stop it.
        complain('Web Audio does not work here.', error);
      }
    }
    if (!this.graph) this.block();
    if (this.kart) void this.loadKart();
    else {
      void this.loadEngine();
      void this.files.shifts.load();
      void this.files.voice.load();
    }
    this.arrange();
    this.resume();
    if (!this.blocked) return;
    // What was refused before this tap may be allowed now.
    for (const name of ['low', 'high', 'tyres', 'tune'] as const) if (this.hums[name]?.over) this.hums[name] = null;
    for (const file of Object.values(this.files)) if (file.state === 'ready' || file.state === 'plain') file.plain.prime();
  }

  /** On an iPhone the ring switch also silences Web Audio, unless the page says that it plays something. */
  private session(): void {
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
    if (audioSession) audioSession.type = this.muted ? 'ambient' : 'playback';
  }

  private resume(): void {
    const c = this.graph?.context;
    if (!c || c.state === 'closed' || c.state === 'running') return;
    c.resume().catch((error: unknown) => complain('The sound may not start yet.', error));
    // Some phones neither start nor refuse.
    clearTimeout(this.watch);
    // Where it has worked before it will again, at the next tap at the latest: two kinds of sound must not take turns.
    if (this.proven) return;
    this.watch = window.setTimeout(() => {
      if (this.wanted && (this.running || this.testing) && c.state !== 'running' && !document.hidden && navigator.userActivation?.hasBeenActive !== false) this.block();
    }, 1500);
  }

  private block(): void {
    if (this.blocked) return;
    this.blocked = true;
    complain('Web Audio does not start; ordinary audio elements take over.');
    this.arrange();
  }

  private unblock(): void {
    if (!this.blocked) return;
    this.blocked = false;
    tell('Web Audio works again.');
    for (const clip of [...this.clips]) clip.stop();
    this.hums.low = this.hums.high = this.hums.tyres = this.hums.tune = null;
    this.arrange();
  }

  private get push(): number {
    return this.kart ? 0.95 : BUS.push;
  }

  private get master(): number {
    return this.muted ? 0 : this.volume ** 1.6;
  }

  /** Plays part of a file through an audio element. */
  private plain(file: SoundFile, start: number, length: number, gain: number, loop = false): Clip | null {
    if (!this.running && !this.testing) return null;
    if (file.state !== 'ready' && file.state !== 'plain') return null;
    for (const old of this.clips) if (old.over) this.clips.delete(old);
    const clip = file.plain.play(start, length, gain, this.master, loop);
    this.clips.add(clip);
    return clip;
  }

  private async loadKart(): Promise<void> {
    const { kart } = this.files;
    const buffer = await kart.load();
    const g = this.graph;
    if (!g || !buffer || this.attached) return;
    this.attached = true;
    if (g.motor instanceof KartMotor) g.motor.attach(buffer, 0);
    if (g.rival instanceof KartMotor) g.rival.attach(buffer, 0.45);
    kartLoop(g.context, buffer, 'around', g.around);
    g.squeal.gain.disconnect();
  }

  /** Wind, tyres and rain sound at once; the engines join as soon as the recording is in. */
  private async loadEngine(): Promise<void> {
    const { engine } = this.files;
    const buffer = await engine.load();
    const g = this.graph;
    if (!g || !buffer || this.attached || !(g.motor instanceof Motor && g.rival instanceof Motor)) return;
    this.attached = true;
    try {
      await g.context.audioWorklet.addModule(workletUrl);
      const samples = buffer.getChannelData(0).slice();
      const node = new AudioWorkletNode(g.context, 'engine', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [1, 1] });
      node.port.postMessage({ samples, rate: buffer.sampleRate }, [samples.buffer]);
      g.motor.attach(node, 0, 'player');
      g.rival.attach(node, 1, 'rival');
    } catch (error) {
      // Closing the page or the game while loading ends up here as well.
      if (!this.graph) return;
      complain('The engine recording could not be used; an audio element plays it instead.', error);
      engine.state = 'plain';
    }
  }

  /** The kart carries a whole world along, and takes the tune in a smaller size. */
  private get tune(): SoundFile {
    return this.kart ? this.files.smallTune : this.files.tune;
  }

  private async loadTune(): Promise<void> {
    const { tune } = this;
    await tune.load();
    // Another try comes with the next visit, not at once.
    if (tune.state === 'missing') return;
    if (this.inGarage && this.musical) this.arrange();
    else tune.forget();
  }

  /** In the garage and the menus the cars are silent and a tune plays. */
  garage(on: boolean): void {
    // Nobody in the garage keeps talking on the track.
    if (this.inGarage && !on) this.speech?.stop();
    this.inGarage = on;
    // Loaded before the first tap, so that it plays from that tap on.
    if (on && this.musical && !this.muted && !this.wanted && this.supported) void this.tune.load();
    this.arrange();
  }

  setMusic(on: boolean): void {
    this.musical = on;
    this.arrange();
  }

  /** Opens and shuts what should be heard now. */
  private arrange(): void {
    if (!this.wanted) return;
    if (this.blocked) {
      this.arrangePlain();
      return;
    }
    const g = this.graph;
    if (!g) return;
    const now = g.context.currentTime;
    glide(g.track.gain, this.inGarage || (this.testing && !this.running) ? 0 : 1, now, 0.06);
    const play = this.inGarage && this.musical;
    glide(g.music.gain, play ? AUDIO_GAIN.music : 0, now, play ? 0.5 : 0.15);
    if (play && !this.player) {
      const { buffer, state } = this.tune;
      if (!buffer) {
        if (state === 'plain') this.arrangePlain();
        else void this.loadTune();
        return;
      }
      const { start, length } = MUSIC_TAKE;
      this.player = new AudioBufferSourceNode(g.context, { buffer, loop: true, loopStart: start, loopEnd: start + length });
      this.player.connect(g.music);
      this.player.start(0, start);
    } else if (!play && this.player) {
      const { player } = this;
      this.player = null;
      // Two minutes of music take some thirty megabytes: a phone needs those for the race.
      this.tune.forget();
      player.onended = () => player.disconnect();
      player.stop(now + 0.9);
    }
    if (!play) this.arrangePlain();
  }

  /** The music of the garage through an audio element. */
  private arrangePlain(): void {
    const { hums } = this;
    const { tune } = this;
    const play = this.inGarage && this.musical;
    if (!play) {
      hums.tune?.stop();
      hums.tune = null;
    } else if (!hums.tune) {
      if (tune.state !== 'ready' && tune.state !== 'plain') void this.loadTune();
      else hums.tune = this.plain(tune, MUSIC_TAKE.start, MUSIC_TAKE.length, AUDIO_GAIN.music, true);
    }
    if (this.inGarage) this.stopHums();
  }

  private stopHums(): void {
    const { hums } = this;
    for (const name of ['low', 'high', 'tyres'] as const) {
      hums[name]?.stop();
      hums[name] = null;
    }
  }

  /** Follows the game loop: silent while paused, hidden or without graphics. */
  setRunning(on: boolean): void {
    this.running = on;
    for (const clip of this.clips) clip.hold(!on);
    const c = this.graph?.context;
    if (!c || c.state === 'closed') return;
    if (on && this.wanted) {
      this.arrange();
      this.resume();
    } else if (!this.testing) c.suspend().catch(() => undefined);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.wanted) this.session();
    this.applyVolume();
  }

  setVolume(volume: number): void {
    this.volume = MathUtils.clamp(volume, 0, 1);
    this.applyVolume();
  }

  private applyVolume(): void {
    for (const clip of this.clips) clip.set(this.master);
    if (!this.graph) return;
    // Loudness is felt on a curve: half the slider should sound half as loud.
    glide(this.graph.master.gain, this.master, this.graph.context.currentTime, 0.04);
  }

  /** Releases the audio device for good. */
  dispose(): void {
    const c = this.graph?.context;
    this.wanted = false;
    this.graph = null;
    clearTimeout(this.watch);
    for (const clip of [...this.clips]) clip.stop();
    if (c && c.state !== 'closed') void c.close();
  }

  /** Plays a tone and a recording, also while the game stands still, and tells in words what came of it. Call it from a tap. */
  async test(): Promise<string> {
    this.testing = true;
    this.start();
    const c = this.graph?.context;
    for (let i = 0; i < 40 && !this.heard; i++) await new Promise((resolve) => setTimeout(resolve, 50));
    const file = this.kart ? this.files.kart : this.files.voice;
    for (let i = 0; i < 100 && (file.state === 'loading' || file.state === 'waiting'); i++) await new Promise((resolve) => setTimeout(resolve, 50));
    this.signal(false);
    const [start, , , length] = SKID_TAKE[0]!;
    const [from, long] = this.kart ? [start, length] : RADIO_TAKE.radio;
    const g = this.graph;
    if (g?.context.state === 'running' && file.buffer) {
      const source = new AudioBufferSourceNode(g.context, { buffer: file.buffer });
      const gain = new GainNode(g.context, { gain: 1.4 });
      source.connect(gain).connect(g.voice);
      source.onended = () => gain.disconnect();
      source.start(g.context.currentTime + 0.35, from, long);
    } else this.plain(file, from, long, 1);
    setTimeout(() => {
      this.testing = false;
      if (!this.running && c?.state === 'running') c.suspend().catch(() => undefined);
      this.arrange();
    }, (long + 0.8) * 1000);
    const words = this.muted ? 'Sound is switched off in the game.'
      : this.volume < 0.05 ? 'The volume of the game is at zero.'
        : file.state === 'missing' ? `${file.name} was not found. Check the connection.`
          : c?.state === 'running' && file.buffer ? 'Sound works. Nothing heard? Turn the phone up.'
            : this.heard || file.state === 'plain' ? 'Sound works in a simple way.' : 'The browser does not allow sound yet. Tap again.';
    tell(`test: ${words} Files: ${Object.values(this.files).filter((f) => f.state !== 'waiting').map((f) => `${f.name} ${f.state}`).join(', ')}`);
    return words;
  }

  private build(c: AudioContext): Graph {
    const noise = createNoise(c);

    // Volume comes last, so the mix sounds the same at every setting.
    // The recordings of the karts keep their blows and their quiet moments, so their compressor holds back.
    const bus = new DynamicsCompressorNode(c, this.kart ? { threshold: -11, knee: 14, ratio: 1.8, attack: 0.025, release: 0.22 }
      : { threshold: BUS.threshold, knee: BUS.knee, ratio: BUS.ratio, attack: BUS.attack, release: BUS.release });
    const push = new GainNode(c, { gain: this.push });
    const limiter = new DynamicsCompressorNode(c, { threshold: this.kart ? -3 : BUS.ceiling, knee: 0, ratio: 20, attack: 0.001, release: 0.06 });
    const master = new GainNode(c, { gain: 0 });
    const track = new GainNode(c, { gain: this.inGarage ? 0 : 1 });
    const music = new GainNode(c, { gain: 0 });
    bus.connect(push).connect(limiter).connect(track).connect(master).connect(c.destination);
    music.connect(master);
    const voice = new DynamicsCompressorNode(c, { threshold: -5, knee: 4, ratio: 12, attack: 0.002, release: 0.09 });
    voice.connect(master);
    // What one drives past has to be heard over the motor: louder, and held back only when much of it sounds together.
    const extras = new GainNode(c, { gain: this.kart ? AUDIO_GAIN.extras : 1 });
    if (this.kart) extras.connect(new DynamicsCompressorNode(c, { threshold: -5, knee: 6, ratio: 6, attack: 0.003, release: 0.12 })).connect(master);
    else extras.connect(master);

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
      context: c, pink: noise.pink, master, extras, track, music, voice, mix: push, thudGain, kerbGain, kerbBeat, rivalPan, rivalAir,
      motor: this.kart ? new KartMotor(c, bus, 'full') : new Motor(c, bus),
      rival: this.kart ? new KartMotor(c, rivalAir, 'rival') : new Motor(c, rivalAir),
      tyres: silent(),
      around: silent(),
      bursts: Array.from({ length: BURSTS }, () => hiss(noise.white, 'bandpass', 1000, 0.9)),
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
    this.updatePlain(dt, steps);
    if (!g || g.context.state !== 'running' || dt <= 0) return;
    const now = g.context.currentTime;
    this.time += dt;
    this.quiet = Math.max(0, this.quiet - dt);

    // A larger jump is the car being put back on track, not a shift.
    if (steps === 1 || steps === 2) this.upshift(g, now);
    else if (steps === -1 || steps === -2) this.downshift(g, now);
    this.blip *= Math.exp(-dt / SHIFT.blipDecay);

    const load = MathUtils.clamp(x.load + this.blip * SHIFT.blipLoad, 0, 1);
    const rpm = x.rpm * (1 + this.blip * SHIFT.blipRevs);
    const revs = MathUtils.clamp(rpm / REV_LIMIT, 0, 1.05);
    if (g.motor instanceof KartMotor) g.motor.open = x.open;
    g.motor.set(now, rpm, x.speed, load);
    if (g.motor instanceof Motor) g.motor.limit(now, x.limiter || (x.rpm > LIMITER.rpm && x.load > 0.5));
    const power = MathUtils.lerp(ENGINE.coast, 1, load) * MathUtils.lerp(ENGINE.low, 1, revs);
    glide(g.motor.level.gain, AUDIO_GAIN.engine * power, now, 0.02);

    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 1 / RATE;
    this.updateRoad(g, now);
    this.updateRival(g, now);
    this.updateBells(g, now);
  }

  /** Whoever comes near hears the tune from its beginning; far away only the low notes are left. */
  private updateBells(g: Graph, now: number): void {
    const { bells } = this.scene;
    if (bells <= 0) {
      if (!this.tower) return;
      const { source, gain } = this.tower;
      this.tower = null;
      glide(gain.gain, 0, now, 0.25);
      source.onended = () => gain.disconnect();
      source.stop(now + 1.5);
      return;
    }
    if (!this.tower) {
      const { buffer } = this.files.bells;
      if (!buffer) {
        if (this.files.bells.state === 'waiting') void this.files.bells.load();
        return;
      }
      const { start, length } = BELL_TAKE;
      const source = new AudioBufferSourceNode(g.context, { buffer, loop: true, loopStart: start, loopEnd: start + length });
      const air = new BiquadFilterNode(g.context, { type: 'lowpass', frequency: 900, Q: 0.3 });
      const gain = new GainNode(g.context, { gain: 0 });
      source.connect(air).connect(gain).connect(g.track);
      source.start(0, start);
      this.tower = { source, air, gain };
      tell(`the bells of the belfry play from ${this.files.bells.name}`);
    }
    glide(this.tower.gain.gain, AUDIO_GAIN.bells * bells, now, 0.2);
    glide(this.tower.air.frequency, 700 + 11000 * bells * bells, now, 0.2);
  }

  /** The engine, the tyres and the gears through audio elements, for as long as Web Audio cannot play them. */
  private updatePlain(dt: number, steps: number): void {
    const { files, hums, master } = this;
    const file = this.kart ? files.kart : files.engine;
    if (this.inGarage || !this.running || dt <= 0 || !(this.blocked || file.state === 'plain')) {
      if (hums.low && this.running) this.stopHums();
      return;
    }
    const { rpm, speed, load, slip } = this.scene;
    const power = MathUtils.lerp(0.45, 1, load);
    if (this.kart) {
      const note = kartNote(rpm);
      const high = MathUtils.smoothstep(note, 98, 140);
      for (const [name, take, gain] of [['low', KART_TAKE.idle, 1 - high], ['high', KART_TAKE.full, high]] as const) {
        const hum = (hums[name] ??= this.plain(file, take[0], take[1], 0, true));
        if (!hum) continue;
        hum.gain = 0.9 * gain * power;
        hum.set(master, note / take[2]);
      }
      if (slip > 0.35 && speed > 5) hums.tyres ??= this.plain(file, SKID_TAKE[0]![1], SKID_TAKE[0]![2] - SKID_TAKE[0]![1], 0.7, true);
      else {
        hums.tyres?.stop();
        hums.tyres = null;
      }
      return;
    }
    // A steady stretch of the recording, at 530 Hz.
    const hum = (hums.low ??= this.plain(file, 4.3, 1.6, 0, true));
    if (hum) {
      hum.gain = 0.7 * power;
      hum.set(master, engineNote(rpm, speed) / 530);
    }
    if ((steps === -1 || steps === -2) && rpm > SHIFT.downRevs) this.plain(files.shifts, SHIFT_TAKE[0]![0], SHIFT_LENGTH, 0.9);
  }

  private upshift(g: Graph, now: number): void {
    if (g.motor instanceof Motor) g.motor.interrupt(now, this.scene.load);
  }

  /** The engine catches the lower gear with a crack: a real one, played at the pitch the engine has at this moment. */
  private downshift(g: Graph, now: number): void {
    this.blip = 1;
    const { rpm, speed } = this.scene;
    const { buffer } = this.files.shifts;
    if (!buffer || rpm < SHIFT.downRevs) return;
    this.lastShift = (this.lastShift + 1 + Math.floor(this.random() * (SHIFT_TAKE.length - 1))) % SHIFT_TAKE.length;
    const [start, note] = SHIFT_TAKE[this.lastShift]!;
    const rate = MathUtils.clamp(engineNote(rpm, speed) / note, 0.7, 1.3);
    const source = new AudioBufferSourceNode(g.context, { buffer, playbackRate: rate });
    const gain = new GainNode(g.context, { gain: AUDIO_GAIN.engine * AUDIO_GAIN.shiftDown });
    source.connect(gain).connect(g.motor.out);
    source.onended = () => gain.disconnect();
    source.start(now, start, SHIFT_LENGTH);
    if (g.motor instanceof Motor) g.motor.gap(now);
  }

  private updateRoad(g: Graph, now: number): void {
    const x = this.scene;
    const speed = Math.abs(x.speed);
    const fast = MathUtils.clamp(speed / 95, 0, 1);
    // On a kart, low and without a screen, the wind is all there is at a third of that speed.
    const air = this.kart ? MathUtils.clamp((speed - 6) / 24, 0, 1) : fast;
    const buffet = 1 + AIR.buffet * (this.noise.value2(this.time * 3.1, 9) * 2 - 1 + 0.4 * x.gust);
    // Whatever stands close to the road throws the wind back for a moment.
    const gusts = buffet * (1 + 0.55 * x.pass * air);
    glide(g.wind.gain.gain, AUDIO_GAIN.wind * (air * air * x.air + x.rain * 0.12) * gusts, now, this.kart ? 0.035 : 0.09);
    glide(g.wind.filter.frequency, (this.kart ? mix(AIR.wind, air) + 900 * x.hiss * air * air : mix(AIR.wind, air)) * gusts, now, this.kart ? 0.05 : 0.12);

    const slide = MathUtils.smoothstep(x.slip, 0.18, 0.9) * MathUtils.smoothstep(speed, 4, 14);
    // A sliding tyre grabs and lets go, so its squeal flutters.
    const flutter = 0.7 + 0.6 * this.noise.value2(this.time * 17, 21);
    glide(g.squeal.gain.gain, AUDIO_GAIN.tyres * slide * flutter * (1 - 0.85 * x.wet) * (1 - x.loose), now);
    glide(g.squeal.filter.frequency, mix(AIR.squeal, 0.6 * slide + 0.4 * fast) * (0.94 + 0.08 * flutter), now);
    if (this.files.kart.buffer) this.updateSkid(g, now, this.files.kart.buffer, slide * (1 - x.loose), flutter);
    glide(g.around.gain, AUDIO_GAIN.around * x.around, now, 0.5);
    glide(g.roll.gain.gain, AUDIO_GAIN.roll * (fast * (0.6 + 0.5 * slide + 0.7 * x.wet) + x.loose * MathUtils.smoothstep(speed, 2, 22) * 1.8), now);
    glide(g.roll.filter.frequency, mix(AIR.roll, fast) + 1800 * x.wet * fast + 500 * x.loose, now);
    glide(g.rain.gain.gain, AUDIO_GAIN.rain * x.rain * (0.82 + 0.18 * x.gust), now, 0.25);

    glide(g.kerbBeat.frequency, MathUtils.clamp(speed / (x.kerb > 0 ? KERB.tooth : KERB.stone), KERB.beat[0], KERB.beat[1]), now);
    glide(g.kerbGain.gain, x.kerb > 0 ? (0.5 + 0.5 * x.kerb) * MathUtils.smoothstep(speed, 3, 25) : 0.3 * x.cobbles * MathUtils.smoothstep(speed, 1, 15), now, 0.012);
  }

  /**
   * Every slide takes another recording than the one before, and plays it as it was made: the tyres bite, sing for as long
   * as the slide goes on, and let go.
   */
  private updateSkid(g: Graph, now: number, buffer: AudioBuffer, slide: number, flutter: number): void {
    const c = g.context;
    if (slide > 0.12 && !this.skid) {
      this.lastSkid = (this.lastSkid + 1 + Math.floor(this.random() * (SKID_TAKE.length - 1))) % SKID_TAKE.length;
      const [start, loopStart, loopEnd] = SKID_TAKE[this.lastSkid]!;
      const gain = new GainNode(c, { gain: 0 });
      const source = new AudioBufferSourceNode(c, { buffer, loop: true, loopStart, loopEnd });
      source.connect(gain).connect(g.tyres);
      source.start(now, start);
      gain.gain.setTargetAtTime(1, now, 0.02);
      this.skid = { source, gain, take: this.lastSkid };
      tell(`tyres ${this.lastSkid + 1} played from ${this.files.kart.name}`);
    } else if (slide < 0.05 && this.skid) {
      const { source, gain, take } = this.skid;
      this.skid = null;
      gain.gain.setTargetAtTime(0, now, 0.05);
      source.stop(now + 0.3);
      source.onended = () => gain.disconnect();
      const [, , loopEnd, length, tail] = SKID_TAKE[take]!;
      const end = new AudioBufferSourceNode(c, { buffer, playbackRate: source.playbackRate.value });
      const soft = new GainNode(c, { gain: 0 });
      soft.gain.setTargetAtTime(AUDIO_GAIN.kartTyres * 0.45, now, 0.03);
      end.connect(soft).connect(g.motor.out);
      end.start(now, tail, length - (loopEnd - SKID_TAKE[take]![0]));
      end.onended = () => soft.disconnect();
    }
    glide(g.tyres.gain, AUDIO_GAIN.kartTyres * slide * (0.8 + 0.25 * flutter), now, 0.05);
    if (this.skid) glide(this.skid.source.playbackRate, 0.95 + 0.13 * slide + 0.06 * flutter, now, 0.08);
  }

  private updateRival(g: Graph, now: number): void {
    const x = this.scene;
    const near = x.rivalDistance < 140 ? 1 / (1 + (x.rivalDistance / 11) ** 2) : 0;
    if (x.rivalId !== this.heardRival) {
      this.heardRival = x.rivalId;
      this.hush = 0.16;
    }
    if (this.hush > 0) {
      this.hush -= 1 / RATE;
      glide(g.rival.level.gain, 0, now, 0.025);
      // At the end of the silence the next engine starts at its own pitch.
      if (this.hush <= 0 && g.rival instanceof Motor) g.rival.rest(now);
      return;
    }
    glide(g.rival.level.gain, AUDIO_GAIN.rival * near * MathUtils.smoothstep(x.rivalSpeed, 1, 12), now, 0.06);
    if (near === 0) {
      if (g.rival instanceof Motor) g.rival.rest(now);
      return;
    }
    const doppler = 343 / (343 - MathUtils.clamp(x.rivalClosing, -120, 120));
    g.rival.set(now, x.rivalRpm, x.rivalSpeed, 0.85, doppler);
    glide(g.rivalAir.frequency, 900 + 6000 * near, now);
    glide(g.rivalPan.pan, MathUtils.clamp(x.rivalSide, -0.8, 0.8), now, 0.06);
  }

  private burst(g: Graph, at: number, frequency: number, level: number, decay: number): void {
    const voice = g.bursts[this.nextBurst]!;
    this.nextBurst = (this.nextBurst + 1) % BURSTS;
    AudioEngine.strike(voice, at, frequency, level, decay);
  }

  /** Short bang of filtered noise. */
  private static strike({ gain, filter }: Voice, at: number, frequency: number, level: number, decay: number): void {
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

  /** Start lights: a short tone for every red light, a long high one when they go out. */
  signal(go: boolean): void {
    const g = this.graph;
    if (!g || g.context.state !== 'running') return;
    const now = g.context.currentTime;
    const length = go ? 0.75 : 0.2;
    const gain = g.context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(AUDIO_GAIN.signal, now + 0.008);
    gain.gain.setValueAtTime(AUDIO_GAIN.signal, now + length * 0.7);
    gain.gain.linearRampToValueAtTime(0, now + length);
    gain.connect(g.master);
    for (const [ratio, type] of [[1, 'sine'], [2, 'triangle']] as const) {
      const tone = g.context.createOscillator();
      tone.type = type;
      tone.frequency.value = (go ? 1320 : 660) * ratio;
      const share = g.context.createGain();
      share.gain.value = ratio === 1 ? 0.8 : 0.2;
      tone.connect(share).connect(gain);
      tone.start(now);
      tone.stop(now + length + 0.02);
      if (ratio === 1) tone.onended = () => gain.disconnect();
    }
  }

  /** The recordings are in and can be heard. */
  get canSpeak(): boolean {
    const { buffer, state } = this.files.voice;
    return this.graph?.context.state === 'running' && buffer !== null ? true : this.blocked ? buffer !== null || state === 'plain' : state === 'plain' && this.heard;
  }

  /** One of the recorded sentences, on the radio after the call tone, or from somebody close by; false when there is no sound yet. The cars or the music go down a little meanwhile. */
  say(sentence: Sentence, how: boolean | 'near'): boolean {
    const g = this.graph;
    const take = RADIO_TAKE[sentence];
    const near = how === 'near';
    const { voice } = this.files;
    if (!this.canSpeak) {
      tell(`"${sentence}" was not played: ${voice.name} is ${voice.state}, the sound is ${g?.context.state ?? 'not started'}`);
      return false;
    }
    if (!g || g.context.state !== 'running' || !voice.buffer) return this.plain(voice, take[0], take[1], 1) !== null;
    tell(`"${sentence}" played from ${voice.name}`);
    if (!near) this.radio(how ? 1 : 0.45);
    const [start, length] = take;
    const at = g.context.currentTime + (near ? 0.15 : RADIO.close);
    this.speech?.stop();
    const gain = new GainNode(g.context, { gain: AUDIO_GAIN.voice });
    const speech = new AudioBufferSourceNode(g.context, { buffer: voice.buffer });
    speech.connect(gain).connect(g.voice);
    speech.start(at, start, length);
    speech.onended = () => {
      gain.disconnect();
      if (this.speech === speech) this.speech = null;
    };
    this.speech = speech;
    if (near) {
      if (this.player) {
        glide(g.music.gain, AUDIO_GAIN.music * RADIO.duck, g.context.currentTime, 0.08);
        g.music.gain.setTargetAtTime(AUDIO_GAIN.music, at + length, 0.3);
      }
      return true;
    }
    const mix = g.mix.gain;
    mix.cancelScheduledValues(g.context.currentTime);
    mix.setTargetAtTime(this.push * RADIO.duck, at - 0.1, 0.05);
    mix.setTargetAtTime(this.push, at + length, 0.15);
    return true;
  }

  /** The team calls: the channel opens with a hiss, two quick tones, and closes with a click. */
  private radio(loudness: number): void {
    const g = this.graph;
    if (!g || g.context.state !== 'running') return;
    const c = g.context;
    const now = c.currentTime;
    // A small speaker passes only the middle of the sound and bends the tones a little.
    const speaker = new BiquadFilterNode(c, { type: 'bandpass', frequency: 1500, Q: 0.7 });
    const out = new GainNode(c, { gain: AUDIO_GAIN.radio * loudness });
    const curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.2));
    speaker.connect(new WaveShaperNode(c, { curve })).connect(out).connect(g.master);
    for (const [at, frequency, length] of RADIO.tones) {
      const gain = new GainNode(c, { gain: 0 });
      gain.gain.setValueAtTime(0, now + at);
      gain.gain.linearRampToValueAtTime(0.7, now + at + 0.006);
      gain.gain.setValueAtTime(0.7, now + at + length - 0.012);
      gain.gain.linearRampToValueAtTime(0, now + at + length);
      const tone = new OscillatorNode(c, { type: 'triangle', frequency });
      tone.connect(gain).connect(speaker);
      tone.start(now + at);
      tone.stop(now + RADIO.close);
      if (at === RADIO.tones[0][0]) tone.onended = () => out.disconnect();
    }
    this.burst(g, now, 2400, AUDIO_GAIN.radio * loudness * 0.5, 0.03);
    this.burst(g, now + RADIO.close - 0.04, 3000, AUDIO_GAIN.radio * loudness * 0.5, 0.012);
  }

  /** The four wheel guns of a pit stop: a short, rough whirr that winds up, not quite together. */
  wheelGuns(): void {
    const g = this.graph;
    if (!g || g.context.state !== 'running') return;
    for (let i = 0; i < 4; i++) {
      const at = g.context.currentTime + i * 0.035;
      const length = 0.34 + 0.08 * this.random();
      const motor = g.context.createOscillator();
      motor.type = 'sawtooth';
      motor.frequency.setValueAtTime(90 + 25 * this.random(), at);
      motor.frequency.exponentialRampToValueAtTime(230 + 40 * this.random(), at + length);
      const body = g.context.createBiquadFilter();
      body.type = 'bandpass';
      body.frequency.value = 1900 + 500 * this.random();
      body.Q.value = 0.9;
      // The hammer in the gun chops the sound into blows.
      const chop = g.context.createGain();
      chop.gain.value = 0.5;
      const hammer = g.context.createOscillator();
      hammer.type = 'square';
      hammer.frequency.value = 38 + 6 * this.random();
      const depth = g.context.createGain();
      depth.gain.value = 0.5;
      hammer.connect(depth).connect(chop.gain);
      const gain = g.context.createGain();
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(AUDIO_GAIN.wheelGun, at + 0.02);
      gain.gain.setValueAtTime(AUDIO_GAIN.wheelGun, at + length * 0.8);
      gain.gain.linearRampToValueAtTime(0, at + length);
      motor.connect(body).connect(chop).connect(gain).connect(g.master);
      for (const source of [motor, hammer]) {
        source.start(at);
        source.stop(at + length + 0.02);
      }
      motor.onended = () => gain.disconnect();
    }
  }

  /** Six different knocks on wood: a few tones that belong to a beam and die away fast, the high ones first, after a dry tick. */
  private knocks(c: BaseAudioContext): readonly AudioBuffer[] {
    return Array.from({ length: 6 }, (_, k) => {
      const rate = c.sampleRate;
      const buffer = c.createBuffer(1, Math.round(rate * 0.26), rate);
      const data = buffer.getChannelData(0);
      const low = 128 * 1.13 ** k;
      const tones = [[1, 1, 0.05], [2.31, 0.75, 0.034], [3.94, 0.5, 0.02], [6.2, 0.32, 0.012], [9.1, 0.2, 0.007]].map(([f, a, d]) => [low * f! * (0.96 + 0.08 * this.random()), a!, d!, this.random() * 6] as const);
      let dull = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        let v = 0;
        for (const [f, a, d, turn] of tones) v += a * Math.exp(-t / d) * Math.sin(Math.PI * 2 * f * t + turn);
        dull += ((this.random() * 2 - 1) - dull) * 0.35;
        data[i] = (v * 0.42 + dull * 1.3 * Math.exp(-t / 0.006)) * Math.min(1, t / 0.0012);
      }
      return buffer;
    });
  }

  /** The front wheels and then the back ones go over a joint in the planks; now and then one lies loose. */
  plank(speed: number, load: number): void {
    const g = this.graph;
    if (!g || g.context.state !== 'running' || speed < 2) return;
    const knocks = (this.wood ??= this.knocks(g.context));
    const loose = this.random() < 0.22;
    const level = AUDIO_GAIN.planks * MathUtils.clamp(speed / 16, 0.3, 1.1) * MathUtils.clamp(load, 0.6, 1.4) * (loose ? 1.7 : 0.7 + 0.5 * this.random());
    for (const [axle, share] of [[0, 1], [1.05 / speed, 0.75]] as const) {
      const at = g.context.currentTime + 0.005 + axle;
      const source = new AudioBufferSourceNode(g.context, { buffer: knocks[Math.floor(this.random() * 5.99)]!, playbackRate: (loose ? 0.78 : 0.94) + 0.14 * this.random() });
      const gain = new GainNode(g.context, { gain: level * share });
      const side = new StereoPannerNode(g.context, { pan: (this.random() - 0.5) * 0.9 });
      source.connect(gain).connect(side).connect(g.extras);
      source.onended = () => side.disconnect();
      source.start(at);
    }
  }

  /** A curtain that is torn open: a sweep of soft noise that opens and falls again, and the hem that flaps after it. */
  cloth(speed: number): void {
    const g = this.graph;
    if (!g || g.context.state !== 'running') return;
    const now = g.context.currentTime;
    const level = AUDIO_GAIN.cloth * MathUtils.clamp(speed / 18, 0.25, 1);
    const length = 0.55;
    const source = new AudioBufferSourceNode(g.context, { buffer: g.pink, loop: true });
    const filter = new BiquadFilterNode(g.context, { type: 'bandpass', frequency: 380, Q: 0.8 });
    const gain = new GainNode(g.context, { gain: 0 });
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(1900 + 500 * this.random(), now + 0.13);
    filter.frequency.exponentialRampToValueAtTime(300, now + length);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level * 2.6, now + 0.07);
    for (let k = 1; k < 5; k++) {
      const at = now + 0.07 + k * 0.095 + 0.02 * this.random();
      gain.gain.linearRampToValueAtTime(level * 0.5 * 0.62 ** k, at - 0.045);
      gain.gain.linearRampToValueAtTime(level * 1.5 * 0.62 ** k, at);
    }
    gain.gain.linearRampToValueAtTime(0, now + length);
    source.connect(filter).connect(gain).connect(g.extras);
    source.onended = () => gain.disconnect();
    source.start(now, this.random() * 2);
    source.stop(now + length + 0.05);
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
