import test from 'node:test';
import assert from 'node:assert/strict';
import { GFX, fakeInput, fakeStage, quietHud, silent } from './helpers.js';
import { createMatch } from '../src/game/match.js';
import { playOut } from '../src/game/sim.js';
import { seeded } from '../src/game/shot.js';
import { COURTS } from '../src/courts.js';
import { ROSTER, PEOPLE, heightOf } from '../src/cast/index.js';

const by = (id) => ROSTER.find((r) => r.id === id);

test('the whole cast is on the roster, each with lines to say', () => {
  assert.equal(ROSTER.length, 9);
  for (const r of ROSTER) {
    assert.ok(PEOPLE[r.id], `${r.id} is sculpted`);
    for (const k of ['set', 'match', 'miss', 'letter', 'out', 'win']) assert.ok(r.says[k].length, `${r.id} says something on ${k}`);
    const sum = r.touch + r.aim + r.nerve;
    assert.ok(sum > 2.85 && sum < 3.2, `${r.id}'s shooting adds up to about the same as everyone's (${sum})`);
    assert.ok(heightOf(r.id) > 1.6 && heightOf(r.id) < 2, `${r.id} stands a believable height`);
  }
});

test('a game between the computer players always ends with one standing', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const r = playOut([by('dario'), by('sam'), by('demis')], { rng: seeded(seed), height: heightOf });
    assert.ok(r.winner, `game ${seed} has a winner`);
    const losers = Object.entries(r.letters).filter(([id]) => id !== r.winner);
    for (const [id, n] of losers) assert.equal(n, 5, `${id} spelled HORSE`);
    assert.ok(r.letters[r.winner] < 5);
  }
});

test('on Mars, the game still plays', () => {
  const r = playOut([by('elon'), by('zuck')], { rng: seeded(9), gravity: 3.71, word: 'PIG', height: heightOf });
  assert.ok(r.winner);
});

const run = (m, seconds, each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 60) { each(t); m.update(1 / 60); } };

test('a computer game on the court plays out to the end', () => {
  let result = null;
  const input = fakeInput();
  const m = createMatch({ GFX, stage: fakeStage(), sound: silent, input, held: input.held, hud: quietHud, rng: seeded(3),
    setup: { players: [{ id: 'dario', ctrl: 'cpu' }, { id: 'sam', ctrl: 'cpu' }], court: COURTS[0], word: 'PIG' }, done: (r) => { result = r; } });
  for (let t = 0; t < 900 && !result; t += 1 / 60) m.update(1 / 60);
  assert.ok(result, 'it finished');
  assert.ok(['dario', 'sam'].includes(result.winner));
  assert.equal(Math.max(...Object.values(result.letters)), 3);
  m.dispose();
});

test('the person playing walks to a spot, holds, lets go in the green, and it goes in', () => {
  const input = fakeInput();
  const hudSeen = [];
  const hud = new Proxy({}, { get: (t, k) => (...a) => hudSeen.push([k, a]) });
  const m = createMatch({ GFX, stage: fakeStage(), sound: silent, input, held: input.held, hud, rng: seeded(2),
    setup: { players: [{ id: 'daniela', ctrl: 'P1' }, { id: 'jensen', ctrl: 'cpu' }], court: COURTS[0] }, done: () => {} });
  run(m, 1.5);
  assert.equal(m.state.shooter, 'daniela');
  const me = m.players.daniela;
  const z0 = me.z;
  // Push up the stick (toward the hoop) for a moment.
  input.s.stick = { x: 0, y: 1 };
  run(m, 0.5);
  input.s.stick = { x: 0, y: 0 };
  assert.ok(me.z < z0 - 0.5, `walked toward the hoop: ${z0} to ${me.z}`);
  run(m, 0.3);
  // Hold, and let go dead on the sweet spot.
  input.s.held.add('shoot');
  run(m, 0.05);
  assert.equal(m.state.phase, 'charge');
  run(m, 3, () => { if (m.state.phase === 'charge' && m.state.p >= m.state.prep.sweet - 0.004 && m.state.charge < 1) input.s.held.delete('shoot'); });
  assert.ok(['perfect', 'good'].includes(m.state.shot.grade), `released ${m.state.shot.grade}`);
  run(m, 4);
  assert.equal(m.game.state.phase, 'match', 'it went in, so Jensen has to match it');
  assert.equal(m.game.shooter, 'jensen');
  assert.ok(hudSeen.some(([k]) => k === 'meter'));
  m.dispose();
});

test('the call can be changed while setting', () => {
  const input = fakeInput();
  const m = createMatch({ GFX, stage: fakeStage(), sound: silent, input, held: input.held, hud: quietHud,
    setup: { players: [{ id: 'daniela', ctrl: 'P1' }, { id: 'jensen', ctrl: 'cpu' }], court: COURTS[1] }, done: () => {} });
  run(m, 1.5);
  input.press('call');
  run(m, 0.1);
  assert.equal(m.state.call, 'bank');
  input.press('call5');
  run(m, 0.1);
  assert.equal(m.state.call, 'blind');
  m.dispose();
});
