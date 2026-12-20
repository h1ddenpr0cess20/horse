import { BALL_R, BOARD, RIM } from './court.js';

/**
 * The ball in flight: gravity, the iron (a ring of round bar), the glass (a
 * box), the floor, and whether it went down through the hoop. Stepped at a
 * fixed rate so a shot flies the same on every screen and in the tests.
 *
 * A ball is { p: [x, y, z], v: [vx, vy, vz], spin, t, made, glass, rim,
 * glassFirst, bounces, done }. `glass` and `rim` count what it touched before
 * it went in (or at all, if it didn't); `glassFirst` is whether the glass was
 * the first thing it touched.
 */

export const STEP = 1 / 240;
export const EARTH = 9.81;

/** How lively each surface is: how much of the speed into it comes back out. */
const BOUNCE = { rim: 0.58, glass: 0.68, floor: 0.74 };

export function createBall(p, v) {
  return { p: [...p], v: [...v], spin: 0, t: 0, made: false, glass: 0, rim: 0, glassFirst: false, touched: false, bounces: 0, done: false, out: false };
}

/** Pushes ball `b` out along `n` (unit) to sit `gap` from `q`, and bounces it off with `e`, rubbing off some of the slide with `rub`. */
function bounceOff(b, q, n, gap, e, rub) {
  for (let i = 0; i < 3; i++) b.p[i] = q[i] + n[i] * gap;
  const vn = b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2];
  if (vn >= 0) return false;
  for (let i = 0; i < 3; i++) {
    const along = b.v[i] - vn * n[i];
    b.v[i] = along * rub - vn * e * n[i];
  }
  return true;
}

function touch(b, what) {
  if (!b.touched) { b.touched = true; b.glassFirst = what === 'glass'; }
  if (!b.made) b[what] += 1;
}

/**
 * One step of `dt` seconds. `gravity` in m/s²; `soft` softens the rim (a
 * shooter with touch gets the friendly roll): 1 as is, more for softer.
 */
export function stepBall(b, dt = STEP, { gravity = EARTH, soft = 1 } = {}) {
  if (b.done) return b;
  const y0 = b.p[1];
  b.v[1] -= gravity * dt;
  for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt;
  b.t += dt;

  // The glass: the nearest point of the board to the ball.
  const c = [
    Math.min(BOARD.x1, Math.max(BOARD.x0, b.p[0])),
    Math.min(BOARD.y1, Math.max(BOARD.y0, b.p[1])),
    Math.min(BOARD.z1, Math.max(BOARD.z0, b.p[2])),
  ];
  let dx = b.p[0] - c[0], dy = b.p[1] - c[1], dz = b.p[2] - c[2];
  let d = Math.hypot(dx, dy, dz);
  if (d < BALL_R) {
    const n = d > 1e-9 ? [dx / d, dy / d, dz / d] : [0, 0, 1];
    if (bounceOff(b, c, n, BALL_R, BOUNCE.glass, 0.9)) touch(b, 'glass');
  }

  // The iron: the nearest point of the ring to the ball.
  const hx = b.p[0] - RIM.x, hz = b.p[2] - RIM.z, hl = Math.hypot(hx, hz);
  if (hl > 1e-6) {
    const q = [RIM.x + (hx / hl) * RIM.r, RIM.y, RIM.z + (hz / hl) * RIM.r];
    dx = b.p[0] - q[0]; dy = b.p[1] - q[1]; dz = b.p[2] - q[2];
    d = Math.hypot(dx, dy, dz);
    const gap = BALL_R + RIM.tube;
    if (d < gap) {
      const n = [dx / d, dy / d, dz / d];
      if (bounceOff(b, q, n, gap, BOUNCE.rim / soft, 0.86)) { touch(b, 'rim'); b.spin += 6; }
    }
  }
  // Up through the hoop from underneath: whatever comes back down doesn't count.
  const inside = Math.hypot(b.p[0] - RIM.x, b.p[2] - RIM.z) < RIM.r + BALL_R;
  if (y0 < RIM.y && b.p[1] >= RIM.y && inside) b.under = true;
  // Down through the hoop: the middle of the ball crosses the rim's plane, inside the ring, going down.
  if (!b.made && !b.under && y0 >= RIM.y && b.p[1] < RIM.y && b.v[1] < 0 && Math.hypot(b.p[0] - RIM.x, b.p[2] - RIM.z) < RIM.r - 0.01) {
    b.made = true;
    b.madeAt = b.t;
  }

  // The floor.
  if (b.p[1] < BALL_R) {
    b.p[1] = BALL_R;
    if (b.v[1] < 0) {
      b.v[1] = -b.v[1] * BOUNCE.floor;
      b.v[0] *= 0.86; b.v[2] *= 0.86;
      b.bounces += 1;
      if (!b.touched) b.touched = true;
    }
  }
  b.spin *= 0.995;
  // Settled: after the second bounce, or once it has rolled a long way off, or a long time.
  if (b.bounces >= 2 || b.t > 6 || Math.abs(b.p[0]) > 12 || b.p[2] > 16 || b.p[2] < -4) b.done = true;
  return b;
}

/** Flies `b` until it settles (or `most` seconds), every step; `each(b)` after each. */
export function flyBall(b, opts = {}, most = 6, each = null) {
  while (!b.done && b.t < most) { stepBall(b, STEP, opts); each?.(b); }
  return b;
}

// ——————————————————————————————————————————————— aiming

/**
 * The velocity that carries a ball from `from` to `to` launched `angle`
 * radians above the flat, under `gravity`; null if it can't be done at that
 * angle (the target too high).
 */
export function throwTo(from, to, angle, gravity = EARTH) {
  const dx = to[0] - from[0], dz = to[2] - from[2], D = Math.hypot(dx, dz), H = to[1] - from[1];
  const c = Math.cos(angle), t = Math.tan(angle);
  const under = 2 * c * c * (D * t - H);
  if (under <= 0 || D < 1e-6) return null;
  const v = Math.sqrt((gravity * D * D) / under);
  return [(dx / D) * v * c, v * Math.sin(angle), (dz / D) * v * c];
}

/**
 * The velocity that carries a ball from `from` to come down into `to` at
 * `entry` radians below the flat (how steeply it drops in), under `gravity`.
 */
export function dropInto(from, to, entry, gravity = EARTH) {
  const dx = to[0] - from[0], dz = to[2] - from[2], D = Math.hypot(dx, dz), H = to[1] - from[1];
  const under = H + D * Math.tan(entry);
  if (under <= 0 || D < 1e-6) return null;
  const T = Math.sqrt((2 * under) / gravity), u = D / T;
  const vy = -u * Math.tan(entry) + gravity * T;
  return [(dx / D) * u, vy, (dz / D) * u];
}

/** The kinds of shot that can be called, in the order the caller steps through them. */
export const CALLS = ['normal', 'bank', 'swish', 'granny', 'blind'];

export const CALL_NAMES = { normal: 'Straight up', bank: 'Off the glass', swish: 'Nothing but net', granny: 'Granny shot', blind: 'Eyes closed' };
export const CALL_HINTS = {
  normal: 'Any make counts.',
  bank: 'It has to hit the backboard before it goes in.',
  swish: 'No rim, no glass. Only net.',
  granny: 'Underhand, from the knees. The meter runs fast.',
  blind: 'The meter is hidden. Count it in your head.',
};

/** Whether a finished ball counts for `call`. */
export function counts(b, call) {
  if (!b.made) return false;
  if (call === 'bank') return b.glassFirst && b.glass > 0;
  if (call === 'swish') return b.glass === 0 && b.rim === 0;
  return true;
}

/** Where the ball leaves the hands, for a shooter standing at `spot` and `height` meters tall (the top of the head), for `call`. */
export function releasePoint(spot, height = 1.75, call = 'normal') {
  const dx = RIM.x - spot.x, dz = RIM.z - spot.z, d = Math.hypot(dx, dz) || 1;
  const fwd = call === 'granny' ? 0.5 : 0.45;
  const y = call === 'granny' ? 0.95 + 0.1 * (height - 1.75) : height + 0.62;
  return [spot.x + (dx / d) * fwd, y, spot.z + (dz / d) * fwd];
}

/** How steeply a shot drops in: about 45 degrees, steeper from close in and for a granny. */
export function arcFor(d, call) {
  const base = call === 'granny' ? 0.9 : 0.78;
  return base + 0.18 * Math.max(0, 1 - d / 3.5);
}

/**
 * The perfect shot from `release` for `call`: the velocity that goes in
 * clean, and (for a bank) off the glass. Returns { v, target } or null if
 * there is no such shot from there (a bank from straight under, say).
 */
export function solveShot(release, call = 'normal', opts = {}) {
  const s = aim(release, call, opts);
  if (!s) return null;
  // How much harder or softer it can go and still count: the perfect shot is the middle of that.
  let run = null, best = null;
  for (let i = -24; i <= 24; i++) {
    const k = 1 + i * 0.0025;
    const ok = counts(flyBall(createBall(release, s.v.map((x) => x * k)), opts, 4), call);
    if (ok) { run = run ? { ...run, hi: k } : { lo: k, hi: k }; if (!best || run.hi - run.lo > best.hi - best.lo) best = run; } else run = null;
  }
  if (!best) return null;
  const mid = (best.lo + best.hi) / 2;
  return { ...s, v: s.v.map((x) => x * mid), window: (best.hi - best.lo + 0.0025) / mid };
}

function aim(release, call, { gravity = EARTH } = {}) {
  const d = Math.hypot(release[0] - RIM.x, release[2] - RIM.z);
  if (call !== 'bank') {
    // A touch past the middle of the rim: a clean shot drops in, it doesn't clip the front.
    const dx = RIM.x - release[0], dz = RIM.z - release[2], l = Math.hypot(dx, dz) || 1;
    const past = 0.045;
    const to = [RIM.x + (dx / l) * past, RIM.y, RIM.z + (dz / l) * past];
    const angle = arcFor(d, call);
    const v = dropInto(release, to, angle, gravity);
    return v ? { v, target: to, angle } : null;
  }
  // Off the glass: try spots on the board and keep the one that goes in with the most to spare.
  let best = null;
  for (let i = 0; i <= 14; i++) {
    for (let j = 0; j <= 12; j++) {
      const target = [-0.55 + (1.1 * i) / 14, RIM.y + 0.12 + (0.75 * j) / 12, BALL_R];
      for (const angle of [0.78, 0.9]) {
        const v = throwTo(release, target, angle, gravity);
        if (!v) continue;
        let score = 0;
        for (const k of [0.985, 1, 1.015]) {
          const b = flyBall(createBall(release, v.map((x) => x * k)), { gravity }, 4);
          if (counts(b, 'bank')) score += k === 1 ? 2 : 1;
        }
        if (score >= 2 && (!best || score > best.score)) best = { v, target, angle, score };
      }
    }
  }
  return best;
}

/**
 * A shot as thrown: the perfect one (`v`), `power` times as hard (1 is
 * perfect), turned `aside` radians to the right (as the shooter sees it).
 */
export function launch(v, power = 1, aside = 0) {
  const c = Math.cos(aside), s = Math.sin(aside);
  // Turned about the vertical: a right turn for a shooter facing −z is toward +x.
  const x = v[0] * c - v[2] * s, z = v[0] * s + v[2] * c;
  return [x * power, v[1] * power, z * power];
}
