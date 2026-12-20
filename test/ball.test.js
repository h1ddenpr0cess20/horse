import test from 'node:test';
import assert from 'node:assert/strict';
import { counts, createBall, flyBall, launch, releasePoint, solveShot } from '../src/game/ball.js';
import { RIM, spotAt } from '../src/game/court.js';

const SPOTS = [[1.5, 0], [3, 0.6], [4.6, 0], [5.5, -1.1], [6.8, 0.4], [6.7, 1.4], [8.5, -0.2]];
const fly = (from, v, call, gravity) => flyBall(createBall(from, v), { gravity }, 9);

for (const gravity of [9.81, 3.71]) {
  test(`a perfect straight shot goes in from all over the court (g = ${gravity})`, () => {
    for (const [d, a] of SPOTS) {
      const from = releasePoint(spotAt(d, a), 1.78, 'normal');
      const s = solveShot(from, 'normal', { gravity });
      assert.ok(s, `a shot from ${d} m`);
      const b = fly(from, s.v, 'normal', gravity);
      assert.ok(counts(b, 'normal'), `in from ${d} m at ${a}`);
      assert.ok(counts(b, 'swish'), `and clean, from ${d} m`);
    }
  });
}

test('the green gets narrower the further out the shot', () => {
  const near = solveShot(releasePoint(spotAt(2, 0), 1.78), 'normal');
  const far = solveShot(releasePoint(spotAt(8, 0), 1.78), 'normal');
  assert.ok(near.window > far.window * 2, `${near.window} against ${far.window}`);
});

test('a bank shot goes off the glass first, then in', () => {
  for (const [d, a] of [[3, 0.6], [4.6, 0.9], [5.5, -0.8]]) {
    const from = releasePoint(spotAt(d, a), 1.78, 'bank');
    const s = solveShot(from, 'bank');
    assert.ok(s, `a bank from ${d} m at ${a}`);
    const b = fly(from, s.v, 'bank');
    assert.ok(b.glassFirst && b.made, `off the glass and in from ${d} m`);
    assert.ok(counts(b, 'bank'));
    assert.ok(!counts(b, 'swish'), 'a bank is no swish');
  }
});

test('too soft falls short; too hard goes long; both miss', () => {
  const from = releasePoint(spotAt(6, 0.3), 1.78);
  const s = solveShot(from, 'normal');
  assert.ok(!counts(fly(from, launch(s.v, 0.93), 'normal'), 'normal'), 'short');
  assert.ok(!counts(fly(from, launch(s.v, 1.07), 'normal'), 'normal'), 'long');
  assert.ok(!counts(fly(from, launch(s.v, 1, 0.06), 'normal'), 'normal'), 'wide');
});

test('a ball thrown up through the hoop from underneath does not count', () => {
  const b = flyBall(createBall([RIM.x, 2.2, RIM.z], [0, 5.2, 0]), {}, 3);
  assert.ok(!b.made);
});

test('an air ball touches nothing', () => {
  const from = releasePoint(spotAt(6, 0), 1.78);
  const s = solveShot(from, 'normal');
  const b = fly(from, launch(s.v, 0.8), 'normal');
  assert.equal(b.rim + b.glass, 0);
  assert.ok(!b.made);
});
