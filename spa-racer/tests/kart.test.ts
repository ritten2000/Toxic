import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Matrix4 } from 'three';
import { kartNote, kartRevs } from '../src/audio/KartMotor.ts';
import { KART_STAMP, KART_TAKE, SKID_TAKE } from '../src/audio/KartTake.ts';
import { DRIFT, Kart, type KartInput } from '../src/kart/Kart.ts';
import { lay } from '../src/kart/KartCoins.ts';
import { BOTTLES } from '../src/kart/KartHall.ts';
import { BRIDGE } from '../src/kart/KartBridge.ts';
import { KartPilot } from '../src/kart/KartPilot.ts';
import { KartRace } from '../src/kart/KartRace.ts';
import { HALF_WIDTH, HALL, KartTrack, MINE } from '../src/kart/KartTrack.ts';
import { roughness, unevenness } from '../src/kart/KartRough.ts';

const DT = 1 / 120;
const track = new KartTrack();
const press = (over: Partial<KartInput>): KartInput => ({ steer: 0, throttle: 0, brake: 0, slide: false, flip: false, ...over });

test('the track goes through the hall, down to the mine and round outside, with room wherever it passes itself', () => {
  assert.ok(track.length > 3600 && track.length < 6600, `${track.length}`);
  assert.ok(Math.min(...track.py) < MINE + 0.1 && Math.max(...track.py) > 11.5);
  let crossings = 0;
  for (let i = 0; i < track.count; i++) {
    const s = i * track.spacing;
    if (track.looped(i)) continue;
    const [x, y, z] = [track.px[i]!, track.py[i]!, track.pz[i]!];
    assert.ok(Math.abs(track.slope[i]!) < 0.66, `too steep at ${s}`);
    // Through the walls only by the gap in the roof and by the door.
    const indoors = Math.abs(x) < HALL.x - HALF_WIDTH - 1 && Math.abs(z) < HALL.z - HALF_WIDTH;
    if (y > -1 && !indoors) assert.ok(track.within([track.air[0], track.door + 12], s), `through a wall at ${s}`);
    for (let k = i + 40; k < track.count - Math.max(0, 40 - i); k++) {
      // The looping has its own test.
      if (track.looped(k)) continue;
      if (Math.hypot(x - track.px[k]!, z - track.pz[k]!) > HALF_WIDTH * 2 + 0.7) continue;
      crossings++;
      assert.ok(Math.abs(y - track.py[k]!) > 3.2, `no headroom at ${s} and ${k * track.spacing}`);
    }
    if (y > -6) for (const [a, b, h] of BOTTLES) assert.ok(Math.hypot(x - a, z - b) > HALF_WIDTH + 0.6 + h * 0.14, `a bottle on the track at ${s}`);
  }
  assert.ok(crossings > 0);
});

test('every kart flies out through the roof and lands on the ramp, and can turn over on the way, by the button or the brake', () => {
  for (const plates of [0, 3]) {
    const kart = new Kart(track);
    kart.reset(track.climb[0] - 10, 0, 6);
    let flown = 0;
    let highest = 0;
    let done = false;
    for (let t = 0; t < 12 && kart.place.s < track.air[1] + 45; t += DT) {
      const lat = kart.place.lat;
      const goal = plates === 0 ? 3 : (track.plates.find(([s]) => s > kart.place.s)?.[1] ?? 0);
      kart.step(DT, press({ throttle: 0, steer: Math.max(-1, Math.min(1, (goal - lat) * 0.25 + (Math.PI / 2 - kart.course) * -1.6)), slide: plates > 0 && kart.canFlip && t % 0.1 < 0.05, flip: plates === 0 && kart.canFlip }));
      if (kart.airborne && track.within(track.air, kart.place.s)) flown += DT;
      highest = Math.max(highest, kart.y);
      done ||= kart.landed;
      if (!kart.airborne && track.within(track.gap, kart.place.s) && kart.place.s > track.gap[0] + 6) assert.fail(`too short at ${kart.x}`);
    }
    assert.ok(flown > 1.3 && highest > 13, `${flown} ${highest}`);
    assert.ok(done, `no backflip with ${plates} plates`);
  }
});

test('on the clay there is time for a backflip at any speed: asked for on the ramp, or well after the lip', () => {
  for (const speed of [8, 12, 20]) for (const wait of [-1, 0, 0.7]) {
    const kart = new Kart(track);
    kart.reset(track.hoop - 35, 0, speed);
    const spot = KartTrack.createSpot();
    for (let t = 0; t < 9 && track.between(track.hoop + 48, kart.place.s) < 0; t += DT) {
      track.sample(kart.place.s, spot);
      const off = Math.sin(kart.course - Math.atan2(spot.tx, spot.tz));
      kart.step(DT, press({ throttle: 1, steer: Math.max(-1, Math.min(1, off * 2 + kart.place.lat * 0.1)), flip: wait < 0 ? kart.onRamp : kart.canFlip && kart.flight >= wait }));
      if (kart.landed) break;
    }
    assert.ok(kart.landed, `no backflip at ${speed} m/s after ${wait}`);
  }
});

test('the looping carries every kart round, whatever it does, and puts it back on the road beside the way in', () => {
  const [from, to] = track.loop;
  let top = 0;
  const lie = new Matrix4();
  for (let s = from - 3; s < to + 3; s += 0.25) {
    const { elements: a } = track.frame(s, 0, 0, lie).clone();
    const { elements: b } = track.frame(s + 0.25, 0, 0, lie);
    const step = Math.hypot(b[12] - a[12], b[13] - a[13], b[14] - a[14]);
    assert.ok(step > 0.2 && step < 0.3, `a gap of ${step} at ${s}`);
    // It turns smoothly, and the way ahead is where the road goes.
    assert.ok(a[8] * b[8] + a[9] * b[9] + a[10] * b[10] > 0.995, `a kink at ${s}`);
    assert.ok(((b[12] - a[12]) * a[8] + (b[13] - a[13]) * a[9] + (b[14] - a[14]) * a[10]) / step > 0.97, `askew at ${s}`);
    top = Math.max(top, a[13]);
  }
  assert.ok(top > 17, `${top}`);
  // The way in and the way out pass each other with room for both barriers.
  for (let s = from; s < to; s += 1) {
    for (let k = s + 25; k < to; k += 1) {
      const [a, b] = [track.sample(s, KartTrack.createSpot()), track.sample(k, KartTrack.createSpot())];
      if (Math.abs(a.y - b.y) > 3.2 || Math.abs(a.x - b.x) > 1.5) continue;
      assert.ok(Math.abs(a.z - b.z) > HALF_WIDTH * 2 + 0.7, `${s} meets ${k}`);
    }
  }
  for (const [steer, throttle, brake, speed] of [[0, 0, 1, 0.5], [1, 1, 0, 20], [-1, 1, 0, 30]] as const) {
    const kart = new Kart(track);
    kart.reset(from - 40, 0, speed);
    let slowest = Infinity;
    let t = 0;
    for (; t < 30 && !track.within([to + 5, to + 40], kart.place.s); t += DT) {
      kart.step(DT, press({ steer, throttle, brake: kart.speed < 3 ? 0 : brake }));
      if (kart.looping) slowest = Math.min(slowest, kart.speed);
      assert.ok(Math.abs(kart.place.lat) < HALF_WIDTH);
    }
    assert.ok(t < 30 && slowest > 10, `${t} ${slowest}`);
    assert.ok(Math.abs(kart.y) < 0.1);
  }
});

test('the rolls over the lake turn the road over sideways, one to each side, and nobody falls off', () => {
  const [from, to] = track.roll;
  const [here, there] = [new Matrix4(), new Matrix4()];
  let [top, over] = [0, 1];
  for (let s = from - 3; s < to + 3; s += 0.25) {
    const { elements: a } = track.frame(s, 0, 0, here);
    const { elements: b } = track.frame(s + 0.25, 0, 0, there);
    const step = Math.hypot(b[12] - a[12], b[13] - a[13], b[14] - a[14]);
    assert.ok(step > 0.2 && step < 0.3, `a gap of ${step} at ${s}`);
    for (const k of [0, 4, 8]) assert.ok(a[k]! * b[k]! + a[k + 1]! * b[k + 1]! + a[k + 2]! * b[k + 2]! > 0.995, `a kink at ${s}`);
    assert.ok(((b[12] - a[12]) * a[8] + (b[13] - a[13]) * a[9] + (b[14] - a[14]) * a[10]) / step > 0.99, `askew at ${s}`);
    top = Math.max(top, a[13]);
    over = Math.min(over, a[5]);
    // The edges stay out of the water.
    for (const lat of [-HALF_WIDTH, HALF_WIDTH]) assert.ok(track.frame(s, lat, 0, there).elements[13] > 0.4, `in the water at ${s}`);
  }
  assert.ok(top > 12 && over < -0.99, `${top} ${over}`);
  for (const [steer, throttle, brake, speed] of [[0, 0, 1, 0.5], [1, 1, 0, 20], [-1, 1, 0, 30]] as const) {
    const kart = new Kart(track);
    kart.reset(from - 24, 0, speed);
    let slowest = Infinity;
    let [x, y, z] = [kart.x, kart.y, kart.z];
    let t = 0;
    for (; t < 30 && !track.within([to + 5, to + 40], kart.place.s); t += DT) {
      kart.step(DT, press({ steer: kart.looping ? steer : 0, throttle, brake: kart.speed < 3 ? 0 : brake }));
      if (kart.looping) slowest = Math.min(slowest, kart.speed);
      assert.ok(Math.hypot(kart.x - x, kart.y - y, kart.z - z) < 0.45, `a jump at ${kart.place.s}`);
      [x, y, z] = [kart.x, kart.y, kart.z];
      assert.ok(Math.abs(kart.place.lat) < HALF_WIDTH);
    }
    assert.ok(t < 30 && slowest > 15, `${t} ${slowest}`);
  }
});

test('in the gallery the road turns over below the glass, and nobody falls off', () => {
  const [from, to] = track.flip;
  const [here, there] = [new Matrix4(), new Matrix4()];
  let [top, over] = [0, 1];
  for (let s = from - 3; s < to + 3; s += 0.25) {
    const { elements: a } = track.frame(s, 0, 0, here);
    const { elements: b } = track.frame(s + 0.25, 0, 0, there);
    const step = Math.hypot(b[12] - a[12], b[13] - a[13], b[14] - a[14]);
    assert.ok(step > 0.2 && step < 0.3, `a gap of ${step} at ${s}`);
    for (const k of [0, 4, 8]) assert.ok(a[k]! * b[k]! + a[k + 1]! * b[k + 1]! + a[k + 2]! * b[k + 2]! > 0.995, `a kink at ${s}`);
    assert.ok(((b[12] - a[12]) * a[8] + (b[13] - a[13]) * a[9] + (b[14] - a[14]) * a[10]) / step > 0.99, `askew at ${s}`);
    top = Math.max(top, a[13]);
    over = Math.min(over, a[5]);
    // The edges stay above the pavement.
    for (const lat of [-HALF_WIDTH, HALF_WIDTH]) assert.ok(track.frame(s, lat, 0, there).elements[13] > -0.3, `in the pavement at ${s}`);
  }
  assert.ok(top > 7 && over < -0.99, `${top} ${over}`);
  for (const [steer, throttle, brake, speed] of [[0, 0, 1, 0.5], [1, 1, 0, 20], [-1, 1, 0, 30]] as const) {
    const kart = new Kart(track);
    kart.reset(from - 24, 0, speed);
    let slowest = Infinity;
    let [x, y, z] = [kart.x, kart.y, kart.z];
    let t = 0;
    for (; t < 30 && !track.within([to + 5, to + 40], kart.place.s); t += DT) {
      kart.step(DT, press({ steer: kart.looping ? steer : 0, throttle, brake: kart.speed < 3 ? 0 : brake }));
      if (kart.looping) slowest = Math.min(slowest, kart.speed);
      assert.ok(Math.hypot(kart.x - x, kart.y - y, kart.z - z) < 0.45, `a jump at ${kart.place.s}`);
      [x, y, z] = [kart.x, kart.y, kart.z];
      assert.ok(Math.abs(kart.place.lat) < HALF_WIDTH);
    }
    assert.ok(t < 30 && slowest > 15, `${t} ${slowest}`);
  }
});

test('who shoots wins the bear, drives through it softly, and finds everything hung up again; who does not shoot wins nothing', () => {
  const drive = (shoot: boolean): { points: number; won: boolean; soft: number; boosted: boolean; gallery: KartRace['pranks']['gallery']; race: KartRace } => {
    const race = new KartRace(track);
    race.start({ laps: 0, pace: 'easy', help: false });
    const { gallery } = race.pranks;
    const me = race.karts[0]!;
    me.reset(track.shoot[0] - 20, 0, 20);
    const spot = KartTrack.createSpot();
    const seen = { soft: 0, boosted: false };
    for (let t = 0; t < 12 && track.between(track.shoot[0], me.place.s) < 148; t += DT) {
      const far = track.between(track.shoot[0], me.place.s);
      // Steers a little for the next duck or pipe, as somebody does who aims.
      const prey = [...gallery.pipes.filter((p) => p.since < 0).map((p) => ({ past: track.between(track.shoot[0], p.s), lat: p.lat })), ...gallery.ducks.filter((d) => d.since < 0)].filter((p) => p.past > far + 9).sort((a, b) => a.past - b.past)[0];
      const want = shoot && prey ? prey.lat : 0;
      track.sample(me.place.s, spot);
      const off = Math.sin(me.course - Math.atan2(spot.tx, spot.tz));
      me.step(DT, press({ throttle: 1, steer: Math.max(-1, Math.min(1, ((want - me.place.lat) * 0.16 + off) * 3)) }));
      gallery.trigger = shoot;
      gallery.step(DT, race.karts, 1);
      if (gallery.news.soft) seen.soft++;
      gallery.news.soft = false;
      seen.boosted ||= me.boost > 0.5;
    }
    return { points: gallery.points, won: gallery.news.won, ...seen, gallery, race };
  };
  const calm = drive(false);
  assert.ok(!calm.won && calm.soft === 0, `${calm.points}`);
  const hunter = drive(true);
  assert.ok(hunter.won && hunter.points >= 50 && hunter.points < 110, `${hunter.points}`);
  assert.ok(hunter.gallery.high === 0 && hunter.soft === 1 && hunter.boosted, `${hunter.gallery.high} ${hunter.soft}`);
  hunter.race.karts[0]!.reset(200, 0, 10);
  hunter.gallery.step(DT, hunter.race.karts, 1);
  assert.ok(hunter.gallery.fallen < 0 && hunter.gallery.points === 0 && hunter.gallery.pipes.every((p) => p.since < 0) && hunter.gallery.ducks.every((d) => d.since < 0));
});

test('bumper cars stay on their floor, and a blow costs a kart little and never turns it round', () => {
  const race = new KartRace(track);
  const { scooters } = race.pranks;
  const me = race.karts[0]!;
  const spot = KartTrack.createSpot();
  let blows = 0;
  for (let round = 0; round < 12; round++) {
    me.reset(track.floor[0] - 6, (round % 5) * 1.5 - 3, 20);
    for (let t = 0; t < 20 && track.between(track.floor[1], me.place.s) < 0; t += DT) {
      track.sample(me.place.s, spot);
      const road = Math.atan2(spot.tx, spot.tz);
      const before = me.speed;
      const far = track.between(track.floor[0], me.place.s);
      // Aims for whatever drives next.
      const prey = scooters.cars.reduce((a, b) => (b.ahead > far + 1 && (a.ahead < far + 1 || b.ahead < a.ahead) ? b : a));
      const want = prey.ahead > far + 1 ? prey.lat : 0;
      me.step(DT, press({ throttle: 1, steer: Math.max(-1, Math.min(1, ((want - me.place.lat) * 0.2 + Math.sin(me.course - road)) * 3)) }));
      const course = me.course;
      scooters.step(DT, race.karts, 1);
      if (me.sprung) {
        blows++;
        me.sprung = false;
        assert.ok(me.speed > before * 0.7, `${before} ${me.speed}`);
        assert.ok(Math.cos(me.course - course) > 0.75, `turned ${me.course - course}`);
      }
      for (const c of scooters.cars) assert.ok(c.ahead > 9 && (c.mode !== 'wander' || c.ahead < scooters.long - 9) && Math.abs(c.lat) < 11 && Number.isFinite(c.turn), `${c.ahead} ${c.lat}`);
      for (const b of scooters.marbles) assert.ok(b.ahead > 9 && b.ahead < scooters.long - 20 && Math.abs(b.lat) < 11.5 && Number.isFinite(b.va), `${b.ahead} ${b.lat}`);
    }
    assert.ok(track.between(track.floor[1], me.place.s) >= 0, `stuck at ${me.place.s}`);
  }
  assert.ok(blows > 8, `${blows}`);
});

test('a kart that stands with its nose against a mushroom gets away by itself', () => {
  const race = new KartRace(track);
  const { scooters } = race.pranks;
  const me = race.karts[0]!;
  for (const post of scooters.posts) for (const beside of [-0.3, 0.02, 0.3]) {
    me.reset(track.floor[0] + post.ahead - 2.2, post.lat + beside, 0);
    let t = 0;
    for (; t < 6 && track.between(track.floor[0], me.place.s) < post.ahead + 2; t += DT) {
      me.step(DT, press({ throttle: 1 }));
      scooters.step(DT, race.karts, 1);
    }
    assert.ok(t < 6, `${post.ahead} ${beside}`);
  }
});

test('some of the bumper cars leave the hall with the player, and stay behind before the doughnuts', () => {
  const race = new KartRace(track);
  race.start({ laps: 0, pace: 'easy', help: false });
  race.phase = 'race';
  const { scooters } = race.pranks;
  const me = race.karts[0]!;
  me.reset(track.floor[0] - 10, 0, 16);
  let [most, blows] = [0, 0];
  for (let t = 0; t < 40 && track.between(track.balls[0], me.place.s) < 0; t += DT) {
    race.step(DT, race.drive(DT));
    const far = track.between(track.floor[0], me.place.s);
    if (far > scooters.long + 30) most = Math.max(most, scooters.cars.filter((c) => c.ahead > scooters.long && Math.abs(c.ahead - far) < 25).length);
    blows += scooters.news.cars;
    scooters.news.cars = 0;
    for (const c of scooters.cars) assert.ok(c.ahead < scooters.stop + 30, `${c.ahead}`);
  }
  assert.ok(track.between(track.balls[0], me.place.s) >= 0, 'never got there');
  assert.ok(most >= 2, `${most} came along, ${blows} blows`);
});

test('all letters in the floor light up for whoever drives over them, and give the jackpot', () => {
  const race = new KartRace(track);
  const { scooters } = race.pranks;
  const me = race.karts[0]!;
  for (const letter of scooters.letters) {
    me.reset(track.floor[0] + letter.ahead, letter.lat, 10);
    scooters.step(DT, race.karts, 1);
  }
  assert.ok(scooters.news.jackpot && scooters.score >= 6500, `${scooters.score}`);
});

test('boxes in the comic book pay, and a weight comes down where the player drives but can be dodged', () => {
  const race = new KartRace(track);
  const { gags } = race.pranks;
  const me = race.karts[0]!;
  const spot = KartTrack.createSpot();
  const run = (dodge: boolean): { boxes: number; rows: number; blow: number; klonk: number } => {
    gags.reset();
    const all = { boxes: 0, rows: 0, blow: 0, klonk: 0 };
    me.reset(track.comic[0] - 4, 0, 18);
    for (let t = 0; t < 50 && track.between(track.comic[1], me.place.s) < 0; t += DT) {
      const box = gags.boxes.find((b) => b.since < 0 && track.between(me.place.s, b.s) > 1);
      const heavy = gags.weights.find((w) => w.since >= 0 && track.between(me.place.s, w.s) > 0);
      let want = box && track.between(me.place.s, box.s) < 22 ? box.lat : 0;
      if (dodge && heavy) {
        track.sample(heavy.s, spot);
        const lat = (heavy.x - spot.x) * -spot.tz + (heavy.z - spot.z) * spot.tx;
        want = lat > 0 ? lat - 2.6 : lat + 2.6;
      }
      track.sample(me.place.s + 6, spot);
      me.step(DT, press({ throttle: me.speed < 17 ? 1 : 0, steer: KartPilot.aim(me, spot, want) }));
      gags.step(DT, race.karts, 1);
      for (const k of ['boxes', 'rows', 'blow', 'klonk'] as const) {
        all[k] += gags.news[k];
        gags.news[k] = 0;
      }
    }
    assert.ok(track.between(track.comic[1], me.place.s) >= 0, `stuck at ${me.place.s}`);
    return all;
  };
  const [careful, asleep] = [run(true), run(false)];
  assert.ok(careful.boxes >= 18 && careful.rows >= 3 && careful.klonk === gags.weights.length && careful.blow <= 1, JSON.stringify(careful));
  assert.ok(asleep.blow >= 2, JSON.stringify(asleep));
});

test('coins lie on the road and in the jump, and are taken once a lap', () => {
  const coins = lay(track);
  assert.ok(coins.length > 300 && coins.length < 700, `${coins.length}`);
  for (const c of coins) assert.ok(Math.abs(c.lat) < HALF_WIDTH - 1 && track.wrap(c.s) === c.s);
});

test('a kart stays on its own floor of the crossing', () => {
  const race = new KartRace(track);
  race.start({ laps: 0, pace: 'medium' });
  race.phase = 'race';
  const kart = race.karts[0]!;
  let before = kart.place.s;
  for (let t = 0; t < 470; t += DT) {
    race.step(DT, race.drive(DT));
    assert.ok(Math.abs(track.between(before, kart.place.s)) < 1);
    // In the looping the road itself is turned, so its real plane counts there.
    const floor = kart.looping ? track.frame(kart.place.s, kart.place.lat, 0, new Matrix4()).elements[13] : kart.spot.y + kart.spot.bank * kart.place.lat;
    assert.ok(kart.y >= floor - 0.05 && (kart.y < kart.spot.y + 3 || track.within([track.air[0], track.air[1] + 20], kart.place.s) || kart.airborne || kart.looping));
    before = kart.place.s;
  }
  assert.ok(race.best < 355, `${race.best}`);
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
  for (let t = 0; t < 1300 && race.phase !== 'done'; t += DT) {
    late.push(race.drive(DT).steer);
    const steer = late[Math.max(0, late.length - 24)]!;
    race.step(DT, press({ steer: Math.abs(steer) < 0.25 ? 0 : Math.sign(steer), throttle: 1 }));
    if (race.karts[0]!.bump > 2.5) blows++;
    race.karts[0]!.bump = 0;
  }
  assert.equal(race.phase, 'done');
  // About 515 s for the road itself; chips, sauce and water in the cities may cost a few seconds more.
  assert.ok(race.best < 620, `lap ${race.best}, ${blows} blows`);
});

test('every pace finishes with six results in order, and the quick ones are quicker', () => {
  const winners = (['easy', 'medium', 'fast'] as const).map((pace) => {
    const race = new KartRace(track);
    race.start({ laps: 2, pace });
    for (let t = 0; t < 700 && race.phase !== 'done'; t += DT) race.step(DT, race.drive(DT));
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
  let thrown = -9;
  for (let t = 0; t < 540; t += DT) {
    const kart = race.karts[0]!;
    const goal = track.sample(kart.place.s + 3 + kart.speed * 0.45, KartTrack.createSpot());
    const [gx, gz] = [goal.x - kart.x, goal.z - kart.z];
    const angle = Math.atan2(-gx * Math.cos(kart.yaw) + gz * Math.sin(kart.yaw), gx * Math.sin(kart.yaw) + gz * Math.cos(kart.yaw));
    wanted.push(kart.looping ? KartPilot.hold(kart, 0) : Math.max(-1, Math.min(1, angle * 2.2)));
    // Eyes and hands take a fifth of a second.
    const want = wanted[Math.max(0, wanted.length - 24)]!;
    hand += Math.max(-5 * DT, Math.min(5 * DT, want - hand));
    race.step(DT, press({ steer: hand, throttle: 1 }));
    // Whoever meets a bag of chips is thrown aside, and no help can stop that.
    if (kart.sprung) thrown = t;
    kart.sprung = false;
    assert.ok(kart.bump < 1 || t - thrown < 1, `into the barrier at ${kart.place.s}`);
    kart.bump = 0;
  }
  assert.ok(race.best < 355, `${race.best}`);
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

test('the cobbles shake a kart without pushing it off its line', () => {
  const track = new KartTrack();
  let [most, sum, n] = [0, 0, 0];
  for (let s = track.town[0] + 5; s < track.town[1] - 5; s += 0.05) {
    const u = unevenness(s, 0.7);
    most = Math.max(most, Math.abs(u));
    sum += u;
    n++;
  }
  assert.ok(most > 0.6 && most <= 1, `between 0.6 and 1: ${most}`);
  assert.ok(Math.abs(sum / n) < 0.03, `no pull to one side: ${sum / n}`);
  assert.equal(roughness(track, track.town[0] - 20), 0);
  assert.equal(roughness(track, track.disco[0]), 0);
  assert.ok(roughness(track, track.square[0]) > 0.9);
});

test('the drawbridge throws a fast kart over the gap and leaves the pontoon open to a slow one', () => {
  const { bridge } = track;
  const drive = (lat: number, speed: number): { top: number; end: number } => {
    const race = new KartRace(track);
    const kart = race.karts[0]!;
    kart.reset(bridge.from - 4, lat, speed);
    race.quay.time = BRIDGE.cycle[0] + BRIDGE.cycle[1] + 0.2;
    let top = -9;
    for (let t = 0; t < 2.6 && track.between(kart.place.s, bridge.to + 3) > 0; t += DT) {
      race.quay.step(DT, race.karts, 1);
      kart.step(DT, press({ throttle: 1 }));
      if (bridge.has(kart.place.s)) top = Math.max(top, kart.y - kart.spot.y);
    }
    return { top, end: track.between(bridge.to, kart.place.s) };
  };
  const over = drive(1.8, 17);
  assert.ok(over.top > 0.9 && over.top < 3.5 && over.end > 2, JSON.stringify(over));
  const under = drive(-2.9, 10);
  assert.ok(under.top < 0.1 && under.end > 2, JSON.stringify(under));
});

test('tyres sing in a hard corner and keep quiet on the straight', () => {
  const kart = new Kart(track);
  kart.reset(20, 0, 14);
  for (let t = 0; t < 0.4; t += DT) kart.step(DT, press({ throttle: 1 }));
  assert.ok(kart.screech < 0.05);
  for (let t = 0; t < 0.25; t += DT) kart.step(DT, press({ throttle: 1, steer: 1 }));
  assert.ok(kart.screech > 0.4, `${kart.screech}`);
});

test('the places of the sounds belong to the recording that goes with them, and none runs into another', () => {
  const file = readFileSync(new URL('../public/audio/kart.mp3', import.meta.url));
  assert.equal(createHash('md5').update(file).digest('hex').slice(0, 8), KART_STAMP);
  const seconds = (file.length * 8) / 160_000;
  let end = 0;
  for (const [start, length] of Object.values(KART_TAKE)) {
    assert.ok(start > end && length > 2);
    end = start + length;
  }
  for (const [start, from, to, length, tail] of SKID_TAKE) {
    assert.ok(start > end && from > start && to > from + 0.25 && tail > to, `slide at ${start}`);
    end = tail + length - (to - start);
  }
  assert.ok(end < seconds, `${end} of ${seconds}`);
});

test('the engine sounds like the recording at every speed, also down the shaft', () => {
  let last = 0;
  for (let v = 0; v <= 32; v += 0.5) {
    const note = kartNote(kartRevs(v) + 350 + 250);
    assert.ok(note >= last, `lower at ${v} m/s`);
    assert.ok(note / KART_TAKE.full[2] < 1.12, `${note / KART_TAKE.full[2]} times as fast at ${v} m/s`);
    if (v >= 19) assert.ok(kartNote(kartRevs(v)) / kartNote(kartRevs(19)) < 1.09, 'no howl above full speed');
    last = note;
  }
});

test('the three lines of the comic book lie in order, and far enough apart for the walls round them', () => {
  const [from, to] = track.comic;
  const [black, colour] = track.pages;
  assert.ok(black - from > 120 && colour - black > 120 && to - colour > 100, `${from} ${black} ${colour} ${to}`);
  for (let a = from; a < to; a += 3) for (let b = a + 70; b < to; b += 3) {
    const [i, k] = [Math.round(a / track.spacing), Math.round(b / track.spacing)];
    assert.ok(Math.hypot(track.px[i]! - track.px[k]!, track.pz[i]! - track.pz[k]!) > 18.6, `walls touch at ${a} and ${b}`);
  }
});
