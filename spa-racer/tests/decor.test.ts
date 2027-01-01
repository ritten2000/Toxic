import assert from 'node:assert/strict';
import test from 'node:test';
import { plan, Taken } from '../src/kart/KartDecor.ts';
import { ROOM, shape, type Kind } from '../src/kart/KartDecorKit.ts';
import { HALF_WIDTH, KartTrack } from '../src/kart/KartTrack.ts';

const track = new KartTrack();
const pieces = plan(track, new Taken());

test('the same road always gets the same decor', () => {
  assert.deepEqual(plan(new KartTrack(), new Taken()), pieces);
  assert.ok(pieces.length > 500);
});

test('nothing stands on the road, and large things keep their distance from each other', () => {
  const large = pieces.filter((p) => p.layer === 'middle' || p.layer === 'mark');
  for (const p of large) {
    const [r, high] = ROOM[p.kind];
    for (let i = 0; i < track.count; i += 4) {
      if (track.py[i]! < -1.5 || track.py[i]! > high * p.size) continue;
      assert.ok(Math.hypot(track.px[i]! - p.x, track.pz[i]! - p.z) > HALF_WIDTH + 0.4, `${p.kind} at ${p.s.toFixed(0)}`);
    }
    for (const q of large) if (q !== p) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > Math.min(r * p.size, ROOM[q.kind][0] * q.size) * 0.7, `${p.kind} and ${q.kind} at ${p.s.toFixed(0)}`);
  }
});

test('in front something goes by at least every ten metres', () => {
  const at = new Map<string, number[]>();
  for (const p of pieces) if (p.layer === 'front' && p.lat > 0) at.set(p.theme, [...(at.get(p.theme) ?? []), p.s]);
  for (const [theme, list] of at) {
    // A theme may have several stretches; only the steps within one count.
    for (let i = 1; i < list.length; i++) assert.ok(list[i]! - list[i - 1]! <= 10 || list[i]! - list[i - 1]! > 20, `${theme} at ${list[i]!.toFixed(0)}`);
  }
});

test('every shape has its numbers, stands on the ground and fits its room', () => {
  for (const kind of Object.keys(ROOM) as Kind[]) {
    const g = shape(kind);
    for (const key of ['position', 'normal', 'aTone', 'aStuff']) for (const v of g.attributes[key]!.array) assert.ok(Number.isFinite(v), `${kind} ${key}`);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    assert.ok(min.y < 0.5 && min.y > -1.2, `${kind} ${min.y}`);
    assert.ok(Math.abs(max.y - ROOM[kind][1]) < ROOM[kind][1] * 0.5 + 0.4, `${kind} is ${max.y.toFixed(1)} high`);
  }
});
