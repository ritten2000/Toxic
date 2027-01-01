import { MathUtils } from 'three';
import type { KartTrack } from './KartTrack.ts';

/** What one hears and feels under the wheels, if not plain asphalt. */
export type Surface = 'setts' | 'timber' | 'grate' | 'soft' | null;

/** Cloth, dough and steel: nothing that gives dust. */
const soft = (track: KartTrack, s: number): boolean => track.within([track.shoot[0], track.shoot[1] + 3], s) || track.within(track.floor, s) || track.within(track.balls, s);

export function surface(track: KartTrack, s: number): Surface {
  if (track.bridge.has(s)) return 'grate';
  if (track.within(track.stack, s) || track.within([track.belfry[0], track.drop[1]], s) || track.within(track.lake, s) || track.within(track.fair, s)) return 'timber';
  if (soft(track, s)) return 'soft';
  return roughness(track, s) > 0.5 ? 'setts' : null;
}

/** How uneven the road is at `s`: 1 on the old cobbles of the towns, less on the smoother ones of Waffletown, 0 elsewhere. */
export function roughness(track: KartTrack, s: number): number {
  const ease = ([from, to]: readonly [number, number]): number => MathUtils.clamp(Math.min(track.between(from, s), track.between(s, to)) / 3, 0, 1);
  // The roof in Bruges has pantiles: those rattle less.
  const town = ease(track.town) * (Math.abs(track.between(track.roof, s)) < 11 ? 0.45 : 1);
  // Slabs in the gallery, and plain tarmac under the sprouts.
  if (track.within([track.arcade[0], track.mount[0]], s)) return 0;
  // In the port: a bridge of steel bars, and planks.
  if (track.bridge.has(s)) return 0.7;
  if (track.within(track.stack, s)) return 0.4 * ease(track.stack);
  const wood: readonly [number, number] = [track.belfry[0], track.drop[1]];
  if (track.within(wood, s)) return 1 - 0.62 * ease(wood);
  return Math.max(town, 0.6 * ease([track.court[0], track.waffles[1]]));
}

/**
 * The road under a wheel, -1..1: stones that settled over the years. The waves are longer than a stone, because a shake
 * quicker than the screen can show would only flicker.
 */
export function unevenness(s: number, lat: number): number {
  return 0.42 * Math.sin(s * 3.9 + lat * 1.3) + 0.34 * Math.sin(s * 6.1 - lat * 2.1 + 1.7) + 0.24 * Math.sin(s * 1.7 + lat * 0.8 + 4) * Math.sin(s * 0.53);
}
