import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Kart } from '../src/kart/Kart.ts';
import { KartPilot } from '../src/kart/KartPilot.ts';
import { KartRace, LINE } from '../src/kart/KartRace.ts';
import { KartRival, tell, TELL } from '../src/kart/KartRival.ts';
import { KartTrack } from '../src/kart/KartTrack.ts';
import { readRoomCode, Room, type Start } from '../src/online/Room.ts';
import type { Dial, WireEvents } from '../src/online/Wire.ts';

const DT = 1 / 120;
const track = new KartTrack();

/** A relay in which everything arrives at once, and nothing for whoever is cut off. */
function relay() {
  const lines: { room: string; events: WireEvents; on: boolean }[] = [];
  const call: Dial = (room, events) => {
    const line = { room, events, on: true };
    lines.push(line);
    queueMicrotask(() => events.open());
    return {
      send: (event, payload) => {
        if (line.on) for (const other of lines) if (other !== line && other.on && other.room === room) other.events.message(event, JSON.parse(JSON.stringify(payload)));
      },
      close: () => (line.on = false),
    };
  };
  return { call, lines };
}

const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 5));
const player = (name: string) => ({ name, livery: 'nordicSlate', number: 7 });

test('friends find each other by the code, and everybody who is ready starts in the same order', async () => {
  const { call } = relay();
  const a = new Room(null, player('Ann'), 1, call);
  await settle();
  const [b, c] = [new Room(a.code, player('Bo'), 1, call), new Room(a.code, player('<b>Cy\u0000</b>'), 1, call)];
  await settle();
  assert.equal(readRoomCode(` ${a.code.toLowerCase()} `), a.code);
  assert.deepEqual([...a.members.values()].map((m) => m.name).sort(), ['Bo', 'bCy/b']);
  assert.ok(a.leads && !b.leads && !c.leads);
  const starts: Start[] = [];
  for (const room of [a, b, c]) room.onStart = (s) => starts.push(s);
  b.setReady(true);
  assert.deepEqual(a.crew.map((m) => m.name), ['Bo']);
  a.start(2);
  assert.equal(starts.length, 2, 'who is not ready stays behind');
  assert.deepEqual(starts[0], starts[1]);
  assert.deepEqual([...starts[0]!.grid].sort(), [a.id, b.id].sort());
  let came = 0;
  a.onFinish = (id, f) => {
    if (id === b.id && f.race === a.race) came = f.time;
  };
  b.finished(301.5, 150);
  assert.equal(came, 301.5);
  a.leave();
  assert.ok(!b.members.has(a.id) && b.leads !== c.leads, 'somebody else may start when the maker left');
  b.leave();
  c.leave();
});

test('a room holds four, the fifth is told so, and another version of the track cannot start along', async () => {
  const { call } = relay();
  const first = new Room(null, player('1'), 1, call);
  await settle();
  const rooms = [first];
  for (const name of ['2', '3', '4']) {
    rooms.push(new Room(first.code, player(name), name === '4' ? 2 : 1, call));
    await settle();
  }
  let full = 0;
  const fifth = new Room(first.code, player('5'), 1, call);
  fifth.onFull = () => full++;
  await settle();
  assert.ok(full);
  fifth.leave();
  assert.equal(first.members.size, 3);
  for (const room of rooms.slice(1)) room.setReady(true);
  assert.equal(first.crew.length, 2);
  for (const room of rooms) room.leave();
});

test('nonsense from the line is not listened to', async () => {
  const { call, lines } = relay();
  const a = new Room(null, player('Ann'), 1, call);
  await settle();
  let poses = 0;
  a.onPose = () => poses++;
  const { message } = lines[0]!.events;
  for (const bad of [null, 3, [], {}, { id: 'X' }, { i: 'X', n: 1, d: ['a'] }, { i: 'X', n: 1, d: new Array(50).fill(1) }, { race: 1, laps: 1e9, grid: [a.id] }, { id: 'X', name: 4, livery: 'a', number: null, track: 1 }]) for (const event of ['p', 'hi', 'go', 'bye', 'what']) message(event, bad);
  assert.equal(poses, 0);
  assert.equal(a.members.size, 0);
  a.leave();
  const rival = new KartRival(0);
  const kart = new Kart(track);
  kart.reset(100, 0);
  rival.hear([1, 2, 3], 0);
  rival.hear([0, 1e9, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0], 0);
  rival.drive(DT, kart, 10);
  assert.equal(kart.place.s, 100);
});

test('a friend drives smoothly here, a moment late, also when messages come in bumps, and the whole way round', () => {
  const [there, here] = [new Kart(track), new Kart(track)];
  there.reset(LINE - 2, 0);
  there.progress = -2;
  here.reset(LINE - 2, 0);
  const pilot = new KartPilot(track, 0);
  const rival = new KartRival(0);
  const post: { due: number; pose: number[] }[] = [];
  const offset = 54321;
  let [told, last, worst, jumps, upside] = [0, 0, 0, 0, 0];
  let seed = 7;
  const chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const before = { x: 0, y: 0, z: 0 };
  for (let n = 0; there.progress < track.length && n < 120 * 500; n++) {
    const now = n * DT * 1000;
    there.step(DT, pilot.update(DT, there, [there]));
    if (now - told >= TELL) {
      told = now;
      // In order, as a line does, with now and then a hitch.
      last = Math.max(last, now + 40 + 40 * chance() + (chance() < 0.02 ? 150 : 0));
      post.push({ due: last, pose: tell(there, now + offset) });
    }
    while (post[0] && post[0].due <= now) rival.hear(post.shift()!.pose, now);
    Object.assign(before, { x: here.x, y: here.y, z: here.z });
    rival.drive(DT, here, now);
    if (now < 3000) continue;
    worst = Math.max(worst, Math.abs(there.progress - here.progress));
    const step = Math.hypot(here.x - before.x, here.y - before.y, here.z - before.z);
    jumps = Math.max(jumps, step);
    if (here.looping) upside++;
  }
  assert.ok(there.progress >= track.length);
  assert.ok(worst < 14, `behind by ${worst}`);
  assert.ok(jumps < 0.75, `jumped ${jumps} m in a step`);
  assert.ok(upside > 100);
  assert.ok(!rival.gone(told + 1000) && rival.gone(told + 5000));
});

test('in a live race nobody waits for who is gone, karts go through each other, and the real time counts', () => {
  const race = new KartRace(track);
  const events: string[] = [];
  race.onEvent = (e) => events.push(e);
  race.remote = (kart, i) => {
    // One stands in the way of everybody, the other lost the line.
    kart.mirror(LINE + 30, 0, 0, 0, { slip: 0, speed: 0, bend: 0, steer: 0, brake: 0, flip: 0, air: 0 }, 30);
    kart.absent = i === 2;
  };
  race.start({ laps: 1, pace: 'medium', live: [1, 0, 2] });
  assert.equal(race.field, 3);
  let away = 0;
  race.clock = () => race.time + away;
  while (race.phase === 'grid') race.step(DT, race.drive(DT));
  let bump = 0;
  for (let n = 0; n < 120 * 500 && race.phase === 'race'; n++) {
    race.step(DT, race.drive(DT));
    // The phone rang for ten seconds.
    away = n === 1000 ? 10 : 0;
    if (race.karts[0]!.progress < 60) bump = Math.max(bump, race.karts[0]!.bump);
  }
  assert.equal(race.phase, 'done');
  assert.equal(bump, 0);
  assert.equal(race.position, 1);
  assert.deepEqual(race.rank().slice(0, 3), [0, 1, 2]);
  const own = race.results[0]!.time;
  race.arrive(1, own - 3, 100);
  race.arrive(1, own - 9, 100);
  assert.equal(race.results.length, 2);
  assert.equal(race.position, 2);
  assert.ok(events.includes('finish'));
});
