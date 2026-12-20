import { createModel } from 'madness-engine/models/model';
import { DETAIL, PEOPLE, WORLD } from '../cast/index.js';
import { ballAt } from '../cast/moves.js';
import { blob } from './arena.js';

/**
 * One of the cast on the court: their model, stood `WORLD` times the size
 * it was sculpted at, where they are (`x`, `z`, on the floor), which way they
 * face (`yaw`, 0 facing +z), what they're doing (`clip` at `t`), and where
 * the ball is when it's in their hands.
 */
export function createPlayer(GFX, stage, id, { seed = 0 } = {}) {
  const def = PEOPLE[id];
  const model = createModel(GFX, def, { detail: DETAIL });
  model.group.scale.setScalar(WORLD);
  const body = new GFX.Group();
  body.add(model.group);
  const shadow = blob(GFX, 0.42, 0.3);
  stage.scene.add(body, shadow);
  const to = (p) => (def.warp ? def.warp.to(p) : p);
  const size = WORLD * (def.scale ?? 1);

  const me = {
    id, def, model, body,
    x: 0, z: 0, yaw: 0, clip: 'idle', t: 0, time: seed * 3.1, seed, speed: 0,
    /** Starts `clip` from `t`. */
    play(clip, t = 0) { if (me.clip !== clip) { me.clip = clip; me.t = t; } },
    /** Poses them and puts them where they are. */
    update(dt) {
      me.time += dt;
      body.position.set(me.x, 0, me.z);
      body.rotation.y = me.yaw;
      shadow.position.set(me.x, 0.012, me.z);
      model.pose({ clip: me.clip, t: me.t, time: me.time, seed: me.seed, speed: me.speed });
    },
    /** Where the ball is in their hands, in the world, or null if it isn't. */
    ball() {
      const b = ballAt({ clip: me.clip, t: me.t, time: me.time, seed: me.seed });
      if (!b) return null;
      const q = model.skeleton.point(b.bone, to(b.at));
      const x = q[0] * size, y = q[1] * size, z = q[2] * size;
      const c = Math.cos(me.yaw), s = Math.sin(me.yaw);
      return [me.x + x * c + z * s, y, me.z - x * s + z * c];
    },
    /** Turned to face (x, z), at most `rate` radians a second (or at once). */
    face(x, z, dt = 0, rate = Infinity) {
      const want = Math.atan2(x - me.x, z - me.z);
      let d = (want - me.yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      const step = rate === Infinity ? d : Math.max(-rate * dt, Math.min(rate * dt, d));
      me.yaw += step;
      return Math.abs(d - step) < 0.05;
    },
    dispose() { stage.scene.remove(body, shadow); },
  };
  return me;
}
