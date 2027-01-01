import type { Kart } from './Kart.ts';
import { KartTrack } from './KartTrack.ts';

/** A box with an exclamation mark that hangs over the road of the comic book. */
export interface Box {
  readonly s: number;
  readonly lat: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly row: number;
  /** Seconds since somebody drove through it; below 0 it hangs there. */
  since: number;
}

/** Something heavy that comes down where the player is about to drive. */
export interface Weight {
  readonly s: number;
  readonly kind: 'anvil' | 'ton';
  x: number;
  y: number;
  z: number;
  /** Metres above the road, and seconds since it let go; below 0 it is not there yet. */
  high: number;
  since: number;
  /** Seconds since it came down on the road. */
  landed: number;
  /** Seconds since a kart knocked it away; below 0 it is in the way. */
  gone: number;
}

/** Boxes in a row and metres between them; what one is worth and a whole row; from how high the weights come and how wide they are. */
export const GAG = { row: 4, step: 9, coin: 1, all: 5, push: 1.1, high: 9.4, fall: 0.85, warn: 1.55, r: 0.95 } as const;

/** What the comic book throws at whoever drives through it: boxes that burst, and weights with a shadow that grows. */
export class KartSlapstick {
  readonly boxes: readonly Box[];
  readonly weights: readonly Weight[];
  /** What happened to the player since somebody looked: boxes, whole rows, weights that came down near by, and blows. */
  readonly news = { boxes: 0, rows: 0, klonk: 0, blow: 0 };
  private readonly rows: number[];
  private readonly track: KartTrack;
  private readonly spot = KartTrack.createSpot();
  private used = false;

  constructor(track: KartTrack) {
    this.track = track;
    const { spot } = this;
    const [from, to] = track.comic;
    const long = to - from;
    const boxes: Box[] = [];
    const starts = [0.075, 0.24, 0.4, 0.56, 0.71, 0.86].map((u) => from + u * long);
    starts.forEach((start, row) => {
      for (let k = 0; k < GAG.row; k++) {
        const s = start + k * GAG.step;
        // They lead across the road, now one way and then the other.
        const lat = (k / (GAG.row - 1) - 0.5) * 5 * (row % 2 ? -1 : 1);
        track.sample(s, spot);
        boxes.push({ s, lat, x: spot.x - spot.tz * lat, y: spot.y + spot.bank * lat + 0.95, z: spot.z + spot.tx * lat, row, since: -1 });
      }
    });
    this.boxes = boxes;
    this.rows = starts.map(() => 0);
    this.weights = starts.slice(0, -1).map((start, i) => ({ s: start + (starts[1]! - starts[0]!) * 0.72, kind: i % 2 ? 'ton' : 'anvil', x: 0, y: 0, z: 0, high: GAG.high, since: -1, landed: -1, gone: -1 }));
  }

  reset(): void {
    for (const box of this.boxes) box.since = -1;
    for (const w of this.weights) Object.assign(w, { high: GAG.high, since: -1, landed: -1, gone: -1 });
    this.rows.fill(0);
    this.used = false;
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    const { track, boxes, weights, news, rows, spot } = this;
    const me = karts[0]!;
    if (!track.within([track.comic[0] - 5, track.comic[1] + 30], me.place.s)) {
      if (this.used) this.reset();
      return;
    }
    this.used = true;
    for (const box of boxes) {
      if (box.since >= 0) {
        box.since += dt;
        continue;
      }
      if (Math.abs(track.between(me.place.s, box.s)) > 1.3 || Math.abs(me.place.lat - box.lat) > 1.3 || me.y > box.y + 1.2) continue;
      box.since = 0;
      news.boxes++;
      if (++rows[box.row]! < GAG.row) continue;
      news.rows++;
      me.boost = Math.max(me.boost, GAG.push);
    }
    for (const w of weights) {
      const ahead = track.between(me.place.s, w.s);
      if (w.since < 0) {
        if (ahead < 4 || ahead > Math.max(14, me.speed * GAG.warn)) continue;
        // It aims: whoever stays in his lane has it on his head.
        const lat = Math.max(-2.7, Math.min(2.7, me.place.lat));
        track.sample(w.s, spot);
        Object.assign(w, { since: 0, x: spot.x - spot.tz * lat, y: spot.y + spot.bank * lat, z: spot.z + spot.tx * lat });
      }
      w.since += dt;
      if (w.gone >= 0) {
        w.gone += dt;
        continue;
      }
      w.high = Math.max(0, GAG.high * (1 - (w.since / GAG.fall) ** 2));
      if (w.landed >= 0) w.landed += dt;
      else if (w.high === 0) {
        w.landed = 0;
        news.klonk++;
      }
      if (w.high > 1.1) continue;
      for (let i = 0; i < count; i++) {
        const kart = karts[i]!;
        const [dx, dz] = [kart.x - w.x, kart.z - w.z];
        const d = Math.hypot(dx, dz);
        if (d >= GAG.r + 0.6 || d < 1e-4 || Math.abs(kart.y - w.y) > 1.3) continue;
        kart.bounce(dx / d, dz / d, GAG.r + 0.6 - d, 5);
        // It skips away, as such things do in cartoons: nobody gets stuck behind it.
        w.gone = 0;
        if (i === 0) news.blow++;
        break;
      }
    }
  }
}
