import test from 'node:test';
import assert from 'node:assert/strict';
import { createGuests } from '../src/core/guests.js';

// a row along y, everyone facing west (the sofa), as in the living room
const row = () => createGuests([
  { id: 'man', pos: [1.6, 3.25], home: Math.PI }, { id: 'woman', pos: [1.6, 2.65], home: Math.PI },
  { id: 'boy', pos: [1.6, 2.05], home: Math.PI }, { id: 'girl', pos: [1.6, 1.45], home: Math.PI },
]);

test('before any blink the held thing is in front of her, towards the wall', () => {
  const g = row();
  assert.ok(g.held('girl')[0] < 1.6);
  assert.equal(g.canTake('girl', [2.4, 1.45]), false); // from the room side: no
});

test('a blink turns everyone to face where you stood', () => {
  const g = row();
  g.blink([3.6, 2.2]);
  for (const x of g.guests) {
    const to = [3.6 - x.pos[0], 2.2 - x.pos[1]];
    assert.ok(Math.cos(x.yaw) * to[0] + Math.sin(x.yaw) * to[1] > 0.99 * Math.hypot(...to));
  }
});

test('after a blink it is behind her: never reachable from where you blinked', () => {
  const g = row();
  g.blink([2.5, 1.45]);
  assert.equal(g.canTake('girl', [2.5, 1.45]), false);
  assert.ok(g.held('girl')[0] < 1.6);
});

test('blink from the far end of the row, then walk round behind her with your eyes open', () => {
  const g = row();
  g.blink([1.7, 4.1]); // north end: she now faces north, her back to the open south side
  assert.equal(g.canTake('girl', [1.65, 0.7]), true);
  assert.equal(g.canTake('girl', [1.65, 0.1]), false); // too far
  g.blink([1.65, 0.7]); // blink again there and she has turned round to face you
  assert.equal(g.canTake('girl', [1.65, 0.7]), false);
});

test('reset puts them back facing the wall', () => {
  const g = row();
  g.blink([3, 3]);
  g.reset();
  assert.ok(g.guests.every((x) => x.yaw === Math.PI && !x.turned));
});
