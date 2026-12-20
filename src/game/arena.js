import { BALL_R, BOARD, LINES, RIM } from './court.js';

/**
 * The court stood up in the stage: the floor with its lines painted on, the
 * hoop (pole, glass, the box on it, the rim and a net that swishes), the ball,
 * and what stands round the court where it is (a rooftop's walls and water
 * tower, the server room's racks, the rocks and the habitat on Mars).
 */

const canvas = (w, h, paint) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  return c;
};

let seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// The floor's canvas covers this much of the court, in meters.
const FLOOR = { x0: -9.5, x1: 9.5, z0: -3, z1: 14 };

/** The floor, painted: the ground, the lane, the arc, the lines. */
function paintFloor(f) {
  const px = 64, W = (FLOOR.x1 - FLOOR.x0) * px, H = (FLOOR.z1 - FLOOR.z0) * px;
  return canvas(W, H, (g) => {
    seed = 5;
    const X = (x) => (x - FLOOR.x0) * px, Z = (z) => (z - FLOOR.z0) * px;
    g.fillStyle = f.apron; g.fillRect(0, 0, W, H);
    g.fillStyle = f.ground; g.fillRect(X(LINES.x0), Z(LINES.z0), (LINES.x1 - LINES.x0) * px, (LINES.z1 - LINES.z0) * px);
    // The grain of the surface.
    const n = f.grain === 'polished' ? 900 : 9000;
    for (let i = 0; i < n; i++) {
      const v = rnd();
      g.fillStyle = f.grain === 'dust' ? `rgba(${v < 0.5 ? '60,20,10' : '255,220,190'},${0.05 + rnd() * 0.08})` : f.grain === 'polished' ? `rgba(120,200,255,${0.02 + rnd() * 0.04})` : `rgba(${v < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + rnd() * 0.05})`;
      const s = f.grain === 'polished' ? 6 + rnd() * 30 : 1 + rnd() * 3;
      g.fillRect(rnd() * W, rnd() * H, s, f.grain === 'polished' ? 1 : s);
    }
    if (f.grain === 'polished') {
      // Tiles, like a raised floor.
      g.strokeStyle = 'rgba(160,200,255,0.12)'; g.lineWidth = 2;
      for (let x = Math.ceil(FLOOR.x0 / 0.6) * 0.6; x < FLOOR.x1; x += 0.6) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); }
      for (let z = Math.ceil(FLOOR.z0 / 0.6) * 0.6; z < FLOOR.z1; z += 0.6) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(W, Z(z)); g.stroke(); }
    }
    // The lane, painted in.
    g.fillStyle = f.key;
    g.fillRect(X(-LINES.lane), Z(LINES.z0), LINES.lane * 2 * px, (LINES.ft - LINES.z0) * px);
    // The lines.
    g.strokeStyle = f.line; g.lineWidth = 0.06 * px; g.lineCap = 'butt';
    if (f.grain === 'polished') { g.shadowColor = f.line; g.shadowBlur = 14; }
    g.strokeRect(X(LINES.x0), Z(LINES.z0), (LINES.x1 - LINES.x0) * px, (LINES.z1 - LINES.z0) * px);
    g.strokeRect(X(-LINES.lane), Z(LINES.z0), LINES.lane * 2 * px, (LINES.ft - LINES.z0) * px);
    // The free throw circle; the half nearest the hoop dashed.
    g.beginPath(); g.arc(X(0), Z(LINES.ft), LINES.ftCircle * px, 0, Math.PI); g.stroke();
    g.setLineDash([0.4 * px, 0.35 * px]);
    g.beginPath(); g.arc(X(0), Z(LINES.ft), LINES.ftCircle * px, Math.PI, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    // The three-point line: straight up the corners, then the arc round the rim.
    const a = Math.asin(LINES.corner / LINES.three);
    const zc = RIM.z + Math.cos(a) * LINES.three;
    g.beginPath();
    g.moveTo(X(-LINES.corner), Z(LINES.z0)); g.lineTo(X(-LINES.corner), Z(zc));
    g.arc(X(RIM.x), Z(RIM.z), LINES.three * px, Math.PI / 2 + a, Math.PI / 2 - a, true);
    g.lineTo(X(LINES.corner), Z(LINES.z0));
    g.stroke();
    // The little arc under the rim, and the center circle at half court.
    g.beginPath(); g.arc(X(RIM.x), Z(RIM.z), 1.25 * px, 0, Math.PI); g.stroke();
    g.beginPath(); g.arc(X(0), Z(LINES.z1), 1.8 * px, Math.PI, Math.PI * 2); g.stroke();
    g.shadowBlur = 0;
    // HORSE at half court, big.
    g.save();
    g.translate(X(0), Z(LINES.z1 - 0.9));
    g.fillStyle = f.line; g.globalAlpha = 0.85;
    g.font = `900 ${1.1 * px}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('H O R S E', 0, 0);
    g.restore();
  });
}

/** The ball: orange, pebbled, with the black seams. */
function paintBall() {
  return canvas(512, 256, (g, w, h) => {
    seed = 11;
    g.fillStyle = '#d8661e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '90,30,0' : '255,170,110'},${0.12 + rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    g.strokeStyle = '#1a1008'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    for (const x of [0, w / 2]) { g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + 1, h); g.stroke(); }
    // The two curved seams.
    for (const c of [w / 4, (3 * w) / 4]) {
      g.beginPath();
      for (let y = 0; y <= h; y += 4) { const x = c + Math.sin((y / h) * Math.PI) * w * 0.11 * (c < w / 2 ? 1 : -1); y ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  });
}

/** The glass's markings: the white edge and the box over the rim. */
function paintGlass() {
  const px = 220, W = (BOARD.x1 - BOARD.x0) * px, H = (BOARD.y1 - BOARD.y0) * px;
  return canvas(Math.round(W), Math.round(H), (g) => {
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#ffffff'; g.lineWidth = 0.05 * px;
    g.strokeRect(0.025 * px, 0.025 * px, W - 0.05 * px, H - 0.05 * px);
    const bw = 0.59 * px, bh = 0.45 * px, bottom = (BOARD.y1 - RIM.y - 0.02) * px;
    g.strokeRect(W / 2 - bw / 2, bottom - bh, bw, bh);
  });
}

const mats = new Map();
function texMat(GFX, key, paint, o = {}) {
  if (!mats.has(key)) {
    const tex = new GFX.CanvasTexture(paint());
    tex.colorSpace = GFX.SRGBColorSpace;
    tex.anisotropy = 8;
    mats.set(key, new GFX.MeshStandardMaterial({ map: tex, ...o }));
  }
  return mats.get(key);
}

const std = (GFX, color, o = {}) => new GFX.MeshStandardMaterial({ color: new GFX.Color(color), roughness: 0.7, ...o });
const glow = (GFX, color, k = 1.6) => new GFX.MeshStandardMaterial({ color: new GFX.Color(color), emissive: new GFX.Color(color), emissiveIntensity: k });

function box(GFX, [w, h, d], [x, y, z], mat) {
  const m = new GFX.Mesh(new GFX.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** The net: twelve cords from the rim down to a narrower ring, crossing on the way. Returns it and how to make it swish. */
function net(GFX) {
  const N = 12, ROWS = 5, top = RIM.r, low = RIM.r * 0.62, drop = 0.42;
  const pts = [];
  const at = (i, row, s = 1) => {
    const k = row / ROWS, r = top + (low - top) * k, a = ((i + row * 0.5) / N) * Math.PI * 2;
    return [RIM.x + Math.cos(a) * r, RIM.y - drop * k * s, RIM.z + Math.sin(a) * r];
  };
  const build = (s, sway) => {
    pts.length = 0;
    for (let row = 0; row < ROWS; row++) {
      for (let i = 0; i < N; i++) {
        const a = at(i, row, s), b = at(i, row + 1, s), c = at(i + 1, row + 1, s);
        const w = sway * Math.sin(row * 1.3) * 0.03;
        pts.push(a[0], a[1], a[2] + w * row, b[0], b[1], b[2] + w * (row + 1), a[0], a[1], a[2] + w * row, c[0], c[1], c[2] + w * (row + 1));
      }
    }
    return new Float32Array(pts);
  };
  const geo = new GFX.BufferGeometry();
  const attr = new GFX.BufferAttribute(build(1, 0), 3);
  geo.setAttribute('position', attr);
  const lines = new GFX.LineSegments(geo, new GFX.LineBasicMaterial({ color: new GFX.Color('#f4f4f0') }));
  let t = 9;
  return {
    mesh: lines,
    swish(k = 1) { t = 0; this.k = k; },
    k: 1,
    update(dt) {
      if (t > 1.2) return;
      t += dt;
      const e = Math.exp(-t * 4);
      const s = 1 + 0.35 * this.k * Math.sin(t * 14) * e;
      attr.array.set(build(s, this.k * Math.sin(t * 18) * e));
      attr.needsUpdate = true;
    },
  };
}

/** The hoop: the pole and its pad, the arm, the glass, the rim and the net. */
function hoop(GFX, court) {
  const g = new GFX.Group();
  const steel = std(GFX, court.id === 'servers' ? '#2a3448' : '#3a3e46', { metalness: 0.6, roughness: 0.35 });
  const pole = new GFX.Mesh(new GFX.CylinderGeometry(0.11, 0.13, 3.6, 16), steel);
  pole.position.set(0, 1.8, -1.55);
  pole.castShadow = true;
  const pad = new GFX.Mesh(new GFX.BoxGeometry(0.36, 1.9, 0.36), std(GFX, court.floor.key, { roughness: 0.9 }));
  pad.position.set(0, 0.95, -1.55);
  const arm = box(GFX, [0.12, 0.12, 1.5], [0, 3.35, -0.8], steel);
  const brace = box(GFX, [0.08, 0.08, 1.2], [0, 2.95, -0.9], steel);
  brace.rotation.x = -0.35;
  // The glass, see-through, its markings painted on its face.
  const glass = new GFX.Mesh(new GFX.BoxGeometry(BOARD.x1 - BOARD.x0, BOARD.y1 - BOARD.y0, BOARD.z1 - BOARD.z0),
    new GFX.MeshPhysicalMaterial({ color: new GFX.Color('#d8f0ff'), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }));
  glass.position.set(0, (BOARD.y0 + BOARD.y1) / 2, (BOARD.z0 + BOARD.z1) / 2);
  const marks = new GFX.Mesh(new GFX.PlaneGeometry(BOARD.x1 - BOARD.x0, BOARD.y1 - BOARD.y0),
    new GFX.MeshBasicMaterial({ map: new GFX.CanvasTexture(paintGlass()), transparent: true, depthWrite: false }));
  marks.material.map.colorSpace = GFX.SRGBColorSpace;
  marks.position.set(0, (BOARD.y0 + BOARD.y1) / 2, 0.003);
  const frame = std(GFX, '#e8e8e4', { metalness: 0.4, roughness: 0.3 });
  const fx = (BOARD.x1 - BOARD.x0) / 2 + 0.02, fy0 = BOARD.y0, fy1 = BOARD.y1;
  const edges = [
    box(GFX, [0.04, fy1 - fy0, 0.06], [-fx, (fy0 + fy1) / 2, -0.025], frame),
    box(GFX, [0.04, fy1 - fy0, 0.06], [fx, (fy0 + fy1) / 2, -0.025], frame),
    box(GFX, [fx * 2 + 0.04, 0.04, 0.06], [0, fy1, -0.025], frame),
    box(GFX, [fx * 2 + 0.04, 0.04, 0.06], [0, fy0, -0.025], frame),
  ];
  const rimMat = std(GFX, '#e8521a', { metalness: 0.5, roughness: 0.35 });
  const rim = new GFX.Mesh(new GFX.TorusGeometry(RIM.r, RIM.tube * 1.5, 10, 40), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(RIM.x, RIM.y, RIM.z);
  rim.castShadow = true;
  const bracket = box(GFX, [0.16, 0.05, RIM.z - RIM.r], [0, RIM.y - 0.03, (RIM.z - RIM.r) / 2], rimMat);
  const n = net(GFX);
  g.add(pad, pole, arm, brace, glass, marks, ...edges, rim, bracket, n.mesh);
  return { group: g, net: n };
}

/** Round the court, by where it is. */
function dressing(GFX, court) {
  const g = new GFX.Group();
  seed = 17;
  if (court.dressing === 'rooftop') {
    const wall = std(GFX, '#c8b8a0', { roughness: 0.9 });
    g.add(box(GFX, [22, 1.1, 0.3], [0, 0.55, -4.2], wall), box(GFX, [0.3, 1.1, 22], [-10.6, 0.55, 6], wall), box(GFX, [0.3, 1.1, 22], [10.6, 0.55, 6], wall));
    // A chain-link fence behind the hoop, to stop the ball going over.
    const fence = new GFX.Mesh(new GFX.PlaneGeometry(14, 3.4), new GFX.MeshBasicMaterial({ color: new GFX.Color('#c8ccd4'), transparent: true, opacity: 0.18, side: GFX.DoubleSide, depthWrite: false }));
    fence.position.set(0, 2.8, -3.9);
    g.add(fence);
    for (const x of [-7, -3.5, 0, 3.5, 7]) g.add(box(GFX, [0.07, 3.6, 0.07], [x, 2.9, -3.9], std(GFX, '#9aa0a8', { metalness: 0.6 })));
    // A water tower, and the roof's air handlers.
    const tank = new GFX.Mesh(new GFX.CylinderGeometry(1.4, 1.4, 2.6, 20), std(GFX, '#8a6a4a', { roughness: 0.95 }));
    tank.position.set(-8.6, 4.6, -6);
    const cap = new GFX.Mesh(new GFX.ConeGeometry(1.55, 1, 20), std(GFX, '#5a4a3a'));
    cap.position.set(-8.6, 6.4, -6);
    for (const [x, z] of [[-9.6, -7], [-7.6, -7], [-9.6, -5], [-7.6, -5]]) g.add(box(GFX, [0.12, 3.3, 0.12], [x, 1.65, z], std(GFX, '#3a3a3a')));
    g.add(tank, cap);
    for (const [x, z] of [[8.2, -2.5], [8.2, 13], [-8.6, 13]]) {
      g.add(box(GFX, [1.6, 1, 1.2], [x, 0.5, z], std(GFX, '#b8bcc4', { metalness: 0.4, roughness: 0.4 })));
    }
    // The Grand Prix banners, left up on the wall.
    const flags = ['#d97757', '#76b900', '#2f6fe0', '#ea4335', '#7b4ae0', '#00a4ef'];
    flags.forEach((c, i) => g.add(box(GFX, [1.6, 0.8, 0.04], [-8 + i * 3.2, 1.7, -4.05], std(GFX, c, { roughness: 0.9 }))));
    // The rest of the roof, far out.
    const roof = new GFX.Mesh(new GFX.PlaneGeometry(80, 80), std(GFX, '#8c9096', { roughness: 1 }));
    roof.rotation.x = -Math.PI / 2; roof.position.y = -0.02; roof.receiveShadow = true;
    g.add(roof);
  } else if (court.dressing === 'servers') {
    const rackMat = texMat(GFX, 'rack', () => canvas(128, 256, (c, w, h) => {
      c.fillStyle = '#10141c'; c.fillRect(0, 0, w, h);
      for (let y = 6; y < h; y += 16) {
        c.fillStyle = '#1e2634'; c.fillRect(6, y, w - 12, 12);
        for (let x = 12; x < w - 12; x += 10) { c.fillStyle = rnd() < 0.7 ? '#2ad0ff' : rnd() < 0.5 ? '#3aff9a' : '#ffb03a'; c.fillRect(x, y + 4, 3, 3); }
      }
    }), { roughness: 0.4, metalness: 0.3, emissive: new GFX.Color('#ffffff'), emissiveIntensity: 0 });
    rackMat.emissiveMap = rackMat.map; rackMat.emissiveIntensity = 0.9;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const r = box(GFX, [0.9, 2.2, 1.1], [side * 10.4, 1.1, -3 + i * 1.6], rackMat);
        g.add(r);
      }
    }
    for (let i = 0; i < 12; i++) g.add(box(GFX, [1.1, 2.2, 0.9], [-9 + i * 1.6, 1.1, -4.2], rackMat));
    // A cooling unit the hoop is bolted to, and strip lights overhead.
    g.add(box(GFX, [2.2, 2.6, 1.2], [0, 1.3, -2.4], std(GFX, '#c8d0dc', { metalness: 0.5, roughness: 0.3 })));
    for (let z = -2; z < 14; z += 4) g.add(box(GFX, [14, 0.06, 0.18], [0, 6.2, z], glow(GFX, '#cfeaff', 2.2)));
    const floor = new GFX.Mesh(new GFX.PlaneGeometry(80, 80), std(GFX, '#0e121a', { roughness: 0.25, metalness: 0.3 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = true;
    g.add(floor);
  } else if (court.dressing === 'mars') {
    const rock = std(GFX, '#8a3a1e', { flatShading: true, roughness: 1 });
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, d = 13 + rnd() * 26, r = 0.4 + rnd() * 1.6;
      const m = new GFX.Mesh(new GFX.IcosahedronGeometry(r, 0), rock);
      m.position.set(Math.cos(a) * d, r * 0.35, 5 + Math.sin(a) * d);
      m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      m.castShadow = true;
      g.add(m);
    }
    // The habitat: a dome and its airlock.
    const dome = new GFX.Mesh(new GFX.SphereGeometry(4, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new GFX.MeshPhysicalMaterial({ color: new GFX.Color('#e8eef4'), roughness: 0.2, metalness: 0.1, clearcoat: 1 }));
    dome.position.set(-13, 0, -6);
    g.add(dome, box(GFX, [2, 2, 3], [-9.6, 1, -4.2], std(GFX, '#d8dce4', { metalness: 0.3 })));
    // A rover parked by the court.
    g.add(box(GFX, [2.2, 0.7, 1.4], [10.5, 0.85, 2], std(GFX, '#e8e8e4', { metalness: 0.4 })));
    for (const [x, z] of [[9.7, 1.3], [11.3, 1.3], [9.7, 2.7], [11.3, 2.7]]) {
      const w = new GFX.Mesh(new GFX.CylinderGeometry(0.35, 0.35, 0.25, 14), std(GFX, '#2a2a2e'));
      w.rotation.x = Math.PI / 2; w.position.set(x, 0.35, z);
      g.add(w);
    }
    const ground = new GFX.Mesh(new GFX.PlaneGeometry(160, 160), std(GFX, '#a8502a', { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;
    g.add(ground);
  }
  return g;
}

/** A shadow under something round: a soft dark disc on the floor. */
export function blob(GFX, r = 0.3, k = 0.32) {
  const m = new GFX.Mesh(new GFX.CircleGeometry(r, 24), new GFX.MeshBasicMaterial({ color: new GFX.Color('#000000'), transparent: true, opacity: k, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  return m;
}

/** The ball, as drawn. */
export function ballMesh(GFX) {
  const m = new GFX.Mesh(new GFX.SphereGeometry(BALL_R, 32, 20), texMat(GFX, 'ball', paintBall, { roughness: 0.7 }));
  m.castShadow = true;
  return m;
}

/** Stands `court` up in `stage`. */
export function buildArena(GFX, stage, court) {
  const group = new GFX.Group();
  const floorTex = new GFX.CanvasTexture(paintFloor(court.floor));
  floorTex.colorSpace = GFX.SRGBColorSpace;
  floorTex.anisotropy = 8;
  const floor = new GFX.Mesh(new GFX.PlaneGeometry(FLOOR.x1 - FLOOR.x0, FLOOR.z1 - FLOOR.z0),
    new GFX.MeshStandardMaterial({ map: floorTex, roughness: court.floor.grain === 'polished' ? 0.3 : 0.85, metalness: court.floor.grain === 'polished' ? 0.2 : 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((FLOOR.x0 + FLOOR.x1) / 2, 0, (FLOOR.z0 + FLOOR.z1) / 2);
  floor.receiveShadow = true;
  const h = hoop(GFX, court);
  group.add(floor, h.group, dressing(GFX, court));
  stage.scene.add(group);
  stage.setMood(court.mood);
  return {
    group, net: h.net,
    update(dt) { h.net.update(dt); },
    dispose() { stage.scene.remove(group); },
  };
}
