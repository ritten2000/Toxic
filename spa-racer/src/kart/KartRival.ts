import { MathUtils } from 'three';
import type { Kart } from './Kart.ts';
import { LINE } from './KartRace.ts';
import { KartTrack } from './KartTrack.ts';

/** Milliseconds that the others are shown late, so that there is mostly a next message to drive to; how long they drive on without one, and after how long they are gone. */
const LATE = 170;
const BLIND = 500;
const GONE = 3000;
/** So much later than ever before, ms, means that a clock was set. */
const RESET = 2000;
/** Messages that are kept: two seconds. */
const KEPT = 20;
/** Milliseconds between two messages about a kart. */
export const TELL = 100;

/** What goes over the line about a kart: when it was, and where and how it drove. */
export const POSE = ['at', 'progress', 'lat', 'high', 'turn', 'slip', 'speed', 'bend', 'steer', 'brake', 'flip', 'air'] as const;
type Key = (typeof POSE)[number];
type Pose = Record<Key, number>;
const DIGITS: Pose = { at: 0, progress: 2, lat: 2, high: 2, turn: 3, slip: 3, speed: 2, bend: 4, steer: 2, brake: 1, flip: 2, air: 0 };
const around = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The kart of this player, for the others. */
export function tell(kart: Kart, at: number): number[] {
  const { spot, place } = kart;
  const pose: Pose = {
    at, progress: kart.progress, lat: place.lat, high: kart.looping ? 0 : kart.y - spot.y - spot.bank * place.lat,
    turn: around(kart.course - Math.atan2(spot.tx, spot.tz)), slip: kart.slip, speed: kart.speed, bend: kart.bend, steer: kart.steer, brake: kart.brake,
    flip: kart.flip / kart.turn, air: kart.airborne ? 1 : 0,
  };
  return POSE.map((key) => Number(pose[key].toFixed(DIGITS[key])));
}

/** Somebody else's kart: messages that come in bumps and too late become a kart that drives smoothly. */
export class KartRival {
  private readonly heard: Pose[] = [];
  /** How much the clock over there is behind this one, with the quickest message as the measure. */
  private behind = Infinity;
  private last: number;
  private fresh = true;
  private readonly now: Pose = Object.fromEntries(POSE.map((key) => [key, 0])) as Pose;
  private readonly shown = { progress: 0, lat: 0, high: 0 };
  private readonly spot = KartTrack.createSpot();

  constructor(now: number) {
    this.last = now;
  }

  /** `now` is the clock of this phone, ms. Messages may not be trusted further than they make sense. */
  hear(d: readonly number[], now: number): void {
    if (d.length !== POSE.length) return;
    const pose = Object.fromEntries(POSE.map((key, i) => [key, d[i]!])) as Pose;
    if (Math.abs(pose.lat) > 20 || Math.abs(pose.high) > 60 || pose.speed < 0 || pose.speed > 80 || Math.abs(pose.progress) > 1e6) return;
    const newest = this.heard[this.heard.length - 1];
    if (newest && pose.at <= newest.at) return;
    this.heard.push(pose);
    if (this.heard.length > KEPT) this.heard.shift();
    // It may creep up again: clocks drift and roads change.
    const late = now - pose.at;
    this.behind = late - this.behind > RESET ? late : Math.min(this.behind + 1, late);
    this.last = now;
  }

  /** Not heard of for a while. */
  gone(now: number): boolean {
    return now - this.last > GONE;
  }

  /** Puts the kart where it is over there, a moment ago. Before the first message it waits on its place on the grid. */
  drive(dt: number, kart: Kart, now: number): void {
    const { heard, shown, now: p } = this;
    const first = heard[0];
    if (!first) return;
    const t = now - this.behind - LATE;
    let i = heard.length - 1;
    while (i > 0 && heard[i]!.at > t) i--;
    const [a, b] = [heard[i]!, heard[i + 1]];
    const share = b ? MathUtils.clamp((t - a.at) / (b.at - a.at), 0, 1) : 0;
    for (const key of POSE) p[key] = b ? MathUtils.lerp(a[key], b[key], share) : a[key];
    if (b) p.turn = a.turn + around(b.turn - a.turn) * share;
    // A flip that ended goes back to nothing at once, not backwards over its head.
    if (b && b.flip < a.flip) p.flip = a.flip;
    p.air = a.air;
    if (!b) p.progress += a.speed * (MathUtils.clamp(t - a.at, 0, BLIND) / 1000);
    const far = p.progress - shown.progress;
    if (this.fresh || Math.abs(far) > 15) {
      Object.assign(shown, { progress: p.progress, lat: p.lat, high: p.high });
      this.fresh = false;
    } else {
      const k = 1 - Math.exp(-dt * 14);
      const moved = p.speed * dt;
      shown.progress += moved + (far - moved) * k;
      shown.lat += (p.lat - shown.lat) * k;
      shown.high += (p.high - shown.high) * k;
    }
    const { track } = kart;
    track.sample(track.wrap(LINE + shown.progress), this.spot);
    kart.mirror(LINE + shown.progress, shown.lat, Math.max(0, shown.high), p.turn, p, shown.progress);
  }
}
