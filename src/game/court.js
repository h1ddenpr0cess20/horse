/**
 * The court, in meters, y up. The backboard's face is the plane z = 0, the
 * rim hangs out in front of it, and the court runs out along +z to the half
 * court line. Everything here is plain numbers, so the physics and the rules
 * can be tested without a screen.
 */

/** The ball: a regulation basketball, a touch big so it reads on a phone. */
export const BALL_R = 0.125;

/** The rim: its middle, its radius (to the middle of the iron) and the iron's own thickness. */
export const RIM = Object.freeze({ x: 0, y: 3.05, z: 0.38, r: 0.229, tube: 0.011 });

/** The backboard: a box, its face at z = 0. */
export const BOARD = Object.freeze({ x0: -0.915, x1: 0.915, y0: 2.9, y1: 3.97, z0: -0.05, z1: 0 });

/** The painted lines: the baseline, the lane, the free throw line, the arc. */
export const LINES = Object.freeze({
  x0: -7.5, x1: 7.5, z0: -1.22, z1: 12.78,
  lane: 2.45, ft: 4.58, ftCircle: 1.8,
  three: 6.75, corner: 6.6,
});

/** Where a shot may be taken from: in front of the board, on the court, not under the rim. */
export const AREA = Object.freeze({ x0: -7.2, x1: 7.2, z0: 0.35, z1: 10.6, under: 0.9 });

/** The rim's middle on the floor: what distances on the court are measured from. */
export const distance = (x, z) => Math.hypot(x - RIM.x, z - RIM.z);

/** The angle round the rim of a spot, 0 straight out, + to the right as the shooter sees it (+x). */
export const angleOf = (x, z) => Math.atan2(x - RIM.x, z - RIM.z);

/** A spot round the rim at `d` meters, `a` radians (as `angleOf`). */
export const spotAt = (d, a) => ({ x: RIM.x + Math.sin(a) * d, z: RIM.z + Math.cos(a) * d });

/** A spot moved back inside the area a shot may be taken from. */
export function clampSpot({ x, z }) {
  x = Math.min(AREA.x1, Math.max(AREA.x0, x));
  z = Math.min(AREA.z1, Math.max(AREA.z0, z));
  const d = distance(x, z);
  if (d < AREA.under) {
    const k = AREA.under / (d || 1);
    x = RIM.x + (x - RIM.x) * k;
    z = RIM.z + (z - RIM.z) * k;
    if (z < AREA.z0) z = AREA.z0;
  }
  return { x, z };
}

/** Whether a spot is behind the three-point line. */
export function isThree(x, z) {
  if (Math.abs(x) >= LINES.corner) return true;
  return distance(x, z) >= LINES.three;
}

/** A name for a spot, as a commentator would call it. */
export function spotName(x, z) {
  const d = distance(x, z), a = angleOf(x, z), deg = Math.abs(a) * 180 / Math.PI;
  const side = a > 0 ? 'right' : 'left';
  if (d > 8.6) return 'way downtown';
  if (d < 1.7) return deg > 60 ? `the ${side} block` : 'under the rim';
  const three = isThree(x, z);
  let where;
  if (deg < 18) where = three ? 'the top of the key' : d < 5 && d > 3.7 ? 'the free throw line' : 'straight on';
  else if (deg < 55) where = `the ${side} wing`;
  else where = three ? `the ${side} corner` : `the ${side} baseline`;
  return three ? `${where}, from three` : where;
}
