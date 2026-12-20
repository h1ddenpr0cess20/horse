/**
 * Taking a shot: the meter, and what a release on it does to the ball.
 *
 * Hold the button and the meter fills (and, held too long, comes back down).
 * Let go in the green and the shot is good; dead in the middle of it, it's
 * perfect. Early is short, late is long, and the further off it is the more
 * it drifts to one side too. The green is as wide as the shot allows: wide
 * from close in, a sliver from way downtown. A shooter with touch gets more
 * of it.
 *
 * The computer players use the same meter, letting go a little off the
 * middle each time, by how good they are.
 */

/** Seconds for the meter to fill, by the call. */
export const FILL = { normal: 0.95, bank: 0.95, swish: 0.95, blind: 0.95, granny: 0.62 };

/** How much harder (or softer) a shot goes for each whole meter it is let go late (or early). */
export const KICK = 0.22;

/** Where on the meter (0 to 1) the middle of the green is, by distance: further out, hold longer. */
export const sweetFor = (d) => 0.58 + 0.28 * Math.min(1, Math.max(0, d / 9));

/** The meter `t` seconds into the hold: up to full, then back down, then up. */
export function meterAt(t, call = 'normal', rush = 1) {
  const x = (t * rush) / (FILL[call] ?? FILL.normal);
  const k = x % 2;
  return k <= 1 ? k : 2 - k;
}

/** How far either side of the sweet spot the green reaches, on the meter, for a shot whose window is `window` (a fraction of its speed). */
export const greenFor = (window, touch = 1) => Math.max(0.012, (window / 2) / (KICK / touch));

/** A release of the meter at `p` with the sweet spot at `sweet`: how hard, how far to the side, and how good it was. */
export function release(p, sweet, green, { touch = 1, aim = 1, rng = Math.random } = {}) {
  const off = p - sweet;
  const grade = Math.abs(off) <= green / 3 ? 'perfect' : Math.abs(off) <= green ? 'good' : off < 0 ? 'early' : 'late';
  if (grade === 'perfect') return { grade, power: 1, aside: gauss(rng) * 0.0012, off };
  const power = 1 + (off * KICK) / touch;
  const aside = (Math.abs(off) * 0.32 * (rng() < 0.5 ? -1 : 1) + gauss(rng) * 0.0035) / aim;
  return { grade, power, aside, off };
}

/** How good the computer players are. */
export const LEVELS = {
  rookie: { name: 'Rookie', spread: 1.55, nerve: 1.3 },
  pro: { name: 'Pro', spread: 1, nerve: 1 },
  legend: { name: 'Legend', spread: 0.62, nerve: 0.7 },
};

/**
 * Where a computer player lets go of the meter: off the sweet spot by a
 * little, more from further out (`d`, meters), more under pressure (one letter from out), less for a cool head.
 */
export function cpuRelease(sweet, { touch = 1, nerve = 1, level = 'pro', pressure = false, d = 5, call = 'normal', rng = Math.random } = {}) {
  const L = LEVELS[level] ?? LEVELS.pro;
  // Further out, the hands are a little less sure.
  const spread = (0.046 * L.spread * (0.7 + 0.085 * d) / Math.sqrt(touch)) * (pressure ? 1 + (0.35 * L.nerve) / nerve : 1);
  // With the eyes shut or the meter racing, harder still.
  const trick = call === 'blind' ? 1.6 : call === 'granny' ? 1.2 : 1;
  return Math.min(1, Math.max(0, sweet + gauss(rng) * spread * trick));
}

/** A normal deviate, from `rng`. */
export function gauss(rng = Math.random) {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A small seeded random number generator (mulberry32), for the tests and replays. */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
