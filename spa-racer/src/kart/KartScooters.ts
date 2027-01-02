import { MathUtils } from 'three';
import type { Kart } from './Kart.ts';
import { HALF_WIDTH, KartTrack } from './KartTrack.ts';

/** One car on the floor: metres ahead of the way in and right of the middle, where it points (0 is ahead, positive to the right) and how it moves. */
export interface Scooter {
  ahead: number;
  lat: number;
  turn: number;
  /** Speed ahead and to the right, and how fast it spins after a blow. */
  va: number;
  vl: number;
  spin: number;
  /** Seconds since something hit it. */
  since: number;
  /** What it does: wander, wait for the player, race along, or stand beside the road when it has had enough. */
  mode: 'wander' | 'wait' | 'race' | 'rest';
}

/** A mushroom of rubber, as in a pinball machine. */
export interface Post {
  readonly ahead: number;
  readonly lat: number;
  readonly x: number;
  readonly z: number;
  since: number;
}

/** A ball of steel: where it is on the floor and where it goes. */
export interface Marble {
  ahead: number;
  lat: number;
  va: number;
  vl: number;
  since: number;
}

/** A letter in the floor: whoever drives over all of them has the jackpot. */
export interface Letter {
  readonly ahead: number;
  readonly lat: number;
  lit: boolean;
}

/** How many, how large, how fast they wander; which of them race along, and how far from the player each of those likes to be. */
export const SCOOTER = { count: 12, r: 1.05, speed: 3.4, racers: [1, 3, 5, 7], slots: [8, 13, 4.5, 18] } as const;
export const POST = { r: 1.2, push: 0.4 } as const;
/** The two flippers before the way out: how far before the end their axles are, how far from the middle, how long they are, how far they point back and ahead, and how long a stroke lasts. */
export const FLIPPER = { back: 17, lat: 8.9, long: 7, rest: -0.6, up: 0.65, stroke: 0.55, push: 1.1 } as const;
/** Balls of steel that never lie still: how many, how wide and how fast they are. */
export const MARBLE = { count: 3, r: 0.72, speed: 7.5 } as const;
/** What everything is worth. */
export const SCORE = { post: 100, car: 50, letter: 250, flip: 500, jackpot: 5000 } as const;
export const WORD_OF_LIGHT = 'KERMIS';
const KART = 0.62;
/** What a blow does to a kart at most, m/s: enough to feel, not enough to turn it round. */
const KICK = 4.2;
const TURN = Math.PI * 2;

/** Bumper cars that wander over a floor that is half a pinball machine. Whoever touches something is thrown back; some of the cars take that badly and come along. */
export class KartScooters {
  readonly cars: readonly Scooter[] = Array.from({ length: SCOOTER.count }, () => ({ ahead: 0, lat: 0, turn: 0, va: 0, vl: 0, spin: 0, since: 9, mode: 'wander' as Scooter['mode'] }));
  readonly posts: readonly Post[];
  readonly marbles: readonly Marble[] = Array.from({ length: MARBLE.count }, () => ({ ahead: 0, lat: 0, va: 0, vl: 0, since: 9 }));
  readonly letters: readonly Letter[] = ([[24, -3], [46, 3], [67, -2.2], [88, 3.2], [108, -3], [123, 1.6]] as const).map(([ahead, lat]) => ({ ahead, lat, lit: false }));
  /** Seconds since the left and the right flipper went round. */
  readonly strokes: [number, number] = [9, 9];
  score = 0;
  /** What the player did since somebody looked. */
  readonly news = { posts: 0, cars: 0, letter: -1, jackpot: false, flips: 0, joined: 0 };
  /** Where the cars that came along stop, metres ahead of the way in. */
  readonly stop: number;
  readonly long: number;
  private time = 0;
  private used = false;
  private readonly track: KartTrack;
  private readonly spot = KartTrack.createSpot();

  constructor(track: KartTrack) {
    this.track = track;
    this.long = track.floor[1] - track.floor[0];
    this.stop = track.between(track.floor[0], track.dash[1]) - 26;
    this.posts = ([[33, 5.6], [38, 8.3], [37, -5.6], [56, -6], [58, 4.6], [63, 8], [75, -7.6], [78, 5.8], [80, -4.6], [98, -7.6], [98, 7.4], [102, 4.3], [115, -6.6]] as const).map(([ahead, lat]) => {
      const [x, z] = this.at(ahead, lat);
      return { ahead, lat, x, z, since: 9 };
    });
    this.reset();
  }

  reset(): void {
    this.time = 0;
    this.used = false;
    this.score = 0;
    this.strokes.fill(9);
    for (const letter of this.letters) letter.lit = false;
    for (const post of this.posts) post.since = 9;
    Object.assign(this.news, { posts: 0, cars: 0, letter: -1, jackpot: false, flips: 0, joined: 0 });
    for (let i = 0; i < this.cars.length; i++) this.home(i);
    this.marbles.forEach((ball, i) => Object.assign(ball, { ahead: 44 + i * 27, lat: 2 - i * 2.5, va: MARBLE.speed * Math.cos(i * 2 + 1), vl: MARBLE.speed * Math.sin(i * 2 + 1), since: 9 }));
  }

  /** Back where it began. */
  private home(i: number): void {
    const racer = (SCOOTER.racers as readonly number[]).indexOf(i);
    const ahead = racer >= 0 ? [29, 62, 92, 116][racer]! : 15 + ((i * 29.3) % (this.long - 32));
    const lat = racer >= 0 ? [-8.6, -9.4, 9.2, 8.8][racer]! : [-4.5, 1.5, 5, -2][(i >> 1) % 4]!;
    Object.assign(this.cars[i]!, { ahead, lat, turn: racer >= 0 ? -Math.sign(lat) * 0.5 : i * 2.4, va: 0, vl: 0, spin: 0, since: 9, mode: racer >= 0 ? 'wait' : 'wander' });
  }

  /** Where in the world a place on the floor is, or on the road behind it. */
  at(ahead: number, lat: number): readonly [number, number] {
    const spot = this.track.sample(this.track.floor[0] + ahead, this.spot);
    return [spot.x - spot.tz * lat, spot.z + spot.tx * lat];
  }

  /** Nose of a car that points to `turn`, as a turn round Y. */
  heading(turn: number, ahead = 1): number {
    const spot = this.track.sample(this.track.floor[0] + ahead, this.spot);
    return Math.atan2(spot.tx, spot.tz) - turn;
  }

  private room(ahead: number): number {
    return (ahead > this.long - 0.1 ? HALF_WIDTH : this.track.half(this.track.floor[0] + ahead)) - SCOOTER.r;
  }

  step(dt: number, karts: readonly Kart[], count: number): void {
    const { cars, track, posts, strokes } = this;
    this.time += dt;
    const far = track.between(track.floor[0], karts[0]!.place.s);
    // Everything as new once the player is well away.
    if (this.used && (far < -60 || far > this.stop + 90)) this.reset();
    // Nobody looks at them from the far side of the lap.
    let near = false;
    for (let i = 0; i < count && !near; i++) near = Math.abs(track.between(track.floor[0] + this.long, karts[i]!.place.s)) < 330;
    if (!near) return;
    if (far > 0 && far < this.long) this.used = true;
    for (const post of posts) post.since += dt;
    strokes[0] += dt;
    strokes[1] += dt;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]!;
      c.since += dt;
      if (c.mode === 'wander') this.wander(dt, c, i);
      else this.follow(dt, c, i, karts[0]!, far);
      const room = this.room(c.ahead);
      if (Math.abs(c.lat) > room) {
        c.lat = Math.sign(c.lat) * room;
        if (c.vl * c.lat > 0) c.vl *= -0.6;
      }
      for (const post of posts) {
        const [da, dl] = [c.ahead - post.ahead, c.lat - post.lat];
        const d = Math.hypot(da, dl);
        const reach = SCOOTER.r + POST.r;
        if (d >= reach || d < 1e-4) continue;
        c.ahead += (da / d) * (reach - d);
        c.lat += (dl / d) * (reach - d);
        const into = -(c.va * da + c.vl * dl) / d;
        if (into <= 0) continue;
        c.va += (da / d) * (into * 1.3 + 3);
        c.vl += (dl / d) * (into * 1.3 + 3);
        // It looks for another way, or it would stay wedged between a mushroom and the rubber of the edge.
        const off = Math.atan2(dl, da) - c.turn;
        c.turn += MathUtils.clamp(off - TURN * Math.round(off / TURN), -0.08, 0.08);
        if (post.since > 0.4) post.since = 0;
      }
      for (let k = 0; k < i; k++) this.meet(c, cars[k]!);
    }
    for (const ball of this.marbles) this.roll(dt, ball);
    for (let i = 0; i < count; i++) this.drive(karts[i]!, i === 0);
  }

  /** From one thing to the next, and from rubber faster than it came. */
  private roll(dt: number, ball: Marble): void {
    const { long, posts, cars } = this;
    ball.since += dt;
    const fast = Math.hypot(ball.va, ball.vl) || 1;
    const calm = 1 + ((MARBLE.speed / fast) - 1) * (1 - Math.exp(-dt * 1.5));
    ball.va *= calm;
    ball.vl *= calm;
    ball.ahead += ball.va * dt;
    ball.lat += ball.vl * dt;
    const room = this.room(ball.ahead) + SCOOTER.r - MARBLE.r;
    if (Math.abs(ball.lat) > room) {
      ball.lat = Math.sign(ball.lat) * room;
      ball.vl = -Math.sign(ball.lat) * Math.abs(ball.vl);
    }
    if (ball.ahead < 12 || ball.ahead > long - 25) {
      ball.va = (ball.ahead < 12 ? 1 : -1) * Math.abs(ball.va);
      ball.ahead = MathUtils.clamp(ball.ahead, 12, long - 25);
    }
    const off = (ahead: number, lat: number, r: number, more: number): boolean => {
      const [da, dl] = [ball.ahead - ahead, ball.lat - lat];
      const d = Math.hypot(da, dl);
      if (d >= r + MARBLE.r || d < 1e-4) return false;
      const [na, nl] = [da / d, dl / d];
      ball.ahead = ahead + na * (r + MARBLE.r);
      ball.lat = lat + nl * (r + MARBLE.r);
      const into = Math.min(0, ball.va * na + ball.vl * nl);
      ball.va -= na * (2 * into - more);
      ball.vl -= nl * (2 * into - more);
      return true;
    };
    for (const post of posts) if (off(post.ahead, post.lat, POST.r, 5) && post.since > 0.4) post.since = 0;
    for (const car of cars) if (car.ahead < long) off(car.ahead, car.lat, SCOOTER.r, 1);
  }

  /** They wander; near the edge they turn back to the middle. */
  private wander(dt: number, c: Scooter, i: number): void {
    const { long } = this;
    let way = 0.9 * Math.sin(this.time * (0.5 + 0.07 * i) + i * 2.1) + 0.5 * Math.sin(this.time * 1.3 + i * 4);
    if (Math.abs(c.lat) > this.room(c.ahead) - 2.6 || c.ahead < 13 || c.ahead > long - 13) {
      const to = Math.atan2(-c.lat, long / 2 - c.ahead) - c.turn;
      way = 2.6 * Math.sign(Math.sin(to)) * Math.min(1, Math.abs(Math.sin(to)) * 2 + (Math.cos(to) < 0 ? 1 : 0));
    }
    c.spin *= Math.exp(-dt * 1.9);
    c.turn += (way * Math.min(1, c.since) + c.spin) * dt;
    // After a blow it slides, and then the motor takes hold again.
    const hold = 1 - Math.exp(-dt * (c.since < 1 ? 0.9 : 2.4));
    c.va += (Math.cos(c.turn) * SCOOTER.speed - c.va) * hold;
    c.vl += (Math.sin(c.turn) * SCOOTER.speed - c.vl) * hold;
    c.ahead += c.va * dt;
    c.lat += c.vl * dt;
    if (c.ahead < 11 || c.ahead > long - 11) {
      c.ahead = MathUtils.clamp(c.ahead, 11, long - 11);
      if (c.va * (c.ahead - long / 2) > 0) c.va *= -0.6;
    }
  }

  /** One that waits at the side until the player comes, pulls out, swings across in front, leaves the hall with everybody, and gives up where the street ends. */
  private follow(dt: number, c: Scooter, i: number, me: Kart, far: number): void {
    const k = (SCOOTER.racers as readonly number[]).indexOf(i);
    if (c.mode === 'wait' && far > c.ahead - 13 && far < c.ahead + 4 && me.speed > 3) {
      c.mode = 'race';
      this.news.joined++;
    }
    if (c.mode === 'race' && (c.ahead > this.stop - k * 4.5 || far < c.ahead - 45 || far > c.ahead + 40)) c.mode = 'rest';
    let [va, vl] = [0, 0];
    if (c.mode === 'race') {
      const slot = SCOOTER.slots[k]! + 2.5 * Math.sin(this.time * 0.7 + k * 2);
      va = MathUtils.clamp(me.speed + (far + slot - c.ahead) * 1.1, 2, 23);
      // To and fro over the line of the player: now and then that ends in a blow.
      const goal = MathUtils.clamp(me.place.lat + 3.3 * Math.sin(this.time * (0.95 + 0.12 * k) + k * 1.9), -this.room(c.ahead) + 0.3, this.room(c.ahead) - 0.3);
      vl = MathUtils.clamp((goal - c.lat) * 2, -6, 6);
    } else if (c.mode === 'rest') vl = MathUtils.clamp(((k % 2 ? 1 : -1) * this.room(c.ahead) - c.lat) * 2, -3, 3) * Math.min(1, Math.abs(c.va) / 3);
    const hold = 1 - Math.exp(-dt * (c.since < 0.7 ? 0.8 : 3.4));
    c.va += (va - c.va) * hold;
    c.vl += (vl - c.vl) * hold;
    c.ahead += c.va * dt;
    c.lat += c.vl * dt;
    if (c.ahead < 11) {
      c.ahead = 11;
      c.va = Math.abs(c.va) * 0.6;
    }
    c.spin *= Math.exp(-dt * 2.6);
    c.turn += c.spin * dt;
    if (c.mode === 'race' && c.since > 0.5) {
      const off = Math.atan2(c.vl, Math.max(2, c.va)) * 1.4 - c.turn;
      c.turn += (off - TURN * Math.round(off / TURN)) * (1 - Math.exp(-dt * 5));
    }
  }

  /** What the floor does to one kart. */
  private drive(kart: Kart, mine: boolean): void {
    const { track, cars, posts, letters, strokes, news, long } = this;
    const far = track.between(track.floor[0], kart.place.s);
    if (far < 0 || far > this.stop + 12) return;
    const { course } = kart;
    const { lat } = kart.place;
    if (far < long) {
      for (const post of posts) {
        const [dx, dz] = [kart.x - post.x, kart.z - post.z];
        const d = Math.hypot(dx, dz);
        const reach = POST.r + KART;
        if (d >= reach || d < 1e-4) continue;
        kart.bounce(dx / d, dz / d, reach - d, KICK);
        if (kart.speed < 5) {
          // Nose against the rubber without any speed: it turns away along the mushroom and rolls off, instead of sticking to it.
          const side = Math.sin(kart.course) * dz - Math.cos(kart.course) * dx > 0 ? 1 : -1;
          const along = Math.atan2(side * dz, -side * dx);
          const off = Math.atan2(Math.sin(along - kart.course), Math.cos(along - kart.course));
          kart.course += MathUtils.clamp(off, -0.05, 0.05);
          kart.speed = Math.max(kart.speed, 3);
        }
        if (post.since < 0.3) continue;
        post.since = 0;
        // Rubber gives back more than it gets.
        kart.boost = Math.max(kart.boost, POST.push);
        if (!mine) continue;
        news.posts++;
        this.score += SCORE.post;
      }
      if (mine) letters.forEach((letter, k) => {
        if (letter.lit || Math.abs(far - letter.ahead) > 1.2 || Math.abs(lat - letter.lat) > 1.9) return;
        letter.lit = true;
        news.letter = k;
        this.score += SCORE.letter;
        if (!letters.every((l) => l.lit)) return;
        news.jackpot = true;
        this.score += SCORE.jackpot;
        kart.boost = Math.max(kart.boost, 1.6);
      });
      // The arm lies aslant: who comes along the side meets it late.
      const gone = far - (long - FLIPPER.back + (FLIPPER.lat - Math.abs(lat)) * Math.tan(FLIPPER.rest));
      const side = lat < 0 ? 0 : 1;
      if (gone > -1.6 && gone < 1 && Math.abs(lat) > 1.9 && strokes[side] > 0.5) {
        strokes[side] = 0;
        kart.boost = Math.max(kart.boost, FLIPPER.push);
        if (mine) {
          news.flips++;
          this.score += SCORE.flip;
        }
      }
    }
    if (far < long) for (const ball of this.marbles) {
      if (Math.abs(ball.ahead - far) > 3) continue;
      const [x, z] = this.at(ball.ahead, ball.lat);
      const [dx, dz] = [kart.x - x, kart.z - z];
      const d = Math.hypot(dx, dz);
      if (d >= MARBLE.r + KART || d < 1e-4) continue;
      const { tx, tz } = this.spot;
      const [na, nl] = [(-dx * tx - dz * tz) / d, (dx * tz - dz * tx) / d];
      // It shoots away over the floor; the kart hardly feels it.
      const much = 7 + kart.speed * 0.8;
      ball.ahead += na * (MARBLE.r + KART - d);
      ball.lat += nl * (MARBLE.r + KART - d);
      ball.va = na * much;
      ball.vl = nl * much;
      kart.bounce(dx / d, dz / d, 0, 1.6);
      if (ball.since > 0.3 && mine) {
        news.posts++;
        this.score += SCORE.post;
      }
      ball.since = 0;
    }
    for (const c of cars) {
      if (Math.abs(c.ahead - far) > 4) continue;
      const [x, z] = this.at(c.ahead, c.lat);
      const [dx, dz] = [kart.x - x, kart.z - z];
      const d = Math.hypot(dx, dz);
      const reach = SCOOTER.r + KART;
      if (d >= reach || d < 1e-4) continue;
      const [nx, nz] = [dx / d, dz / d];
      const { tx, tz } = this.spot;
      const [na, nl] = [nx * tx + nz * tz, -nx * tz + nz * tx];
      const into = -(Math.sin(kart.course) * nx + Math.cos(kart.course) * nz) * kart.speed + c.va * na + c.vl * nl;
      // The car makes way, unless it stands against the rubber.
      const stuck = Math.abs(c.lat) > this.room(c.ahead) - 0.05 ? 0.5 : 0;
      c.ahead -= na * (reach - d) * (1 - stuck);
      c.lat -= nl * (reach - d) * (1 - stuck);
      // Between a mushroom and a car against the rubber one would be caught: that car rolls back, out of the way.
      if (stuck > 0 && kart.speed < 5) c.ahead = Math.max(11, c.ahead - 0.05);
      const fresh = c.since > 0.3;
      if (fresh || stuck > 0) kart.bounce(nx, nz, (reach - d) * stuck, fresh ? KICK : 0);
      if (into <= 0 || !fresh) continue;
      // It gets most of the blow as well: it is the one that flies.
      const much = Math.min(19, 2.5 + into * 0.95);
      const along = c.mode === 'race' ? c.va : 0;
      c.va = along - na * much * (along > 0 ? 0.6 : 1);
      c.vl = -nl * much;
      c.spin = (nl >= 0 ? 1 : -1) * Math.min(7, 1.5 + into * 0.5);
      c.since = 0;
      if (!mine) continue;
      news.cars++;
      this.score += SCORE.car;
    }
    // A mushroom and a car at the same moment, and slowly: even then the nose stays ahead.
    const turned = Math.atan2(Math.sin(kart.course - course), Math.cos(kart.course - course));
    kart.course = course + MathUtils.clamp(turned, -0.6, 0.6);
  }

  private meet(a: Scooter, b: Scooter): void {
    const [da, dl] = [b.ahead - a.ahead, b.lat - a.lat];
    const d = Math.hypot(da, dl);
    if (d >= SCOOTER.r * 2 || d < 1e-4) return;
    const [na, nl, half] = [da / d, dl / d, (SCOOTER.r * 2 - d) / 2];
    a.ahead -= na * half;
    a.lat -= nl * half;
    b.ahead += na * half;
    b.lat += nl * half;
    const into = (a.va - b.va) * na + (a.vl - b.vl) * nl;
    if (into <= 0) return;
    a.va -= na * into * 1.1;
    a.vl -= nl * into * 1.1;
    b.va += na * into * 1.1;
    b.vl += nl * into * 1.1;
    a.spin += into * 0.5;
    b.spin -= into * 0.5;
    a.since = b.since = Math.min(a.since, 0.4);
  }
}
