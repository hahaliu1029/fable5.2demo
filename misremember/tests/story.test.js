import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, advance } from '../src/core/story.js';

const play = (events) => {
  let s = initial();
  const all = [];
  for (const ev of events) { const r = advance(s, ev); s = r.state; all.push(...r.effects); }
  return { s, all };
};
const has = (all, type, extra = {}) => all.some((e) => e.type === type && Object.entries(extra).every(([k, v]) => e[k] === v));

test('saying no to dinner makes the Host try again with something worse', () => {
  const { s, all } = play([{ type: 'answer', note: 'dinner', value: 'no' }]);
  assert.ok(has(all, 'drift', { id: 'kitchen.plate', value: 'wrong' }));
  assert.equal(s.dinner, 'asked-again');
});

test('eating starts the kitchen drifting and sends the player to bed', () => {
  const { s, all } = play([{ type: 'answer', note: 'dinner', value: 'yes' }, { type: 'eat' }]);
  assert.equal(s.ate, true);
  assert.ok(has(all, 'drift', { id: 'kitchen.chairs', value: 5 }));
  assert.ok(has(all, 'drift', { id: 'kitchen.clock', value: 13 }));
  assert.ok(has(all, 'note', { id: 'behind', show: true }));
});

test('the bedroom door only appears after the note at the end of the hall is read', () => {
  const before = play([{ type: 'eat' }]);
  assert.ok(!has(before.all, 'unveil'));
  const after = play([{ type: 'eat' }, { type: 'read', note: 'behind' }]);
  assert.ok(has(after.all, 'unveil', { room: 'hall', door: 'bed' }));
  const twice = play([{ type: 'eat' }, { type: 'read', note: 'behind' }, { type: 'read', note: 'behind' }]);
  assert.equal(twice.all.filter((e) => e.type === 'unveil').length, 1);
});

test('reading the note before dinner does nothing', () => {
  assert.ok(!has(play([{ type: 'read', note: 'behind' }]).all, 'unveil'));
});

test('the watch anchors the kitchen and changes the ending', () => {
  const { s, all } = play([{ type: 'eat' }, { type: 'pickup', item: 'watch' }, { type: 'place', item: 'watch', room: 'kitchen' }, { type: 'sleep' }]);
  assert.ok(has(all, 'anchor', { room: 'kitchen' }));
  assert.ok(has(all, 'night', { evening: 2, watch: 'placed' }));
  assert.equal(s.carrying, null);
  assert.equal(s.evening, 2);
});

test('sleep is refused before dinner', () => {
  const { all } = play([{ type: 'sleep' }]);
  assert.ok(!has(all, 'night'));
  assert.ok(has(all, 'say'));
});

// ---------------------------------------------------------------- evening 2
const night = [{ type: 'eat' }, { type: 'sleep' }, { type: 'wake' }];

test('evening two wakes to a table set for six and asks for the count', () => {
  const { all } = play(night);
  assert.ok(has(all, 'set', { id: 'kitchen.chairs', value: 6 }));
  assert.ok(has(all, 'set', { id: 'kitchen.clock', value: 14 }));
  assert.ok(all.some((e) => e.type === 'note' && e.id === 'count' && e.ask));
});

test('a placed watch keeps the clock honest on the second evening', () => {
  const { all } = play([{ type: 'eat' }, { type: 'pickup', item: 'watch' }, { type: 'place', item: 'watch', room: 'kitchen' }, { type: 'sleep' }, { type: 'wake' }]);
  assert.ok(!has(all, 'set', { id: 'kitchen.clock' }));
});

test('the first answer starts a recount and gives away the pantry', () => {
  const { s, all } = play([...night, { type: 'answer', note: 'count', value: 'yes' }]);
  assert.ok(has(all, 'drift', { id: 'kitchen.chairs', value: 7 }));
  assert.ok(has(all, 'pantry'));
  assert.equal(s.answers, 1);
  const no = play([...night, { type: 'answer', note: 'count', value: 'no' }]);
  assert.ok(has(no.all, 'drift', { id: 'kitchen.chairs', value: 5 }));
});

test('every recount that lands asks again, until the rings settle it at three', () => {
  const a = play([...night, { type: 'answer', note: 'count', value: 'yes' }, { type: 'drifted', id: 'kitchen.chairs', value: 7 }]);
  assert.equal(a.s.count, 7);
  assert.ok(a.all.some((e) => e.type === 'note' && e.id === 'count' && e.ask && e.text.includes('SEVEN')));
  const b = play([...night, { type: 'answer', note: 'count', value: 'yes' }, { type: 'pickup', item: 'rings' }, { type: 'place', item: 'rings', room: 'kitchen' },
    { type: 'drifted', id: 'kitchen.chairs', value: 3 }, { type: 'drifted', id: 'kitchen.photo', value: 4 }, { type: 'sleep' }]);
  assert.ok(has(b.all, 'truth', { id: 'kitchen.chairs', value: 3 }));
  assert.ok(has(b.all, 'note', { id: 'her', show: true }));
  assert.ok(has(b.all, 'night', { evening: 3, rings: true }));
  assert.ok(!b.all.slice(-4).some((e) => e.type === 'note' && e.id === 'count' && e.ask));
});

test('evening two cannot be slept through before the table is counted', () => {
  const { all } = play([...night, { type: 'sleep' }]);
  assert.ok(!all.some((e) => e.type === 'night' && e.evening === 3));
});

// ---------------------------------------------------------------- evening 3
const night3 = [...night, { type: 'answer', note: 'count', value: 'yes' }, { type: 'sleep' }, { type: 'wake' }];

test('evening three starts something walking towards the kitchen window', () => {
  const { s, all } = play(night3);
  assert.equal(s.evening, 3);
  assert.ok(has(all, 'drift', { id: 'kitchen.window', value: 2 }));
  const inGarden = play([...night3, { type: 'enter', room: 'garden' }, { type: 'enter', room: 'hall' }, { type: 'enter', room: 'garden' }]);
  assert.equal(inGarden.all.filter((e) => e.type === 'drift' && e.id === 'kitchen.window' && e.value === 3).length, 1);
});

test('the sun switch toggles', () => {
  const { s, all } = play([...night3, { type: 'switch' }, { type: 'switch' }, { type: 'switch' }]);
  assert.equal(s.dark, true);
  assert.deepEqual(all.filter((e) => e.type === 'sun').map((e) => e.on), [false, true, false]);
});

test('the conker makes the windows tell the truth', () => {
  const { all } = play([...night3, { type: 'enter', room: 'garden' }, { type: 'pickup', item: 'conker' }, { type: 'place', item: 'conker', room: 'kitchen' },
    { type: 'drifted', id: 'kitchen.window', value: 'blank' }, { type: 'sleep' }]);
  assert.ok(has(all, 'truth', { id: 'kitchen.window', value: 'blank' }));
  assert.ok(has(all, 'anchor', { item: 'conker' }));
  assert.ok(has(all, 'note', { id: 'never', show: true }));
  assert.ok(has(all, 'night', { evening: 4, conker: true }));
});

test('evening three cannot be slept through without going outside', () => {
  assert.ok(!play([...night3, { type: 'sleep' }]).all.some((e) => e.type === 'night' && e.evening === 4));
});

test('rings carried to bed can still settle the table the next evening', () => {
  const { s, all } = play([...night, { type: 'answer', note: 'count', value: 'yes' }, { type: 'drifted', id: 'kitchen.chairs', value: 7 }, { type: 'pickup', item: 'rings' },
    { type: 'sleep' }, { type: 'wake' }, { type: 'pickup', item: 'rings' }, { type: 'place', item: 'rings', room: 'kitchen' }]);
  assert.equal(s.rings, true);
  assert.ok(has(all, 'anchor', { item: 'rings' }));
  assert.ok(has(all, 'note', { id: 'count', show: false }));
});

// ---------------------------------------------------------------- evening 4
const night4 = [...night3, { type: 'enter', room: 'garden' }, { type: 'sleep' }, { type: 'wake' }];

test('evening four puts the family in the living room', () => {
  const { s, all } = play(night4);
  assert.equal(s.evening, 4);
  assert.ok(has(all, 'set', { id: 'living.guests', value: 4 }));
  assert.ok(!play([...night4, { type: 'sleep' }]).all.some((e) => e.type === 'night' && e.evening === 5));
});

test('leaving the living room sends the guests back to the wall', () => {
  const { all } = play([...night4, { type: 'enter', room: 'living' }, { type: 'enter', room: 'hall' }]);
  assert.ok(has(all, 'guests', { mode: 'reset' }));
});

test('taking the photograph stills them; putting it down sends them back into it', () => {
  const { all } = play([...night4, { type: 'enter', room: 'living' }, { type: 'pickup', item: 'card' }, { type: 'place', item: 'card', room: 'living' },
    { type: 'drifted', id: 'living.guests', value: 0 }, { type: 'sleep' }]);
  assert.ok(has(all, 'truth', { id: 'living.guests', value: 0 }));
  assert.ok(has(all, 'note', { id: 'only', show: true }));
  assert.ok(has(all, 'night', { evening: 5, card: true }));
});

test('you cannot sleep while holding the photograph or the conker', () => {
  const a = play([...night4, { type: 'enter', room: 'living' }, { type: 'pickup', item: 'card' }, { type: 'sleep' }]);
  assert.equal(a.s.evening, 4);
  const b = play([...night3, { type: 'enter', room: 'garden' }, { type: 'pickup', item: 'conker' }, { type: 'sleep' }]);
  assert.equal(b.s.evening, 3);
});

test('the sun is back on after the third night', () => {
  const { s } = play([...night3, { type: 'enter', room: 'garden' }, { type: 'switch' }, { type: 'sleep' }]);
  assert.equal(s.dark, false);
});

// ---------------------------------------------------------------- evening 5
// a full run that set down all four true things, and one that set down none
const full = [{ type: 'eat' }, { type: 'pickup', item: 'watch' }, { type: 'place', item: 'watch', room: 'kitchen' }, { type: 'sleep' }, { type: 'wake' },
  { type: 'answer', note: 'count', value: 'yes' }, { type: 'pickup', item: 'rings' }, { type: 'place', item: 'rings', room: 'kitchen' }, { type: 'sleep' }, { type: 'wake' },
  { type: 'enter', room: 'garden' }, { type: 'pickup', item: 'conker' }, { type: 'place', item: 'conker', room: 'kitchen' }, { type: 'sleep' }, { type: 'wake' },
  { type: 'enter', room: 'living' }, { type: 'pickup', item: 'card' }, { type: 'place', item: 'card', room: 'living' }, { type: 'sleep' }, { type: 'wake' }];
const bare = [...night4, { type: 'enter', room: 'living' }, { type: 'sleep' }, { type: 'wake' }];
const pinAll = ['watch', 'rings', 'conker', 'card'].flatMap((item) => [{ type: 'pickup', item }, { type: 'place', item, room: 'hall' }]);

test('the Host gathers exactly the true things that were set down', () => {
  assert.deepEqual(play(full).s.truths, ['watch', 'rings', 'conker', 'card']);
  const none = play(bare);
  assert.deepEqual(none.s.truths, []);
  assert.ok(has(none.all, 'note', { id: 'untrue', show: true }));
});

test('each true thing pins the last door one stage further', () => {
  const { s, all } = play([...full, ...pinAll]);
  assert.deepEqual(all.filter((e) => e.type === 'stage').map((e) => e.pins), [0, 1, 2, 3, 4]);
  assert.equal(s.pinned.length, 4);
});

test('things that were never set down cannot be picked up, and nothing is pinned twice', () => {
  const a = play([...bare, { type: 'pickup', item: 'watch' }]);
  assert.equal(a.s.carrying, null);
  const b = play([...full, { type: 'pickup', item: 'watch' }, { type: 'place', item: 'watch', room: 'hall' }, { type: 'pickup', item: 'watch' }]);
  assert.equal(b.s.carrying, null);
});

test('the last question is only asked with all four, and yes ends it', () => {
  const three = play([...full, ...pinAll.slice(0, 6), { type: 'enter', room: 'workshop' }]);
  assert.ok(!three.all.some((e) => e.type === 'note' && e.id === 'show'));
  const four = play([...full, ...pinAll, { type: 'enter', room: 'workshop' }, { type: 'answer', note: 'show', value: 'yes' }]);
  assert.ok(has(four.all, 'end', { ending: 'teach' }));
});

test('saying no lets you leave with its blessing; bed is always there', () => {
  const leave = play([...full, ...pinAll, { type: 'enter', room: 'workshop' }, { type: 'answer', note: 'show', value: 'no' }, { type: 'walkout' }]);
  assert.ok(has(leave.all, 'end', { ending: 'leave', blessed: true }));
  assert.ok(has(play([...bare, { type: 'sleep' }]).all, 'end', { ending: 'stay' }));
  assert.ok(has(play([...bare, { type: 'walkout' }]).all, 'end', { ending: 'leave', blessed: false }));
});

test('no two notes share a name', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/core/story.js', import.meta.url), 'utf8');
  const keys = [...src.slice(src.indexOf('export const NOTES'), src.indexOf('};')).matchAll(/^  (\w+):/gm)].map((m) => m[1]);
  assert.equal(new Set(keys).size, keys.length);
});

test('going into the workshop early does not lose the last question', () => {
  const { all } = play([...full, ...pinAll.slice(0, 4), { type: 'enter', room: 'workshop' }, { type: 'enter', room: 'hall' }, ...pinAll.slice(4), { type: 'enter', room: 'workshop' }]);
  assert.ok(all.some((e) => e.type === 'note' && e.id === 'show' && e.ask));
});

test('only a true thing in hand, in the hall, can pin the door', () => {
  const a = play([...full, { type: 'place', item: null, room: 'hall' }, { type: 'place', item: 'watch', room: 'hall' }]);
  assert.equal(a.s.pinned.length, 0);
  const b = play([...full, { type: 'pickup', item: 'watch' }, { type: 'place', item: 'watch', room: 'kitchen' }]);
  assert.equal(b.s.pinned.length, 0);
  assert.equal(b.s.carrying, 'watch');
});
