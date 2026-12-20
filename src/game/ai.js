import { AREA, clampSpot, spotAt } from './court.js';
import { LEVELS } from './shot.js';

/**
 * What a computer player sets, when it's theirs to set: a spot (further out
 * the better they are, and the more they like the long ball), and a call
 * (mostly straight up, now and then their favorite trick).
 *
 * `possible(spot, call)` says whether that shot can be made at all from there
 * (a bank from straight under can't) and how wide its window is.
 */

const RANGE = { rookie: 5.6, pro: 7.4, legend: 8.6 };

export function chooseSet({ who, level = 'pro', rng = Math.random, possible, behind = 0 }) {
  const L = LEVELS[level] ? level : 'pro';
  const most = RANGE[L] * (who.range ?? 1);
  for (let tries = 0; tries < 12; tries++) {
    // Further out when they're behind and have to make something happen.
    const lean = Math.min(1, 0.45 + rng() * 0.55 + behind * 0.08);
    const d = 1.6 + (most - 1.6) * lean;
    const a = (rng() * 2 - 1) * 1.35;
    const spot = clampSpot(spotAt(d, a));
    if (spot.z < AREA.z0 + 0.05) continue;
    const call = pickCall(who, rng, L);
    const ok = possible(spot, call);
    if (ok && ok.window > 0.011) return { spot, call };
    const plain = possible(spot, 'normal');
    if (plain) return { spot, call: 'normal' };
  }
  return { spot: clampSpot(spotAt(4.6, 0)), call: 'normal' };
}

function pickCall(who, rng, level) {
  // Rookies keep it simple; legends show off.
  const trick = { rookie: 0.2, pro: 0.35, legend: 0.5 }[level];
  if (rng() > trick) return 'normal';
  const pool = ['bank', 'bank', 'swish', 'granny', 'blind'];
  if (who.favorite) pool.push(who.favorite, who.favorite, who.favorite);
  return pool[Math.floor(rng() * pool.length)];
}
