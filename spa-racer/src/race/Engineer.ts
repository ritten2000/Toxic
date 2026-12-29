import type { Sentence } from '../audio/RadioTake.ts';
import type { WeatherId } from '../weather/WeatherSystem.ts';

/** Faces of the engineer, in the order of public/brand/engineer.webp. */
export const MOODS = ['calm', 'glad', 'worried', 'stern', 'cheer'] as const;
export type Mood = (typeof MOODS)[number];

/** Faces of the team boss, in the order of public/brand/boss.webp. */
export const BOSS_MOODS = ['calm', 'laugh', 'doubt', 'shock', 'rage'] as const;
export type BossMood = (typeof BOSS_MOODS)[number];

export type Line = Speech & (
  | { readonly who: 'engineer'; readonly mood: Mood }
  | { readonly who: 'boss'; readonly mood: BossMood }
);

interface Speech {
  /** Recording that goes with it, if there is one. */
  readonly voice?: Sentence;
  readonly text: string;
  readonly seconds: number;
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
const REPEAT = { behind: 50, hit: 25, lead: 40, ahead: 75, drs: 60, drop: 90 } as const;
/** Metres that make a car behind worth a message, seconds it must last, and how hard a hit must be. */
const CLOSE = 10;
const HOLD = 1.5;
const HARD = 4.5;
const CATCH = 20;
const DRS_WAIT = 1;
/** A crash that the boss sees from the pit wall, m/s; places lost before he complains, and seconds of rest after a stop. */
const CRASH = 11;
const DROP = 3;
const AFTER_STOP = 90;

/**
 * The race engineer on the radio, and now and then the team boss. The engineer helps: he speaks when something changes that the driver should know, and keeps quiet
 * otherwise: one message at a time, never two on top of each other.
 * The boss has an opinion: only on the grid, after crashes, and when places are lost.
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
  private wished = false;
  private hits = 0;
  /** Best place since the boss last looked, and when he looks again. */
  private best = Infinity;
  private patience = 0;

  /** Forgets the previous drive. */
  reset(): void {
    this.last.clear();
    this.clock = this.free = this.position = this.closeFor = this.leadFor = this.catchFor = this.talking = this.hits = this.patience = 0;
    this.best = Infinity;
    this.laps = NaN;
    this.weather = this.waiting = null;
    this.call = '';
    this.greeted = this.final = this.wished = false;
  }

  /** The message of this moment, or null. */
  update(dt: number, t: Telemetry): Line | null {
    this.clock += dt;
    // This one only helps right now, so it does not wait for the usual pause.
    if (t.phase === 'racing' && t.drsIdle > DRS_WAIT && this.clock > this.talking && this.may('drs')) return this.speak(say('calm', 'Use DRS now!', 2.5, false, 'drs'));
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
    return this.clock < this.free ? null : this.speak(say('glad', `${time}${to(driver)}. Your best lap, great!`, 5, false, 'best'));
  }

  /** The driver called the stop. */
  boxing(): Line {
    this.patience = this.clock + AFTER_STOP;
    return this.speak(say('calm', 'Copy. Box, box. The crew is ready', 4, true, 'box'));
  }

  finished(position: number, cars: number, driver: string): Line {
    this.waiting = null;
    if (cars < 2) return this.speak(say('glad', `That's it${to(driver)}. Well driven!`, 5, true));
    if (position === 1) return this.speak(say('cheer', `P1! You won${to(driver)}!`, 5, true, 'win'));
    if (position <= 3 && cars > 3) return this.speak(say('cheer', `P${position}! Podium${to(driver)}!`, 5, true));
    return this.speak(say('calm', `P${position}${to(driver)}. Next time we get them`, 5, true));
  }

  private think(dt: number, t: Telemetry): Line | null {
    const before = this.weather;
    this.weather = t.weather;
    if (t.phase === 'grid') {
      if (this.greeted) {
        if (this.wished || this.clock < this.talking) return null;
        this.wished = true;
        this.free = this.clock;
        return boss('calm', 'No mistakes today', 2.5);
      }
      this.greeted = true;
      return say('calm', `Radio check${to(t.driver)}. Good luck!`, 4);
    }
    if (t.phase !== 'racing') return null;

    if (t.call !== this.call) {
      this.call = t.call;
      if (t.call) return say('stern', t.call, 5, true, t.call.includes('wet tyres') ? 'wets' : t.call.includes('slicks') ? 'slicks' : 'worn');
    }
    if (before !== null && before !== t.weather) {
      if (t.weather === 'drizzle') return say('worried', 'It starts to rain. Careful!', 5, true, 'rain');
      if (t.weather === 'heavy') return say('worried', 'Heavy rain now. Brake earlier', 5, true, 'storm');
      if (t.weather === 'drying') return say('calm', 'The rain stops. A dry line is coming', 5, true, 'dry');
    }
    if (t.hit > HARD && this.may('hit')) {
      this.hits++;
      if (t.hit > CRASH) return boss('shock', 'I have to call Gene', 4);
      if (this.hits > 2) return boss('rage', RAGE[(this.hits - 3) % RAGE.length]!);
      if (this.hits > 1) return boss('shock', 'Was that our car?!', 4);
      return say('worried', `Big hit${to(t.driver)}! Are you okay?`, 5, false, 'hit');
    }
    if (t.lapsLeft === 0 && !this.final) {
      this.final = true;
      return t.position === 1 && t.cars > 1 ? say('stern', 'Last lap. You lead: keep it clean', 5, true, 'keep') : say('stern', `Last lap${to(t.driver)}. Give it all!`, 5, true, 'last');
    }

    const next = t.lapsLeft === 1 && this.laps === 2;
    this.laps = t.lapsLeft;
    if (next) return say('stern', 'Two laps to go. Push, push!', 4, false, 'two');

    // A lead counts once it lasts; the start does not.
    const gained = this.position > 1 && t.position === 1;
    if (t.position !== 1) this.leadFor = 0;
    else if (gained || this.leadFor > 0) this.leadFor += dt;
    this.position = t.position;
    if (this.leadFor > 2) {
      this.leadFor = 0;
      if (t.cars > 1 && t.time > 12 && this.may('lead')) return say('cheer', `P1${to(t.driver)}! You lead the race`, 5, false, 'lead');
    }
    // A stop costs places too, and that is no reason to complain.
    if (this.clock < this.patience || t.time < 25) this.best = t.position;
    this.best = Math.min(this.best, t.position);
    if (t.position - this.best >= DROP && this.clock >= this.free && this.may('drop')) {
      this.best = t.position;
      return boss('doubt', 'What are we doing out there?', 4);
    }
    this.closeFor = t.behind < CLOSE && t.time > 25 ? this.closeFor + dt : 0;
    if (this.closeFor > HOLD && this.clock >= this.free && this.may('behind')) return say('stern', `${t.chaser} is closing in`, 4, false, 'near');
    this.catchFor = t.ahead < CATCH && t.time > 25 ? this.catchFor + dt : 0;
    if (this.catchFor > HOLD && this.clock >= this.free && this.may('ahead')) return say('glad', `You are catching ${t.target}. Push, push!`, 4, false, 'catch');
    return null;
  }

  private may(kind: keyof typeof REPEAT): boolean {
    if (this.clock - (this.last.get(kind) ?? -Infinity) < REPEAT[kind]) return false;
    this.last.set(kind, this.clock);
    return true;
  }
}

const say = (mood: Mood, text: string, seconds = 5, loud = false, voice?: Sentence): Line => ({ who: 'engineer', mood, text, seconds, loud, voice });
const boss = (mood: BossMood, text: string, seconds = 5, loud = false): Line => ({ who: 'boss', mood, text, seconds, loud });
const RAGE = ['Do you know what that wing costs?!', 'Again?! Keep it on the road!', 'This is racing, not bowling!'] as const;
const to = (driver: string): string => (driver ? `, ${driver}` : '');

/** What the boss thinks of a result; null when there was nobody to beat. */
export function verdict(position: number, cars: number): { readonly mood: BossMood; readonly text: string } | null {
  if (cars < 2) return null;
  if (position === 1) return { mood: 'laugh', text: "That's my driver!" };
  if (position <= 3 && cars > 3) return { mood: 'laugh', text: 'A podium! Drinks are on you' };
  if (position === cars) return { mood: 'rage', text: 'Last?! My office. Now!' };
  return position <= cars / 2 ? { mood: 'calm', text: `P${position}. Not bad. Not good either` } : { mood: 'doubt', text: `P${position}. We came here for this?` };
}
