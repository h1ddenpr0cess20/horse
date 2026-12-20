/**
 * Just enough of a browser for the game's code to run under node: a
 * document whose canvases draw nothing, so the floor, the glass and the
 * ball can be "painted", and a stage with a scene, a camera and a view.
 */
import * as GFX from 'madness-engine/gfx';
import { defineView } from 'madness-engine/view';

const noop = () => {};
const ctx = new Proxy({}, {
  get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : noop),
  set: (t, k, v) => { t[k] = v; return true; },
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
globalThis.Path2D ??= class { constructor() {} };

export function fakeStage() {
  const { createView } = defineView({ home: { yaw: Math.PI, pitch: 0.36, zoom: 1 } });
  return {
    scene: new GFX.Scene(), camera: new GFX.PerspectiveCamera(55, 1.6, 0.1, 900), view: createView(), target: new GFX.Vector3(), shake: 0,
    setMood: noop, setSky: noop, setRoom: noop,
  };
}

/** Controls a test can drive: `push` the stick, `press` a button, `hold` one down. */
export function fakeInput() {
  const s = { stick: { x: 0, y: 0 }, presses: [], held: new Set() };
  return {
    s,
    stick: () => s.stick,
    take: () => s.presses.splice(0),
    press: (p) => s.presses.push(p),
    held: (n) => s.held.has(n),
    view: () => ({ turn: 0, tilt: 0, zoom: 1 }),
  };
}

export const silent = new Proxy({}, { get: () => noop });
export const quietHud = new Proxy({}, { get: () => noop });
export { GFX };
