// The Lark's cockpit: a one-person cabin under the bubble canopy. The hull is opened under the glass, a lined tub sits
// inside it, and in the tub: a reclined seat with a five-point harness, a curved main panel under a glare shield, a
// head-up display, two side controllers (left: translation, right: rotation, as on real spacecraft), the suit's hoses
// to the ship's life support, bottles and stowage behind the seat, and warm cabin lamps.
// Ship frame: x forward, y up, z to starboard. Metres.
import { LAB } from './w3d.js';
import { sm, PARTS } from './ships2.js';
import { astronaut, tube, put, frameQ, cylAt, boxAt, ringAt, pose } from './crew.js';
const { THREE, chamfer } = LAB;
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const D = THREE.DoubleSide;

const M = {};
function mats() {
  if (M.wall) return M;
  M.wall = sm(0xc9c6bf, { grime: 0, r: 0.7, m: 0.05, side: D });
  M.wall2 = sm(0xa9a7a1, { grime: 0, r: 0.75, m: 0.05, side: D });
  M.floor = sm(0x2e3034, { grime: 0, r: 0.8, m: 0.2, side: D });
  M.trim = sm(0x232427, { grime: 0, r: 0.6, m: 0.35, side: D });
  M.panel = sm(0x1f2124, { grime: 0, r: 0.55, m: 0.3, side: D });
  M.panel2 = sm(0x2b2e32, { grime: 0, r: 0.6, m: 0.25, side: D });
  M.rub = sm(0x161718, { grime: 0, r: 0.95, m: 0, side: D }); M.rub.envMapIntensity = 0.2;
  M.alu = sm(0xb3b6b9, { grime: 0, r: 0.32, m: 0.85 });
  M.cush = sm(0xc8642f, { grime: 0, r: 0.85, m: 0, side: D });
  M.cush2 = sm(0x8d4a27, { grime: 0, r: 0.85, m: 0, side: D });
  M.strap = sm(0xd8762e, { grime: 0, r: 0.8, m: 0 });
  M.hose = sm(0x3d4045, { grime: 0, r: 0.6, m: 0.1 });
  M.red = sm(0xb3302a, { grime: 0, r: 0.45, m: 0.2 });
  M.redLit = sm(0x5a1210, { grime: 0, r: 0.4, m: 0, e: 0x6a120c, ei: 0.5 });
  M.bag = sm(0xe4e1d8, { grime: 0, r: 0.9, m: 0 });
  M.o2 = sm(0x3f7d4f, { grime: 0, r: 0.45, m: 0.3 });
  M.n2 = sm(0x55595e, { grime: 0, r: 0.45, m: 0.3 });
  M.amber = sm(0x3a2a10, { grime: 0, e: 0xffb45a, ei: 1.0 }); M.amber.userData.noInk = true;
  M.cyan = sm(0x0a2026, { grime: 0, e: 0x7ff3ff, ei: 0.8 }); M.cyan.userData.noInk = true;
  M.green = sm(0x0a2014, { grime: 0, e: 0x7cf0b4, ei: 0.8 }); M.green.userData.noInk = true;
  M.lamp = sm(0xfff2dc, { grime: 0, e: 0xffe2b8, ei: 1.1 }); M.lamp.userData.noInk = true;
  M.lampDim = sm(0x2c2822, { grime: 0, e: 0xffd2a0, ei: 0.12 }); M.lampDim.userData.noInk = true;
  // the glare shield's top is flocked matte black, as in real cockpits, so it can't reflect in the canopy
  M.flock = sm(0x0b0b0c, { grime: 0, r: 1, m: 0 }); M.flock.envMapIntensity = 0.05;
  M.glass = sm(0x0c1016, { grime: 0, r: 0.04, m: 0 }); M.glass.userData.glass = true;
  return M;
}
const ink = (o, on = false) => { o.userData.noInk = !on; return o; };
const mput = (g, geo, m, x, y, z, ink0 = false) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.userData.noInk = !ink0; g.add(o); return o; };

// ---------- the hull opening, the tub and the coaming ----------
// a grid on the hull between two angle curves along x, lifted by off along the surface normal
function strip(B, x0, x1, tA, tB, off, m, nu = 36, nv = 28) {
  const pos = [], idx = [];
  for (let i = 0; i <= nu; i++) { const x = x0 + (x1 - x0) * i / nu, u = B.u(x), a = tA(x), b = tB(x);
    for (let j = 0; j <= nv; j++) { const t = a + (b - a) * j / nv, p = B.P(u, t).addScaledVector(B.N(u, t), off); pos.push(p.x, p.y, p.z); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, e = c + 1; idx.push(a, c, b, b, c, e); }
  const uv = []; for (let i = 0; i <= nu; i++) { const x = x0 + (x1 - x0) * i / nu, a = tA(x), b = tB(x); for (let j = 0; j <= nv; j++) uv.push(x * 2, (a + (b - a) * j / nv) * 1.8); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, m); return me;
}
// a flat wall closing the tub's section at x, between the angles a and b the long way round, plus the chord at the top
function endWall(B, x, a, b, off, m) {
  const u = B.u(x), pts = []; for (let j = 0; j <= 40; j++) { const t = a + (b - a) * j / 40; pts.push(B.P(u, t).addScaledVector(B.N(u, t), off)); }
  const c = pts.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / pts.length), pos = [c.x, c.y, c.z], idx = [];
  pts.forEach(p => pos.push(p.x, p.y, p.z)); for (let j = 1; j < pts.length; j++) idx.push(0, j, j + 1); idx.push(0, pts.length, 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, m);
}

// ---------- screens ----------
function screenTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#03101a'; x.fillRect(0, 0, w, h); draw(x, w, h);
  // scanlines and a soft vignette, as on a real backlit panel
  x.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
  const gr = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.9); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const CY = '#7ff3ff', CY2 = 'rgba(127,243,255,0.35)', AM = '#ffb45a', GR = '#7cf0b4', MONO = '"DejaVu Sans Mono", monospace';
function head(x, w, t, sub) { x.fillStyle = CY; x.font = `600 26px ${MONO}`; x.fillText(t, 18, 36); if (sub) { x.fillStyle = CY2; x.textAlign = 'right'; x.fillText(sub, w - 18, 36); x.textAlign = 'left'; } x.fillStyle = CY2; x.fillRect(18, 48, w - 36, 2); }
const SCREENS = {
  orbit: (x, w, h) => {
    head(x, w, 'ORBIT', 'EARTH');
    const cx = w * 0.36, cy = h * 0.58, R = 70;
    x.strokeStyle = CY2; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, 118, 92, -0.25, 0, TAU); x.stroke();
    x.fillStyle = 'rgba(127,243,255,0.18)'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); x.strokeStyle = CY; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke();
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip(); x.strokeStyle = CY2; for (let k = -2; k <= 2; k++) { x.beginPath(); x.ellipse(cx, cy, R, Math.abs(k) * 24 + 4, 0, 0, TAU); x.stroke(); } x.restore();
    const a = -0.9, sx = cx + 118 * Math.cos(a) * Math.cos(-0.25) - 92 * Math.sin(a) * Math.sin(-0.25), sy = cy + 118 * Math.cos(a) * Math.sin(-0.25) + 92 * Math.sin(a) * Math.cos(-0.25);
    x.fillStyle = AM; x.beginPath(); x.arc(sx, sy, 7, 0, TAU); x.fill();
    x.font = `500 22px ${MONO}`; const L = [['ALT', '412 km'], ['V', '7.66 km/s'], ['T', '92 min'], ['AP', '418 km'], ['PE', '406 km']];
    L.forEach(([k, v], i) => { x.fillStyle = CY2; x.fillText(k, w * 0.64, 96 + i * 36); x.fillStyle = CY; x.textAlign = 'right'; x.fillText(v, w - 18, 96 + i * 36); x.textAlign = 'left'; });
  },
  sys: (x, w, h) => {
    head(x, w, 'SYSTEMS', 'NOMINAL');
    const L = [['PROP', 0.78, '78 %'], ['POWER', 0.92, '92 %'], ['O2', 0.96, '96 %'], ['CO2', 0.12, '0.4 kPa'], ['CABIN', 1, '101 kPa'], ['TEMP', 0.55, '21 °C']];
    x.font = `500 21px ${MONO}`;
    L.forEach(([k, f, v], i) => { const y = 84 + i * 34; x.fillStyle = CY2; x.fillText(k, 18, y + 7); x.strokeStyle = CY2; x.lineWidth = 1.5; x.strokeRect(110, y - 9, 190, 18);
      for (let s = 0; s < 19; s++) if (s / 19 < f) { x.fillStyle = k === 'CO2' ? GR : CY; x.fillRect(113 + s * 10, y - 6, 7, 12); }
      x.fillStyle = CY; x.textAlign = 'right'; x.fillText(v, w - 18, y + 7); x.textAlign = 'left'; });
  },
  nav: (x, w, h) => {
    head(x, w, 'NAV', 'NEXT BURN');
    x.font = `600 44px ${MONO}`; x.fillStyle = AM; x.fillText('T−02:14', 18, 118);
    x.font = `500 22px ${MONO}`; const L = [['TARGET', 'MARS'], ['Δv', '3.61 km/s'], ['TRIP', '259 d']];
    L.forEach(([k, v], i) => { x.fillStyle = CY2; x.fillText(k, 18, 168 + i * 32); x.fillStyle = CY; x.textAlign = 'right'; x.fillText(v, w - 18, 168 + i * 32); x.textAlign = 'left'; });
  },
  radio: (x, w, h) => { x.font = `600 30px ${MONO}`; x.fillStyle = CY2; x.fillText('RADIO', 16, 44); x.fillStyle = CY; x.fillText('DRIFT  ▸  Low Orbit', 150, 44); },
  att: (x, w, h) => { x.font = `600 24px ${MONO}`; x.fillStyle = CY; x.fillText('ATT', 16, 34); x.fillStyle = CY2; x.textAlign = 'right'; x.fillText('R 000  P 012  Y 358', w - 16, 34); x.textAlign = 'left'; },
};
function screen(g, kind, w, h, px, pos, q) {
  const tex = screenTex(px, Math.round(px * h / w), SCREENS[kind]);
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, color: 0x1a1a1a, emissive: 0xffffff, emissiveIntensity: 0.95, roughness: 0.85, metalness: 0, envMapIntensity: 0.15, polygonOffset: true, polygonOffsetFactor: -2 });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.copy(pos); o.quaternion.copy(q); o.userData.decal = true; g.add(o); return o;
}
// the attitude ball: an 8-ball in a bezel, sky above and ground below, as in every crewed cockpit since Gemini
function attBall(g, pos, q, r) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#c9ccd0'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#2a2d31'; x.fillRect(0, 128, 512, 128); x.fillStyle = '#e0592f'; x.fillRect(0, 125, 512, 6);
  x.strokeStyle = 'rgba(20,20,20,0.6)'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(i * 512 / 12, 0); x.lineTo(i * 512 / 12, 256); x.stroke(); }
  x.strokeStyle = 'rgba(200,200,200,0.5)'; for (const yy of [64, 96, 160, 192]) { x.beginPath(); x.moveTo(0, yy); x.lineTo(512, yy); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.25 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m); b.position.copy(pos); b.quaternion.copy(q); b.rotateX(0.2); b.rotateZ(0.21); b.userData.decal = true; g.add(b);
}

// ---------- painted detail: legends, placards, the padded lining ----------
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// a printed plane laid on a surface: transparent where nothing is drawn
function decal(g, w, h, px, draw, pos, q, o = {}) {
  const tex = canvasTex(px, Math.round(px * h / w), draw);
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: o.r ?? 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  if (o.glow) { m.emissiveMap = tex; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = o.glow; }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.copy(pos); p.quaternion.copy(q); p.userData.decal = true; p.receiveShadow = true; g.add(p); return p;
}
const SILK = '#d9dcdf', SANS = '"DejaVu Sans", sans-serif';
// text and boxes in metres on a decal: k pixels per metre, origin at the centre, v up
function pen(x, w, h, k) {
  const P = (u, v) => [w / 2 + u * k, h / 2 - v * k];
  return {
    text(u, v, t, size, col = SILK, al = 'center', wt = 600) { const [a, b] = P(u, v); x.font = `${wt} ${Math.round(size * k)}px ${SANS}`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; try { x.letterSpacing = `${Math.round(size * k * 0.12)}px`; } catch (e) { } x.fillText(t, a, b); },
    box(u, v, bw, bh, col = SILK, lw = 0.0012) { const [a, b] = P(u - bw / 2, v + bh / 2); x.strokeStyle = col; x.lineWidth = lw * k; x.strokeRect(a, b, bw * k, bh * k); },
    fill(u, v, bw, bh, col) { const [a, b] = P(u - bw / 2, v + bh / 2); x.fillStyle = col; x.fillRect(a, b, bw * k, bh * k); },
    line(u0, v0, u1, v1, col = SILK, lw = 0.0012) { const [a, b] = P(u0, v0), [c, d] = P(u1, v1); x.strokeStyle = col; x.lineWidth = lw * k; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); },
  };
}
// the cabin lining: padded panels of white cloth stitched in squares, with Velcro patches to stick things to, as in real capsules
let QUILT = null;
function quiltMat() {
  if (QUILT) return QUILT;
  const tex = canvasTex(512, 512, (x, w, h) => {
    const T = 256;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const ox = i * T, oy = j * T, g = x.createRadialGradient(ox + T / 2, oy + T / 2, T * 0.1, ox + T / 2, oy + T / 2, T * 0.75);
      g.addColorStop(0, '#dedbd3'); g.addColorStop(0.7, '#cfccc4'); g.addColorStop(1, '#a9a69f'); x.fillStyle = g; x.fillRect(ox, oy, T, T);
      x.fillStyle = 'rgba(70,66,60,0.55)'; x.fillRect(ox, oy, T, 4); x.fillRect(ox, oy, 4, T);              // the seam
      x.fillStyle = 'rgba(80,76,70,0.5)'; for (let d = 10; d < T; d += 14) { x.fillRect(ox + d, oy + 11, 7, 2); x.fillRect(ox + 11, oy + d, 2, 7); } // stitching beside it
      for (const [a, b] of [[30, 30], [T - 30, 30], [30, T - 30], [T - 30, T - 30]]) { x.fillStyle = '#9b988f'; x.beginPath(); x.arc(ox + a, oy + b, 6, 0, TAU); x.fill(); x.fillStyle = '#e8e6e0'; x.beginPath(); x.arc(ox + a - 1.5, oy + b - 1.5, 2.5, 0, TAU); x.fill(); } // snaps
    }
    // Velcro: two dark fuzzy patches
    for (const [a, b, pw, ph] of [[60, 330, 90, 34]]) { x.fillStyle = '#77777a'; x.fillRect(a, b, pw, ph); for (let n = 0; n < 900; n++) { x.fillStyle = `rgba(${n % 2 ? 30 : 110},${n % 2 ? 30 : 110},${n % 2 ? 32 : 112},0.35)`; x.fillRect(a + Math.random() * pw, b + Math.random() * ph, 1.5, 1.5); } }
  }, true);
  QUILT = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, side: D });
  return QUILT;
}

// ---------- the cockpit ----------
export function cockpit(g, fus, cp, P) {
  const m = mats(), X0 = 1.5, X1 = 3.55, OFF = -0.07;
  const thMemo = new Map();
  const thC = x => { const hit = thMemo.get(x); if (hit !== undefined) return hit;
    const s = fus.at(fus.u(x)), wc = cp.at(cp.u(x)).w, r = Math.acos(Math.min(0.999, Math.pow(Math.max(0.02, wc) / s.w, s.n / 2))); thMemo.set(x, r); return r; };
  const PI = Math.PI;
  // the hull's dark inner layer, everywhere but the opening; the sills from the top panels to the glass; the lined tub
  const inner = sm(0x1a1918, { grime: 0, r: 0.8 });
  g.add(strip(fus, -3.75, X0, () => 0, () => TAU, -0.035, inner, 40, 24));
  g.add(strip(fus, X1, 4.39, () => 0, () => TAU, -0.035, inner, 24, 24));
  g.add(strip(fus, X0, X1, x => PI - thC(x), x => TAU + thC(x), -0.035, inner, 30, 30));
  // the sills in the hull's colour, but smooth: the hull's panel texture is made to be seen from metres away
  const T0 = P('top'), sill = sm(T0.color.getHex(), { grime: 0, r: T0.roughness, m: T0.metalness });
  g.add(strip(fus, X0, X1, () => 0.75, thC, 0, sill, 30, 8));
  g.add(strip(fus, X0, X1, x => PI - thC(x), () => PI - 0.75, 0, sill, 30, 8));
  const tub = strip(fus, X0, X1, x => PI - thC(x), x => TAU + thC(x), OFF, quiltMat(), 40, 48); tub.userData.decal = true; tub.receiveShadow = true; g.add(tub);
  // the lip between the hull and the tub, all round the opening
  { const pos = [], idx = []; const edge = (x, t) => { const u = fus.u(x), p = fus.P(u, t), n = fus.N(u, t); return [p, p.clone().addScaledVector(n, OFF)]; };
    const ring = []; for (let i = 0; i <= 30; i++) { const x = X0 + (X1 - X0) * i / 30; ring.push(edge(x, thC(x))); }
    for (let j = 1; j < 16; j++) { const t = thC(X1) + (PI - 2 * thC(X1)) * j / 16; ring.push(edge(X1, t)); }
    for (let i = 30; i >= 0; i--) { const x = X0 + (X1 - X0) * i / 30; ring.push(edge(x, PI - thC(x))); }
    for (let j = 15; j >= 1; j--) { const t = thC(X0) + (PI - 2 * thC(X0)) * j / 16; ring.push(edge(X0, t)); }
    ring.forEach(([a, b]) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z));
    for (let i = 0; i < ring.length; i++) { const a = i * 2, b = ((i + 1) % ring.length) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, m.trim));
    // a padded coaming rail over the lip
    put(g, tube(ring.map(([a, b]) => a.clone().lerp(b, 0.35)), () => 0.03, { seg: 160, ring: 12, closed: true }), m.rub);
  }
  g.add(endWall(fus, X0 + 0.002, PI - thC(X0), TAU + thC(X0), OFF, m.wall2));
  g.add(endWall(fus, X1 - 0.002, PI - thC(X1), TAU + thC(X1), OFF, m.panel));
  // a flat floor over the curved bottom, with ribs
  { const sh = new THREE.Shape([[1.58, -0.6], [3.45, -0.42], [3.45, 0.42], [1.58, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)));
    const fl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), m.floor); fl.rotation.x = Math.PI / 2; fl.position.y = -0.47; g.add(fl);
    for (let i = 0; i < 9; i++) { const x = 1.7 + i * 0.2, hw = 0.58 - (x - 1.58) * 0.09; mput(g, new THREE.BoxGeometry(0.018, 0.012, hw * 2 - 0.08), m.trim, x, -0.464, 0); } }

  // ---------- the pilot and the seat ----------
  const H = V(2.25, -0.1, 0), PP = pose('seat'), U = PP.U, Z = V(0, 0, 1), F = U.clone().cross(Z).normalize(), q = frameQ(F, U, Z);
  const w = (s, f, z = 0) => H.clone().addScaledVector(U, s).addScaledVector(F, f).addScaledVector(Z, z);
  const pg = new THREE.Group(); pg.name = 'pilot'; pg.position.copy(H); g.add(pg); astronaut(pg, { pose: 'seat' });
  const LP = g.userData.ckPts = {}; const lp = (k, v) => { LP[k] = [v.x, v.y, v.z]; };
  const ch = (gg, a, b, c, r, mm, pos, qq) => { const o = new THREE.Mesh(chamfer(a, b, c, r), mm); o.position.copy(pos); if (qq) o.quaternion.copy(qq); o.userData.noInk = true; gg.add(o); return o; };
  // back, cushion, bolsters, headrest
  ch(g, 0.07, 0.74, 0.5, 0.025, m.trim, w(0.3, -0.205), q);
  ch(g, 0.05, 0.66, 0.42, 0.02, m.cush, w(0.3, -0.15), q);
  for (const s of [-1, 1]) ch(g, 0.09, 0.42, 0.07, 0.025, m.cush2, w(0.36, -0.12, s * 0.245), q);
  ch(g, 0.07, 0.22, 0.32, 0.03, m.trim, w(0.79, -0.27), q); ch(g, 0.05, 0.19, 0.26, 0.02, m.cush, w(0.79, -0.225), q);
  // the pan, tilted up a little at the front
  const qp = new THREE.Quaternion().setFromAxisAngle(Z, 0.1);
  ch(g, 0.52, 0.06, 0.5, 0.02, m.trim, V(2.33, -0.3, 0), qp); ch(g, 0.48, 0.04, 0.42, 0.015, m.cush, V(2.34, -0.255, 0), qp);
  for (const s of [-1, 1]) ch(g, 0.44, 0.08, 0.06, 0.02, m.cush2, V(2.34, -0.225, s * 0.24), qp);
  // the frame down to the floor
  for (const s of [-1, 1]) { ch(g, 0.5, 0.04, 0.04, 0.01, m.alu, V(2.25, -0.36, s * 0.2)); for (const x of [2.06, 2.46]) ch(g, 0.04, 0.12, 0.04, 0.01, m.alu, V(x, -0.41, s * 0.2)); }
  // the five-point harness and its rotary buckle
  const strapT = (pts, r = 0.011) => put(g, tube(pts, () => r, { seg: 30, ring: 8 }), m.strap);
  for (const s of [-1, 1]) {
    strapT([w(0.66, -0.19, s * 0.1), w(0.6, -0.08, s * 0.11), w(0.55, 0.06, s * 0.11), w(0.44, 0.165, s * 0.1), w(0.28, 0.175, s * 0.09), w(0.05, 0.165, s * 0.03)]);
    strapT([w(-0.08, -0.06, s * 0.23), w(-0.04, 0.07, s * 0.2), w(0.02, 0.15, s * 0.12), w(0.04, 0.165, s * 0.035)]);
  }
  strapT([V(2.5, -0.23, 0), w(-0.12, 0.12, 0), w(0.03, 0.165, 0)]);
  lp('seat', w(0.55, -0.16, 0.2)); lp('buckle', w(0.045, 0.19)); lp('hose', w(0.02, 0.26, 0.14));
  cylAt(g, w(0.045, 0.17), F, 0.034, 0.034, 0.016, m.alu, 28); cylAt(g, w(0.045, 0.18), F, 0.018, 0.018, 0.01, m.trim, 20);
  // the suit's hoses to the ship's air (blue in, red out) and the comms lead
  for (const s of [-1, 1]) put(g, tube([w(0.07, 0.18, s * 0.075), w(0.02, 0.26, s * 0.14), w(-0.12, 0.2, s * 0.25), V(2.42, -0.33, s * 0.33), V(2.3, -0.44, s * 0.36)], () => 0.016, { seg: 40, ring: 10 }), m.hose);
  put(g, tube([w(0.56, 0.02, -0.12), w(0.6, -0.1, -0.2), w(0.4, -0.16, -0.27), V(2.0, -0.2, -0.32)], () => 0.006, { seg: 30, ring: 6 }), m.trim);

  // ---------- side consoles and the two controllers ----------
  for (const s of [-1, 1]) {
    const Wr = PP.Wr(s).add(H), El = PP.El(s).add(H), dF = Wr.clone().sub(El).normalize(), grip = Wr.clone().addScaledVector(dF, 0.1);
    const cz = s * (Math.abs(grip.z) + 0.1), top = -0.1; lp(s > 0 ? 'rot' : 'trans', grip.clone().add(V(0.01, 0.09, 0)));
    ch(g, 1.0, 0.36, 0.26, 0.03, m.panel2, V(2.42, top - 0.18, cz));
    ch(g, 0.9, 0.02, 0.22, 0.008, m.panel, V(2.42, top + 0.005, cz));
    ch(g, 0.36, 0.05, 0.11, 0.02, m.cush2, V(2.2, top + 0.03, s * (Math.abs(grip.z) - 0.005)));        // armrest under the forearm
    for (let i = 0; i < 5; i++) { cylAt(g, V(2.05 + i * 0.06, top + 0.02, cz + s * 0.07), V(0, 1, 0), 0.008, 0.008, 0.02, m.alu, 10); boxAt(g, V(2.05 + i * 0.06, top + 0.016, cz + s * 0.07), 0.03, 0.008, 0.022, i === 2 ? m.amber : m.trim); }
    // the stick: a rubber boot, a shaft, the grip the glove closes round
    const base = V(grip.x + 0.01, top + 0.01, grip.z);
    put(g, tube([base, base.clone().add(V(0, 0.03, 0)), base.clone().add(V(0, 0.05, 0))], (t, a) => (0.04 - t * 0.02) * (1 + 0.12 * Math.pow(Math.abs(Math.sin(t * 9.4)), 0.6)), { seg: 16, ring: 16 }), m.rub);
    cylAt(g, base.clone().add(V(0, 0.07, 0)), V(0, 1, 0), 0.011, 0.011, 0.05, m.alu, 12);
    if (s > 0) { // right: rotation, a pistol grip with a trigger and a hat switch
      const gp = put(g, tube([grip.clone().add(V(-0.01, -0.07, 0)), grip.clone().add(V(0, 0, 0)), grip.clone().add(V(0.01, 0.07, 0))], t => 0.022 + 0.006 * Math.sin(t * Math.PI), { seg: 12, ring: 14, cap1: true }), m.trim);
      cylAt(g, grip.clone().add(V(0.012, 0.085, 0)), V(0.2, 1, 0), 0.008, 0.008, 0.012, m.red, 10);
    } else { // left: translation, a T-handle
      put(g, tube([grip.clone().add(V(0, -0.07, 0)), grip.clone().add(V(0.005, 0.02, 0))], () => 0.016, { seg: 6, ring: 12 }), m.trim);
      put(g, tube([grip.clone().add(V(-0.05, 0.04, 0)), grip.clone().add(V(0.06, 0.04, 0))], () => 0.019, { seg: 6, ring: 12, cap0: true, cap1: true }), m.trim);
    }
  }

  // ---------- the main panel ----------
  const PX = 3.2, tilt = 0.42;
  const facet = (z, yaw, width) => { const qf = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, -tilt, 'YXZ')); const c = V(PX - Math.abs(Math.sin(yaw)) * width * 0.45, 0.1, z);
    ch(g, 0.04, 0.42, width, 0.012, m.panel, c, qf); return { c, qf }; };
  const fc = facet(0, 0, 0.44), fl = facet(-0.4, 0.55, 0.34), fr = facet(0.4, -0.55, 0.34);
  const onFace = (f, du, dv, dn = 0.022) => { const p = f.c.clone(), ax = V(1, 0, 0).applyQuaternion(f.qf), ay = V(0, 1, 0).applyQuaternion(f.qf), az = V(0, 0, 1).applyQuaternion(f.qf); return p.addScaledVector(az, du).addScaledVector(ay, dv).addScaledVector(ax, -dn); };
  const faceQ = f => f.qf.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2));
  // displays: orbit on the left, systems on the right, nav and the attitude ball in the middle
  screen(g, 'orbit', 0.25, 0.19, 640, onFace(fl, 0, 0.05), faceQ(fl));
  screen(g, 'sys', 0.25, 0.19, 640, onFace(fr, 0, 0.05), faceQ(fr));
  screen(g, 'nav', 0.17, 0.15, 420, onFace(fc, 0.11, 0.07), faceQ(fc));
  screen(g, 'att', 0.17, 0.03, 420, onFace(fc, -0.11, 0.155), faceQ(fc));
  screen(g, 'radio', 0.3, 0.035, 720, onFace(fc, 0, -0.165), faceQ(fc));
  attBall(g, onFace(fc, -0.11, 0.055, -0.01), faceQ(fc), 0.058); lp('ball', onFace(fc, -0.11, 0.055, 0.03)); lp('nav', onFace(fc, 0.11, 0.07, 0.03)); lp('orbit', onFace(fl, 0, 0.05, 0.03)); lp('sys', onFace(fr, 0, 0.05, 0.03)); lp('alarm', onFace(fc, -0.12, -0.08, 0.04));
  ringAt(g, onFace(fc, -0.11, 0.055, 0.024), V(1, 0, 0).applyQuaternion(fc.qf).negate(), 0.064, 0.009, m.trim);
  // bezels round the big displays, switch rows with guards, a keypad, the master alarm
  for (const f of [fl, fr]) { for (const dv of [-0.05, 0.15]) boxAt(g, onFace(f, 0, dv, 0.026), 0.012, 0.012, 0.27, m.trim, f.qf);
    for (let i = 0; i < 6; i++) { const p = onFace(f, -0.12 + i * 0.048, -0.12, 0.03); cylAt(g, p, V(-1, 0, 0).applyQuaternion(f.qf), 0.007, 0.007, 0.022, m.alu, 10); boxAt(g, onFace(f, -0.12 + i * 0.048, -0.12, 0.024), 0.008, 0.04, 0.03, i % 3 === 0 ? m.red : m.trim, f.qf); } }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) boxAt(g, onFace(fc, 0.07 + c * 0.03, -0.06 - r * 0.026, 0.026), 0.01, 0.02, 0.024, r === 3 && c === 2 ? m.amber : m.panel2, fc.qf);
  ch(g, 0.016, 0.045, 0.07, 0.006, m.redLit, onFace(fc, -0.12, -0.08, 0.03), fc.qf);
  // the glare shield, lamps under its lip, and the head-up display's glass
  ch(g, 0.3, 0.05, 0.78, 0.02, m.flock, V(3.12, 0.36, 0)); lp('glare', V(3.1, 0.386, -0.22)); lp('hud', V(2.97, 0.56, 0));
  mput(g, new THREE.BoxGeometry(0.006, 0.004, 0.6), m.lampDim, 2.975, 0.333, 0);
  ch(g, 0.06, 0.05, 0.16, 0.01, m.trim, V(3.0, 0.4, 0));
  { const hq = new THREE.Quaternion().setFromAxisAngle(Z, 0.5), hp = V(2.98, 0.49, 0);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.15, 0.2), m.glass); gl.position.copy(hp); gl.quaternion.copy(hq); g.add(gl);
    const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.strokeStyle = GR; x.fillStyle = GR; x.lineWidth = 3;
    x.beginPath(); x.arc(200, 150, 26, 0, TAU); x.stroke(); for (const [a, b, cc, d] of [[120, 150, 160, 150], [240, 150, 280, 150], [200, 70, 200, 110]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.stroke(); }
    for (let k = -2; k <= 2; k++) if (k) { x.beginPath(); x.moveTo(140, 150 - k * 34); x.lineTo(180, 150 - k * 34); x.moveTo(220, 150 - k * 34); x.lineTo(260, 150 - k * 34); x.stroke(); }
    x.font = `600 22px ${MONO}`; x.fillText('7.66', 30, 160); x.fillText('412', 320, 160);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const hm = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.1, transparent: true, opacity: 0.9, depthWrite: false, roughness: 1, metalness: 0 });
    const hs = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.142), hm); hs.position.copy(hp).add(V(-0.004, 0, 0)); hs.quaternion.copy(hq).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2)); hs.userData.decal = true; g.add(hs); }
  // a pedestal between the knees down to the floor
  ch(g, 0.16, 0.42, 0.1, 0.02, m.panel2, V(3.1, -0.25, 0));
  for (let i = 0; i < 3; i++) cylAt(g, V(3.015, -0.12 - i * 0.08, 0), V(-1, 0, 0), 0.012, 0.012, 0.02, i ? m.alu : m.red, 12);
  // footrests
  for (const s of [-1, 1]) ch(g, 0.06, 0.2, 0.14, 0.015, m.trim, V(3.17, -0.38, s * 0.15), new THREE.Quaternion().setFromAxisAngle(Z, 0.35));

  // ---------- behind the seat: air, a fire extinguisher, stowage ----------
  for (const [z, mm] of [[-0.3, m.o2], [-0.45, m.n2]]) { cylAt(g, V(1.68, -0.15, z), V(0, 1, 0), 0.06, 0.06, 0.5, mm, 20); put(g, new THREE.SphereGeometry(0.06, 16, 10), mm).position.set(1.68, 0.1, z); cylAt(g, V(1.68, 0.17, z), V(0, 1, 0), 0.015, 0.015, 0.05, m.alu, 10);
    for (const y of [-0.3, 0.0]) ringAt(g, V(1.68, y, z), V(0, 1, 0), 0.064, 0.008, m.trim); }
  lp('o2', V(1.68, 0.05, -0.3)); lp('n2', V(1.68, 0.05, -0.45)); lp('ext', V(1.66, -0.05, 0.36)); lp('bags', V(1.7, 0.3, 0.2));
  cylAt(g, V(1.66, -0.2, 0.36), V(0, 1, 0), 0.045, 0.045, 0.36, m.red, 18); put(g, new THREE.SphereGeometry(0.045, 14, 8), m.red).position.set(1.66, -0.02, 0.36); cylAt(g, V(1.66, 0.04, 0.36), V(0, 1, 0), 0.012, 0.012, 0.06, m.trim, 8);
  for (const [y, z, a, b] of [[0.2, 0.25, 0.28, 0.22], [0.2, -0.05, 0.28, 0.22], [-0.12, 0.08, 0.3, 0.3]]) { ch(g, 0.16, a, b, 0.04, m.bag, V(1.66, y, z)); for (const dz of [-b * 0.3, b * 0.3]) boxAt(g, V(1.745, y, z + dz), 0.006, a * 0.9, 0.02, m.wall2); }
  // vents and handholds on the walls, a cable run along each side
  for (const s of [-1, 1]) {
    for (const x of [1.95, 2.9]) { const hp2 = V(x, 0.28, s * (x > 2.5 ? 0.74 : 0.92)); put(g, tube([hp2, hp2.clone().add(V(0.06, 0.05, -s * 0.05)), hp2.clone().add(V(0.18, 0.05, -s * 0.05)), hp2.clone().add(V(0.24, 0, 0))], () => 0.012, { seg: 16, ring: 8 }), m.alu); }
    put(g, tube([V(1.7, -0.36, s * 0.78), V(2.2, -0.4, s * 0.86), V(2.8, -0.38, s * 0.78), V(3.3, -0.3, s * 0.62)], () => 0.02, { seg: 40, ring: 10 }), m.trim);
    for (let i = 0; i < 4; i++) cylAt(g, V(1.78 + i * 0.05, 0.42, s * 0.66), V(0, -0.3, -s).normalize(), 0.016, 0.016, 0.01, m.trim, 12);
  }
  // cabin light: a warm lamp in the canopy bow, a cooler glow off the screens
  // the canopy's two frames, padded and dark on the inside so they don't glare; a small lamp under the front one
  if (cp && cp.P && cp.N) for (const x of [1.72]) { const u = cp.u(x), pts = [];
    for (let j = 0; j <= 24; j++) { const t = -0.1 + (Math.PI + 0.2) * j / 24; pts.push(cp.P(u, t).addScaledVector(cp.N(u, t), -0.035)); }
    put(g, tube(pts, () => 0.024, { seg: 48, ring: 10 }), m.trim);
    g.add(strip(cp, x - 0.09, x + 0.09, () => -0.12, () => Math.PI + 0.12, -0.012, m.trim, 6, 40));
    lp('frameR', pts[12]);
    for (const s of [-1, 1]) { const p = cp.P(u, Math.PI / 2 + s * 0.35).addScaledVector(cp.N(u, Math.PI / 2 + s * 0.35), -0.065); const lb = mput(g, new THREE.BoxGeometry(0.05, 0.02, 0.07), m.trim, p.x + 0.02, p.y - 0.01, p.z); mput(g, new THREE.BoxGeometry(0.004, 0.012, 0.05), m.lamp, p.x + 0.046, p.y - 0.012, p.z); } }
  details(g, { fus, thC, OFF, X0, X1, H, U, F, Z, w, PP, fc, fl, fr, onFace, faceQ, ch, lp, m });
  const L1 = new THREE.PointLight(0xffd6a8, 0.3, 2.4, 2); L1.position.set(2.92, 0.74, 0); g.add(L1);
  const L2 = new THREE.PointLight(0x9fe8ff, 0.16, 1.4, 2); L2.position.set(2.75, 0.3, 0); g.add(L2);
  return { H, eye: H.clone().addScaledVector(U, 0.74).addScaledVector(F, 0.1) };
}
PARTS.cabin = cockpit;

// ---------- the detail pass: what makes it read as a working cabin ----------
function details(g, c) {
  const { fus, thC, OFF, H, U, F, Z, w, PP, fc, fl, fr, onFace, faceQ, ch, lp, m } = c;
  const PI = Math.PI;
  // a point on the cabin wall at height y on side s, and the way into the cabin from it
  const wallAt = (x, y, s, inset = 0.012) => { const u = fus.u(x); let best = null;
    const th = thC(x); for (let i = 0; i <= 720; i++) { const t = PI - th + (PI + 2 * th) * i / 720, p = fus.P(u, t); if (Math.sign(p.z) !== s) continue; const d = Math.abs(p.y - y); if (!best || d < best.d) best = { d, t }; }
    const n = fus.N(u, best.t), p = fus.P(u, best.t).addScaledVector(n, OFF - inset); return { p, n: n.clone().negate() }; };
  const qTo = (n) => { const z = n.clone().normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }; // a plane facing n, upright

  // ---- main panel: printed legends, screws, soft keys, lamps, knobs, guarded switches ----
  const facetSilk = (f, W, Hh, draw) => decal(g, W, Hh, Math.round(W * 2600), (x, cw, chh) => draw(pen(x, cw, chh, cw / W)), onFace(f, 0, 0, 0.0206), faceQ(f));
  facetSilk(fc, 0.44, 0.42, P => {
    P.box(-0.11, 0.085, 0.2, 0.205); P.text(-0.11, -0.022, 'ATTITUDE', 0.0085);
    P.box(0.11, 0.07, 0.19, 0.17); P.text(0.11, -0.03, 'ENTRY', 0.0085);
    P.text(-0.12, -0.112, 'MASTER ALARM', 0.0075, '#ff8d7a');
    [['RCS', -0.055], ['MAIN', -0.02], ['ARM', 0.015]].forEach(([t, u]) => P.text(u, -0.112, t, 0.0075));
    P.line(-0.075, -0.125, 0.035, -0.125); P.text(-0.02, -0.135, 'PROPULSION', 0.006, '#9aa3ab');
    for (const [u, v] of [[-0.205, 0.195], [0.205, 0.195], [-0.205, -0.195], [0.205, -0.195]]) P.box(u, v, 0.008, 0.008, '#6f767d');
  });
  [[fl, ['BUS A', 'BUS B', 'FUEL C', 'BATT', 'SOLAR'], ['RCS 1', 'RCS 2', 'PUMP', 'HEAT', 'LIGHTS', 'FAN']],
   [fr, ['O₂', 'N₂', 'CO₂', 'H₂O', 'TEMP'], ['VALVE 1', 'VALVE 2', 'SCRUB', 'DUMP', 'PRESS', 'VENT']]].forEach(([f, top, bot]) => {
    facetSilk(f, 0.34, 0.42, P => {
      top.forEach((t, i) => P.text(-0.1 + i * 0.05, 0.168, t, 0.0062));
      bot.forEach((t, i) => P.text(-0.12 + i * 0.048, -0.152, t, 0.0058));
      P.box(0, 0.05, 0.31, 0.215, '#6f767d', 0.001);
      for (const [u, v] of [[-0.155, 0.195], [0.155, 0.195], [-0.155, -0.195], [0.155, -0.195]]) P.box(u, v, 0.007, 0.007, '#6f767d');
    });
    // indicator lamps over the display, two of them lit
    top.forEach((t, i) => { const lit = f === fl ? i < 2 : i === 0 || i === 2; const p = onFace(f, -0.1 + i * 0.05, 0.186, 0.026);
      cylAt(g, p, V(-1, 0, 0).applyQuaternion(f.qf), 0.0065, 0.0065, 0.008, lit ? (i === 2 && f === fr ? m.amber : m.green) : m.trim, 14); });
    // soft keys either side of the display, as on a real multifunction display
    for (const su of [-1, 1]) for (let k = 0; k < 4; k++) ch(g, 0.008, 0.016, 0.014, 0.003, m.panel2, onFace(f, su * 0.148, 0.0 + k * 0.035, 0.024), f.qf);
    // three knobs along the bottom edge, each with a pointer line
    for (const du of [-0.09, 0, 0.09]) { const ax = V(-1, 0, 0).applyQuaternion(f.qf), p = onFace(f, du, -0.186, 0.028); cylAt(g, p, ax, 0.012, 0.013, 0.014, m.trim, 20); cylAt(g, onFace(f, du, -0.186, 0.036), ax, 0.008, 0.009, 0.006, m.panel2, 16);
      boxAt(g, onFace(f, du, -0.18, 0.0355), 0.002, 0.008, 0.0016, m.bag, f.qf); }
    // screws in the corners
    for (const [du, dv] of [[-0.155, 0.195], [0.155, 0.195], [-0.155, -0.195], [0.155, -0.195]]) cylAt(g, onFace(f, du, dv, 0.022), V(-1, 0, 0).applyQuaternion(f.qf), 0.0035, 0.0035, 0.003, m.alu, 10);
    // red guards over the red switches
    for (let i = 0; i < 6; i += 3) { const ax = V(-1, 0, 0).applyQuaternion(f.qf);
      for (const su of [-1, 1]) boxAt(g, onFace(f, -0.12 + i * 0.048 + su * 0.013, -0.12, 0.038), 0.03, 0.04, 0.003, m.red, f.qf);
      boxAt(g, onFace(f, -0.12 + i * 0.048, -0.1, 0.038), 0.03, 0.003, 0.029, m.red, f.qf); }
  });
  for (const [du, dv] of [[-0.205, 0.195], [0.205, 0.195], [-0.205, -0.195], [0.205, -0.195]]) cylAt(g, onFace(fc, du, dv, 0.022), V(-1, 0, 0).applyQuaternion(fc.qf), 0.0035, 0.0035, 0.003, m.alu, 10);
  // three guarded switches for the engines between the alarm and the keypad
  [-0.055, -0.02, 0.015].forEach((du, i) => { const ax = V(-1, 0, 0).applyQuaternion(fc.qf);
    boxAt(g, onFace(fc, du, -0.075, 0.024), 0.008, 0.034, 0.022, m.panel2, fc.qf); cylAt(g, onFace(fc, du, -0.068, 0.036), ax.clone().add(V(0, 0.5, 0)).normalize(), 0.004, 0.0045, 0.024, m.alu, 10);
    for (const su of [-1, 1]) boxAt(g, onFace(fc, du + su * 0.012, -0.075, 0.04), 0.03, 0.036, 0.0025, i === 2 ? m.red : m.panel2, fc.qf); });
  // the master alarm's lens, a keypad bezel
  ch(g, 0.008, 0.04, 0.1, 0.004, m.trim, onFace(fc, 0.1, -0.098, 0.022), fc.qf);

  // ---- glare shield: caution and warning lights along its lip ----
  decal(g, 0.74, 0.036, 2400, (x, cw, chh) => { const P = pen(x, cw, chh, cw / 0.74);
    P.fill(-0.32, 0, 0.085, 0.03, '#3a2405'); P.fill(-0.32, 0, 0.081, 0.026, '#ffb24a'); P.text(-0.32, 0.005, 'MASTER', 0.0075, '#2a1a04'); P.text(-0.32, -0.006, 'CAUTION', 0.0075, '#2a1a04');
    P.fill(0.32, 0, 0.085, 0.03, '#2a0806'); P.fill(0.32, 0, 0.081, 0.026, '#5e1410'); P.text(0.32, 0.005, 'MASTER', 0.0075, '#ff9a88'); P.text(0.32, -0.006, 'WARNING', 0.0075, '#ff9a88');
    const L = ['RCS', 'PROP', 'O₂', 'POWER', 'COMMS', 'GNC', 'HEAT', 'FIRE', 'CABIN', 'CO₂', 'ATT', 'ENGINE'];
    L.forEach((t, i) => { const u = -0.253 + i * 0.046, on = i === 1 ? '#ffb24a' : i === 4 ? '#7cf0b4' : null;
      P.fill(u, 0, 0.042, 0.026, '#0b0c0e'); if (on) P.fill(u, 0, 0.04, 0.024, on); P.text(u, 0, t, 0.0065, on ? '#101010' : '#6f767d'); });
  }, V(2.9685, 0.36, 0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -PI / 2), { glow: 0.9 });
  lp('annun', V(2.968, 0.36, 0.2));
  // the head-up display's combiner in a thin frame on two stays
  { const hq = new THREE.Quaternion().setFromAxisAngle(Z, 0.5), hg = new THREE.Group(); hg.position.set(2.98, 0.49, 0); hg.quaternion.copy(hq); g.add(hg);
    for (const sy of [-1, 1]) mput(hg, new THREE.BoxGeometry(0.008, 0.008, 0.212), m.trim, 0, sy * 0.079, 0);
    for (const sz of [-1, 1]) { mput(hg, new THREE.BoxGeometry(0.008, 0.166, 0.008), m.trim, 0, 0, sz * 0.104); mput(hg, new THREE.BoxGeometry(0.01, 0.07, 0.006), m.alu, 0.01, -0.11, sz * 0.07); } }

  // ---- the pedestal: an abort handle in yellow and black, under a guard ----
  { const p = V(3.005, -0.34, 0); cylAt(g, p, V(-1, 0, 0), 0.008, 0.008, 0.05, m.alu, 10);
    const hy = sm(0xe3b52a, { grime: 0, r: 0.5, m: 0.1 });
    cylAt(g, V(2.975, -0.34, 0), V(0, 0, 1), 0.012, 0.012, 0.1, hy, 16);
    for (const dz of [-0.035, -0.012, 0.012, 0.035]) cylAt(g, V(2.975, -0.34, dz), V(0, 0, 1), 0.0125, 0.0125, 0.01, m.rub, 16);
    for (const dz of [-0.065, 0.065]) boxAt(g, V(2.99, -0.34, dz), 0.05, 0.05, 0.006, m.alu);
    decal(g, 0.09, 0.02, 600, (x, cw, chh) => { const P = pen(x, cw, chh, cw / 0.09); P.text(0, 0, 'ABORT', 0.012, '#ffcf4a'); }, V(3.019, -0.395, 0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -PI / 2));
    lp('abort', V(2.97, -0.34, 0.04)); }

  // ---- the seat: stitched cushions, wings on the headrest, harness adjusters, rails ----
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, U, Z));
  for (let i = 0; i < 6; i++) ch(g, 0.006, 0.006, 0.38, 0.002, m.cush2, w(0.04 + i * 0.105, -0.124), q);
  for (const sz of [-0.1, 0.1]) ch(g, 0.006, 0.6, 0.006, 0.002, m.cush2, w(0.32, -0.124, sz), q);
  for (const s of [-1, 1]) { ch(g, 0.08, 0.2, 0.05, 0.02, m.cush2, w(0.8, -0.2, s * 0.15), q); ch(g, 0.06, 0.03, 0.04, 0.008, m.alu, w(0.5, 0.135, s * 0.105), q); ch(g, 0.05, 0.03, 0.035, 0.008, m.alu, w(0.02, 0.17, s * 0.19), q); }
  for (const s of [-1, 1]) { boxAt(g, V(2.25, -0.452, s * 0.2), 0.66, 0.014, 0.03, m.alu); for (let i = 0; i < 6; i++) boxAt(g, V(1.98 + i * 0.11, -0.444, s * 0.2), 0.014, 0.004, 0.032, m.trim); }
  put(g, tube([V(2.55, -0.3, 0.27), V(2.6, -0.32, 0.3), V(2.68, -0.31, 0.3)], () => 0.008, { seg: 10, ring: 8, cap1: true }), m.red);   // the seat's adjust lever
  // a leg pocket on the cushion's side, with a pen in it
  ch(g, 0.18, 0.12, 0.02, 0.01, m.bag, V(2.35, -0.3, -0.27)); cylAt(g, V(2.32, -0.22, -0.27), V(0, 1, 0), 0.004, 0.004, 0.08, m.blue || m.trim, 8);

  // ---- side consoles: circuit breakers, placards, a checklist card ----
  for (const s of [-1, 1]) {
    const Wr = PP.Wr(s).add(H), El = PP.El(s).add(H), dF = Wr.clone().sub(El).normalize(), grip = Wr.clone().addScaledVector(dF, 0.1), cz = s * (Math.abs(grip.z) + 0.1), top = -0.085;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const p = V(2.72 + k * 0.026, top + 0.006, cz + s * (0.02 + r * 0.03)); cylAt(g, p, V(0, 1, 0), 0.0055, 0.0055, 0.014, m.trim, 10); ringAt(g, p.clone().add(V(0, -0.004, 0)), V(0, 1, 0), 0.0065, 0.0016, m.bag); if ((r + k * 2 + (s > 0 ? 1 : 0)) % 7 === 3) cylAt(g, p.clone().add(V(0, 0.006, 0)), V(0, 1, 0), 0.006, 0.006, 0.004, m.red, 10); }
    lp(s > 0 ? 'cb' : 'cbL', V(2.78, top + 0.01, cz + s * 0.05));
    decal(g, 0.22, 0.9, 1000, (x, cw, chh) => { const P = pen(x, cw, chh, cw / 0.22);
      P.text(s * 0.05, 0.27, 'CIRCUIT BREAKERS', 0.0075); P.box(s * 0.05, 0.365, 0.09, 0.17, '#6f767d');
      for (let i = 0; i < 5; i++) P.text(s * 0.095, -0.37 + i * 0.06, String(i + 1), 0.008);
      P.text(-s * 0.055, -0.02, s > 0 ? 'ROTATION' : 'TRANSLATION', 0.0085, '#7ff3ff'); }, V(2.42, top + 0.0012, cz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2)));
    // a mounting plate and four screws round each controller's boot
    const base = V(grip.x + 0.01, top, grip.z); ch(g, 0.12, 0.008, 0.12, 0.004, m.panel, base.clone().add(V(0, 0.004, 0)));
    for (const [a, b] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) cylAt(g, base.clone().add(V(a, 0.009, b)), V(0, 1, 0), 0.004, 0.004, 0.003, m.alu, 10);
  }
  // ---- walls: air vents with louvres, handholds on stand-offs, a drink pouch, the stowage net ----
  for (const s of [-1, 1]) {
    for (const [x, y] of [[2.55, 0.2], [2.0, -0.05]]) { const { p, n } = wallAt(x, y, s); const qn = qTo(n);
      const vg = new THREE.Group(); vg.position.copy(p); vg.quaternion.copy(qn); g.add(vg);
      put(vg, new THREE.TorusGeometry(0.045, 0.008, 10, 32), m.trim); put(vg, new THREE.CircleGeometry(0.044, 28), m.panel).position.z = -0.004;
      for (let i = -3; i <= 3; i++) { const sl = put(vg, new THREE.BoxGeometry(0.08 * Math.sqrt(1 - (i / 3.6) ** 2), 0.006, 0.012), m.alu); sl.position.set(0, i * 0.011, 0.002); sl.rotation.x = 0.5; }
      if (x > 2.3) lp(s > 0 ? 'vent' : 'ventL', p); }
    { const { p, n } = wallAt(2.25, 0.33, s, 0.02); decal(g, 0.1, 0.022, 700, (x, cw, chh) => { const P = pen(x, cw, chh, cw / 0.1); P.text(0, 0, 'CABIN AIR', 0.009, '#4a4f55'); }, wallAt(2.55, 0.29, s, 0.014).p, qTo(wallAt(2.55, 0.29, s).n)); }
    // a padded handrail on two stand-offs
    { const a = wallAt(1.88, 0.16, s, 0.05).p, b = wallAt(2.2, 0.16, s, 0.05).p, a0 = wallAt(1.88, 0.16, s).p, b0 = wallAt(2.2, 0.16, s).p;
      put(g, tube([a, a.clone().lerp(b, 0.5), b], () => 0.013, { seg: 12, ring: 12 }), sm(0x6b8fb3, { grime: 0, r: 0.5, m: 0.2 }));
      for (const [e, e0] of [[a, a0], [b, b0]]) { put(g, tube([e0, e], () => 0.009, { seg: 3, ring: 10 }), m.alu); ringAt(g, e0, e.clone().sub(e0), 0.016, 0.005, m.trim); } }
  }
  // a checklist card on the left wall, held by Velcro
  { const { p, n } = wallAt(2.42, 0.06, -1, 0.016);
    decal(g, 0.1, 0.14, 700, (x, cw, chh) => { x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, cw, chh); const P = pen(x, cw, chh, cw / 0.1);
      P.fill(0, 0.064, 0.1, 0.012, '#c34a2a'); P.text(-0.045, 0.064, 'DEORBIT BURN', 0.0062, '#f6efe4', 'left', 700);
      ['1  ATT  RETRO', '2  RCS 1+2  ON', '3  MAIN  ARM', '4  T−60 s  ULLAGE', '5  BURN  4 m 12 s', '6  RESIDUALS  NULL', '7  MAIN  SAFE', '8  REPORT  MCC'].forEach((t, i) => P.text(-0.045, 0.045 - i * 0.0125, t, 0.0052, '#333', 'left', 500)); },
      p, qTo(n), { r: 0.85 }); lp('card', p); }
  // a drink pouch with a straw, stuck to the right wall by its Velcro tab
  { const { p, n } = wallAt(2.75, 0.02, 1, 0.025); const qn = qTo(n); const pg = new THREE.Group(); pg.position.copy(p); pg.quaternion.copy(qn); g.add(pg);
    const b = put(pg, new THREE.SphereGeometry(0.05, 18, 12), sm(0xd9d6cf, { grime: 0, r: 0.35, m: 0.3 })); b.scale.set(0.9, 1.3, 0.3);
    put(pg, new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8), m.red).position.set(0.02, 0.08, 0.005);
    decal(pg, 0.06, 0.03, 400, (x, cw, chh) => { const P = pen(x, cw, chh, cw / 0.06); P.text(0, 0.004, 'COFFEE', 0.008, '#3a2a1a', 'center', 700); P.text(0, -0.007, 'BLACK', 0.006, '#6a5a4a'); }, V(0, 0, 0.0155), new THREE.Quaternion()); }
  // the stowage net over the bags behind the seat: an elastic cord round the edge and a diamond mesh
  { const x0 = 1.752, y0 = -0.3, y1 = 0.33, z0 = -0.18, z1 = 0.4, cord = sm(0x2a2b2e, { grime: 0, r: 0.7, m: 0 }), net = [];
    for (let k = -8; k <= 12; k++) { const pts = []; for (let i = 0; i <= 10; i++) { const y = y0 + (y1 - y0) * i / 10, z = z0 + (k * 0.05) + (y - y0) * 0.9; if (z >= z0 && z <= z1) pts.push(V(x0 + 0.02 * Math.sin(i), y, z)); } if (pts.length > 2) net.push(pts);
      const pts2 = []; for (let i = 0; i <= 10; i++) { const y = y0 + (y1 - y0) * i / 10, z = z0 + (k * 0.05) - (y - y0) * 0.9 + 0.55; if (z >= z0 && z <= z1) pts2.push(V(x0 + 0.02 * Math.sin(i + 1), y, z)); } if (pts2.length > 2) net.push(pts2); }
    for (const pts of net) put(g, tube(pts, () => 0.0028, { seg: 16, ring: 5 }), cord);
    put(g, tube([V(x0, y0, z0), V(x0, y1, z0), V(x0, y1, z1), V(x0, y0, z1)], () => 0.006, { seg: 60, ring: 8, closed: true }), cord);
    for (const [y, z] of [[y0, z0], [y1, z0], [y1, z1], [y0, z1]]) boxAt(g, V(x0 + 0.004, y, z), 0.012, 0.024, 0.024, m.alu);
    lp('net', V(x0 + 0.01, 0.12, 0.3)); }

  // ---- the bottles: valve handwheels, gauges, stencilled names ----
  for (const [z, mm, t] of [[-0.3, m.o2, 'O₂'], [-0.45, m.n2, 'N₂']]) {
    const top = V(1.68, 0.205, z); { const hw = put(g, new THREE.TorusGeometry(0.022, 0.004, 8, 24), m.trim); hw.rotation.x = PI / 2; hw.position.copy(top).add(V(0, 0.012, 0)); }
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; boxAt(g, top.clone().add(V(Math.cos(a) * 0.011, 0.012, Math.sin(a) * 0.011)), 0.022, 0.003, 0.003, m.trim, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -a)); }
    // a pressure gauge on a short stem, facing the cabin
    const gp = V(1.745, 0.17, z + 0.02); cylAt(g, V(1.715, 0.17, z + 0.02), V(1, 0, 0), 0.004, 0.004, 0.05, m.alu, 8); cylAt(g, gp, V(1, 0, 0), 0.02, 0.02, 0.012, m.alu, 20);
    decal(g, 0.034, 0.034, 300, (x, cw, chh) => { x.fillStyle = '#f2f0ea'; x.beginPath(); x.arc(cw / 2, chh / 2, cw / 2 - 2, 0, TAU); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 3;
      for (let i = 0; i <= 10; i++) { const a = PI * 0.75 + i * PI * 1.5 / 10; x.beginPath(); x.moveTo(cw / 2 + Math.cos(a) * cw * 0.38, chh / 2 + Math.sin(a) * chh * 0.38); x.lineTo(cw / 2 + Math.cos(a) * cw * 0.45, chh / 2 + Math.sin(a) * chh * 0.45); x.stroke(); }
      x.strokeStyle = '#c0392b'; x.lineWidth = 4; const a = PI * 0.75 + 1.5 * PI * 0.82; x.beginPath(); x.moveTo(cw / 2, chh / 2); x.lineTo(cw / 2 + Math.cos(a) * cw * 0.36, chh / 2 + Math.sin(a) * chh * 0.36); x.stroke(); },
      gp.clone().add(V(0.0065, 0, 0)), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), PI / 2));
    decal(g, 0.06, 0.05, 400, (x, cw, chh) => { const P = pen(x, cw, chh, cw / 0.06); P.text(0, 0, t, 0.03, '#f2f0ea', 'center', 700); }, V(1.7415, -0.1, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), PI / 2));
  }
  // the extinguisher: two bracket bands, a handle, a hose to its nozzle, its gauge and name
  { const E = V(1.66, -0.2, 0.36);
    for (const y of [-0.32, -0.08]) { ringAt(g, V(1.66, y, 0.36), V(0, 1, 0), 0.048, 0.006, m.alu); boxAt(g, V(1.61, y, 0.36), 0.03, 0.014, 0.012, m.alu); }
    boxAt(g, V(1.68, 0.075, 0.36), 0.07, 0.008, 0.016, m.trim, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.25));
    put(g, tube([V(1.665, 0.06, 0.38), V(1.7, 0.08, 0.41), V(1.71, -0.05, 0.415), V(1.705, -0.15, 0.405)], () => 0.0065, { seg: 24, ring: 8 }), m.rub);
    cylAt(g, V(1.705, -0.17, 0.405), V(0, -1, 0), 0.008, 0.012, 0.03, m.trim, 10);
    ringAt(g, V(1.68, 0.06, 0.345), V(1, 0, 0), 0.006, 0.0015, m.alu);
    decal(g, 0.06, 0.03, 400, (x, cw, chh) => { const P = pen(x, cw, chh, cw / 0.06); P.text(0, 0, 'FIRE', 0.014, '#f6efe4', 'center', 800); }, V(1.7065, -0.17, 0.36), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), PI / 2)); }
  // foot loops on the footrests, and ties on the cable runs
  for (const s of [-1, 1]) { const b = V(3.15, -0.34, s * 0.15); put(g, tube([b.clone().add(V(-0.06, -0.02, -0.05)), b.clone().add(V(-0.08, 0.04, 0)), b.clone().add(V(-0.06, -0.02, 0.05))], () => 0.008, { seg: 16, ring: 8 }), m.strap);
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 1.75 + t * 1.5, p = V(x, -0.36 - 0.04 * Math.sin(t * PI) + 0.06 * Math.max(0, t - 0.7), s * (0.78 + 0.08 * Math.sin(t * PI) - 0.5 * Math.max(0, t - 0.65))); ringAt(g, p, V(1, 0, 0), 0.023, 0.004, m.bag); } }
}
