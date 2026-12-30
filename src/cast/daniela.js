import { cloth } from 'madness-classics/characters/person';
import { longHair } from 'madness-classics/characters/metalwear';
import { chain, mixHex } from './looks.js';

/**
 * Daniela: the hero. Long, soft waves of honey-brown hair with lighter ends,
 * warm brown eyes and a ready smile, a Claude-orange blazer over a cream top,
 * dark jeans, and white sneakers she can run in. A fine gold chain. Keeps the
 * whole company running, and has kept the same teddy bear on her desk for
 * twenty years.
 *
 * Sculpted the way Dario Kart's cast is (a person, a big friendly head, the
 * look in a few bold pieces), stood up a little smaller than Dario.
 */

const BLAZER = cloth('#d97757', '#a8563c');
const SKIN = '#f0c6a8';
const HAIR = cloth('#a8784a', '#6a4426');
const TOP = '#f4ece0';

/**
 * Waves: a few soft lumps along each lock of long hair, so it reads as waves
 * and not as a sheet, lighter toward the ends.
 */
function waves(s) {
  const ends = cloth('#c89a62', '#8a6236');
  const H = { color: ends, mat: 'hair', bone: 'head', k: 0.02, bump: [0.002, 120] };
  s.part('hair', () => {
    for (const m of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        const y = 0.66 - i * 0.045, sway = (i % 2 ? 1 : -1) * 0.008;
        s.sphere([m * (0.1 + sway), y, -0.045 - i * 0.012], 0.03 - i * 0.002, H);
      }
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.66 - i * 0.045;
      s.sphere([(i % 2 ? 1 : -1) * 0.02, y, -0.13 - i * 0.004], 0.042 - i * 0.003, H);
    }
    // A side part, swept off the brow.
    s.ellipsoid([0.035, 0.775, 0.05], [0.07, 0.022, 0.05], { ...H, color: HAIR, k: 0.03 });
  });
}

export default {
  name: 'daniela',
  scale: 1.34,
  b: 0.93,
  shape: { legs: 1.02, girth: 0.88, hips: 0.98, head: 1.16 },
  skin: SKIN,
  look: { torso: BLAZER, sleeve: BLAZER, cuff: BLAZER, legs: cloth('#2c3a5a', '#1a2440'), boot: '#f6f4f0', sole: '#d8d4cc' },
  mats: { torso: 'cloth', sleeve: 'cloth', cuff: 'cloth', legs: 'denim', boot: 'leather' },
  face: { eyeColor: '#5a3a22', brow: '#6a4426', jaw: 0.9, mood: 0, blush: 0.45 },
  hair: longHair(HAIR, { length: 0.82, thick: 1.15 }),
  extras(s) {
    waves(s);
    // The cream top in the blazer's open front.
    s.part('outer', () => {
      s.ellipsoid([0, 0.5, 0.062], [0.05, 0.05, 0.016], { color: TOP, mat: 'cloth', bone: 'chest', k: 0.01 });
      for (const m of [1, -1]) {
        s.flake([m * 0.03, 0.54, 0.072], [m * 0.055, 0.44, 0.082], [0, 0, 1], 0.012, 0.016, 0.3, { color: mixHex('#d97757', '#7a3a24', 0.25), mat: 'cloth', bone: 'chest', k: 0.004 });
      }
    });
    chain(s, { color: '#e8c050', y: 0.53 });
    // A little color on her lips.
    s.paint((p) => Math.max(Math.hypot(p[0] * 0.8, (p[1] - 0.609) * 1.6) - 0.017, 0.08 - p[2]), '#c4566a', 0.004);
  },
};
