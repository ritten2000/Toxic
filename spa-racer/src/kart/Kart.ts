import { MathUtils, Matrix4 } from 'three';
import { roughness, unevenness } from './KartRough.ts';
import { GRIP, KartTrack, type KartPlace, type KartSpot } from './KartTrack.ts';

const G = 9.81;
const lie = new Matrix4();

/** How the kart drives. Metres, seconds and kilograms cancel out: everything is an acceleration. */
export const KART = {
  launch: 6.4,
  /** Power per kilogram, W, and the drag that ends the acceleration at about 100 km/h. */
  power: 67,
  roll: 0.35,
  air: 0.0029,
  brake: 8.2,
  /** Tightest bend the front wheels allow, 1/m, and how far full lock may ask for more than the grip gives. */
  lock: 0.36,
  over: 1.35,
  boost: 4.4,
  /** Extra pull right behind another kart, at 15 m/s. */
  tow: 0.75,
  /** Room between the middle of a kart and its side. */
  half: 0.71,
} as const;

/** Sliding: from this speed, with this much steering, and what the slide earns. */
export const DRIFT = {
  speed: 7,
  steer: 0.42,
  /** Seconds of sliding for the small and the large push, and how long each push lasts. */
  levels: [0.65, 1.35],
  push: [0.7, 1.25],
} as const;

/** The climb out of the mine carries everybody: at least this fast, faster for every push plate; a backflip needs hardly more than the jump itself. */
export const LAUNCH = {
  speed: 19.5,
  plate: 2,
  most: 25.5,
  flip: 17,
  /** Seconds that a backflip takes with all the time in the world and at its quickest, the metres before the lip where one can already ask for it, and the push for landing it. */
  turn: 1.15,
  quick: 0.58,
  early: 13,
  push: 1.6,
  /** The springs under the ramp on the clay: what they add to the climb, m/s. */
  spring: 2.2,
} as const;

const AHEAD = KartTrack.createSpot();

/** Seconds of push from a pool of caramel. */
const SYRUP = 0.95;

/** Seconds of push for whoever comes over the ridge of the roof in Bruges. */
const RIDGE = 0.7;

/** The looping: everybody gets this fast on the belt before it, and loses this share of the speed that the climb would cost. */
export const RING = { speed: 25.5, belt: 42, share: 0.72 } as const;

/** The roll over the lake: the speed that the belt before it gives, how long that is, and the least that keeps a kart on the road. */
export const TWIST = { speed: 22, belt: 26, least: 18.5 } as const;

export interface KartInput {
  /** -1..1, right is positive. */
  steer: number;
  throttle: number;
  brake: number;
  /** Kicks the tail out without the brake: the space bar. */
  slide: boolean;
  /** Asks for a backflip, apart from the brake. */
  flip: boolean;
}

/**
 * One kart. It moves along its course; the body may point more to the inside than it moves, which is a slide. This keeps
 * a slide steerable with a thumb or a tilted phone, while speed, grip, climbs and drops still decide how a corner goes.
 */
export class Kart {
  readonly place: KartPlace = { s: 0, lat: 0 };
  readonly spot: KartSpot = KartTrack.createSpot();
  /** Strength of the motor: 1 for the player. */
  motor = 1;
  x = 0;
  y = 0;
  z = 0;
  speed = 0;
  /** Direction of travel; 0 is +Z and it turns towards +X, which is left. */
  course = 0;
  /** How far the nose points to the right of the course, radians. */
  slip = 0;
  /** How hard the tyres scrub, 0..1: what one hears of them, and what they leave on the road. */
  screech = 0;
  /** Smoothed bend of the path, 1/m, right is positive. */
  bend = 0;
  steer = 0;
  throttle = 0;
  brake = 0;
  rise = 0;
  airborne = false;
  /** Weight on the wheels: 1 at rest, more in a dip, less over a crest. */
  load = 1;
  /** 0, or the side of the slide. */
  sliding = 0;
  slideTime = 0;
  /** Seconds of push left. */
  boost = 0;
  /** Seconds that the tyres are still on water. */
  slick = 0;
  /** Seconds that water still flies from the tyres. */
  spray = 0;
  /** Something soft threw it back since this was last read. */
  sprung = false;
  /** Braking by the help of the player, m/s², used up by the next step. */
  drag = 0;
  /** Bend that the help of the player adds, 1/m, used up by the next step. */
  guide = 0;
  /** Push plates hit on the way up. */
  plates = 0;
  private pushed = 0;
  /** Seconds in the air, and into the backflip; 0 is no backflip. */
  flight = 0;
  flip = 0;
  /** Seconds that this backflip takes: as long as there is air under the kart. */
  turn: number = LAUNCH.turn;
  /** Asked for on the ramp: it begins by itself once the wheels are off the ground. */
  eager = false;
  /** Seconds until the wheels touch the ground again. */
  private left = 0;
  /** In the looping or the roll, where the road carries the kart round. */
  looping = false;
  /** A backflip has been landed since it was last read. */
  landed = false;
  /** Set by the race: how much of the slipstream of another kart it gets, 0..1. */
  tow = 0;
  /** Hardest blow since it was last read, m/s. */
  bump = 0;
  /** Speed of the last landing since it was last read, m/s. */
  landing = 0;
  /** Driven by somebody elsewhere who is not heard of any more. */
  absent = false;
  /** Metres driven since the start, along the track. */
  progress = 0;
  readonly track: KartTrack;
  private letGo = 0;
  /** The brake was already on, or the slide button already down. */
  private held = false;
  /** Seconds in which a tap still counts: the thumb on the brake may be a little ahead of the steering. */
  private tap = 0;

  constructor(track: KartTrack) {
    this.track = track;
  }

  get yaw(): number {
    return this.course - this.slip;
  }

  /** Step of the push that the slide has earned so far: 0, 1 or 2. */
  get level(): number {
    return this.slideTime >= DRIFT.levels[1] ? 2 : this.slideTime >= DRIFT.levels[0] ? 1 : 0;
  }

  reset(s: number, lat: number, speed = 0): void {
    const { place, spot } = this;
    place.s = this.track.wrap(s);
    place.lat = lat;
    this.track.sample(s, spot);
    this.x = spot.x - spot.tz * lat;
    this.z = spot.z + spot.tx * lat;
    this.y = spot.y + spot.bank * lat;
    this.course = Math.atan2(spot.tx, spot.tz);
    this.speed = speed;
    this.slip = this.screech = this.bend = this.steer = this.throttle = this.brake = this.sliding = this.slideTime = this.boost = this.bump = this.landing = this.tow = this.guide = this.plates = this.flight = this.flip = this.slick = this.spray = 0;
    this.landed = this.looping = this.sprung = this.eager = this.absent = false;
    this.left = 0;
    this.rise = spot.slope * speed;
    this.airborne = false;
    this.load = 1;
  }

  /** Puts it where somebody elsewhere drives it: `s` along the track, `high` metres above the road and `turn` away from its direction. */
  mirror(s: number, lat: number, high: number, turn: number, how: { readonly slip: number; readonly speed: number; readonly bend: number; readonly steer: number; readonly brake: number; readonly flip: number; readonly air: number }, progress: number): void {
    const { track, place, spot } = this;
    place.s = track.wrap(s);
    place.lat = lat;
    track.sample(place.s, spot);
    this.airborne = how.air > 0;
    this.looping = !this.airborne && track.round(place.s);
    if (this.looping) {
      track.frame(place.s, lat, 0, lie);
      [this.x, this.y, this.z] = [lie.elements[12], lie.elements[13], lie.elements[14]];
    } else {
      this.x = spot.x - spot.tz * lat;
      this.z = spot.z + spot.tx * lat;
      this.y = spot.y + spot.bank * lat + high;
    }
    this.course = Math.atan2(spot.tx, spot.tz) + turn;
    this.slip = how.slip;
    this.speed = how.speed;
    this.bend = how.bend;
    this.steer = how.steer;
    this.brake = how.brake;
    this.turn = 1;
    this.flip = how.flip;
    this.progress = progress;
  }

  /** Grip at this moment, as the tightest bend it allows. A leaning road carries part of it. */
  private limit(): number {
    return (G * (GRIP * MathUtils.clamp(this.load, 0.15, 1.6) * (1 - 0.42 * Math.min(1, this.slick * 3)) + 0.9 * Math.abs(this.spot.bank))) / Math.max(9, this.speed * this.speed);
  }

  /** The bend that full lock asks for at this speed; pilots use it to steer to a line. */
  reach(): number {
    return Math.min(KART.lock, KART.over * this.limit());
  }

  step(dt: number, input: KartInput): void {
    const { track, place, spot } = this;
    this.steer += (MathUtils.clamp(input.steer, -1, 1) - this.steer) * (1 - Math.exp(-dt / 0.045));
    this.throttle = input.throttle;
    this.brake = input.brake;
    this.boost = Math.max(0, this.boost - dt);
    this.slick = Math.max(0, this.slick - dt);
    this.spray = Math.max(0, this.spray - dt);
    const v = this.speed;

    if (this.airborne) {
      this.screech = 0;
      this.fly(dt, input);
    } else {
      if (!this.onRamp) this.eager = false;
      else if (input.flip || input.slide) this.eager = true;
      this.slide(dt, input);
      const limit = this.limit();
      let bend: number;
      let nose: number;
      let scrub: number;
      if (this.sliding !== 0) {
        const inward = MathUtils.clamp(this.steer * this.sliding, 0, 1);
        bend = this.sliding * Math.min(KART.lock, limit * MathUtils.lerp(0.42, 1.14, inward));
        nose = this.sliding * MathUtils.lerp(0.28, 0.6, inward);
        // The tail helps to turn in, and costs speed for it.
        scrub = 1.2 + 2.6 * inward;
      } else {
        const want = this.steer * this.reach() + this.guide;
        bend = MathUtils.clamp(want, -limit, limit);
        const excess = Math.max(0, Math.abs(want) / limit - 1);
        // Wheels turned further than they can hold are a brake: that alone gets a kart round.
        scrub = excess * 9 + 1.1 * (bend / limit) ** 2 * Math.min(1, v / 8);
        // Close to the edge the tail already steps out a little.
        nose = (0.075 * (bend / limit) + 0.13 * Math.sign(bend) * this.screech * Math.min(1, Math.abs(bend / limit))) * Math.min(1, v / 8);
      }
      this.scrape(dt, limit);
      // On water the tail swims.
      nose += 0.5 * Math.min(0.4, this.slick) * Math.sin(this.slick * 13);
      this.bend += (bend - this.bend) * (1 - Math.exp(-dt / 0.055));
      this.slip += (nose - this.slip) * (1 - Math.exp(-dt / (this.sliding !== 0 ? 0.13 : 0.17)));
      this.course -= this.bend * v * dt;
      // Cobbles tug at the wheels, now to one side and then to the other.
      const rough = roughness(track, place.s);
      if (rough > 0) this.course += rough * 0.05 * unevenness(place.s, place.lat) * Math.min(1, v / 12) * dt;

      let a = 0;
      // A pressed brake switches the motor off, except in a slide: there the right foot stays down.
      const drive = this.sliding !== 0 ? Math.max(input.throttle, 0) : input.throttle * (1 - input.brake) * (this.drag > 0 ? 0.2 : 1);
      a += drive * Math.min(KART.launch, (KART.power * this.motor) / Math.max(1, v)) * Math.min(1, this.load);
      if (this.boost > 0) a += KART.boost * Math.min(1, this.boost / 0.25);
      a += KART.tow * this.tow * (v / 15) ** 2;
      const against = KART.roll + KART.air * v * v + scrub + this.drag + input.brake * KART.brake * (this.sliding !== 0 ? 0.35 : 1) * Math.min(1.2, this.load);
      this.drag = 0;
      const along = Math.sin(this.course) * spot.tx + Math.cos(this.course) * spot.tz;
      a -= G * spot.slope * along;
      this.speed = v + a * dt;
      // Friction stops a kart but never pushes it back.
      this.speed = Math.max(0, this.speed - against * dt);
      this.launch(dt);
    }
    this.guide = 0;
    this.looping = !this.airborne && track.round(place.s);
    if (this.looping) {
      this.ride(dt);
      return;
    }
    this.x += Math.sin(this.course) * this.speed * dt;
    this.z += Math.cos(this.course) * this.speed * dt;
    const before = place.s;
    track.follow(this.x, this.z, place);
    this.progress += track.between(before, place.s);
    track.sample(place.s, spot);
    this.walls();
    this.floor(dt);
  }

  /** The tyres begin to sing just before they let go, under a hard brake, and when all the power comes at once. */
  private scrape(dt: number, limit: number): void {
    const { speed } = this;
    const turn = MathUtils.smoothstep(Math.abs(this.steer * this.reach()) / limit, 0.72, 1.3) * MathUtils.smoothstep(speed, 5, 11);
    const stop = this.brake > 0.5 && speed > 4 ? 0.7 : 0;
    const spin = this.throttle > 0.8 && speed < 5 && speed > 0.2 ? 0.75 : 0;
    const want = this.sliding !== 0 ? 1 : Math.max(turn * 0.85, stop, spin);
    this.screech += (want - this.screech) * (1 - Math.exp(-dt / (want > this.screech ? 0.05 : 0.14)));
  }

  /** Round the looping and through the roll: the way along the road and across it count, and the road tells where in the world that is. */
  private ride(dt: number): void {
    const { track, place, spot } = this;
    const off = this.course - Math.atan2(spot.tx, spot.tz);
    const ahead = Math.cos(off) * this.speed * dt;
    const i = Math.floor(place.s / track.spacing) % track.count;
    const least = track.within(track.roll, place.s) || track.within(track.flip, place.s) ? TWIST.least : Math.sqrt(Math.max(0, RING.speed ** 2 - 2 * G * RING.share * spot.y)) - 1;
    this.speed = Math.max(this.speed - G * RING.share * Math.sin(track.pitch[i]!) * Math.cos(track.aside[i]!) * dt, least);
    place.lat -= Math.sin(off) * this.speed * dt;
    place.s = track.wrap(place.s + ahead);
    this.progress += ahead;
    track.sample(place.s, spot);
    this.stopSlide();
    this.walls();
    // Along the edge it is no slower: there is no stopping upside down.
    this.speed = Math.max(this.speed, least);
    track.frame(place.s, place.lat, 0, lie);
    [this.x, this.y, this.z] = [lie.elements[12], lie.elements[13], lie.elements[14]];
    this.rise = 0;
    this.load += (1.4 - this.load) * (1 - Math.exp(-dt / 0.1));
  }

  /** The belt in the climb pulls every kart up, and out through the roof. */
  private launch(dt: number): void {
    const { track, place } = this;
    if (track.within([track.loop[0] - RING.belt, track.loop[0]], place.s)) {
      if (this.speed < RING.speed) this.speed = Math.min(RING.speed, this.speed + 18 * dt);
      return;
    }
    if (track.within([track.roll[0] - TWIST.belt, track.roll[0]], place.s) || track.within([track.flip[0] - TWIST.belt, track.flip[0]], place.s)) {
      if (this.speed < TWIST.speed) this.speed = Math.min(TWIST.speed, this.speed + 12 * dt);
      return;
    }
    for (const [s, lat] of track.syrup) if (Math.abs(track.between(s, place.s)) < 1.7 && Math.abs(lat - place.lat) < 1.7) this.boost = Math.max(this.boost, SYRUP);
    if (this.speed > 8 && Math.abs(track.between(track.roof, place.s)) < 0.8) this.boost = Math.max(this.boost, RIDGE);
    if (!track.within([track.climb[0], track.air[0]], place.s)) {
      this.plates = this.pushed = 0;
      return;
    }
    for (let i = 0; i < track.plates.length; i++) {
      const [s, lat] = track.plates[i]!;
      if ((this.pushed >> i) & 1 || Math.abs(track.between(s, place.s)) > 1.6 || Math.abs(lat - place.lat) > 1.6) continue;
      this.pushed |= 1 << i;
      this.plates++;
    }
    const goal = Math.min(LAUNCH.most, LAUNCH.speed + LAUNCH.plate * this.plates);
    if (this.speed < goal) this.speed = Math.min(goal, this.speed + 26 * dt);
    else this.speed = Math.max(goal, this.speed - 9 * dt);
  }

  /** A tap on the brake or the space bar in the big jump turns the kart over backwards, when it is fast enough. */
  private fly(dt: number, input: KartInput): void {
    const kick = input.brake > 0.25 || input.slide;
    this.flight += dt;
    // Leaning over steers a little, also without wheels on the ground.
    this.course -= this.steer * 0.5 * dt;
    if (this.flip > 0) this.flip += dt;
    else {
      this.left = this.fall();
      if ((this.eager || input.flip || (kick && !this.held)) && this.canFlip) {
        this.flip = dt;
        this.turn = MathUtils.clamp(this.left * 0.95, LAUNCH.quick, LAUNCH.turn);
        this.eager = false;
      }
    }
    this.held = kick;
  }

  get canFlip(): boolean {
    const { track, place: { s } } = this;
    return this.airborne && this.left > LAUNCH.quick && ((this.speed > LAUNCH.flip && track.within(track.air, s)) || track.within([track.hoop - 6, track.hoop + 45], s));
  }

  /** On the last metres before one of the two big jumps. */
  get onRamp(): boolean {
    const { track, place: { s } } = this;
    return !this.airborne && (track.within([track.air[0] - LAUNCH.early, track.air[0] + 2], s) || track.within([track.hoop - LAUNCH.early - 3, track.hoop + 1], s));
  }

  /** Seconds until this flight meets the road again. */
  private fall(): number {
    for (let t = 0.1; t < 1.5; t += 0.1) {
      const { y } = this.track.sample(this.place.s + this.speed * t, AHEAD);
      if (this.y + this.rise * t - (G / 2) * t * t < y) return t;
    }
    return 1.5;
  }

  private slide(dt: number, input: KartInput): void {
    const inward = this.steer * this.sliding;
    const kick = input.brake > 0.25 || input.slide;
    // Only a fresh tap in the corner throws the tail out; braking on the way in just brakes.
    this.tap = kick && !this.held ? 0.22 : Math.max(0, this.tap - dt);
    this.held = kick;
    if (this.sliding === 0) {
      if (this.tap > 0 && Math.abs(this.steer) > DRIFT.steer && this.speed > DRIFT.speed) {
        this.sliding = Math.sign(this.steer);
        this.slideTime = this.letGo = 0;
      }
      return;
    }
    // Straightening up for a moment ends the slide; a short correction does not.
    this.letGo = inward < 0.14 ? this.letGo + dt : 0;
    if (this.letGo > 0.13 || this.speed < DRIFT.speed * 0.72) {
      const { level } = this;
      if (level > 0) this.boost = Math.max(this.boost, DRIFT.push[level - 1]!);
      this.stopSlide();
      return;
    }
    if (input.throttle > 0.3) this.slideTime += dt * MathUtils.clamp(this.speed / 11, 0.5, 1.15);
  }

  /** Something soft at (-nx, -nz) from here throws it back; `deep` is how far the kart was in it. */
  bounce(nx: number, nz: number, deep: number, most = Infinity): void {
    this.x += nx * deep;
    this.z += nz * deep;
    const [vx, vz] = [Math.sin(this.course) * this.speed, Math.cos(this.course) * this.speed];
    const into = -(vx * nx + vz * nz);
    if (into <= 0) return;
    const before = this.speed;
    // Back out sideways, but hardly slower: it is only paper and sauce.
    const back = Math.min(into * 1.5, into + 2.5, most);
    shove(this, vx + nx * back, vz + nz * back);
    this.speed = Math.max(this.speed, before * 0.86);
    this.sprung = true;
  }

  private stopSlide(): void {
    this.sliding = this.slideTime = this.letGo = 0;
  }

  /** Plastic barriers: they take the speed towards them and turn the kart along the track. */
  private walls(): void {
    const { place, spot } = this;
    const room = this.track.half(place.s) - KART.half - 0.45 * Math.abs(Math.sin(this.slip));
    const ahead = Math.atan2(spot.tx, spot.tz);
    let off = Math.atan2(Math.sin(this.course - ahead), Math.cos(this.course - ahead));
    if (Math.abs(place.lat) > room) {
      const side = Math.sign(place.lat);
      const push = place.lat - side * room;
      this.x += spot.tz * push;
      this.z -= spot.tx * push;
      place.lat = side * room;
      // Course grows to the left, so moving right makes `off` negative.
      const into = -Math.sin(off) * side * this.speed;
      if (into > 0) {
        const along = Math.cos(off) * this.speed;
        this.bump = Math.max(this.bump, into);
        this.speed = Math.max(0, along - 0.2 * into);
        off = Math.atan2(0.3 * into * side, Math.max(1.5, this.speed));
        this.course = ahead + off;
        this.bend *= 0.3;
        if (into > 1.6) this.stopSlide();
        return;
      }
    }
    // Nobody turns round on a track this narrow.
    if (Math.abs(off) > 1.15) this.course = ahead + Math.sign(off) * 1.15;
  }

  /** The kart follows the floor until that drops away faster than it can fall. */
  private floor(dt: number): void {
    const { spot } = this;
    const along = Math.sin(this.course) * spot.tx + Math.cos(this.course) * spot.tz;
    const aside = -Math.sin(this.course) * spot.tz + Math.cos(this.course) * spot.tx;
    // On the drawbridge the floor itself moves.
    const lift = this.track.bridge.under(this.place.s, this.place.lat, this.y - spot.y);
    const climb = ((spot.slope + lift.tilt) * along + spot.bank * aside) * this.speed;
    const ground = spot.y + spot.bank * this.place.lat + lift.up;
    const fall = this.rise - G * dt;
    this.y += (this.airborne ? fall : climb) * dt;
    if (this.airborne) {
      this.rise = fall;
      this.load = 0;
      if (this.y > ground) return;
      this.landing = Math.max(this.landing, climb - fall);
      this.airborne = false;
      // Four tyres that have to get up to speed again.
      this.screech = Math.min(1, this.landing / 3);
      this.load = 1;
      if (this.flip > this.turn * 0.85) {
        this.landed = true;
        this.boost = Math.max(this.boost, LAUNCH.push);
      }
      this.flip = this.flight = 0;
      // The belt before a road that turns over holds on to a kart, however fast it comes over the crest.
    } else if (climb < fall - 0.003 && this.speed > 6 && !this.track.within([this.track.flip[0] - 30, this.track.flip[0]], this.place.s)) {
      this.airborne = true;
      this.rise = fall + (this.track.within([this.track.hoop - 6, this.track.hoop + 1], this.place.s) ? LAUNCH.spring : 0);
      this.left = this.flight = 0;
      this.y = Math.max(this.y, ground);
      return;
    }
    // On cobbles the tyres hop, so the grip comes and goes.
    const hop = 0.1 * roughness(this.track, this.place.s) * unevenness(this.place.s, this.place.lat);
    this.load += (MathUtils.clamp(1 + hop + (climb - this.rise) / dt / G, 0, 2) - this.load) * (1 - Math.exp(-dt / 0.05));
    this.rise = climb;
    this.y = ground;
  }
}

/** Two karts that touch push each other aside. */
export function collide(a: Kart, b: Kart): void {
  if (a.looping || b.looping) {
    if (!a.looping || !b.looping) return;
    // Side by side on a road that turns over: only across it.
    const across = b.place.lat - a.place.lat;
    if (Math.abs(a.track.between(a.place.s, b.place.s)) > 1.5 || Math.abs(across) > 1.4) return;
    const push = ((1.4 - Math.abs(across)) / 2) * (Math.sign(across) || 1);
    a.place.lat -= push * 0.2;
    b.place.lat += push * 0.2;
    return;
  }
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz);
  const near = 1.5;
  if (d >= near || d < 1e-4 || Math.abs(a.y - b.y) > 1.2) return;
  const nx = dx / d;
  const nz = dz / d;
  const push = (near - d) / 2;
  a.x -= nx * push;
  a.z -= nz * push;
  b.x += nx * push;
  b.z += nz * push;
  const va = [Math.sin(a.course) * a.speed, Math.cos(a.course) * a.speed] as const;
  const vb = [Math.sin(b.course) * b.speed, Math.cos(b.course) * b.speed] as const;
  const closing = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz;
  if (closing <= 0) return;
  const j = closing * 0.62;
  shove(a, va[0] - nx * j, va[1] - nz * j);
  shove(b, vb[0] + nx * j, vb[1] + nz * j);
  a.bump = Math.max(a.bump, closing * 0.7);
  b.bump = Math.max(b.bump, closing * 0.7);
}

function shove(k: Kart, vx: number, vz: number): void {
  const fx = Math.sin(k.course);
  const fz = Math.cos(k.course);
  // A kart does not roll sideways or backwards: part of the blow is lost in the tyres.
  const forward = Math.max(0, vx * fx + vz * fz);
  const left = (vx * fz - vz * fx) * 0.7;
  k.speed = Math.hypot(forward, left);
  if (k.speed > 0.5) k.course += Math.atan2(left, Math.max(forward, 2));
}
