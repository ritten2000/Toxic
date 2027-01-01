import assert from 'node:assert/strict';
import test from 'node:test';
import { Kart } from '../src/kart/Kart.ts';
import { ground, KartGround } from '../src/kart/KartGround.ts';
import { KartTrack } from '../src/kart/KartTrack.ts';

const track = new KartTrack();
const middle = ([a, b]: readonly [number, number]): number => (a + b) / 2;

/** Four seconds on one ground at full speed: how far the camera moves up and down, how far it leans, how often it turns round. */
function ride(s: number, speed = 20): { most: number; lean: number; turns: number } {
  const me = new Kart(track);
  const g = new KartGround();
  me.reset(s, 0, speed);
  let [most, lean, turns, last, way] = [0, 0, 0, 0, 0];
  for (let i = 0; i < 300; i++) {
    me.progress += speed / 60;
    g.update(1 / 60, me, i === 0);
    if (i < 60) continue;
    most = Math.max(most, Math.abs(g.heave));
    lean = Math.max(lean, Math.abs(g.lean));
    const now = Math.sign(g.heave - last);
    if (now !== 0 && now !== way) turns++;
    [last, way] = [g.heave, now || way];
  }
  return { most, lean, turns: turns / 4 };
}

test('every ground moves the camera in its own way, and never much', () => {
  assert.equal(ground(track, 400), null);
  const spots = { soil: middle(track.wood), paper: middle(track.comic), glaze: middle(track.waffles), timber: middle(track.lake), setts: track.town[0] + 20 };
  for (const [name, s] of Object.entries(spots)) assert.equal(ground(track, s), name);
  const [soil, paper, glaze, timber, setts] = Object.values(spots).map((s) => ride(s)) as [ReturnType<typeof ride>, ReturnType<typeof ride>, ReturnType<typeof ride>, ReturnType<typeof ride>, ReturnType<typeof ride>];
  for (const r of [soil, paper, glaze, timber, setts]) assert.ok(r.most < 0.04 && r.lean < 0.02, JSON.stringify(r));
  assert.ok(paper.most < 1e-6 && paper.lean > 0.005, 'paper is smooth');
  assert.ok(soil.turns < 6 && soil.most > setts.most && setts.turns > soil.turns * 2, JSON.stringify({ soil, setts }));
  assert.ok(ride(spots.setts, 0).most < 1e-6, 'still at a standstill');
});

test('a landing dips and comes to rest again', () => {
  const me = new Kart(track);
  const g = new KartGround();
  me.reset(400, 0, 20);
  g.update(1 / 60, me, true);
  g.land(9);
  let low = 0;
  for (let i = 0; i < 90; i++) {
    g.update(1 / 60, me, false);
    low = Math.min(low, g.heave);
  }
  assert.ok(low < -0.05 && low > -0.16, `${low}`);
  assert.ok(Math.abs(g.heave) < 0.002);
});
