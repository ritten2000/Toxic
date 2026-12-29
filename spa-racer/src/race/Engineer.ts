import type { WeatherId } from '../weather/WeatherSystem.ts';

/** Faces of the engineer, in the order of public/brand/engineer.webp. */
export const MOODS = ['calm', 'glad', 'worried', 'stern', 'cheer'] as const;
export type Mood = (typeof MOODS)[number];

export interface Line {
  readonly mood: Mood;
  readonly text: string;
  readonly seconds: number;
  /** Sentence in src/audio/RadioTake.ts. */
  readonly voice: string;
  /** Opens with the full call tone instead of the soft one. */
  readonly loud: boolean;
}

/** What the engineer sees on his screens. */
export interface Telemetry {
  readonly phase: 'grid' | 'racing' | 'other';
  readonly driver: string;
  /** Reason to stop at the end of this lap, or empty. */
  readonly call: string;
  /** Place on the road, and cars still in the race. */
  readonly position: number;
  readonly cars: number;
  /** Laps to go after this one; NaN when the race does not count laps. */
  readonly lapsLeft: number;
  /** Seconds since the start. */
  readonly time: number;
  /** Nearest car behind: metres between the cars, or NaN, and who it is. */
  readonly behind: number;
  readonly chaser: string;
  readonly chaserId: string;
  /** The same for the car ahead. */
  readonly ahead: number;
  readonly target: string;
  /** Seconds that DRS has been allowed without being used. */
  readonly drsIdle: number;
  readonly weather: WeatherId;
  /** Speed of the hardest hit since the last look, m/s. */
  readonly hit: number;
}

/** Seconds of silence between two messages, and before the same kind may come back. */
const PAUSE = 7;
const REPEAT = { behind: 50, hit: 25, lead: 40, ahead: 75, drs: 60 } as const;
/** Metres that make a car behind worth a message, seconds it must last, and how hard a hit must be. */
const CLOSE = 10;
const HOLD = 1.5;
const HARD = 4.5;
const CATCH = 20;
const DRS_WAIT = 1;

/**
 * The race engineer on the radio. He speaks when something changes that the driver should know, and keeps quiet
 * otherwise: one message at a time, never two on top of each other.
 */
export class Engineer {
  private readonly last = new Map<keyof typeof REPEAT, number>();
  private clock = 0;
  private free = 0;
  private weather: WeatherId | null = null;
  private call = '';
  private greeted = false;
  private final = false;
  private position = 0;
  private closeFor = 0;
  private catchFor = 0;
  /** End of the message that sounds now. */
  private talking = 0;
  private laps = NaN;
  private leadFor = 0;
  private waiting: Line | null = null;

  /** Forgets the previous drive. */
  reset(): void {
    this.last.clear();
    this.clock = this.free = this.position = this.closeFor = this.leadFor = this.catchFor = this.talking = 0;
    this.laps = NaN;
    this.weather = this.waiting = null;
    this.call = '';
    this.greeted = this.final = false;
  }

  /** The message of this moment, or null. */
  update(dt: number, t: Telemetry): Line | null {
    this.clock += dt;
    // This one only helps right now, so it does not wait for the usual pause.
    if (t.phase === 'racing' && t.drsIdle > DRS_WAIT && this.clock > this.talking && this.may('drs')) return this.speak(say('drs', 'calm', 'Use DRS now!', 2.5));
    const line = this.think(dt, t);
    // What matters waits for its turn; the rest is old news by then.
    if (line && this.clock < this.free) {
      if (line.loud) this.waiting = line;
      return null;
    }
    const spoken = line ?? (this.clock >= this.free ? this.waiting : null);
    if (spoken === this.waiting) this.waiting = null;
    return spoken && this.speak(spoken);
  }

  /** Something that is said at once, whatever was going on. */
  speak(line: Line): Line {
    this.talking = this.clock + line.seconds;
    this.free = this.talking + PAUSE;
    return line;
  }

  /** A lap that was the best of this drive. */
  bestLap(driver: string, time: string): Line | null {
    return this.clock < this.free ? null : this.speak(say('best', 'glad', `${time}${to(driver)}. Your best lap, great!`));
  }

  /** The driver called the stop. */
  boxing(): Line {
    return this.speak(say('copy', 'calm', 'Copy. Box, box. The crew is ready', 4, true));
  }

  finished(position: number, cars: number, driver: string): Line {
    this.waiting = null;
    if (cars < 2) return this.speak(say('solo', 'glad', `That's it${to(driver)}. Well driven!`, 5, true));
    if (position === 1) return this.speak(say('win', 'cheer', `P1! You won${to(driver)}!`, 5, true));
    if (position <= 3 && cars > 3) return this.speak(say('podium', 'cheer', `P${position}! Podium${to(driver)}!`, 5, true));
    return this.speak(say('done', 'calm', `P${position}${to(driver)}. Next time we get them`, 5, true));
  }

  private think(dt: number, t: Telemetry): Line | null {
    const before = this.weather;
    this.weather = t.weather;
    if (t.phase === 'grid') {
      if (this.greeted) return null;
      this.greeted = true;
      return say('hello', 'calm', `Radio check${to(t.driver)}. Good luck!`, 4);
    }
    if (t.phase !== 'racing') return null;

    if (t.call !== this.call) {
      this.call = t.call;
      if (t.call) return say(t.call.includes('wet tyres') ? 'wets' : t.call.includes('slicks') ? 'slicks' : 'worn', 'stern', t.call, 5, true);
    }
    if (before !== null && before !== t.weather) {
      if (t.weather === 'drizzle') return say('rain', 'worried', 'It starts to rain. Careful!', 5, true);
      if (t.weather === 'heavy') return say('storm', 'worried', 'Heavy rain now. Brake earlier', 5, true);
      if (t.weather === 'drying') return say('dry', 'calm', 'The rain stops. A dry line is coming', 5, true);
    }
    if (t.hit > HARD && this.may('hit')) return say('hit', 'worried', `Big hit${to(t.driver)}! Are you okay?`);
    if (t.lapsLeft === 0 && !this.final) {
      this.final = true;
      return t.position === 1 && t.cars > 1 ? say('keep', 'stern', 'Last lap. You lead: keep it clean', 5, true) : say('last', 'stern', `Last lap${to(t.driver)}. Give it all!`, 5, true);
    }

    const next = t.lapsLeft === 1 && this.laps === 2;
    this.laps = t.lapsLeft;
    if (next) return say('push', 'stern', 'Two laps to go. Push, push!', 4);

    // A lead counts once it lasts; the start does not.
    const gained = this.position > 1 && t.position === 1;
    if (t.position !== 1) this.leadFor = 0;
    else if (gained || this.leadFor > 0) this.leadFor += dt;
    this.position = t.position;
    if (this.leadFor > 2) {
      this.leadFor = 0;
      if (t.cars > 1 && t.time > 12 && this.may('lead')) return say('lead', 'cheer', `P1${to(t.driver)}! You lead the race`);
    }
    this.closeFor = t.behind < CLOSE && t.time > 25 ? this.closeFor + dt : 0;
    if (this.closeFor > HOLD && this.clock >= this.free && this.may('behind')) return say(`near-${t.chaserId}`, 'stern', `${t.chaser} is closing in`, 4);
    this.catchFor = t.ahead < CATCH && t.time > 25 ? this.catchFor + dt : 0;
    if (this.catchFor > HOLD && this.clock >= this.free && this.may('ahead')) return say('catch', 'glad', `You are catching ${t.target}. Push, push!`, 4);
    return null;
  }

  private may(kind: keyof typeof REPEAT): boolean {
    if (this.clock - (this.last.get(kind) ?? -Infinity) < REPEAT[kind]) return false;
    this.last.set(kind, this.clock);
    return true;
  }
}

const say = (voice: string, mood: Mood, text: string, seconds = 5, loud = false): Line => ({ voice, mood, text, seconds, loud });
const to = (driver: string): string => (driver ? `, ${driver}` : '');
