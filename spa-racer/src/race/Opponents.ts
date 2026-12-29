import { MathUtils } from 'three';
import { LIVERIES, LIVERY_IDS, type LiveryId } from '../cars/Liveries.ts';
import { SpeedProfile } from '../controls/InputManager.ts';
import { worldNoise } from '../core/Noise.ts';
import type { TrackCondition } from '../physics/TrackSurface.ts';
import { TYRE_LIFE_LAPS, COMPOUNDS, bestCompound, compoundGrip, lineWetness, tooWetForDrs, wearGrip, type CompoundId, roadGrip } from '../physics/Tyres.ts';
import { CAR, FULL_TUNE, type CarTune, type VehiclePhysics } from '../physics/VehiclePhysics.ts';
import { BOX_LAT, DRS_ZONES, PIT_LANE, SpaSpline, boxLine, pitBox } from '../track/SpaSpline.ts';

export type Level = 'relaxed' | 'fast' | 'pro';

/** How hard the opponents push: 1 uses all the grip the speed profile allows. */
export const LEVELS: Readonly<Record<Level, { readonly label: string; readonly pace: number }>> = {
  relaxed: { label: 'Relaxed', pace: 0.86 },
  fast: { label: 'Fast', pace: 0.93 },
  pro: { label: 'Pro', pace: 0.99 },
};

/** Behaviour of the field: the values to tune first. */
export const AI = {
  /** Difference in pace between the best and the slowest opponent. */
  spread: 0.035,
  /** Pace drifting up and down during a race, driven by noise. */
  drift: 0.012,
  /** Speed lost at the worst moment of a mistake. */
  mistake: 0.09,
  /** Noise level above which a driver starts to make a mistake, dry and wet. Lower means more mistakes. */
  mistakeDry: 0.6,
  mistakeWet: 0.42,
  /** Wear at which a driver comes in for tyres. */
  pitWear: 0.7,
  /** Sideways speed while changing lines, m/s. */
  sidestep: 3.4,
  /** Free space kept to the car next to it, centre to centre, metres. */
  berth: 2.45,
} as const;

/** Car outline used for contact, metres. */
const LENGTH = 5.3;
const WIDTH = 1.95;
/** Overlapping cars move apart by at most this much per step, so nobody ever jumps. */
const SETTLE = 0.16;
export const PIT_SPEED = 79 / 3.6;
const G = 9.81;
const HALF_RHO = 0.6125;

/** What the race needs to know of any car, driven or simulated. */
export interface Racer {
  s: number;
  lat: number;
  /** Speed along the track, m/s. */
  v: number;
  /** Metres driven since the start line; negative on the grid. */
  total: number;
  pitting: boolean;
}

/** Somebody real whose driving an opponent takes over. */
export interface KnownDriver {
  readonly name: string;
  readonly pace: number;
}

export class Opponent implements Racer {
  readonly livery: LiveryId;
  readonly index: number;
  readonly pace: number;
  s = 0;
  lat = 0;
  v = 0;
  total = 0;
  pitting = false;
  /** Position one physics step ago, for smooth drawing. */
  prevS = 0;
  prevLat = 0;
  /** Heading relative to the road, radians. */
  yaw = 0;
  prevYaw = 0;
  compound: CompoundId = 'medium';
  wear = 0;
  stops = 0;
  tow = 0;
  braking = false;
  /** The flap of the rear wing is open. */
  drs = false;
  /** Sideways distance from the racing line, eased. */
  offset = 0;
  /** Side taken to pass the car ahead: -1 left, 1 right, 0 none. */
  passing = 0;
  /** Seconds left of the stop, and how long it takes in all. */
  boxTime = 0;
  boxFull = 1;
  boxed = false;
  reaction = 0;
  /** Sideways position to keep, metres from the middle; NaN to drive as the driver likes. */
  lane = NaN;

  readonly name: string;

  constructor(livery: LiveryId, index: number, pace: number, name = LIVERIES[livery].name) {
    this.name = name;
    this.livery = livery;
    this.index = index;
    this.pace = pace;
  }
}

export interface Contact {
  strength: number;
}

/**
 * Opponents move in track space: distance along the lap and offset from the centre line. They follow the same
 * grip-limited speed profile, engine, drag, tyres and weather as the player's car, at a fraction of its cost.
 */
export class Field {
  /** The cars on track, in the order of their index. */
  readonly cars: Opponent[] = [];
  /** Everyone who started, also those knocked out. */
  readonly all: Opponent[] = [];
  readonly profile: SpeedProfile;
  /** Laps in the race, so nobody pits for nothing at the end. */
  laps = 5;
  /** What everyone drives, compared with the full car, and its size. */
  tune: Readonly<CarTune> = FULL_TUNE;
  size = 1;
  /** Opponents open their DRS only close behind another car, so that one can be passed on a straight. */
  drsToFollow = true;
  /** Stops every driver has to make. */
  minStops = 0;
  private readonly spline: SpaSpline;
  private readonly frame = SpaSpline.createFrame();
  private solved = 1;
  private clock = 0;
  private running = false;
  private started = 0;

  constructor(spline: SpaSpline) {
    this.spline = spline;
    this.profile = new SpeedProfile(spline);
  }

  build(liveries: readonly LiveryId[], pace: number, friends: readonly KnownDriver[] = []): void {
    this.clear();
    this.solved = 0;
    liveries.forEach((livery, i) => {
      const rank = liveries.length > 1 ? i / (liveries.length - 1) : 0;
      const friend = friends[i];
      this.cars.push(new Opponent(livery, i, friend?.pace ?? pace + AI.spread * (0.5 - rank), friend?.name));
    });
    this.all.push(...this.cars);
  }

  clear(): void {
    this.cars.length = this.all.length = 0;
  }

  /** Takes a car off the track or brings it back. */
  setPresent(car: Opponent, present: boolean): void {
    const at = this.cars.indexOf(car);
    if ((at >= 0) === present) return;
    if (present) {
      this.cars.push(car);
      this.cars.sort((a, b) => a.index - b.index);
    } else this.cars.splice(at, 1);
  }

  /** Puts a car at rest on the grid or in motion on track. */
  place(car: Opponent, s: number, lat: number, v = 0): void {
    car.s = car.prevS = this.spline.wrap(s);
    car.lat = car.prevLat = lat;
    car.v = v;
    car.total = s;
    car.yaw = car.prevYaw = car.offset = car.passing = car.tow = car.wear = car.stops = car.boxTime = 0;
    car.pitting = car.boxed = car.braking = car.drs = false;
    car.offset = lat - this.spline.sample(s, this.frame).racingLine;
    car.lane = NaN;
    car.reaction = 0.16 + 0.3 * worldNoise.hash(car.index * 7 + 3);
  }

  /** The cars stand still until this is called. */
  release(): void {
    this.running = true;
    this.started = this.clock;
  }

  stop(): void {
    this.running = false;
  }

  private prepare(condition: TrackCondition): number {
    const wet = lineWetness(condition.wetness, condition.dryLine);
    const grip = this.tune.grip * roadGrip(wet) * Math.max(compoundGrip('wet', wet), compoundGrip('medium', wet));
    if (Math.abs(grip - this.solved) > 0.02) {
      this.solved = grip;
      this.profile.solve(grip, this.tune.downforce);
    }
    return wet;
  }

  step(dt: number, condition: TrackCondition, player: Racer | null): void {
    this.clock += dt;
    const wet = this.prepare(condition);
    for (const car of this.cars) {
      car.prevS = car.s;
      car.prevLat = car.lat;
      car.prevYaw = car.yaw;
      if (this.running && this.clock - this.started > car.reaction) this.drive(car, dt, wet, condition, player);
    }
    this.separate();
    for (const car of this.cars) {
      const moved = this.spline.delta(car.prevS, car.s);
      car.total += moved;
      const angle = car.v > 4 ? -Math.atan2((car.lat - car.prevLat) / dt, car.v) : 0;
      car.yaw += (MathUtils.clamp(angle, -0.35, 0.35) - car.yaw) * (1 - Math.exp(-dt * 9));
    }
  }

  private drive(car: Opponent, dt: number, wet: number, condition: TrackCondition, player: Racer | null): void {
    const f = this.spline.sample(car.s, this.frame);
    const edge = f.halfWidth - 1.15;

    // Tyres and form decide how much of the ideal speed this driver reaches right now.
    const grip = this.tune.grip * roadGrip(wet) * compoundGrip(car.compound, wet) * wearGrip(car.wear);
    const form = AI.drift * worldNoise.fbm2(this.clock * 0.021, car.index * 13.7, 2);
    const slip = worldNoise.simplex2(this.clock * 0.09, car.index * 29.3 + 50);
    const limit = MathUtils.lerp(AI.mistakeDry, AI.mistakeWet, wet);
    const mistake = MathUtils.smoothstep(slip, limit, limit + 0.25);
    const wide = Math.max(0, Math.abs(car.offset) - 0.6);
    const factor = (car.pace + form) * Math.sqrt(grip / this.solved) * (1 - AI.mistake * mistake) * (1 - 0.007 * wide);
    let target = this.profile.at(car.s + car.v * 0.02) * factor;

    // Look for the nearest car ahead in this lane, and for a tow.
    let gap = Infinity;
    let blocker: Racer | null = null;
    let following = false;
    let tow = 0;
    for (let i = -1; i < this.cars.length; i++) {
      const other: Racer | null = i < 0 ? player : this.cars[i]!;
      if (!other || other === car || other.pitting !== car.pitting) continue;
      const ds = this.spline.delta(car.s, other.s);
      if (ds <= 0 || ds > 60) continue;
      following = true;
      const side = Math.abs(other.lat - car.lat);
      tow = Math.max(tow, slipstream(ds, side, car.v));
      if (side < WIDTH + 0.25 && ds < gap) {
        gap = ds;
        blocker = other;
      }
    }
    car.tow += (tow - car.tow) * (1 - Math.exp(-dt * 4));

    let line = 0.3 * worldNoise.simplex2(this.clock * 0.05, car.index * 5.1 + 9) + Math.sign(f.racingLine) * -1.3 * mistake;
    if (!Number.isNaN(car.lane)) line = car.lane - f.racingLine;
    else if (blocker) {
      const closing = car.v - blocker.v;
      const near = gap < LENGTH + 7 + Math.max(0, closing) * 1.7;
      if (near && !car.pitting) {
        if (car.passing === 0 || !this.free(car, blocker.lat + car.passing * AI.berth, player)) car.passing = this.chooseSide(car, blocker, edge, player);
        if (car.passing !== 0) line = blocker.lat + car.passing * AI.berth - f.racingLine;
      }
      // Never drive into the car ahead while still behind it.
      if (gap < LENGTH + 14 + Math.max(0, closing) * 1.3) target = Math.min(target, Math.max(0, blocker.v + (gap - LENGTH - 1.6) * 0.9));
    } else if (car.passing !== 0) {
      // Stay on the chosen side until the other car is really behind.
      const beside = this.beside(car, player);
      if (beside) line = beside.lat + car.passing * AI.berth - f.racingLine;
      else car.passing = 0;
    }

    const goal = MathUtils.clamp(f.racingLine + line, -edge, edge) - f.racingLine;
    const pull = MathUtils.clamp((goal - car.offset) * 1.8, -AI.sidestep, AI.sidestep) * MathUtils.smoothstep(car.v, 2, 22);
    car.offset += pull * dt;

    car.drs = false;
    if (this.pit(car, dt, wet, condition)) return;
    if (car.pitting) target = Math.min(target, this.pitSpeed(car));

    const down = HALF_RHO * CAR.liftArea * this.tune.downforce * car.v * car.v;
    const drs = !tooWetForDrs(condition.wetness) && (following || !this.drsToFollow) && this.inDrs(car.s);
    car.drs = drs && !car.pitting && car.v > 45;
    const drag = HALF_RHO * CAR.dragArea * this.tune.drag * car.v * car.v * (drs ? CAR.drsDrag : 1) * (1 - (1 - CAR.towDrag) * car.tow);
    if (car.v < target) {
      const traction = 0.62 * 1.55 * grip * (CAR.mass * G + down);
      const push = Math.min(traction, CAR.maxDrive * this.tune.drive, (CAR.power * this.tune.power * 0.97) / Math.max(car.v, 12));
      const a = (push - drag) / CAR.mass - G * f.slope;
      car.v = Math.min(target, car.v + a * dt);
      car.braking = false;
    } else {
      const slow = Math.min(car.v - target, (8 + 0.0105 * this.tune.downforce * car.v * car.v) * grip * 1.25 * dt);
      car.braking = slow > 3 * dt;
      car.v -= slow;
    }
    car.v = MathUtils.clamp(car.v, 0, (CAR.gears[7] * this.tune.gears) / 3.6);
    this.advance(car, dt);

    const c = COMPOUNDS[car.compound];
    const work = c.wear * (1 + (c.dryWear - 1) * (1 - Math.min(1, wet * 2.5)));
    car.wear = Math.min(1, car.wear + (car.v * dt * work * 0.8 * (1 + 0.25 * worldNoise.hash(car.index + 90))) / (this.spline.length * TYRE_LIFE_LAPS));
  }

  private advance(car: Opponent, dt: number): void {
    car.s = this.spline.wrap(car.s + car.v * dt);
    const f = this.spline.sample(car.s, this.frame);
    const edge = f.halfWidth - 1.05;
    const road = MathUtils.clamp(f.racingLine + car.offset, -edge, edge);
    if (car.pitting) {
      // Never faster sideways than a car can turn.
      const lane = boxLine(this.spline.delta(car.s, this.boxAt(car)));
      const rate = Math.min(9, 0.5 * car.v) * dt;
      car.lat += MathUtils.clamp(this.spline.pitLine(car.s, road, lane) - car.lat, -rate, rate);
      if (this.spline.walled(car.s)) {
        // Too far out to make it into the lane: stay on the road and try again next lap.
        if (car.lat < PIT_LANE.wall) {
          car.pitting = false;
          car.offset = Math.min(car.lat, edge) - f.racingLine;
        }
        car.lat = this.besideWall(car.lat);
      }
    } else {
      // Always moves over at a believable rate, also right after contact or the pit exit.
      car.lat += MathUtils.clamp(road - car.lat, -12 * dt, 12 * dt);
    }
  }

  private inDrs(s: number): boolean {
    for (const zone of DRS_ZONES) if (this.spline.inRange(s, zone[0], zone[1])) return true;
    return false;
  }

  /** Keeps a car whole on its own side of the pit wall. */
  private besideWall(lat: number): number {
    const room = WIDTH / 2 + 0.3;
    return lat < PIT_LANE.wall ? Math.min(lat, PIT_LANE.wall - room) : MathUtils.clamp(lat, PIT_LANE.wall + room, BOX_LAT + 0.4);
  }

  private boxAt(car: Opponent): number {
    return pitBox(LIVERY_IDS.indexOf(car.livery));
  }

  /** Metres to this driver's own pit box; large once it is behind. */
  private toBox(car: Opponent): number {
    if (car.stops > 0 && car.boxed) return Infinity;
    const d = this.spline.delta(car.s, this.boxAt(car));
    return d < -1 ? Infinity : d;
  }

  private pitSpeed(car: Opponent): number {
    const entry = this.spline.delta(car.s, PIT_LANE.start + 8);
    if (entry > 0) return Math.sqrt(PIT_SPEED * PIT_SPEED + 2 * 24 * entry);
    const box = this.toBox(car);
    return box === Infinity ? PIT_SPEED : Math.min(PIT_SPEED, Math.sqrt(2 * 9 * Math.max(0, box)) + 0.4);
  }

  /** The compulsory stop comes somewhere in the middle third of the race, on another lap for every driver. */
  private stopDue(car: Opponent, left: number): boolean {
    return car.stops < this.minStops && left <= this.laps * (0.66 - 0.34 * worldNoise.hash(car.index * 11 + 5));
  }

  /** Decides on a stop and carries it out. True while the car stands in its box. */
  private pit(car: Opponent, dt: number, wet: number, condition: TrackCondition): boolean {
    if (!car.pitting) {
      const left = this.laps - Math.floor(car.total / this.spline.length) - 1;
      const approach = this.spline.inRange(car.s, 6300, 6500);
      if (approach && left > 0 && car.total > 0) {
        const wetRoad = bestCompound(condition.wetness, condition.dryLine) === 'wet';
        if (wetRoad !== (car.compound === 'wet') || (car.wear > AI.pitWear && left > 1) || this.stopDue(car, left)) {
          car.pitting = true;
          car.boxed = false;
          car.passing = 0;
        }
      }
      return false;
    }
    if (car.boxTime > 0) {
      car.boxTime -= dt;
      if (car.boxTime <= 0) {
        const left = this.laps - Math.floor(car.total / this.spline.length);
        car.compound = wet > 0.27 ? 'wet' : bestCompound(condition.wetness, condition.dryLine, left);
        car.wear = 0;
        car.stops++;
        car.boxed = true;
      }
      return car.boxTime > 0;
    }
    if (!car.boxed && this.toBox(car) < 0.8) {
      car.v = 0;
      car.boxTime = car.boxFull = 2.6 + 1.1 * worldNoise.hash(car.index * 31 + car.stops);
      return true;
    }
    if (car.boxed && this.spline.inRange(car.s, PIT_LANE.end, PIT_LANE.end + 200)) {
      car.pitting = car.boxed = false;
      car.offset = car.lat - this.spline.sample(car.s, this.frame).racingLine;
    }
    return false;
  }

  /** Progress of a car's stop, 0 before and 1 after it. */
  static stopProgress(car: Opponent): number {
    return car.boxTime > 0 ? 1 - car.boxTime / car.boxFull : car.boxed ? 1 : 0;
  }

  /** Whether nobody occupies the road next to this car at `lat`. */
  private free(car: Opponent, lat: number, player: Racer | null): boolean {
    const f = this.frame;
    if (Math.abs(lat) > f.halfWidth - 1.05) return false;
    for (let i = -1; i < this.cars.length; i++) {
      const other: Racer | null = i < 0 ? player : this.cars[i]!;
      if (!other || other === car || other.pitting) continue;
      const ds = this.spline.delta(car.s, other.s);
      if (ds > -LENGTH - 1.5 && ds < LENGTH + 5 && Math.abs(other.lat - lat) < WIDTH) return false;
    }
    return true;
  }

  private chooseSide(car: Opponent, blocker: Racer, edge: number, player: Racer | null): number {
    const left = blocker.lat - AI.berth;
    const right = blocker.lat + AI.berth;
    // The inside of the next corner is worth more than the shorter way round.
    const ahead = this.spline.sample(car.s + 60 + car.v, this.frame).curvature;
    this.spline.sample(car.s, this.frame);
    const canLeft = left > -edge && this.free(car, left, player);
    const canRight = right < edge && this.free(car, right, player);
    if (canLeft && canRight) return Math.abs(right - car.lat) - Math.abs(left - car.lat) - ahead * 400 < 0 ? 1 : -1;
    return canLeft ? -1 : canRight ? 1 : 0;
  }

  private beside(car: Opponent, player: Racer | null): Racer | null {
    for (let i = -1; i < this.cars.length; i++) {
      const other: Racer | null = i < 0 ? player : this.cars[i]!;
      if (!other || other === car || other.pitting) continue;
      const ds = this.spline.delta(car.s, other.s);
      if (Math.abs(ds) < LENGTH + 2.5 && Math.abs(other.lat - car.lat) < AI.berth + 1.4) return other;
    }
    return null;
  }

  /** Keeps opponents from occupying the same piece of road: first sideways, then by slowing the rear one. */
  private separate(): void {
    const n = this.cars.length;
    for (let i = 0; i < n; i++) {
      const a = this.cars[i]!;
      for (let j = i + 1; j < n; j++) {
        const b = this.cars[j]!;
        const ds = this.spline.delta(a.s, b.s);
        if (Math.abs(ds) >= LENGTH) continue;
        const dl = b.lat - a.lat;
        const over = WIDTH - Math.abs(dl);
        if (over <= 0) continue;
        const long = LENGTH - Math.abs(ds);
        if (long < 1.2 || a.pitting || b.pitting) {
          const rear = ds > 0 ? a : b;
          const front = ds > 0 ? b : a;
          rear.v = Math.min(rear.v, front.v * 0.985);
          rear.s = this.spline.wrap(rear.s - Math.min(long, SETTLE));
        } else {
          const dir = dl >= 0 ? 1 : -1;
          this.shift(a, -dir * over * 0.5);
          this.shift(b, dir * over * 0.5);
          const left = WIDTH - Math.abs(b.lat - a.lat);
          if (left > 0.02) {
            // The road is too narrow for both: the rear car gives way.
            const rear = ds > 0 ? a : b;
            const front = ds > 0 ? b : a;
            rear.v = Math.min(rear.v, front.v * 0.97);
            if (long < 2.6) rear.s = this.spline.wrap(rear.s - Math.min(long, SETTLE));
            else this.shift(rear, (rear === a ? -dir : dir) * left, true);
          }
        }
      }
    }
  }

  /** Moves a car sideways within the road, or over the kerb when it must. */
  private shift(car: Opponent, by: number, kerb = false): void {
    if (car.pitting) {
      // The lane and the road beside it are wider than the track itself; the wall between them stays closed.
      if (this.spline.walled(car.s)) car.lat = this.besideWall(car.lat + by);
      return;
    }
    const f = this.spline.sample(car.s, this.frame);
    const edge = f.halfWidth + (kerb ? 1.4 : -0.95);
    const lat = MathUtils.clamp(car.lat + by, -edge, edge);
    car.offset += lat - car.lat;
    car.lat = lat;
  }

  /** Contact between the player's rigid body and the opponents. Returns the hardest hit in m/s. */
  collide(player: VehiclePhysics): number {
    let hardest = 0;
    const p = player.projection;
    const f = player.frame;
    const sin = Math.sin(player.pose.yaw);
    const cos = Math.cos(player.pose.yaw);
    const ahead = sin * f.tx + cos * f.tz;
    const across = -sin * f.tz + cos * f.tx;
    // Outline of the player's car seen along the track, also when it stands sideways.
    const halfLong = (Math.abs(ahead) * LENGTH + Math.abs(across) * WIDTH) / 2;
    const halfWide = (Math.abs(ahead) * WIDTH + Math.abs(across) * LENGTH) / 2;
    for (const car of this.cars) {
      const ds = this.spline.delta(p.s, car.s);
      const dl = car.lat - p.lat;
      const long = halfLong + LENGTH / 2 - Math.abs(ds);
      const wide = halfWide + WIDTH / 2 - Math.abs(dl);
      if (long <= 0 || wide <= 0) continue;
      const vs = player.u * ahead - player.w * across;
      const vl = player.u * across + player.w * ahead;
      const sideways = wide < long * 0.8;
      const dir = sideways ? (dl >= 0 ? 1 : -1) : ds >= 0 ? 1 : -1;
      const otherLat = car.v * -Math.sin(car.yaw);
      const closing = sideways ? (vl - otherLat) * dir : (vs - car.v) * dir;
      const j = closing > 0 ? 0.6 * closing : 0;
      hardest = Math.max(hardest, closing);
      // Contact point, turned into the body axes of the player's car.
      const cx = sideways ? MathUtils.clamp(ds / 2, -2, 2) : dir * (LENGTH / 2);
      const cy = sideways ? dir * (WIDTH / 2) : MathUtils.clamp(dl / 2, -0.8, 0.8);
      const bx = cx * ahead + cy * across;
      const by = cy * ahead - cx * across;
      if (sideways) {
        player.bump(0, -dir * wide * 0.5, 0, -dir * j, bx, by);
        this.shift(car, dir * wide * 0.5, true);
        car.v *= 1 - Math.min(0.03, j * 0.004);
      } else {
        player.bump(-dir * long * 0.5, 0, -dir * j, 0, bx, by);
        car.s = this.spline.wrap(car.s + dir * long * 0.5);
        car.v = Math.max(0, car.v + dir * j);
      }
    }
    return hardest;
  }

  /** Lane and top speed that keep the autopilot clear of the cars ahead. */
  guide(player: Racer, out: { offset: number; limit: number }): void {
    const f = this.spline.sample(player.s, this.frame);
    const edge = f.halfWidth - 1.3;
    let gap = Infinity;
    let nearest: Opponent | null = null;
    for (const car of this.cars) {
      const ds = this.spline.delta(player.s, car.s);
      const wide = Math.abs(car.lat - player.lat);
      if (car.pitting || ds < -LENGTH - 1 || ds >= gap || (ds > LENGTH ? wide > 2.3 && Math.abs(car.lat - f.racingLine) > 2.3 : wide > 4.5)) continue;
      gap = ds;
      nearest = car;
    }
    out.limit = Infinity;
    let goal = 0;
    if (nearest && gap < LENGTH + 14 + Math.max(0, player.v - nearest.v) * 2.2) {
      const right = nearest.lat + AI.berth + 0.4;
      const left = nearest.lat - AI.berth - 0.4;
      const side = right > edge ? -1 : left < -edge ? 1 : player.lat >= nearest.lat ? 1 : -1;
      goal = MathUtils.clamp(side > 0 ? right : left, -edge, edge) - f.racingLine;
      const clear = Math.abs(nearest.lat - player.lat) > 2.2;
      if (!clear && gap > 0) out.limit = Math.max(0, nearest.v + (gap - LENGTH - 2) * 0.7);
    }
    out.offset += MathUtils.clamp(goal - out.offset, -0.025, 0.025);
  }

  /** Tow the player gets from the car ahead, 0..1. */
  playerTow(player: Racer): number {
    let tow = 0;
    for (const car of this.cars) {
      if (car.pitting) continue;
      const ds = this.spline.delta(player.s, car.s);
      if (ds > 0 && ds < 60) tow = Math.max(tow, slipstream(ds, Math.abs(car.lat - player.lat), player.v));
    }
    return tow;
  }

  /** Flying lap of every opponent on an empty track, seconds, in the order of `cars`. */
  qualify(condition: TrackCondition): number[] {
    const wet = this.prepare(condition);
    const solo = new Field(this.spline);
    solo.drsToFollow = false;
    solo.tune = this.tune;
    solo.solved = this.solved;
    solo.profile.solve(this.solved, this.tune.downforce);
    solo.laps = 1;
    return this.cars.map((entry) => {
      const car = new Opponent(entry.livery, entry.index, entry.pace);
      solo.cars.length = 0;
      solo.cars.push(car);
      solo.place(car, -700, solo.spline.sample(-700, solo.frame).racingLine, 60);
      car.compound = wet > 0.27 ? 'wet' : 'soft';
      car.reaction = -1;
      solo.clock = 400 + entry.index * 37;
      solo.release();
      const dt = 1 / 40;
      let time = 0;
      for (let i = 0; i < 40 * 400; i++) {
        const before = car.total;
        solo.step(dt, condition, null);
        if (car.total >= this.spline.length) return time + dt * ((this.spline.length - before) / (car.total - before));
        if (car.total > 0) time += before < 0 ? dt * (car.total / (car.total - before)) : dt;
      }
      return Infinity;
    });
  }
}

/** Strength of the hole in the air behind a car: long, narrow and only useful at speed. */
export function slipstream(gap: number, side: number, speed: number): number {
  if (gap < 3 || gap > 55) return 0;
  return MathUtils.smoothstep(speed, 28, 62) * (1 - MathUtils.smoothstep(gap, 10, 55)) * (1 - MathUtils.smoothstep(side, 0.7, 2));
}
