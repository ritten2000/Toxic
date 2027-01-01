import { MathUtils } from 'three';
import type { Kart } from './Kart.ts';
import { surface, unevenness } from './KartRough.ts';
import type { KartTrack } from './KartTrack.ts';

/** What the road is made of, as far as somebody who sits close above it can tell. */
export type Ground = 'setts' | 'timber' | 'grate' | 'soil' | 'paper' | 'glaze';
const GROUNDS: readonly Ground[] = ['setts', 'timber', 'grate', 'soil', 'paper', 'glaze'];
/** Metres from one joint in the planks to the next; the sound knocks at the same ones. */
export const JOINT = 2.3;
/** No tremble goes quicker than this, radians per second: a screen of sixty pictures a second could not show it. */
const QUICKEST = Math.PI * 2 * 13;
/** The dip after a landing: how quickly it swings, 1/s, and how soon it is over. */
const DIP = { swing: 13.5, damp: 0.42, per: 0.34, most: 2.4 } as const;

export function ground(track: KartTrack, s: number): Ground | null {
  if (track.within(track.wood, s) || track.within(track.clay, s)) return 'soil';
  if (track.within(track.comic, s)) return 'paper';
  if (track.within(track.waffles, s)) return 'glaze';
  const under = surface(track, s);
  return under === 'soft' ? null : under;
}

/** Lets the camera feel the road: every ground moves it in its own way. It only reads the kart. */
export class KartGround {
  /** Metres up, and radians of nod and of lean. */
  heave = 0;
  nod = 0;
  lean = 0;
  private readonly share: Record<Ground, number> = { setts: 0, timber: 0, grate: 0, soil: 0, paper: 0, glaze: 0 };
  /** Metres gone by, slowed down where the stones would pass too quickly to be seen, and as they are. */
  private stones = 0;
  private way = 0;
  private time = 0;
  private dip = 0;
  private fall = 0;

  /** Lands at so many metres a second. */
  land(speed: number): void {
    this.fall -= Math.min(DIP.most, speed * DIP.per);
  }

  update(dt: number, me: Kart, cut: boolean): void {
    const { share } = this;
    const under = me.airborne || me.looping ? null : ground(me.track, me.place.s);
    for (const g of GROUNDS) share[g] = cut ? 0 : share[g] + ((g === under ? 1 : 0) - share[g]) * (1 - Math.exp(-dt * 7));
    if (cut) this.dip = this.fall = 0;
    this.stones += Math.min(me.speed, QUICKEST / 6.1) * dt;
    this.way += me.speed * dt;
    this.time += dt;
    // Nothing shakes at a standstill.
    const go = MathUtils.smoothstep(me.speed, 1, 12);
    const { stones, way, time } = this;

    // Cobbles: short and dry.
    const rough = (share.setts + share.grate * 0.7) * go;
    this.heave = rough * 0.011 * unevenness(stones, 0);
    this.nod = rough * 0.0032 * unevenness(stones + 1.9, 1.4);
    this.lean = rough * 0.0045 * unevenness(stones + 5.3, -1.1);
    // Planks: a knock at every joint, front wheels first and then the back ones, and quiet in between.
    const plank = share.timber * go;
    if (plank > 0.001) {
      const at = MathUtils.euclideanModulo(me.progress, JOINT);
      const knock = (from: number): number => {
        const since = MathUtils.euclideanModulo(at - from, JOINT) / JOINT;
        return since < 0.42 ? Math.sin((since / 0.42) * Math.PI) : 0;
      };
      const [front, back] = [knock(0), knock(1.06)];
      this.heave += plank * 0.012 * (front + back - 0.53);
      this.nod += plank * 0.0034 * (front - back);
    }
    // The floor of the wood: long and slow.
    const soil = share.soil * go;
    this.heave += soil * 0.034 * (0.65 * Math.sin(way * 0.52) + 0.35 * Math.sin(way * 0.83 + 1.3));
    this.nod += soil * 0.0045 * Math.cos(way * 0.52);
    this.lean += soil * 0.011 * Math.sin(way * 0.31 + 0.7);
    // Ice: no tremble at all, it only floats from side to side.
    this.lean += share.paper * go * 0.013 * Math.sin(time * 1.9);
    // Glaze: soft, and it springs back.
    const glaze = share.glaze * go;
    this.heave += glaze * 0.026 * (Math.abs(Math.sin(way * 0.36)) * 2 - 1.27);
    this.nod += glaze * 0.004 * Math.sin(way * 0.72);

    const step = Math.min(dt, 1 / 30);
    this.fall += (-DIP.swing * DIP.swing * this.dip - 2 * DIP.damp * DIP.swing * this.fall) * step;
    this.dip += this.fall * step;
    this.heave += this.dip;
    this.nod += this.dip * 0.16;
  }
}
