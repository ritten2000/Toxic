import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levels } from '../src/core/Picture.ts';

test('every smaller copy of a texture is filled, down to one pixel', () => {
  const [w, h] = [256, 188];
  const data = new Uint8Array(w * h * 4).fill(255);
  for (let i = 0; i < data.length; i += 4) data.set([90, 120, 40], i);
  const all = levels(data, w, h, 4, true);
  assert.equal(all.length, 9);
  assert.deepEqual([all.at(-1)!.width, all.at(-1)!.height], [1, 1]);
  for (const l of all) for (let i = 0; i < l.data.length; i += 4) assert.deepEqual([...l.data.slice(i, i + 4)], [90, 120, 40, 255]);
});

test('see-through pixels do not darken the smaller copies, and light is averaged as light', () => {
  const leaf = levels(new Uint8Array([200, 100, 50, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 2, 2, 4, true)[1]!;
  assert.deepEqual([...leaf.data], [200, 100, 50, 64]);
  const check = new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255]);
  assert.equal(levels(check, 2, 2, 4, true)[1]!.data[0], 188);
  assert.equal(levels(check, 2, 2, 4, false)[1]!.data[0], 128);
  assert.deepEqual([...levels(new Uint8Array([0, 100, 200, 100]), 2, 2, 1, false)[1]!.data], [100]);
});
