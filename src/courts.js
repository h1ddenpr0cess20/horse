import { paintSky } from 'madness-classics/textures/skies/horizons';
import { paintRoom } from 'madness-classics/textures/rooms/venue';

/**
 * Where the game is played. Each court has its mood (the light, the sky,
 * what the shiny things reflect), how its floor is painted, what stands
 * round it, its music, and its gravity: on Mars a shot hangs in the air
 * nearly three times as long.
 */

const mood = ({ name, hemi, key, sky, room, film = null }) => {
  const m = { name, light: { hemisphere: { sky: hemi[0], ground: hemi[1], intensity: hemi[2] }, key: { color: key[0], intensity: key[1] } }, sky, room, film };
  m.paintSky = (o) => paintSky({ ...m.sky, ...o });
  m.paintRoom = (o) => paintRoom({ ...m.room, ...o });
  return m;
};

const vignette = (k = 0.35, tint = '0,0,0') => `radial-gradient(ellipse at center, transparent 58%, rgba(${tint},${k}) 100%)`;

export const COURTS = [
  {
    id: 'rooftop', name: 'The Rooftop', where: 'Mission Street, Saturday morning',
    blurb: 'A painted court on top of the office, the city all round, the Grand Prix banners still up.',
    gravity: 9.81, music: 'rooftop',
    floor: { ground: '#3d6a8e', key: '#c0583c', line: '#f4f2ea', apron: '#2e5272', grain: 'asphalt' },
    dressing: 'rooftop',
    mood: mood({
      name: 'Rooftop morning',
      hemi: ['#dcecff', '#6a7a48', 1.3], key: ['#fff2d8', 1.5],
      sky: { sky: ['#2a62c4', '#3d7fd6', '#6ea4e2', '#a9cbec', '#f2efe6'], horizon: 'city', skyline: '#8aa0b8', glow: '#fff0d0' },
      room: { colors: ['#9cc4ea', '#f4efe6', '#3d6a8e', '#e8d0a0'], ceiling: '#6ea4e2' },
    }),
  },
  {
    id: 'servers', name: 'The Server Room', where: 'Between the racks, after hours',
    blurb: 'Polished floor, humming racks, and the only hoop in the building, bolted to a cooling unit.',
    gravity: 9.81, music: 'servers',
    floor: { ground: '#20283a', key: '#123048', line: '#2ad0ff', apron: '#141a26', grain: 'polished' },
    dressing: 'servers',
    mood: mood({
      name: 'The server room',
      hemi: ['#a8c8ff', '#1a2030', 0.95], key: ['#c8dcff', 0.85],
      sky: { sky: ['#02040a', '#060a18', '#0a1428', '#0e1e3a', '#16284a'], stars: true, skyline: '#06080e', horizon: null, glow: '#2ad0ff' },
      room: { colors: ['#2ad0ff', '#3aff9a', '#f4f2ee', '#1a2a4a'], ceiling: '#0a1428' },
      film: { grade: null, filter: 'saturate(1.12) contrast(1.06)', grain: null, vignette: vignette(0.5, '0,0,10'), ui: null },
    }),
  },
  {
    id: 'mars', name: 'Mars Rec Center', where: 'Jezero crater, a long way from anywhere',
    blurb: 'The first court on Mars. A third of the gravity: every shot hangs, and every brick bounces for ever.',
    gravity: 3.71, music: 'mars',
    floor: { ground: '#b8603a', key: '#7a3020', line: '#fbe6c8', apron: '#94482a', grain: 'dust' },
    dressing: 'mars',
    mood: mood({
      name: 'Mars',
      hemi: ['#ffd8b8', '#6a2a14', 1.15], key: ['#ffe0c0', 1.3],
      sky: { sky: ['#2a1410', '#5a2a1a', '#a8502a', '#d8884a', '#f0c080'], stars: false, horizon: 'hills', skyline: '#5a2214', glow: '#ffd090' },
      room: { colors: ['#d8884a', '#f0c080', '#a8502a', '#2a1410'], ceiling: '#5a2a1a' },
      film: { grade: null, filter: 'saturate(1.08) contrast(1.05) sepia(0.06)', grain: null, vignette: vignette(0.4, '30,6,0'), ui: null },
    }),
  },
];

export const COURT_BY_ID = Object.fromEntries(COURTS.map((c) => [c.id, c]));
