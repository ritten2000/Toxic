import { FULL_TUNE } from '../physics/VehiclePhysics.ts';
import { Field } from '../race/Opponents.ts';
import { LIVERY_IDS, type LiveryId } from '../cars/Liveries.ts';
import type { SpaSpline } from '../track/SpaSpline.ts';

/** A driver from the list of best laps, to race against when they are not there. */
export interface Friend {
  readonly name: string;
  /** Best dry lap in the full car, seconds. */
  readonly time: number;
  /** Part of the grip limit that an opponent uses to drive that lap. */
  readonly pace: number;
}

/** Most friends in one race. */
export const FRIENDS = 8;
/** Paces that are driven once to learn what lap belongs to them, and the slowest and fastest an opponent can be. */
const TRIED = [0.7, 0.8, 0.9, 1] as const;
const PACE = { slow: 0.55, fast: 1.05 } as const;
/** Laps outside of this are not from somebody who races. */
const LAP = { fast: 60, slow: 300 } as const;

/** Turns lap times into the pace of an opponent, by letting one drive laps on an empty dry track. */
export function paceReader(spline: SpaSpline): (time: number) => number {
  const laps = TRIED.map((pace) => {
    const field = new Field(spline);
    field.tune = FULL_TUNE;
    field.build(['scarlet'], 0, [{ name: '', pace }]);
    return field.qualify({ wetness: 0, puddles: 0, dryLine: 0 })[0]!;
  });
  return (time) => {
    let i = 0;
    while (i < laps.length - 2 && time < laps[i + 1]!) i++;
    const pace = TRIED[i]! + ((TRIED[i + 1]! - TRIED[i]!) * (time - laps[i]!)) / (laps[i + 1]! - laps[i]!);
    return Math.min(PACE.fast, Math.max(PACE.slow, pace));
  };
}

/** Everybody has colours of their own, the same in every race as long as nobody faster or the player wears them. */
export function friendColours(friends: readonly Pick<Friend, 'name'>[], player: LiveryId | null): LiveryId[] {
  const free = LIVERY_IDS.filter((id) => id !== player);
  return friends.map(({ name }) => {
    let at = 7;
    for (const c of name) at = (at * 31 + c.codePointAt(0)!) % 9973;
    return free.splice(at % LIVERY_IDS.length % free.length, 1)[0]!;
  });
}

/** Who to race next: somebody who was beaten and got faster since, otherwise the first one ahead on the list, and for the leader the next one behind. */
export function nextFriend<T extends Pick<Friend, 'name' | 'time'>>(lines: readonly T[], me: string, mine: number | undefined, beaten: Readonly<Record<string, number>>): T | null {
  const others = lines.filter(({ name, time }) => name !== me && time > LAP.fast && time < LAP.slow).sort((a, b) => a.time - b.time);
  const back = others.find(({ name, time }) => time < (beaten[name] ?? 0));
  return back ?? (mine === undefined ? null : others.findLast(({ time }) => time < mine)) ?? others[mine === undefined ? others.length - 1 : 0] ?? null;
}

/** The friends from the list, fastest first, each name once and without the player. */
export function readFriends(lines: readonly { readonly name: string; readonly time: number }[], me: string, paceOf: (time: number) => number): Friend[] {
  const seen = new Set([me]);
  return [...lines].sort((a, b) => a.time - b.time).filter(({ name, time }) => {
    if (seen.has(name) || !(time > LAP.fast && time < LAP.slow)) return false;
    seen.add(name);
    return true;
  }).map(({ name, time }) => ({ name, time, pace: paceOf(time) }));
}
