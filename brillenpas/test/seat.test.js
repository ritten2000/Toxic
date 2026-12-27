import test from 'node:test';
import assert from 'node:assert/strict';
import { seatDrop } from '../public/fit.js';
import { analyze } from '../public/analyze.js';

test('bovenrand komt niet boven de wenkbrauwen', () => {
  for (const top of [18, 22, 26]) assert.ok(top - seatDrop(16, { top, lensH: 44 }) <= 16.01 || seatDrop(16, { top, lensH: 44 }) >= 9);
  assert.equal(seatDrop(20, { top: 18, lensH: 40 }), 3);
  assert.equal(seatDrop(5, { top: 30, lensH: 60 }), 12);
});

test('slagschaduw verdwijnt, onderrand van het montuur blijft', () => {
  const w = 600, h = 300, px = new Uint8ClampedArray(w * h * 4).fill(255);
  const set = (x, y, v) => { const i = (y * w + x) * 4; px[i] = px[i + 1] = px[i + 2] = v; };
  for (const x0 of [60, 320]) {
    for (let y = 0; y < 30; y++) for (let x = x0 - 30; x < x0 + 250; x++) set(x, 210 + y, Math.min(255, 70 + y * 7)); // schaduw
    for (let y = 70; y < 210; y++) for (let x = x0; x < x0 + 220; x++) set(x, y, y < 84 || y >= 196 || x < x0 + 14 || x >= x0 + 206 ? 20 : 255);
  }
  for (let y = 80; y < 100; y++) for (let x = 270; x < 330; x++) set(x, y, 20);
  const a = analyze(px, w, h);
  assert.ok(a.lenses);
  assert.ok(a.box.y1 <= 214, `schaduw blijft hangen tot ${a.box.y1}`);
  for (let x = 80; x < 260; x++) assert.equal(a.isBg[203 * w + x], 0);
});
