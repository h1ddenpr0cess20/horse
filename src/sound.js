import { createAudio } from 'madness-classics/audio';
import { createBand } from 'madness-classics/music/band.rocknroller-iii';

/**
 * The sound, all made on the spot: the dribble, the swish, the clank off the
 * iron and the thud off the glass, the meter's rising note, the crowd, the
 * sting of a letter; and a tune for each court, written for this game and
 * played by the engine's band (the one Dario Kart races to).
 */

const SONGS = {
  // The title: a strutting, sunny warm-up.
  title: {
    key: 45, scale: 'minor', prog: [0, 0, 5, 5, 8, 8, 7, 7], drums: 'drive', rhythm: 'clean', strum: 'offbeat', bass: 'walk', tone: 'electric',
    riff: [[0, 0, 2], [2, 2, 1], [3, 4, 1], [4, 4, 2], [6, 2, 2], [8, 3, 1], [9, 4, 1], [10, 5, 2], [12, 4, 4], [16, 7, 2], [18, 5, 2], [20, 4, 2], [22, 2, 2], [24, 0, 4], [28, 2, 4]],
    lead: 'square', gain: 0.85,
  },
  // The rooftop: bright, bouncy, a Saturday.
  rooftop: {
    key: 48, scale: 'major', prog: [0, 9, 5, 7, 0, 9, 5, 7], drums: 'stomp', rhythm: 'clean', strum: 'pump', bass: 'drive', tone: 'electric',
    riff: [[0, 4, 1], [1, 4, 1], [2, 5, 2], [4, 4, 2], [6, 2, 2], [8, 0, 2], [10, 2, 1], [11, 4, 1], [12, 5, 4], [16, 7, 1], [17, 7, 1], [18, 6, 2], [20, 5, 2], [22, 4, 2], [24, 2, 4], [28, 4, 4]],
    lead: 'square', gain: 0.8,
  },
  // The server room: cool, pulsing, in the dark.
  servers: {
    key: 43, scale: 'minor', prog: [0, 0, 8, 8, 3, 3, 10, 7], drums: 'disco', rhythm: 'drive', strum: 'eighths', bass: 'octave', tone: 'synth', pad: true, arp: true,
    riff: [[0, 0, 2], [2, 3, 2], [4, 4, 2], [6, 3, 2], [8, 7, 4], [12, 6, 2], [14, 4, 2], [16, 3, 2], [18, 4, 2], [20, 0, 4], [24, 2, 2], [26, 3, 2], [28, 1, 4]],
    lead: 'saw', gain: 0.8,
  },
  // Mars: slow, wide, a long way from home.
  mars: {
    key: 41, scale: 'minor', prog: [0, 0, 10, 10, 8, 8, 7, 7], drums: 'half', rhythm: 'clean', strum: 'anthem', bass: 'drive', tone: 'synth', pad: true,
    riff: [[0, 0, 4], [4, 4, 2], [6, 3, 2], [8, 2, 4], [12, 0, 4], [16, 7, 4], [20, 6, 2], [22, 4, 2], [24, 3, 8]],
    lead: 'saw', gain: 0.8,
  },
  // The win.
  win: {
    key: 48, scale: 'major', prog: [0, 5, 7, 0, 9, 5, 7, 7], drums: 'drive', rhythm: 'clean', strum: 'anthem', bass: 'drive', tone: 'electric',
    riff: [[0, 4, 2], [2, 5, 2], [4, 7, 4], [8, 9, 2], [10, 7, 2], [12, 8, 4], [16, 7, 2], [18, 5, 2], [20, 4, 4], [24, 7, 8]],
    lead: 'square', gain: 0.85,
  },
};

const TEMPO = { title: 112, rooftop: 124, servers: 118, mars: 92, win: 132 };

export function createSound() {
  let band = null, playing = null, meter = null;
  const audio = createAudio({ storageKey: 'horse.muted', glue: true, volume: { music: 0.42, sfx: 0.9 } });
  audio.onWake((a) => { band = createBand(a.ctx, a.music, a.noise); });
  const wake = () => audio.wake();
  addEventListener('pointerdown', wake);
  addEventListener('keydown', wake);

  return {
    audio,
    get muted() { return audio.muted; },
    toggleMute: () => audio.toggleMute(),
    music(id) {
      audio.onWake(() => {
        if (playing === id) return;
        playing = id;
        try { band?.start(SONGS[id] ?? SONGS.title, TEMPO[id] ?? 120); } catch (e) { console.warn('music', e); }
      });
    },
    stopMusic() { band?.stop(); playing = null; },
    click() { audio.tone({ freq: 660, length: 0.05, type: 'triangle', gain: 0.1 }); },
    /** A bounce off the floor, as hard as `k` (0 to 1). */
    dribble(k = 1) {
      audio.tone({ freq: 95, to: 60, length: 0.09, type: 'sine', gain: 0.32 * k });
      audio.burst({ length: 0.05, freq: 300, gain: 0.12 * k });
    },
    step() { audio.burst({ length: 0.03, freq: 1800, gain: 0.03 }); },
    /** The meter: a note that climbs as it fills; `p` 0 to 1, or null to stop. */
    meter(p) {
      if (!audio.ctx) return;
      meter ??= audio.loop({ source: 'triangle', freq: 300 });
      if (p === null) meter.set({ gain: 0 });
      else meter.set({ gain: 0.035, freq: 260 + p * 520 });
    },
    release(grade) {
      if (grade === 'perfect') audio.jingle([84, 91], { step: 0.05, type: 'triangle', gain: 0.1, length: 0.1 });
      else audio.burst({ length: 0.08, type: 'bandpass', freq: 1400, gain: 0.08, sweep: 600 });
    },
    swish() { audio.burst({ length: 0.32, type: 'bandpass', freq: 2600, q: 0.7, gain: 0.26, sweep: 900 }); },
    /** The iron, as hard as `k`. */
    clank(k = 1) {
      audio.tone({ freq: 920 + Math.random() * 120, to: 700, length: 0.28, type: 'square', gain: 0.07 * k });
      audio.tone({ freq: 2100, to: 1900, length: 0.18, type: 'triangle', gain: 0.05 * k });
    },
    glass(k = 1) {
      audio.tone({ freq: 160, to: 110, length: 0.12, type: 'sine', gain: 0.3 * k });
      audio.burst({ length: 0.06, freq: 900, gain: 0.12 * k });
    },
    cheer() { audio.burst({ length: 1.3, type: 'bandpass', freq: 1100, q: 0.4, gain: 0.16, sweep: 1500 }); },
    groan() { audio.burst({ length: 0.9, type: 'bandpass', freq: 380, q: 0.6, gain: 0.12, sweep: 220 }); },
    letter() { audio.jingle([60, 56, 52], { step: 0.12, type: 'sawtooth', gain: 0.09, length: 0.2 }); },
    out() { audio.jingle([60, 59, 58, 57, 48], { step: 0.16, type: 'sawtooth', gain: 0.1, length: 0.3 }); },
    call() { audio.tone({ freq: 880, length: 0.06, type: 'square', gain: 0.06 }); },
    win() { audio.jingle([72, 76, 79, 84, 79, 84, 88, 91, 96], { step: 0.1, type: 'square', gain: 0.12, length: 0.2 }); },
    whistle() { audio.tone({ freq: 2200, to: 2400, length: 0.35, type: 'sine', gain: 0.08 }); },
  };
}
