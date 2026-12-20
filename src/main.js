/**
 * HORSE: the game. The title (two of the cast playing a game behind it),
 * choosing who plays and where, the game itself, and who won.
 */
import * as GFX from 'madness-engine/gfx';
import { createStage } from 'madness-engine/stage';
import { createInput } from 'madness-engine/input';
import { defineView } from 'madness-engine/view';
import { PAD } from 'madness-engine/gamepad';
import { BY_ID, ROSTER } from './cast/index.js';
import { COURTS } from './courts.js';
import { loadPeople } from './loader.js';
import { createSound } from './sound.js';
import { createMatch } from './game/match.js';
import { CALLS, CALL_HINTS, CALL_NAMES } from './game/ball.js';
import { LEVELS } from './game/shot.js';

const { createView } = defineView({ home: { yaw: 0, pitch: 0.2, zoom: 1 }, limits: { pitch: [0.05, 1.2], zoom: [0.6, 1.6] } });

const host = document.getElementById('game');
const ui = document.getElementById('ui');
const stage = await createStage(host, { label: 'horse', view: createView(), lens: { distance: 6.2, fov: 50 }, depth: { far: 600 } });
const sound = createSound();

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ——————————————————————————————————————————————— loading

const loading = el(`<div id="loading"><div class="logo">HORSE</div><div class="meter"><div></div></div><div class="small">Lacing up\u2026</div></div>`);
ui.appendChild(loading);
const progress = (k, text) => {
  loading.querySelector('.meter div').style.width = `${Math.round(k * 100)}%`;
  if (text) loading.querySelector('.small').textContent = text;
};

// ——————————————————————————————————————————————— controls

const touchHeld = { shoot: false };
const input = createInput(host, {
  presses: {
    Enter: 'start', Space: 'start', KeyT: 'call', Tab: 'call', Digit1: 'call1', Digit2: 'call2', Digit3: 'call3', Digit4: 'call4', Digit5: 'call5',
    KeyP: 'pause', Escape: 'pause', KeyM: 'mute',
  },
  padPresses: (b) => ({ start: b(PAD.south), call: b(PAD.north) || b(PAD.west), pause: b(PAD.start) }),
  holds: { Space: 'shoot', KeyJ: 'shoot', KeyK: 'shoot' },
  padHolds: (b) => ({ shoot: b(PAD.south) || b(PAD.rt) }),
  anchor() {
    const pl = game.match?.players?.[game.match.state.shooter];
    if (!pl) return null;
    const v = new GFX.Vector3(pl.x, 1, pl.z).project(stage.camera);
    const r = host.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  },
});
const held = (name) => input.held(name) || !!touchHeld[name];
addEventListener('keydown', (e) => { if (e.code === 'Tab' || (e.code === 'Space' && game.screen === 'play')) e.preventDefault(); });

const touch = el(`<div id="touch"><div class="pads"><button data-k="call">CALL</button><button data-k="shoot" class="big">SHOOT</button></div></div>`);
ui.appendChild(touch);
for (const b of touch.querySelectorAll('button')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (k === 'shoot') touchHeld.shoot = true; else input.press('call'); b.classList.add('on'); });
  const off = (e) => { e.preventDefault(); if (k === 'shoot') touchHeld.shoot = false; b.classList.remove('on'); };
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
}
addEventListener('touchstart', () => document.body.classList.add('touching'), { once: true, passive: true });

// Menus: arrows, Enter, Escape, and the pad.
const menuKeys = [];
addEventListener('keydown', (e) => {
  if (game.screen === 'play') return;
  const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' }[e.code];
  if (k && !e.repeat) { menuKeys.push(k); e.preventDefault(); }
});
let stickWas = { x: 0, y: 0 };
function menuPresses() {
  const out = menuKeys.splice(0);
  const s = input.stick();
  if (Math.abs(s.x) > 0.6 && Math.abs(stickWas.x) <= 0.6 && !out.length) out.push(s.x > 0 ? 'right' : 'left');
  if (Math.abs(s.y) > 0.6 && Math.abs(stickWas.y) <= 0.6 && !out.length) out.push(s.y > 0 ? 'up' : 'down');
  stickWas = s;
  for (const p of input.take()) {
    if (p === 'start' && input.pad) out.push('ok');
    if (p === 'pause' && input.pad) out.push('back');
    if (p === 'mute') sound.toggleMute();
  }
  return out;
}

// ——————————————————————————————————————————————— saved choices

const SAVE = 'horse.setup';
const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE)) ?? {}; } catch { return {}; } })();
const setup = {
  count: saved.count ?? 2,
  slots: saved.slots ?? [{ id: 'dario', cpu: false }, { id: 'sam', cpu: true }, { id: 'elon', cpu: true }, { id: 'jensen', cpu: true }],
  court: saved.court ?? 'rooftop',
  word: saved.word ?? 'HORSE',
  level: saved.level ?? 'pro',
  lastChance: saved.lastChance ?? true,
};
setup.slots = setup.slots.filter((s) => BY_ID[s.id]).slice(0, 4);
while (setup.slots.length < 4) setup.slots.push({ id: ROSTER.find((r) => !setup.slots.some((s) => s.id === r.id)).id, cpu: true });
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(setup)); } catch { /* private mode */ } };

// ——————————————————————————————————————————————— the screens

const game = { screen: null, match: null, attract: null, menu: null, paused: false };
let screenEl = null;
function show(node) { screenEl?.remove(); screenEl = node; if (node) ui.appendChild(node); }

/** A screen of things to pick: `items` [{ el, on, left, right }], `cols` across. */
function focusable(items, { cols = 1, start = 0, back = null } = {}) {
  let i = start;
  const set = (k) => { i = (k + items.length) % items.length; items.forEach((x, j) => x.el.classList.toggle('focus', j === i)); };
  items.forEach((x, j) => { x.el.addEventListener('pointerenter', () => set(j)); });
  set(start);
  game.menu = (p) => {
    const it = items[i];
    if (p === 'down') set(i + cols); else if (p === 'up') set(i - cols);
    else if (p === 'right') { if (it.right) it.right(); else set(i + 1); }
    else if (p === 'left') { if (it.left) it.left(); else set(i - 1); }
    else if (p === 'ok') { sound.click(); it.on?.(); return; }
    else if (p === 'back') { if (back) { sound.click(); back(); } return; }
    else return;
    sound.click();
  };
}

const quietInput = { take: () => [], stick: () => ({ x: 0, y: 0 }) };
const quietHud = new Proxy({}, { get: () => () => {} });

function attract() {
  if (game.attract) return;
  const [a, b] = ['dario', 'sam'];
  const court = COURTS[Math.floor(Math.random() * COURTS.length)];
  game.attract = createMatch({ GFX, stage, sound: new Proxy({}, { get: () => () => {} }), input: quietInput, held: () => false, hud: quietHud,
    setup: { players: [{ id: a, ctrl: 'cpu' }, { id: b, ctrl: 'cpu' }], court, word: 'HORSE', level: 'legend' },
    done: () => setTimeout(() => { if (game.attract) { game.attract.dispose(); game.attract = null; if (game.screen === 'title' || game.screen === 'setup') attract(); } }, 2500) });
}
function stopAttract() { game.attract?.dispose(); game.attract = null; }

function title() {
  game.screen = 'title';
  document.body.classList.remove('playing');
  endMatch();
  attract();
  sound.music('title');
  const node = el(`<div class="screen title">
    <div class="logo">HORSE<small>A DARIO KART GAME OF HOOPS</small></div>
    <p class="tag">The Grand Prix is over. The karts are parked. Somebody found a ball.</p>
    <div class="blink">PRESS ENTER OR TAP</div>
    <p class="small">Move: WASD or arrows \u00b7 Shoot: hold Space, let go in the green \u00b7 Change the call: T \u00b7 Pause: Esc \u00b7 Mute: M<br>Gamepad: stick to move, hold A to shoot, Y to change the call \u00b7 Touch: drag to move, hold SHOOT</p>
  </div>`);
  node.addEventListener('click', () => { sound.click(); choose(); });
  show(node);
  game.menu = (p) => { if (p === 'ok') { sound.click(); choose(); } };
}

/** Who plays, where, and by which rules. */
function choose(focus = 0) {
  game.screen = 'setup';
  document.body.classList.remove('playing');
  attract();
  sound.music('title');
  const node = el(`<div class="screen setup"><h2>Who\u2019s playing?</h2><div class="rows"></div>
    <p class="hint">Up and down to choose \u00b7 left and right to change \u00b7 Enter on a player to switch between you and the computer</p>
    <details class="rules"><summary>How to play HORSE</summary>
      <p>Whoever sets the shot walks anywhere on the court, picks a call, and shoots. If they make it, everyone else has to make the same shot, from the same spot, the same way. Miss the match and you take a letter. Spell the whole word and you\u2019re out. Last one standing wins.</p>
      <p>The setter keeps setting for as long as they keep making. Miss a set and it passes to the next player. On your last letter you get one more go at the match.</p>
      <p>Hold to shoot and let go in the green. Dead in the middle is a perfect release. The green is wide from close in and a sliver from way downtown.</p>
      <p>${CALLS.map((c) => `<b>${CALL_NAMES[c]}:</b> ${CALL_HINTS[c]}`).join('<br>')}</p>
    </details></div>`);
  const rows = node.querySelector('.rows');
  const items = [];
  const row = (html, o) => { const r = el(`<div class="row">${html}</div>`); rows.appendChild(r); items.push({ el: r, ...o }); r.querySelectorAll('[data-d]').forEach((a) => a.addEventListener('click', (e) => { e.stopPropagation(); sound.click(); (a.dataset.d === '1' ? o.right : o.left)?.(); })); r.addEventListener('click', () => { sound.click(); o.on?.(); }); return r; };
  const arrows = (text) => `<a data-d="-1">\u25c0</a><span class="val">${text}</span><a data-d="1">\u25b6</a>`;
  const redraw = (at) => { store(); choose(at); };

  row(`<span class="lab">Players</span>${arrows(setup.count)}`, {
    left: () => { setup.count = Math.max(2, setup.count - 1); redraw(0); },
    right: () => { setup.count = Math.min(4, setup.count + 1); redraw(0); },
  });
  let human = 0;
  for (let i = 0; i < setup.count; i++) {
    const s = setup.slots[i], r = BY_ID[s.id];
    const who = s.cpu ? 'CPU' : `P${++human}`;
    const cycle = (dir) => {
      const taken = setup.slots.slice(0, setup.count).map((x) => x.id);
      let k = ROSTER.findIndex((x) => x.id === s.id);
      for (let n = 0; n < ROSTER.length; n++) { k = (k + dir + ROSTER.length) % ROSTER.length; if (!taken.includes(ROSTER[k].id)) break; }
      s.id = ROSTER[k].id; redraw(i + 1);
    };
    row(`<span class="lab who ${s.cpu ? 'cpu' : 'you'}">${who}</span>${arrows(`<span class="dot" style="background:${r.color};border-color:${r.trim}"></span><b>${esc(r.name)}</b> <i>${esc(r.title)}</i>`)}<p class="line">${esc(r.line)}</p>`, {
      left: () => cycle(-1), right: () => cycle(1),
      on: () => { s.cpu = !s.cpu; if (setup.slots.slice(0, setup.count).every((x) => x.cpu)) setup.slots[0].cpu = false; redraw(i + 1); },
    });
  }
  const courtIdx = COURTS.findIndex((c) => c.id === setup.court);
  const C = COURTS[courtIdx] ?? COURTS[0];
  row(`<span class="lab">Court</span>${arrows(`<b>${esc(C.name)}</b> <i>${esc(C.where)}</i>`)}<p class="line">${esc(C.blurb)}</p>`, {
    left: () => { setup.court = COURTS[(courtIdx + COURTS.length - 1) % COURTS.length].id; redraw(setup.count + 1); },
    right: () => { setup.court = COURTS[(courtIdx + 1) % COURTS.length].id; redraw(setup.count + 1); },
  });
  const words = ['HORSE', 'PIG'];
  row(`<span class="lab">Spell</span>${arrows(`<b>${setup.word}</b> <i>${setup.word === 'PIG' ? 'a quick game' : 'the full game'}</i>`)}`, {
    left: () => { setup.word = words[(words.indexOf(setup.word) + 1) % words.length]; redraw(setup.count + 2); },
    right: () => { setup.word = words[(words.indexOf(setup.word) + 1) % words.length]; redraw(setup.count + 2); },
  });
  const lv = Object.keys(LEVELS);
  row(`<span class="lab">Computer</span>${arrows(`<b>${LEVELS[setup.level].name}</b>`)}`, {
    left: () => { setup.level = lv[(lv.indexOf(setup.level) + lv.length - 1) % lv.length]; redraw(setup.count + 3); },
    right: () => { setup.level = lv[(lv.indexOf(setup.level) + 1) % lv.length]; redraw(setup.count + 3); },
  });
  row(`<span class="lab">Last chance</span>${arrows(`<b>${setup.lastChance ? 'On' : 'Off'}</b> <i>${setup.lastChance ? 'a second try on the last letter' : 'one miss on the last letter and you\u2019re out'}</i>`)}`, {
    left: () => { setup.lastChance = !setup.lastChance; redraw(setup.count + 4); },
    right: () => { setup.lastChance = !setup.lastChance; redraw(setup.count + 4); },
  });
  const play = row(`<span class="go">Play \u25b6</span>`, { on: () => start() });
  play.classList.add('play');
  show(node);
  focusable(items, { start: Math.min(focus, items.length - 1), back: title });
}

// ——————————————————————————————————————————————— playing

const hud = (() => {
  const node = el(`<div id="hud" class="hidden">
    <div class="board"></div>
    <div class="banner"><b></b><span></span></div>
    <div class="call"></div>
    <div class="spot"></div>
    <div class="shotmeter hidden"><div class="track"><div class="green"></div><div class="perfect"></div><div class="fill"></div></div><div class="grade"></div></div>
    <div class="toast"></div>
    <div class="say"></div>
    <div class="letter"></div>
  </div>`);
  ui.appendChild(node);
  const $ = (s) => node.querySelector(s);
  let bannerT = 0, toastT = 0, sayT = 0, letterT = 0, gradeT = 0;
  return {
    show(on) { node.classList.toggle('hidden', !on); },
    board(list) {
      $('.board').innerHTML = list.map((p) => `<div class="chip${p.up ? ' up' : ''}${p.out ? ' out' : ''}" style="--c:${p.color};--t:${p.trim}">
        <span class="nm">${esc(p.name)}${p.ctrl !== 'cpu' ? ` <em>${p.ctrl}</em>` : ''}</span>
        <span class="lt">${[...p.word].map((ch, i) => `<i class="${i < p.spelled.length ? 'on' : ''}">${ch}</i>`).join('')}</span></div>`).join('');
    },
    banner(big, small = '') { $('.banner b').textContent = big; $('.banner span').textContent = small; $('.banner').classList.add('show'); bannerT = 4.5; },
    call({ call, editable, human }) {
      $('.call').innerHTML = `<b>${CALL_NAMES[call]}</b><span>${CALL_HINTS[call]}</span>${editable ? '<em>T, Y or CALL to change</em>' : ''}`;
      $('.call').classList.toggle('edit', !!editable);
      $('.call').classList.toggle('hidden', !human && call === 'normal');
    },
    spot(name, d) { $('.spot').textContent = name ? `${name[0].toUpperCase()}${name.slice(1)} \u00b7 ${d.toFixed(1)} m` : ''; },
    meter(m) {
      const box = $('.shotmeter');
      if (!m) { box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      box.classList.toggle('blind', m.hidden);
      box.classList.toggle('pressure', !!m.pressure);
      $('.fill').style.height = `${m.p * 100}%`;
      $('.green').style.bottom = `${(m.sweet - m.green) * 100}%`;
      $('.green').style.height = `${m.green * 200}%`;
      $('.perfect').style.bottom = `${(m.sweet - m.green / 3) * 100}%`;
      $('.perfect').style.height = `${(m.green / 1.5) * 100}%`;
    },
    grade(text, kind) { $('.grade').textContent = text; $('.grade').className = `grade show ${kind}`; gradeT = 1.4; $('.shotmeter').classList.remove('hidden'); $('.fill').style.height = '0'; },
    toast(text, kind = '') { $('.toast').textContent = text; $('.toast').className = `toast show ${kind}`; toastT = 1.8; },
    say(who, text) { if (!text) return; $('.say').innerHTML = `<b>${esc(who)}:</b> ${esc(text)}`; $('.say').classList.add('show'); sayT = 3.4; },
    letter(who, spelled, word) {
      $('.letter').innerHTML = `<small>${esc(who)}</small>${[...word].map((ch, i) => `<i class="${i < spelled.length ? 'on' : ''}${i === spelled.length - 1 ? ' new' : ''}">${ch}</i>`).join('')}`;
      $('.letter').classList.add('show'); letterT = 2.2;
    },
    tick(dt) {
      if (bannerT > 0 && (bannerT -= dt) <= 0) $('.banner').classList.remove('show');
      if (toastT > 0 && (toastT -= dt) <= 0) $('.toast').classList.remove('show');
      if (sayT > 0 && (sayT -= dt) <= 0) $('.say').classList.remove('show');
      if (letterT > 0 && (letterT -= dt) <= 0) $('.letter').classList.remove('show');
      if (gradeT > 0 && (gradeT -= dt) <= 0) { $('.grade').classList.remove('show'); $('.shotmeter').classList.add('hidden'); }
    },
    clear() { for (const s of ['.banner', '.toast', '.say', '.letter']) $(s).classList.remove('show'); $('.shotmeter').classList.add('hidden'); $('.spot').textContent = ''; },
  };
})();

function endMatch() { game.match?.dispose(); game.match = null; hud.show(false); hud.clear(); }

async function start() {
  const chosen = setup.slots.slice(0, setup.count);
  let n = 0;
  const players = chosen.map((s) => ({ id: s.id, ctrl: s.cpu ? 'cpu' : `P${++n}` }));
  const court = COURTS.find((c) => c.id === setup.court) ?? COURTS[0];
  store();
  game.screen = 'loading';
  game.menu = null;
  const wait = el(`<div class="screen"><h2>Warming up</h2><p class="tag">${players.map((p) => esc(BY_ID[p.id].name)).join(' \u00b7 ')}</p><div class="meter"><div></div></div><p class="small">${esc(court.name)}</p></div>`);
  show(wait);
  await loadPeople(players.map((p) => p.id), { onProgress: (k) => { wait.querySelector('.meter div').style.width = `${Math.round(k * 100)}%`; } });
  stopAttract();
  endMatch();
  game.screen = 'play';
  game.paused = false;
  document.body.classList.add('playing');
  show(null);
  hud.show(true);
  sound.music(court.music);
  input.take();
  const presses = [];
  const feed = { take: () => presses.splice(0), stick: () => input.stick() };
  game.feed = presses;
  game.match = createMatch({ GFX, stage, sound, input: feed, held, hud, setup: { players, court, word: setup.word, level: setup.level, lastChance: setup.lastChance }, done: results });
}

function pause() {
  game.paused = true;
  game.screen = 'pause';
  sound.meter(null);
  const node = el(`<div class="screen"><h2>Paused</h2><div class="menu"></div></div>`);
  const m = node.querySelector('.menu');
  const items = [
    { label: 'Keep playing', on: resume },
    { label: 'Start again', on: () => start() },
    { label: 'Change players', on: () => { endMatch(); choose(); } },
    { label: sound.muted ? 'Sound on' : 'Sound off', on: () => { sound.toggleMute(); resume(); } },
  ].map((x) => ({ ...x, el: m.appendChild(el(`<button class="item">${x.label}</button>`)) }));
  items.forEach((x) => x.el.addEventListener('click', () => { sound.click(); x.on(); }));
  show(node);
  focusable(items, { back: resume });
}
function resume() { show(null); game.paused = false; game.screen = 'play'; input.take(); }

function results(r) {
  game.screen = 'results';
  hud.clear();
  sound.music('win');
  const W = BY_ID[r.winner];
  const standing = [...r.order].sort((a, b) => r.letters[a] - r.letters[b] || (a === r.winner ? -1 : 0));
  const node = el(`<div class="screen results"><h2 style="--c:${W.color}">${esc(W.name)} wins!</h2>
    <table class="standings">${standing.map((id) => `<tr class="${id === r.winner ? 'win' : ''}"><td><span class="dot" style="background:${BY_ID[id].color}"></span>${esc(BY_ID[id].name)}</td><td>${[...r.word].map((ch, i) => `<i class="${i < r.letters[id] ? 'on' : ''}">${ch}</i>`).join('')}</td></tr>`).join('')}</table>
    <div class="menu"></div></div>`);
  const m = node.querySelector('.menu');
  const items = [
    { label: 'Rematch', on: () => start() },
    { label: 'Change players', on: () => { endMatch(); choose(); } },
    { label: 'Title', on: () => title() },
  ].map((x) => ({ ...x, el: m.appendChild(el(`<button class="item">${x.label}</button>`)) }));
  items.forEach((x) => x.el.addEventListener('click', () => { sound.click(); x.on(); }));
  show(node);
  focusable(items, { back: title });
}

// ——————————————————————————————————————————————— the loop

progress(0.3, 'Pumping up the ball\u2026');
await loadPeople(['dario', 'sam'], { onProgress: (k) => progress(0.3 + k * 0.7) });
loading.remove();
title();
stage.run((dt) => {
  dt = Math.min(dt, 0.05);
  hud.tick(dt);
  if (game.screen === 'play' && game.match) {
    for (const p of input.take()) {
      if (p === 'pause') { pause(); return; }
      if (p === 'mute') sound.toggleMute();
      else game.feed.push(p);
    }
    game.match.update(dt);
    return;
  }
  for (const p of menuPresses()) game.menu?.(p);
  if (game.screen === 'results' && game.match) game.match.update(dt);
  else if (game.attract) game.attract.update(dt);
});

globalThis.__horse = { stage, game, setup, start };
