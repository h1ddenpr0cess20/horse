import { hold } from 'madness-classics/characters/person';

/**
 * How the cast play ball, on top of the engine's own clips (idle, walk,
 * run, talk, win, hit, ko). The ball is wherever `ballAt` says, in the
 * person's own sculpted space, carried by a bone, and the hands go to it.
 * The game asks `ballAt` too, so the ball it draws is in their hands.
 *
 * - `hold`: the ball held at the belt, both hands on it, knees soft.
 * - `dribble`: bouncing it off the floor on the right, walking if `speed`.
 * - `shoot`, `t` 0 to 1: dip and gather (to 0.3), rise and let go (0.5),
 *   follow through with the wrist flicked down, and land (0.8).
 * - `granny`: the underhand shot from between the knees, let go at 0.55.
 * - `blind`: the jump shot, chin down, eyes shut tight.
 * - `cheer`: both fists up, bouncing. `groan`: hands on head. `shrug`.
 */

/** When the ball leaves the hands, as a share of the clip. */
export const RELEASE = { shoot: 0.5, blind: 0.5, granny: 0.55 };

/** The ball's radius in sculpted space, for a person of `scale` stood `world` times life. */
export const ballRadius = (scale, world) => 0.125 / (scale * world);

const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

const HELD = [0, 0.4, 0.15];
const GATHER = [-0.025, 0.74, 0.1];
const LET_GO = [-0.03, 0.9, 0.17];

/**
 * Where the ball is for a clip at `t` (and `time`, for the dribble): the
 * bone that carries it and the point, or null when it isn't in their hands.
 */
export function ballAt({ clip, t = 0, time = 0, seed = 0 }) {
  if (clip === 'hold') return { bone: 'chest', at: HELD };
  if (clip === 'dribble') {
    const ph = ((time + seed) * 2.6) % 1, h = Math.abs(Math.sin(ph * Math.PI));
    return { bone: 'root', at: [-0.15, 0.055 + h * 0.27, 0.11] };
  }
  if (clip === 'shoot' || clip === 'blind') {
    if (t >= RELEASE[clip]) return null;
    const up = smooth(0.05, 0.32, t), go = smooth(0.32, RELEASE[clip], t);
    return { bone: 'chest', at: lerp3(lerp3(HELD, GATHER, up), LET_GO, go) };
  }
  if (clip === 'granny') {
    if (t >= RELEASE.granny) return null;
    const down = smooth(0.05, 0.35, t), up = smooth(0.38, RELEASE.granny, t);
    return { bone: 'root', at: lerp3(lerp3([0, 0.36, 0.16], [0, 0.17, 0.17], down), [0, 0.52, 0.24], up) };
  }
  return null;
}

function walkLegs(k, T, speed) {
  const ph = T * 8 * Math.max(0.6, speed), g = Math.sin(ph);
  k.move('hips', 0, Math.abs(Math.cos(ph)) * 0.01 - 0.008, 0);
  hold(k, 'thighL', -g * 0.5, 0, 0.02); hold(k, 'shinL', Math.max(0, g) * 0.8 + 0.1, 0, 0); hold(k, 'footL', -g * 0.2, 0, 0);
  hold(k, 'thighR', g * 0.5, 0, -0.02); hold(k, 'shinR', Math.max(0, -g) * 0.8 + 0.1, 0, 0); hold(k, 'footR', g * 0.2, 0, 0);
}

function soft(k, dip = 0) {
  // Knees bent by `dip` (0 to 1), the hips let down to match, leaning in a little.
  k.move('hips', 0, -0.035 * dip, -0.004 * dip);
  for (const [S, m] of [['L', 1], ['R', -1]]) {
    hold(k, `thigh${S}`, -0.55 * dip, 0, m * 0.04);
    hold(k, `shin${S}`, 1.0 * dip, 0, 0);
    hold(k, `foot${S}`, -0.45 * dip, 0, 0);
  }
  hold(k, 'spine', 0.12 * dip, 0, 0);
}

export function moves({ ball = 0.056 } = {}) {
  return {
    after(k, { clip, t = 0, time = 0, seed = 0, speed = 0, reach }) {
      const T = time + seed;
      const B = ballAt({ clip, t, time, seed });
      const hands = (b, left, right) => {
        if (!reach) return;
        reach(k, 'L', b.bone, [b.at[0] + left[0], b.at[1] + left[1], b.at[2] + left[2]]);
        reach(k, 'R', b.bone, [b.at[0] + right[0], b.at[1] + right[1], b.at[2] + right[2]]);
      };
      if (clip === 'hold') {
        soft(k, 0.25);
        hands(B, [ball * 1.05, 0, -0.01], [-ball * 1.05, 0, -0.01]);
      } else if (clip === 'dribble') {
        if (speed > 0.1) walkLegs(k, T, speed); else soft(k, 0.35);
        // The right hand meets the ball at the top of its bounce, and waits above it.
        const top = Math.max(B.at[1] + ball * 0.9, 0.29);
        if (reach) reach(k, 'R', 'root', [B.at[0], top, B.at[2]]);
        hold(k, 'armL', -0.45, 0, 0.35); hold(k, 'foreL', -0.9, 0, 0);
        hold(k, 'head', 0.05, 0, 0);
      } else if (clip === 'shoot' || clip === 'blind') {
        const dip = smooth(0.02, 0.3, t) * (1 - smooth(0.3, 0.42, t)) + smooth(0.74, 0.82, t) * (1 - smooth(0.86, 1, t)) * 0.5;
        const air = smooth(0.34, 0.48, t) * (1 - smooth(0.62, 0.76, t));
        soft(k, dip);
        // Up off the floor, toes pointed.
        k.move('root', 0, air * 0.1, 0);
        hold(k, 'footL', 0.5 * air - 0.45 * dip, 0, 0); hold(k, 'footR', 0.5 * air - 0.45 * dip, 0, 0);
        if (B) hands(B, [ball * 1.05, -ball * 0.1, -0.005], [-ball * 0.2, -ball * 0.95, -ball * 0.5]);
        else if (reach) {
          // The follow-through: the shooting arm up and out at the rim, the wrist flicked, the guide hand off.
          const f = smooth(RELEASE[clip], 0.62, t) * (1 - smooth(0.85, 1, t));
          reach(k, 'R', 'chest', lerp3([-0.06, 0.52, 0.2], [-0.04, 0.92, 0.25], f));
          hold(k, 'handR', 1.1 * f, 0, 0);
          hold(k, 'armL', -2.2 * f - 0.2, 0, 0.35 * f); hold(k, 'foreL', -0.5 * f, 0, 0);
        }
        hold(k, 'head', clip === 'blind' ? 0.45 : -0.15 * smooth(0.2, 0.5, t), 0, 0);
      } else if (clip === 'granny') {
        const dip = smooth(0.05, 0.35, t) * (1 - smooth(0.4, 0.6, t));
        soft(k, dip * 1.5);
        k.move('root', 0, smooth(0.45, 0.6, t) * (1 - smooth(0.7, 0.85, t)) * 0.05, 0);
        if (B) hands(B, [ball * 1.05, -ball * 0.15, -0.01], [-ball * 1.05, -ball * 0.15, -0.01]);
        else {
          const f = smooth(RELEASE.granny, 0.65, t) * (1 - smooth(0.85, 1, t));
          for (const [S, m] of [['L', 1], ['R', -1]]) { hold(k, `arm${S}`, -2.0 * f - 0.3, 0, m * 0.15); hold(k, `fore${S}`, -0.2, 0, 0); }
        }
      } else if (clip === 'cheer') {
        k.move('root', 0, Math.abs(Math.sin(T * 7)) * 0.03, 0);
        for (const [S, m] of [['L', 1], ['R', -1]]) {
          hold(k, `arm${S}`, -2.75, 0, m * (0.35 + Math.sin(T * 9 + m) * 0.15));
          hold(k, `fore${S}`, -0.5 + Math.sin(T * 14 + m) * 0.35, 0, 0);
        }
        hold(k, 'head', -0.2, 0, 0);
      } else if (clip === 'groan') {
        // Both hands on the top of the head, leaning back.
        if (reach) { reach(k, 'L', 'head', [0.06, 0.8, 0.0]); reach(k, 'R', 'head', [-0.06, 0.8, 0.0]); }
        hold(k, 'spine', -0.1, 0, 0);
        hold(k, 'head', -0.3 + Math.sin(T * 1.5) * 0.05, Math.sin(T * 0.8) * 0.2, 0);
      } else if (clip === 'shrug') {
        const s = Math.sin(Math.min(1, t * 2) * Math.PI * 0.5);
        for (const [S, m] of [['L', 1], ['R', -1]]) { hold(k, `arm${S}`, -0.35 * s, 0, m * 0.55 * s); hold(k, `fore${S}`, -1.3 * s, -m * 0.6 * s, 0); }
        k.move('chest', 0, 0.012 * s, 0);
        hold(k, 'head', 0, 0, 0.18 * s);
      }
    },
  };
}
