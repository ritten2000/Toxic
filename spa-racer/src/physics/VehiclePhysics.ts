import { MathUtils } from 'three';
import { DRS_ZONES, PIT_LANE, SpaSpline, type TrackFrame, type TrackProjection } from '../track/SpaSpline.ts';
import { COMPOUNDS, TYRE_LIFE_LAPS, compoundGrip, temperatureGrip, wearGrip, type CompoundId, tooWetForDrs } from './Tyres.ts';
import { Surface, TrackSurface, type SurfaceSample } from './TrackSurface.ts';

export interface DriverInput {
  /** -1 full left .. +1 full right. */
  steer: number;
  throttle: number;
  brake: number;
  drs: boolean;
}

/** Index order used everywhere: front-left, front-right, rear-left, rear-right. */
export const WHEELS = ['FL', 'FR', 'RL', 'RR'] as const;

export interface WheelState {
  /** Offset ahead of / right of the centre of gravity, metres. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly front: boolean;
  load: number;
  slipAngle: number;
  /** Signed: positive when driven faster than the road, negative under locking. */
  slipRatio: number;
  /** Suspension compression including static sag, metres. */
  compression: number;
  /** Rolling angle, radians. */
  spin: number;
  tyreTemp: number;
  /** 0 new .. 1 worn out. */
  wear: number;
  brakeTemp: number;
  readonly surface: SurfaceSample;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Heading, forward = (sin, 0, cos). */
  yaw: number;
  /** Chassis attitude relative to the road: nose-down and right-side-down positive. */
  pitch: number;
  roll: number;
  /** Chassis drop below static ride height, metres. */
  heave: number;
  /** Road gradient (dy/dx, dy/dz). */
  gradX: number;
  gradZ: number;
}

export interface ImpactEvent {
  strength: number;
  /** Body-frame contact point. */
  x: number;
  y: number;
}

const G = 9.81;
/** Performance figures to tune first. The opponents and the autopilot use the same numbers. */
export const CAR = {
  mass: 800,
  /** Engine plus hybrid power, watts. */
  power: 838_000,
  /** Largest push the drivetrain gives off the line, newtons. */
  maxDrive: 29_000,
  /** Downforce and drag, coefficient times area. */
  liftArea: 5,
  dragArea: 1.42,
  /** What an open rear wing leaves of drag and downforce. */
  drsDrag: 0.79,
  drsLift: 0.86,
  /** What a full slipstream leaves of drag and downforce. */
  towDrag: 0.68,
  towLift: 0.93,
  /** Speed in km/h at the rev limit of each gear; the last one is the absolute top speed. */
  gears: [104, 146, 188, 230, 272, 312, 350, 388],
} as const;

/** Parts of the figures above that this particular car reaches: smaller classes, upgrades and wear in the career. */
export interface CarTune {
  power: number;
  drive: number;
  brake: number;
  grip: number;
  downforce: number;
  drag: number;
  /** Speed at the rev limit of every gear. */
  gears: number;
  /** Grip moved from the rear to the front tyres, as a part of the whole: more turns in better, less is calmer. */
  balance: number;
}
export const FULL_TUNE: Readonly<CarTune> = { power: 1, drive: 1, brake: 1, grip: 1, downforce: 1, drag: 1, gears: 1, balance: 0 };

const MASS = CAR.mass;
const WHEELBASE = 3.6;
const FRONT_WEIGHT = 0.455;
const CG_FRONT = WHEELBASE * (1 - FRONT_WEIGHT);
const CG_REAR = WHEELBASE * FRONT_WEIGHT;
const CG_HEIGHT = 0.29;
const TRACK_F = 0.8;
const TRACK_R = 0.77;
const YAW_INERTIA = 1050;
const PITCH_INERTIA = 980;
const ROLL_INERTIA = 150;
const RIDE_OMEGA = 2 * Math.PI * 4.6;
const RIDE_ZETA = 0.55;
const STATIC_SAG = G / (RIDE_OMEGA * RIDE_OMEGA);
/** Plank-to-road clearance at static ride height. */
const PLANK_CLEARANCE = 0.03;

const HALF_RHO = 0.6125;
const AERO_FRONT = 0.435;
const MAX_BRAKE = 56_000;
const BRAKE_FRONT = 0.57;

const MU_FRONT = 1.72;
const MU_REAR = 1.82;
const PACEJKA_B = 12.5;
const PACEJKA_C = 1.55;

const REV_LIMIT = 12_000;
const IDLE = 4_200;
/** Speed in m/s reached at the rev limit in each gear. */
const GEAR_TOP = CAR.gears.map((k) => k / 3.6);

/** Tyre temperature follows sliding power through this many joules per degree; lower warms up faster. */
const TYRE_HEAT_CAPACITY = 4_600;
/** Multiplies the cooling by the air and the water on the road. */
const TYRE_COOLING = 1.25;
/**
 * Grass and gravel hold a fast car back, but let a slow one drive out again: below `slow` m/s the wheels find `bite` times
 * the grip and the ground drags with only `drag` of its resistance. Both effects are gone at `fast`.
 */
const ESCAPE = { slow: 6, fast: 24, bite: 1.4, drag: 0.5 } as const;
/** Extra cornering grip in slow bends, m/s, at full steering: a hairpin leaves room for a line that is not perfect. */
/** On a wet road, or on tyres that do not suit it, a car that turns in there keeps at least `least` of the dry grip. */
const HAIRPIN = { grip: 0.25, least: 0.88, slow: 17, fast: 34, lock: 0.42 } as const;
/** With assists on: how much rear grip full throttle costs at full lock, and the slide in radians that is caught. */
const SLIDE = { loosen: 0.14, limit: 0.12, hold: 52_000 } as const;
/** Sliding work that uses up one medium. */
const TYRE_WORK = 1.45e6 * TYRE_LIFE_LAPS;

const HALF_LENGTH_FRONT = 2.75;
const HALF_LENGTH_REAR = 2.45;
const HALF_BODY = 0.98;
const AMBIENT = 18;

function makeWheel(x: number, y: number, front: boolean): WheelState {
  return {
    x, y, front, radius: 0.36, load: (MASS * G) / 4, slipAngle: 0, slipRatio: 0, compression: STATIC_SAG,
    spin: 0, tyreTemp: 78, wear: 0, brakeTemp: 220, surface: TrackSurface.createSample(),
  };
}

function makePose(): Pose {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, heave: 0, gradX: 0, gradZ: 0 };
}

/**
 * Four-wheel, planar rigid body with a sprung heave/pitch/roll platform.
 * Body axes: x forward, y right, yaw rate positive clockwise (a right turn).
 * Wheel loads come out of the suspension, so weight transfer, downforce and road
 * compression all feed the tyre model through the same path.
 */
export class VehiclePhysics {
  readonly wheels: readonly [WheelState, WheelState, WheelState, WheelState];
  readonly pose = makePose();
  readonly prevPose = makePose();
  readonly frame: TrackFrame = SpaSpline.createFrame();
  readonly projection: TrackProjection = { s: 0, lat: 0, index: -1 };

  /** Body-frame velocity, m/s. */
  u = 0;
  w = 0;
  yawRate = 0;
  steerAngle = 0;
  /** Road-wheel angle at full steering input for the current speed. */
  steerLock = 0.36;
  gear = 1;
  rpm = IDLE;
  throttle = 0;
  brake = 0;
  drsOpen = false;
  drsAvailable = false;
  /** Why the wing has to stay closed: metres to the next zone, or a track that is too wet. */
  drsWait = 0;
  drsWet = false;
  /** Traction control, ABS and counter-steer help. */
  assists = true;
  compound: CompoundId = 'medium';
  readonly tune: CarTune = { ...FULL_TUNE };
  /** Air punched open by a car ahead, 0..1. Set by the race. */
  slipstream = 0;
  /** Plank force proxy, 0 when clear of the road. */
  plankContact = 0;
  /** Longitudinal and lateral acceleration in g. */
  gLong = 0;
  gLat = 0;
  inPitLane = false;
  /** Set for one step when the car hits a barrier. */
  readonly impact: ImpactEvent = { strength: 0, x: 0, y: 0 };

  private readonly spline: SpaSpline;
  private readonly surface: TrackSurface;
  private steer = 0;
  private heave = STATIC_SAG;
  private heaveVel = 0;
  private pitch = 0;
  private pitchVel = 0;
  private roll = 0;
  private rollVel = 0;
  /** Side of the pit wall the car is on while it runs along it, 0 elsewhere: a shove must not carry it across. */
  private wallSide = 0;
  private shiftTimer = 0;
  /** Asked for shortly before a zone: it opens by itself on the line. */
  drsArmed = false;
  private drsHeld = false;
  private sumFx = 0;
  private sumFy = 0;

  constructor(spline: SpaSpline, surface: TrackSurface) {
    this.spline = spline;
    this.surface = surface;
    this.wheels = [
      makeWheel(CG_FRONT, -TRACK_F, true),
      makeWheel(CG_FRONT, TRACK_F, true),
      makeWheel(-CG_REAR, -TRACK_R, false),
      makeWheel(-CG_REAR, TRACK_R, false),
    ];
    this.reset(-60, 2.5);
  }

  get speed(): number {
    return Math.hypot(this.u, this.w);
  }

  /** Places the car on track at lap position s, aligned with the direction of travel. */
  reset(s: number, lat: number, speed = 0): void {
    const f = this.spline.sample(s, this.frame);
    this.pose.x = f.x - f.tz * lat;
    this.pose.z = f.z + f.tx * lat;
    this.pose.yaw = f.heading;
    this.u = speed;
    this.w = 0;
    this.yawRate = 0;
    this.steer = 0;
    this.heave = STATIC_SAG;
    this.heaveVel = this.pitch = this.pitchVel = this.roll = this.rollVel = 0;
    this.gear = 1;
    this.drsOpen = this.drsArmed = false;
    this.projection.index = -1;
    this.wallSide = 0;
    this.updateGround();
    this.savePose();
    Object.assign(this.prevPose, this.pose);
  }

  freshTyres(compound: CompoundId = this.compound): void {
    this.compound = compound;
    for (const w of this.wheels) {
      w.wear = 0;
      w.tyreTemp = COMPOUNDS[compound].start;
    }
  }

  /** Wear of the most used tyre, 0..1. */
  get tyreWear(): number {
    const [a, b, c, d] = this.wheels;
    return Math.max(a.wear, b.wear, c.wear, d.wear);
  }

  /** Average grip left in the tyres, without the road: 1 is a warm new medium in the dry. */
  get tyreGrip(): number {
    let sum = 0;
    for (const w of this.wheels) sum += temperatureGrip(this.compound, w.tyreTemp) * wearGrip(w.wear) * compoundGrip(this.compound, w.surface.wet);
    return sum / 4;
  }

  /**
   * Contact with another car, in track axes: move by (along, right) metres and change velocity by (dv, dw).
   * `x` and `y` give the touched corner in the body frame.
   */
  bump(along: number, right: number, dv: number, dw: number, x: number, y: number): void {
    const f = this.frame;
    this.pose.x += f.tx * along - f.tz * right;
    this.pose.z += f.tz * along + f.tx * right;
    const sin = Math.sin(this.pose.yaw);
    const cos = Math.cos(this.pose.yaw);
    const ahead = sin * f.tx + cos * f.tz;
    const across = -sin * f.tz + cos * f.tx;
    const du = dv * ahead + dw * across;
    const dr = dw * ahead - dv * across;
    this.u += du;
    this.w += dr;
    // Off-centre hits turn the car, softened so that a touch does not end the race.
    this.yawRate += MathUtils.clamp(((x * dr - y * du) * MASS * 0.1) / YAW_INERTIA, -0.2, 0.2);
    const strength = Math.hypot(dv, dw);
    if (strength > this.impact.strength) {
      this.impact.strength = strength;
      this.impact.x = x;
      this.impact.y = y;
    }
    this.updateGround();
  }

  step(dt: number, input: DriverInput): void {
    Object.assign(this.prevPose, this.pose);
    this.impact.strength = 0;
    this.throttle = MathUtils.clamp(input.throttle, 0, 1);
    this.brake = MathUtils.clamp(input.brake, 0, 1);
    this.updateDrs(input);
    this.updateGearbox(dt);

    const rate = 1 - Math.exp(-dt * (Math.abs(input.steer) < Math.abs(this.steer) ? 14 : 9));
    this.steer += (MathUtils.clamp(input.steer, -1, 1) - this.steer) * rate;

    const sub = 2;
    for (let i = 0; i < sub; i++) this.integrate(dt / sub);
    this.updateThermals(dt);
    this.updateGround();
    this.collideBarriers();
    this.savePose();
  }

  /** Puts the car on show at a recorded place; the speeds are set by the caller. `cut` skips the way there. */
  show(x: number, z: number, yaw: number, pitch: number, roll: number, heave: number, cut: boolean): void {
    Object.assign(this.prevPose, this.pose);
    this.pose.x = x;
    this.pose.z = z;
    this.pose.yaw = yaw;
    this.pose.pitch = pitch;
    this.pose.roll = roll;
    this.pose.heave = heave;
    this.impact.strength = 0;
    if (cut) this.projection.index = -1;
    this.updateGround();
    if (cut) Object.assign(this.prevPose, this.pose);
  }

  private updateDrs(input: DriverInput): void {
    const s = this.projection.s;
    this.drsWet = tooWetForDrs(this.surface.condition.wetness);
    this.drsWait = drsAhead(this.spline, s);
    this.drsAvailable = this.drsWait === 0 && !this.drsWet && !this.inPitLane;
    const soon = this.drsWait > 0 && this.drsWait < DRS_ARM && !this.drsWet && !this.inPitLane;
    if (input.drs && !this.drsHeld) {
      if (soon || this.drsArmed) this.drsArmed = !this.drsArmed;
      else if (this.drsAvailable) this.drsOpen = !this.drsOpen;
    }
    this.drsHeld = input.drs;
    if (!soon && !this.drsAvailable) this.drsArmed = false;
    // Not on the brakes or in the middle of a bend: there the rear wing is still needed.
    if (this.drsArmed && this.drsAvailable && this.brake <= 0.05 && Math.abs(input.steer) < 0.5) {
      this.drsArmed = false;
      this.drsOpen = true;
    }
    if (!this.drsAvailable || this.brake > 0.05) this.drsOpen = false;
  }

  private updateGearbox(dt: number): void {
    this.shiftTimer = Math.max(0, this.shiftTimer - dt);
    const v = Math.abs(this.u) / this.tune.gears;
    const top = GEAR_TOP[this.gear - 1]!;
    if (this.shiftTimer === 0) {
      if (v > top * 0.975 && this.gear < 8) {
        this.gear++;
        this.shiftTimer = 0.045;
      } else if (this.gear > 1 && v < GEAR_TOP[this.gear - 2]! * 0.86) {
        this.gear--;
        this.shiftTimer = 0.045;
      }
    }
    const target = Math.max(IDLE + this.throttle * 2500 * (v < 5 ? 1 : 0), (v / GEAR_TOP[this.gear - 1]!) * REV_LIMIT);
    this.rpm += (Math.min(target, REV_LIMIT * 1.02) - this.rpm) * (1 - Math.exp(-dt * 28));
  }

  private integrate(dt: number): void {
    const f = this.frame;
    const sin = Math.sin(this.pose.yaw);
    const cos = Math.cos(this.pose.yaw);
    const v2 = this.u * this.u + this.w * this.w;
    const absU = Math.abs(this.u);

    // Aerodynamics.
    const down = HALF_RHO * CAR.liftArea * this.tune.downforce * v2 * (this.drsOpen ? CAR.drsLift : 1) * (1 - (1 - CAR.towLift) * this.slipstream);
    const drag = HALF_RHO * CAR.dragArea * this.tune.drag * v2 * (this.drsOpen ? CAR.drsDrag : 1) * (1 - (1 - CAR.towDrag) * this.slipstream);
    const aeroFront = this.drsOpen ? AERO_FRONT / CAR.drsLift : AERO_FRONT;

    // Steering lock follows the grip limit, so full input always means "maximum useful slip".
    const turning = Math.abs(this.steer) * (1 - MathUtils.smoothstep(absU, HAIRPIN.slow, HAIRPIN.fast));
    let road = 0;
    for (const { surface } of this.wheels) road += (surface.id === Surface.Grass || surface.id === Surface.Gravel ? 1 : surface.grip * compoundGrip(this.compound, surface.wet)) / 4;
    const bite = (1 + HAIRPIN.grip * turning) * MathUtils.lerp(1, Math.max(1, HAIRPIN.least / road), turning);
    const gripG = bite * (this.wheels[0].surface.grip + this.wheels[1].surface.grip) * 0.5 * MU_FRONT * (1 + this.tune.balance) * this.tune.grip * compoundGrip(this.compound, this.wheels[0].surface.wet);
    const lateralLimit = gripG * (G + down / MASS);
    const lock = Math.min(HAIRPIN.lock, Math.atan((WHEELBASE * lateralLimit) / Math.max(v2, 30)) + 0.075);
    this.steerLock = lock;
    let steerAngle = this.steer * lock;
    if (this.assists && this.u > 8) steerAngle += MathUtils.clamp(Math.atan2(this.w, this.u) * 0.5, -0.12, 0.12);
    this.steerAngle = steerAngle;

    // Sprung platform: heave (down +), pitch (nose down +), roll (right side down +).
    let sumLoad = 0;
    let mPitch = 0;
    let mRoll = 0;
    const effectiveG = G / Math.sqrt(1 + f.slope * f.slope) + this.u * this.u * f.vertCurvature;
    for (const wheel of this.wheels) {
      const share = (wheel.front ? FRONT_WEIGHT : 1 - FRONT_WEIGHT) * 0.5 * MASS;
      const comp = this.heave + this.pitch * wheel.x + this.roll * wheel.y + wheel.surface.bump;
      const rate = this.heaveVel + this.pitchVel * wheel.x + this.rollVel * wheel.y;
      wheel.compression = comp;
      wheel.load = Math.max(0, share * (RIDE_OMEGA * RIDE_OMEGA * comp + 2 * RIDE_ZETA * RIDE_OMEGA * rate));
      sumLoad += wheel.load;
      mPitch -= wheel.load * wheel.x;
      mRoll -= wheel.load * wheel.y;
    }
    mPitch += down * (aeroFront * CG_FRONT - (1 - aeroFront) * CG_REAR) - this.sumFx * CG_HEIGHT;
    mRoll -= this.sumFy * CG_HEIGHT;
    this.heaveVel += (effectiveG + (down - sumLoad) / MASS) * dt;
    this.pitchVel += (mPitch / PITCH_INERTIA) * dt;
    this.rollVel += (mRoll / ROLL_INERTIA) * dt;
    this.heave += this.heaveVel * dt;
    this.pitch += this.pitchVel * dt;
    this.roll += this.rollVel * dt;
    // The plank is a hard stop.
    const penetration = this.heave - STATIC_SAG - PLANK_CLEARANCE;
    if (penetration > 0) {
      this.plankContact = penetration * 60 + Math.max(0, this.heaveVel) * 2;
      this.heave = STATIC_SAG + PLANK_CLEARANCE + penetration * 0.5;
      this.heaveVel *= 0.6;
    } else {
      this.plankContact *= Math.exp(-dt * 30);
    }

    // Longitudinal demand.
    let drive = 0;
    if (this.u < -0.3 && this.throttle > 0) drive = 9000 * this.throttle;
    else if (this.shiftTimer === 0) {
      const revs = MathUtils.clamp(this.rpm / REV_LIMIT, 0, 1);
      const curve = 0.5 + 0.5 * MathUtils.smoothstep(revs, 0.3, 0.86);
      const limiter = this.gear === 8 && absU > GEAR_TOP[7]! * this.tune.gears ? 0 : 1;
      drive = Math.min((CAR.power * this.tune.power * curve * this.throttle * limiter) / Math.max(absU, 12), CAR.maxDrive * this.tune.drive);
    }
    if (this.inPitLane && this.u > 80 / 3.6) drive = 0;
    let braking = this.brake * MAX_BRAKE * this.tune.brake;
    if (this.inPitLane && this.u > 84 / 3.6) braking = Math.max(braking, 14_000);
    if (this.throttle < 0.05 && absU > 6) braking += 2200;
    let reverse = 0;
    if (this.brake > 0.1 && this.throttle < 0.05 && this.u < 0.6) {
      braking = 0;
      reverse = this.u > -8 ? -7000 * this.brake : 0;
    }
    // Never let the brakes push the car backwards within one step.
    braking = Math.min(braking, (MASS * absU) / dt);
    const brakeSign = this.u >= 0 ? -1 : 1;

    const rearLoad = this.wheels[2].load + this.wheels[3].load + 1;
    const crawl = 1 - MathUtils.smoothstep(absU, ESCAPE.slow, ESCAPE.fast);
    // Power in a bend lets the tail step out a little, also with the assists.
    const loosen = this.assists ? SLIDE.loosen * MathUtils.smoothstep(this.throttle, 0.6, 1) * MathUtils.smoothstep(Math.abs(this.steer), 0.55, 1) * MathUtils.smoothstep(absU, 7, 14) * (1 - 0.5 * MathUtils.smoothstep(absU, 30, 65)) : 0;
    let fx = 0;
    let fy = 0;
    let mz = 0;
    for (const wheel of this.wheels) {
      const delta = wheel.front ? steerAngle : 0;
      const vx = this.u - this.yawRate * wheel.y;
      const vy = this.w + this.yawRate * wheel.x;
      const alpha = Math.atan2(vy, Math.max(Math.abs(vx), 3)) - delta * (this.u < 0 ? -1 : 1);
      wheel.slipAngle = alpha;

      const loadRatio = wheel.load / ((MASS * G) / 4);
      const loose = wheel.surface.id === Surface.Grass || wheel.surface.id === Surface.Gravel;
      const mu = (wheel.front ? MU_FRONT * (1 + this.tune.balance) : MU_REAR * (1 - this.tune.balance) * (1 - loosen)) * bite * this.tune.grip * wheel.surface.grip * (loose ? 1 + (ESCAPE.bite - 1) * crawl : 1)
        * compoundGrip(this.compound, wheel.surface.wet) * temperatureGrip(this.compound, wheel.tyreTemp) * wearGrip(wheel.wear)
        * MathUtils.clamp(1.07 - 0.055 * loadRatio, 0.72, 1.05)
        * (1 - 0.25 * wheel.surface.water * MathUtils.smoothstep(absU, 30, 80));
      const limit = Math.max(1, mu * wheel.load);
      let lateral = -limit * Math.sin(PACEJKA_C * Math.atan(PACEJKA_B * alpha));

      let demand = brakeSign * braking * (wheel.front ? BRAKE_FRONT : 1 - BRAKE_FRONT) * 0.5;
      if (!wheel.front) demand += ((drive + reverse) * wheel.load) / rearLoad;
      const share = Math.abs(demand) / limit;
      let longitudinal: number;
      if (this.assists) {
        const spare = Math.sqrt(Math.max(0.03, 1 - (lateral / limit) ** 2 * (demand > 0 ? 0.92 : 0.7)));
        longitudinal = Math.sign(demand) * Math.min(Math.abs(demand), limit * 0.96 * spare);
        wheel.slipRatio = Math.sign(demand) * MathUtils.clamp(share - 0.9, 0, 0.12);
      } else {
        longitudinal = Math.sign(demand) * Math.min(Math.abs(demand), limit * (share > 1 ? 0.9 : 1));
        wheel.slipRatio = Math.sign(demand) * MathUtils.clamp((share - 1) * 1.4, 0, 1);
      }
      lateral *= Math.sqrt(Math.max(0.12, 1 - (longitudinal / limit) ** 2));

      const c = Math.cos(delta);
      const sn = Math.sin(delta);
      const bx = longitudinal * c - lateral * sn - Math.sign(vx) * wheel.surface.rolling * (loose ? 1 - (1 - ESCAPE.drag) * crawl : 1) * wheel.load * Math.min(1, absU);
      const by = lateral * c + longitudinal * sn;
      fx += bx;
      fy += by;
      mz += wheel.x * by - wheel.y * bx;
      wheel.spin += ((vx * (1 + MathUtils.clamp(wheel.slipRatio, -1, 1))) / wheel.radius) * dt;
    }
    this.sumFx = fx;
    this.sumFy = fy;

    // Gravity along the road surface.
    const gradF = this.pose.gradX * sin + this.pose.gradZ * cos;
    const gradR = -this.pose.gradX * cos + this.pose.gradZ * sin;
    fx += -drag * Math.sign(this.u) - MASS * G * gradF;
    fy += -MASS * G * gradR * MathUtils.smoothstep(absU, 0.5, 4);
    if (absU < 0.4 && this.throttle < 0.05 && reverse === 0) {
      // Static friction holds the car on a gradient.
      fx = (-this.u * MASS) / dt;
    }
    if (this.assists) {
      mz -= this.yawRate * 900;
      // The assists catch a slide before it becomes a spin.
      const slip = absU > 5 ? Math.atan2(this.w, absU) : 0;
      mz += Math.sign(slip) * Math.max(0, Math.abs(slip) - SLIDE.limit) * SLIDE.hold;
    }

    const du = fx / MASS + this.yawRate * this.w;
    const dw = fy / MASS - this.yawRate * this.u;
    this.gLong += (fx / MASS / G - this.gLong) * (1 - Math.exp(-dt * 12));
    this.gLat += (fy / MASS / G - this.gLat) * (1 - Math.exp(-dt * 12));
    this.u += du * dt;
    this.w += dw * dt;
    this.yawRate += (mz / YAW_INERTIA) * dt;

    // Below walking pace slip angles are ill-defined; blend to kinematic steering.
    const slow = 1 - MathUtils.smoothstep(absU, 1.5, 6);
    if (slow > 0) {
      const blend = slow * (1 - Math.exp(-dt * 14));
      this.w -= this.w * blend;
      this.yawRate += ((this.u * Math.tan(steerAngle)) / WHEELBASE - this.yawRate) * blend;
    }

    this.pose.yaw -= this.yawRate * dt;
    const s2 = Math.sin(this.pose.yaw);
    const c2 = Math.cos(this.pose.yaw);
    this.pose.x += (this.u * s2 - this.w * c2) * dt;
    this.pose.z += (this.u * c2 + this.w * s2) * dt;
  }

  private updateThermals(dt: number): void {
    const v = this.speed;
    const c = COMPOUNDS[this.compound];
    for (const wheel of this.wheels) {
      const slide = Math.abs(Math.sin(wheel.slipAngle)) + Math.abs(wheel.slipRatio) * 0.6;
      const heat = wheel.load * v * (slide * 1.05 + 0.007);
      const cooling = TYRE_COOLING * (0.011 + 0.00022 * v) * (1 + 1.6 * wheel.surface.wet) * (wheel.tyreTemp - AMBIENT);
      wheel.tyreTemp += ((heat * c.heating) / TYRE_HEAT_CAPACITY - cooling) * dt;
      wheel.wear = Math.min(1, wheel.wear + (wheel.load * v * slide * c.wear * (1 + (c.dryWear - 1) * (1 - Math.min(1, wheel.surface.wet * 2.5))) * dt) / TYRE_WORK);

      const share = (wheel.front ? BRAKE_FRONT : 1 - BRAKE_FRONT) * 0.5;
      const force = Math.min(this.brake * MAX_BRAKE * share, wheel.load * MU_FRONT);
      const power = force * Math.max(0, this.u) * 0.62;
      wheel.brakeTemp += (power / 620 - (0.02 + 0.0016 * v) * (wheel.brakeTemp - AMBIENT)) * dt;
      wheel.brakeTemp = Math.min(wheel.brakeTemp, 1150);
    }
  }

  private updateGround(): void {
    const p = this.pose;
    this.spline.project(p.x, p.z, this.projection.index, this.projection);
    const { s, lat } = this.projection;
    const f = this.spline.sample(s, this.frame);
    p.y = this.spline.heightAt(f, lat);
    const bank = Math.abs(lat) < f.halfWidth + 1.4 ? f.bank : -0.018 * Math.sign(lat);
    p.gradX = f.slope * f.tx - bank * f.tz;
    p.gradZ = f.slope * f.tz + bank * f.tx;

    const sin = Math.sin(p.yaw);
    const cos = Math.cos(p.yaw);
    const along = sin * f.tx + cos * f.tz;
    const across = -sin * f.tz + cos * f.tx;
    for (const wheel of this.wheels) {
      const wx = p.x + sin * wheel.x - cos * wheel.y;
      const wz = p.z + cos * wheel.x + sin * wheel.y;
      // (along, across) is the car's forward axis expressed in track coordinates.
      const wLat = lat + across * wheel.x + along * wheel.y;
      const wS = s + along * wheel.x - across * wheel.y;
      this.surface.sample(f, wS, wLat, wx, wz, wheel.surface);
    }
    this.inPitLane = this.wheels[2].surface.id === Surface.Pit && this.wheels[3].surface.id === Surface.Pit;
  }

  private collideBarriers(): void {
    const f = this.frame;
    const { s, lat } = this.projection;
    const i = this.projection.index;
    let maxLat = f.extentR - Math.max(0.25, this.surface.stackR[i]!);
    let minLat = -f.extentL + Math.max(0.25, this.surface.stackL[i]!);
    if (!this.spline.walled(s)) this.wallSide = 0;
    else {
      if (this.wallSide === 0) this.wallSide = lat < PIT_LANE.wall ? -1 : 1;
      if (this.wallSide < 0) maxLat = PIT_LANE.wall - 0.25;
      else minLat = PIT_LANE.wall + 0.25;
    }
    const sin = Math.sin(this.pose.yaw);
    const cos = Math.cos(this.pose.yaw);
    const along = sin * f.tx + cos * f.tz;
    const across = -sin * f.tz + cos * f.tx;
    let depth = 0;
    let side = 0;
    let cx = 0;
    let cy = 0;
    for (let c = 0; c < 4; c++) {
      const bx = c < 2 ? HALF_LENGTH_FRONT : -HALF_LENGTH_REAR;
      const by = c % 2 === 0 ? -HALF_BODY : HALF_BODY;
      const cLat = lat + across * bx + along * by;
      const over = Math.max(cLat - maxLat, minLat - cLat);
      if (over > depth) {
        depth = over;
        side = cLat > maxLat ? 1 : -1;
        cx = bx;
        cy = by;
      }
    }
    if (depth <= 0) return;
    this.pose.x += f.tz * side * depth;
    this.pose.z -= f.tx * side * depth;

    // Inward normal in the body frame, then a rigid-body impulse with Coulomb friction.
    const nx = -side * across;
    const ny = -side * along;
    const vn = (this.u - this.yawRate * cy) * nx + (this.w + this.yawRate * cx) * ny;
    if (vn >= 0) return;
    const rn = cx * ny - cy * nx;
    const j = (-1.22 * vn) / (1 / MASS + (rn * rn) / YAW_INERTIA);
    const tx = -ny;
    const ty = nx;
    const vt = (this.u - this.yawRate * cy) * tx + (this.w + this.yawRate * cx) * ty;
    const rt = cx * ty - cy * tx;
    const jt = MathUtils.clamp(-vt / (1 / MASS + (rt * rt) / YAW_INERTIA), -0.18 * j, 0.18 * j);
    this.u += (j * nx + jt * tx) / MASS;
    this.w += (j * ny + jt * ty) / MASS;
    this.yawRate += ((rn * j + rt * jt) / YAW_INERTIA) * 0.7;
    this.impact.strength = -vn;
    this.impact.x = cx;
    this.impact.y = cy;
  }

  private savePose(): void {
    this.pose.pitch = this.pitch;
    this.pose.roll = this.roll;
    this.pose.heave = this.heave - STATIC_SAG;
  }
}

/** Metres to the next DRS zone, 0 inside one. */
/** DRS can be asked for this many metres before a zone. */
export const DRS_ARM = 600;

function drsAhead(spline: SpaSpline, s: number): number {
  let ahead = spline.length;
  for (const [a, b] of DRS_ZONES) {
    if (spline.inRange(s, a, b)) return 0;
    ahead = Math.min(ahead, (a - s + spline.length) % spline.length);
  }
  return ahead;
}
