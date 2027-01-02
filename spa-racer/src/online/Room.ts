import { dial, type Dial, type Wire } from './Wire.ts';

/** Players in one room. */
export const ROOM_SIZE = 4;
/** Letters and digits that cannot be taken for one another. */
const SIGNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE = 4;
/** Seconds between two greetings, and until somebody who is silent is gone. */
const GREET = 1;
const SILENT = 12;

export interface Player {
  readonly name: string;
  readonly livery: string;
  readonly number: number;
}

export interface Member extends Player {
  readonly id: string;
  /** Made the room. */
  readonly host: boolean;
  readonly ready: boolean;
  /** Driving, or looking at the result. */
  readonly racing: boolean;
  /** Which version of the track this player has. */
  readonly track: number;
}

/** Everybody starts on this, in the order of `grid`. */
export interface Start {
  readonly race: number;
  readonly laps: number;
  readonly grid: readonly string[];
}

export interface Finish {
  readonly race: number;
  readonly time: number;
  readonly best: number;
}

const record = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const draw = (long: number): string => Array.from(crypto.getRandomValues(new Uint8Array(long)), (n) => SIGNS[n % SIGNS.length]).join('');

/** What somebody typed or a link says, as a code; null when it cannot be one. */
export function readRoomCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/0/g, 'O').replace(/1/g, 'I');
  return code.length === CODE && [...code].every((c) => SIGNS.includes(c)) ? code : null;
}

/** A name as it may be shown to others. */
export function shortName(text: string): string {
  return [...text.replace(/[\p{C}<>]/gu, '').trim()].slice(0, 12).join('');
}

/** Players who talk to each other live. Nobody is the boss of the truth: every phone tells where its own kart is. */
export class Room {
  readonly code: string;
  readonly id = draw(8);
  readonly members = new Map<string, Member & { seen: number }>();
  /** Somebody came, went, or changed. */
  onChange: () => void = () => undefined;
  onStart: (start: Start) => void = () => undefined;
  onPose: (id: string, race: number, pose: readonly number[]) => void = () => undefined;
  onFinish: (id: string, finish: Finish) => void = () => undefined;
  /** There is no place left. */
  onFull: () => void = () => undefined;
  connected = false;
  ready = false;
  readonly host: boolean;
  racing = false;
  /** The race that is going on, or the last one. */
  race = 0;
  private finish: Finish | null = null;
  readonly me: Player;
  private readonly track: number;
  private readonly wire: Wire;
  private readonly timer: ReturnType<typeof setInterval>;
  private readonly now: () => number;

  constructor(code: string | null, me: Player, track: number, call: Dial = dial, now: () => number = () => Date.now()) {
    this.host = code === null;
    this.code = code ?? draw(CODE);
    this.me = me;
    this.track = track;
    this.now = now;
    this.wire = call(`spa-kart-${this.code}`, {
      open: () => {
        this.connected = true;
        this.greet();
        this.onChange();
      },
      message: (event, payload) => this.hear(event, record(payload)),
      lost: () => {
        this.connected = false;
        this.onChange();
      },
    });
    this.timer = setInterval(() => this.tick(), GREET * 1000);
  }

  /** Who decides when it starts: whoever made the room, and when that player left the first of the others. */
  get leads(): boolean {
    if (this.host) return true;
    const others = [...this.members.values()];
    return !others.some((m) => m.host || m.id < this.id);
  }

  /** Those who may start together: everybody who is ready on the same track. */
  get crew(): readonly Member[] {
    return [...this.members.values()].filter((m) => m.ready && m.track === this.track);
  }

  same(member: Member): boolean {
    return member.track === this.track;
  }

  setReady(on: boolean): void {
    this.ready = on;
    this.greet();
    this.onChange();
  }

  /** Out of the race and back in the waiting room. */
  back(): void {
    this.racing = false;
    this.setReady(false);
  }

  /** Starts everybody who is ready, this player included. */
  start(laps: number, order: (ids: string[]) => string[] = mix): void {
    const grid = order([this.id, ...this.crew.map((m) => m.id)]).slice(0, ROOM_SIZE);
    const start: Start = { race: this.now(), laps, grid };
    this.wire.send('go', start);
    this.begin(start);
  }

  pose(pose: readonly number[]): void {
    this.wire.send('p', { i: this.id, n: this.race, d: pose });
  }

  finished(time: number, best: number): void {
    this.finish = { race: this.race, time, best };
    this.greet();
  }

  leave(): void {
    clearInterval(this.timer);
    this.wire.send('bye', { id: this.id });
    this.wire.close();
    this.members.clear();
    this.onChange = this.onFull = () => undefined;
    this.onStart = this.onPose = this.onFinish = () => undefined;
  }

  private begin(start: Start): void {
    this.race = start.race;
    this.finish = null;
    this.ready = false;
    this.racing = true;
    this.onStart(start);
    this.greet();
  }

  private tick(): void {
    this.greet();
    const now = this.now();
    let gone = false;
    for (const [id, m] of this.members) if (now - m.seen > SILENT * 1000) gone = this.members.delete(id) || gone;
    if (gone) this.onChange();
  }

  private greet(): void {
    const { id, me, host, ready, racing, track, finish } = this;
    this.wire.send('hi', { id, name: me.name, livery: me.livery, number: me.number, host, ready, racing, track, finish });
  }

  private hear(event: string, p: Record<string, unknown> | null): void {
    if (!p) return;
    if (event === 'p') {
      const { i, n, d } = p;
      if (typeof i === 'string' && i !== this.id && finite(n) && Array.isArray(d) && d.length <= 20 && d.every(finite)) this.onPose(i, n, d);
    } else if (event === 'hi') this.meet(p);
    else if (event === 'bye') {
      if (typeof p.id === 'string' && this.members.delete(p.id)) this.onChange();
    } else if (event === 'full') {
      if (p.id === this.id && !this.host) this.onFull();
    } else if (event === 'go') {
      const { race, laps, grid } = p;
      if (!finite(race) || race === this.race || !finite(laps) || laps < 1 || laps > 9 || !Array.isArray(grid) || grid.length > ROOM_SIZE || !grid.every((g) => typeof g === 'string')) return;
      if (this.ready && grid.includes(this.id)) this.begin({ race, laps: Math.round(laps), grid });
    }
  }

  private meet(p: Record<string, unknown>): void {
    const { id, name, livery, number, track } = p;
    if (typeof id !== 'string' || id === this.id || id.length > 12 || typeof name !== 'string' || typeof livery !== 'string' || !finite(number) || !finite(track)) return;
    const before = this.members.get(id);
    if (!before && this.members.size >= ROOM_SIZE - 1) {
      this.wire.send('full', { id });
      return;
    }
    const member = { id, name: shortName(name) || 'Player', livery, number: Math.min(999, Math.max(0, Math.round(number))), host: p.host === true, ready: p.ready === true, racing: p.racing === true, track, seen: this.now() };
    this.members.set(id, member);
    const f = record(p.finish);
    if (f && finite(f.race) && finite(f.time) && f.time > 0) this.onFinish(id, { race: f.race, time: f.time, best: finite(f.best) ? f.best : Infinity });
    // A new face hears at once who is here.
    if (!before) this.greet();
    if (!before || before.ready !== member.ready || before.racing !== member.racing || before.name !== member.name || before.host !== member.host) this.onChange();
  }
}

/** Nobody has the front row by right. */
function mix(ids: string[]): string[] {
  for (let i = ids.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[k]] = [ids[k]!, ids[i]!];
  }
  return ids;
}
