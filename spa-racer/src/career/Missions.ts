import { LIVERIES, type LiveryId } from '../cars/Liveries.ts';

export type MissionKind = 'tow' | 'warm' | 'patience' | 'rival' | 'fastest';

/** Seconds in a slipstream of at least this strength. */
const TOW = { seconds: 12, least: 0.3 } as const;
/** The tyres come warm out of their blankets, so they count from this moment in the race, seconds. */
const WARM_FROM = 30;
/** Moment in the race from which it counts, after the crowd of the start; metres behind a car that count as following it, seconds of that before the pass, and seconds since DRS was open, so that out-braking it after the straight counts too. */
const FOLLOW = { from: 20, gap: 40, seconds: 4, late: 8 } as const;

/** What a mission looks at, many times a second. */
export interface MissionView {
  /** Race time, seconds. */
  readonly time: number;
  readonly position: number;
  /** 0..1 */
  readonly slipstream: number;
  /** Temperature of the coldest front tyre. */
  readonly front: number;
  readonly drsOpen: boolean;
  /** The car one place ahead, and the metres to it. */
  readonly ahead: LiveryId | null;
  readonly gap: number;
}

/** What the team asks for in one race, besides the result. */
export class Mission {
  readonly kind: MissionKind;
  /** Degrees for warm tyres. */
  readonly degrees: number;
  /** The car to beat; named on the grid. */
  target: LiveryId | null = null;
  done = false;
  private held = 0;
  private front = 0;
  private followed: LiveryId | null = null;
  private position = 0;
  private sinceDrs = Infinity;

  constructor(kind: MissionKind, degrees: number) {
    this.kind = kind;
    this.degrees = degrees;
  }

  /** Forgets what was done, for a new try. */
  begin(): void {
    this.done = false;
    this.target = this.followed = null;
    this.held = this.front = this.position = 0;
    this.sinceDrs = Infinity;
  }

  /** True at the moment it succeeds. */
  step(dt: number, v: MissionView): boolean {
    if (this.done) return false;
    if (this.kind === 'tow') {
      if (v.slipstream >= TOW.least) this.held += dt;
      this.done = this.held >= TOW.seconds;
    } else if (this.kind === 'warm') {
      this.front = v.front;
      this.done = v.time > WARM_FROM && v.front >= this.degrees;
    } else if (this.kind === 'patience') {
      this.sinceDrs = v.drsOpen ? 0 : this.sinceDrs + dt;
      const passed = v.position < this.position && v.ahead !== this.followed;
      if (passed && this.held >= FOLLOW.seconds && this.sinceDrs < FOLLOW.late) this.done = true;
      if (v.ahead !== this.followed) {
        this.followed = v.ahead;
        this.held = 0;
      }
      if (v.time > FOLLOW.from && v.ahead && v.gap < FOLLOW.gap) this.held += dt;
      this.position = v.position;
    }
    return this.done;
  }

  /** At the flag: some missions are decided by the result. */
  settle(beaten: (livery: LiveryId) => boolean, fastestLap: boolean): boolean {
    if (this.kind === 'rival') this.done = this.target !== null && beaten(this.target);
    if (this.kind === 'fastest') this.done = fastestLap;
    return this.done;
  }

  /** Who asks it: the engineer about the car, the boss about the result. */
  get who(): 'boss' | 'engineer' {
    return this.kind === 'rival' || this.kind === 'fastest' ? 'boss' : 'engineer';
  }

  /** The whole request. */
  get text(): string {
    switch (this.kind) {
      case 'tow': return `Drive ${TOW.seconds} seconds in the slipstream of other cars`;
      case 'warm': return `Weave until both front tyres are ${this.degrees}° warm`;
      case 'patience': return 'Stay behind a car until the DRS zone, then pass it';
      case 'rival': return this.target ? `Finish ahead of ${LIVERIES[this.target].name}` : 'Finish ahead of the car I name on the grid';
      case 'fastest': return 'Drive the fastest lap of the race';
    }
  }

  /** How it stands, in a few words for on the road. */
  get progress(): string {
    switch (this.kind) {
      case 'tow': return `Slipstream ${Math.floor(this.held)}/${TOW.seconds} s`;
      case 'warm': return `Front tyres ${Math.floor(this.front)}/${this.degrees}°`;
      case 'patience': return this.held >= FOLLOW.seconds ? 'Now pass at the DRS zone' : `Follow a car ${Math.floor(this.held)}/${FOLLOW.seconds} s`;
      case 'rival': return this.text;
      case 'fastest': return 'Drive the fastest lap';
    }
  }
}
