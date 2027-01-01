import assert from 'node:assert/strict';
import test from 'node:test';
import { asText } from '../src/kart/KartWalk.ts';

test('a mark is one line that holds the verdict, the thing, the place and the words', () => {
  const text = asText([
    { verdict: 'Remove', note: 'too big', what: 'willow (polder, middle, 2383 m)', at: [1, 2.25, -3], eye: [2383.4, 0, -41.66, 2, 65] },
    { verdict: 'Too empty', note: '', what: 'sky', at: null, eye: [900, 3, 0, 0, 65] },
  ], '7');
  assert.deepEqual(text.split('\n'), [
    'Barikart marks, build 7',
    '1 | Remove | 2383 m | willow (polder, middle, 2383 m) @ 1.0,2.3,-3.0 | eye 2383.4,0.0,-41.7,2.0,65.0 | "too big"',
    '2 | Too empty | 900 m | sky | eye 900.0,3.0,0.0,0.0,65.0',
  ]);
});
