import { adopt, hasBake } from 'madness-engine/models/model';
import { DETAIL, PEOPLE } from './cast/index.js';
import { unpack } from './bakes.js';

/**
 * Gets players baked when they're wanted: from the files `npm run bake` made
 * (public/bakes), or, for any that is missing, sculpted in a worker. Up to
 * four workers sculpt side by side, so a game of four is ready in the time
 * it takes to sculpt one or two. Each person is only ever baked once.
 */
const pending = new Map();
let pool = null;

function workers() {
  if (pool) return pool;
  const n = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1));
  const free = [], queue = [];
  const spawn = () => {
    const w = new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { w.job.resolve(data.data); w.job = null; next(w); };
    w.onerror = (e) => { w.job?.reject(e); w.job = null; next(w); };
    return w;
  };
  const next = (w) => {
    const job = queue.shift();
    if (!job) { free.push(w); return; }
    w.job = job;
    w.postMessage({ name: job.name, detail: DETAIL });
  };
  for (let i = 0; i < n; i++) free.push(spawn());
  pool = {
    sculpt: (name) => new Promise((resolve, reject) => {
      queue.push({ name, resolve, reject });
      if (free.length) next(free.pop());
    }),
  };
  return pool;
}

/** Resolves once `name` is baked and ready to draw. */
export function loadPerson(name, base = import.meta.env?.BASE_URL ?? './') {
  const def = PEOPLE[name];
  if (hasBake(def, DETAIL)) return Promise.resolve();
  if (!pending.has(name)) {
    pending.set(name, (async () => {
      let data = null;
      try {
        const res = await fetch(`${base}bakes/${name}.bin`);
        if (res.ok && !(res.headers.get('content-type') ?? '').includes('text/html')) data = unpack(await res.arrayBuffer());
      } catch { /* no file */ }
      if (!data) {
        // Where only text can be served: the same file, as base64 (scripts/bakes-as-text.mjs).
        try {
          const res = await fetch(`${base}bakes/${name}.txt`);
          if (res.ok) {
            const text = (await res.text()).trim();
            if (/^[A-Za-z0-9+/=]+$/.test(text.slice(0, 64))) data = unpack(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
          }
        } catch { /* no file either: sculpt it */ }
      }
      if (!data) data = await workers().sculpt(name);
      adopt(def, DETAIL, data);
    })());
  }
  return pending.get(name);
}

/** Gets everyone in `names` ready; `onProgress` hears 0 to 1. */
export async function loadPeople(names, { onProgress = () => {} } = {}) {
  let done = 0;
  onProgress(0);
  await Promise.all(names.map((n) => loadPerson(n).then(() => onProgress(++done / names.length))));
}

export const isLoaded = (name) => hasBake(PEOPLE[name], DETAIL);
