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
  readonly drsOpen: boolean;
  readonly weather: WeatherId;
  /** Speed of the hardest hit since the last look, m/s. */
  readonly hit: number;
}

/** Opinion of the boss on a result. */
export interface Verdict {
  readonly mood: BossMood;
  readonly text: string;
  readonly voice: Sentence | undefined;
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
type Chat = 'wish' | 'best' | 'two' | 'lead' | 'near' | 'catch' | 'drop';
type Option = Omit<Line, 'seconds' | 'loud'>;

/** Seconds of silence after any message; chat waits between these two after it, a different time each race. */
const PAUSE = 7;
const CHAT_PAUSE = [22, 50] as const;
/** Chat of one race: a few remarks, and one more for every so many seconds. */
const CHAT = { least: 2, extra: 3, every: 150 } as const;
/** Chance that a subject comes up again one and two races after the last time, and the same for a recording. */
const AGAIN = [0.4, 0.75] as const;
/** Recordings of chat in one race; the rest is text only. */
const VOICES = 3;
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
/** Seconds of unused DRS before a reminder: for a new driver, and for one who knows it. */
const DRS_WAIT = [1, 5] as const;
const DRS_PAUSE = 90;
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
  /** Remarks and recordings left for chat in this race. */
  private chat = 0;
  private voices = 0;
  /** Subjects of this race: comes up or not. */
  private readonly plan = new Map<Chat, boolean>();
  /** Rivals that were named already. */
  private readonly named = new Set<string>();
  private weather: WeatherId | null = null;
  private call = '';
  private greeted = false;
  private wished = false;
  private final = false;
  private laps = NaN;
  private position = 0;
  private placeSince = 0;
  private leadFor = 0;
  private closeFor = 0;
  private catchFor = 0;
  /** Car behind and car ahead that were seen at a distance. */
  private farBehind = '';
  private farAhead = '';
  private hits = 0;
  private hitFrom = 0;
  private crashFrom = 0;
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
    this.voices = VOICES;
    this.position = this.placeSince = this.leadFor = this.closeFor = this.catchFor = 0;
    this.hits = this.hitFrom = this.crashFrom = this.reminders = this.remindFrom = this.opened = this.patience = 0;
    this.best = Infinity;
    this.laps = NaN;
    this.weather = this.waiting = null;
    this.call = this.farBehind = this.farAhead = '';
    this.greeted = this.wished = this.final = this.wasOpen = false;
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
    return this.speak(this.pick('best', [
      { who: 'engineer', mood: 'glad', text: `${time}${to(driver)}. Your best lap, great!`, voice: 'best' },
      { who: 'engineer', mood: 'glad', text: `${time}. That was quick!` },
      { who: 'engineer', mood: 'calm', text: `${gain.toFixed(1)} seconds faster. Keep going` },
    ]));
  }

  /** The driver called the stop. */
  boxing(): Line {
    this.patience = this.clock + AFTER_STOP;
    return this.speak(this.pick('copy', [
      { who: 'engineer', mood: 'calm', text: 'Copy. Box, box. The crew is ready', voice: 'box' },
      { who: 'engineer', mood: 'calm', text: 'Copy. Tyres are coming out' },
      { who: 'engineer', mood: 'calm', text: 'Understood. We are ready for you' },
    ], 4, true));
  }

  finished(position: number, cars: number, driver: string, gained = 0): Line {
    this.waiting = null;
    const from = gained >= 4 ? `, from P${position + gained}` : '';
    if (cars < 2) return this.speak(this.pick('solo', [
      { who: 'engineer', mood: 'glad', text: `That's it${to(driver)}. Well driven!` },
      { who: 'engineer', mood: 'glad', text: 'Bring it home. Nice drive' },
    ], 5, true));
    if (position === 1) return this.speak({ who: 'engineer', mood: 'cheer', text: `P1${from}! You won${to(driver)}!`, voice: 'win', seconds: 5, loud: true });
    if (position <= 3 && cars > 3) return this.speak(this.pick('podium', [
      { who: 'engineer', mood: 'cheer', text: `P${position}${from}! Podium${to(driver)}!` },
      { who: 'engineer', mood: 'cheer', text: `P${position}! Get the bubbles ready` },
      { who: 'engineer', mood: 'glad', text: `P${position}. That is a trophy${to(driver)}!` },
    ], 5, true));
    if (gained >= 4) return this.speak({ who: 'engineer', mood: 'glad', text: `P${position}${from}. What a recovery!`, seconds: 5, loud: true });
    return this.speak(this.pick('done', [
      { who: 'engineer', mood: 'calm', text: `P${position}${to(driver)}. Next time we get them` },
      { who: 'engineer', mood: 'calm', text: `P${position}. We learned something today` },
      { who: 'engineer', mood: 'calm', text: `P${position}. The pace is coming${to(driver)}` },
    ], 5, true));
  }

  /** What the boss thinks of a result; null when there was nobody to beat. */
  verdict(position: number, cars: number, gained = 0): Verdict | null {
    if (cars < 2) return null;
    // The recording belongs to the first sentence. It has the finish to itself, so chat does not use up its turn.
    const says = (kind: string, mood: BossMood, recording: Sentence | null, ...texts: string[]): Verdict => {
      this.voices = 1;
      const { text, voice } = this.pick(kind, texts.map((text, i) => ({ who: 'boss', mood, text, ...(i === 0 && recording ? { voice: recording } : {}) })));
      return { mood, text, voice };
    };
    if (position === 1 && this.hits >= 3) return says('v-wreck', 'doubt', null, 'You won. Now look at my car', 'P1, and half a car left');
    if (position === 1) return says('v-win', 'laugh', 'bossDriver', "That's my driver!", 'I always believed in you. Since today', 'Finally some good news!', 'Do that again next week');
    if (position <= 3 && cars > 3) return says('v-podium', 'laugh', 'bossPodium', 'A podium! Drinks are on you', 'A trophy! I need a bigger shelf', 'Very nice. Now win one');
    if (position === cars) return says('v-last', 'rage', 'bossOffice', 'Last?! My office. Now!', 'Did you stop for a coffee?!', 'My grandmother is faster!');
    if (gained >= 4) return says('v-up', 'calm', null, `${gained} places up. I saw that`, 'From the back! Why not start in front?');
    return position <= cars / 2
      ? says('v-mid', 'calm', 'bossNotBad', `P${position}. Not bad. Not good either`, `P${position}. I have seen worse`, `P${position}. Points are points`)
      : says('v-low', 'doubt', 'bossForThis', `P${position}. We came here for this?`, `P${position}. I will tell them it was the tyres`, 'Nobody saw that, right?');
  }

  /** Says something at once, whatever was going on. */
  private speak(line: Line): Line {
    this.talking = this.clock + line.seconds;
    this.free = this.talking + PAUSE;
    this.chatFrom = this.talking + CHAT_PAUSE[0] + this.random() * (CHAT_PAUSE[1] - CHAT_PAUSE[0]);
    return line;
  }

  /** Things that make sense only right now, so they do not wait for the usual silence. */
  private urgent(t: Telemetry): Line | null {
    if (t.drsOpen && !this.wasOpen && ++this.opened > 2) this.memory.skilled = true;
    this.wasOpen = t.drsOpen;
    if (this.clock <= this.talking) return null;

    if (t.hit > CRASH && this.clock >= this.crashFrom) {
      this.hits++;
      this.crashFrom = this.hitFrom = this.clock + HIT_PAUSE;
      return { ...this.pick('crash', [{ who: 'boss', mood: 'shock', text: 'I have to call the owner' }]), voice: 'bossOwner', seconds: 4 };
    }
    if (t.hit > HARD && this.clock >= this.hitFrom) {
      this.hits++;
      // Shouting wears off: he reacts later every time.
      this.hitFrom = this.clock + HIT_PAUSE * this.hits;
      return this.hits === 1 ? this.pick('hit', [
        { who: 'boss', mood: 'shock', text: 'Was that our car?!', voice: 'bossCar' },
        { who: 'boss', mood: 'shock', text: 'What was that noise?!' },
        { who: 'boss', mood: 'shock', text: 'Tell me that was somebody else!' },
      ], 4) : this.pick('rage', [
        { who: 'boss', mood: 'rage', text: 'Do you know what that wing costs?!', voice: 'bossWing' },
        { who: 'boss', mood: 'rage', text: 'Again?! Keep it on the road!', voice: 'bossAgain' },
        { who: 'boss', mood: 'rage', text: 'This is racing, not bowling!', voice: 'bossBowling' },
        { who: 'boss', mood: 'rage', text: 'That comes out of your pay!' },
        { who: 'boss', mood: 'rage', text: 'I can see our parts on the track!' },
      ]);
    }

    const { skilled } = this.memory;
    if (t.drsIdle > DRS_WAIT[skilled ? 1 : 0] && this.opened < 3 && this.reminders < (skilled ? 1 : 2) && this.clock >= this.remindFrom) {
      this.reminders++;
      this.remindFrom = this.clock + DRS_PAUSE;
      return this.pick('drs', [{ who: 'engineer', mood: 'calm', text: 'Use DRS now!', voice: 'drs' }], 2.5);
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
    if (two && (t.ahead < 80 || t.behind < 40) && this.chatty('two')) return this.pick('two', [
      { who: 'engineer', mood: 'stern', text: 'Two laps to go. Push, push!', voice: 'two' },
      { who: 'engineer', mood: 'stern', text: `Two laps to go${to(t.driver)}. This is the moment` },
    ], 4);

    if (this.leadFor > 2) {
      this.leadFor = 0;
      if (t.cars > 1 && t.time > 12 && this.chatty('lead')) return this.pick('lead', [
        { who: 'engineer', mood: 'cheer', text: `P1${to(t.driver)}! You lead the race`, voice: 'lead' },
        { who: 'engineer', mood: 'glad', text: 'Clear road ahead. It is yours now' },
      ]);
    }
    if (t.position - this.best >= DROP) {
      this.best = t.position;
      if (this.chatty('drop')) return this.pick('drop', [
        { who: 'boss', mood: 'doubt', text: 'What are we doing out there?', voice: 'bossDoing' },
        { who: 'boss', mood: 'doubt', text: 'We are going backwards!' },
        { who: 'boss', mood: 'doubt', text: 'Are we racing or sightseeing?' },
      ], 4);
    }
    return this.rivals(dt, t);
  }

  private grid(t: Telemetry): Line | null {
    if (!this.greeted) {
      this.greeted = true;
      const options: Option[] = [
        { who: 'engineer', mood: 'calm', text: `Radio check${to(t.driver)}. Good luck!` },
        { who: 'engineer', mood: 'calm', text: 'All systems green. Enjoy it' },
        { who: 'engineer', mood: 'calm', text: 'Cold tyres. Easy in the first corner' },
      ];
      if (t.weather !== 'dry') options.unshift({ who: 'engineer', mood: 'worried', text: 'Wet start. Easy on the throttle' });
      else if (t.cars > 1 && t.position === 1) options.unshift({ who: 'engineer', mood: 'glad', text: `You are on pole${to(t.driver)}. Get away clean` });
      else if (t.cars > 5 && t.position === t.cars) options.unshift({ who: 'engineer', mood: 'glad', text: 'Nothing to lose. Go hunting' });
      return this.pick('hello', options, 4);
    }
    if (this.wished || this.clock < this.talking) return null;
    this.wished = true;
    if (!this.planned('wish')) return null;
    this.free = this.clock;
    return this.pick('wish', [
      { who: 'boss', mood: 'calm', text: 'No mistakes today', voice: 'bossMistakes' },
      { who: 'boss', mood: 'calm', text: 'Bring it back in one piece' },
      { who: 'boss', mood: 'calm', text: 'I did not come here for P2' },
    ], 2.5);
  }

  private lastLap(t: Telemetry): Line {
    if (t.position === 1 && t.cars > 1) return this.pick('keep', [
      { who: 'engineer', mood: 'stern', text: 'Last lap. You lead: keep it clean', voice: 'keep' },
      { who: 'engineer', mood: 'stern', text: t.behind < 40 ? `Last lap. ${t.chaser} is there: no gifts` : 'Last lap. Just bring it home' },
    ], 5, true);
    if (t.ahead < 120) return this.pick('last', [
      { who: 'engineer', mood: 'stern', text: `Last lap${to(t.driver)}. Give it all!`, voice: 'last' },
      { who: 'engineer', mood: 'stern', text: `Last lap. ${t.target} is right there: go!` },
    ], 5, true);
    return this.pick('alone', [
      { who: 'engineer', mood: 'calm', text: `Last lap${to(t.driver)}` },
      { who: 'boss', mood: 'calm', text: 'Last lap. Make me proud!', voice: 'bossProud' },
    ], 4);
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
        { who: 'engineer', mood: 'stern', text: `Watch your mirrors: ${t.chaser}` },
        { who: 'engineer', mood: 'worried', text: `${t.chaser} is faster here. Defend` },
      ], 4);
    }
    if (this.catchFor > HOLD && this.chatty('catch')) {
      this.named.add(t.target);
      return this.pick('catch', [
        { who: 'engineer', mood: 'glad', text: `You are catching ${t.target}. Push, push!`, voice: 'catch' },
        { who: 'engineer', mood: 'glad', text: `${t.target} is struggling. Go get him` },
        { who: 'engineer', mood: 'stern', text: `${t.target} is within reach. Be patient` },
      ], 4);
    }
    return null;
  }

  /** Is this the moment, and the race, for a remark on this subject? If so, it is counted. */
  private chatty(subject: Chat): boolean {
    if (this.clock < this.chatFrom || this.chat < 1 || !this.planned(subject)) return false;
    this.chat--;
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

  private fresh(key: string): boolean {
    const ago = this.memory.race - (this.memory.used[key] ?? -Infinity);
    return this.random() < (ago < 1 ? 0 : AGAIN[ago - 1] ?? 1);
  }

  /** The sentence that was not used for the longest time. A recording sounds only now and then; otherwise it is text. */
  private pick(subject: string, options: readonly Option[], seconds = 5, loud = false): Line {
    const { used, race } = this.memory;
    const age = options.map((o) => used[`${subject}:${this.key(o, options)}`] ?? -1);
    const oldest = Math.min(...age);
    const pool = options.filter((_, i) => age[i] === oldest);
    const { voice, ...rest } = pool[Math.floor(this.random() * pool.length)]!;
    used[`${subject}:${this.key(rest, options)}`] = used[subject] = race;
    if (!voice || this.voices < 1 || !this.fresh(`voice:${voice}`)) return { ...rest, seconds, loud } as Line;
    this.voices--;
    used[`voice:${voice}`] = race;
    return { ...rest, voice, seconds, loud } as Line;
  }

  /** Names and times differ from race to race, so a sentence is known by its place in the list, counted from the end. */
  private key(option: Pick<Option, 'text'>, options: readonly Option[]): number {
    return options.length - options.findIndex((o) => o.text === option.text);
  }
}

/** Must be known, so always aloud. */
const say = (mood: Mood, text: string, voice: Sentence): Line => ({ who: 'engineer', mood, text, seconds: 5, loud: true, voice });
const to = (driver: string): string => (driver ? `, ${driver}` : '');
