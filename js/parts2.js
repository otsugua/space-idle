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

// ---------- engines ----------
// 1 Chemical · 3 Twin chemical · 5 Nuclear thermal · 8 Solar electric · 11 Nuclear electric · 16 Fusion · 19 Antimatter
PARTS.eng = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('eng', lv), E = out.engines, [ax, ay, az] = hp.aft, M = hp.mounts;
  out.kind = ['chem', 'chem', 'ntr', 'sep', 'nep', 'fus', 'am'][st];
  if (st === 0) {
    E.push(nozzle(g, ax + 0.25, ay, az, hp.aftR * 0.78, hp.aftR * 2.2, { copper: true, ext: lv >= 2 }));
    for (const m of M) podCap(g, m, P);
  } else if (st === 1) {
    for (const m of M) E.push(nozzle(g, m[0] + 0.3, m[1], m[2], m[3] * 0.86, m[3] * 2.3, { copper: true, ext: lv >= 4 }));
    tailPort(g, hp, P);
  } else if (st === 2) {
    // nuclear thermal: the reactor on a short boom behind a shadow shield; hydrogen in the pods
    const Lb = 1.2 + (lv - 5) * 0.35;
    trussS(g, ax, ax - Lb, 0.5, ay, az);
    reactor(g, ax - Lb, ay, az, 0.42, 1.1, 0.75);
    E.push(nozzle(g, ax - Lb - 1.4, ay, az, 0.62, 1.5, { col: 0x5f5b56, ext: lv >= 7 }));
    for (const m of M) podCap(g, m, P);
  } else if (st === 3) {
    // solar electric: Hall thrusters in the pods, roll-out arrays on their outer sides
    const n = lv >= 10 ? 3 : 2;
    for (const m of M) { lathe(g, [[m[3], 0.05], [m[3] * 0.97, 0]], darkM(), m[0], m[1], m[2]); for (let k = 0; k < n; k++) { const a = k / n * TAU + PI / 2; E.push(hall(g, m[0] - 0.02, m[1] + Math.sin(a) * m[3] * 0.48 * (n > 1 ? 1 : 0), m[2] + Math.cos(a) * m[3] * 0.48 * (n > 1 ? 1 : 0), m[3] * 0.38)); } }
    const span = lv >= 10 ? 7.2 : lv >= 9 ? 6 : 4.6;
    for (const p of hp.pods) solar(g, p.xm, p.y + p.r * 0.2, p.z + Math.sign(p.z) * p.r * 0.9, span, 1.9, Math.sign(p.z));
    tailPort(g, hp, P);
  } else if (st === 4) {
    // nuclear electric: ion thrusters in the pods; a long boom, radiators along it, the reactor at its far end
    const Lb = 3.6 + (lv - 11) * 0.6, rh = 1.3 + (lv - 11) * 0.2;
    for (const m of M) { lathe(g, [[m[3], 0.05], [m[3] * 0.97, 0]], darkM(), m[0], m[1], m[2]); E.push(gridded(g, m[0] - 0.02, m[1], m[2], m[3] * 0.82, lv >= 13 ? 0xb594ff : 0x8fa8ff)); }
    trussS(g, ax, ax - Lb, 0.5, ay, az);
    for (const s of [1, -1]) radiatorS(g, ax - 0.5, ay, az + s * 0.28, Lb - 1.4, rh, s, 1);
    reactor(g, ax - Lb, ay, az, 0.38, 0.9, 0.62);
    lathe(g, [[0.4, 0], [0.42, -0.4], [0.02, -0.5]], darkM(), ax - Lb - 1.22, ay, az);
    tailPort(g, hp, P);
  } else if (st === 5) {
    // fusion: a ring of fuel spheres, then the magnetic nozzle, a bowl of field coils where the pellets burn
    trussS(g, ax, ax - 1.1, 0.6, ay, az);
    const nb = lv >= 18 ? 8 : 6; for (let k = 0; k < nb; k++) { const a = k / nb * TAU; sphereS(g, 0.42, ax - 1.3, ay + Math.sin(a) * 1.05, az + Math.cos(a) * 1.05, P('alt', jit(k + 500))); }
    X(mesh(cyl(0.5, 0.5, 1.6, 20), sm(0x6b6762, { r: 0.4, m: 0.7 }), ax - 1.6, ay, az, g));
    const R = lv >= 17 ? 2.4 : 2.0, bx = ax - 2.4;
    const bowl = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 1.2; bowl.push([Math.sin(a) * R, -R + Math.cos(a) * R]); }
    lathe(g, bowl.map(([r, d]) => [r, R + d]), sm(0x8a857d, { r: 0.4, m: 0.6, side: THREE.DoubleSide }), bx, ay, az);
    for (const a of [0.35, 0.75, 1.1]) { const h = mesh(torus(Math.sin(a) * R + 0.07, 0.09, 8, 32), copper(), bx - (1 - Math.cos(a)) * R, ay, az, g); h.rotation.y = PI / 2; }
    for (const m of M) podCap(g, m, P);
    noInk(mesh(new THREE.SphereGeometry(0.28, 12, 8), glow(0xffd9b0, 2.4), bx - R * 0.3, ay, az, g));
    E.push([bx - R * 0.7, ay, az, R * 0.6]);
  } else {
    // antimatter: a magnetic bottle, then a broad mirror that throws the light back
    trussS(g, ax, ax - 2.4, 0.55, ay, az);
    for (let k = 0; k < 4; k++) { const h = mesh(torus(0.6, 0.1, 8, 28), copper(), ax - 0.6 - k * 0.48, ay, az, g); h.rotation.y = PI / 2; }
    noInk(X(mesh(cyl(0.28, 0.28, 1.8, 16), glow(0xb18cff, 1.2), ax - 1.32, ay, az, g)));
    const R = lv >= 20 ? 3.4 : 2.8, bx = ax - 2.6, prof = [];
    for (let i = 0; i <= 18; i++) { const a = i / 18 * 0.75; prof.push([Math.sin(a) * R * 1.5, (1 - Math.cos(a)) * R * 1.5]); }
    lathe(g, prof, sm(0xcfd3d6, { r: 0.12, m: 0.95, side: THREE.DoubleSide }), bx - 0.2, ay, az);
    noInk(mesh(new THREE.SphereGeometry(0.25, 12, 8), glow(0xffffff, 2.6), bx - 1.0, ay, az, g));
    for (const m of M) podCap(g, m, P);
    E.push([bx - 1.0, ay, az, R * 0.5]);
  }
};

// ---------- tanks ----------
// 1 Tank 30 t · 4 Composite tanks 55 t · 9 Ice refinery 125 t · 11 Modular tanks 170 t · 16 Depot 340 t
PARTS.tank = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('tank', lv), b = hp.belly, xm = (b.x0 + b.x1) / 2, Lb = b.x1 - b.x0;
  const pylon = (x, y0, y1, z) => { mesh(box(0.5, y0 - y1, 0.06), P('trim'), x, (y0 + y1) / 2, z, g); };
  if (st === 0) { if (lv >= 2) { const r = 0.32 + (lv - 2) * 0.05, l = Math.min(Lb, 2.2 + (lv - 2) * 0.5); tankS(g, xm, b.y - r * 0.85, 0, r, l, P, 'belly'); } }
  else if (st === 1) {
    // composite overwrapped tanks: carbon fibre, gold bands
    const r = 0.4 + (lv - 4) * 0.025, l = Math.min(Lb + 0.4, 2.6 + (lv - 4) * 0.12);
    for (const s of [1, -1]) tankS(g, xm, b.y - r * 0.7, s * b.w * 0.55, r, l, P, 'belly', { mat: sm(0x2a2a2c, { r: 0.42, m: 0.3, bump: 0.4 }), strap: gold(), cols: 6 });
    if (lv >= 7) radiatorS(g, b.x0 + 0.2, b.y - 0.05, 0, 1.4, 0.7, 1);
  } else if (st === 2) {
    // the ice refinery: a melter and an electrolyser, spheres of hydrogen and oxygen under the belly
    for (const [dz, r] of [[0.55, 0.5], [-0.55, 0.42]]) sphereS(g, r, xm, b.y - r * 0.9, dz * b.w, P('alt', jit(dz * 9 + 600)));
    const s = hp.spine; tankS(g, (s.x0 + s.x1) / 2 - 0.4, s.y + 0.28, 0, 0.3, 1.6, P, 'trim', { mat: sm(0x5a5652, { r: 0.4, m: 0.6 }) });
    radiatorS(g, s.x0 + 0.1, s.y + 0.2, 0.35, 1.6, 0.9, 1, 1); radiatorS(g, s.x0 + 0.1, s.y + 0.2, -0.35, 1.6, 0.9, -1, 1);
  } else if (st === 3) {
    // modular drop tanks on pylons
    const n = lv >= 13 ? 4 : 2, r = 0.42 + (lv - 11) * 0.03, l = 2.6 + (lv - 11) * 0.25;
    for (let k = 0; k < n; k++) { const z = (n === 2 ? (k ? 1 : -1) * 0.62 : [-1.5, -0.5, 0.5, 1.5][k] * 0.62) * b.w, y = b.y - 0.45 - r; pylon(xm, b.y, y + r * 0.6, z); tankS(g, xm, y, z, r, l, P, k % 2 ? 'alt' : 'hull'); }
  } else {
    // the depot: big insulated tanks wrapped in gold foil, held on a frame under the ship
    const n = lv >= 18 ? 3 : 2, r = 0.75 + (lv - 16) * 0.06, l = Math.max(4, Lb + 1.6);
    for (let k = 0; k < n; k++) { const z = (k - (n - 1) / 2) * (r * 2.15), y = b.y - 0.55 - r; pylon(xm - l * 0.25, b.y, y + r * 0.7, z); pylon(xm + l * 0.25, b.y, y + r * 0.7, z); tankS(g, xm, y, z, r, l, P, 'hull', { mat: gold(), strap: P('trim'), cols: 6 }); }
  }
};

// ---------- shields ----------
// 1 Whipple shield · 4 Water walls · 7 Titanium vault · 11 Heavy shielding · 15 Magnetic shield · 18 Dust shield
PARTS.shield = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('shield', lv), B = hp.body, Z = hp.armour;
  const layer = (zones, m, off, nx, ny, gap) => { for (const [x0, x1, t0, t1] of zones) { const u0 = B.u(x0), u1 = B.u(x1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) patch(B, g, u0 + (u1 - u0) * i / nx, u0 + (u1 - u0) * (i + 1) / nx, t0 + (t1 - t0) * j / ny, t0 + (t1 - t0) * (j + 1) / ny, typeof m === 'function' ? m(i, j) : m, { off, gap, res: 0.08 }); } };
  if (st === 0) {
    // Whipple: thin aluminium bumpers held off the hull, so a grain of dust vaporises before it reaches the wall
    const al = sm(0xb3b1ab, { r: 0.42, m: 0.7 }); al.userData.noCast = true;
    layer(Z.slice(0, lv >= 3 ? 4 : lv >= 2 ? 3 : 2), al, 0.11, 3, 2, 0.05);
  } else if (st === 1) {
    // water walls: bladders of water in quilted fabric, the best shield for its mass against solar particles
    const f = fabric(); f.userData.noCast = true;
    layer(Z.slice(0, 4 + (lv - 4)), f, 0.08, 6, 3, 0.03);
  } else if (st === 2) {
    const t = ti(); t.userData.noCast = true; layer(Z.slice(0, 3 + (lv - 7)), t, 0.07, 3, 2, 0.04);
  } else if (st === 3) {
    const c = (i, j) => { const m = sm(tint2(0x3a3a3c, 0.9 + ((i * 7 + j * 3) % 5) * 0.04), { r: 0.75, m: 0.1, bump: 0.3 }); m.userData.noCast = true; return m; };
    layer(Z, c, 0.09, 5, 3, 0.035);
  } else if (st === 4) {
    // superconducting coils: a field strong enough to turn charged particles aside
    const n = lv >= 16 ? 3 : 2, r = hp.wide + 0.6 + (lv - 15) * 0.15;
    for (let k = 0; k < n; k++) { const x = hp.coils[0] + (hp.coils[1] - hp.coils[0]) * (n === 1 ? 0.5 : k / (n - 1)); const h = mesh(torus(r, 0.12, 10, 40), white(), x, hp.coilY, 0, g); h.rotation.y = PI / 2;
      const hc = mesh(torus(r, 0.07, 8, 40), copper(), x - 0.13, hp.coilY, 0, g); hc.rotation.y = PI / 2;
      for (let s = 0; s < 4; s++) { const a = s / 4 * TAU + PI / 4; tube(g, [x, hp.coilY + Math.sin(a) * hp.wide * 0.7, Math.cos(a) * hp.wide * 0.7], [x, hp.coilY + Math.sin(a) * (r - 0.1), Math.cos(a) * (r - 0.1)], 0.04, steel()); } }
  } else {
    // a dust shield ahead of the bow: at a tenth of light speed a grain of dust strikes like a bullet
    const [nx, ny] = hp.nose, R = 1.5 + (lv - 18) * 0.35;
    tube(g, [nx - 0.2, ny, 0], [nx + 2.2, ny, 0], 0.06, steel()); trussS(g, nx, nx + 2.0, 0.3, ny, 0);
    const prof = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 0.35; prof.push([Math.sin(a) * R * 3, (1 - Math.cos(a)) * R * 3]); }
    lathe(g, prof, sm(0xa8a49a, { r: 0.45, m: 0.75, side: THREE.DoubleSide }), nx + 2.6, ny, 0);
    const h = mesh(torus(R * 3 * Math.sin(0.35), 0.06, 6, 40), darkM(), nx + 2.6 - (1 - Math.cos(0.35)) * R * 3, ny, 0, g); h.rotation.y = PI / 2;
  }
};
const tint2 = (c, k) => { const q = new THREE.Color(c); q.multiplyScalar(k); return q.getHex(); };

// ---------- capture ----------
// 1 Capture tether · 2 Two tethers · 5 Net and turret · 8 Robot arm · 11 Drones and furnace · 15 Swarm and refinery · 18 Capture bag
function launcher(g, x, y, z, P, out) {
  X(mesh(cyl(0.11, 0.13, 0.9, 16), darkM(), x, y, z, g)); X(mesh(cyl(0.16, 0.16, 0.18, 16), P('accent'), x - 0.3, y, z, g));
  const drum = mesh(cyl(0.2, 0.2, 0.2, 18), steel(), x - 0.55, y, z, g); drum.rotation.x = PI / 2;
  const tip = mesh(new THREE.ConeGeometry(0.08, 0.26, 12), sm(0xd5582b, { r: 0.45, m: 0.3 }), x + 0.55, y, z, g); tip.rotation.z = -PI / 2;
  out.tips.push([x + 0.68, y, z]);
}
function drone(g, x, y, z, s, P) {
  const B = body([{ x: -0.35, w: 0.05, t: 0.04 }, { x: -0.2, w: 0.24, t: 0.14, b: 0.1 }, { x: 0.18, w: 0.24, t: 0.14, b: 0.1 }, { x: 0.34, w: 0.05, t: 0.04 }]);
  const gg = sub(g, x, y, z); gg.scale.setScalar(s);
  skin(B, gg, { rows: [0, 1.5, B.n - 1], cols: evenCols(4, PI / 4), paint: (r, c, p, n, id) => P(r ? 'accent' : 'alt', jit(id + 700)), gap: 0.012 });
  noInk(mesh(new THREE.SphereGeometry(0.04, 8, 6), glow(0x8af5ff, 1.8), 0.3, 0, 0, gg));
  for (const dz of [-0.28, 0.28]) X(mesh(cyl(0.06, 0.08, 0.1, 10), darkM(), -0.05, 0, dz, gg));
}
PARTS.grab = (g, hp, lv, L, out) => {
  const P = painter(L), st = stageOf('grab', lv), [cx, cy, cz] = hp.chin, b = hp.belly;
  if (st === 0) launcher(g, cx, cy - 0.12, cz, P, out);
  else if (st === 1) for (const s of [1, -1]) launcher(g, cx, cy - 0.12, s * 0.42, P, out);
  else if (st === 2) {
    // a turret under the chin: a net canister and a harpoon in one mount that turns
    const t = mesh(new THREE.SphereGeometry(0.42, 24, 12, 0, TAU, PI / 2, PI / 2), P('trim'), cx, cy, cz, g);
    X(mesh(cyl(0.2, 0.22, 0.7, 18), P('accent'), cx + 0.35, cy - 0.28, 0.16, g)); launcher(g, cx + 0.2, cy - 0.3, -0.2, P, out);
  } else if (st === 3 || st === 4 || st === 5) {
    // a jointed arm, folded under the belly, with a three-fingered hand
    const y = b.y - 0.18, x0 = b.x0 + 0.4, x1 = cx + 0.2;
    const joint = (x, z) => { const j = mesh(cyl(0.16, 0.16, 0.24, 18), steel(), x, y, z, g); return j; };
    joint(x0, 0); tube(g, [x0, y - 0.02, 0], [x1, y - 0.02, 0.3], 0.1, P('alt'), 14); joint(x1, 0.3); tube(g, [x1, y - 0.16, 0.3], [x0 + 0.8, y - 0.2, -0.35], 0.085, P('alt'), 14);
    joint(x0 + 0.8, -0.35); for (const a of [0, 2.1, 4.2]) tube(g, [x0 + 0.8, y - 0.2, -0.35], [x0 + 0.55, y - 0.2 + Math.sin(a) * 0.18, -0.35 + Math.cos(a) * 0.18], 0.03, darkM());
    out.tips.push([x1 + 0.2, y, 0.3]);
    if (st >= 4) { const n = st === 5 ? 4 : 2; for (let k = 0; k < n; k++) drone(g, b.x0 + 0.6 + (k >> 1) * 0.95, b.y - 0.1 - 0.16, ((k & 1) ? -1 : 1) * b.w * 0.7, 1, P); }
    if (st === 5) { const s = hp.spine; mesh(new THREE.CapsuleGeometry(0.24, 0.8, 4, 16), sm(0x5a5652, { r: 0.4, m: 0.6 }), (s.x0 + s.x1) / 2, s.y + 0.25, 0, g).rotation.z = PI / 2; }
  } else {
    // the capture bag, folded in its drum at the bow until a rock is close
    const [nx, ny] = hp.nose;
    X(mesh(cyl(0.65, 0.65, 1.3, 28), fabric(), nx + 0.4, ny, 0, g));
    for (const k of [-0.5, 0, 0.5]) { const h = mesh(torus(0.66, 0.035, 6, 32), P('accent'), nx + 0.4 + k, ny, 0, g); h.rotation.y = PI / 2; }
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; tube(g, [nx - 0.3, ny + Math.sin(a) * 0.3, Math.cos(a) * 0.3], [nx + 1.1, ny + Math.sin(a) * 0.68, Math.cos(a) * 0.68], 0.035, steel()); }
    out.tips.push([nx + 1.1, ny, 0]);
  }
};

// ---------- modules: ten machines, each in its own socket on the hull ----------
// a closed hatch until the first is built; the machine grows at 10, 25, 50, 100 and 200
export const MODS = ['rake', 'drone', 'furnace', 'mond', 'moe', 'driver', 'optic', 'tug', 'plasma', 'seed'];
PARTS.MODS = MODS;
export const tierOf = n => n >= 200 ? 5 : n >= 100 ? 4 : n >= 50 ? 3 : n >= 25 ? 2 : n >= 10 ? 1 : 0;
const pick = (a, T) => a[Math.min(a.length - 1, T)];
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
