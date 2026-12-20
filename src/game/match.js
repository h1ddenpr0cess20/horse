import { toGround } from 'madness-engine/view';
import { BY_ID, heightOf, say } from '../cast/index.js';
import { RELEASE } from '../cast/moves.js';
import { buildArena, ballMesh, blob } from './arena.js';
import { CALLS, CALL_NAMES, STEP, counts, createBall, stepBall } from './ball.js';
import { RIM, clampSpot, distance, spotAt, spotName } from './court.js';
import { createHorse } from './rules.js';
import { createShots, throwBall } from './sim.js';
import { chooseSet } from './ai.js';
import { FILL, cpuRelease, greenFor, meterAt } from './shot.js';
import { createPlayer } from './player.js';

/**
 * One game of HORSE, played: the players on the court, whose shot it is,
 * walking to the spot (the setter wherever they like, the rest to where the
 * setter shot from), the call, the meter, the ball in flight, and what
 * happens after (a letter, a cheer, the next shot), until one is left.
 *
 * `setup`: { players: [{ id, ctrl }], court, word, lastChance, level }, where
 * `ctrl` is 'cpu' or the name of the person playing them ('P1', 'P2', …).
 * `hud` hears what to show; `done(result)` is called once, at the end.
 */

const WALK = 3.4, RUN = 4.2;
const BENCH = [[-8.2, 1.5], [8.2, 1.5], [-8.2, 4.2], [8.2, 4.2], [-8.2, 6.9], [8.2, 6.9]];
const SET_FROM = spotAt(5.2, 0);

const lerp = (a, b, k) => a + (b - a) * k;

export function createMatch({ GFX, stage, sound, input, held, hud, setup, done, rng = Math.random }) {
  const court = setup.court;
  const arena = buildArena(GFX, stage, court);
  const shots = createShots({ gravity: court.gravity });
  const ids = setup.players.map((p) => p.id);
  const game = createHorse(ids, { word: setup.word ?? 'HORSE', lastChance: setup.lastChance ?? true });
  const level = setup.level ?? 'pro';
  const humans = new Set(setup.players.filter((p) => p.ctrl !== 'cpu').map((p) => p.id));
  const many = humans.size > 1;

  const players = {};
  setup.players.forEach((p, i) => {
    const pl = createPlayer(GFX, stage, p.id, { seed: i * 1.7 });
    const [bx, bz] = BENCH[i % BENCH.length];
    Object.assign(pl, { ctrl: p.ctrl, entry: BY_ID[p.id], height: heightOf(p.id), bench: { x: bx, z: bz }, x: bx, z: bz, goal: null });
    pl.face(0, 3);
    players[p.id] = pl;
  });

  // The ball, its shadow, and the ring that marks the spot to match.
  const ball = ballMesh(GFX);
  const ballShadow = blob(GFX, 0.15, 0.35);
  const ring = new GFX.Mesh(new GFX.TorusGeometry(0.55, 0.035, 8, 40), new GFX.MeshStandardMaterial({ color: new GFX.Color('#ffd040'), emissive: new GFX.Color('#ffb020'), emissiveIntensity: 1.4 }));
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  stage.scene.add(ball, ballShadow, ring);

  const S = {
    phase: 'intro', wait: 0, shooter: null, call: 'normal', spot: null, prep: null,
    charge: 0, cpuAt: 0, p: 0, shot: null, flight: null, acc: 0, offset: null, offsetT: 0,
    lastRim: 0, lastGlass: 0, lastBounce: 0, rush: 1, pass: null, settled: 0, over: false, time: 0, camT: [0, 1.7, 6],
    bad: 0,
  };
  const me = () => players[S.shooter];
  const isHuman = (id) => humans.has(id);
  const nameOf = (id) => BY_ID[id].name;

  const board = () => hud.board(ids.map((id) => ({
    id, name: nameOf(id), color: BY_ID[id].color, trim: BY_ID[id].trim, ctrl: players[id].ctrl,
    spelled: game.spelled(id), word: game.state.word, out: game.state.out.includes(id), up: id === S.shooter,
  })));

  // ——————————————————————————————————————————— the turns

  function beginTurn() {
    const id = game.shooter;
    S.shooter = id;
    const pl = me(), setting = game.state.phase === 'set';
    S.phase = 'position';
    S.charge = 0; S.flight = null; S.shot = null; S.prep = null; S.p = 0; S.bad = 0; S.wait = 0;
    S.rush = game.onLast(id) ? 1 + 0.16 / pl.entry.nerve : 1;
    S.second = game.state.second;
    for (const other of Object.values(players)) if (other !== pl) other.goal = { ...other.bench };
    // The ball to the shooter: a pass from wherever it is.
    S.pass = { from: [ball.position.x, ball.position.y, ball.position.z], t: 0 };
    if (setting) {
      ring.visible = false;
      S.call = 'normal';
      if (pl.ctrl === 'cpu') {
        const lead = Math.min(...game.alive().filter((p) => p !== id).map((p) => game.state.letters[p]));
        const pick = chooseSet({ who: pl.entry, level, rng, behind: game.state.letters[id] - lead, possible: (s, c) => shots.prepare(s, c, pl.height) });
        S.spot = pick.spot; S.call = pick.call;
        pl.goal = { ...S.spot };
        hud.banner(`${nameOf(id)} is setting the shot`, 'Watch where they go.');
      } else {
        S.spot = null;
        pl.goal = distance(pl.x, pl.z) > 9 || Math.abs(pl.x) > 7.6 ? { ...SET_FROM } : null;
        hud.banner(`${many ? `${pl.ctrl}, you\u2019re up: ` : ''}your set, ${nameOf(id)}`, 'Walk to any spot, pick a call, hold SHOOT and let go in the green.');
      }
    } else {
      const shot = game.state.shot;
      S.spot = { ...shot.spot }; S.call = shot.call;
      pl.goal = { ...S.spot };
      ring.visible = true;
      ring.position.set(S.spot.x, 0.03, S.spot.z);
      const what = `${CALL_NAMES[S.call]}, from ${spotName(S.spot.x, S.spot.z)}`;
      if (S.second) hud.banner(`Last chance, ${nameOf(id)}!`, `Make it or you\u2019re out. ${what}.`);
      else hud.banner(`${isHuman(id) && many ? `${pl.ctrl}: ` : ''}${nameOf(id)} to match ${nameOf(shot.by)}`, what);
    }
    hud.call({ call: S.call, editable: setting && isHuman(id), human: isHuman(id) });
    board();
  }

  /** Can the shooter take the shot from where they stand: works it out (once per spot). */
  function prepare() {
    const pl = me();
    const spot = S.spot ?? { x: pl.x, z: pl.z };
    return shots.prepare(spot, S.call, pl.height);
  }

  function startCharge() {
    const pl = me();
    if (!S.spot) S.spot = clampSpot({ x: pl.x, z: pl.z });
    const prep = prepare();
    if (!prep) {
      hud.toast(S.call === 'bank' ? 'No bank shot from here' : 'No shot from here', 'bad');
      if (game.state.phase === 'set' && isHuman(S.shooter)) S.spot = null;
      return false;
    }
    S.prep = prep;
    S.green = greenFor(prep.window, pl.entry.touch);
    S.phase = 'charge';
    S.charge = 0;
    pl.goal = null;
    if (pl.ctrl === 'cpu') {
      const p = cpuRelease(prep.sweet, { touch: pl.entry.touch, nerve: pl.entry.nerve, level, pressure: game.onLast(S.shooter), d: prep.d, call: S.call, rng });
      S.cpuAt = (p * (FILL[S.call] ?? FILL.normal)) / S.rush;
    }
    hud.call({ call: S.call, editable: false, human: isHuman(S.shooter) });
    return true;
  }

  function letGo() {
    const pl = me();
    const r = throwBall(S.prep, S.p, pl.entry, rng);
    S.shot = r;
    S.phase = 'shoot';
    sound.meter(null);
    sound.release(r.grade);
    hud.meter(null);
    if (isHuman(S.shooter)) hud.grade(r.grade === 'perfect' ? 'Perfect release!' : r.grade === 'good' ? 'Good release' : r.grade === 'early' ? 'Early' : 'Late', r.grade);
    const clip = S.call === 'granny' ? 'granny' : S.call === 'blind' ? 'blind' : 'shoot';
    pl.play(clip, 0.32);
    pl.clip = clip; pl.t = Math.max(pl.t, 0.32);
  }

  function launch() {
    const pl = me();
    const hand = pl.ball() ?? [ball.position.x, ball.position.y, ball.position.z];
    S.flight = S.shot.ball;
    S.acc = 0;
    S.offset = [hand[0] - S.flight.p[0], hand[1] - S.flight.p[1], hand[2] - S.flight.p[2]];
    S.offsetT = 0;
    S.lastRim = 0; S.lastGlass = 0; S.lastBounce = 0; S.settled = 0;
    S.phase = 'flight';
  }

  function finish() {
    const b = S.flight, call = S.call, pl = me();
    const made = counts(b, call);
    let text, kind = made ? 'good' : 'bad';
    if (made) text = b.glass ? 'Off the glass!' : b.rim ? 'In off the iron' : call === 'swish' ? 'Nothing but net!' : 'Swish!';
    else if (b.made) text = call === 'bank' ? 'In, but not off the glass' : 'In, but it touched the rim';
    else if (!b.rim && !b.glass) text = 'Air ball!';
    else text = b.rim > 2 ? 'In and out!' : b.rim ? 'Off the rim' : 'Off the glass, and out';
    hud.toast(text, kind);
    const spot = S.spot;
    const events = game.shot(made, { spot, call });
    pl.play(made ? 'cheer' : 'groan', 0);
    if (made) sound.cheer(); else sound.groan();
    let line = null, pause = 2.1;
    for (const e of events) {
      if (e.type === 'set') line = [e.who, say(e.who, 'set', rng)];
      if (e.type === 'missedSet') line = [e.who, say(e.who, 'miss', rng)];
      if (e.type === 'matched') line = [e.who, say(e.who, 'match', rng)];
      if (e.type === 'lastChance') { hud.toast(`${nameOf(e.who)} gets a last chance`, 'warn'); pause = 2.4; }
      if (e.type === 'letter') {
        sound.letter();
        hud.letter(nameOf(e.who), e.spelled, game.state.word);
        line = [e.who, say(e.who, 'letter', rng)];
        pause = 2.6;
      }
      if (e.type === 'out') {
        sound.out();
        hud.toast(`${nameOf(e.who)} is out!`, 'bad');
        line = [e.who, say(e.who, 'out', rng)];
        pause = 2.8;
      }
      if (e.type === 'win') {
        S.over = true;
        S.winner = e.who;
      }
    }
    if (line && line[1]) hud.say(nameOf(line[0]), line[1]);
    board();
    S.phase = 'result';
    S.wait = pause;
    if (S.over) {
      S.wait = 3.6;
      setTimeout(() => {
        sound.win();
        hud.say(nameOf(S.winner), say(S.winner, 'win', rng));
      }, 900);
    }
  }

  // ——————————————————————————————————————————— each frame

  function walk(pl, dt) {
    if (!pl.goal) { pl.speed = 0; return true; }
    const dx = pl.goal.x - pl.x, dz = pl.goal.z - pl.z, d = Math.hypot(dx, dz);
    const v = pl.id === S.shooter ? RUN : WALK;
    if (d < 0.04) { pl.x = pl.goal.x; pl.z = pl.goal.z; pl.goal = null; pl.speed = 0; return true; }
    const step = Math.min(d, v * dt);
    pl.x += (dx / d) * step; pl.z += (dz / d) * step;
    pl.speed = step / dt / WALK;
    pl.face(pl.x + dx, pl.z + dz, dt, 9);
    return false;
  }

  function steer(pl, dt) {
    // The setter, walked about with the stick, the way the camera looks.
    const stick = input.stick();
    const mag = Math.min(1, Math.hypot(stick.x, stick.y));
    if (mag < 0.08) { pl.speed = 0; return; }
    if (pl.goal) pl.goal = null;
    const [ax, az] = toGround(stick, stage.view.aim.yaw);
    const l = Math.hypot(ax, az) || 1;
    const next = clampSpot({ x: pl.x + (ax / l) * RUN * mag * dt, z: pl.z + (az / l) * RUN * mag * dt });
    pl.x = next.x; pl.z = next.z;
    pl.speed = mag * RUN / WALK;
    S.spot = null;
  }

  function camera(dt) {
    const pl = me();
    if (!pl) return;
    const sx = pl.x, sz = pl.z;
    const d = Math.max(1.5, Math.hypot(sx - RIM.x, sz - RIM.z));
    let tx = lerp(sx, RIM.x, 0.42), ty = 1.75, tz = lerp(sz, RIM.z, 0.42);
    if (S.phase === 'flight' && S.flight) {
      const b = S.flight.p;
      tx = lerp(tx, b[0], 0.35); tz = lerp(tz, b[2], 0.35); ty = lerp(ty, Math.max(1.4, b[1] * 0.75), 0.5);
    }
    const k = 1 - Math.exp(-dt * 4);
    S.camT = S.camT.map((v, i) => lerp(v, [tx, ty, tz][i], k));
    stage.target.set(...S.camT);
    const yaw = Math.atan2(sx - RIM.x, sz - RIM.z);
    stage.view.aim.yaw = yaw;
    stage.view.aim.pitch = 0.2 + Math.max(0, 3 - d) * 0.05;
    stage.view.aim.zoom = 0.95 + Math.min(0.25, d * 0.02);
    stage.view.step(dt);
  }

  function holdBall(dt) {
    const pl = me();
    if (S.pass) {
      S.pass.t += dt / 0.55;
      const to = pl.ball() ?? [pl.x, 1.1, pl.z];
      const t = Math.min(1, S.pass.t), f = S.pass.from;
      ball.position.set(lerp(f[0], to[0], t), lerp(f[1], to[1], t) + Math.sin(t * Math.PI) * 0.9, lerp(f[2], to[2], t));
      if (t >= 1) S.pass = null;
      return;
    }
    const at = pl.ball();
    if (at) {
      if (pl.clip === 'dribble') {
        const was = ball.position.y;
        if (at[1] < 0.2 && was >= 0.2) sound.dribble(0.6);
      }
      ball.position.set(...at);
    }
  }

  function flyBall(dt) {
    const b = S.flight;
    S.acc += dt;
    const opts = { gravity: court.gravity, soft: me().entry.touch };
    while (S.acc >= STEP && !b.done) {
      S.acc -= STEP;
      stepBall(b, STEP, opts);
      if (b.rim > S.lastRim) { sound.clank(Math.min(1, Math.hypot(...b.v) / 6)); S.lastRim = b.rim; }
      if (b.glass > S.lastGlass) { sound.glass(); S.lastGlass = b.glass; }
      if (b.bounces > S.lastBounce) { sound.dribble(Math.min(1, Math.abs(b.v[1]) / 5)); S.lastBounce = b.bounces; }
      if (b.made && !S.netDone) { S.netDone = true; sound.swish(); arena.net.swish(b.rim || b.glass ? 0.6 : 1); }
    }
    // The ball drawn from the hands at first, easing on to where it really is.
    S.offsetT += dt;
    const k = Math.max(0, 1 - S.offsetT / 0.14);
    ball.position.set(b.p[0] + S.offset[0] * k, b.p[1] + S.offset[1] * k, b.p[2] + S.offset[2] * k);
    const v = Math.hypot(b.v[0], b.v[2]);
    ball.rotation.x -= (v + 3) * dt * 2.2;
    // Settled, or it's in and has dropped through: on to what it means.
    const gone = b.made ? b.t - b.madeAt > 0.75 : b.bounces >= 1 || (b.touched && b.v[1] < 0 && b.p[1] < 1.6);
    if (b.done || gone || b.t > (court.gravity < 5 ? 9 : 5)) { S.netDone = false; finish(); }
  }

  function update(dt) {
    S.time += dt;
    arena.update(dt);
    const presses = input.take();
    const pl = S.shooter ? me() : null;

    if (S.phase === 'intro') {
      if ((S.wait += dt) > 0.4) { ball.position.set(0, 0.6, 6); beginTurn(); }
    } else if (S.phase === 'position') {
      const human = isHuman(S.shooter), setting = game.state.phase === 'set';
      const arrived = walk(pl, dt);
      if (human && setting) {
        steer(pl, dt);
        for (const p of presses) {
          if (p === 'call') { S.call = CALLS[(CALLS.indexOf(S.call) + 1) % CALLS.length]; sound.call(); hud.call({ call: S.call, editable: true, human: true }); }
          if (p.startsWith?.('call') && p.length === 5) { const c = CALLS[Number(p[4]) - 1]; if (c) { S.call = c; sound.call(); hud.call({ call: S.call, editable: true, human: true }); } }
        }
        hud.spot(spotName(pl.x, pl.z), distance(pl.x, pl.z));
      } else if (setting) hud.spot(null);
      else hud.spot(null);
      if (!S.pass) pl.play(pl.speed > 0.05 ? 'dribble' : 'hold');
      if (pl.speed < 0.05 && !pl.goal) pl.face(RIM.x, RIM.z, dt, 8);
      const ready = arrived && !pl.goal && !S.pass;
      if (ready && human && (held('shoot') && !S.wasHeld)) startCharge();
      if (ready && !human) { S.wait += dt; if (S.wait > 0.65) { S.wait = 0; startCharge(); } } else if (!ready) S.wait = 0;
    } else if (S.phase === 'charge') {
      S.charge += dt;
      S.p = meterAt(S.charge, S.call, S.rush);
      const clip = S.call === 'granny' ? 'granny' : S.call === 'blind' ? 'blind' : 'shoot';
      pl.play(clip, 0);
      pl.t = Math.min(clip === 'granny' ? 0.35 : 0.3, S.charge * 0.6);
      pl.face(RIM.x, RIM.z, dt, 10);
      hud.meter({ p: S.p, sweet: S.prep.sweet, green: S.green, hidden: S.call === 'blind', pressure: S.rush > 1 });
      if (S.call !== 'blind') sound.meter(S.p);
      if (isHuman(S.shooter) ? !held('shoot') : S.charge >= S.cpuAt) letGo();
    } else if (S.phase === 'shoot') {
      pl.t += dt / 0.7;
      if (pl.t >= RELEASE[pl.clip]) launch();
    } else if (S.phase === 'flight') {
      pl.t = Math.min(1, pl.t + dt / 0.7);
      flyBall(dt);
    } else if (S.phase === 'result') {
      // The ball rolls on a while.
      if (S.flight && !S.flight.done) {
        S.acc += dt;
        while (S.acc >= STEP && !S.flight.done) { S.acc -= STEP; stepBall(S.flight, STEP, { gravity: court.gravity }); if (S.flight.bounces > S.lastBounce) { sound.dribble(Math.min(1, Math.abs(S.flight.v[1]) / 5)); S.lastBounce = S.flight.bounces; } }
        ball.position.set(...S.flight.p);
      }
      S.wait -= dt;
      if (S.wait <= 0) {
        if (S.over) { S.phase = 'over'; done({ winner: S.winner, letters: { ...game.state.letters }, word: game.state.word, order: ids, out: [...game.state.out] }); }
        else beginTurn();
      }
    }
    S.wasHeld = held('shoot');

    // Everyone else: to the bench, then watching.
    for (const other of Object.values(players)) {
      if (S.over) other.play(other.id === S.winner ? 'cheer' : 'groan');
      if (other === pl) {
        if (S.phase === 'position' || S.phase === 'result' || S.phase === 'over') other.t += dt;
        other.update(dt);
        continue;
      }
      if (!S.over) {
        const moving = !walk(other, dt);
        if (moving) other.play('walk');
        else {
          other.play(game.state.out.includes(other.id) ? 'shrug' : 'idle');
          if (pl) other.face(pl.x, pl.z, dt, 3);
        }
      }
      other.t += dt;
      other.update(dt);
    }
    if (S.phase !== 'flight' && S.phase !== 'result' && pl) holdBall(dt);
    ballShadow.position.set(ball.position.x, 0.013, ball.position.z);
    ballShadow.material.opacity = Math.max(0.08, 0.4 - ball.position.y * 0.08);
    ring.rotation.z += dt;
    camera(dt);
  }

  return {
    get state() { return S; },
    game, players, shots,
    update,
    dispose() {
      sound.meter(null);
      arena.dispose();
      for (const p of Object.values(players)) p.dispose();
      stage.scene.remove(ball, ballShadow, ring);
    },
  };
}

