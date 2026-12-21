// Ship lab: three new hulls with far more detail than the game's four, and a set of upgrade parts that fit fixed
// hardpoints on each hull. Nose along +x, up +y. Units are metres.
import { LAB } from './w3d.js';
const { THREE, mat, mesh, loft, chamfer, cyl, box, along, decal, glass, metal, lamp, rcs, harpoon, BUILD, MODELS, torus, PAL } = LAB;

const C = { white: 0xe8e2d4, cream: PAL.cream, grey: 0x9c9892, mid: 0x6e6b67, dark: PAL.dark, ink: 0x1b1917, verm: PAL.verm, dred: PAL.dred, ochre: PAL.ochre,
  navy: PAL.navy, slate: PAL.slate, foil: 0xcfa244, tile: 0x2b2927, cell: 0x1b2c52, copper: 0xb9733f, teal: PAL.teal, ti: 0x7d8087 };
const hull = c => mat(c, { r: 0.72 });
const foil = () => mat(C.foil, { r: 0.34, m: 0.55 });
const steel = () => metal();
const dk = () => mat(C.dark, { r: 0.8 });
const ink = () => mat(C.ink, { r: 0.85 });
const cell = () => mat(C.cell, { r: 0.28, m: 0.45 });
const can = () => mat(0x2c2620, { r: 0.2, m: 0.3, e: 0xffb866, ei: 0.34 });
const glowM = (c, i = 1.6) => mat(c, { e: c, ei: i });
const Y = new THREE.Vector3(0, 1, 0);

// ---------- parts ----------
// a tube from a to b
function tube(g, a, b, r, m, s = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const o = mesh(cyl(r, r, L, s), m, 0, 0, 0, g); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(Y, d.normalize()); return o;
}
// a square truss along x, with frames and diagonals
function truss(g, x0, x1, s, y = 0, z = 0, m = steel(), r = 0.035) {
  const h = s / 2, n = Math.max(1, Math.round(Math.abs(x1 - x0) / s)), dx = (x1 - x0) / n;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tube(g, [x0, y + a * h, z + b * h], [x1, y + a * h, z + b * h], r, m);
  for (let k = 0; k <= n; k++) { const x = x0 + k * dx; for (const [a, b, c, d] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) tube(g, [x, y + a * h, z + b * h], [x, y + c * h, z + d * h], r * 0.8, m); }
  for (let k = 0; k < n; k++) { const xa = x0 + k * dx, xb = xa + dx, f = k % 2 ? 1 : -1;
    tube(g, [xa, y + h, z + f * h], [xb, y + h, z - f * h], r * 0.7, m); tube(g, [xa, y - h, z - f * h], [xb, y - h, z + f * h], r * 0.7, m);
    tube(g, [xa, y + f * h, z + h], [xb, y - f * h, z + h], r * 0.7, m); tube(g, [xa, y - f * h, z - h], [xb, y + f * h, z - h], r * 0.7, m); }
}
// a propellant tank along x, with domed ends, two straps and a fill port
function tankX(g, r, L, x, y, z, c = C.white, strap = C.dark) {
  const t = mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, L - 2 * r), 5, 16), hull(c), x, y, z, g); t.rotation.z = Math.PI / 2;
  for (const k of [-0.28, 0.28]) along(mesh(cyl(r * 1.03, r * 1.03, 0.09, 16), mat(strap), x + k * L, y, z, g), 'x');
  along(mesh(cyl(0.07, 0.07, 0.12, 8), steel(), x + L / 2 + 0.03, y, z, g), 'x');
  return t;
}
function ball(g, r, x, y, z, c = C.white) { const s = mesh(new THREE.IcosahedronGeometry(r, 2), hull(c), x, y, z, g); mesh(torus(r * 1.01, 0.035, 6, 20), mat(C.dark), x, y, z, g).rotation.x = Math.PI / 2; return s; }
// a rocket nozzle opening towards -x from (x, y, z): throat radius rt, exit re, length L, with stiffening hoops
function bell(g, x, y, z, rt, re, L, c = 0x77726c, hoops = 3) {
  const m = mat(c, { r: 0.45, m: 0.3 });
  along(mesh(cyl(rt * 1.5, rt * 1.5, rt * 2.2, 12), mat(C.mid, { r: 0.5, m: 0.3 }), x + rt * 1.1, y, z, g), 'x');         // chamber
  along(mesh(new THREE.CylinderGeometry(rt, re, L, 20, 4, true), m, x - L / 2, y, z, g), 'x').material.side = THREE.DoubleSide;
  for (let k = 1; k <= hoops; k++) { const u = k / (hoops + 0.4), rr = rt + (re - rt) * u; const h = mesh(torus(rr + 0.012, 0.022, 5, 20), mat(C.mid, { r: 0.5, m: 0.3 }), x - L * u, y, z, g); h.rotation.y = Math.PI / 2; }
  for (const a of [0.6, 2.7, 4.8]) tube(g, [x + rt * 2.4, y + Math.sin(a) * rt * 2.6, z + Math.cos(a) * rt * 2.6], [x - L * 0.25, y + Math.sin(a) * (rt + (re - rt) * 0.28), z + Math.cos(a) * (rt + (re - rt) * 0.28)], 0.02, steel());
  return [x - L, y, z, re];
}
// a dish antenna looking along dir, on a short stalk
function dish(g, r, x, y, z, rx = 0, rz = 0, c = C.white) {
  const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o);
  const d = mesh(new THREE.SphereGeometry(r * 1.6, 18, 6, 0, Math.PI * 2, 0, 0.68), hull(c), 0, r * 1.6 + 0.05, 0, o); d.rotation.x = Math.PI; d.material.side = THREE.DoubleSide;
  for (const a of [0, 2.1, 4.2]) tube(o, [Math.cos(a) * r * 0.8, 0.25 * r, Math.sin(a) * r * 0.8], [0, r * 0.95, 0], 0.012, steel(), 4);
  mesh(cyl(0.05, 0.07, 0.12, 8), dk(), 0, r * 0.95, 0, o); mesh(cyl(0.035, 0.035, 0.3, 6), steel(), 0, -0.12, 0, o);
  return o;
}
// a solar wing reaching out along z from (x, y, z0): span along z, chord along x, in n panels with cell lines
function wing(g, x, y, z0, span, chord, n = 3, s = 1) {
  const pl = span / n;
  tube(g, [x, y, z0], [x, y, z0 + s * (span + 0.25)], 0.035, steel());
  for (let k = 0; k < n; k++) {
    const zc = z0 + s * (0.3 + (k + 0.5) * pl);
    mesh(box(chord, 0.035, pl - 0.08), cell(), x, y, zc, g);
    mesh(box(chord + 0.06, 0.02, 0.04), mat(C.grey), x, y - 0.01, zc + s * (pl / 2 - 0.04), g);
    for (const q of [-0.25, 0, 0.25]) mesh(box(0.02, 0.04, pl - 0.1), mat(0x3a5590), x + q * chord, y + 0.004, zc, g).userData.noInk = true;
    for (const q of [-0.25, 0.25]) mesh(box(chord - 0.04, 0.04, 0.02), mat(0x3a5590), x, y + 0.004, zc + q * pl, g).userData.noInk = true;
  }
}
// a radiator panel: white, with coolant pipes, in the plane x-y at z (or x-z with flat)
function radiator(g, w, h, x, y, z, flat = false, hot = 0) {
  const c = hot ? 0xd9c9b6 : C.white;
  const p = mesh(flat ? box(w, 0.04, h) : box(w, h, 0.04), mat(c, { r: 0.6, e: hot ? 0xff5a2a : 0, ei: hot * 0.35 }), x, y, z, g);
  const n = Math.max(2, Math.round(w / 0.3));
  for (let k = 0; k < n; k++) { const xx = x - w / 2 + (k + 0.5) * w / n; mesh(flat ? box(0.03, 0.06, h * 0.96) : box(0.03, h * 0.96, 0.06), mat(C.grey), xx, y, z, g).userData.noInk = true; }
  return p;
}
// a round port: a ring frame and its glass (or a dark hatch), facing +z or -z (s), or up (s = 0)
function port(g, r, x, y, z, s = 1, hatch = false) {
  const ring = mesh(torus(r, r * 0.16, 6, 20), dk(), x, y, z, g), d = mesh(cyl(r * 0.92, r * 0.92, 0.05, 20), hatch ? hull(C.grey) : glass(), x, y, z, g);
  if (s) d.rotation.x = Math.PI / 2; else ring.rotation.x = Math.PI / 2;
  if (hatch) { const b = mesh(box(r * 1.2, 0.05, 0.05), dk(), x, y, z, g); if (!s) b.position.y += 0.04; else b.position.z += s * 0.04; }
}
// a handrail: a bar on two posts
function rail(g, a, b, out, r = 0.018) {
  const A = a.map((v, i) => v + out[i]), B = b.map((v, i) => v + out[i]);
  tube(g, A, B, r, mat(C.ochre), 5); tube(g, a, A, r, mat(C.ochre), 5); tube(g, b, B, r, mat(C.ochre), 5);
}
function whip(g, x, y, z, L, lean = 0.2) { tube(g, [x, y, z], [x - lean * L, y + L, z], 0.012, steel(), 4); mesh(new THREE.SphereGeometry(0.03, 6, 4), mat(C.verm), x - lean * L, y + L, z, g); }
// yellow and black hazard blocks along x
function hazard(g, x, y, z, L, h, s = 1, n = 6) { for (let k = 0; k < n; k++) mesh(box(L / n, h, 0.03), mat(k % 2 ? C.ink : C.ochre), x - L / 2 + (k + 0.5) * L / n, y, z + s * 0.02, g).userData.noInk = true; }
// a Hall or ion thruster: a short can with a glowing ring, firing towards -x
function ion(g, x, y, z, r = 0.22, col = 0x6fa8ff) {
  along(mesh(cyl(r, r * 0.9, 0.3, 16), mat(C.mid, { r: 0.5, m: 0.3 }), x, y, z, g), 'x');
  const e = mesh(torus(r * 0.62, r * 0.2, 6, 18), glowM(col, 1.8), x - 0.16, y, z, g); e.rotation.y = Math.PI / 2; e.userData.noInk = true;
  along(mesh(cyl(r * 0.25, r * 0.25, 0.34, 8), dk(), x - 0.02, y, z, g), 'x');
  return [x - 0.2, y, z, r];
}
function boxes(g, list, m) { for (const [w, h, d, x, y, z] of list) mesh(chamfer(w, h, d, Math.min(w, h, d) * 0.18), m(), x, y, z, g); }

// =====================================================================================================
// HULL A · DIPPER: a compact, faceted work pod. Cabin with angled windows, a foil-wrapped service drum.
function dipper(g, name, no) {
  const wh = hull(C.white), cr = hull(C.cream);
  // cabin: a faceted pressure shell, then the nose with its window band
  mesh(chamfer(2.9, 2.5, 2.7, 0.62), wh, 1.0, 0, 0, g);
  mesh(loft([{ x: 2.4, w: 2.6, h: 2.4, y: 0, n: 3.4 }, { x: 3.25, w: 2.15, h: 1.85, y: -0.12, n: 3.2 }, { x: 3.85, w: 1.3, h: 1.0, y: -0.42, n: 2.8 }], 8), wh, 0, 0, 0, g);
  const vis = mesh(loft([{ x: 2.62, w: 2.3, h: 0.95, y: 0.6, n: 3 }, { x: 3.32, w: 1.95, h: 0.78, y: 0.34, n: 3 }, { x: 3.8, w: 1.2, h: 0.45, y: 0.02, n: 2.8 }], 8), can(), 0, 0.06, 0, g); vis.scale.set(1, 1, 1.03);
  for (const z of [-0.42, 0.42]) { tube(g, [2.64, 1.1, z * 1.5], [3.34, 0.76, z * 1.3], 0.05, dk(), 5); tube(g, [3.34, 0.76, z * 1.3], [3.82, 0.28, z * 0.9], 0.05, dk(), 5); }
  mesh(box(0.08, 0.07, 1.95), dk(), 3.34, 0.77, 0, g);
  { const f = mesh(box(0.08, 0.08, 2.1), dk(), 2.66, 1.02, 0, g); f.rotation.x = 0; mesh(box(0.08, 0.08, 1.25), dk(), 3.74, -0.18, 0, g); }
  // armour tiles on the flanks, in two rows with gaps; a vermilion band; the name
  for (const s of [1, -1]) {
    for (const [x, y, w, h] of [[0.2, 0.62, 1.1, 0.72], [1.4, 0.62, 1.1, 0.72], [0.2, -0.22, 1.1, 0.78], [1.4, -0.22, 1.1, 0.78]]) mesh(box(w, h, 0.07), cr, x, y, s * 1.37, g);
    mesh(box(2.5, 0.16, 0.05), mat(C.verm), 0.8, -0.78, s * 1.37, g);
    port(g, 0.26, 1.4, 0.62, s * 1.41, s);
    rail(g, [-0.2, 1.02, s * 1.2], [1.9, 1.02, s * 1.2], [0, 0.1, s * 0.12]);
    hazard(g, 0.2, -1.0, s * 1.3, 1.0, 0.1, s, 6);
  }
  // roof: hatch, plates, antennas, star trackers
  mesh(chamfer(2.3, 0.12, 1.7, 0.04), cr, 0.9, 1.3, 0, g);
  port(g, 0.4, 1.3, 1.38, 0, 0, true);
  boxes(g, [[0.45, 0.22, 0.4, 0.15, 1.45, 0.55], [0.3, 0.3, 0.3, 0.2, 1.48, -0.55]], dk);
  dish(g, 0.38, -0.1, 1.62, -0.5, 0.25, 0.35);
  whip(g, 0.5, 1.36, -0.75, 0.9); whip(g, 2.0, 1.3, 0.7, 0.6, 0.1);
  // belly: equipment, a floodlight bar
  boxes(g, [[1.3, 0.28, 1.2, 0.6, -1.36, 0], [0.5, 0.22, 0.5, 1.75, -1.3, 0.5], [0.5, 0.22, 0.5, 1.75, -1.3, -0.5]], dk);
  for (const z of [0.85, -0.85]) mesh(box(0.14, 0.2, 0.3), lamp(), 3.5, -0.62, z, g);
  // docking collar and service drum, wrapped in foil, with radiators and thrusters
  along(mesh(cyl(1.02, 1.12, 0.32, 16), dk(), -0.6, 0, 0, g), 'x');
  along(mesh(cyl(1.18, 1.18, 1.9, 8), foil(), -1.7, 0, 0, g), 'x');
  for (const x of [-0.82, -2.6]) along(mesh(cyl(1.23, 1.23, 0.12, 8), mat(C.mid), x, 0, 0, g), 'x');
  for (const a of [Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4]) { const p = radiator(g, 1.45, 0.8, -1.7, Math.sin(a) * 1.16, Math.cos(a) * 1.16); p.rotation.x = Math.PI / 2 - a; }
  for (const [y, z] of [[1.24, 0], [-1.24, 0], [0, 1.24], [0, -1.24]]) rcs(g, -2.2, y * 1.02, z * 1.02);
  for (const [y, z] of [[0.9, 0.9], [-0.9, -0.9]]) rcs(g, 2.2, y * 1.25, z * 1.3);
  boxes(g, [[0.5, 0.2, 0.36, -1.25, 1.2, 0], [0.4, 0.2, 0.3, -1.3, -1.2, 0]], dk);
  along(mesh(cyl(1.0, 0.55, 0.5, 8), mat(C.mid), -2.9, 0, 0, g), 'x');
  tube(g, [-0.8, 0.6, 1.02], [-2.6, 0.6, 1.02], 0.03, mat(C.copper)); tube(g, [-0.8, -0.6, -1.02], [-2.6, -0.6, -1.02], 0.03, mat(C.copper));
  const d = decal(name, 1.9, 0.34); d.position.set(0.75, 0.62, 1.42); g.add(d);
  const d2 = decal(no, 0.6, 0.48, '#e0592f', '800 120px "Saira Condensed", Jost, sans-serif'); d2.position.set(0.0, -0.2, 1.42); g.add(d2);
  return { skin: [{ p: [0.9, 1.07, 1.17], n: [0.707, 0.707], w: 2.3, h: 0.78 }, { p: [0.9, 1.07, -1.17], n: [0.707, -0.707], w: 2.3, h: 0.78 }, { p: [0.9, -1.07, 1.17], n: [-0.707, 0.707], w: 2.3, h: 0.78 }, { p: [0.9, -1.07, -1.17], n: [-0.707, -0.707], w: 2.3, h: 0.78 }],
    aft: [-3.15, 0, 0], aftR: 0.55, mid: { x0: -2.55, x1: -0.85, r: 1.3 }, cab: { x0: -0.4, x1: 2.5, r: 1.65, y: 0 }, nose: 3.9, chin: [2.3, -1.4, 0.55], top: [0.6, 1.45, 0], star: [-0.3, 0.2, 1.42],
    pts: { eng: [-3.4, 0, 0.3], tank: [-1.7, -1.3, 1.0], shield: [1.6, 1.2, 1.2], grab: [2.6, -1.4, 0.6] } };
}

// HULL B · SHRIKE: a lifting-body shuttlecraft. White above, dark tiles below, payload doors open as radiators.
function shrike(g, name, no) {
  const wh = hull(C.white), cr = hull(C.cream), tl = mat(C.tile, { r: 0.9 });
  const S = [{ x: -3.3, w: 3.3, h: 1.75, y: 0.12, n: 5 }, { x: -1.2, w: 3.5, h: 1.9, y: 0.1, n: 5 }, { x: 1.2, w: 3.1, h: 1.75, y: 0.05, n: 4.2 }, { x: 2.9, w: 2.1, h: 1.25, y: -0.12, n: 3.4 }, { x: 4.0, w: 1.0, h: 0.65, y: -0.3, n: 2.8 }, { x: 4.45, w: 0.35, h: 0.25, y: -0.38, n: 2.4 }];
  mesh(loft(S, 12), wh, 0, 0, 0, g);
  mesh(loft(S.map(s => ({ x: s.x - 0.01, w: s.w * 1.012, h: s.h * 0.42, y: s.y - s.h * 0.3, n: s.n })), 12), tl, 0, 0, 0, g);
  mesh(loft([{ x: 3.7, w: 1.25, h: 0.82, y: -0.3, n: 2.8 }, { x: 4.5, w: 0.36, h: 0.27, y: -0.38, n: 2.4 }], 12), tl, 0, 0, 0, g);
  // canopy with frames
  const CS = [{ x: 1.3, w: 1.75, h: 0.55, y: 0.82, n: 3 }, { x: 2.3, w: 1.55, h: 0.62, y: 0.62, n: 3 }, { x: 3.25, w: 1.0, h: 0.42, y: 0.28, n: 2.8 }];
  mesh(loft(CS.map(q => ({ ...q, w: q.w + 0.2, h: q.h * 0.55, y: q.y - 0.13 })), 10), dk(), 0, 0, 0, g);
  mesh(loft(CS, 10), can(), 0, 0, 0, g);
  tube(g, [1.3, 1.1, 0], [2.3, 0.945, 0], 0.045, dk(), 5); tube(g, [2.3, 0.945, 0], [3.25, 0.5, 0], 0.045, dk(), 5);
  mesh(box(0.07, 0.06, 1.4), dk(), 1.85, 1.01, 0, g); mesh(box(0.07, 0.06, 1.15), dk(), 2.75, 0.74, 0, g);
  // stub wings with tip fins, elevons, leading-edge tiles
  for (const s of [1, -1]) {
    const w = new THREE.Group(); w.position.set(-1.6, -0.25, s * 1.6); w.rotation.x = -s * 0.3; g.add(w);
    const sh = new THREE.Shape(); sh.moveTo(1.9, 0); sh.lineTo(0.2, 1.7); sh.lineTo(-1.5, 1.7); sh.lineTo(-1.7, 0); sh.closePath();
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }); wg.rotateX(s > 0 ? Math.PI / 2 : -Math.PI / 2); wg.translate(0, s > 0 ? 0.08 : -0.08, 0);
    mesh(wg, wh, 0, 0, 0, w);
    const le = tube(w, [1.92, 0, 0], [0.2, 0, s * 1.72], 0.09, tl, 6);
    mesh(box(1.5, 0.05, 0.42), cr, -0.9, 0.09, s * 1.2, w); mesh(box(1.55, 0.06, 0.05), dk(), -0.9, 0.09, s * 0.98, w);
    const fin = mesh(chamfer(1.2, 0.75, 0.08, 0.03), wh, -0.85, 0.42, s * 1.66, w); fin.rotation.x = -s * 0.2; mesh(box(1.2, 0.12, 0.09), mat(C.verm), -0.85, 0.74, s * 1.73, w).rotation.x = -s * 0.2;
    rcs(w, 0.4, 0.14, s * 1.2);
    mesh(box(4.6, 0.13, 0.04), mat(C.verm), 0.2, 0.34, s * 1.71, g);
    port(g, 0.2, 0.4, 0.55, s * 1.66, s);
    hazard(g, -2.4, 0.0, s * 1.68, 1.0, 0.1, s, 6);
  }
  // payload doors, closed: each carries a radiator on its back; a seam and latches between them
  for (const s of [1, -1]) { mesh(chamfer(3.3, 0.1, 0.8, 0.03), cr, -1.0, 1.04, s * 0.43, g); radiator(g, 3.0, 0.56, -1.0, 1.11, s * 0.43, true); }
  mesh(box(3.3, 0.12, 0.05), dk(), -1.0, 1.05, 0, g); for (const x of [-2.3, -1.0, 0.3]) mesh(box(0.14, 0.06, 0.22), mat(C.ochre), x, 1.12, 0, g);
  boxes(g, [[0.5, 0.26, 0.5, -2.95, 1.1, -0.45]], foil);
  dish(g, 0.3, -2.95, 1.2, 0.4, 0.2, 0.3); whip(g, 0.85, 1.0, 0.55, 0.7);
  // aft: body flap, engine pod, thrusters
  mesh(chamfer(0.5, 1.5, 2.9, 0.2), mat(C.mid), -3.5, 0.15, 0, g);
  mesh(box(0.9, 0.07, 2.4), tl, -3.9, -0.68, 0, g);
  for (const z of [1.25, -1.25]) { along(mesh(cyl(0.3, 0.36, 0.8, 10), mat(C.mid), -3.5, 0.75, z, g), 'x'); rcs(g, -3.8, 0.75, z); }
  for (const z of [0.5, -0.5]) rcs(g, 3.55, 0.12, z * 0.9);
  for (const z of [0.6, -0.6]) mesh(box(0.12, 0.16, 0.26), lamp(), 3.75, -0.42, z, g);
  const d = decal(name, 1.9, 0.34); d.position.set(-0.6, 0.6, 1.76); g.add(d);
  const d2 = decal(no, 0.6, 0.48, '#e0592f', '800 120px "Saira Condensed", Jost, sans-serif'); d2.position.set(1.45, 0.62, 1.6); g.add(d2);
  return { skin: [{ p: [1.95, 0.66, 1.02], n: [0.78, 0.62], w: 1.7, h: 0.5 }, { p: [1.95, 0.66, -1.02], n: [0.78, -0.62], w: 1.7, h: 0.5 }, { p: [-1.0, 0.86, 1.42], n: [0.72, 0.69], w: 2.8, h: 0.5 }, { p: [-1.0, 0.86, -1.42], n: [0.72, -0.69], w: 2.8, h: 0.5 }],
    aft: [-3.75, 0.1, 0], aftR: 0.5, mid: { x0: -2.9, x1: -0.2, r: 1.85, flat: -0.95 }, cab: { x0: 0.6, x1: 3.2, r: 1.75, ry: 1.2, rz: 1.85, y: 0.05 }, nose: 4.5, chin: [2.3, -0.75, 0.45], top: [-0.4, 1.16, 0], star: [-2.2, 0.55, 1.76],
    pts: { eng: [-4.0, 0.1, 0.3], tank: [-1.6, -0.9, 1.2], shield: [2.0, 0.9, 1.1], grab: [2.6, -0.8, 0.5] } };
}

// HULL C · HERON: a crew sphere with a glazed cupola, on a truss spine that carries everything else.
function heron(g, name, no) {
  const wh = hull(C.white), cr = hull(C.cream);
  // the crew sphere, with a waist band, hatch, portholes and handrails
  mesh(new THREE.IcosahedronGeometry(1.45, 2), wh, 2.0, 0, 0, g);
  { const b = mesh(torus(1.44, 0.06, 6, 28), mat(C.verm), 2.0, 0, 0, g); b.rotation.y = Math.PI / 2; const b2 = mesh(torus(1.2, 0.05, 6, 24), dk(), 1.2, 0, 0, g); b2.rotation.y = Math.PI / 2; }
  for (const s of [1, -1]) { port(g, 0.3, 1.75, 0.35, s * 1.42, s, s < 0); rail(g, [1.3, 0.95, s * 0.85], [2.5, 0.95, s * 0.85], [0, 0.12, s * 0.1]); rail(g, [1.5, -0.75, s * 1.1], [2.4, -0.75, s * 1.1], [0, -0.06, s * 0.14]); }
  port(g, 0.34, 1.9, 1.45, 0, 0, true);
  // the cupola: six trapezoid panes round a circular one, with a frame
  along(mesh(cyl(0.52, 1.06, 0.62, 6), can(), 3.5, 0, 0, g), 'x');
  along(mesh(cyl(0.5, 0.5, 0.06, 6), can(), 3.83, 0, 0, g), 'x');
  for (let k = 0; k < 6; k++) { const a = (k + 0.0) / 6 * Math.PI * 2; tube(g, [3.2, Math.cos(a) * 1.07, Math.sin(a) * 1.07], [3.83, Math.cos(a) * 0.53, Math.sin(a) * 0.53], 0.045, dk(), 5); }
  { const r1 = mesh(torus(0.53, 0.05, 6, 6), dk(), 3.83, 0, 0, g); r1.rotation.y = Math.PI / 2; const r2 = mesh(torus(1.08, 0.07, 6, 6), dk(), 3.19, 0, 0, g); r2.rotation.y = Math.PI / 2; }
  for (const z of [0.75, -0.75]) mesh(box(0.14, 0.18, 0.26), lamp(), 3.05, -1.08, z, g);
  // adapter, then an eight-sided equipment bay in foil with radiators and thrusters
  along(mesh(cyl(1.0, 0.82, 0.5, 16), dk(), 0.45, 0, 0, g), 'x');
  along(mesh(cyl(0.95, 0.95, 1.3, 8), foil(), -0.45, 0, 0, g), 'x');
  for (const x of [0.18, -1.08]) along(mesh(cyl(1.0, 1.0, 0.1, 8), mat(C.mid), x, 0, 0, g), 'x');
  for (const a of [Math.PI / 2, -Math.PI / 2]) { const p = radiator(g, 1.0, 0.62, -0.45, Math.sin(a) * 0.93, 0); p.rotation.x = Math.PI / 2 - a; }
  for (const [y, z] of [[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) rcs(g, -0.45, y * 1.04, z * 1.04);
  // two small solar wings on the bay
  for (const s of [1, -1]) wing(g, -0.45, 0, s * 0.95, 2.3, 0.95, 2, s);
  // the spine, with cable runs, avionics boxes and an antenna mast
  truss(g, -1.1, -3.5, 0.62);
  tube(g, [-1.1, 0.24, 0.2], [-3.5, 0.24, 0.2], 0.03, mat(C.copper)); tube(g, [-1.1, -0.24, -0.2], [-3.5, -0.24, -0.2], 0.03, mat(C.ochre));
  boxes(g, [[0.5, 0.3, 0.4, -1.6, 0.46, 0], [0.4, 0.26, 0.36, -2.7, -0.44, 0]], dk);
  tube(g, [-2.2, 0.31, 0], [-2.2, 1.25, 0], 0.03, steel()); dish(g, 0.42, -2.2, 1.3, 0, 0, 0.5);
  whip(g, 0.9, 1.1, 0.3, 0.9); whip(g, -0.9, 0.95, -0.2, 0.7, 0.1);
  mesh(chamfer(0.16, 1.0, 1.0, 0.2), mat(C.mid), -3.56, 0, 0, g);
  hazard(g, -0.45, -0.99, 0, 1.0, 0.1, 0, 6);
  const d = decal(name, 1.7, 0.3); d.position.set(2.0, 0.0, 1.47); d.scale.set(0.8, 0.8, 1); g.add(d);
  const d2 = decal(no, 0.6, 0.48, '#e0592f', '800 120px "Saira Condensed", Jost, sans-serif'); d2.position.set(2.6, -0.5, 1.3); d2.rotation.y = 0.35; g.add(d2);
  return { skin: [{ p: [2.0, 1.04, 1.24], n: [0.64, 0.77], w: 1.5, h: 0.85 }, { p: [2.0, 1.04, -1.24], n: [0.64, -0.77], w: 1.5, h: 0.85 }, { p: [2.0, -1.04, 1.24], n: [-0.64, 0.77], w: 1.5, h: 0.85 }, { p: [2.0, -1.04, -1.24], n: [-0.64, -0.77], w: 1.5, h: 0.85 }],
    aft: [-3.65, 0, 0], aftR: 0.45, mid: { x0: -3.4, x1: -1.25, r: 0.5 }, cab: { x0: 0.6, x1: 3.2, r: 1.75, y: 0 }, nose: 3.9, chin: [2.6, -1.2, 0.45], top: [-1.6, 0.6, 0], star: [1.2, 0.5, 1.3],
    pts: { eng: [-3.9, 0, 0.3], tank: [-2.3, -0.7, 0.6], shield: [2.2, 1.3, 0.9], grab: [2.8, -1.3, 0.5] } };
}

// =====================================================================================================
// The upgrade parts. Each system has a few visible stages, tied to its levels, and always fits the same hardpoint.
export const STAGES = {
  eng: [[1, 'Chemical', 'RL10 hydrogen-oxygen'], [3, 'Twin chemical', 'two engines'], [5, 'Nuclear thermal', 'NERVA'], [8, 'Solar electric', 'Hall thrusters'], [11, 'Nuclear electric', 'ion engines and radiators'], [16, 'Fusion', 'magnetic nozzles'], [19, 'Antimatter', 'antimatter-heated plasma']],
  tank: [[1, 'Tank', '30 t'], [4, 'Composite tanks', '55 t'], [9, 'Ice refinery', '125 t'], [11, 'Modular tanks', '170 t'], [16, 'Depot', '340 t']],
  shield: [[1, 'Whipple shield', 'thin bumper plates'], [4, 'Water walls', 'water and polyethylene'], [7, 'Titanium vault', 'storm shelter'], [11, 'Heavy shielding', 'a collar of plates'], [15, 'Magnetic shield', 'superconducting coils'], [18, 'Dust shield', 'ceramic nose armour']],
  grab: [[1, 'Electron beam', 'one emitter'], [2, 'Twin beams', 'one in each pod'], [5, 'Focusing coils', 'longer reach'], [8, 'Heavy emitters', 'heavier rocks'], [11, 'Beam furnace', 'heats the rock'], [15, 'Plasma beam', 'breaks up rubble'], [18, 'Field net', 'a whole cluster']]
};
export const stageOf = (sys, lv) => { let k = 0; STAGES[sys].forEach((s, i) => { if (lv >= s[0]) k = i; }); return k; };

function engines(g, hp, lv, out) {
  const [ax, ay] = hp.aft, st = stageOf('eng', lv), E = [];
  const plate = (x, r) => along(mesh(cyl(r, r, 0.1, 12), mat(C.mid), x, ay, 0, g), 'x');
  if (st === 0) { const L = lv >= 2 ? 1.25 : 0.95; E.push(bell(g, ax - 0.25, ay, 0, 0.14, lv >= 2 ? 0.6 : 0.5, L)); if (lv >= 2) { const h = mesh(torus(0.5, 0.035, 6, 20), mat(C.verm), ax - 0.25 - L * 0.72, ay, 0, g); h.rotation.y = Math.PI / 2; } }
  else if (st === 1) { plate(ax - 0.05, 0.95); for (const z of [0.5, -0.5]) E.push(bell(g, ax - 0.3, ay, z, 0.13, 0.46, 1.1, lv >= 4 ? C.copper : 0x77726c, lv >= 4 ? 5 : 3)); for (const z of [0.5, -0.5]) ball(g, 0.2, ax + 0.0, ay + 0.55, z * 0.6, C.grey); }
  else if (st === 2) {
    // nuclear thermal: the reactor is held away on a short truss behind a shadow shield
    truss(g, ax, ax - 1.3, 0.5, ay); along(mesh(cyl(0.72, 0.6, 0.22, 16), mat(C.ink), ax - 1.4, ay, 0, g), 'x');
    along(mesh(cyl(0.5, 0.5, 1.15, 14), mat(C.mid, { r: 0.55, m: 0.25 }), ax - 2.1, ay, 0, g), 'x');
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; along(mesh(cyl(0.07, 0.07, 0.9, 6), mat(C.grey), ax - 2.1, ay + Math.sin(a) * 0.53, Math.cos(a) * 0.53, g), 'x'); }
    for (const x of [ax - 1.56, ax - 2.64]) along(mesh(cyl(0.56, 0.56, 0.08, 14), mat(C.verm), x, ay, 0, g), 'x');
    E.push(bell(g, ax - 2.75, ay, 0, 0.17, lv >= 6 ? 0.72 : 0.8, 1.4, lv >= 7 ? 0x8f8a80 : 0x77726c, 4));
    tube(g, [ax, ay + 0.3, 0.1], [ax - 1.6, ay + 0.52, 0.1], 0.035, mat(C.copper));
  } else if (st === 3) {
    // solar electric: two large wings and a plate of Hall thrusters
    plate(ax - 0.08, 0.85); const n = lv >= 10 ? 6 : lv >= 9 ? 4 : 3;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + 0.5; E.push(ion(g, ax - 0.3, ay + Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0.2, lv >= 10 ? 0x8fd0ff : 0x6fa8ff)); }
    for (const s of [1, -1]) wing(g, ax + 0.35, ay, s * (hp.aftR + 0.5), lv >= 9 ? 6.4 : 5.2, 1.7, lv >= 9 ? 5 : 4, s);
    for (const z of [0.4, -0.4]) ball(g, 0.24, ax + 0.15, ay - 0.72, z, C.grey);
  } else if (st === 4) {
    // nuclear electric: thrusters on outriggers, a long boom with radiators, the reactor at its far end
    const L = 4.2 + (lv - 11) * 0.55, n = lv >= 14 ? 3 : 2;
    for (const s of [1, -1]) { tube(g, [ax, ay, s * 0.3], [ax - 0.2, ay, s * 1.7], 0.05, steel()); for (let k = 0; k < n; k++) E.push(ion(g, ax - 0.4, ay + (k - (n - 1) / 2) * 0.6, s * 1.7, 0.26, lv >= 13 ? 0xc79bff : 0x7fb4ff)); mesh(chamfer(0.3, 0.6 * n, 0.5, 0.08), mat(C.mid), ax - 0.15, ay, s * 1.7, g); }
    truss(g, ax, ax - L, 0.5, ay);
    const rw = L - 1.6, rh = 1.3 + (lv - 11) * 0.22;
    for (const s of [1, -1]) { const p = radiator(g, rw, rh, ax - 0.5 - rw / 2, ay + s * (0.3 + rh / 2), 0, false, 1); tube(g, [ax - 0.5, ay + s * (0.3 + rh), 0], [ax - 0.5 - rw, ay + s * (0.3 + rh), 0], 0.03, mat(C.copper)); }
    along(mesh(cyl(0.3, 0.75, 0.5, 14), mat(C.ink), ax - L - 0.05, ay, 0, g), 'x');
    along(mesh(cyl(0.42, 0.42, 1.0, 12), mat(C.mid, { r: 0.5, m: 0.3 }), ax - L - 0.85, ay, 0, g), 'x'); along(mesh(cyl(0.47, 0.47, 0.1, 12), mat(C.verm), ax - L - 0.45, ay, 0, g), 'x');
    mesh(new THREE.SphereGeometry(0.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.mid), ax - L - 1.35, ay, 0, g).rotation.z = Math.PI / 2;
  } else if (st === 5) {
    // fusion pulse: a ring of fuel spheres, then a great bowl with field coils where the pellets burn
    truss(g, ax, ax - 1.0, 0.6, ay);
    const nb = lv >= 18 ? 8 : 6; for (let k = 0; k < nb; k++) { const a = k / nb * Math.PI * 2; ball(g, 0.5, ax - 1.3, ay + Math.sin(a) * 1.15, Math.cos(a) * 1.15, C.cream); }
    along(mesh(cyl(0.55, 0.55, 1.6, 12), mat(C.mid), ax - 1.6, ay, 0, g), 'x');
    const R = lv >= 17 ? 2.5 : 2.1, bx = ax - 2.5;
    const bowl = mesh(new THREE.SphereGeometry(R, 24, 8, 0, Math.PI * 2, 0, 1.25), mat(0x8c867c, { r: 0.4, m: 0.35 }), bx - R * 0.95, ay, 0, g); bowl.rotation.z = -Math.PI / 2; bowl.material.side = THREE.DoubleSide;
    for (const [u, c] of [[0.35, C.copper], [0.75, C.copper], [1.1, C.copper]]) { const h = mesh(torus(Math.sin(u) * R + 0.06, 0.09, 6, 28), mat(c, { r: 0.4, m: 0.5 }), bx - R * 0.95 + Math.cos(u) * R, ay, 0, g); h.rotation.y = Math.PI / 2; }
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; tube(g, [ax - 1.0, ay + Math.sin(a) * 0.3, Math.cos(a) * 0.3], [bx - R * 0.95 + Math.cos(1.1) * R, ay + Math.sin(a) * Math.sin(1.1) * R, Math.cos(a) * Math.sin(1.1) * R], 0.04, steel()); }
    { const e = mesh(new THREE.SphereGeometry(0.3, 10, 6), glowM(0xffd9b0, 2.2), bx - R * 0.6, ay, 0, g); e.userData.noInk = true; }
    E.push([bx - R * 0.7, ay, 0, R * 0.6]);
  } else {
    // antimatter and the photon rocket: a magnetic bottle, then a broad mirror that throws the light back
    truss(g, ax, ax - 2.6, 0.55, ay);
    for (let k = 0; k < 4; k++) { const h = mesh(torus(0.62, 0.1, 6, 22), mat(C.copper, { r: 0.4, m: 0.5 }), ax - 0.6 - k * 0.5, ay, 0, g); h.rotation.y = Math.PI / 2; }
    along(mesh(cyl(0.3, 0.3, 1.9, 10), glowM(0xb18cff, 1.1), ax - 1.35, ay, 0, g), 'x').userData.noInk = true;
    const R = lv >= 20 ? 3.4 : 2.8, bx = ax - 2.7;
    const m = mesh(new THREE.SphereGeometry(R * 1.5, 28, 6, 0, Math.PI * 2, 0, 0.72), mat(0xcfd3d6, { r: 0.22, m: 0.7 }), bx - R * 1.5 + 0.25, ay, 0, g); m.rotation.z = -Math.PI / 2; m.material.side = THREE.DoubleSide;
    { const h = mesh(torus(Math.sin(0.72) * R * 1.5, 0.07, 6, 32), mat(C.mid), bx - R * 1.5 + 0.25 + Math.cos(0.72) * R * 1.5, ay, 0, g); h.rotation.y = Math.PI / 2; }
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.78, rr = Math.sin(0.72) * R * 1.5; tube(g, [ax - 2.2, ay + Math.sin(a) * 0.28, Math.cos(a) * 0.28], [bx - R * 1.5 + 0.25 + Math.cos(0.72) * R * 1.5, ay + Math.sin(a) * rr, Math.cos(a) * rr], 0.035, steel()); }
    { const e = mesh(new THREE.SphereGeometry(0.26, 10, 6), glowM(0xffffff, 2.4), bx - 0.9, ay, 0, g); e.userData.noInk = true; }
    E.push([bx - 1.0, ay, 0, R * 0.5]);
  }
  out.engines = E;
}

function tanks(g, hp, lv) {
  const st = stageOf('tank', lv), { x0, x1, r, flat } = hp.mid, xm = (x0 + x1) / 2, L0 = x1 - x0;
  const under = flat != null;      // a flat-bellied hull carries its tanks below
  const at = (a, rr) => under ? [flat - rr * 0.95, Math.cos(a) * (r * 0.55)] : [Math.sin(a) * (r + rr * 0.92), Math.cos(a) * (r + rr * 0.92)];
  if (st === 0) { const n = lv >= 3 ? 2 : 1, rr = 0.36 + lv * 0.03, L = Math.min(L0, 1.9 + lv * 0.15); for (let k = 0; k < n; k++) { const a = under ? (k ? Math.PI : 0) : -Math.PI / 2 + (n > 1 ? (k ? 0.6 : -0.6) : 0); const [y, z] = at(a, rr); tankX(g, rr, L, xm, y, z); } }
  else if (st === 1) { const rr = 0.48 + (lv - 4) * 0.035, L = Math.min(L0 + 0.5, 2.5 + (lv - 4) * 0.1);
    for (const a of [-Math.PI / 2 + 0.7, -Math.PI / 2 - 0.7]) { const [y, z] = at(under ? (a > -Math.PI / 2 ? 0 : Math.PI) : a, rr); tankX(g, rr, L, xm, y, z, 0x4a4744, C.ochre); }
    if (lv >= 7) { const [y] = at(-Math.PI / 2, 0.3); mesh(chamfer(0.7, 0.4, 0.5, 0.08), foil(), xm, y - (under ? 0.5 : 0.15), 0, g); radiator(g, 0.9, 0.5, xm - 0.9, y - (under ? 0.5 : 0.15), 0, true); } }
  else if (st === 2) { const rr = 0.6, L = Math.min(L0 + 0.8, 3.0);
    for (const a of [-Math.PI / 2 + 0.75, -Math.PI / 2 - 0.75]) { const [y, z] = at(under ? (a > -Math.PI / 2 ? 0 : Math.PI) : a, rr); tankX(g, rr, L, xm, y, z, 0x4a4744, C.ochre); }
    refinery(g, xm, under ? flat - 1.45 : r + 0.42, 0, under ? -1 : 1); }
  else { const n = st === 3 ? 4 : lv >= 20 ? 8 : 6, rr = st === 3 ? 0.62 + (lv - 11) * 0.02 : 0.7, L = st === 3 ? Math.min(L0 + 1.0, 3.0) : Math.min(L0 + 1.6, 3.8), xt = xm - (st === 4 ? 0.3 : 0);
    const col = k => [k % 2 ? C.white : C.cream, k % 2 ? C.dark : C.verm];
    if (under) { // a flat-bellied hull carries them in rows under the belly, on cross-beams
      const cols = n <= 4 ? 2 : n === 6 ? 3 : 4, rows = n / cols;
      for (let k = 0; k < n; k++) { const c = k % cols, rw = Math.floor(k / cols); tankX(g, rr, L, xt, flat - rr * 0.98 - rw * rr * 1.9, (c - (cols - 1) / 2) * rr * 1.95, ...col(k + rw)); }
      for (const x of [xt - L * 0.3, xt + L * 0.3]) { mesh(box(0.1, 0.08, cols * rr * 1.95), steel(), x, flat - 0.02, 0, g); for (const z of [-1, 1]) tube(g, [x, flat, z * cols * rr * 0.95], [x, flat - rows * rr * 1.9, z * cols * rr * 0.95], 0.035, steel()); mesh(box(0.1, 0.08, cols * rr * 1.95), steel(), x, flat - rows * rr * 1.9, 0, g); }
      if (st === 4) { const zb = cols * rr * 0.98 + 0.1, yb = flat - rr; tube(g, [xt, yb, zb], [xt + 0.5, yb, zb + 1.5], 0.05, steel()); along(mesh(cyl(0.3, 0.12, 0.35, 12), mat(C.ochre), xt + 0.56, yb, zb + 1.62, g), 'z'); refinery(g, xt + L * 0.1, flat - rows * rr * 1.9 - 0.36, 0, -1); }
    } else {
      const R2 = Math.max(r, rr / Math.sin(Math.PI / n) * 0.98 - rr * 0.92);
      for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; tankX(g, rr, L, xt, Math.sin(a) * (R2 + rr * 0.92), Math.cos(a) * (R2 + rr * 0.92), ...col(k)); }
      for (const x of [xm - L * 0.33, xm + L * 0.33]) { const h = mesh(torus(R2 + rr * 0.92, 0.05, 6, n * 4), steel(), x - (st === 4 ? 0.3 : 0), 0, 0, g); h.rotation.y = Math.PI / 2; }
      if (st === 4) { // a depot: a transfer boom with a docking drogue, and the refinery
        const yt = R2 + rr * 1.9; tube(g, [xm, yt, 0], [xm + 0.4, yt + 1.5, 0], 0.05, steel()); mesh(cyl(0.3, 0.12, 0.35, 12), mat(C.ochre), xm + 0.48, yt + 1.62, 0, g);
        refinery(g, xm + L * 0.1, -yt - 0.3, 0, -1); } } }
}
function refinery(g, x, y, z, up) {
  mesh(chamfer(1.3, 0.55, 0.9, 0.1), hull(C.cream), x, y, z, g); mesh(chamfer(0.5, 0.4, 0.5, 0.08), foil(), x - 0.2, y + up * 0.42, z, g);
  along(mesh(cyl(0.16, 0.16, 0.9, 10), mat(C.mid), x + 0.3, y + up * 0.38, z, g), 'x');
  tube(g, [x - 0.6, y, z + 0.3], [x - 0.6, y - up * 0.5, z + 0.3], 0.035, mat(C.copper)); tube(g, [x + 0.6, y, z - 0.3], [x + 0.6, y - up * 0.5, z - 0.3], 0.035, mat(C.navy));
  mesh(box(0.34, 0.06, 0.34), glowM(0x8fd8ff, 0.9), x + 0.3, y + up * 0.3, z + 0.3, g).userData.noInk = true;
}

function shields(g, hp, lv) {
  const st = stageOf('shield', lv), { x0, x1, y } = hp.cab, ry = hp.cab.ry || hp.cab.r, rz = hp.cab.rz || hp.cab.r, r = Math.max(ry, rz), xm = (x0 + x1) / 2, L = x1 - x0;
  const ring = (x, grow, t, m, seg = 32) => { const h = mesh(torus(rz + grow, t, 6, seg), m, x, y, 0, g); h.rotation.y = Math.PI / 2; h.scale.y = (ry + grow) / (rz + grow); return h; };
  // the skin: plates on fixed mounts, standing off the hull on posts
  const plate = (m, thick, mt, lift = 0, k = 1, stripe) => { const o = new THREE.Group(); o.position.set(...m.p); o.rotation.x = Math.atan2(m.n[1], m.n[0]); g.add(o);
    mesh(chamfer(m.w * k, thick, m.h * k, Math.min(0.05, thick * 0.4)), mt, 0, lift + thick / 2, 0, o);
    if (stripe) mesh(box(m.w * k * 0.8, 0.03, 0.07), mat(stripe), 0, lift + thick + 0.01, 0, o).userData.noInk = true;
    if (!lift) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mesh(cyl(0.028, 0.028, 0.2, 5), steel(), a * m.w * 0.4, -0.1, b * m.h * 0.33, o); };
  const nWall = st === 0 ? 0 : lv >= 5 ? 4 : 2, nPl = st === 0 ? (lv >= 2 ? 4 : 2) : 4;
  hp.skin.forEach((m, i) => {
    if (i < nWall) plate(m, lv >= 5 ? 0.3 : 0.24, hull(lv >= 6 ? C.cream : C.white), 0, 1, lv >= 6 ? C.ochre : C.navy);   // water walls, then polyethylene over them
    else if (i < nPl) { plate(m, 0.05, mat(C.grey, { r: 0.5, m: 0.25 })); if (lv >= 3 && st === 0 && i < 2) plate(m, 0.04, mat(0xb3afa7, { r: 0.5, m: 0.25 }), 0.14, 0.86); }   // Whipple bumper, then a second spaced layer
  });
  if (st >= 2) { for (const x of lv >= 9 ? [x0 + 0.22, x0 + 0.62] : [x0 + 0.22]) { ring(x, -0.18, 0.13, mat(C.ti, { r: 0.4, m: 0.45 }));
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; mesh(box(0.1, 0.1, 0.1), mat(C.dark), x, y + Math.sin(a) * (ry - 0.06), Math.cos(a) * (rz - 0.06), g).userData.noInk = true; } } }
  if (st >= 3) { // a collar of plates flaring forward round the cabin, open above
    const n = lv >= 13 ? 9 : 7; for (let k = 0; k < n; k++) { const a = Math.PI * 0.64 + k / (n - 1) * Math.PI * 1.72, gy = ry + 0.2, gz = rz + 0.2, rr = (gy + gz) / 2;
      const p = new THREE.Group(); p.position.set(xm + 0.05, y + Math.sin(a) * gy, Math.cos(a) * gz); p.rotation.x = Math.atan2(Math.cos(a) / gz, Math.sin(a) / gy); g.add(p);
      const q = mesh(chamfer(L * 0.66, 0.13, 2 * rr * Math.tan(Math.PI / n * 0.86) * 0.92, 0.04), mat(lv >= 14 ? 0x6f7279 : C.ti, { r: 0.5, m: 0.4 }), 0, 0, 0, p); q.rotation.z = -0.14; const sm = mesh(box(L * 0.3, 0.05, 0.08), mat(C.verm), 0.2, 0.06, 0, p); sm.rotation.z = -0.14; sm.userData.noInk = true; } }
  if (st >= 4) { // superconducting hoops on struts, with a faint glow
    const n = lv >= 16 ? 3 : 2, grow = 0.95 + (lv >= 17 ? 0.25 : 0);
    for (let k = 0; k < n; k++) { const x = x0 + 0.3 + k * (L - 0.5) / Math.max(1, n - 1); ring(x, grow, 0.1, mat(C.copper, { r: 0.4, m: 0.5 }), 44); const gl = ring(x + 0.1, grow, 0.045, glowM(lv >= 17 ? 0xb9a2ff : 0x7fd0ff, 1.5), 44); gl.userData.noInk = true;
      for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI * 2 + 0.78; tube(g, [x, y + Math.sin(a) * (ry - 0.3), Math.cos(a) * (rz - 0.3)], [x, y + Math.sin(a) * (ry + grow), Math.cos(a) * (rz + grow)], 0.03, steel()); } } }
  if (st >= 5) { // the dust shield: a disc flown ahead on a mast (as in the Daedalus study)
    const R = r + 0.5 + (lv >= 20 ? 0.4 : 0), x = hp.nose + 2.6;
    along(mesh(cyl(R, R * 0.96, 0.14, 28), mat(0x9a9d9f, { r: 0.35, m: 0.5 }), x, y, 0, g), 'x');
    const d2 = mesh(torus(R * 0.62, 0.04, 6, 28), mat(C.mid), x - 0.09, y, 0, g); d2.rotation.y = Math.PI / 2; const d3 = mesh(torus(R, 0.07, 6, 32), mat(C.verm), x, y, 0, g); d3.rotation.y = Math.PI / 2;
    for (let j = 0; j < 3; j++) { const a = j / 3 * Math.PI * 2 + Math.PI / 2; tube(g, [x1 - 0.3, y + Math.sin(a) * (ry - 0.25), Math.cos(a) * (rz - 0.25)], [x - 0.08, y + Math.sin(a) * R * 0.62, Math.cos(a) * R * 0.62], 0.035, steel()); }
    if (lv >= 19) { mesh(chamfer(0.4, 0.3, 0.4, 0.08), dk(), x1 - 0.5, y + ry - 0.1, 0.6, g); along(mesh(cyl(0.07, 0.09, 0.5, 8), mat(C.mid), x1 - 0.2, y + ry - 0.05, 0.6, g), 'x'); mesh(new THREE.SphereGeometry(0.06, 8, 6), glowM(0xff4a3a, 2), x1 + 0.06, y + ry - 0.05, 0.6, g).userData.noInk = true; } }
}

function capture(g, hp, lv, out) {
  const st = stageOf('grab', lv), [cx, cy, cz] = hp.chin, tips = [];
  const n = lv >= 16 ? 6 : lv >= 13 ? 5 : lv >= 10 ? 4 : lv >= 7 ? 3 : lv >= 2 ? 2 : 1;
  const zs = n === 1 ? [0] : n === 2 ? [cz, -cz] : n === 3 ? [cz, 0, -cz] : n === 4 ? [cz, cz * 0.35, -cz * 0.35, -cz] : n === 5 ? [cz * 1.2, cz * 0.6, 0, -cz * 0.6, -cz * 1.2] : [cz * 1.3, cz * 0.78, cz * 0.26, -cz * 0.26, -cz * 0.78, -cz * 1.3];
  mesh(chamfer(0.9, 0.22, Math.max(0.5, 2 * Math.abs(zs[0]) + 0.5), 0.06), mat(C.mid), cx - 0.3, cy + 0.02, 0, g);
  for (const z of zs) { harpoon(g, cx - 0.9, cx + 1.9, cy - 0.16, z); tips.push([cx + 2.35, cy - 0.16, z]);
    if (lv >= 3) for (const s of [1, -1]) { const b = mesh(box(0.22, 0.03, 0.03), mat(C.verm), cx + 1.95, cy - 0.16, z + s * 0.07, g); b.rotation.y = s * 0.6; b.userData.noInk = true; }
    along(mesh(cyl(0.2, 0.2, 0.16, 12), mat(C.ochre), cx - 0.8, cy - 0.16, z, g), 'x'); }
  if (st >= 2) { // a turret ring and a net canister
    mesh(cyl(0.34, 0.38, 0.16, 14), dk(), cx - 0.3, cy - 0.3, 0, g);
    along(mesh(cyl(0.2, 0.2, 0.8, 10), hull(C.cream), cx - 1.3, cy - 0.12, 0.0, g), 'x'); along(mesh(cyl(0.215, 0.215, 0.1, 10), mat(C.verm), cx - 0.95, cy - 0.12, 0, g), 'x'); }
  if (st >= 3) { // the robot arm, folded forward: shoulder, two booms, wrist and hand
    const [tx, ty] = hp.top, z = 0.55, P = [[tx + 0.6, ty, z], [tx + 1.2, ty + 0.95, z], [tx + 2.5, ty + 0.55, z + 0.25], [tx + 3.0, ty + 0.1, z + 0.35]];
    mesh(cyl(0.16, 0.2, 0.2, 10), dk(), ...P[0], g);
    for (let k = 0; k < 3; k++) { tube(g, P[k], P[k + 1], k < 2 ? 0.07 : 0.05, hull(C.white), 8); mesh(new THREE.SphereGeometry(0.11, 8, 6), mat(C.ochre), ...P[k + 1], g); }
    for (const s of [1, -1]) tube(g, P[3], [P[3][0] + 0.3, P[3][1] - 0.12, P[3][2] + s * 0.14], 0.025, dk(), 5); }
  if (st >= 4) { // a drone rack, and a solar furnace: a mirror that focuses sunlight on the ore
    const [tx, ty] = hp.top;
    mesh(chamfer(0.9, 0.3, 0.7, 0.06), mat(C.mid), tx - 0.5, ty + 0.1, -0.5, g);
    const nd = st >= 5 ? 4 : 2; for (let k = 0; k < nd; k++) drone(g, tx - 0.5 + (k % 2 ? 0.25 : -0.25), ty + 0.45, -0.5 + (k < 2 ? 0 : 0.0) + (k >= 2 ? -0.5 : 0), 0.5);
    const m = dish(g, 0.7, cx - 1.9, cy - 0.5, -0.9, Math.PI * 0.82, 0.3, C.foil); tube(g, [cx - 1.9, cy + 0.1, -0.6], [cx - 1.9, cy - 0.5, -0.9], 0.04, steel()); }
  if (st >= 5) { // drones out round the ship, and the plasma refinery with its violet glow
    out.drones = [[cx + 1.5, cy + 3.4, 2.6], [cx - 0.5, cy + 0.6, 3.6], [cx + 2.8, cy + 0.2, -3.0]];
    for (const p of out.drones) drone(g, ...p, 0.8);
    const [tx, ty] = hp.top; along(mesh(cyl(0.3, 0.3, 1.1, 12), mat(C.mid), tx - 1.6, ty + 0.25, 0.3, g), 'x');
    for (const k of [-0.3, 0, 0.3]) { const h = mesh(torus(0.33, 0.045, 6, 16), glowM(0xc08cff, 1.6), tx - 1.6 + k, ty + 0.25, 0.3, g); h.rotation.y = Math.PI / 2; h.userData.noInk = true; } }
  if (st >= 6) { // the capture bag: ribs that open like an umbrella round a boulder, with its fabric gathered at the hub
    const nb = lv >= 19 ? 2 : 1;
    for (let b = 0; b < nb; b++) { const z0 = nb > 1 ? (b ? -1.5 : 1.5) : 0, hx = cx + 0.4, hy = cy - 1.3, R = 1.7;
      mesh(cyl(0.26, 0.3, 0.4, 10), hull(C.cream), hx, hy + 0.5, z0, g); tube(g, [hx, cy, z0 * 0.4], [hx, hy + 0.5, z0], 0.06, steel());
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; tube(g, [hx, hy + 0.3, z0], [hx + Math.cos(a) * R * 0.75, hy - 1.3, z0 + Math.sin(a) * R * 0.75], 0.025, mat(C.ochre), 5); tube(g, [hx + Math.cos(a) * R * 0.75, hy - 1.3, z0 + Math.sin(a) * R * 0.75], [hx + Math.cos(a) * R, hy - 2.5, z0 + Math.sin(a) * R], 0.025, mat(C.ochre), 5); }
      for (const [yy, rr] of [[hy - 1.3, R * 0.75], [hy - 2.5, R]]) { const h = mesh(torus(rr, 0.02, 5, 24), mat(C.grey), hx, yy, z0, g); h.rotation.x = Math.PI / 2; }
      const f = mesh(new THREE.CylinderGeometry(0.28, R * 0.75, 1.55, 8, 1, true), mat(0xd8cfba, { r: 0.9 }), hx, hy - 0.5, z0, g); f.material.side = THREE.DoubleSide; } }
  out.tips = tips;
}
function drone(g, x, y, z, s = 1) {
  const d = new THREE.Group(); d.position.set(x, y, z); d.scale.setScalar(s); g.add(d);
  mesh(chamfer(0.7, 0.4, 0.5, 0.1), hull(C.ochre), 0, 0, 0, d); mesh(box(0.1, 0.16, 0.3), glass(), 0.36, 0.04, 0, d);
  for (const s2 of [1, -1]) { mesh(box(0.5, 0.03, 0.55), cell(), -0.05, 0.05, s2 * 0.55, d); tube(d, [0.3, -0.1, s2 * 0.12], [0.75, -0.22, s2 * 0.2], 0.02, dk(), 4); }
}

// ---------- put a ship together: 'e5t4s1g2' sets the level of each system ----------
export function parseCfg(cfg) { const o = { eng: 1, tank: 1, shield: 1, grab: 1, only: null, skip: null }; if (!cfg) return o; for (const m of cfg.matchAll(/([etsg])(\d+)/g)) o[{ e: 'eng', t: 'tank', s: 'shield', g: 'grab' }[m[1]]] = +m[2];
  const q = /o([etsg0])/.exec(cfg); if (q) o.only = q[1]; const x = /x([etsg])/.exec(cfg); if (x) o.skip = x[1]; return o; }
const HULLS = { dipper, shrike, heron };
for (const [id, fn] of Object.entries(HULLS)) {
  BUILD[id] = (name, no, cfg) => {
    const g = new THREE.Group(), lv = parseCfg(cfg), out = {};
    const hp = fn(lv.only && lv.only !== '0' ? new THREE.Group() : g, name, no);      // 'oe' draws the engines alone, 'xe' the ship without them
    const want = k => lv.only === '0' ? false : lv.only ? lv.only === k : lv.skip !== k;
    if (want('e')) engines(g, hp, lv.eng, out); if (want('t')) tanks(g, hp, lv.tank); if (want('s')) shields(g, hp, lv.shield); if (want('g')) capture(g, hp, lv.grab, out);
    g.userData.info = { tips: out.tips || [], engines: out.engines || [], pts: hp.pts, star: hp.star, hp };
    return g;
  };
}
MODELS.dipper = { name: 'Dipper', kind: 'Work pod', len: 9 }; MODELS.shrike = { name: 'Shrike', kind: 'Shuttle', len: 10 }; MODELS.heron = { name: 'Heron', kind: 'Spine ship', len: 9 };
