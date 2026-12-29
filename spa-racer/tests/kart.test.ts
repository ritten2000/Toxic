import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DRIFT, Kart, type KartInput } from '../src/kart/Kart.ts';
import { BOTTLES } from '../src/kart/KartHall.ts';
import { KartRace } from '../src/kart/KartRace.ts';
import { HALF_WIDTH, HALL, KartTrack } from '../src/kart/KartTrack.ts';

const DT = 1 / 120;
const track = new KartTrack();
const press = (over: Partial<KartInput>): KartInput => ({ steer: 0, throttle: 0, brake: 0, slide: false, ...over });

test('the indoor track fits in the hall, and where it crosses itself there is room below the bridge', () => {
  assert.ok(track.length > 420 && track.length < 540, `${track.length}`);
  let crossings = 0;
  for (let i = 0; i < track.count; i++) {
    assert.ok(Math.abs(track.px[i]!) < HALL.x - HALF_WIDTH - 1 && Math.abs(track.pz[i]!) < HALL.z - HALF_WIDTH - 1);
    assert.ok(Math.abs(track.slope[i]!) < 0.25, `too steep at ${i}`);
    for (let k = i + 40; k < track.count - Math.max(0, 40 - i); k++) {
      const d = Math.hypot(track.px[i]! - track.px[k]!, track.pz[i]! - track.pz[k]!);
      if (d > HALF_WIDTH * 2 + 1) continue;
      crossings++;
      assert.ok(Math.abs(track.py[i]! - track.py[k]!) > 3.2, `no headroom at ${i} and ${k}`);
    }
    for (const [x, z, h] of BOTTLES) assert.ok(Math.hypot(track.px[i]! - x, track.pz[i]! - z) > HALF_WIDTH + 0.6 + h * 0.14, `a bottle on the track at ${i}`);
  }
  assert.ok(crossings > 0);
});

test('a kart stays on its own floor of the crossing', () => {
  const race = new KartRace(track);
  race.start({ laps: 0, pace: 'medium' });
  race.phase = 'race';
  const kart = race.karts[0]!;
  let before = kart.place.s;
  for (let t = 0; t < 45; t += DT) {
    race.step(DT, race.drive(DT));
    assert.ok(Math.abs(track.between(before, kart.place.s)) < 1);
    assert.ok(kart.y >= kart.spot.y - 1e-6 && kart.y < kart.spot.y + 1.2);
    before = kart.place.s;
  }
  assert.ok(race.best < 40);
});

test('a slide earns a push, and a short one does not', () => {
  const run = (seconds: number): { boost: number; slip: number } => {
    const kart = new Kart(track);
    kart.reset(track.nearest(41, 25), 0, 13);
    let slip = 0;
    for (let t = 0; t < seconds; t += DT) {
      kart.step(DT, press({ steer: -0.8, throttle: 1, brake: t < 0.15 ? 1 : 0 }));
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
  race.start({ laps: 3, pace: 'easy' });
  const late: number[] = [];
  let blows = 0;
  for (let t = 0; t < 240 && race.phase !== 'done'; t += DT) {
    late.push(race.drive(DT).steer);
    const steer = late[Math.max(0, late.length - 24)]!;
    race.step(DT, press({ steer: Math.abs(steer) < 0.25 ? 0 : Math.sign(steer), throttle: 1 }));
    if (race.karts[0]!.bump > 2.5) blows++;
    race.karts[0]!.bump = 0;
  }
  assert.equal(race.phase, 'done');
  assert.ok(race.best < 60, `lap ${race.best}, ${blows} blows`);
});

test('every pace finishes with six results in order, and the quick ones are quicker', () => {
  const winners = (['easy', 'medium', 'fast'] as const).map((pace) => {
    const race = new KartRace(track);
    race.start({ laps: 3, pace });
    for (let t = 0; t < 240 && race.phase !== 'done'; t += DT) race.step(DT, race.drive(DT));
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
  for (let t = 0; t < 70; t += DT) {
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
  assert.ok(race.best < 36, `${race.best}`);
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

test('an introduction on the grid moves the first light, not the race', () => {
  const race = new KartRace(track);
  const first = (intro: number): number => {
    race.start({ laps: 3, pace: 'easy', intro });
    let t = 0;
    for (; race.lights === 0 && t < 20; t += DT) race.step(DT, press({ throttle: 1 }));
    return t;
  };
  assert.ok(Math.abs(first(2.6) - first(0) - 2.6) < 0.02);
  assert.equal(race.time, 0);
});
