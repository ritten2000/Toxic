/** Address and public key of the storage. The key only gives access to the few functions made for the game; the player code is the secret. */
const STORE = 'https://c--6f10b0a5-6ab3-49b8-a390-51dafd079cc8-prod.lovable.cloud/rest/v1/rpc/';
const PUBLIC_KEY = 'sb_publishable_ow2GeOBQMM5qJmsXJaWn5A_23JL1ZPY';
const STORAGE_KEY = 'spa-racer.account.v1';
/** Seconds to wait for an answer, and between a change and sending it, so that a series of changes goes in one go. */
const PATIENCE = 10;
const REST = 2.5;

/** What is kept online of a player. */
export interface Snapshot {
  readonly name: string;
  readonly save: object;
}

/** Best lap times that may go on the list, by kind of weather as the storage calls them. */
export type OnlineLaps = Partial<Record<'dry' | 'rain' | 'storm', number>>;

export interface BoardLine {
  readonly name: string;
  readonly time: number;
}

type Call = (name: string, args: object) => Promise<unknown>;

/** `new`: not sent yet. `conflict`: another device went on with an older copy, so the player has to choose. */
export type SyncState = 'saved' | 'new' | 'offline' | 'conflict';

interface Kept {
  code: string;
  rev: number;
  /** Something changed here that is not online yet. */
  dirty: boolean;
  /** The player said that the code is written down. */
  noted: boolean;
}

const callStore: Call = async (name, args) => {
  const response = await fetch(STORE + name, {
    method: 'POST', headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args),
    keepalive: true, signal: AbortSignal.timeout(PATIENCE * 1000),
  });
  if (!response.ok) throw new Error(`Storage answered ${response.status}`);
  return response.json();
};

const record = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

/** 47FLAK7M2PX becomes 47FLA-K7M2PX. */
export function formatCode(code: string): string {
  return code.length > 5 ? `${code.slice(0, 5)}-${code.slice(5)}` : code;
}

function cleanCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** A player with a code: the career also lives online, and the code brings it to any device. The game never waits for it. */
export class Account {
  /** Called when the state changes. */
  onChange: () => void = () => undefined;
  offline = false;
  /** The copy of the other device, while the player has to choose. */
  conflict: Snapshot | null = null;
  private kept: Kept | null = null;
  private otherRev = 0;
  private changes = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private work: Promise<void> = Promise.resolve();
  private readonly mine: () => Snapshot & { readonly laps: OnlineLaps };
  private readonly adopt: (other: Snapshot) => void;
  private readonly call: Call;

  constructor(mine: () => Snapshot & { readonly laps: OnlineLaps }, adopt: (other: Snapshot) => void, call: Call = callStore) {
    this.mine = mine;
    this.adopt = adopt;
    this.call = call;
    try {
      const saved = record(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
      if (saved && typeof saved.code === 'string' && typeof saved.rev === 'number') {
        this.kept = { code: saved.code, rev: saved.rev, dirty: saved.dirty === true, noted: saved.noted === true };
      }
    } catch {
      // Storage missing or unreadable: play without a code.
    }
  }

  /** As the player sees it; null without one. */
  get code(): string | null {
    return this.kept && formatCode(this.kept.code);
  }

  get noted(): boolean {
    return this.kept?.noted ?? false;
  }

  get state(): SyncState {
    if (this.conflict) return 'conflict';
    return this.kept?.dirty ? (this.offline ? 'offline' : 'new') : 'saved';
  }

  /** The player has written the code down. */
  note(): void {
    if (this.kept) this.kept.noted = true;
    this.keep();
  }

  /** Makes a code for the career on this device. Throws without a connection. */
  async create(name: string): Promise<void> {
    const { save } = this.mine();
    const made = record(await this.call('player_create', { p_name: name, p_save: save }));
    if (typeof made?.code !== 'string' || typeof made.rev !== 'number') throw new Error('No code in the answer');
    this.kept = { code: made.code, rev: made.rev, dirty: true, noted: false };
    this.keep();
    // The best laps follow.
    void this.push();
  }

  /** Looks up a code. Null when nobody has it. */
  async find(code: string): Promise<{ readonly player: Snapshot; enter(): void } | null> {
    const text = cleanCode(code);
    const found = record(await this.call('player_load', { p_code: text }));
    const player = Account.snapshot(found);
    if (!found || !player || typeof found.rev !== 'number') return null;
    const { rev } = found;
    return {
      player,
      enter: () => {
        this.leave();
        this.kept = { code: text, rev, dirty: false, noted: true };
        this.keep();
        this.adopt(player);
      },
    };
  }

  /** Forgets the code on this device. The career stays, here and online. */
  leave(): void {
    clearTimeout(this.timer);
    this.kept = this.conflict = null;
    this.offline = false;
    this.keep();
  }

  /** Removes everything of this player from the storage. Throws without a connection. */
  async remove(): Promise<void> {
    if (!this.kept) return;
    await this.call('player_delete', { p_code: this.kept.code });
    this.leave();
  }

  /** Something changed on this device: send it shortly. */
  changed(): void {
    if (!this.kept) return;
    this.changes++;
    this.kept.dirty = true;
    this.keep();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.push(), REST * 1000);
  }

  /** Sends what is still waiting, for instance when the game goes to the background. */
  push(): Promise<void> {
    clearTimeout(this.timer);
    return this.line(async (kept) => {
      if (!kept.dirty || this.conflict) return;
      const { changes } = this;
      const { name, save, laps } = this.mine();
      const answer = record(await this.call('player_save', { p_code: kept.code, p_rev: kept.rev, p_name: name, p_save: save, p_laps: laps }));
      if (this.kept !== kept) return;
      if (!answer) this.leave();
      else if (answer.conflict === true) this.differ(answer);
      else if (typeof answer.rev === 'number') {
        kept.rev = answer.rev;
        kept.dirty = changes !== this.changes;
      }
    });
  }

  /** Fetches what another device did. `calm` tells whether the career may change right now. */
  pull(calm: () => boolean): Promise<void> {
    if (this.kept?.dirty) return this.push();
    return this.line(async (kept) => {
      const answer = record(await this.call('player_load', { p_code: kept.code }));
      if (this.kept !== kept) return;
      if (!answer) {
        this.leave();
        return;
      }
      const other = Account.snapshot(answer);
      if (!other || typeof answer.rev !== 'number' || answer.rev <= kept.rev || kept.dirty || !calm()) return;
      kept.rev = answer.rev;
      this.adopt(other);
    });
  }

  /** The player chose one of two careers that both went on. */
  choose(mine: boolean): void {
    const { kept, conflict } = this;
    if (!kept || !conflict) return;
    kept.rev = this.otherRev;
    this.conflict = null;
    kept.dirty = mine;
    this.keep();
    if (mine) void this.push();
    else this.adopt(conflict);
  }

  /** The best laps of everybody with a code. */
  async board(weather: keyof OnlineLaps): Promise<BoardLine[]> {
    const lines = await this.call('lap_board', { p_weather: weather });
    return (Array.isArray(lines) ? lines : []).map(record).filter((l) => l !== null && typeof l.name === 'string' && typeof l.time === 'number') as unknown as BoardLine[];
  }

  private differ(answer: Record<string, unknown>): void {
    const other = Account.snapshot(answer);
    if (!other || typeof answer.rev !== 'number') return;
    this.otherRev = answer.rev;
    this.conflict = other;
  }

  /** One request at a time. Without a connection it is tried again at the next change or start. */
  private line(run: (kept: Kept) => Promise<void>): Promise<void> {
    this.work = this.work.then(async () => {
      if (!this.kept) return;
      try {
        await run(this.kept);
        this.offline = false;
      } catch {
        this.offline = true;
      }
      this.keep();
    });
    return this.work;
  }

  private static snapshot(answer: Record<string, unknown> | null): Snapshot | null {
    const save = record(answer?.save);
    return save && typeof answer?.name === 'string' ? { name: answer.name, save } : null;
  }

  private keep(): void {
    try {
      if (this.kept) localStorage.setItem(STORAGE_KEY, JSON.stringify(this.kept));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage unavailable: the code lasts for this session.
    }
    this.onChange();
  }
}
