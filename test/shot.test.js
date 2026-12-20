import test from 'node:test';
import assert from 'node:assert/strict';
import { FILL, greenFor, meterAt, release, seeded, sweetFor } from '../src/game/shot.js';
import { createShots, cpuShot } from '../src/game/sim.js';
import { spotAt } from '../src/game/court.js';
import { ROSTER } from '../src/cast/index.js';

test('the meter fills, then comes back down', () => {
  assert.equal(meterAt(0), 0);
  assert.ok(Math.abs(meterAt(FILL.normal / 2) - 0.5) < 1e-9);
  assert.ok(Math.abs(meterAt(FILL.normal) - 1) < 1e-9);
  assert.ok(Math.abs(meterAt(FILL.normal * 1.5) - 0.5) < 1e-9);
  assert.ok(meterAt(0.3, 'granny') > meterAt(0.3, 'normal'), 'a granny shot runs faster');
  assert.ok(meterAt(0.3, 'normal', 1.2) > meterAt(0.3, 'normal'), 'pressure rushes it');
});

test('the sweet spot is further up the meter for a longer shot', () => {
  assert.ok(sweetFor(8) > sweetFor(4) && sweetFor(4) > sweetFor(1));
  assert.ok(sweetFor(20) <= 1);
});

test('a release dead in the green is perfect; off it is short or long', () => {
  const g = greenFor(0.02);
  assert.equal(release(0.7, 0.7, g).grade, 'perfect');
  assert.equal(release(0.7, 0.7, g).power, 1);
  assert.equal(release(0.7 + g * 0.8, 0.7, g).grade, 'good');
  const early = release(0.5, 0.7, g), late = release(0.9, 0.7, g);
  assert.equal(early.grade, 'early');
  assert.equal(late.grade, 'late');
  assert.ok(early.power < 1 && late.power > 1);
  assert.ok(greenFor(0.02, 1.1) > greenFor(0.02, 1), 'touch widens the green');
});

test('legends make more than pros, who make more than rookies', () => {
  const shots = createShots();
  const rate = (level) => {
    const rng = seeded(11);
    let made = 0;
    for (let i = 0; i < 160; i++) made += cpuShot(shots, { spot: spotAt(5.5, 0.5), call: 'normal', who: ROSTER[0], height: 1.78, level, rng }).made ? 1 : 0;
    return made / 160;
  };
  const r = rate('rookie'), p = rate('pro'), l = rate('legend');
  assert.ok(r < p && p < l, `${r} ${p} ${l}`);
  assert.ok(p > 0.3 && p < 0.8, `a pro makes some, not all: ${p}`);
});

test('the long ball is harder than the layup', () => {
  const shots = createShots();
  const rng = seeded(4);
  const rate = (d) => { let m = 0; for (let i = 0; i < 160; i++) m += cpuShot(shots, { spot: spotAt(d, 0.2), call: 'normal', who: ROSTER[1], height: 1.72, rng }).made ? 1 : 0; return m / 160; };
  assert.ok(rate(2) > rate(8.4) + 0.3);
});
