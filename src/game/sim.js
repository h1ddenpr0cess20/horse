import { counts, createBall, flyBall, launch, releasePoint, solveShot, EARTH } from './ball.js';
import { distance } from './court.js';
import { cpuRelease, greenFor, release, sweetFor } from './shot.js';
import { chooseSet } from './ai.js';
import { createHorse } from './rules.js';

/**
 * A shot, worked out before it's taken: where it leaves the hands, the
 * perfect throw from there, and the meter's sweet spot and green. Kept, so
 * a spot is solved once however many shoot from it.
 */
export function createShots({ gravity = EARTH } = {}) {
  const kept = new Map();
  return {
    gravity,
    prepare(spot, call, height) {
      const key = `${spot.x.toFixed(2)},${spot.z.toFixed(2)},${call},${height.toFixed(2)}`;
      if (!kept.has(key)) {
        const from = releasePoint(spot, height, call);
        const solved = solveShot(from, call, { gravity });
        const d = distance(spot.x, spot.z);
        kept.set(key, solved ? { from, solved, window: solved.window, sweet: sweetFor(d), d } : null);
        if (kept.size > 400) kept.delete(kept.keys().next().value);
      }
      return kept.get(key);
    },
  };
}

/** The ball as a release at `p` on the meter throws it, for a shooter with `stats`. */
export function throwBall(prep, p, stats = {}, rng = Math.random) {
  const green = greenFor(prep.window, stats.touch ?? 1);
  const r = release(p, prep.sweet, green, { touch: stats.touch ?? 1, aim: stats.aim ?? 1, rng });
  const ball = createBall(prep.from, launch(prep.solved.v, r.power, r.aside));
  return { ball, ...r, green };
}

/** A whole shot, for a computer player: let go, flown, and whether it counted. */
export function cpuShot(shots, { spot, call, who, height, level = 'pro', pressure = false, rng = Math.random }) {
  const prep = shots.prepare(spot, call, height);
  if (!prep) return { made: false, ball: null };
  const p = cpuRelease(prep.sweet, { touch: who.touch, nerve: who.nerve, level, pressure, d: prep.d, call, rng });
  const t = throwBall(prep, p, who, rng);
  flyBall(t.ball, { gravity: shots.gravity, soft: who.touch }, 6);
  return { made: counts(t.ball, call), ...t };
}

/**
 * A whole game between computer players, with no screen: for the tests, and
 * to tune how good they are. `roster` is the players' entries; returns the
 * winner, the letters and how many shots it took.
 */
export function playOut(roster, { level = 'pro', word = 'HORSE', rng = Math.random, gravity = EARTH, most = 2000, height = () => 1.75 } = {}) {
  const shots = createShots({ gravity });
  const game = createHorse(roster.map((r) => r.id), { word });
  const by = Object.fromEntries(roster.map((r) => [r.id, r]));
  const log = [];
  let n = 0;
  while (!game.over && n < most) {
    n += 1;
    const id = game.shooter, who = by[id];
    let spot, call;
    if (game.state.phase === 'set') {
      const lead = Math.min(...game.alive().filter((p) => p !== id).map((p) => game.state.letters[p]));
      ({ spot, call } = chooseSet({ who, level, rng, behind: game.state.letters[id] - lead, possible: (s, c) => shots.prepare(s, c, height(id)) }));
    } else ({ spot, call } = game.state.shot);
    const { made } = cpuShot(shots, { spot, call, who, height: height(id), level, pressure: game.onLast(id), rng });
    log.push({ id, phase: game.state.phase, call, d: distance(spot.x, spot.z), made });
    game.shot(made, { spot, call });
  }
  return { winner: game.state.winner, letters: { ...game.state.letters }, shots: n, log, game };
}
