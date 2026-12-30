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
  /** Its recording. Nobody appears without saying something aloud. */
  readonly voice: Sentence;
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
  readonly drsOpen: boolean;
  readonly weather: WeatherId;
  /** Seconds until the driver, last on the road, is knocked out; Infinity when he is safe. */
  readonly danger: number;
  /** Speed of the hardest hit since the last look, m/s. */
  readonly hit: number;
}

/** Opinion of the boss on a result. */
export interface Verdict {
  readonly mood: BossMood;
  readonly text: string;
  readonly voice: Sentence;
}

/** What the boss sees when the driver walks into the garage. */
export interface Visit {
  /** The last result opened a series, with a new car. */
  readonly opened: boolean;
  /** Bodywork, 0..1. */
  readonly body: number;
  /** The driver was in a race since the last visit. */
  readonly raced: boolean;
  /** The event that waits is a cup. */
  readonly cup: boolean;
  /** Rain is expected in it. */
  readonly rain: boolean;
  /** Cars to choose from. */
  readonly cars: number;
  readonly morning: boolean;
}

/** What the two men remember from one race to the next. */
export interface RadioMemory {
  /** Number of the race that runs now. */
  race: number;
  /** Race in which a subject, a sentence or a recording was last used. */
  used: Record<string, number>;
  /** The driver opens DRS without being told. */
  skilled: boolean;
}

/** Subjects that are nice to hear, not needed: they are skipped in some races. */
type Chat = 'best' | 'two' | 'lead' | 'near' | 'catch' | 'drop' | 'proud' | 'hit' | 'mission' | 'verdict' | 'pace' | 'move';
type Option = Omit<Line, 'seconds' | 'loud'>;

/** Seconds of silence after any message; chat waits between these two after it, a different time each race. */
const PAUSE = 7;
const CHAT_PAUSE = [14, 34] as const;
/** Chat of one race: a few remarks, and one more for every so many seconds. */
const CHAT = { least: 3, extra: 3, every: 90 } as const;
/** Chance that a subject comes up again one and two races after the last time. */
const AGAIN = [0.65, 0.9] as const;
/** Times the boss may speak in one race, and the least seconds between them: always less than the engineer. */
const BOSS = { most: 2, rest: 70 } as const;
/** Races before a sentence that fits every race may come back: before the start by the boss and by the engineer, about DRS, after a win, and in the garage. */
const REST = { start: 3, hello: 1, drs: 2, win: 1, garage: 2 } as const;
/** Seconds that a new place must last to be a nice move, and seconds and metres on an empty road for a word about the pace. */
const MOVE = 2.5;
const PACE = { seconds: 40, ahead: 60, behind: 30 } as const;
/** What fits a repair in the garage. */
const DAMAGED = 0.6;
/** Metres that make a car behind or ahead worth a message, how far away it must have been, and seconds it must last. */
const CLOSE = { at: 10, from: 20 } as const;
const CATCH = { at: 20, from: 40 } as const;
const HOLD = 1.5;
/** Seconds after a change of place before anybody can be closing in. */
const SETTLED = 8;
/** Speed of a hit that the boss notices and of a crash, m/s, and seconds before he reacts to the next one. */
const HARD = 4.5;
const CRASH = 11;
const HIT_PAUSE = 25;
/** Seconds before a knockout at which the engineer warns, and the last moment at which that still helps. */
const WARN = [18, 5] as const;
/** Seconds of unused DRS before a reminder: for a new driver, and for one who knows it. */
const DRS_WAIT = [1, 5] as const;
const DRS_PAUSE = 90;
/** Seconds on the grid at which the engineer and after him the boss speak. */
const GRID = [0.8, 4.2] as const;
/** Bodywork that makes the boss angry, and that still pleases him. */
const BODY = { dented: 0.75, clean: 0.93 } as const;
/** Places lost before the boss complains, and seconds of rest after a stop. */
const DROP = 3;
const AFTER_STOP = 90;

/**
 * The race engineer on the radio, and now and then the team boss: one message at a time, never two on top of each other.
 * The engineer always tells what the driver must know: tyres, rain, the last lap. Everything else depends on the race and
 * on what was said in the races before, so that no two races sound the same. The boss has an opinion, above all on crashes.
 */
export class Engineer {
  private readonly random: () => number;
  readonly memory: RadioMemory = { race: 0, used: {}, skilled: false };
  private clock = 0;
  /** Moment from which a message, and from which chat is welcome; end of the message that sounds now. */
  private free = 0;
  private chatFrom = 0;
  private talking = 0;
  private waiting: Line | null = null;
  /** Remarks left for chat in this race. */
  private chat = 0;
  /** Subjects of this race: comes up or not. */
  private readonly plan = new Map<Chat, boolean>();
  /** Rivals that were named already. */
  private readonly named = new Set<string>();
  private weather: WeatherId | null = null;
  private call = '';
  /** Remarks made on the grid. */
  private greeted = 0;
  private final = false;
  private laps = NaN;
  private position = 0;
  private placeSince = 0;
  private leadFor = 0;
  private closeFor = 0;
  private catchFor = 0;
  /** Seconds since a place was won on the road, and seconds alone on it. */
  private movedFor = 0;
  private aloneFor = 0;
  private praised = false;
  /** Car behind and car ahead that were seen at a distance. */
  private farBehind = '';
  private farAhead = '';
  private hits = 0;
  private hitFrom = 0;
  /** He called the owner in this race. */
  private owner = false;
  /** What the boss said in this race, and when he may again; only a heavy crash does not wait for that. */
  private bossTimes = 0;
  private bossFrom = 0;
  private crashed = false;
  private warned = false;
  private reminders = 0;
  private remindFrom = 0;
  private opened = 0;
  private wasOpen = false;
  /** Best place since the boss last looked, and when he looks again. */
  private best = Infinity;
  private patience = 0;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.reset();
  }

  /** Takes over what was remembered; anything unusable is skipped. */
  recall(saved: unknown): void {
    if (typeof saved !== 'object' || saved === null) return;
    const { race, used, skilled } = saved as Partial<Record<keyof RadioMemory, unknown>>;
    if (typeof race !== 'number' || !Number.isFinite(race) || typeof used !== 'object' || used === null) return;
    this.memory.race = race;
    this.memory.used = Object.fromEntries(Object.entries(used).filter((e): e is [string, number] => typeof e[1] === 'number'));
    this.memory.skilled = skilled === true;
  }

  /** A new drive. */
  reset(): void {
    this.memory.race++;
    this.plan.clear();
    this.named.clear();
    this.clock = this.free = this.chatFrom = this.talking = 0;
    this.chat = CHAT.least + Math.floor(this.random() * CHAT.extra);
    this.position = this.placeSince = this.leadFor = this.closeFor = this.catchFor = this.movedFor = this.aloneFor = 0;
    this.hits = this.hitFrom = this.reminders = this.remindFrom = this.opened = this.patience = 0;
    this.best = Infinity;
    this.laps = NaN;
    this.weather = this.waiting = null;
    this.call = this.farBehind = this.farAhead = '';
    this.greeted = 0;
    this.final = this.wasOpen = this.warned = this.crashed = this.praised = this.owner = false;
    this.bossTimes = this.bossFrom = 0;
  }

  /** The message of this moment, or null. */
  update(dt: number, t: Telemetry): Line | null {
    this.clock += dt;
    this.chat += dt / CHAT.every;
    if (t.phase === 'racing') {
      const urgent = this.urgent(t);
      if (urgent) return this.speak(urgent);
    }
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

  /** A lap that was the best of this drive, by so many seconds. */
  bestLap(driver: string, time: string, gain: number): Line | null {
    if (gain < 0.15 || !this.chatty('best')) return null;
    return this.speak({ who: 'engineer', mood: 'glad', text: `${time}${to(driver)}. Your best lap, great!`, voice: 'best', seconds: 5, loud: false });
  }

  /** The driver did what the boss had asked for. */
  pleased(): Line | null {
    if (this.bossSpoke || this.clock < this.talking || !this.planned('mission')) return null;
    this.memory.used['mission'] = this.memory.race;
    return this.speak({ who: 'boss', mood: 'laugh', text: "That's my driver!", voice: 'bossDriver', seconds: 4, loud: false });
  }

  /** The driver called the stop. */
  boxing(): Line {
    this.patience = this.clock + AFTER_STOP;
    return this.speak({ ...this.pick('boxing', [
      { who: 'engineer', mood: 'calm', text: 'Box, box', voice: 'box' },
      { who: 'engineer', mood: 'calm', text: 'Copy. The crew is ready', voice: 'crew' },
    ]), loud: true });
  }

  /** The flag: the engineer cheers for a win. Of any other result either he or the boss says something, never both. */
  finished(position: number, cars: number, driver: string, gained = 0): Line | null {
    this.waiting = null;
    if (cars < 2) return null;
    const flag = (subject: string, options: readonly Option[]): Line => this.speak({ ...this.pick(subject, options), loud: true });
    if (position === 1) {
      if (!this.rested('win', REST.win)) return null;
      const from = gained >= 4 ? `, from P${position + gained}` : '';
      return flag('won', [
        { who: 'engineer', mood: 'cheer', text: `P1${from}! You won${to(driver)}!`, voice: 'win' },
        { who: 'engineer', mood: 'cheer', text: `Yes${to(driver)}! What a drive!`, voice: 'whatADrive' },
        ...(this.hits === 0 ? [{ who: 'engineer', mood: 'cheer', text: 'That was perfect!', voice: 'perfect' } as const] : []),
      ]);
    }
    if (this.clock < this.talking || (!this.bossSpoke && this.planned('verdict')) || !this.rested('flag', REST.win)) return null;
    if (position <= 3 && cars > 3) {
      return flag('topThree', [
        { who: 'engineer', mood: 'cheer', text: 'Podium!', voice: 'podium' },
        { who: 'engineer', mood: 'cheer', text: 'Top three. Great job!', voice: 'topThree' },
      ]);
    }
    return flag('flag', [position <= cars / 2 ? { who: 'engineer', mood: 'glad', text: "That's it. Well driven!", voice: 'wellDriven' } : { who: 'engineer', mood: 'calm', text: 'Next time we get them', voice: 'nextTime' }]);
  }

  /** What the boss thinks of a result; null when there was nobody to beat or when he keeps it to himself. */
  verdict(position: number, cars: number): Verdict | null {
    if (cars < 2 || this.bossSpoke || !this.planned('verdict')) return null;
    this.memory.used['verdict'] = this.memory.race;
    if (position === cars) {
      const { used, race } = this.memory;
      if ((used['office'] ?? -Infinity) >= race - 3) return { mood: 'doubt', text: 'We came here for this?', voice: 'bossForThis' };
      used['office'] = race;
      return { mood: 'rage', text: 'Last?! My office. Now!', voice: 'bossOffice' };
    }
    if (position === 1 && this.hits >= 3) return { mood: 'rage', text: 'Do you know what that wing costs?!', voice: 'bossWing' };
    if (position === 1) return { mood: 'laugh', text: "That's my driver!", voice: 'bossDriver' };
    if (position <= 3 && cars > 3) return { mood: 'laugh', text: 'A podium! Drinks are on you!', voice: 'bossPodium' };
    if (position <= cars / 2) return { mood: 'calm', text: 'Not bad. Not good either', voice: 'bossNotBad' };
    return { mood: 'doubt', text: 'We came here for this?', voice: 'bossForThis' };
  }

  /** What the driver hears who walks into the garage: once after a race at most, one time from the boss and the next from the engineer. */
  visit(v: Visit): Sentence | null {
    const { used, race } = this.memory;
    if (used['garage'] === race) return null;
    // A new car is worth a word every time; the rest is chat.
    const say = (subject: string, voices: readonly Sentence[]): Sentence => this.pick(subject, voices.map((voice) => ({ who: 'boss', mood: 'calm', text: '', voice }))).voice;
    if (!v.opened && !this.rested('boss', REST.garage)) {
      used['garage'] = race;
      if (v.raced && v.body < DAMAGED) return 'garageHit';
      if (v.rain) return 'garageRain';
      return say('engineer', ['garageFresh', ...(v.morning ? ['garageMorning'] as const : []), ...(v.cars > 1 ? ['garagePick'] as const : [])]);
    }
    used['garage'] = used['boss'] = race;
    if (v.opened) return say('newCar', ['garageNewCar', 'garageEarned', 'garageNewCar2', 'garageEarned2']);
    if (v.body < BODY.dented) return say('dents', ['garageLook', 'garagePays', 'garageLook2']);
    if (v.raced && v.body > BODY.clean && this.hits === 0) return say('clean', ['garageClean', 'garageClean2']);
    return v.cup ? say('cup', ['garageCup', 'garageCup2', 'garageCup3']) : say('there', ['garageThere']);
  }

  /** The bodywork was repaired, from `body`: a word about real damage, once a race. */
  mended(body: number): Sentence | null {
    return body < DAMAGED && this.rested('mended', 1) ? 'garageWing' : null;
  }

  private get bossSpoke(): boolean {
    return this.bossTimes >= BOSS.most || this.clock < this.bossFrom;
  }

  /** Says something at once, whatever was going on. */
  private speak(line: Line): Line {
    if (line.who === 'boss') {
      this.bossTimes++;
      this.bossFrom = this.clock + BOSS.rest;
    }
    this.talking = this.clock + line.seconds;
    this.free = this.talking + PAUSE;
    this.chatFrom = this.talking + CHAT_PAUSE[0] + this.random() * (CHAT_PAUSE[1] - CHAT_PAUSE[0]);
    return line;
  }

  /** Things that make sense only right now, so they do not wait for the usual silence. */
  private urgent(t: Telemetry): Line | null {
    if (t.drsOpen && !this.wasOpen && ++this.opened > 2) this.memory.skilled = true;
    this.wasOpen = t.drsOpen;
    if (t.danger > WARN[0]) this.warned = false;
    // A crash waits until the radio is free; it is never lost.
    if (t.hit > CRASH && !this.owner) this.crashed = true;
    if (this.clock <= this.talking) return null;

    if (!this.warned && t.danger < WARN[0] && t.danger > WARN[1]) {
      this.warned = true;
      return { who: 'engineer', mood: 'stern', text: 'Push, push! The last car goes out', voice: 'push', seconds: 4, loud: true };
    }
    if (this.crashed) {
      this.crashed = false;
      this.hits++;
      this.owner = true;
      this.hitFrom = this.clock + HIT_PAUSE;
      return this.pick('crash', [
        { who: 'boss', mood: 'shock', text: 'I have to call Gene', voice: 'bossGene' },
        { who: 'boss', mood: 'shock', text: 'I have to call the owner', voice: 'bossOwner' },
      ]);
    }
    if (t.hit > HARD && this.clock >= this.hitFrom) {
      this.hits++;
      this.hitFrom = this.clock + HIT_PAUSE;
      if (this.bossSpoke || !this.planned('hit')) return null;
      this.memory.used['hit'] = this.memory.race;
      return this.pick('rage', [
        { who: 'boss', mood: 'shock', text: 'Was that our car?!', voice: 'bossCar' },
        { who: 'boss', mood: 'rage', text: 'Do you know what that wing costs?!', voice: 'bossWing' },
        { who: 'boss', mood: 'rage', text: 'Again?! Keep it on the road!', voice: 'bossAgain' },
        { who: 'boss', mood: 'rage', text: 'This is racing, not bowling!', voice: 'bossBowling' },
        { who: 'boss', mood: 'rage', text: 'Bratwurst!', voice: 'bossBratwurst' },
      ]);
    }

    const { skilled } = this.memory;
    if (t.drsIdle > DRS_WAIT[skilled ? 1 : 0] && this.opened < 3 && this.reminders < (skilled ? 1 : 2) && this.clock >= this.remindFrom && (!skilled || this.rested('drs', REST.drs))) {
      this.reminders++;
      this.remindFrom = this.clock + DRS_PAUSE;
      return { who: 'engineer', mood: 'calm', text: 'Use DRS now!', voice: 'drs', seconds: 2.5, loud: false };
    }
    return null;
  }

  private think(dt: number, t: Telemetry): Line | null {
    const before = this.weather;
    this.weather = t.weather;
    if (t.phase === 'grid') return this.grid(t);
    if (t.phase !== 'racing') return null;

    if (t.call !== this.call) {
      this.call = t.call;
      if (t.call) return say('stern', t.call, t.call.includes('wet tyres') ? 'wets' : t.call.includes('slicks') ? 'slicks' : 'worn');
    }
    if (before !== null && before !== t.weather) {
      if (t.weather === 'drizzle') return say('worried', 'It starts to rain. Careful!', 'rain');
      if (t.weather === 'heavy') return say('worried', 'Heavy rain now. Brake earlier', 'storm');
      if (t.weather === 'drying') return say('calm', 'The rain stops. A dry line is coming', 'dry');
    }
    // Won on the road: not in the crowd of the start, and not because others stop.
    if (t.position !== this.position) this.movedFor = t.position < this.position && t.time > 25 && this.clock >= this.patience ? dt : 0;
    else if (this.movedFor > 0) this.movedFor += dt;
    if (t.position !== this.position) this.placeSince = this.clock;
    // A lead counts once it lasts; the start does not.
    const gained = this.position > 1 && t.position === 1;
    if (t.position !== 1) this.leadFor = 0;
    else if (gained || this.leadFor > 0) this.leadFor += dt;
    this.position = t.position;
    // A stop costs places too, and that is no reason to complain.
    if (this.clock < this.patience || t.time < 25) this.best = t.position;
    this.best = Math.min(this.best, t.position);

    if (t.lapsLeft === 0 && !this.final) {
      this.final = true;
      return this.lastLap(t);
    }
    const two = t.lapsLeft === 1 && this.laps === 2;
    this.laps = t.lapsLeft;
    // Pushing helps only when there is somebody to fight.
    if (two && (t.ahead < 80 || t.behind < 40) && this.chatty('two')) return { who: 'engineer', mood: 'stern', text: 'Two laps to go. Push, push!', voice: 'two', seconds: 4, loud: false };

    if (this.leadFor > 2) {
      this.leadFor = 0;
      if (t.cars > 1 && t.time > 12 && this.chatty('lead')) return { who: 'engineer', mood: 'cheer', text: `P1${to(t.driver)}! You lead the race`, voice: 'lead', seconds: 5, loud: false };
    }
    if (this.movedFor > MOVE) {
      this.movedFor = 0;
      if (t.position > 1 && t.behind < CLOSE.from && this.chatty('move')) return { who: 'engineer', mood: 'glad', text: 'Nice move!', voice: 'niceMove', seconds: 3, loud: false };
    }
    // Alone on the road it is easy to fall asleep.
    this.aloneFor = t.time > 25 && (t.ahead > 0 || t.behind > 0) && !(t.ahead < PACE.ahead) && !(t.behind < PACE.behind) ? this.aloneFor + dt : 0;
    if (this.aloneFor > PACE.seconds) {
      this.aloneFor = 0;
      if (this.hits === 0 && !this.praised && this.chatty('pace')) {
        this.praised = true;
        return { who: 'engineer', mood: 'glad', text: 'Good pace. Keep going', voice: 'goodPace', seconds: 4, loud: false };
      }
    }
    if (t.position - this.best >= DROP) {
      this.best = t.position;
      if (!this.bossSpoke && this.chatty('drop')) return { who: 'boss', mood: 'doubt', text: 'What are we doing out there?', voice: 'bossDoing', seconds: 4, loud: false };
    }
    return this.rivals(dt, t);
  }

  /** Before the start: a word from the engineer, about the road when it is wet, and in some dry races one from the boss instead. Nobody says push here. */
  private grid(t: Telemetry): Line | null {
    if (t.cars < 2 || this.clock < (GRID[this.greeted] ?? Infinity)) return null;
    // Here the two talk to each other, so the second does not wait for the usual silence.
    this.free = this.clock;
    if (this.greeted++ === 0) {
      if (t.weather === 'heavy') return { who: 'engineer', mood: 'worried', text: 'Heavy rain now. Brake earlier', voice: 'storm', seconds: 3, loud: false };
      if (t.weather === 'drizzle') return { who: 'engineer', mood: 'worried', text: 'It starts to rain. Careful!', voice: 'rain', seconds: 3, loud: false };
      if (this.memory.race - (this.memory.used['wish'] ?? -Infinity) >= REST.start || !this.rested('hello', REST.hello)) return null;
      this.greeted++;
      return this.pick('hello', [
        { who: 'engineer', mood: 'calm', text: 'Radio check. Good luck!', voice: 'radio' },
        { who: 'engineer', mood: 'stern', text: 'Focus. Clean start', voice: 'focus' },
        { who: 'engineer', mood: 'glad', text: "Let's go racing!", voice: 'racing' },
        { who: 'engineer', mood: 'glad', text: 'Tyres are ready. So are you?', voice: 'ready' },
      ]);
    }
    // Never both in one race, and now and then nobody.
    if (t.weather === 'heavy' || t.weather === 'drizzle' || !this.rested('wish', REST.start)) return null;
    return this.pick('grid', [
      { who: 'boss', mood: 'calm', text: 'No mistakes today', voice: 'bossMistakes' },
      { who: 'boss', mood: 'calm', text: 'Make us proud', voice: 'bossMakeProud' },
    ]);
  }

  private lastLap(t: Telemetry): Line | null {
    if (t.position === 1 && t.cars > 1) return say('stern', 'Last lap. You lead: keep it clean', 'keep');
    if (t.ahead < 120) {
      if (this.bossSpoke || !this.planned('proud')) return say('stern', `Last lap${to(t.driver)}. Give it all!`, 'last');
      this.memory.used['proud'] = this.memory.race;
      return { who: 'boss', mood: 'calm', text: 'Last lap. Make me proud!', voice: 'bossProud', seconds: 5, loud: true };
    }
    return null;
  }

  /** Somebody who really comes closer: seen at a distance before, not just overtaken, and named once a race. */
  private rivals(dt: number, t: Telemetry): Line | null {
    if (t.behind > CLOSE.from) this.farBehind = t.chaser;
    if (t.ahead > CATCH.from) this.farAhead = t.target;
    const settled = t.time > 25 && this.clock - this.placeSince > SETTLED;
    this.closeFor = settled && t.behind < CLOSE.at && this.farBehind === t.chaser && !this.named.has(t.chaser) ? this.closeFor + dt : 0;
    this.catchFor = settled && t.ahead < CATCH.at && this.farAhead === t.target && !this.named.has(t.target) ? this.catchFor + dt : 0;
    if (this.closeFor > HOLD && this.chatty('near')) {
      this.named.add(t.chaser);
      return this.pick('near', [
        { who: 'engineer', mood: 'stern', text: `${t.chaser} is closing in`, voice: 'near' },
        { who: 'engineer', mood: 'calm', text: 'Stay calm. He is right behind you', voice: 'stayCalm' },
      ]);
    }
    if (this.catchFor > HOLD && this.chatty('catch')) {
      this.named.add(t.target);
      return { who: 'engineer', mood: 'glad', text: `You are catching ${t.target}. Push, push!`, voice: 'catch', seconds: 4, loud: false };
    }
    return null;
  }

  /** Is this the moment, and the race, for a remark on this subject? If so, it is counted. */
  private chatty(subject: Chat): boolean {
    if (this.clock < this.chatFrom || this.chat < 1 || !this.planned(subject)) return false;
    this.chat--;
    this.memory.used[subject] = this.memory.race;
    return true;
  }

  /** Decided once a race: what came up last time will probably be left out now. */
  private planned(subject: Chat): boolean {
    let on = this.plan.get(subject);
    if (on === undefined) {
      on = this.fresh(subject);
      this.plan.set(subject, on);
    }
    return on;
  }

  /** Has this rested for so many races? If so, it is used now. */
  private rested(key: string, races: number): boolean {
    const { used, race } = this.memory;
    if (race - (used[key] ?? -Infinity) < races) return false;
    used[key] = race;
    return true;
  }

  private fresh(key: string): boolean {
    const ago = this.memory.race - (this.memory.used[key] ?? -Infinity);
    return this.random() < (ago < 1 ? 0 : AGAIN[ago - 1] ?? 1);
  }

  /** The sentence that was not used for the longest time. */
  private pick(subject: string, options: readonly Option[]): Line {
    const { used, race } = this.memory;
    const age = options.map((o) => used[`${subject}:${o.voice}`] ?? -1);
    // Within one race every sentence comes by before one returns.
    const oldest = Math.min(...age);
    const pool = options.filter((_, i) => age[i] === oldest);
    const line = pool[Math.floor(this.random() * pool.length)]!;
    used[`${subject}:${line.voice}`] = race;
    return { ...line, seconds: 5, loud: false } as Line;
  }
}

/** Must be known, so always aloud. */
const say = (mood: Mood, text: string, voice: Sentence): Line => ({ who: 'engineer', mood, text, seconds: 5, loud: true, voice });
const to = (driver: string): string => (driver ? `, ${driver}` : '');
