import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { friendColours, nextFriend, paceReader, readFriends } from '../src/career/Friends.ts';
import { CUP_FROM, Career, SERIES, friendEvent, SETUP_IDS, UPGRADE_IDS, type SetupId } from '../src/career/Career.ts';
import { Mission, type MissionView } from '../src/career/Missions.ts';
import { GyroController } from '../src/controls/GyroController.ts';
import { DriverAids } from '../src/controls/DriverAids.ts';
import { Autopilot, pedalPressure } from '../src/controls/InputManager.ts';
import { LapTiming } from '../src/physics/LapTiming.ts';
import { Surface, TrackSurface } from '../src/physics/TrackSurface.ts';
import { FULL_TUNE, VehiclePhysics } from '../src/physics/VehiclePhysics.ts';
import { SHIFT_LENGTH, SHIFT_TAKE } from '../src/audio/ShiftTake.ts';
import { ENGINE_TAKE, FRAME } from '../src/audio/EngineTake.ts';
import { GrainPlayer, engineNote } from '../src/audio/GrainPlayer.ts';
import { RivalCar } from '../src/audio/RivalCar.ts';
import { LIVERY_IDS } from '../src/cars/Liveries.ts';
import { Noise } from '../src/core/Noise.ts';
import { bestCompound, roadGrip, compoundGrip, temperatureGrip, wearGrip } from '../src/physics/Tyres.ts';
import { Engineer, type Telemetry } from '../src/race/Engineer.ts';
import { Field, slipstream } from '../src/race/Opponents.ts';
import { PIT_STOP_TIME, PitBox } from '../src/race/PitBox.ts';
import { RACE_DEFAULTS, RaceWeekend, STOP_PENALTY, type RaceSettings } from '../src/race/RaceWeekend.ts';
import { PitPilot } from '../src/race/PitPilot.ts';
import { Replay } from '../src/race/Replay.ts';
import { GhostRecorder, cleanName, decodeGhost, encodeGhost, ghostAt, ghostTimeAt, type Ghost } from '../src/race/Ghost.ts';
import { drawnSpin, spinBlur } from '../src/shaders/TyreTread.ts';
import { buildCornerGuide } from '../src/track/CornerGuide.ts';
import { BOX_LAT, CORNERS, DRS_ZONES, PIT_LANE, SpaSpline, pitBox } from '../src/track/SpaSpline.ts';
import { WeatherSystem } from '../src/weather/WeatherSystem.ts';

const DT = 1 / 120;
const spline = new SpaSpline();

function world(wetness = 0, puddles = 0) {
  const surface = new TrackSurface(spline);
  Object.assign(surface.condition, { wetness, puddles, dryLine: 0 });
  const car = new VehiclePhysics(spline, surface);
  return { surface, car, timing: new LapTiming(spline), pilot: new Autopilot(spline) };
}

const idle = { steer: 0, throttle: 0, brake: 0, drs: false };

/** Drives until `laps` timed laps are complete. */
function drive(wetness: number, laps: number) {
  const { car, timing, pilot } = world(wetness, wetness * 0.8);
  car.freshTyres(bestCompound(wetness, 0));
  pilot.solve(roadGrip(wetness));
  timing.restart(car.projection.s);
  const input = { ...idle };
  const seen = { hits: 0, top: 0, sparks: 0, brake: 0, maxTyre: 0, invalid: 0 };
  for (let i = 0; i < 120 * 600 && timing.lap <= laps; i++) {
    pilot.drive(car, input);
    car.step(DT, input);
    timing.update(DT, car);
    assert.ok(Number.isFinite(car.u + car.w + car.yawRate + car.pose.x), 'state stays finite');
    if (car.impact.strength > 1) seen.hits++;
    if (!timing.lapValid) seen.invalid++;
    if (car.plankContact > 0.05) seen.sparks++;
    seen.top = Math.max(seen.top, car.speed * 3.6);
    seen.brake = Math.max(seen.brake, car.wheels[0].brakeTemp);
    seen.maxTyre = Math.max(seen.maxTyre, car.wheels[2].tyreTemp);
  }
  return { car, timing, seen };
}

test('circuit is closed, near 7 km, with Spa-like relief', () => {
  assert.ok(Math.abs(spline.length - 7004) < 30, `length ${spline.length}`);
  const rise = Math.max(...spline.py) - Math.min(...spline.py);
  assert.ok(rise > 95 && rise < 108, `relief ${rise}`);
  assert.ok(Math.max(...spline.slope) > 0.13, 'Raidillon is steep');
  const n = spline.count;
  const gap = Math.hypot(spline.px[0]! - spline.px[n - 1]!, spline.pz[0]! - spline.pz[n - 1]!);
  assert.ok(gap < spline.spacing * 1.1, 'no seam');
});

test('projection inverts sampling, including off the centre line', () => {
  const f = SpaSpline.createFrame();
  const p = { s: 0, lat: 0, index: -1 };
  for (let s = 3; s < spline.length; s += 97.3) {
    for (const lat of [-6, 0, 5]) {
      spline.sample(s, f);
      p.index = -1;
      spline.project(f.x - f.tz * lat, f.z + f.tx * lat, -1, p);
      assert.ok(Math.abs(p.lat - lat) < 0.15, `lat at ${s}: ${p.lat} vs ${lat}`);
      assert.ok(Math.abs(spline.delta(s, p.s)) < 0.6, `s at ${s}: ${p.s}`);
    }
  }
});

test('barriers of neighbouring sections never cross', () => {
  const L: [number, number][] = [];
  for (let i = 0; i < spline.count; i += 3) {
    for (const [side, ext] of [[-1, spline.extentL], [1, spline.extentR]] as const) {
      const lat = side * ext[i]!;
      const x = spline.px[i]! - spline.tz[i]! * lat;
      const z = spline.pz[i]! + spline.tx[i]! * lat;
      L.push([x, z]);
      const p = spline.project(x, z, -1, { s: 0, lat: 0, index: -1 });
      assert.ok(Math.abs(p.lat) > spline.halfWidth[p.index]! + 1, `barrier at sample ${i} lies on the road at ${p.s}`);
    }
  }
  assert.ok(L.length > 2000);
});

test('dry laps are clean and realistic', () => {
  const { timing, seen } = drive(0, 2);
  assert.ok(timing.bestLap > 100 && timing.bestLap < 125, `lap ${timing.bestLap}`);
  assert.equal(seen.hits, 0);
  assert.equal(seen.invalid, 0);
  assert.ok(seen.top > 350 && seen.top < 385, `top speed ${seen.top}`);
  assert.ok(seen.sparks > 100, 'plank strikes occur');
  assert.ok(seen.brake > 600, `disc peak ${seen.brake}`);
  assert.ok(seen.maxTyre > 70 && seen.maxTyre < 125, `tyre peak ${seen.maxTyre}`);
});

test('standing water costs time but stays drivable', () => {
  const { timing, seen } = drive(1, 1);
  assert.ok(timing.lastLap > 118 && timing.lastLap < 134, `wet lap ${timing.lastLap}`);
  assert.equal(seen.hits, 0);
});

test('braking transfers load forward and cornering loads the outside', () => {
  const { car } = world();
  car.reset(1500, 0, 70);
  for (let i = 0; i < 20; i++) car.step(DT, idle);
  // Compare shares, not absolute load: downforce bleeds away as the car slows.
  const frontShare = (): number => (car.wheels[0].load + car.wheels[1].load) / car.wheels.reduce((a, w) => a + w.load, 0);
  const before = frontShare();
  for (let i = 0; i < 30; i++) car.step(DT, { ...idle, brake: 1 });
  assert.ok(frontShare() > before + 0.06, `front share ${before} -> ${frontShare()}`);
  assert.ok(car.pose.pitch > 0, 'nose dips');
  car.reset(1500, 0, 50);
  for (let i = 0; i < 45; i++) car.step(DT, { ...idle, steer: 0.6 });
  assert.ok(car.yawRate > 0 && car.gLat > 0.5, 'positive steer turns right');
  assert.ok(car.wheels[0].load > car.wheels[1].load, 'left tyres carry a right turn');
});

test('downforce grows with the square of speed', () => {
  const load = (v: number): number => {
    const { car } = world();
    car.reset(1600, 0, v);
    let sum = 0;
    for (let i = 0; i < 60; i++) {
      car.u = v;
      car.step(DT, idle);
      if (i >= 30) sum += car.wheels.reduce((a, w) => a + w.load, 0) / 30;
    }
    return sum;
  };
  const base = load(5);
  const ratio = (load(80) - base) / (load(40) - base);
  assert.ok(ratio > 3.3 && ratio < 4.8, `ratio ${ratio}`);
});

test('barrier hits stop the car inside the circuit', () => {
  const { car } = world();
  car.reset(1700, 0, 60);
  let strongest = 0;
  for (let i = 0; i < 480; i++) {
    car.step(DT, { ...idle, steer: 0.7, throttle: 1 });
    strongest = Math.max(strongest, car.impact.strength);
    assert.ok(Math.abs(car.projection.lat) < 36);
  }
  assert.ok(strongest > 3, `impact ${strongest}`);
});

test('the car stops at the face of the tyre stacks, not at the rail behind them', () => {
  const { car, surface } = world();
  const i = surface.stackL.findIndex((d) => d > 0.99);
  assert.ok(i >= 0);
  car.reset(i * spline.spacing, -(spline.extentL[i]! - 4), 5);
  let hit = false;
  for (let step = 0; step < 240; step++) {
    car.step(DT, { ...idle, steer: -0.6, throttle: 0.3 });
    const { index, lat } = car.projection;
    assert.ok(-lat <= spline.extentL[index]! - surface.stackL[index]! - 0.9, `body inside the stacks at step ${step}`);
    hit ||= car.impact.strength > 0;
  }
  assert.ok(hit, 'the car never reached the stacks');
  for (const depth of [surface.stackL, surface.stackR]) {
    depth.forEach((d, k) => assert.ok(Math.abs(d - depth[(k + 1) % depth.length]!) < 0.35, 'step in the contact line'));
  }
});

test('leaving the track deletes the lap; kerbs do not', () => {
  const { car, timing, surface } = world();
  timing.restart(spline.length - 5);
  car.reset(spline.length - 5, 0, 40);
  for (let i = 0; i < 60; i++) {
    car.step(DT, idle);
    timing.update(DT, car);
  }
  assert.ok(timing.running && timing.lapValid);
  car.reset(1700, spline.sample(1700, SpaSpline.createFrame()).halfWidth + 6, 30);
  car.step(DT, idle);
  timing.update(DT, car);
  assert.equal(timing.lapValid, false);
  const kerb = surface.kerbR.findIndex((k) => k > 0.9);
  const f = spline.sample(kerb * spline.spacing, SpaSpline.createFrame());
  const s = surface.sample(f, kerb * spline.spacing, f.halfWidth + 0.7, f.x, f.z, TrackSurface.createSample());
  assert.equal(s.id, Surface.Kerb);
});

test('pit lane limits speed', () => {
  const { car } = world();
  car.reset(spline.length - 40, PIT_LANE.inner + 3, 20);
  let steer = 0;
  for (let i = 0; i < 240; i++) {
    car.step(DT, { ...idle, throttle: 1, steer });
    steer = Math.max(-1, Math.min(1, (PIT_LANE.inner + 3 - car.projection.lat) * 0.2));
  }
  assert.ok(car.inPitLane);
  assert.ok(car.speed * 3.6 < 86, `pit speed ${car.speed * 3.6}`);
});

test('weather soaks the track, then a dry line forms', () => {
  const c = { wetness: 0, puddles: 0, dryLine: 0 };
  const w = new WeatherSystem(c);
  const run = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i++) w.update(1 / 30);
  };
  w.set('heavy');
  run(60);
  assert.ok(c.wetness > 0.95 && c.puddles > 0.8 && c.dryLine === 0);
  w.set('drying');
  run(60);
  assert.ok(c.dryLine > 0.6 && c.wetness > 0.2, JSON.stringify(c));
  w.set('dry');
  run(240);
  assert.ok(c.wetness < 0.02 && c.puddles < 0.02);
});

test('tilt: right edge down steers right in both landscape directions', () => {
  // Device upright (beta 90) is portrait; landscape-primary turns its top to the left.
  assert.ok(Math.abs(GyroController.screenTilt(0, -90, 90)) < 1e-6, 'level, landscape-primary');
  assert.ok(Math.abs(GyroController.screenTilt(0, 90, 270)) < 1e-6, 'level, landscape-secondary');
  // Landscape-primary: the screen's right edge is the device's bottom edge; bottom lower means beta > 0.
  assert.ok(GyroController.screenTilt(20, -80, 90) > 15);
  assert.ok(GyroController.screenTilt(-20, 80, 270) > 15);
  assert.ok(GyroController.screenTilt(0, 20, 0) > 15, 'portrait');
});

/** Records the autopilot's second lap, with the true positions for comparison. */
function recordLap() {
  const { car, timing, pilot } = world();
  pilot.solve(1);
  timing.restart(car.projection.s);
  const recorder = new GhostRecorder(spline);
  const truth: { t: number; x: number; z: number }[] = [];
  let ghost: Ghost | null = null;
  timing.onLapStart = (over) => {
    if (ghost) return;
    truth.length = 0;
    recorder.begin(over, car.projection.s, car.projection.lat, car.pose.yaw - car.frame.heading);
  };
  timing.onLapFinish = (time) => (ghost = recorder.finish(time, { weather: 'dry', livery: 'monzaEspresso', name: ' Zoë\u0000 🏁 ' }));
  const input = { ...idle };
  for (let i = 0; i < 120 * 400 && timing.lap < 2; i++) {
    pilot.drive(car, input);
    car.step(DT, input);
    timing.update(DT, car);
    if (!timing.running || ghost) continue;
    recorder.record(timing.time, car.projection.s, car.projection.lat, car.pose.yaw - car.frame.heading);
    truth.push({ t: timing.time, x: car.pose.x, z: car.pose.z });
  }
  assert.ok(ghost, 'a lap was recorded');
  return { ghost: ghost as Ghost, truth };
}

test('a shared ghost survives the link and drives the recorded line', async () => {
  const { ghost, truth } = recordLap();
  const code = await encodeGhost(ghost, spline.length);
  assert.match(code, /^z[\w-]+$/);
  assert.ok(code.length < 2200, `link code has ${code.length} characters`);
  const back = await decodeGhost(code, spline.length);
  assert.ok(Math.abs(back.time - ghost.time) < 0.0006);
  assert.deepEqual([back.weather, back.livery, back.name], ['dry', 'monzaEspresso', 'Zoë 🏁']);
  const f = SpaSpline.createFrame();
  const pose = { s: 0, lat: 0, yaw: 0 };
  let worst = 0;
  assert.ok(truth.length > 120 * 60, 'the whole lap is compared');
  for (const p of truth) {
    ghostAt(back, p.t, pose);
    spline.sample(pose.s, f);
    worst = Math.max(worst, Math.hypot(f.x - f.tz * pose.lat - p.x, f.z + f.tx * pose.lat - p.z));
  }
  assert.ok(worst < 0.6, `ghost is at most ${worst.toFixed(2)} m from the real car`);
  assert.ok(Math.abs(ghostTimeAt(back, ghostAt(back, 60, pose).s) - 60) < 0.05, 'the gap to itself is zero');
  console.log(`ghost link: ${code.length} characters, worst error ${worst.toFixed(2)} m, lap ${ghost.time.toFixed(3)}`);
  if (process.env.GHOST_OUT) (await import('node:fs')).writeFileSync(process.env.GHOST_OUT, code);
});

test('damaged and foreign ghost links are refused', async () => {
  const code = await encodeGhost(recordLap().ghost, spline.length);
  await assert.rejects(decodeGhost(code.slice(0, code.length / 2), spline.length));
  await assert.rejects(decodeGhost(code, spline.length + 40));
  await assert.rejects(decodeGhost('zAAAA', spline.length));
  await assert.rejects(decodeGhost('<script>', spline.length));
  // A few bytes that would unpack to megabytes.
  const bomb = await new Response(new Blob([new Uint8Array(5e6)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
  await assert.rejects(decodeGhost(`z${Buffer.from(bomb).toString('base64url')}`, spline.length), /too large/);
  assert.equal(cleanName('  a\u202eb\nc'.padEnd(60, 'x')).length, 16);
});

test('noise is deterministic, bounded and differs per seed', () => {
  const a = new Noise(7);
  const b = new Noise(7);
  const c = new Noise(8);
  let different = 0;
  for (let i = 0; i < 4000; i++) {
    const x = (i * 0.37) % 91 - 40;
    const y = (i * 0.73) % 53 - 20;
    assert.equal(a.simplex2(x, y), b.simplex2(x, y));
    assert.equal(a.fbm3(x, y, i * 0.01, 3), b.fbm3(x, y, i * 0.01, 3));
    if (a.simplex2(x, y) !== c.simplex2(x, y)) different++;
    for (const v of [a.simplex2(x, y), a.simplex3(x, y, 2.5), a.fbm2(x, y, 4)]) assert.ok(Math.abs(v) <= 1.05, `noise ${v}`);
    const v = a.value2(x, y);
    assert.ok(v >= 0 && v <= 1, `value noise ${v}`);
  }
  assert.ok(different > 3500);
  assert.ok(Math.abs(a.tile2(0.3, 2.2, 16) - a.tile2(16.3, 18.2, 16)) < 1e-9, 'tiles without a seam');
});

test('every compound has its own place', () => {
  assert.ok(compoundGrip('soft', 0) > compoundGrip('medium', 0) && compoundGrip('medium', 0) > compoundGrip('wet', 0) + 0.08);
  assert.ok(compoundGrip('wet', 1) > compoundGrip('medium', 1) + 0.2);
  assert.ok(temperatureGrip('medium', 30) < 0.87 && temperatureGrip('medium', 92) === 1);
  assert.ok(wearGrip(0.6) - wearGrip(1) > 0.18 && wearGrip(0) - wearGrip(0.6) < 0.07, 'slow loss, then a cliff');
  assert.equal(bestCompound(1, 0), 'wet');
  assert.equal(bestCompound(0, 0, 3), 'soft');
  assert.equal(bestCompound(0, 0, 20), 'medium');
});

test('a stop in the pit lane takes its time and fits the chosen tyres', () => {
  const { car, surface } = world();
  const pit = new PitBox();
  car.reset(PIT_LANE.start + PIT_LANE.taper + 60, PIT_LANE.inner + 4);
  for (const w of car.wheels) w.wear = 0.8;
  pit.choice = 'soft';
  let time = 0;
  car.step(DT, idle);
  assert.ok(car.inPitLane);
  while (!pit.update(DT, car, surface.condition, 5) && time < 10) time += DT;
  assert.ok(Math.abs(time - PIT_STOP_TIME) < 0.05, `stop of ${time}`);
  assert.equal(car.compound, 'soft');
  assert.equal(car.tyreWear, 0);
});

test('the crew never sends a car out on tyres that do not suit the road', () => {
  const pit = new PitBox();
  const { condition } = new TrackSurface(spline);
  for (const [choice, wetness, laps, expected] of [
    ['soft', 1, 3, 'wet'], ['medium', 1, 20, 'wet'], ['auto', 1, 3, 'wet'],
    ['wet', 0, 3, 'soft'], ['wet', 0, 20, 'medium'], ['auto', 0, 20, 'medium'],
    ['soft', 0, 20, 'soft'], ['medium', 0, 3, 'medium'], ['wet', 1, 3, 'wet'],
  ] as const) {
    pit.choice = choice;
    Object.assign(condition, { wetness, dryLine: 0 });
    assert.equal(pit.pick(condition, laps), expected, `${choice} on a road with ${wetness} water, ${laps} laps to go`);
  }
});

/** Runs a whole race with the autopilot in the player's car. */
function race(settings: Partial<RaceSettings>, weather: 'dry' | 'heavy') {
  const { car, surface, pilot } = world();
  new WeatherSystem(surface.condition).snap(weather);
  const weekend = new RaceWeekend(spline, {
    message: () => undefined,
    place: (s, lat, speed) => car.reset(s, Number.isNaN(lat) ? 0 : lat, speed),
    phase: () => undefined,
    standings: () => undefined,
  });
  weekend.start({ ...RACE_DEFAULTS, ...settings }, 'nordicSlate', LIVERY_IDS, surface.condition);
  return { car, surface, pilot, weekend };
}

test('qualifying decides the grid and nobody moves before the lights go out', () => {
  const { car, surface, weekend } = race({ free: false, opponents: 12, laps: 3, qualifying: true, weather: 'dry', level: 'fast' }, 'dry');
  const phase = (): string => weekend.phase;
  assert.equal(phase(), 'qualifying');
  assert.equal(weekend.order.length, LIVERY_IDS.length);
  const fifth = weekend.order[4]!.qualifying;
  weekend.qualified(fifth - 0.01, false);
  assert.equal(weekend.player!.position, LIVERY_IDS.length, 'a deleted lap does not count');
  weekend.qualified(fifth - 0.01, true);
  assert.equal(weekend.player!.position, 5);
  weekend.toGrid(surface.condition);
  assert.equal(weekend.player!.grid, 5);
  let released = 0;
  weekend.tour(2);
  for (let i = 0; i < 120 * 1.9; i++) weekend.update(DT, car, surface.condition);
  assert.ok(weekend.touring && weekend.lights === 0, 'the lights wait for the camera');
  weekend.tour(0);
  assert.ok(!weekend.touring, 'skipped');
  for (let i = 0; i < 120 * 12 && phase() === 'grid'; i++) {
    weekend.update(DT, car, surface.condition);
    released = weekend.time;
    assert.ok(weekend.field.cars.every((c) => c.v === 0), 'no jump start');
  }
  assert.equal(phase(), 'racing');
  assert.equal(released, 0);
});

test('a race runs clean: no overlapping cars, no leaps, everyone classified', () => {
  const { car, surface, pilot, weekend } = race({ free: false, opponents: 12, laps: 3, qualifying: false, weather: 'dry', level: 'fast' }, 'dry');
  car.freshTyres('soft');
  const input = { ...idle };
  let overlap = 0;
  let passes = 0;
  let before = '';
  for (let i = 0; i < 120 * 900 && weekend.order.some((e) => e.finish === 0); i++) {
    if (!weekend.locked) {
      weekend.field.guide(weekend.player!.racer, pilot.guide);
      pilot.drive(car, input);
      car.step(DT, input);
    }
    weekend.update(DT, car, surface.condition);
    const { cars } = weekend.field;
    for (let a = 0; a < cars.length; a++) {
      const p = cars[a]!;
      assert.ok(Math.abs(spline.delta(p.prevS, p.s) - p.v * DT) < 0.5, 'no teleporting');
      for (let b = a + 1; b < cars.length; b++) {
        if (Math.abs(spline.delta(p.s, cars[b]!.s)) < 4.4 && Math.abs(p.lat - cars[b]!.lat) < 1.5) overlap++;
      }
    }
    if (i % 240 === 0) {
      const now = weekend.order.map((e) => e.livery).join();
      if (before && now !== before) passes++;
      before = now;
    }
  }
  assert.equal(overlap, 0);
  assert.ok(passes > 5, `the order changed ${passes} times`);
  const results = weekend.results();
  assert.deepEqual(results.map((r) => r.position), LIVERY_IDS.map((_, i) => i + 1));
  const laps = weekend.order.filter((e) => e.car).map((e) => e.bestLap);
  assert.ok(Math.min(...laps) > 105 && Math.max(...laps) < 125, `opponents lap in ${laps.map((t) => t.toFixed(1)).join()}`);
  assert.ok(!weekend.assisted);
});

test('nobody goes through the pit wall: not on the way in, not side by side and not after a push', () => {
  const { surface, weekend, car: player } = race({ free: false, opponents: 12, laps: 10, qualifying: false, weather: 'dry', level: 'fast' }, 'dry');
  const { field } = weekend;
  field.release();
  field.cars.forEach((car, i) => {
    field.place(car, 6200 - i * 11, i % 2 === 0 ? -3 : 3, 55);
    car.wear = 0.9;
    car.reaction = -1;
  });
  let nearest = Infinity;
  let jump = 0;
  for (let i = 0; i < 120 * 90; i++) {
    const before = field.cars.map((c) => c.lat);
    field.step(DT, surface.condition, null);
    if (i % 60 === 0) {
      // A player who rams the cars in the lane.
      const target = field.cars.find((c) => c.pitting && spline.walled(c.s));
      if (target) {
        player.reset(target.s - 1, target.lat + 1, target.v + 5);
        field.collide(player);
      }
    }
    field.cars.forEach((c, k) => {
      if (spline.walled(c.s)) nearest = Math.min(nearest, Math.abs(c.lat - PIT_LANE.wall));
      jump = Math.max(jump, Math.abs(c.lat - before[k]!));
    });
  }
  assert.ok(nearest > 1.1, `a car came within ${nearest.toFixed(2)} m of the middle of the wall`);
  assert.ok(jump < 2, `a car jumped ${jump.toFixed(1)} m sideways`);
  assert.ok(field.cars.every((c) => c.stops === 1), `stops: ${field.cars.map((c) => c.stops).join()}`);
});

test('a shove along the pit wall leaves the player on the same side', () => {
  for (const lat of [PIT_LANE.wall - 1.6, PIT_LANE.wall + 1.6]) {
    const { car } = world();
    car.reset(6990, lat, 20);
    car.step(DT, idle);
    car.bump(0, lat < PIT_LANE.wall ? 2.5 : -2.5, 0, 0, 0, 0);
    for (let i = 0; i < 3; i++) car.step(DT, idle);
    assert.equal(Math.sign(car.projection.lat - PIT_LANE.wall), Math.sign(lat - PIT_LANE.wall));
  }
});

test('opponents choose wets in the rain and come in when the tyres are gone', () => {
  const wet = race({ free: false, opponents: 12, laps: 3, qualifying: false, weather: 'heavy', level: 'fast' }, 'heavy');
  assert.ok(wet.weekend.field.cars.every((c) => c.compound === 'wet'));
  const dry = race({ free: false, opponents: 12, laps: 10, qualifying: false, weather: 'dry', level: 'fast' }, 'dry');
  const { field } = dry.weekend;
  field.release();
  const [car] = field.cars;
  field.cars.length = 1;
  field.place(car!, 5000, 0, 60);
  car!.wear = 0.9;
  car!.reaction = -1;
  let stood = 0;
  for (let i = 0; i < 120 * 90; i++) {
    field.step(DT, dry.surface.condition, null);
    if (car!.pitting && car!.v === 0) stood += DT;
  }
  assert.equal(car!.stops, 1);
  assert.ok(stood > 2 && stood < 4, `stood for ${stood}`);
  assert.ok(!car!.pitting && car!.wear < 0.2);
});

test('the tow needs speed, a car ahead and the same line', () => {
  assert.ok(slipstream(12, 0, 80) > 0.9);
  assert.equal(slipstream(12, 3, 80), 0);
  assert.equal(slipstream(80, 0, 80), 0);
  assert.equal(slipstream(12, 0, 10), 0);
  const top = (tow: number): number => {
    const { car } = world();
    car.reset(1500, 0, 80);
    car.slipstream = tow;
    for (let i = 0; i < 120 * 5; i++) car.step(DT, { ...idle, throttle: 1 });
    return car.speed;
  };
  assert.ok(top(1) > top(0) + 2, `tow ${top(1)} vs ${top(0)}`);
});

test('engine note climbs with revs and with speed', () => {
  for (let rpm = 0; rpm < 12_000; rpm += 200) assert.ok(engineNote(rpm + 200, 50) > engineNote(rpm, 50));
  // The same revs in a higher gear sound higher, and one gear covers a clear interval.
  assert.ok(engineNote(11_000, 90) > engineNote(11_000, 30) * 1.1);
  assert.ok(engineNote(11_600, 60) > engineNote(9600, 50) * 1.35);
  assert.equal(engineNote(-5, 0), 0);
});

test('the recorded engine plays at the asked pitch and falls silent', () => {
  // A stand-in for the recording: a plain wave at the pitch that is written down for every spot.
  const rate = 8000;
  const last = ENGINE_TAKE.at(-1)!;
  const samples = new Float32Array(Math.ceil((last.start + last.notes.length * FRAME + 0.2) * rate));
  for (const { start, notes } of ENGINE_TAKE) {
    let phase = 0;
    for (let i = 0; i < (notes.length + 2) * FRAME * rate; i++) {
      phase += (2 * Math.PI * notes[Math.min(notes.length - 1, Math.round(i / rate / FRAME))]!) / rate;
      samples[Math.floor(start * rate) + i] = Math.sin(phase);
    }
  }
  // The phone often plays at another rate than that of the recording.
  for (const speaker of [rate, 48_000]) for (const note of [300, 450, 620]) {
    const out = new Float32Array(speaker * 2);
    const player = new GrainPlayer(samples, rate, 1, speaker);
    player.render(out, note);
    let crossings = 0;
    let power = 0;
    for (let i = 1; i < out.length; i++) {
      if (out[i - 1]! < 0 && out[i]! >= 0) crossings++;
      power += out[i]! ** 2;
    }
    assert.ok(Math.abs(crossings / 2 / note - 1) < 0.04, `${note} Hz sounds as ${crossings / 2}`);
    assert.ok(Math.abs(Math.sqrt(power / out.length) - 0.2) < 0.04, `${note} Hz is steady`);
  }
  const player = new GrainPlayer(samples, rate, 1);
  const out = new Float32Array(rate);
  player.render(out, 300);
  player.render(out, 0);
  assert.ok(out.every((x) => x === 0));
});

test('the engine of an opponent does not jump while it holds its speed, nor from car to car in a pack', () => {
  const ear = new RivalCar();
  const cars = [{ index: 0, v: 77, d: 5 }, { index: 1, v: 70, d: 5 }];
  let swaps = 0;
  for (let i = 0; i < 600; i++) {
    cars[0]!.v = 77 + 0.6 * Math.sin(i * 0.7);
    for (const car of cars) car.d = 5 + 2 * Math.sin(i * 0.3 + car.index * 3);
    const [who, rpm] = [ear.index, ear.rpm];
    ear.follow(1 / 60, cars, (car) => car.d);
    if (i === 0) continue;
    if (ear.index !== who) swaps++;
    else assert.ok(Math.abs(ear.rpm - rpm) < 250, `steady revs at ${i}`);
  }
  assert.equal(swaps, 0);
  assert.equal(ear.follow(1 / 60, [], () => 0), null);
});

test('the corner guide gives sound advice for every named corner', () => {
  const guide = buildCornerGuide(spline, new Autopilot(spline).profile);
  assert.equal(guide.length, CORNERS.length);
  for (const [i, tip] of guide.entries()) {
    assert.ok(tip.gear >= 1 && tip.gear <= 8, tip.name);
    assert.ok(tip.turnIn < tip.apex, `${tip.name}: steering starts before the apex`);
    if (tip.brakeAt !== null) assert.ok(tip.brakeAt < tip.apex && tip.apex - tip.brakeAt < 320, `${tip.name}: brakes at ${tip.brakeAt}`);
    if (i > 0) assert.ok(tip.apex > guide[i - 1]!.apex, `${tip.name} follows the corner before it`);
  }
  const named = (name: string) => guide.find((t) => t.name === name)!;
  assert.equal(named('La Source').side, 1);
  assert.equal(named('Pouhon').side, -1);
  assert.equal(named('Blanchimont').brakeAt, null);
});

test('wheels are drawn at their own speed when slow and never faster than the eye can follow', () => {
  assert.equal(drawnSpin(5), 5);
  assert.equal(drawnSpin(-5), -5);
  let last = 0;
  for (let w = 0; w <= 300; w += 5) {
    const drawn = drawnSpin(w);
    assert.ok(drawn >= last);
    // Ten spokes: less than half a gap per picture at 60 a second.
    assert.ok(drawn / 60 < Math.PI / 10);
    last = drawn;
  }
  assert.equal(spinBlur(0), 0);
  assert.equal(spinBlur(300), 1);
});

test('tilt ignores trembling hands at speed, yet a firm turn gives full lock', () => {
  const gyro = new GyroController();
  let worst = 0;
  for (let i = 0; i < 600; i++) {
    gyro.follow(2.2 * Math.sin(i / 15) + Math.sin(i / 4), 1 / 60);
    worst = Math.max(worst, Math.abs(GyroController.shape(gyro.value, 80)));
  }
  assert.ok(worst < 0.03, `trembling steers ${worst}`);
  for (let i = 0; i < 20; i++) gyro.follow(26, 1 / 60);
  assert.ok(GyroController.shape(gyro.value, 80) > 0.97, 'full lock');
  // Leaning the device back does not weaken the steering: same turn, upright and at 45 degrees.
  const [sin, cos, lean] = [Math.sin(0.35), Math.cos(0.35), Math.SQRT1_2];
  const reading = (scale: number): number => {
    const beta = Math.asin(sin * scale);
    return GyroController.screenTilt((beta * 180) / Math.PI, (-Math.asin((cos * scale) / Math.cos(beta)) * 180) / Math.PI, 90);
  };
  assert.ok(Math.abs(reading(1) - 20) < 1 && Math.abs(reading(lean) - 20) < 1.5, `${reading(1)} ${reading(lean)}`);
});

test('driving help brings a full-throttle, half-hearted driver round the lap', () => {
  const { car, timing, pilot } = world();
  const aids = new DriverAids(pilot);
  aids.steering = 'low';
  aids.braking = 'full';
  car.freshTyres('medium');
  car.reset(20, spline.sample(20, SpaSpline.createFrame()).racingLine, 40);
  timing.restart(20);
  let off = 0;
  let hits = 0;
  for (let i = 0; i < 120 * 240 && timing.lap <= 1; i++) {
    // Never touches the brake and turns the wheel only two thirds of what the corner needs.
    const input = { ...idle, throttle: 1, steer: pilot.steerFor(car, 0) * 0.67 };
    aids.apply(car, input);
    car.step(DT, input);
    timing.update(DT, car);
    if (Math.abs(car.projection.lat) > car.frame.halfWidth + 1) off += DT;
    if (car.impact.strength > 1) hits++;
  }
  assert.ok(timing.lap > 1, 'lap completed');
  assert.equal(hits, 0);
  assert.ok(off < 1.5, `off the road for ${off} s`);
  // Switched off, the help leaves the input alone.
  aids.steering = aids.braking = 'off';
  const input = { ...idle, throttle: 1, steer: 0.3 };
  aids.apply(car, input);
  assert.deepEqual(input, { ...idle, throttle: 1, steer: 0.3 });
});

test('a slow car drives out of gravel and grass, a fast one is held back', () => {
  const spline = new SpaSpline();
  const surface = new TrackSurface(spline);
  const car = new VehiclePhysics(spline, surface);
  const s = 230;
  const f = spline.sample(s, SpaSpline.createFrame());
  const i = Math.round(s / spline.spacing);
  const lat = -(f.halfWidth + surface.runoffL[i]! + surface.gravelL[i]! / 2);
  const drive = (speed: number, throttle: number, seconds: number): number => {
    car.reset(s, lat, speed);
    for (let t = 0; t < seconds * 120; t++) car.step(1 / 120, { steer: 0, throttle, brake: 0, drs: false });
    return car.speed;
  };
  assert.ok(drive(0, 1, 3) > 8, 'pulls away from standstill');
  assert.ok(drive(45, 0, 1) < 40, 'still slows a fast car');
});

test('the crew brings the car in, changes tyres and hands it back on the road', () => {
  const { car, surface, pilot } = world();
  const crew = new PitPilot(spline, pilot);
  const pit = new PitBox();
  car.reset(5900, spline.sample(5900, SpaSpline.createFrame()).racingLine, 60);
  const input = { ...idle };
  crew.toggle();
  let served = false;
  let hits = 0;
  let time = 0;
  let stood = NaN;
  for (; time < 90 && crew.state !== 'off'; time += DT) {
    crew.update(car, served);
    if (crew.driving) crew.drive(car, [], input);
    else pilot.drive(car, input);
    if (pit.remaining > 0) car.u = car.w = car.yawRate = 0;
    else car.step(DT, input);
    if (car.impact.strength > 0.5) hits++;
    if (pit.update(DT, car, surface.condition, 9)) {
      served = true;
      stood = car.projection.lat;
    }
  }
  assert.ok(served, `no stop: ${crew.state} at ${car.projection.s.toFixed(0)}, ${car.projection.lat.toFixed(1)}`);
  assert.equal(hits, 0, 'touches nothing');
  assert.ok(Math.abs(stood - BOX_LAT) < 0.4, `stood at ${stood.toFixed(1)}, beside the lane`);
  assert.equal(crew.state, 'off');
  assert.ok(Math.abs(car.projection.lat) < car.frame.halfWidth, `back on the road at ${car.projection.lat.toFixed(1)}`);
  assert.ok(time < 60, `took ${time.toFixed(0)} s`);
});

test('every team stops in front of its own garage, between two parked neighbours', () => {
  for (const team of [0, 6, 12]) {
    const { car, surface, pilot } = world();
    const crew = new PitPilot(spline, pilot);
    crew.team = team;
    const pit = new PitBox();
    car.reset(6450, spline.sample(6450, SpaSpline.createFrame()).racingLine, 60);
    crew.toggle();
    const input = { ...idle };
    let served = false;
    let room = Infinity;
    let hits = 0;
    let at = [NaN, NaN, NaN];
    for (let t = 0; t < 60 && crew.state !== 'off'; t += DT) {
      crew.update(car, served);
      if (crew.driving) crew.drive(car, [], input);
      else pilot.drive(car, input);
      const { s, lat } = car.projection;
      if (pit.remaining > 0) {
        car.u = car.w = car.yawRate = 0;
        at = [spline.delta(pitBox(team), s), lat - BOX_LAT, car.pose.yaw - car.frame.heading];
      } else car.step(DT, input);
      if (pit.update(DT, car, surface.condition, 9, Math.abs(crew.toBox(s)) < 1.5)) served = true;
      if (car.impact.strength > 0.3) hits++;
      // Corners of the car against a car in the box before and after ours.
      const angle = car.pose.yaw - car.frame.heading;
      for (const box of [-16, 16]) {
        for (const x of [-2.6, 2.9]) {
          for (const y of [-1, 1]) {
            const ds = spline.delta(pitBox(team), s) + x * Math.cos(angle) + y * Math.sin(angle) - box;
            const dl = lat - x * Math.sin(angle) + y * Math.cos(angle) - BOX_LAT;
            if (Math.abs(ds) < 2.9) room = Math.min(room, Math.abs(dl) - 1);
          }
        }
      }
    }
    assert.ok(served, `team ${team} never stopped`);
    assert.ok(Math.abs(at[0]!) < 1.3 && Math.abs(at[1]!) < 0.35 && Math.abs(Math.atan2(Math.sin(at[2]!), Math.cos(at[2]!))) < 0.06, `team ${team} stood at ${at.map((x) => x.toFixed(3)).join()}, room ${room.toFixed(2)}`);
    assert.ok(room > 0.25, `team ${team} passed its neighbours at ${room.toFixed(2)} m`);
    assert.equal(hits, 0, `team ${team} touched something`);
    assert.equal(crew.state, 'off');
  }
});

test('three opponents, a free drive without a flag, and a penalty for a missed compulsory stop', () => {
  const free = race({ free: true, opponents: 3, laps: 3, qualifying: true, weather: 'dry', level: 'fast' }, 'dry').weekend;
  assert.equal(free.order.length, 4);
  assert.equal(free.phase, 'grid', 'no qualifying');
  assert.equal(free.stopsNeeded, 0);

  const alone = race({ free: true, opponents: 0, laps: 3, qualifying: false, weather: 'dry', level: 'fast' }, 'dry').weekend;
  assert.equal(alone.order.length, 1);
  assert.ok(!alone.traffic);

  // Compulsory stops: jump to the last corner of a twenty lap race.
  const { weekend, car, surface } = race({ free: false, opponents: 3, laps: 20, qualifying: false, weather: 'dry', level: 'fast' }, 'dry');
  assert.equal(weekend.stopsNeeded, 1);
  for (let i = 0; i < 120 * 12 && weekend.phase === 'grid'; i++) weekend.update(DT, car, surface.condition);
  assert.ok(weekend.stopDue);
  weekend.field.cars.forEach((c, i) => {
    c.stops = i === 0 ? 0 : 1;
    c.total = spline.length * 20 - 400 + i * 20;
    weekend.field.cars[i]!.s = weekend.field.cars[i]!.prevS = spline.length - 400 + i * 20;
  });
  for (const e of weekend.order) e.laps = 19;
  // Out of the way of the others.
  car.reset(3000, 0);
  for (let i = 0; i < 120 * 40; i++) weekend.update(DT, car, surface.condition);
  const punished = weekend.order.find((e) => e.car === weekend.field.cars[0])!;
  assert.equal(punished.penalty, STOP_PENALTY);
  assert.ok(weekend.order.filter((e) => e.car && e !== punished).every((e) => e.position < punished.position), 'drops behind');
});

test('a film shows the drive again and leaves the present as it was', () => {
  const { car, surface, pilot, weekend } = race({ free: true, opponents: 3, laps: 3, qualifying: false, weather: 'dry', level: 'fast' }, 'dry');
  const film = new Replay(spline);
  film.begin(3);
  const input = { ...idle };
  const track: [number, number, number, number][] = [];
  for (let i = 0; i < 120 * 40; i++) {
    if (!weekend.locked) {
      pilot.drive(car, input);
      car.step(DT, input);
    }
    weekend.update(DT, car, surface.condition);
    film.record(car, weekend.field, weekend.lights);
    track.push([car.pose.x, car.pose.z, car.pose.yaw, weekend.field.cars[1]!.s]);
  }
  const end = { x: car.pose.x, u: car.u, s: weekend.field.cars[1]!.s };
  film.keep(car, weekend.field, 0);
  assert.ok(Math.abs(film.length - 39.9) < 0.11, `length ${film.length}`);
  let worst = 0;
  for (let i = 5; i < track.length - 120; i += 37) {
    film.show(i * DT, car, weekend.field, true);
    const [x, z, yaw, s] = track[i]!;
    worst = Math.max(worst, Math.hypot(car.pose.x - x, car.pose.z - z), Math.abs(car.pose.yaw - yaw), Math.abs(spline.delta(s, weekend.field.cars[1]!.s)));
  }
  assert.ok(worst < 0.12, `largest error ${worst.toFixed(3)}`);
  film.restore(car, weekend.field);
  assert.ok(Math.abs(car.pose.x - end.x) < 0.001 && Math.abs(car.u - end.u) < 0.001 && Math.abs(weekend.field.cars[1]!.s - end.s) < 0.001);
});

test('the crew takes over just before the pit lane from any line and lets go just behind it', () => {
  for (const lat of [-6, 0, 6]) {
    for (const speed of [18, 34]) {
      const { car, surface, pilot } = world();
      const crew = new PitPilot(spline, pilot);
      const pit = new PitBox();
      car.reset(PIT_LANE.start - 60, 0, speed);
      crew.toggle();
      crew.update(car, false);
      assert.ok(!crew.driving, 'the driver still has the wheel in the last corner');
      car.reset(PIT_LANE.start - 19, lat, speed);
      const input = { ...idle };
      let served = false;
      let hits = 0;
      for (let t = 0; t < 60 && crew.state !== 'off'; t += DT) {
        crew.update(car, served);
        if (crew.driving) crew.drive(car, [], input);
        if (pit.remaining > 0) car.u = car.w = car.yawRate = 0;
        else car.step(DT, input);
        if (car.impact.strength > 0.3) hits++;
        if (pit.update(DT, car, surface.condition, 9, Math.abs(crew.toBox(car.projection.s)) < 1.5)) served = true;
      }
      assert.ok(served, `no stop from ${lat} m at ${speed} m/s`);
      assert.equal(hits, 0, `touched something from ${lat} m at ${speed} m/s`);
      const beyond = spline.delta(PIT_LANE.end, car.projection.s);
      assert.ok(crew.state === 'off' && beyond > 0 && beyond < 20, `released ${beyond.toFixed(0)} m behind the lane`);
      assert.ok(car.speed < 110 / 3.6 && !car.inPitLane, `released at ${(car.speed * 3.6).toFixed(0)} km/h`);
    }
  }
});

test('every recorded gear down is as loud as the others and ends in silence', () => {
  const file = readFileSync(new URL('../public/audio/shifts.wav', import.meta.url));
  const rate = file.readUInt32LE(24);
  const samples = Float32Array.from({ length: (file.length - 44) / 2 }, (_, i) => file.readInt16LE(44 + 2 * i) / 32768);
  const level = (from: number, to: number): number => {
    const part = samples.slice(Math.round(from * rate), Math.round(to * rate));
    return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length);
  };
  for (const [start] of SHIFT_TAKE) {
    const end = start + SHIFT_LENGTH;
    assert.ok(Math.abs(level(start, end) - 0.13) < 0.01, `level ${level(start, end)}`);
    assert.ok(level(end - 0.004, end) < 0.03, 'dies away');
    assert.ok(level(end, end + 0.015) < 0.001, 'nothing of the next one');
  }
});

test('a hairpin leaves room for a driver who is not perfect', () => {
  const { car } = world();
  car.reset(6000, 0);
  for (let i = 0; i < 90; i++) {
    car.u = 15;
    car.step(DT, { ...idle, steer: 1 });
  }
  const radius = car.u / Math.abs(car.yawRate);
  assert.ok(radius < 14.5, `turns in ${radius.toFixed(1)} m at 54 km/h`);
});

test('the first corner can be driven on mediums in the rain', () => {
  for (const [wetness, puddles, dryLine] of [[0.75, 0.5, 0.85], [0.6, 0.3, 0], [1, 1, 0]] as const) {
    for (const lane of [-3, 0, 3]) {
      const { car, surface, pilot } = world(wetness, puddles);
      surface.condition.dryLine = dryLine;
      car.freshTyres('medium');
      const aids = new DriverAids(pilot);
      aids.steering = 'low';
      aids.braking = 'medium';
      aids.keepLane = true;
      const driver = new Autopilot(spline);
      driver.guide.offset = lane;
      pilot.solve(roadGrip(wetness * (1 - 0.8 * dryLine)) * Math.min(1, car.tyreGrip + 0.03));
      car.reset(spline.wrap(-60), 3);
      const input = { ...idle };
      let wide = 0;
      for (let i = 0; i < 120 * 25 && !(car.projection.s > 480 && car.projection.s < 900); i++) {
        // Somebody who brakes as if the road were dry.
        driver.drive(car, input);
        aids.apply(car, input);
        car.step(DT, input);
        if (car.projection.s > 100 && car.projection.s < 480) wide = Math.max(wide, Math.abs(car.projection.lat) - car.frame.halfWidth);
      }
      assert.ok(car.projection.s > 480 && car.projection.s < 900, 'gets through');
      assert.ok(wide < 0.5, `${wide.toFixed(1)} m off the road, wetness ${wetness}, lane ${lane}`);
    }
  }
});

test('a screen pedal gives everything at once and less as the thumb slides down', () => {
  assert.equal(pedalPressure(0, 200), 1);
  assert.equal(pedalPressure(-40, 200), 1);
  assert.ok(pedalPressure(50, 200) > 0.5 && pedalPressure(50, 200) < 0.7);
  assert.ok(Math.abs(pedalPressure(100, 200) - 0.2) < 1e-9);
  // Close to the lower edge the lightest pressure is still within reach.
  assert.ok(Math.abs(pedalPressure(52, 60) - 0.2) < 1e-9);
});

/** Drives a race against the clock to its end, or leaves the player's car on the grid. */
function againstTheClock(settings: Partial<RaceSettings>, driving: boolean) {
  const { car, surface, pilot, weekend } = race({ level: 'fast', qualifying: false, ...settings }, 'dry');
  const input = { ...idle };
  const film = new Replay(spline);
  film.begin(weekend.field.all.length);
  const left: number[] = [weekend.remaining];
  for (let i = 0; i < 120 * 420 && weekend.phase !== 'finished'; i++) {
    if (!weekend.locked && driving) {
      weekend.field.guide(weekend.player!.racer, pilot.guide);
      pilot.drive(car, input);
      car.step(DT, input);
    }
    weekend.update(DT, car, surface.condition);
    film.record(car, weekend.field, weekend.lights);
    if (weekend.remaining !== left.at(-1)) left.push(weekend.remaining);
  }
  return { car, surface, weekend, film, left };
}

test('a knockout race loses its last car at every step', () => {
  const { car, surface, weekend, film, left } = againstTheClock({ format: 'knockout', knockoutCars: 6, knockoutStep: 30 }, true);
  assert.equal(weekend.phase, 'finished');
  assert.deepEqual(left, [6, 5, 4, 3, 2, 1].slice(0, left.length));
  assert.equal(weekend.field.cars.length + (weekend.player!.out > 0 ? 0 : 1), weekend.remaining);
  // The others go on until one is left.
  for (let i = 0; i < 120 * 200; i++) weekend.update(DT, car, surface.condition);
  assert.equal(weekend.remaining, 1);
  const results = weekend.results();
  assert.equal(results[0]!.time, 'Winner');
  assert.equal(results[5]!.time, 'Out at 1:00');
  assert.equal(results[4]!.time, 'Out at 1:30');
  // In the film everyone is back at the start, and afterwards the present is as it was.
  const present = weekend.field.cars.length;
  film.keep(car, weekend.field, 0);
  film.show(1, car, weekend.field, true);
  assert.equal(weekend.field.cars.length, 5);
  film.restore(car, weekend.field);
  assert.equal(weekend.field.cars.length, present);
});

test('whoever stays on the grid is the first to be knocked out', () => {
  const { weekend } = againstTheClock({ format: 'knockout', knockoutCars: 6, knockoutStep: 30 }, false);
  assert.equal(weekend.player!.position, 6);
  assert.ok(Math.abs(weekend.player!.out - 60) < 0.02);
});

test('an endurance race ends on the second and counts metres', () => {
  const { car, surface, weekend } = againstTheClock({ format: 'endurance', minutes: 5, opponents: 3 }, true);
  assert.ok(Math.abs(weekend.time - 300) < 0.02);
  const me = weekend.player!;
  assert.ok(me.metres > 12_000 && me.metres < 25_000, `${me.metres} m`);
  const before = weekend.results().map((r) => r.time);
  for (let i = 0; i < 1200; i++) weekend.update(DT, car, surface.condition);
  assert.deepEqual(weekend.results().map((r) => r.time), before, 'nothing changes after the end');
  const metres = weekend.order.map((e) => e.metres);
  assert.deepEqual(metres, [...metres].sort((a, b) => b - a));
});

test('the career pays for medals, opens series and comes back from its code', () => {
  const career = new Career();
  assert.equal(career.isOpen(SERIES[1]!), false);
  career.begin();
  const first = career.finish(1);
  assert.deepEqual([first.medal, first.star, first.prize, first.bonus], [1, 1, 1200, 300]);
  assert.equal(career.stars, 1, 'one win is one star');
  const pace = career.settings().pace!;
  career.begin();
  assert.deepEqual([career.finish(2).star, career.stars], [0, 1], 'the second star asks for a win');
  career.begin();
  const second = career.finish(1);
  assert.deepEqual([second.star, second.prize], [2, 1200]);
  assert.ok(career.settings().pace! > pace, 'and the others get faster');
  career.begin();
  career.step(1 / 120, { ...new VehiclePhysics(spline, new TrackSurface(spline)), speed: 30, tyreWear: 0.3 } as unknown as VehiclePhysics, true);
  assert.equal(career.tyres, 0.3, 'the garage shows the tyres as they came home');
  assert.equal(career.finish(1).star, 0, 'the third star asks to stay on the road');
  career.begin();
  assert.equal(career.finish(1).star, 3);
  career.begin();
  assert.equal(career.finish(1).prize, 480, 'less when there is no star left');
  career.begin();
  assert.equal(career.finish(5).medal, 0);
  assert.equal(career.stars, 3, 'a lost race takes no stars');
  for (const event of SERIES[0]!.events.slice(1)) {
    if (event.targets) continue;
    career.event = event;
    career.begin();
    career.finish(1);
  }
  assert.equal(career.isOpen(SERIES[1]!), true);
  career.upgrade('power');
  const { state } = career;
  const other = new Career();
  other.restore(Career.decode(` ${career.code.slice(0, 40)}\n${career.code.slice(40)}`)!.state);
  assert.deepEqual(other.state, state);
  assert.equal(Career.decode(career.code.slice(0, -9)), null);
  // A save of the first version, with one car for everything.
  const old = Career.decode(`SB1.${btoa(JSON.stringify({ money: 700, condition: { engine: 0.5, gearbox: 1, body: 1 }, upgrades: { power: 2 }, medals: { r1: 1 }, form: 0 }))}`)!;
  assert.deepEqual(old.state.cars.map((c) => [c.condition.engine, c.upgrades.power]), [[0.5, 2], [0.5, 2], [0.5, 2]]);
  assert.equal(old.stars, 3);
  assert.equal(Career.decode('SB1.bnVsbA=='), null);
});

test('a cup runs over three races, keeps its table and pays the winner', () => {
  const career = new Career(() => 0.5);
  const cup = SERIES[0]!.events.find((e) => e.rounds)!;
  assert.equal(career.isReady(cup), false);
  for (const e of SERIES[0]!.events.slice(0, CUP_FROM)) career.state.medals[e.id] = 3;
  assert.equal(career.isReady(cup), true);
  career.choose(cup);
  career.enter('nordicSlate');
  const [a, b, c, d, e] = career.settings().rivals!;
  assert.equal(new Set([a, b, c, d, e, 'nordicSlate']).size, 6);
  career.begin();
  const first = career.finish(2, [a!, null, b!, c!, d!, e!]);
  assert.deepEqual([first.decided, first.medal, first.prize], [false, 0, 390]);
  assert.deepEqual(first.table!.map((l) => l.points), [10, 8, 6, 5, 4, 3]);
  assert.equal(career.settings().weather, 'drizzle');
  assert.notEqual(career.settings().rivals![0], a, 'another car to beat');
  assert.deepEqual(Career.decode(career.code)!.state, career.state, 'can be continued later');
  // The colours of a rival: he gets others and keeps his points.
  career.enter(a!);
  assert.ok(!career.settings().rivals!.includes(a!));
  assert.equal(career.table()![0]!.points, 10);
  career.begin();
  career.finish(1, [null]);
  career.begin();
  const last = career.finish(1, [null]);
  assert.deepEqual([last.decided, last.medal, last.prize, last.bonus], [true, 1, 3000, 750]);
  assert.equal(career.state.medals[cup.id], 3, 'the first star of the cup');
  assert.equal(career.round, 0, 'the next one begins anew');
  assert.equal(Career.decode(`SB1.${btoa(JSON.stringify({ ...career.state, cups: { r7: { round: 1, mine: 5, rivals: [{ livery: 'x' }] } } }))}`)!.state.cups['r7'], undefined);
});

test('the opponents of a cup drive in the race', () => {
  const rivals = ['papaya', 'scarlet'] as const;
  const { weekend } = race({ free: false, opponents: 2, laps: 2, qualifying: false, rivals }, 'dry');
  assert.deepEqual(weekend.order.flatMap((x) => (x.car ? [x.livery] : [])).sort(), [...rivals].sort());
});

test('every choice of the setup gives and takes, and none is the best everywhere', () => {
  const lap = (setup: Partial<Record<SetupId, number>>): { time: number; top: number; wear: number } => {
    const { car, pilot, timing } = world();
    const career = new Career();
    for (const id of SETUP_IDS) career.adjust(id, setup[id] ?? 0);
    Object.assign(car.tune, career.tune());
    pilot.solve(car.tune.grip, car.tune.downforce);
    timing.restart(car.projection.s);
    const input = { ...idle };
    career.begin();
    let time = 0;
    let top = 0;
    while (timing.lap < 2 && time < 220) {
      pilot.drive(car, input);
      car.step(DT, input);
      timing.update(DT, car);
      career.step(DT, car, false);
      time += DT;
      top = Math.max(top, car.speed * 3.6);
      assert.ok(car.impact.strength < 1 && Math.abs(Math.atan2(car.w, Math.max(car.u, 5))) < 0.35, `in control with ${JSON.stringify(setup)}`);
    }
    return { time, top, wear: 1 - career.car.condition.engine };
  };
  const middle = lap({});
  const setups = [{ wing: -2 }, { wing: 2 }, { engine: -2 }, { engine: 2 }, { balance: -2 }, { balance: 2 }];
  const all = setups.map(lap);
  if (process.env['RADIO']) console.log(middle, all);
  all.forEach(({ time }, i) => assert.ok(Math.abs(time - middle.time) < 2.5, `${JSON.stringify(setups[i])}: ${time - middle.time} s`));
  assert.ok(all[0]!.top > middle.top + 3 && all[1]!.top < middle.top - 3);
  assert.ok(all[3]!.time < middle.time - 0.4 && all[3]!.wear > 1.4 * middle.wear, 'power costs engine');
  assert.ok(all[2]!.time > middle.time + 0.4 && all[2]!.wear < 0.6 * middle.wear, 'a spared engine is slower');
  const slide = (balance: number): number => {
    const { car } = world();
    const career = new Career();
    career.adjust('balance', balance);
    car.reset(6000, 0);
    Object.assign(car.tune, { balance: career.tune().balance });
    let most = 0;
    for (let i = 0; i < 100; i++) {
      car.u = 40;
      car.step(DT, { ...idle, steer: 1 });
      most = Math.max(most, Math.abs(Math.atan2(car.w, car.u)));
    }
    return most;
  };
  const [calm, even, sharp] = [slide(-2), slide(0), slide(2)];
  assert.ok(calm < even * 0.9 && sharp > even * 1.1 && sharp < 0.13, `the rear moves ${calm} ${even} ${sharp}`);
});

test('DRS asked for before the zone opens on its first metre, and can be taken back', () => {
  const run = (presses: readonly number[]): number => {
    const { car, pilot } = world();
    pilot.solve(1);
    car.reset(1000, 0, 60);
    const input = { ...idle };
    for (let i = 0; i < 12 * 120; i++) {
      pilot.drive(car, input);
      const { s } = car.projection;
      input.drs = presses.some((at) => s > at && s < at + 10);
      car.step(DT, input);
      if (car.drsOpen) return s;
    }
    return NaN;
  };
  const line = DRS_ZONES[0]![0];
  const opened = run([1200]);
  assert.ok(opened >= line - 1 && opened < line + 2, `opened at ${opened}`);
  assert.ok(Number.isNaN(run([1200, 1300])), 'a second press takes it back');
  assert.ok(run([1500]) >= 1500, 'by hand in the zone still works');
});

test('DRS has one rule for everybody, also on a wet road with a dry line', () => {
  for (const wetness of [0, 0.24, 0.26, 0.75, 1]) {
    for (const dryLine of [0, 0.85, 1]) {
      const { car, surface } = world(wetness);
      surface.condition.dryLine = dryLine;
      const s = DRS_ZONES[0]![0] + 100;
      car.reset(s, 0, 60);
      car.step(DT, idle);
      const field = new Field(spline);
      field.drsToFollow = false;
      field.build(['scarlet'], 1);
      field.release();
      field.place(field.cars[0]!, s, 0, 60);
      let rival = false;
      for (let i = 0; i < 240; i++) {
        field.step(DT, surface.condition, null);
        rival ||= field.cars[0]!.drs;
      }
      assert.equal(rival, wetness < 0.25, `opponent, wetness ${wetness}, dry line ${dryLine}`);
      assert.equal(car.drsAvailable, rival, `player, wetness ${wetness}, dry line ${dryLine}`);
    }
  }
});

test('opponents can be told to open DRS only behind another car', () => {
  const { condition } = world().surface;
  const front = (rule: boolean): number => {
    const field = new Field(spline);
    field.build(['scarlet'], 1);
    field.drsToFollow = rule;
    const car = field.cars[0]!;
    field.place(car, 1500, 0, 60);
    field.release();
    for (let i = 0; i < 8 * 120; i++) field.step(DT, condition, null);
    return car.v;
  };
  assert.ok(front(true) < front(false) - 2);
});

test('the missions of the boss count what they ask for', () => {
  const calm: MissionView = { time: 60, position: 3, slipstream: 0, front: 60, drsOpen: false, ahead: 'papaya', gap: 80 };
  const run = (m: Mission, seconds: number, change: Partial<MissionView>): boolean => {
    let done = false;
    for (let i = 0; i < seconds * 120; i++) done = m.step(DT, { ...calm, ...change }) || done;
    return done;
  };
  const tow = new Mission('tow', 74);
  assert.ok(!run(tow, 8, { slipstream: 0.5 }) && !run(tow, 20, { slipstream: 0.1 }) && run(tow, 5, { slipstream: 0.5 }));
  assert.ok(!run(tow, 5, { slipstream: 1 }), 'told once');
  const warm = new Mission('warm', 74);
  assert.ok(!run(warm, 1, { time: 5, front: 86 }), 'warm out of the blankets does not count');
  assert.ok(!run(warm, 1, {}) && run(warm, 1, { front: 75 }));
  const pass: Partial<MissionView> = { position: 2, ahead: 'scarlet', gap: 60 };
  const patient = new Mission('patience', 74);
  assert.ok(!run(patient, 5, { gap: 20 }) && !run(patient, 1, pass), 'without DRS');
  patient.begin();
  assert.ok(!run(patient, 9, { time: 10, gap: 20, drsOpen: true }) && !run(patient, 1, { ...pass, time: 11 }), 'not in the crowd of the start');
  assert.ok(!run(patient, 1, { ...pass, gap: 20, drsOpen: true }) && !run(patient, 1, { position: 1, ahead: null, drsOpen: true }), 'too early');
  patient.begin();
  assert.ok(!run(patient, 5, { gap: 20 }) && !run(patient, 1, { gap: 5, drsOpen: true }) && run(patient, 1, pass));
  const late = (wait: number): boolean => {
    patient.begin();
    run(patient, 5, { gap: 20, drsOpen: true });
    return run(patient, wait, { gap: 5 }) || run(patient, 1, pass);
  };
  assert.ok(late(6) && !late(10), 'out-braking it just after the zone counts, later does not');
  const rival = new Mission('rival', 74);
  rival.target = 'papaya';
  assert.ok(!rival.settle(() => false, true) && rival.settle((l) => l === 'papaya', false));
  assert.ok(new Mission('fastest', 74).settle(() => false, true));
});

test('the boss asks something that is possible, pays for it, and then asks something else', () => {
  let seed = 5;
  const career = new Career(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const { events } of SERIES) {
    for (const event of events) {
      let last = '';
      for (let i = 0; i < 12; i++) {
        career.choose(event);
        career.enter('nordicSlate');
        const { mission } = career;
        assert.equal(career.mission, mission, 'the same until it is driven');
        const { weather, opponents } = career.settings();
        if (event.kind === 'speed') assert.equal(mission, null);
        if (!mission) continue;
        if (weather !== 'dry') assert.ok(mission.kind !== 'warm' && mission.kind !== 'patience', 'not in the rain');
        if (opponents === 0) assert.equal(mission.kind, 'warm');
        else if (event.kind !== 'duel' || weather === 'dry') assert.notEqual(mission.kind, last);
        last = mission.kind;
        career.begin();
        career.nameRival(['scarlet', 'papaya']);
        mission.done = true;
        const before = career.state.money;
        const { prize, bonus, mission: paid } = career.finish(1, [null, ...(mission.target ? [mission.target] : [])], true);
        assert.equal(paid, career.missionPrize);
        assert.equal(career.state.money, before + prize + bonus + paid);
      }
    }
  }
});

test('a career car wears, breaks and is slower for it', () => {
  const lap = (worn: number, step: number): number => {
    const { car, pilot, timing } = world();
    const career = new Career();
    for (const id of UPGRADE_IDS) career.car.upgrades[id] = step;
    Object.assign(career.car.condition, { engine: worn, gearbox: worn, body: worn });
    Object.assign(car.tune, career.tune());
    pilot.solve(car.tune.grip, car.tune.downforce);
    timing.restart(car.projection.s);
    career.begin();
    const input = { ...idle };
    let time = 0;
    while (timing.lap < 2 && time < 200) {
      pilot.drive(car, input);
      car.step(DT, input);
      timing.update(DT, car);
      career.step(DT, car, timing.offTrack);
      time += DT;
    }
    assert.ok(career.car.condition.engine < worn && career.car.condition.gearbox < worn);
    assert.equal(career.car.condition.body, worn, 'no damage without a hit');
    return time;
  };
  const [bare, full, broken] = [lap(1, 0), lap(1, 3), lap(0.2, 0)];
  assert.ok(full < bare - 2 && bare < broken - 2, `${full} ${bare} ${broken}`);
  const { car } = world();
  const career = new Career();
  car.impact.strength = 8;
  career.begin();
  assert.equal(career.step(1, car, false), true);
  const price = career.repairPrice('body');
  assert.ok(price > 0 && career.car.condition.body < 0.95);
  career.state.money = price / 2;
  career.repair('body');
  assert.equal(career.state.money, 0);
  assert.ok(career.repairPrice('body') > 0 && career.repairPrice('body') < price);
});

test('every series of the career has a faster car', () => {
  const lap = (series: (typeof SERIES)[number]): number => {
    const field = new Field(spline);
    field.tune = series.car.tune;
    field.build(['papaya'], 0.9);
    return field.qualify(new TrackSurface(spline).condition)[0]!;
  };
  const times = SERIES.map(lap);
  assert.ok(times[0]! > times[1]! + 5 && times[1]! > times[2]! + 5, times.join(' '));
});

const RADIO_CALM: Telemetry = {
  phase: 'racing', driver: 'Flavie', call: '', position: 4, cars: 7, lapsLeft: 3, time: 60, behind: NaN, chaser: '', ahead: NaN, target: '', drsIdle: 0, drsOpen: false, weather: 'dry', hit: 0, danger: Infinity,
};
/** Runs the radio for a while; a hit lasts one look. */
const listen = (engineer: Engineer, seconds: number, change: Partial<Telemetry>): string[] => {
  const heard: string[] = [];
  for (let i = 0; i < seconds * 5; i++) {
    const line = engineer.update(0.2, { ...RADIO_CALM, ...change, hit: i === 0 ? change.hit ?? 0 : 0 });
    if (line) heard.push(line.text);
  }
  return heard;
};

test('the engineer always tells what matters, once, and is quiet when nothing happens', () => {
  const engineer = new Engineer(() => 0);
  assert.deepEqual(listen(engineer, 8, { phase: 'grid', time: 0 }), ['No mistakes today']);
  engineer.reset();
  assert.deepEqual(listen(new Engineer(() => 0), 3, { phase: 'grid', time: 0, weather: 'heavy' }), ['Heavy rain now. Brake earlier']);
  assert.deepEqual(listen(new Engineer(() => 0), 8, { phase: 'grid', time: 0, cars: 1 }), []);
  assert.deepEqual(listen(engineer, 60, {}), []);
  assert.deepEqual(listen(engineer, 30, { behind: 4, chaser: 'Papaya' }), [], 'a car that was just overtaken is not closing in');
  listen(engineer, 5, { behind: 30, chaser: 'Papaya' });
  assert.deepEqual(listen(engineer, 60, { behind: 4, chaser: 'Papaya' }), ['Papaya is closing in']);
  assert.deepEqual(listen(engineer, 3, { drsIdle: 2 }), ['Use DRS now!'], 'help that cannot wait');
  assert.equal(listen(engineer, 20, { call: 'Box, box: wet road, wet tyres', weather: 'drizzle' }).length, 1);
  assert.match(listen(engineer, 20, { position: 1, lapsLeft: 0, weather: 'drizzle' }).join(), /^Last lap/);
  for (const [call, voice] of [['Box, box: wet road, wet tyres', 'wets'], ['Box, box: dry line, slicks', 'slicks'], ['Soft tyres are worn: box this lap', 'worn']] as const) {
    engineer.reset();
    assert.equal(engineer.update(0.1, { ...RADIO_CALM, call })?.voice, voice);
  }
  assert.equal(engineer.finished(1, 7, '')?.voice, 'win');
  assert.equal(engineer.finished(1, 7, ''), null, 'once');
  engineer.reset();
  assert.equal(engineer.finished(1, 7, '')?.voice, 'whatADrive', 'something else the next time');
  engineer.reset();
  assert.equal(engineer.finished(1, 7, '')?.voice, 'perfect');
  engineer.reset();
  assert.equal(engineer.finished(1, 7, '', 5)?.text, 'P1, from P6! You won!');
  assert.equal(engineer.finished(4, 7, ''), null, 'the boss will have an opinion');
  engineer.memory.used['verdict'] = engineer.memory.race;
});

test('a driver who opens DRS himself is not reminded', () => {
  const engineer = new Engineer(() => 0);
  for (let i = 0; i < 3; i++) {
    listen(engineer, 2, { drsOpen: true });
    listen(engineer, 2, {});
  }
  assert.deepEqual(listen(engineer, 10, { drsIdle: 9 }), []);
  assert.equal(engineer.memory.skilled, true);
});

test('the boss speaks twice a race, far apart, and a heavy crash is the only extra', () => {
  const engineer = new Engineer(() => 0);
  assert.deepEqual(listen(engineer, 60, { hit: 6 }), ['Was that our car?!']);
  assert.deepEqual(listen(engineer, 60, { hit: 6 }), []);
  assert.deepEqual(listen(engineer, 60, { position: 7 }), ['What are we doing out there?']);
  engineer.update(0.2, { ...RADIO_CALM, position: 7, call: 'Soft tyres are worn: box this lap' });
  assert.deepEqual(listen(engineer, 60, { position: 7, call: 'Soft tyres are worn: box this lap', hit: 14 }), ['I have to call Gene'], 'waits for the engineer');
  assert.deepEqual(listen(engineer, 60, { position: 7, hit: 14 }), [], 'once is enough');
  assert.equal(engineer.verdict(7, 7), null, 'he has said it all');
  const calm = new Engineer(() => 0);
  listen(calm, 100, {});
  calm.boxing();
  assert.deepEqual(listen(calm, 80, { position: 7 }), [], 'places lost in the pits');
  assert.equal(calm.verdict(1, 7)?.voice, 'bossDriver');
  assert.equal(new Engineer(() => 0).verdict(7, 7)?.voice, 'bossOffice');
  assert.equal(new Engineer(() => 0).verdict(1, 1), null);
});

test('in the garage the boss and the engineer take turns, once after a race, and say what fits', () => {
  const engineer = new Engineer(() => 0);
  const calm = { opened: false, body: 1, raced: false, cup: false, rain: false, cars: 1, morning: false };
  assert.equal(engineer.visit(calm), 'garageThere');
  assert.equal(engineer.visit({ ...calm, opened: true }), null, 'he has spoken');
  engineer.reset();
  assert.equal(engineer.visit({ ...calm, body: 0.5, raced: true }), 'garageHit', 'the turn of the engineer');
  assert.equal(engineer.visit(calm), null);
  assert.equal(engineer.mended(0.5), 'garageWing');
  assert.equal(engineer.mended(0.5), null, 'once');
  assert.equal(engineer.mended(0.9), null, 'a scratch is not worth a word');
  engineer.reset();
  assert.equal(engineer.visit({ ...calm, body: 0.5, raced: true }), 'garageLook');
  engineer.reset();
  assert.equal(engineer.visit({ ...calm, opened: true }), 'garageNewCar', 'a new car is always news');
  engineer.reset();
  engineer.reset();
  assert.equal(engineer.visit({ ...calm, raced: true }), 'garageClean');
  engineer.reset();
  engineer.reset();
  assert.equal(engineer.visit({ ...calm, cup: true }), 'garageCup');
});

test('at the flag and on an empty road the engineer has a word of his own', () => {
  const after = (position: number): string | undefined => {
    const engineer = new Engineer(() => 0);
    // The boss spoke in this race already.
    listen(engineer, 40, { hit: 6 });
    return engineer.finished(position, 7, '')?.voice;
  };
  assert.deepEqual([2, 3, 6].map(after), ['podium', 'podium', 'nextTime']);
  const engineer = new Engineer(() => 0);
  listen(engineer, 30, { ahead: 30 });
  assert.deepEqual(listen(engineer, 60, { ahead: 200, behind: 90 }), ['Good pace. Keep going']);
  assert.deepEqual(listen(engineer, 60, { ahead: 200, behind: 90 }), [], 'once');
  const racer = new Engineer(() => 0);
  listen(racer, 30, { position: 4, behind: 90 });
  assert.deepEqual(listen(racer, 10, { position: 3, behind: 6 }), ['Nice move!']);
});

test('in a short knockout race the engineer speaks as well', () => {
  const engineer = new Engineer(() => 0);
  const heard = listen(engineer, 8, { phase: 'grid', time: 0 });
  heard.push(...listen(engineer, 45, { hit: 6, time: 40, danger: Infinity }));
  for (let left = 25; left > 0; left--) heard.push(...listen(engineer, 1, { danger: left }));
  assert.deepEqual(heard, ['No mistakes today', 'Push, push! The last car goes out']);
  assert.equal(engineer.verdict(8, 8)?.voice, 'bossOffice');
});

test('before a dry start one of the two says something, the engineer more often, and nobody says push', () => {
  const engineer = new Engineer(() => 0.5);
  const starts = Array.from({ length: 6 }, () => {
    engineer.reset();
    return listen(engineer, 8, { phase: 'grid', time: 0 }).join();
  });
  assert.deepEqual(starts, ['Make us proud', 'Let\'s go racing!', 'Focus. Clean start', 'No mistakes today', 'Tyres are ready. So are you?', 'Radio check. Good luck!']);
});

test('races that run the same do not sound the same', () => {
  let seed = 7;
  const engineer = new Engineer(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const races: string[] = [];
  let same = 0;
  let total = 0;
  let bosses = 0;
  for (let race = 0; race < 40; race++) {
    engineer.reset();
    const said: string[] = [];
    const run = (seconds: number, change: Partial<Telemetry>): void => {
      for (let i = 0; i < seconds * 5; i++) {
        const line = engineer.update(0.2, { ...RADIO_CALM, ...change });
        if (line) said.push(line.voice);
      }
    };
    run(8, { phase: 'grid', time: 0 });
    run(60, { behind: 40, chaser: 'Volt', ahead: 60, target: 'Scarlet' });
    run(40, { behind: 5, chaser: 'Volt', ahead: 60, target: 'Scarlet', lapsLeft: 2 });
    run(60, { behind: 30, chaser: 'Volt', ahead: 12, target: 'Scarlet', lapsLeft: 1 });
    run(60, { position: 1, behind: 15, chaser: 'Scarlet', lapsLeft: 1 });
    run(60, { position: 1, behind: 15, chaser: 'Scarlet', lapsLeft: 0 });
    const cheer = engineer.finished(1, 7, '');
    if (cheer) said.push(cheer.voice);
    const verdict = engineer.verdict(1, 7);
    if (verdict) said.push(verdict.voice);
    const boss = said.filter((v) => v.startsWith('boss')).length;
    assert.ok(boss <= 2, `${boss} times the boss`);
    bosses += boss;
    assert.equal(new Set(said).size, said.length, 'no sentence twice in a race');
    assert.ok(said.length >= 3 && said.length <= 9, `${said.length} messages`);
    total += said.length;
    if (said.join() === races.at(-1)) same++;
    races.push(said.join());
  }
  assert.ok(total - bosses > bosses * 2, 'the engineer speaks more than the boss');
  assert.ok(same <= 4, `${same} races like the one before`);
  assert.ok(new Set(races).size >= 12, `${new Set(races).size} different races`);
  if (process.env['RADIO']) console.log(races.slice(0, 6).join('\n').replaceAll(',', ' / '), total / 40, 'boss', bosses / 40, same, new Set(races).size);
  const again = new Engineer();
  again.recall(JSON.parse(JSON.stringify(engineer.memory)));
  assert.deepEqual(again.memory, engineer.memory);
  again.recall('nonsense');
  assert.deepEqual(again.memory, engineer.memory);
});

test('a friend is an opponent who drives their best lap, and has to be beaten again after a faster one', () => {
  const paceOf = paceReader(spline);
  const board = [{ name: 'Lou', time: 131 }, { name: 'Flavie', time: 118 }, { name: 'Lou', time: 125 }, { name: 'Me', time: 110 }, { name: 'Odd', time: 9 }];
  const friends = readFriends(board, 'Me', paceOf);
  assert.deepEqual(friends.map((f) => [f.name, f.time]), [['Flavie', 118], ['Lou', 125]]);
  for (const friend of friends) {
    const field = new Field(spline);
    field.build(['scarlet'], 0.9, [friend]);
    assert.equal(field.cars[0]!.name, friend.name);
    const [lap] = field.qualify({ wetness: 0, puddles: 0, dryLine: 0 });
    assert.ok(Math.abs(lap! - friend.time) < 1, `${friend.name} drives ${lap} for ${friend.time}`);
  }
  const career = new Career(() => 0.5);
  const lou = friends[1]!;
  career.choose(friendEvent([lou]));
  assert.deepEqual([career.settings().friends, career.settings().tune], [[lou], FULL_TUNE]);
  career.enter('scarlet');
  assert.deepEqual(career.settings().rivals, friendColours([lou], 'scarlet'));
  career.begin();
  assert.equal(career.finish(2).prize, 240);
  assert.equal(career.hasBeaten(lou), false);
  career.begin();
  assert.equal(career.finish(1).prize, 1200);
  career.begin();
  assert.equal(career.finish(1).prize, 480);
  assert.deepEqual([career.stars, career.hasBeaten(lou), career.hasBeaten({ ...lou, time: 124 })], [0, true, false]);
  assert.deepEqual(Career.decode(career.code)!.state.beaten, { Lou: 125 });
  career.choose(friendEvent(friends));
  career.begin();
  assert.equal(career.finish(1).prize, 480);
});

test('friends keep their own colours, and the title screen names the one to race next', () => {
  const crowd = ['Lou', 'Flavie', 'An', 'Bo', 'Cy', 'Di', 'Ed', 'Fay'].map((name) => ({ name }));
  const colours = friendColours(crowd, 'scarlet');
  assert.equal(new Set(colours).size, 8);
  assert.ok(!colours.includes('scarlet'));
  assert.deepEqual(friendColours(crowd.slice(0, 1), 'scarlet'), colours.slice(0, 1));
  const lines = [{ name: 'Lou', time: 125 }, { name: 'Flavie', time: 118 }, { name: 'Me', time: 121 }, { name: 'An', time: 130 }];
  assert.equal(nextFriend(lines, 'Me', 121, {})?.name, 'Flavie');
  assert.equal(nextFriend(lines, 'Me', 110, {})?.name, 'Flavie');
  assert.equal(nextFriend(lines, 'Me', 127, {})?.name, 'Lou');
  assert.equal(nextFriend(lines, 'Me', undefined, {})?.name, 'An');
  assert.equal(nextFriend(lines, 'Me', 121, { Lou: 126 })?.name, 'Lou');
  assert.equal(nextFriend(lines.slice(2, 3), 'Me', 121, {}), null);
});

/** Drives a drag race of the career. Presses the gas `reaction` seconds after the lights, or holds it when that is negative. */
function dragRace(series: number, upgrades: number, reaction: number, drs = true) {
  const career = new Career(() => 0.5);
  if (upgrades > 0) for (const id of UPGRADE_IDS) career.state.cars[series]!.upgrades[id] = upgrades;
  career.choose(SERIES[series]!.events.find((e) => e.kind === 'drag')!);
  const { car, surface, weekend } = race(career.settings(), 'dry');
  Object.assign(car.tune, career.tune());
  const grids: number[] = [];
  const input = { ...idle };
  let before = '';
  let top = 0;
  let wide = 0;
  for (let i = 0; i < 120 * 120 && weekend.phase !== 'finished'; i++) {
    if (weekend.phase === 'grid' && before !== 'grid') grids.push(car.projection.lat);
    before = weekend.phase;
    const go = reaction < 0 || (weekend.phase === 'racing' && weekend.time >= reaction);
    input.throttle = go ? 1 : 0;
    input.drs = drs && !car.drsOpen && car.drsAvailable && i % 2 === 0;
    // Keeps to its own side.
    const lane = grids.at(-1)!;
    const f = spline.sample(car.projection.s + 12 + car.u * 0.5, SpaSpline.createFrame());
    const aside = Math.atan2(f.x - f.tz * lane - car.pose.x, f.z + f.tx * lane - car.pose.z) - car.pose.yaw;
    input.steer = Math.max(-1, Math.min(1, -2 * Math.atan2(Math.sin(aside), Math.cos(aside))));
    if (weekend.locked) {
      car.u = car.w = 0;
      car.throttle = input.throttle;
    } else car.step(DT, input);
    weekend.update(DT, car, surface.condition);
    top = Math.max(top, car.speed * 3.6);
    if (weekend.phase === 'racing' && weekend.player!.finish === 0) wide = Math.max(wide, Math.abs(car.projection.lat - lane));
  }
  const rival = weekend.order.find((e) => e.car)!;
  const me = weekend.player!;
  return { career, weekend, me, rival, grids, top, wide };
}

test('the drag race goes to the quickest start, side by side and over two wins', () => {
  const quick = dragRace(0, 0, 0.2);
  assert.equal(quick.me.position, 1);
  assert.equal(quick.me.wins, 2);
  assert.ok(quick.wide < 1.5, 'the cars keep to their own side');
  assert.ok(quick.me.run > 7 && quick.me.run < 13);
  assert.ok(quick.grids[0]! > 2 && quick.grids[1]! < -2, 'the other side in the next run');
  assert.ok(dragRace(0, 0, 0.2, false).me.run > quick.me.run + 0.04, 'DRS helps');
  const early = dragRace(0, 0, -1);
  assert.equal(early.me.wins, 0, 'pressing before the lights go out costs the run');
  assert.equal(early.me.position, 2);
  assert.ok(dragRace(0, 3, 0.35).me.run < quick.me.run, 'a better car makes up for a slower start');
  for (const [position, lost, medal] of [[1, 0, 1], [1, 1, 2], [2, 1, 3], [2, 0, 0]] as const) {
    const { career } = dragRace(0, 0, 0.2);
    career.begin();
    assert.equal(career.finish(position, [], false, lost).medal, medal);
  }
});
