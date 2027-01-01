import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GhostLap, GhostRecorder } from '../src/kart/GhostLap.ts';
import { KartRace } from '../src/kart/KartRace.ts';
import { KartTrack } from '../src/kart/KartTrack.ts';

const DT = 1 / 120;

test('a kart ghost drives the lap again, also after it was stored', () => {
  const track = new KartTrack();
  const race = new KartRace(track);
  const recorder = new GhostRecorder();
  const kart = race.karts[0]!;
  const riding = (along: number) => ({ x: kart.x, y: kart.y, z: kart.z, yaw: kart.yaw, along });
  const laps: (GhostLap | null)[] = [];
  const seen: { t: number; x: number; z: number; along: number }[] = [];
  race.onEvent = (event) => {
    if (event !== 'lap' && event !== 'best') return;
    laps.push(recorder.end(race.lastLap, riding(track.length)));
    recorder.begin(true);
  };
  race.start({ laps: 0, pace: 'medium' });
  for (let t = 0; t < 660 && laps.length < 2; t += DT) {
    race.step(DT, race.drive(DT));
    if (race.phase !== 'race') continue;
    recorder.add(race.lapTime, riding(race.along));
    if (race.lap === 2) seen.push({ t: race.lapTime, x: kart.x, z: kart.z, along: race.along });
  }
  assert.equal(laps[0], null, 'the lap from the grid is no ghost');
  const lap = GhostLap.parse(String(laps[1]));
  assert.ok(lap);
  assert.ok(Math.abs(lap.time - race.lastLap) < 1e-9);
  assert.ok(String(lap).length < 160000, `${String(lap).length}`);
  const pose = { x: 0, y: 0, z: 0, yaw: 0 };
  let furthest = 0;
  for (const s of seen) {
    if (s.t >= lap.time) continue;
    assert.ok(lap.at(s.t, pose));
    assert.ok(Math.hypot(pose.x - s.x, pose.z - s.z) < 0.35, `${Math.hypot(pose.x - s.x, pose.z - s.z)} m off at ${s.t}`);
    // Racing against yourself: always level, but after a knock back only once you are past that place again.
    if (s.along <= furthest) continue;
    furthest = s.along;
    // At a standstill a centimetre takes long, so there the place counts.
    assert.ok(Math.abs(s.t - lap.when(s.along)) < 0.05 || Math.abs(s.along - lap.along(s.t)) < 0.05, `${s.t - lap.when(s.along)} s at ${s.t}`);
  }
  assert.equal(lap.at(lap.time, pose), false);
  for (const bad of [null, '', '{}', '{"time":30,"data":[1,2]}', '{"time":30,"data":[1,2,3,4,5,6,7,8,9,"a"]}']) assert.equal(GhostLap.parse(bad), null);
});
