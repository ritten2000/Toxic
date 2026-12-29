import { CAR, FULL_TUNE, type CarTune } from '../physics/VehiclePhysics.ts';
import { CORNERS, SpaSpline } from './SpaSpline.ts';

/** Anything that knows how fast the corners can be taken, m/s. */
export interface CornerSpeeds {
  at(s: number): number;
}

export interface CornerTip {
  readonly number: number;
  readonly name: string;
  /** Slowest point of the corner, metres from the start line. */
  readonly apex: number;
  /** Where the steering starts. Distance boards count down to this point. */
  readonly turnIn: number;
  /** Where to brake on a dry road, or null when lifting or full throttle is enough. */
  readonly brakeAt: number | null;
  /** 1 to the right, -1 to the left. */
  readonly side: 1 | -1;
  /** Speed at the apex, km/h, rounded to 5. */
  readonly speed: number;
  readonly gear: number;
}

/** Less speed to lose than this, km/h, is no braking zone. */
const BRAKE_FROM = 18;
const STEP = 2;

/** Speed a car on the limit really carries: the corner limit, reached with the engine's power against drag. */
function lapSpeeds(speeds: CornerSpeeds, n: number, tune: Readonly<CarTune>): Float32Array {
  const v = new Float32Array(n);
  let now = 60;
  for (let i = 0; i < n * 2; i++) {
    const push = Math.min((CAR.power * tune.power) / now, CAR.maxDrive * tune.drive) - 0.6125 * CAR.dragArea * tune.drag * now * now;
    now = Math.min(speeds.at((i % n) * STEP), Math.sqrt(now * now + (2 * push * STEP) / CAR.mass));
    v[i % n] = now;
  }
  return v;
}

/** Works out direction, gear and braking point of every named corner from the speed profile. */
export function buildCornerGuide(spline: SpaSpline, speeds: CornerSpeeds, tune: Readonly<CarTune> = FULL_TUNE): CornerTip[] {
  const f = SpaSpline.createFrame();
  const n = Math.floor(spline.length / STEP);
  const lap = lapSpeeds(speeds, n, tune);
  const speedAt = (s: number): number => lap[Math.floor(spline.wrap(s) / STEP) % n]!;
  return CORNERS.map((corner, i) => {
    let apex = corner.s;
    let bend = 0;
    for (let d = -60; d <= 60; d += STEP) {
      const k = spline.sample(corner.s + d, f).curvature;
      if (Math.abs(k) > Math.abs(bend)) {
        bend = k;
        apex = corner.s + d;
      }
    }
    let turnIn = apex;
    while (apex - turnIn < 120 && spline.sample(turnIn - STEP, f).curvature * Math.sign(bend) > Math.abs(bend) * 0.3) turnIn -= STEP;
    // The car is slowest near the tightest point, not always on it.
    let slowest = apex;
    for (let d = -50; d <= 50; d += STEP) if (speedAt(apex + d) < speedAt(slowest)) slowest = apex + d;
    const slow = speedAt(slowest);
    // Braking starts where the car is fastest on the way in.
    let brake = slowest;
    for (let at = slowest; at >= turnIn - 220; at -= STEP) if (speedAt(at) > speedAt(brake) + 0.3) brake = at;
    const speed = Math.round((slow * 3.6) / 5) * 5;
    const gear = CAR.gears.findIndex((top) => speed <= top * tune.gears * 0.96);
    return {
      number: i + 1, name: corner.name, apex: spline.wrap(apex), turnIn: spline.wrap(turnIn),
      brakeAt: (speedAt(brake) - slow) * 3.6 > BRAKE_FROM ? spline.wrap(brake) : null,
      side: bend > 0 ? 1 : -1, speed, gear: gear < 0 ? CAR.gears.length : gear + 1,
    };
  });
}

/** Arrow in a 24 by 24 box for a bend to the right, the tighter the slower; mirror it for a left-hander. */
export function cornerArrow(tip: CornerTip): string {
  if (tip.speed <= 100) return 'M7 21V9a5 5 0 0 1 10 0v8M12.5 13L17 17.8 21.5 13';
  if (tip.speed <= 180) return 'M7 21v-8a4 4 0 0 1 4-4h8M14.6 4.4L19.4 9 14.6 13.6';
  return 'M9 21v-7L18 5M11 4.6h7.4V12';
}

/** One line of advice: "Gear 2, 120 km/h" or "Flat out". */
export function cornerAdvice(tip: CornerTip): string {
  return tip.brakeAt === null ? 'Flat out' : `Gear ${tip.gear}, ${tip.speed} km/h`;
}
