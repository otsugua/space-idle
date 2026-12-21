// Ship lab, round 2: the upgrade parts. Every stage of every system is a real piece of hardware that fits the same
// hardpoints on any hull (hp from the hull builder), in the hull's livery.
import { LAB } from './w3d.js';
import { stageOf } from './ships.js';
import { sm, painter, body, cap, patch, skin, sub, tube, lathe, nozzle, rcs, strobe, evenCols, jit, PARTS } from './ships2.js';
const { THREE, mesh, cyl, box, torus } = LAB;
const TAU = Math.PI * 2, PI = Math.PI;
const steel = () => sm(0x8b8780, { r: 0.36, m: 0.75 }), darkM = () => sm(0x262422, { r: 0.62, m: 0.3 }), copper = () => sm(0xb8743e, { r: 0.32, m: 0.88 });
const gold = () => sm(0xc49a3c, { r: 0.28, m: 0.92, bump: 0.35 }), white = () => sm(0xd2cfc8, { r: 0.62, m: 0.04 }), ti = () => sm(0x8d9096, { r: 0.36, m: 0.82 });
const cellM = () => sm(0x101a33, { r: 0.22, m: 0.55 }), fabric = () => sm(0xdcd8cd, { r: 0.9, m: 0, bump: 0.3 });
const glow = (c, i = 1.6) => { const m = sm(c, { e: c, ei: i }); return m; };
const noInk = o => { o.userData.noInk = true; return o; };
const X = o => { o.rotation.z = -PI / 2; return o; };          // a cylinder laid along x

// ---------- shared pieces ----------
function trussS(g, x0, x1, s, y, z, m = steel(), r = 0.03) {
  const h = s / 2, n = Math.max(1, Math.round(Math.abs(x1 - x0) / (s * 1.1))), dx = (x1 - x0) / n;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tube(g, [x0, y + a * h, z + b * h], [x1, y + a * h, z + b * h], r, m);
  for (let k = 0; k <= n; k++) { const x = x0 + k * dx; for (const [a, b, c, d] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) tube(g, [x, y + a * h, z + b * h], [x, y + c * h, z + d * h], r * 0.8, m); }
  for (let k = 0; k < n; k++) { const xa = x0 + k * dx, xb = xa + dx, f = k % 2 ? 1 : -1;
    tube(g, [xa, y + h, z + f * h], [xb, y + h, z - f * h], r * 0.65, m); tube(g, [xa, y - h, z - f * h], [xb, y - h, z + f * h], r * 0.65, m);
    tube(g, [xa, y + f * h, z + h], [xb, y - f * h, z + h], r * 0.65, m); tube(g, [xa, y - f * h, z - h], [xb, y + f * h, z - h], r * 0.65, m); }
}
// a capsule tank along x, painted panels over a dark core, with straps and a fill valve
function tankS(g, x, y, z, r, L, P, reg = 'hull', o = {}) {
  const half = L / 2 - r, B = body([{ x: -half, w: r }, ...cap({ x: -half, w: r }, -r, 5).map(s => ({ ...s })).reverse().map(s => s), { x: half, w: r }, ...cap({ x: half, w: r }, r, 5)].sort((a, b) => a.x - b.x));
  const gg = sub(g, x, y, z), rows = [0, B.u(-half * 0.34), B.u(half * 0.34), B.n - 1];
  skin(B, gg, { rows, cols: evenCols(o.cols || 4, PI / 4), paint: (ri, ci, p, n, id) => o.mat ? o.mat : P(reg, jit(id + 300)), gap: 0.02 });
  for (const k of [-0.36, 0.36]) X(mesh(cyl(r * 1.03, r * 1.03, 0.07, 24), o.strap || darkM(), x + k * L * 0.9, y, z, g));
  X(mesh(cyl(0.05, 0.05, 0.1, 8), steel(), x + L / 2 + 0.02, y, z, g));
  return gg;
}
function sphereS(g, r, x, y, z, m) { const s = mesh(new THREE.SphereGeometry(r, 24, 16), m, x, y, z, g); const b = mesh(torus(r * 1.012, 0.03, 8, 32), darkM(), x, y, z, g); b.rotation.x = PI / 2; return s; }
// an annular Hall thruster seen end on: a dark body, a glowing ring of xenon plasma, the inner pole
function hall(g, x, y, z, r, col = 0x6fb0ff, i = 1.5) {
  X(mesh(cyl(r, r * 1.08, 0.24, 24), darkM(), x + 0.12, y, z, g));
  const ring = noInk(mesh(torus(r * 0.62, r * 0.14, 8, 28), glow(col, i), x - 0.005, y, z, g)); ring.rotation.y = PI / 2;
  X(mesh(cyl(r * 0.38, r * 0.38, 0.05, 16), steel(), x - 0.01, y, z, g));
  return [x - 0.02, y, z, r * 0.8];
}
// a gridded ion thruster: a shallow dish of grids glowing faintly
function gridded(g, x, y, z, r, col = 0x9a8cff) {
  X(mesh(cyl(r * 1.05, r * 0.9, 0.35, 24), darkM(), x + 0.17, y, z, g));
  const d = noInk(mesh(new THREE.CircleGeometry(r * 0.92, 28), glow(col, 1.1), x - 0.012, y, z, g)); d.rotation.y = -PI / 2;
  const h = mesh(torus(r * 0.98, 0.03, 6, 28), steel(), x, y, z, g); h.rotation.y = PI / 2;
  return [x - 0.02, y, z, r * 0.8];
}
// a roll-out solar array: a blanket of cells between two booms, rolled from a drum at the root (along z, facing up)
function solar(g, x, y, z, span, chord, s) {
  const n = Math.max(3, Math.round(span / 0.9)), w = span / n;
  for (let k = 0; k < n; k++) { const c = mesh(box(chord - 0.06, 0.02, w - 0.05), cellM(), x, y, z + s * (0.25 + (k + 0.5) * w), g); c.userData.noInk = true; }
  for (const dx of [-chord / 2, chord / 2]) tube(g, [x + dx, y, z + s * 0.2], [x + dx, y, z + s * (span + 0.3)], 0.025, steel());
  tube(g, [x - chord / 2 - 0.05, y, z + s * (span + 0.32)], [x + chord / 2 + 0.05, y, z + s * (span + 0.32)], 0.06, white());
  tube(g, [x - chord / 2 - 0.05, y, z + s * 0.2], [x + chord / 2 + 0.05, y, z + s * 0.2], 0.09, darkM());
  tube(g, [x, y, z], [x, y, z + s * 0.2], 0.05, steel());
}
// a radiator wing: white panels with the coolant tubes running through them
function radiatorS(g, x, y, z, len, h, s, hot = 0) {
  const n = Math.max(2, Math.round(len / 1.1)), w = len / n;
  for (let k = 0; k < n; k++) { const p = mesh(box(w - 0.04, 0.03, h), sm(hot ? 0xe6dccb : 0xdcd9d2, { r: 0.55, m: 0.05, e: hot ? 0xff6a2a : 0, ei: hot ? 0.06 : 0 }), x - (k + 0.5) * w, y, z + s * h / 2, g); p.userData.noInk = true; }
  for (let k = 0; k <= 5; k++) tube(g, [x, y + 0.025, z + s * k * h / 5], [x - len, y + 0.025, z + s * k * h / 5], 0.012, copper(), 6);
  tube(g, [x, y, z], [x - len, y, z], 0.04, steel());
}
// a domed end that closes a pod with no engine in it
function podCap(g, m, P) { const [x, y, z, r] = m; lathe(g, [[r * 0.98, 0.05], [r * 0.96, 0], [r * 0.8, -0.1], [r * 0.45, -0.17], [0.02, -0.2]], P('trim'), x, y, z); X(mesh(cyl(0.06, 0.06, 0.08, 10), steel(), x - 0.22, y, z, g)); }
// the tail when the engines are elsewhere: a docking ring and a hatch
function tailPort(g, hp, P) { const [x, y, z] = hp.aft, r = hp.aftR; lathe(g, [[r * 0.98, 0.05], [r * 0.9, 0], [r * 0.6, -0.08], [0.02, -0.1]], P('trim'), x, y, z);
  const d = mesh(torus(r * 0.62, 0.05, 8, 28), steel(), x - 0.08, y, z, g); d.rotation.y = PI / 2; }
// a reactor: a cylinder with cooling ribs behind a shadow shield that keeps its radiation off the cabin
function reactor(g, x, y, z, r, L, shieldR) {
  lathe(g, [[shieldR, 0.0], [shieldR * 0.96, -0.08], [r * 1.05, -0.32]], sm(0x2d2c2b, { r: 0.4, m: 0.7 }), x, y, z);
  X(mesh(cyl(r, r, L, 24), sm(0x77736d, { r: 0.42, m: 0.7 }), x - 0.32 - L / 2, y, z, g));
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; X(mesh(cyl(0.035, 0.035, L * 0.9, 6), steel(), x - 0.32 - L / 2, y + Math.sin(a) * r * 1.02, z + Math.cos(a) * r * 1.02, g)); }
  for (const f of [0.15, 0.85]) { const h = mesh(torus(r * 1.04, 0.035, 6, 28), sm(0xd5582b, { r: 0.5, m: 0.1 }), x - 0.32 - L * f, y, z, g); h.rotation.y = PI / 2; }
}

// ---------- textured skins for parts: kept as they are by the renderer (decal), not baked into vertex colours ----------
const TEX = {};
function texMat(key, w, h, draw, o = {}) {
  if (!TEX[key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX[key] = t; }
  const t = TEX[key].clone(); t.needsUpdate = true; t.repeat.set(o.rx || 1, o.ry || 1);
  return new THREE.MeshStandardMaterial({ map: t, roughness: o.r ?? 0.4, metalness: o.m ?? 0.3, side: o.side ?? THREE.FrontSide });
}
// solar cells: blue-black squares in a silver grid, with the faint sheen of the cover glass
const cellsMat = (rx, ry) => texMat('cells', 256, 256, (x, w, h) => {
  x.fillStyle = '#b9bdc2'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const gg = x.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64); gg.addColorStop(0, '#2d4a92'); gg.addColorStop(1, '#17244f');
    x.fillStyle = gg; x.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); x.fillStyle = 'rgba(210,225,255,.16)'; for (let k = 1; k < 4; k++) x.fillRect(i * 64 + 3, j * 64 + 3 + k * 14.5, 58, 1); }
}, { rx, ry, r: 0.26, m: 0.45, side: THREE.DoubleSide });
const deco = o => { o.userData.decal = true; o.castShadow = true; o.receiveShadow = true; return o; };

// an engine section at the end of a pod: a skirt over the thrust frame, with stiffening hoops
function skirt(g, m, P, len = 0.42) {
  const [x, y, z, r] = m;
  lathe(g, [[r * 0.99, 0.03], [r * 1.02, 0], [r * 1.1, -len]], P('trim'), x, y, z);
  for (const f of [0.25, 0.7]) { const h = mesh(torus(r * (1.02 + 0.08 * f) + 0.012, 0.022, 6, 28), steel(), x - len * f, y, z, g); h.rotation.y = PI / 2; }
  return [x - len, y, z, r * 1.1];
}
// gimbal actuators: two struts from the thrust frame to the throat, so the engine can steer
function gimbal(g, x, y, z, r) { for (const s of [1, -1]) { tube(g, [x + 0.06, y + s * r * 0.95, z], [x - 0.32, y + s * r * 0.45, z + 0.05], 0.03, steel(), 6); mesh(cyl(0.045, 0.045, 0.1, 8), darkM(), x + 0.06, y + s * r * 0.95, z, g); } }
// the tail cone: a short painted shroud round the main engine, so a bigger engine still reads as part of the hull
function shroud(g, hp, P, len, r1, bands = 0) {
  const [ax, ay, az] = hp.aft, r0 = hp.aftR;
  lathe(g, [[r0 * 1.0, 0.05], [r0 * 1.04, 0], [(r0 + r1) * 0.53, -len * 0.5], [r1, -len]], P('hull'), ax, ay, az);
  const h = mesh(torus(r1 + 0.012, 0.035, 6, 32), P('trim'), ax - len, ay, az, g); h.rotation.y = PI / 2;
  for (let k = 0; k < bands; k++) { const b = mesh(torus((r0 + r1) * 0.53 + 0.02 + (r1 - r0) * 0.25 * (k - 0.5), 0.028, 6, 32), sm(0xd5582b, { r: 0.5, m: 0.1 }), ax - len * (0.3 + 0.4 * k), ay, az, g); b.rotation.y = PI / 2; }
  return ax - len;
}
// a magnetic nozzle: an open bell of field coils; the plasma never touches the walls
function magNozzle(g, x, y, z, R, L, coil, core, coreI) {
  const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push([R * (0.32 + 0.68 * Math.sqrt(t)), -L * t]); }
  lathe(g, prof, sm(0x5d5955, { r: 0.4, m: 0.75, side: THREE.DoubleSide }), x, y, z);
  for (const t of [0.12, 0.45, 0.85]) { const h = mesh(torus(R * (0.32 + 0.68 * Math.sqrt(t)) + 0.05, 0.07 * R / 0.9, 8, 32), coil, x - L * t, y, z, g); h.rotation.y = PI / 2; }
  noInk(mesh(new THREE.SphereGeometry(R * 0.28, 14, 10), glow(core, coreI), x - L * 0.15, y, z, g));
  return [x - L * 0.5, y, z, R * 0.6];
}
// a roll-out solar wing: a blanket of cells between two booms, the roll drum at its root, tilted to the Sun
function solarW(g, x, y, z, span, chord, s, tilt = 0.3) {
  const w = sub(g, x, y, z, s * tilt, 0, 0);
  const pl = deco(mesh(new THREE.PlaneGeometry(chord, span), cellsMat(Math.max(1, Math.round(chord / 0.5)), Math.max(1, Math.round(span / 0.5))), 0, 0, s * (0.3 + span / 2), w)); pl.rotation.x = -PI / 2;
  for (const dx of [-chord / 2 - 0.03, chord / 2 + 0.03]) tube(w, [dx, 0, s * 0.22], [dx, 0, s * (span + 0.36)], 0.028, steel(), 6);
  tube(w, [-chord / 2 - 0.08, 0, s * (span + 0.36)], [chord / 2 + 0.08, 0, s * (span + 0.36)], 0.06, white(), 12);
  tube(w, [-chord / 2 - 0.08, 0, s * 0.22], [chord / 2 + 0.08, 0, s * 0.22], 0.1, darkM(), 14);
  tube(w, [0, 0, 0], [0, 0, s * 0.22], 0.06, steel(), 8);
}
// a radiator fin on a pod: white panels with the coolant loops showing through, a warm glow along the hot edge
function podFin(g, x, y, z, len, h, s, hot) {
  const n = Math.max(2, Math.round(len / 0.7)), w = len / n;
  for (let k = 0; k < n; k++) {
    const hh = h * (1 - 0.12 * k / n);
    const p = mesh(box(w - 0.04, hh, 0.04), sm(0xe2ded4, { r: 0.5, m: 0.04, e: hot ? 0xff7a35 : 0, ei: hot ? 0.04 : 0 }), x - (k + 0.5) * w, y + s * hh / 2, z, g); p.userData.noInk = true;
    for (const dz of [-0.025, 0.025]) tube(g, [x - (k + 0.5) * w, y, z + dz], [x - (k + 0.5) * w, y + s * hh * 0.95, z + dz], 0.012, copper(), 5);
  }
  tube(g, [x, y, z], [x - len, y, z], 0.05, steel(), 8);
  if (hot) noInk(tube(g, [x, y + s * h, z], [x - len, y + s * h * 0.88, z], 0.022, glow(0xff8a4a, 0.9), 6));
}

// ---------- engines: the main engine in the tail and the two in the pods, nothing on booms ----------
// 1 Chemical · 3 Twin chemical · 5 Nuclear thermal · 8 Solar electric · 11 Nuclear electric · 16 Fusion · 19 Antimatter
PARTS.eng = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('eng', lv), E = out.engines, [ax, ay, az] = hp.aft, M = hp.mounts;
  out.kind = ['chem', 'chem', 'ntr', 'sep', 'nep', 'fus', 'am'][st];
  const podEnd = m => { lathe(g, [[m[3], 0.05], [m[3] * 0.97, 0]], darkM(), m[0], m[1], m[2]); };
  if (st === 0) {
    // one hydrogen-oxygen engine in the tail on its gimbal; small verniers at the ends of the pods
    { const r = mesh(torus(hp.aftR * 0.82, 0.05, 8, 28), darkM(), ax + 0.02, ay, az, g); r.rotation.y = PI / 2; }
    E.push(nozzle(g, ax + 0.12, ay, az, 0.44 + 0.03 * (lv - 1), 1.2 + 0.1 * (lv - 1), { copper: true, ext: lv >= 2 })); gimbal(g, ax, ay, az, hp.aftR * 0.7);
    for (const m of M) { podCap(g, m, P); nozzle(g, m[0] - 0.12, m[1], m[2], 0.12, 0.3, { copper: true }); }
  } else if (st === 1) {
    // a bigger main engine with a nozzle extension, and an engine at the end of each pod on its own skirt
    E.push(nozzle(g, ax + 0.12, ay, az, 0.5 + 0.02 * (lv - 3), 1.4, { copper: true, ext: true })); gimbal(g, ax, ay, az, hp.aftR * 0.7);
    for (const m of M) { const s = skirt(g, m, P, 0.36); E.push(nozzle(g, s[0] + 0.12, s[1], s[2], m[3] * 1.12, 1.05 + 0.15 * (lv - 3), { copper: true, ext: lv >= 4 })); gimbal(g, s[0], s[1], s[2], m[3] * 0.8); }
  } else if (st === 2) {
    // nuclear thermal: the reactor sits inside a longer tail cone (the orange bands mark it), hydrogen from the pods
    // runs through it and out of one wide dark nozzle; the pods keep chemical engines for quick turns
    const end = shroud(g, hp, P, 0.6, 0.62, 2);
    E.push(nozzle(g, end + 0.06, ay, az, 0.66 + 0.04 * (lv - 5), 1.45 + 0.1 * (lv - 5), { col: 0x4d4a46, ext: lv >= 7 }));
    for (const m of M) { const s = skirt(g, m, P, 0.3); E.push(nozzle(g, s[0] + 0.1, s[1], s[2], m[3] * 0.95, 0.95, { col: 0x77736d })); }
    for (const sg of [1, -1]) tube(g, [M[0][0] + 0.5, M[0][1] + 0.2, sg * (Math.abs(M[0][2]) - M[0][3] * 1.2)], [ax - 0.2, ay + 0.15, sg * 0.42], 0.045, white(), 8);
  } else if (st === 3) {
    // solar electric: one big Hall thruster in the tail, a cluster in each pod, and a solar wing on each pod
    const end = shroud(g, hp, P, 0.32, 0.58);
    E.push(hall(g, end - 0.01, ay, az, 0.5, 0x6fb0ff, 1.7));
    const n = lv >= 10 ? 3 : 2;
    for (const m of M) { podEnd(m); for (let k = 0; k < n; k++) { const a = k / n * TAU + PI / 2; E.push(hall(g, m[0] - 0.02, m[1] + Math.sin(a) * m[3] * 0.46, m[2] + Math.cos(a) * m[3] * 0.46, m[3] * 0.36)); } }
    const span = 1.8 + 0.4 * (lv - 8);
    for (const p of hp.pods) solarW(g, p.xm - 0.2, p.y + 0.05, p.z + Math.sign(p.z) * p.r * 0.92, span, 1.4, Math.sign(p.z), 0.28);
  } else if (st === 4) {
    // nuclear electric: gridded ion engines in the tail and the pods; the reactor's heat goes out through radiator fins
    // that grow along the tops and bottoms of the pods
    const end = shroud(g, hp, P, 0.4, 0.62, 1);
    E.push(gridded(g, end - 0.01, ay, az, 0.56, lv >= 13 ? 0xb594ff : 0x8fa8ff));
    for (const m of M) { podEnd(m); E.push(gridded(g, m[0] - 0.02, m[1], m[2], m[3] * 0.84, lv >= 13 ? 0xb594ff : 0x8fa8ff)); }
    const len = 1.7 + 0.12 * (lv - 11), h = 0.62 + 0.07 * (lv - 11);
    for (const p of hp.pods) for (const s of [1, -1]) podFin(g, p.xf - 0.25, p.y + s * p.r * 0.93, p.z, len, h, s, true);
  } else {
    // fusion, then antimatter: magnetic nozzles in the tail and the pods, and bigger radiator fins
    const am = st === 6, coil = am ? sm(0xd0d3d8, { r: 0.15, m: 0.95 }) : copper();
    const end = shroud(g, hp, P, 0.45, 0.66, 0);
    E.push(magNozzle(g, end + 0.02, ay, az, 0.95 + 0.06 * (lv - 16), 1.25, coil, am ? 0xc9a2ff : 0xffd9b0, am ? 2.8 : 2.4));
    for (const m of M) { podEnd(m); E.push(magNozzle(g, m[0] + 0.02, m[1], m[2], m[3] * 1.15, 0.7, coil, am ? 0xc9a2ff : 0xffd9b0, 2)); }
    const len = 2.3 + 0.1 * (lv - 16), h = 0.95 + 0.05 * (lv - 16);
    for (const p of hp.pods) for (const s of [1, -1]) podFin(g, p.xf - 0.2, p.y + s * p.r * 0.93, p.z, len, h, s, true);
  }
};

// ---------- tanks ----------
// 1 Tank 30 t · 4 Composite tanks 55 t · 9 Ice refinery 125 t · 11 Modular tanks 170 t · 16 Depot 340 t
// The propellant is in the pods, so the hull grows them (and, from the modular stage, the pylons). Here: the refinery.
PARTS.tank = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('tank', lv), b = hp.belly;
  if (st < 2) return;
  // the ice refinery, a blister along the belly: ice from the hold is melted, split into hydrogen and oxygen, and
  // pumped into the pods; its radiators run down both sides and the melter's sight glass glows
  const y0 = b.y + 0.06, x0 = b.x0 + 0.1, x1 = b.x1 - 0.15;
  const bl = body([{ x: x0, w: 0.06, t: 0.03, b: 0.04, y: y0 }, { x: x0 + 0.45, w: 0.58, t: 0.1, b: 0.3, y: y0 - 0.05 }, { x: x1 - 0.5, w: 0.6, t: 0.1, b: 0.34, y: y0 - 0.07 }, { x: x1, w: 0.12, t: 0.06, b: 0.08, y: y0 - 0.02 }]);
  skin(bl, g, { rows: [0, bl.u(x0 + 0.45), bl.u((x0 + x1) / 2), bl.u(x1 - 0.5), bl.n - 1], cols: evenCols(6, TAU / 12), paint: (r, c, p, n, id) => r === 2 ? P('trim') : P(n.y < -0.6 ? 'belly' : 'alt', jit(id + 520)) });
  const ym = y0 - 0.07 - 0.34;
  mesh(box(0.5, 0.03, 0.3), darkM(), x1 - 0.85, ym + 0.025, 0, g);
  noInk(mesh(box(0.42, 0.02, 0.22), glow(0xffa25a, 1.2), x1 - 0.85, ym + 0.01, 0, g));             // the sight glass
  for (const s of [1, -1]) for (let k = 0; k < 7; k++) {                                            // radiator slats
    const x = x0 + 0.6 + k * (x1 - x0 - 1.0) / 6, sl = mesh(box(0.16, 0.22, 0.02), sm(0xe0dcd2, { r: 0.5, m: 0.05 }), x, y0 - 0.2, s * 0.6, g); sl.rotation.x = s * 0.5; sl.userData.noInk = true; }
  const p0 = hp.pods[0];
  for (const s of [1, -1]) tube(g, [x0 + 0.5, y0 - 0.1, s * 0.5], [p0.xm + 0.8, p0.y - 0.2, s * (Math.abs(p0.z) - p0.r * 0.9)], 0.04, white(), 8);
  if (st >= 4) for (const s of [1, -1]) mesh(cyl(0.07, 0.07, 0.25, 10), steel(), p0.xb + 0.5, p0.y + p0.r + 0.05, s * Math.abs(p0.z), g);   // vent valves on the cold tanks
};

// ---------- shields: the chassis itself gets tougher ----------
// 1 Whipple shield · 4 Water walls · 7 Titanium vault · 11 Heavy shielding · 15 Magnetic shield · 18 Dust shield
const tint2 = (c, k) => { const q = new THREE.Color(c); q.multiplyScalar(k); return q.getHex(); };
PARTS.shield = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('shield', lv), B = hp.body, Z = hp.armour;
  const layer = (zones, m, off, nx, ny, gap, posts = 0) => { for (const [x0, x1, t0, t1] of zones) { const u0 = B.u(x0), u1 = B.u(x1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const ua = u0 + (u1 - u0) * i / nx, ub = u0 + (u1 - u0) * (i + 1) / nx, ta = t0 + (t1 - t0) * j / ny, tb = t0 + (t1 - t0) * (j + 1) / ny;
      patch(B, g, ua, ub, ta, tb, typeof m === 'function' ? m(i, j) : m, { off, gap, res: 0.08 });
      if (posts) for (const [uu, tt] of [[ua + (ub - ua) * 0.15, ta + (tb - ta) * 0.15], [ub - (ub - ua) * 0.15, tb - (tb - ta) * 0.15]]) { const p = B.P(uu, tt), n = B.N(uu, tt); tube(g, p.toArray(), p.clone().addScaledVector(n, off).toArray(), posts, steel(), 6); } } } };
  if (st === 0) {
    // Whipple: bare aluminium bumpers held off the hull on posts; a grain of dust vaporises on the bumper first
    const al = sm(0xa3aab1, { r: 0.28, m: 0.85 }); al.userData.noCast = true;
    layer(Z.slice(0, lv >= 3 ? 6 : lv >= 2 ? 4 : 2), al, 0.12, 3, 2, 0.05, 0.018);
  } else if (st === 1) {
    // water walls: quilted bladders of water round the cabin, the best shield for its mass against solar particles
    const f = sm(0xe7e1cf, { r: 0.92, m: 0, bump: 0.5 }); f.userData.noCast = true;
    layer(Z.slice(0, 4 + (lv - 4)), f, 0.09, 7, 4, 0.035);
  } else if (st === 2) {
    // a titanium vault: gunmetal plates on posts, a storm shelter for the pilot in a solar storm
    const t = sm(0x5d636b, { r: 0.34, m: 0.82, bump: 0.25 }); t.userData.noCast = true;
    layer(Z.slice(0, 4 + (lv - 7)), t, 0.1, 3, 2, 0.045, 0.022);
  }
  if (st >= 3) {
    // heavy shielding: thick plates of polyethylene and metal all over the hull, a little uneven, as layered armour is
    const c = (i, j) => { const m = sm(tint2(0x3a3a3c, 0.9 + ((i * 7 + j * 3) % 5) * 0.04), { r: 0.75, m: 0.1, bump: 0.3 }); m.userData.noCast = true; return m; };
    layer(Z, c, 0.1, 5, 3, 0.035);
  }
  if (st >= 4) {
    // superconducting loops: one round the ship through both pods, then a second over the back; their field turns
    // charged particles aside
    const p = hp.pods[0], R = Math.abs(p.z), wm = sm(0xdedbd3, { r: 0.45, m: 0.05 });
    const h1 = mesh(torus(R, 0.1 + 0.01 * (lv - 15), 10, 72), wm, p.xm, p.y, 0, g); h1.rotation.x = PI / 2;
    const c1 = mesh(torus(R, 0.055, 8, 72), copper(), p.xm, p.y + 0.07, 0, g); c1.rotation.x = PI / 2;
    if (lv >= 16) { const x = -0.45, r2 = 1.95; const h2 = mesh(torus(r2, 0.09, 10, 64), wm, x, 0.05, 0, g); h2.rotation.y = PI / 2;
      const c2 = mesh(torus(r2, 0.05, 8, 64), copper(), x - 0.07, 0.05, 0, g); c2.rotation.y = PI / 2;
      for (const a of [0.55, PI - 0.55, PI + 0.9, TAU - 0.9]) tube(g, [x, 0.05 + Math.sin(a) * 1.05, Math.cos(a) * 1.35], [x, 0.05 + Math.sin(a) * (r2 - 0.08), Math.cos(a) * (r2 - 0.08)], 0.035, steel(), 6); }
  }
  if (st >= 5) {
    // the dust shield: a layered ceramic and beryllium skin on the leading edges, the nose below the canopy;
    // at a tenth of light speed a grain of dust strikes like a bullet
    const cer = sm(0xb9b6ae, { r: 0.7, m: 0.15, bump: 0.45 }); cer.userData.noCast = true;
    layer([[2.1, 4.25, -1.25, 0.35], [2.1, 4.25, PI - 0.35, PI + 1.25], [2.1, 4.25, PI + 1.25, TAU - 1.25]], cer, 0.05, 4, 2, 0.03);
  }
};

// ---------- capture: an electron-beam tractor in the nose of each pod ----------
// 1 Electron beam · 2 Twin beams · 5 Focusing coils · 8 Heavy emitters · 11 Beam furnace · 15 Plasma beam · 18 Field net
// The beam charges a rock, the ship takes the opposite charge, and the two pull together: the 'electrostatic tractor',
// a real idea for moving space debris. The colour is the game's: a real beam would barely show.
export const BEAM = [0x4fb8ff, 0x48e0ff, 0x5cffb0, 0xffd25a, 0xff8a3d, 0xff58d0, 0xe2d4ff];
function emitter(g, x, y, z, st, col, P, out) {
  const rh = 0.14 + 0.028 * st, e = sub(g, x, y, z);
  X(mesh(cyl(rh * 1.25, rh * 1.45, 0.42, 24), darkM(), -0.12, 0, 0, e));                         // the gun housing, set into the nose
  { const c = mesh(torus(rh * 1.3, 0.035, 8, 28), P('accent'), 0.08, 0, 0, e); c.rotation.y = PI / 2; }
  const lens = noInk(mesh(new THREE.SphereGeometry(rh, 20, 12, 0, TAU, 0, PI / 2), glow(col, 1.3 + 0.15 * st), 0.09, 0, 0, e)); lens.rotation.z = -PI / 2;
  noInk(mesh(new THREE.SphereGeometry(rh * 0.42, 12, 8), glow(0xffffff, 2.2), 0.13, 0, 0, e));
  if (st >= 2) for (let k = 0; k < (st >= 3 ? 3 : 2); k++) { const h = mesh(torus(rh * 1.48 + 0.02 * k, 0.04, 8, 28), copper(), -0.06 - k * 0.12, 0, 0, e); h.rotation.y = PI / 2; }
  if (st >= 3) for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4, f = mesh(box(0.34, 0.03, 0.16), sm(0xdedbd3, { r: 0.5, m: 0.05 }), -0.2, Math.sin(a) * rh * 1.65, Math.cos(a) * rh * 1.65, e); f.rotation.x = -a; }
  if (st >= 4) { const r = noInk(mesh(torus(rh * 1.32, 0.02, 6, 28), glow(col, 1.4), 0.1, 0, 0, e)); r.rotation.y = PI / 2; }
  if (st >= 6) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; noInk(mesh(new THREE.SphereGeometry(0.05, 8, 6), glow(col, 1.8), 0.07, Math.sin(a) * rh * 1.75, Math.cos(a) * rh * 1.75, e)); }
  out.tips.push([x + 0.16, y, z]);
}
PARTS.grab = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('grab', lv), col = BEAM[st];
  out.beam = { col, n: st >= 1 ? 2 : 1, st };
  for (const [x, y, z] of (st === 0 ? hp.emit.slice(0, 1) : hp.emit)) emitter(g, x - 0.05, y, z, st, col, P, out);
};

// ---------- modules: ten machines, each in its own socket on the hull ----------
// a closed hatch until the first is built; the machine grows at 10, 25, 50, 100 and 200
export const MODS = ['rake', 'drone', 'furnace', 'mond', 'moe', 'driver', 'optic', 'tug', 'plasma', 'seed'];
PARTS.MODS = MODS;
export const tierOf = n => n >= 200 ? 5 : n >= 100 ? 4 : n >= 50 ? 3 : n >= 25 ? 2 : n >= 10 ? 1 : 0;
const pick = (a, T) => a[Math.min(a.length - 1, T)];
// a scoop drone: a small painted body with a sensor eye and two thrusters (the modules' cradle holds them)
function drone(g, x, y, z, s, P) {
  const B = body([{ x: -0.35, w: 0.05, t: 0.04 }, { x: -0.2, w: 0.24, t: 0.14, b: 0.1 }, { x: 0.18, w: 0.24, t: 0.14, b: 0.1 }, { x: 0.34, w: 0.05, t: 0.04 }]);
  const gg = sub(g, x, y, z); gg.scale.setScalar(s);
  skin(B, gg, { rows: [0, 1.5, B.n - 1], cols: evenCols(4, PI / 4), paint: (r, c, p, n, id) => P(r ? 'accent' : 'alt', jit(id + 700)), gap: 0.012 });
  noInk(mesh(new THREE.SphereGeometry(0.04, 8, 6), glow(0x8af5ff, 1.8), 0.3, 0, 0, gg));
  for (const dz of [-0.28, 0.28]) X(mesh(cyl(0.06, 0.08, 0.1, 10), darkM(), -0.05, 0, dz, gg));
}
const DEV = {
  // magnetic rake: a boom with a comb of magnet tines that sweeps metal grains out of the regolith
  rake(g, T, P) {
    mesh(cyl(0.2, 0.22, 0.08, 18), darkM(), 0, 0.04, 0, g);
    const ex = 0.42 + 0.08 * T, ey = 0.34 + 0.05 * T, w = 0.36 + 0.06 * T, n = 3 + T;
    tube(g, [0, 0.06, 0], [ex, ey, 0], 0.045, P('alt'), 12); mesh(new THREE.SphereGeometry(0.06, 12, 8), steel(), ex, ey, 0, g);
    tube(g, [ex, ey, -w / 2], [ex, ey, w / 2], 0.035, steel(), 10);
    for (let k = 0; k < n; k++) { const z = -w / 2 + w * (k + 0.5) / n; tube(g, [ex, ey, z], [ex + 0.08, ey + 0.26, z], 0.018, darkM(), 8);
      if (T >= 2) { const r = mesh(torus(0.03, 0.012, 6, 12), copper(), ex + 0.05, ey + 0.17, z, g); r.rotation.x = PI / 2; }
      if (T >= 3) mesh(box(0.05, 0.04, 0.05), P('accent'), ex + 0.08, ey + 0.27, z, g); }
  },
  // scoop drones resting in their cradle
  drone(g, T, P) {
    mesh(box(0.86, 0.04, 0.6), darkM(), 0, 0.02, 0, g);
    const n = pick([1, 2, 2, 3, 4, 4], T), at = [[0, 0.13, 0], [0, 0.13, 0.16], [0, 0.13, -0.16], [0, 0.13, 0]];
    const pos = n === 1 ? [[0, 0.12, 0]] : n === 2 ? [[0, 0.12, 0.15], [0, 0.12, -0.15]] : n === 3 ? [[0.2, 0.12, 0.15], [0.2, 0.12, -0.15], [-0.22, 0.12, 0]] : [[0.2, 0.12, 0.15], [0.2, 0.12, -0.15], [-0.22, 0.12, 0.15], [-0.22, 0.12, -0.15]];
    for (const [x, y, z] of pos) drone(g, x, y, z, n > 2 ? 0.5 : 0.62, P);
    if (T >= 5) drone(g, 0.1, 0.55, 0, 0.55, P);
  },
  // solar furnace: a mirror that brings sunlight to a point hot enough to melt rock
  furnace(g, T, P) {
    tube(g, [0, 0, 0], [0, 0.2, 0], 0.04, steel(), 10);
    const R = 0.32 + 0.065 * T, f = R * 0.55, pts = []; for (let i = 0; i <= 12; i++) { const r = R * i / 12; pts.push(new THREE.Vector2(Math.max(r, 1e-3), r * r / (4 * f))); }
    const d = mesh(new THREE.LatheGeometry(pts, 32), sm(0xd8dbe0, { r: 0.1, m: 0.95, side: THREE.DoubleSide }), 0, 0.2, 0, g); d.rotation.x = -0.25;
    const fy = 0.2 + f * Math.cos(0.25), fz = f * Math.sin(0.25);
    for (const a of [0, 2.1, 4.2]) tube(g, [Math.cos(a) * R * 0.95, 0.2 + R * R / (4 * f), Math.sin(a) * R * 0.95], [0, fy, fz], 0.008, steel(), 6);
    noInk(mesh(new THREE.SphereGeometry(0.045 + 0.008 * T, 12, 8), glow(0xffa040, 1.2 + 0.25 * T), 0, fy, fz, g));
  },
  // carbonyl refinery: nickel and iron leave the rock as gas with carbon monoxide, then come back out as pure metal
  mond(g, T, P) {
    const n = pick([1, 2, 2, 3, 3, 4], T), L = 0.5 + 0.04 * T;
    for (let k = 0; k < n; k++) { const z = (k - (n - 1) / 2) * 0.2; const c = mesh(new THREE.CapsuleGeometry(0.085, L - 0.17, 4, 16), P(k % 2 ? 'alt' : 'hull'), 0, 0.12, z, g); c.rotation.z = PI / 2;
      for (const x of [-L * 0.3, L * 0.3]) mesh(box(0.05, 0.08, 0.18), darkM(), x, 0.04, z, g);
      tube(g, [L * 0.35, 0.2, z], [L * 0.35, 0.3, z], 0.018, copper(), 8); }
    tube(g, [L * 0.35, 0.3, -(n - 1) * 0.1 - 0.05], [L * 0.35, 0.3, (n - 1) * 0.1 + 0.05], 0.022, copper(), 8);
    const w = mesh(torus(0.05, 0.012, 6, 14), sm(0xd5582b, { r: 0.5 }), L * 0.35, 0.34, 0, g); w.rotation.x = PI / 2;
  },
  // molten oxide electrolysis: a cell of molten regolith split by current into metal and oxygen
  moe(g, T, P) {
    const n = pick([1, 1, 2, 2, 3, 4], T), r = 0.17 + 0.015 * T;
    for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * (r * 2.3); mesh(cyl(r, r * 1.05, 0.24, 24), sm(0x3d3936, { r: 0.7, m: 0.2 }), x, 0.12, 0, g);
      noInk(mesh(torus(r * 1.02, 0.018, 6, 24), glow(0xff8a30, 1.6), x, 0.15, 0, g)).rotation.x = PI / 2;
      mesh(cyl(r * 0.85, r * 0.85, 0.04, 20), steel(), x, 0.26, 0, g); tube(g, [x, 0.28, 0], [x, 0.4, 0], 0.025, P('accent'), 8); }
  },
  // mass driver: coils that throw buckets of ore down a rail, toward a depot or a refinery
  driver(g, T, P) {
    const L = 0.8 + 0.28 * T, x0 = -0.4, nC = Math.round(L / 0.13);
    mesh(box(L, 0.05, 0.14), darkM(), x0 + L / 2, 0.08, 0, g);
    for (let k = 0; k < nC; k++) { const c = mesh(torus(0.085, 0.022, 6, 16), copper(), x0 + 0.06 + k * L / nC, 0.2, 0, g); c.rotation.y = PI / 2; }
    for (let k = 0; k <= Math.ceil(L / 0.5); k++) tube(g, [x0 + Math.min(L, k * 0.5), 0, 0], [x0 + Math.min(L, k * 0.5), 0.08, 0], 0.025, steel(), 6);
    mesh(box(0.1, 0.08, 0.1), P('accent'), x0 + 0.1, 0.2, 0, g);
  },
  // optical miner: a thin lens concentrates sunlight on a rock held in a bag, and its ice boils off as propellant
  optic(g, T, P) {
    const R = 0.3 + 0.07 * T, h = 0.36 + 0.05 * T;
    tube(g, [0, 0, 0], [0, h, 0], 0.035, steel(), 10);
    const lg = new THREE.Group(); lg.position.set(0, h, 0); lg.rotation.x = -0.35; g.add(lg);
    mesh(cyl(R, R, 0.018, 40), sm(0x9fb6c4, { r: 0.05, m: 0.4 }), 0, 0, 0, lg);
    for (const k of [0.35, 0.6, 0.85]) { const t = mesh(torus(R * k, 0.006, 4, 32), sm(0xe8eef2, { r: 0.1, m: 0.6 }), 0, 0.012, 0, lg); t.rotation.x = PI / 2; }
    { const t = mesh(torus(R, 0.02, 6, 40), darkM(), 0, 0, 0, lg); t.rotation.x = PI / 2; }
    if (T >= 2) mesh(new THREE.SphereGeometry(0.12 + 0.02 * T, 16, 12), fabric(), 0.25, 0.14, 0, g);
  },
  // asteroid tug: an arm with a three-fingered grapple and its own thrusters
  tug(g, T, P) {
    const k = 1 + 0.12 * T;
    mesh(cyl(0.14, 0.16, 0.08, 16), darkM(), 0, 0.04, 0, g);
    tube(g, [0, 0.06, 0], [0.18 * k, 0.32 * k, 0], 0.045, P('alt'), 12); mesh(new THREE.SphereGeometry(0.055, 12, 8), steel(), 0.18 * k, 0.32 * k, 0, g);
    tube(g, [0.18 * k, 0.32 * k, 0], [0.5 * k, 0.26 * k, 0], 0.04, P('alt'), 12);
    for (const a of [0, 2.1, 4.2]) tube(g, [0.5 * k, 0.26 * k, 0], [0.64 * k, 0.26 * k + Math.sin(a) * 0.1 * k, Math.cos(a) * 0.1 * k], 0.018, darkM(), 8);
    rcs(g, 0.42 * k, 0.36 * k, 0, [0, 1, 0]);
  },
  // plasma separator: rock vaporised and ionised, then sorted by mass in a magnetic field
  plasma(g, T, P) {
    const n = pick([1, 2, 2, 3, 3, 4], T), L = 0.18 * n + 0.2;
    mesh(box(L + 0.1, 0.05, 0.32), darkM(), 0, 0.03, 0, g);
    noInk(X(mesh(cyl(0.05, 0.05, L, 12), glow(0xb18cff, 1.4), 0, 0.22, 0, g)));
    for (let k = 0; k < n; k++) { const x = -L / 2 + 0.1 + k * 0.18; const c = mesh(torus(0.15, 0.05, 8, 24), copper(), x, 0.22, 0, g); c.rotation.y = PI / 2; mesh(box(0.05, 0.12, 0.05), steel(), x, 0.1, 0, g); }
  },
  // seed factory (speculative): a machine that prints parts for the next machine from what the others refine
  seed(g, T, P) {
    const n = pick([1, 1, 2, 2, 3, 3], T);
    for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.34; mesh(box(0.3, 0.22, 0.34), P(k % 2 ? 'alt' : 'hull'), x, 0.11, 0, g);
      const w = noInk(mesh(new THREE.PlaneGeometry(0.2, 0.22), glow(0x6ff2ff, 1.1), x, 0.222, 0, g)); w.rotation.x = -PI / 2; }
    if (T >= 2) { tube(g, [0, 0.22, 0.12], [0.1, 0.4, 0.1], 0.02, steel(), 8); tube(g, [0.1, 0.4, 0.1], [0.05, 0.3, -0.05], 0.016, steel(), 8); }
  }
};
PARTS.mods = (g, hp, mods, L, out) => {
  const P = painter(L), B = hp.body; if (!hp.socks) return;
  const all = mods.all ?? null;
  MODS.forEach((id, i) => {
    const z = hp.socks[i]; if (!z) return;
    const n = all != null ? all : (mods[id] || 0), [x0, x1, t0, t1] = z, u0 = B.u(x0), u1 = B.u(x1);
    { const um = (u0 + u1) / 2, tm = (t0 + t1) / 2, p = B.P(um, tm), nn = B.N(um, tm); hp.pts['m' + i] = p.clone().addScaledVector(nn, 0.12).toArray(); hp.nrm['m' + i] = nn.toArray(); }
    if (!n && hp.solo) return;
    // a closed socket leaves the hull clean: the machine and its frame appear when the first one is built
    if (!n) return;
    patch(B, g, u0, u1, t0, t1, P('trim'), { off: 0.012, res: 0.06 });
    patch(B, g, u0, u1, t0, t1, sm(0x151413, { r: 0.8 }), { off: 0.018, gap: 0.08, res: 0.06 });
    const um = (u0 + u1) / 2, tm = (t0 + t1) / 2, d = 2e-3, p = B.P(um, tm), nn = B.N(um, tm);
    const tx = B.P(Math.min(B.n - 1, um + d), tm).sub(B.P(Math.max(0, um - d), tm)); tx.addScaledVector(nn, -tx.dot(nn)).normalize();
    const tz = new THREE.Vector3().crossVectors(tx, nn), Lt = B.P(um, tm + d).distanceTo(B.P(um, tm - d)) / (2 * d);
    const sc = Math.min(Math.abs(x1 - x0) / 0.95, Lt * (t1 - t0) / 0.7);
    hp.pts['m' + i] = p.clone().addScaledVector(nn, 0.25).toArray(); hp.nrm['m' + i] = nn.toArray();
    const dg = new THREE.Group(); dg.position.copy(p).addScaledVector(nn, 0.02); dg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tx, nn, tz)); dg.scale.setScalar(sc); g.add(dg);
    DEV[id](dg, tierOf(n), P);
  });
};
