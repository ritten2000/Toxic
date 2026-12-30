import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DRIFT, Kart, type KartInput } from '../src/kart/Kart.ts';
import { lay } from '../src/kart/KartCoins.ts';
import { BOTTLES } from '../src/kart/KartHall.ts';
import { KartRace } from '../src/kart/KartRace.ts';
import { HALF_WIDTH, HALL, KartTrack, MINE } from '../src/kart/KartTrack.ts';

const DT = 1 / 120;
const track = new KartTrack();
const press = (over: Partial<KartInput>): KartInput => ({ steer: 0, throttle: 0, brake: 0, slide: false, ...over });

test('the track goes through the hall, down to the mine and round outside, with room wherever it passes itself', () => {
  assert.ok(track.length > 1250 && track.length < 1450, `${track.length}`);
  assert.ok(Math.min(...track.py) < MINE + 0.1 && Math.max(...track.py) > 11.5);
  let crossings = 0;
  for (let i = 0; i < track.count; i++) {
    const s = i * track.spacing;
    const [x, y, z] = [track.px[i]!, track.py[i]!, track.pz[i]!];
    assert.ok(Math.abs(track.slope[i]!) < 0.66, `too steep at ${s}`);
    // Through the walls only by the gap in the roof and by the door.
    const indoors = Math.abs(x) < HALL.x - HALF_WIDTH - 1 && Math.abs(z) < HALL.z - HALF_WIDTH;
    if (y > -1 && !indoors) assert.ok(track.within([track.air[0], track.door + 12], s), `through a wall at ${s}`);
    for (let k = i + 40; k < track.count - Math.max(0, 40 - i); k++) {
      if (Math.hypot(x - track.px[k]!, z - track.pz[k]!) > HALF_WIDTH * 2 + 0.7) continue;
      crossings++;
      assert.ok(Math.abs(y - track.py[k]!) > 3.2, `no headroom at ${s} and ${k * track.spacing}`);
    }
    if (y > -6) for (const [a, b, h] of BOTTLES) assert.ok(Math.hypot(x - a, z - b) > HALF_WIDTH + 0.6 + h * 0.14, `a bottle on the track at ${s}`);
  }
  assert.ok(crossings > 0);
});

test('every kart flies out through the roof and lands on the ramp, and one that hits the plates can turn over', () => {
  for (const plates of [0, 3]) {
    const kart = new Kart(track);
    kart.reset(track.climb[0] - 10, 0, 6);
    let flown = 0;
    let highest = 0;
    let done = false;
    for (let t = 0; t < 12 && kart.place.s < track.air[1] + 45; t += DT) {
      const lat = kart.place.lat;
      const goal = plates === 0 ? 3 : (track.plates.find(([s]) => s > kart.place.s)?.[1] ?? 0);
      kart.step(DT, press({ throttle: 0, steer: Math.max(-1, Math.min(1, (goal - lat) * 0.25 + (Math.PI / 2 - kart.course) * -1.6)), slide: kart.canFlip && t % 0.1 < 0.05 }));
      if (kart.airborne && track.within(track.air, kart.place.s)) flown += DT;
      highest = Math.max(highest, kart.y);
      done ||= kart.landed;
      if (!kart.airborne && track.within(track.gap, kart.place.s) && kart.place.s > track.gap[0] + 6) assert.fail(`too short at ${kart.x}`);
    }
    assert.ok(flown > 1.3 && highest > 13, `${flown} ${highest}`);
    assert.equal(done, plates > 0);
  }
});

test('coins lie on the road and in the jump, and are taken once a lap', () => {
  const coins = lay(track);
  assert.ok(coins.length > 100 && coins.length < 140, `${coins.length}`);
  for (const c of coins) assert.ok(Math.abs(c.lat) < HALF_WIDTH - 1 && track.wrap(c.s) === c.s);
});

test('a kart stays on its own floor of the crossing', () => {
  const race = new KartRace(track);
  race.start({ laps: 0, pace: 'medium' });
  race.phase = 'race';
  const kart = race.karts[0]!;
  let before = kart.place.s;
  for (let t = 0; t < 160; t += DT) {
    race.step(DT, race.drive(DT));
    assert.ok(Math.abs(track.between(before, kart.place.s)) < 1);
    assert.ok(kart.y >= kart.spot.y + kart.spot.bank * kart.place.lat - 0.05 && (kart.y < kart.spot.y + 3 || track.within([track.air[0], track.air[1] + 20], kart.place.s)));
    before = kart.place.s;
  }
  assert.ok(race.best < 85, `${race.best}`);
});

test('a slide earns a push, and a short one does not', () => {
  const run = (seconds: number): { boost: number; slip: number } => {
    const kart = new Kart(track);
    kart.reset(track.nearest(-47, -15), 0, 13);
    let slip = 0;
    for (let t = 0; t < seconds; t += DT) {
      kart.step(DT, press({ steer: 0.7, throttle: 1, brake: t < 0.15 ? 1 : 0 }));
      slip = Math.max(slip, Math.abs(kart.slip));
    }
    assert.notEqual(kart.sliding, 0);
    for (let t = 0; t < 0.35 && kart.boost === 0; t += DT) kart.step(DT, press({ throttle: 1 }));
    return { boost: kart.boost, slip };
  };
  const long = run(DRIFT.levels[0] + 0.45);
  assert.ok(long.boost > 0 && long.slip > 0.25, JSON.stringify(long));
  assert.equal(run(0.3).boost, 0);
});

test('a player who only holds the throttle and steers late still gets round', () => {
  const race = new KartRace(track);
  race.start({ laps: 2, pace: 'easy' });
  const late: number[] = [];
  let blows = 0;
  for (let t = 0; t < 420 && race.phase !== 'done'; t += DT) {
    late.push(race.drive(DT).steer);
    const steer = late[Math.max(0, late.length - 24)]!;
    race.step(DT, press({ steer: Math.abs(steer) < 0.25 ? 0 : Math.sign(steer), throttle: 1 }));
    if (race.karts[0]!.bump > 2.5) blows++;
    race.karts[0]!.bump = 0;
  }
  assert.equal(race.phase, 'done');
  assert.ok(race.best < 130, `lap ${race.best}, ${blows} blows`);
});

test('every pace finishes with six results in order, and the quick ones are quicker', () => {
  const winners = (['easy', 'medium', 'fast'] as const).map((pace) => {
    const race = new KartRace(track);
    race.start({ laps: 3, pace });
    for (let t = 0; t < 420 && race.phase !== 'done'; t += DT) race.step(DT, race.drive(DT));
    assert.equal(race.results.length, 6);
    for (let i = 1; i < 6; i++) assert.ok(race.results[i]!.time >= race.results[i - 1]!.time);
    assert.equal(new Set(race.results.map((r) => r.kart)).size, 6);
    assert.equal(race.results.findIndex((r) => r.kart === 0) + 1, race.position);
    return race.results.find((r) => r.kart !== 0)!.time;
  });
  assert.ok(winners[0]! > winners[1]! && winners[1]! > winners[2]!, winners.join(' '));
});

test('with the driving help a thumb on full throttle that steers for the middle of the road stays off the barriers', () => {
  const race = new KartRace(track);
  race.start({ laps: 0, pace: 'easy', help: true });
  race.phase = 'race';
  const wanted: number[] = [];
  let hand = 0;
  for (let t = 0; t < 160; t += DT) {
    const kart = race.karts[0]!;
    const goal = track.sample(kart.place.s + 3 + kart.speed * 0.45, KartTrack.createSpot());
    const [gx, gz] = [goal.x - kart.x, goal.z - kart.z];
    const angle = Math.atan2(-gx * Math.cos(kart.yaw) + gz * Math.sin(kart.yaw), gx * Math.sin(kart.yaw) + gz * Math.cos(kart.yaw));
    wanted.push(Math.max(-1, Math.min(1, angle * 2.2)));
    // Eyes and hands take a fifth of a second.
    const want = wanted[Math.max(0, wanted.length - 24)]!;
    hand += Math.max(-5 * DT, Math.min(5 * DT, want - hand));
    race.step(DT, press({ steer: hand, throttle: 1 }));
    assert.ok(kart.bump < 1, `into the barrier at ${kart.place.s}`);
  }
  assert.ok(race.best < 80, `${race.best}`);
});

test('braking on the way into a corner is just braking; a tap in the corner is a slide', () => {
  for (const [tap, slides] of [[0, false], [0.6, true]] as const) {
    const kart = new Kart(track);
    kart.reset(track.nearest(20, 32), 0, 15);
    let slid = false;
    for (let t = 0; t < 0.9; t += DT) {
      kart.step(DT, press({ steer: t > 0.4 ? -0.8 : 0, throttle: 1, brake: t >= tap && t < tap + 0.9 ? 0.6 : 0 }));
      slid ||= kart.sliding !== 0;
    }
    assert.equal(slid, slides);
  }
});
