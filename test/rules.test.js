import test from 'node:test';
import assert from 'node:assert/strict';
import { createHorse } from '../src/game/rules.js';

const spot = { x: 1, z: 5 };

test('a made set has to be matched by everyone else, in order', () => {
  const g = createHorse(['a', 'b', 'c']);
  assert.equal(g.shooter, 'a');
  const ev = g.shot(true, { spot, call: 'bank' });
  assert.deepEqual(ev.map((e) => e.type), ['set', 'match']);
  assert.equal(g.state.phase, 'match');
  assert.deepEqual(g.state.shot.spot, spot);
  assert.equal(g.state.shot.call, 'bank');
  assert.equal(g.shooter, 'b');
  g.shot(true);
  assert.equal(g.shooter, 'c');
  g.shot(false);
  assert.equal(g.spelled('c'), 'H');
  // Everyone has had a go: the setter sets again.
  assert.equal(g.state.phase, 'set');
  assert.equal(g.shooter, 'a');
});

test('a missed set passes the set to the next player, with no letter', () => {
  const g = createHorse(['a', 'b', 'c']);
  const ev = g.shot(false, { spot });
  assert.deepEqual(ev.map((e) => e.type), ['missedSet', 'setter']);
  assert.equal(g.shooter, 'b');
  assert.equal(g.state.phase, 'set');
  assert.equal(g.spelled('a'), '');
  g.shot(false, { spot });
  g.shot(false, { spot });
  assert.equal(g.shooter, 'a', 'round the order and back');
});

test('the matchers go in order of play from the setter', () => {
  const g = createHorse(['a', 'b', 'c', 'd']);
  g.shot(false, { spot });
  g.shot(false, { spot });
  assert.equal(g.shooter, 'c');
  g.shot(true, { spot });
  assert.deepEqual(g.state.queue, ['d', 'a', 'b']);
});

test('one letter from out, a missed match gets a second go', () => {
  const g = createHorse(['a', 'b'], { word: 'PIG' });
  for (let i = 0; i < 2; i++) { g.shot(true, { spot }); g.shot(false); }
  assert.equal(g.spelled('b'), 'PI');
  assert.ok(g.onLast('b'));
  g.shot(true, { spot });
  const first = g.shot(false);
  assert.deepEqual(first.map((e) => e.type), ['lastChance']);
  assert.equal(g.shooter, 'b');
  assert.equal(g.spelled('b'), 'PI');
  // Made on the second go: saved.
  const saved = g.shot(true);
  assert.equal(saved[0].type, 'matched');
  assert.equal(saved[0].second, true);
  assert.equal(g.shooter, 'a');
});

test('spell the word and you are out; the last one left wins', () => {
  const g = createHorse(['a', 'b'], { word: 'PIG', lastChance: false });
  let ev = [];
  for (let i = 0; i < 3; i++) { g.shot(true, { spot }); ev = g.shot(false); }
  assert.deepEqual(ev.map((e) => e.type), ['letter', 'out', 'win']);
  assert.ok(g.over);
  assert.equal(g.state.winner, 'a');
  assert.deepEqual(g.shot(true), [], 'nothing more once it is over');
});

test('a player who is out is skipped from then on', () => {
  const g = createHorse(['a', 'b', 'c'], { word: 'PIG', lastChance: false });
  for (let i = 0; i < 3; i++) { g.shot(true, { spot }); g.shot(true); g.shot(false); }
  assert.deepEqual(g.state.out, ['c']);
  assert.equal(g.shooter, 'a');
  g.shot(true, { spot });
  assert.deepEqual(g.state.queue, ['b']);
  g.shot(false);
  g.shot(false, { spot });
  assert.equal(g.shooter, 'b', 'the set passes over c');
});

test('it takes two to play', () => {
  assert.throws(() => createHorse(['a']));
});
