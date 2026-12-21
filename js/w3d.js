// The ship and the asteroids in 3D (three.js), drawn on their own canvas between the sky and the 2D overlays,
// with the same four-colour print look as the planets. Units are metres; the ship sits at the origin, nose along +x.
import * as THREE from './vendor/three.module.min.js';
import { ImprovedNoise } from './vendor/ImprovedNoise.js';
import { mergeVertices, mergeGeometries } from './vendor/BufferGeometryUtils.js';
THREE.ColorManagement.enabled = false;

export const PAL = { ink: 0x15110e, cream: 0xefe6d2, verm: 0xe0592f, dred: 0x8e2a1a, slate: 0x7c8a9c, ochre: 0xc9a24a, navy: 0x33507a, teal: 0x2f6f73, grey: 0x8d8a84, dark: 0x3a3633, glass: 0x1d3550, gold: 0xb8923a };
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- the four ships (looks only: every ship flies with what you fit in the hangar) ----------
export const MODELS = {
  wren: { name: 'Wren', kind: 'Work pod', len: 9.8, line: 'Short and tough, made for close work among the rocks. Armour plates over the cabin, two chemical engines.' },
  petrel: { name: 'Petrel', kind: 'Explorer', len: 23, line: 'Long and sleek, with a panoramic canopy. Its fins are radiators, turned edge-on to the Sun.' },
  skua: { name: 'Skua', kind: 'Ion runner', len: 16, line: 'A narrow cabin between two pods of xenon, whose ion thrusters glow blue as xenon does.' },
  tern: { name: 'Tern', kind: 'Transfer ship', len: 25, line: 'Built like a real crewed transfer vehicle: capsule, truss, spherical tanks and solar wings.' }
};
export const MODEL_IDS = Object.keys(MODELS);

// ---------- geometry helpers ----------
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.75, metalness: o.m ?? 0.05, flatShading: true, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1 });
function mesh(geo, m, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (parent) parent.add(o); return o; }
// a hull lofted through cross-sections along +x: {x, w (z width), h (height), y (centre), n (squareness: 2 round, 6+ boxy)}
function loft(sec, sides = 20) {
  const pos = [], ring = s => { const r = []; for (let i = 0; i < sides; i++) { const a = (i + 0.5) / sides * Math.PI * 2, c = Math.cos(a), si = Math.sin(a), e = 2 / (s.n || 2);
    r.push(new THREE.Vector3(s.x, (s.y || 0) + s.h / 2 * Math.sign(si) * Math.pow(Math.abs(si), e), s.w / 2 * Math.sign(c) * Math.pow(Math.abs(c), e))); } return r; };
  const R = sec.map(ring), tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, a = R[k][i], b = R[k][j], c = R[k + 1][i], d = R[k + 1][j]; tri(a, c, b); tri(b, c, d); }
  for (const [k, f] of [[0, 1], [R.length - 1, -1]]) { const ce = R[k].reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / sides); for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; if (f > 0) tri(ce, R[k][i], R[k][j]); else tri(ce, R[k][j], R[k][i]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// a box with its edges cut off (faceted, like machined armour)
function chamfer(w, h, d, c) {
  const s = new THREE.Shape(); const x = w / 2, y = h / 2;
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.lineTo(x, -y + c); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + c); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: 0, bevelSegments: 1 });
  g.translate(0, 0, -(d - 2 * c) / 2); return g;
}
const cyl = (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function along(o, axis = 'x') { if (axis === 'x') o.rotation.z = -Math.PI / 2; else if (axis === 'z') o.rotation.x = Math.PI / 2; return o; }
// painted lettering on the hull
function decal(text, w, h, col = '#15110e', font = '700 64px Jost, sans-serif') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  g.fillStyle = col; g.font = font; g.textBaseline = 'middle';
  try { g.letterSpacing = '0.2em'; } catch (e) { }
  g.fillText(text, 20, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.userData.decal = true; return p;
}
// the cabin is lit from inside; bare metal is kept pale, since in the dark of space it has nothing to mirror
const glass = () => mat(0x3a3020, { r: 0.2, m: 0.3, e: 0xffc27a, ei: 0.55 });
const metal = () => mat(0x77726c, { r: 0.45, m: 0.3 });
const lamp = () => mat(0xfff2d8, { e: 0xfff2d8, ei: 1.4 });
function rcs(g, x, y, z) { const b = mesh(box(0.32, 0.32, 0.32), metal(), x, y, z, g); for (const a of ['x', 'y', 'z']) { const n = along(mesh(cyl(0.05, 0.1, 0.16, 8), metal(), 0, 0, 0, b), a); n.position[a] = 0.22; } return b; }
function harpoon(g, x0, x1, y, z, col = PAL.verm) {
  const L = x1 - x0;
  along(mesh(cyl(0.11, 0.13, L, 10), metal(), (x0 + x1) / 2, y, z, g), 'x');
  along(mesh(cyl(0.02, 0.2, 0.5, 10), mat(col), x1 + 0.2, y, z, g), 'x');
  along(mesh(cyl(0.17, 0.17, 0.25, 10), mat(PAL.ink), x0 + 0.3, y, z, g), 'x');
}

// 01 WREN: a short, chunky work pod. Faceted armour, a wraparound canopy, a sample bay on each flank.
function wren(name, no) {
  const g = new THREE.Group(); const och = mat(PAL.ochre, { r: 0.7 }), cream = mat(PAL.cream), slate = mat(PAL.slate), dark = mat(PAL.dark);
  mesh(chamfer(4.6, 3.4, 3.6, 0.75), och, 0, 0, 0, g);
  for (const [x, y, w, h] of [[-1.1, 0.95, 1.7, 1.0], [0.9, 0.95, 1.6, 1.0]]) for (const s of [1, -1]) mesh(box(w, h, 0.12), cream, x, y, s * 1.86, g);
  mesh(chamfer(3.4, 0.3, 2.6, 0.1), cream, -0.2, 1.78, 0, g);
  mesh(loft([{ x: 2.2, w: 3.5, h: 3.3, y: 0, n: 3.2 }, { x: 3.5, w: 3.0, h: 2.5, y: -0.25, n: 3.2 }, { x: 4.5, w: 1.9, h: 1.3, y: -0.7, n: 2.6 }], 8), och, 0, 0, 0, g);
  const vis = mesh(loft([{ x: 2.45, w: 3.15, h: 1.1, y: 0.95, n: 3 }, { x: 3.55, w: 2.75, h: 0.85, y: 0.5, n: 3 }, { x: 4.05, w: 2.0, h: 0.5, y: 0.05, n: 2.6 }], 8), glass(), 0, 0.05, 0, g);
  vis.scale.set(1, 1, 1.04);
  for (const z of [0, 0.75, -0.75]) { const f = mesh(box(1.7, 0.08, 0.08), dark, 3.3, 0.6, z * 1.3, g); f.rotation.z = -0.62; }
  for (const s of [1, -1]) {
    const z = s * 1.93; mesh(box(1.4, 1.35, 0.08), mat(PAL.verm), -0.1, -0.35, z, g);
    for (const a of [0.765, -0.765]) { const b = mesh(box(1.85, 0.15, 0.06), mat(PAL.ink), -0.1, -0.35, z + s * 0.05, g); b.rotation.z = a; }
  }
  mesh(cyl(0.62, 0.62, 0.28, 24), cream, -0.4, 1.98, 0, g); mesh(cyl(0.42, 0.42, 0.3, 24), dark, -0.4, 2.0, 0, g);
  const dish = mesh(new THREE.SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, 1.1), cream, -1.5, 2.35, 1.0, g); dish.rotation.x = Math.PI; mesh(cyl(0.05, 0.05, 0.5, 6), slate, -1.5, 2.05, 1.0, g);
  mesh(box(1.5, 1.1, 0.06), cream, -1.3, 2.45, -0.7, g); for (let i = 0; i < 5; i++) mesh(box(0.05, 1.0, 0.09), slate, -1.9 + i * 0.3, 2.45, -0.7, g);
  for (const s of [1, -1]) { const t = mesh(new THREE.CapsuleGeometry(0.42, 2.6, 4, 14), cream, -0.6, -1.55, s * 1.95, g); t.rotation.z = Math.PI / 2; mesh(box(0.2, 0.3, 0.3), dark, -0.6, -1.25, s * 1.85, g); }
  mesh(chamfer(1.1, 2.6, 2.9, 0.35), slate, -2.75, 0, 0, g);
  for (const z of [0.7, -0.7]) along(mesh(cyl(0.34, 0.62, 0.9, 20), metal(), -3.7, -0.15, z, g), 'x');
  along(mesh(cyl(0.48, 0.48, 2.4, 20), slate, 1.3, -1.9, 0, g), 'z'); along(mesh(cyl(0.51, 0.51, 0.45, 20), mat(PAL.verm), 1.3, -1.9, 0, g), 'z');
  for (const z of [0.95, -0.95]) harpoon(g, 2.6, 5.6, -1.35, z);
  for (const z of [1.05, -1.05]) mesh(box(0.14, 0.24, 0.36), lamp(), 4.3, -0.62, z, g);
  for (const x of [1.6, -2.0]) for (const y of [1.35, -1.0]) for (const z of [1.95, -1.95]) rcs(g, x, y, z);
  const d = decal(name, 1.7, 0.36); d.position.set(-1.0, 0.95, 1.93); g.add(d);
  const d2 = decal(no, 0.7, 0.55, '#e0592f', '800 120px "Saira Condensed", Jost, sans-serif'); d2.position.set(1.15, 0.95, 1.93); g.add(d2);
  g.userData.info = {
    tips: [[6.05, -1.35, 0.95], [6.05, -1.35, -0.95]], engines: [[-4.15, -0.15, 0.7, 0.62], [-4.15, -0.15, -0.7, 0.62]],
    pts: { eng: [-4.1, -0.15, 0.7], tank: [-1.4, -1.55, 2.3], shield: [2.0, 1.25, 1.55], grab: [1.3, -2.3, 0.7] }, star: [-1.9, 0.2, 1.95]
  };
  return g;
}

// 02 PETREL: long and sleek, cream with a vermilion keel. Its "fins" are radiators, edge-on to the Sun.
function petrel(name, no) {
  const g = new THREE.Group();
  const colBy = v => v.y < -0.55 ? [0.88, 0.35, 0.18] : v.y < -0.25 ? [0.18, 0.43, 0.45] : v.x > 8.6 ? [0.88, 0.35, 0.18] : [0.94, 0.9, 0.82];
  const hullG = loft([{ x: -9, w: 2.6, h: 2.4, n: 3 }, { x: -6, w: 3.6, h: 3.2, y: 0.1, n: 3 }, { x: -1, w: 4.0, h: 3.4, y: 0.2, n: 3 }, { x: 4, w: 3.4, h: 2.8, y: 0.1, n: 3 }, { x: 8, w: 2.0, h: 1.6, y: -0.2, n: 2.5 }, { x: 10.2, w: 0.5, h: 0.4, y: -0.4, n: 2 }], 24);
  const p = hullG.attributes.position, c = []; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.push(...colBy(v)); }
  hullG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  mesh(hullG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05, flatShading: true }), 0, 0, 0, g);
  const can = mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass(), 4.2, 1.15, 0, g); can.scale.set(3.4, 1.1, 1.45);
  const rim = mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), mat(PAL.ink), 4.2, 1.15, 0, g); rim.rotation.x = Math.PI / 2; rim.scale.set(3.4, 1.45, 1);
  for (const x of [-1.6, 0, 1.6]) { const a = mesh(new THREE.TorusGeometry(1, 0.045, 5, 24, Math.PI), mat(PAL.cream), 4.2 + x, 1.15, 0, g); a.rotation.y = Math.PI / 2; const k = Math.sqrt(Math.max(0, 1 - (x / 3.4) ** 2)); a.scale.set(1.47 * k, 1.12 * k, 1); }
  const spine = mesh(new THREE.TorusGeometry(1, 0.045, 5, 30, Math.PI), mat(PAL.cream), 4.2, 1.15, 0, g); spine.scale.set(3.42, 1.12, 1);
  const fin = h => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4.2, 0); s.lineTo(1.8, h); s.lineTo(-0.6, h); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); e.translate(0, 0, -0.04); return e; };
  mesh(fin(4.2), mat(PAL.verm, { r: 0.6 }), -9.6, 1.0, 0, g);
  for (const s of [1, -1]) { const f = mesh(fin(2.6), mat(PAL.cream, { r: 0.5 }), -8.6, -0.6, s * 0.6, g); f.rotation.x = Math.PI + s * 0.62; }
  for (let i = 0; i < 6; i++) mesh(box(0.05, 3.4, 0.12), mat(PAL.cream), -8.6 + i * 0.45, 3.0, 0, g).rotation.z = 0.5;
  along(mesh(cyl(0.9, 1.6, 2.2, 28), metal(), -10.3, 0, 0, g), 'x').rotation.z = Math.PI / 2;
  for (const s of [1, -1]) { const t = mesh(new THREE.CapsuleGeometry(0.75, 4.2, 6, 16), mat(PAL.gold, { r: 0.7, m: 0.25 }), -3.2, -1.1, s * 2.4, g); t.rotation.z = Math.PI / 2; mesh(box(0.25, 0.25, 0.8), mat(PAL.slate), -3.2, -1.1, s * 1.75, g); }
  for (const z of [0.9, -0.9]) harpoon(g, 7.0, 12.4, 0.15, z);
  along(mesh(cyl(0.45, 0.45, 2.0, 18), mat(PAL.teal), 6.0, -1.15, 0, g), 'z');
  for (const z of [1.25, -1.25]) mesh(box(0.25, 0.14, 0.14), lamp(), 8.4, -0.35, z, g);
  for (const x of [6.5, -6.5]) for (const s of [1, -1]) rcs(g, x, 0.9, s * (x > 0 ? 1.6 : 1.75));
  const d = decal(name, 3.2, 0.55); d.position.set(0.5, 0.45, 2.02); d.rotation.y = 0.04; g.add(d);
  const d2 = decal(no, 1.0, 0.75, '#e0592f', '800 120px "Saira Condensed", Jost, sans-serif'); d2.position.set(-4.6, 0.4, 1.82); g.add(d2);
  g.userData.info = {
    tips: [[12.85, 0.15, 0.9], [12.85, 0.15, -0.9]], engines: [[-11.5, 0, 0, 1.6]],
    pts: { eng: [-11.3, 0, 0], tank: [-3.2, -1.1, 2.4], shield: [0.5, 1.5, 1.85], grab: [6.0, -1.5, 0.7] }, star: [-2.4, 0.6, 2.0]
  };
  return g;
}

// 03 SKUA: a narrow fuselage between two tall pods that hold xenon and the ion engines (they glow blue: xenon does).
function skua(name, no) {
  const g = new THREE.Group(); const cream = mat(PAL.cream), grey = mat(0xb9b4aa), slate = mat(PAL.slate);
  mesh(loft([{ x: -6, w: 2.2, h: 1.8, n: 6 }, { x: -2, w: 2.6, h: 2.1, y: 0.1, n: 6 }, { x: 3, w: 2.6, h: 2.0, y: 0.1, n: 6 }, { x: 6, w: 1.8, h: 1.3, y: -0.1, n: 5 }, { x: 7.6, w: 0.9, h: 0.6, y: -0.2, n: 4 }], 16), cream, 0, 0, 0, g);
  const dome = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass(), 3.0, 1.05, 0, g); dome.scale.set(1.6, 0.75, 0.95);
  mesh(chamfer(3.2, 0.35, 2.0, 0.1), grey, -1.6, 1.25, 0, g);
  for (const s of [1, -1]) {
    const z = s * 4.3;
    mesh(chamfer(6.0, 3.4, 1.1, 0.3), cream, -0.6, 0, z, g);
    for (let i = 0; i < 9; i++) mesh(box(0.07, 2.8, 0.06), mat(PAL.slate), -3.0 + i * 0.6, 0, z + s * 0.58, g);
    mesh(box(5.6, 0.18, 1.16), mat(PAL.verm), -0.6, 1.2, z, g);
    for (const y of [0.8, -0.8]) { along(mesh(cyl(0.5, 0.5, 0.4, 24), metal(), -3.8, y, z, g), 'x'); const gl = along(mesh(cyl(0.42, 0.42, 0.05, 24), mat(0x2f7dff, { e: 0x2a6cff, ei: 0.85 }), -4.02, y, z, g), 'x'); gl.userData.noInk = true; }
    for (const x of [1.0, -2.2]) mesh(box(0.4, 0.4, 3.2), slate, x, 0, s * 2.6, g);
    harpoon(g, 1.6, 4.6, -1.5, z);
  }
  for (const z of [0.6, -0.6]) harpoon(g, 4.0, 9.0, -0.6, z);
  mesh(box(1.4, 0.9, 0.04), mat(PAL.verm), 5.0, 0.1, 1.03, g).rotation.y = -0.12;
  const d = decal(name, 2.0, 0.42); d.position.set(-2.6, 0.2, 1.13); g.add(d);
  const d2 = decal(no, 0.9, 0.6, '#15110e', '800 120px "Saira Condensed", Jost, sans-serif'); d2.position.set(5.0, 0.1, 1.07); d2.rotation.y = -0.12; g.add(d2);
  for (const z of [0.85, -0.85]) mesh(box(0.2, 0.12, 0.12), lamp(), 6.6, -0.25, z, g);
  along(mesh(cyl(0.42, 0.42, 1.8, 18), slate, -1.0, -1.15, 0, g), 'z');
  g.userData.info = {
    tips: [[9.45, -0.6, 0.6], [9.45, -0.6, -0.6], [5.05, -1.5, 4.3], [5.05, -1.5, -4.3]],
    engines: [[-4.05, 0.8, 4.3, 0.42], [-4.05, -0.8, 4.3, 0.42], [-4.05, 0.8, -4.3, 0.42], [-4.05, -0.8, -4.3, 0.42]],
    pts: { eng: [-4.1, 0.8, 4.3], tank: [-0.6, 1.9, 4.3], shield: [1.2, 1.0, 1.25], grab: [-1.0, -1.15, 0.9] }, star: [-0.6, -0.9, 4.86]
  };
  return g;
}

// 04 TERN: built like a real crewed transfer vehicle: capsule, service module, truss, tanks, arrays, radiators.
function tern(name, no) {
  const g = new THREE.Group(); const cream = mat(PAL.cream), gold = mat(PAL.gold, { r: 0.45, m: 0.5 }), slate = mat(PAL.slate), white = mat(0xf4efe4, { r: 0.4 });
  along(mesh(cyl(1.0, 2.1, 2.6, 24), cream, 10.0, 0, 0, g), 'x').rotation.z = -Math.PI / 2;
  along(mesh(cyl(0.65, 0.65, 0.7, 20), slate, 11.6, 0, 0, g), 'x');
  for (const a of [0.5, -0.5, 2.6]) { const w = mesh(box(0.6, 0.45, 0.06), glass(), 10.6, Math.sin(a) * 1.35, Math.cos(a) * 1.35, g); w.lookAt(new THREE.Vector3(10.6, Math.sin(a) * 5, Math.cos(a) * 5)); }
  along(mesh(cyl(2.1, 2.1, 3.0, 24), gold, 7.2, 0, 0, g), 'x'); along(mesh(cyl(2.15, 2.15, 0.3, 24), mat(PAL.verm), 8.5, 0, 0, g), 'x');
  for (const a of [0, 1.57, 3.14, 4.71]) rcs(g, 6.6, Math.sin(a) * 2.25, Math.cos(a) * 2.25);
  const T = 0.9;
  for (const [y, z] of [[T, T], [T, -T], [-T, T], [-T, -T]]) along(mesh(cyl(0.07, 0.07, 16, 6), slate, -2.0, y, z, g), 'x');
  for (let x = -9.6; x <= 5.6; x += 1.9) for (const [y, z, ry, rz] of [[T, 0, 0, 1], [-T, 0, 0, 1], [0, T, 1, 0], [0, -T, 1, 0]]) mesh(box(0.06, 2 * T * ry + 0.06, 2 * T * rz + 0.06), slate, x, y, z, g);
  for (const x of [2.6, -1.6]) { mesh(new THREE.SphereGeometry(1.9, 28, 18), white, x, 0, 0, g); const b = mesh(new THREE.TorusGeometry(1.9, 0.06, 6, 40), mat(PAL.verm), x, 0, 0, g); b.rotation.y = Math.PI / 2; }
  for (const s of [1, -1]) {
    along(mesh(cyl(0.06, 0.06, 3.0, 6), slate, 0.5, 0, s * 2.4, g), 'z');
    for (let k = 0; k < 3; k++) { const p = mesh(box(2.6, 0.05, 2.4), mat(PAL.navy, { r: 0.35, m: 0.3 }), 0.5, 0, s * (4.4 + k * 2.5), g); p.rotation.x = 0.25; for (let i = 1; i < 4; i++) { const l = mesh(box(0.03, 0.07, 2.4), mat(0x8fa3bf), 0.5 - 1.3 + i * 0.65, 0, s * (4.4 + k * 2.5), g); l.rotation.x = 0.25; } }
  }
  for (const s of [1, -1]) { mesh(box(5.0, 2.6, 0.05), white, -5.6, s * 2.3, 0, g); for (let i = 0; i < 8; i++) mesh(box(0.04, 2.5, 0.08), mat(PAL.slate), -7.8 + i * 0.62, s * 2.3, 0, g); }
  mesh(cyl(1.5, 1.5, 0.3, 28), slate, -10.0, 0, 0, g).rotation.z = Math.PI / 2;
  along(mesh(cyl(0.6, 1.5, 2.6, 28), metal(), -11.5, 0, 0, g), 'x').rotation.z = Math.PI / 2;
  const a1 = mesh(box(3.0, 0.22, 0.22), cream, 6.8, 2.5, 0.9, g); a1.rotation.z = 0.35;
  const a2 = mesh(box(2.6, 0.2, 0.2), cream, 9.0, 2.85, 0.9, g); a2.rotation.z = -0.25;
  harpoon(g, 9.8, 12.6, 2.6, 0.9);
  const d = decal(name, 2.6, 0.5); d.position.set(7.2, 0.3, 2.13); g.add(d);
  const d2 = decal(no, 0.8, 0.6, '#e0592f', '800 120px "Saira Condensed", Jost, sans-serif'); d2.position.set(9.6, 0.25, 1.62); d2.rotation.y = 0.45; g.add(d2);
  g.userData.info = {
    tips: [[13.05, 2.6, 0.9]], engines: [[-12.8, 0, 0, 1.5]],
    pts: { eng: [-12.6, 0, 0], tank: [2.6, 1.9, 0], shield: [10.6, 1.6, 0.4], grab: [9.0, 2.85, 0.9] }, star: [7.2, -1.0, 2.12]
  };
  return g;
}
const BUILD = { wren, petrel, skua, tern };

// ---------- modules: the machines bolted to a truss across the ship as it grows (about 1.6 m across before scaling) ----------
const gold = () => mat(PAL.gold, { r: 0.3, m: 0.6 });
const torus = (r, t, a = 12, b = 28) => new THREE.TorusGeometry(r, t, a, b);
const MOD_BUILD = {
  // a comb of magnets on a boom: free grains of iron-nickel jump to it
  rake(g) {
    along(mesh(cyl(0.07, 0.07, 1.9, 8), metal(), 0, 0, 0, g), 'x');
    for (let i = 0; i < 9; i++) { mesh(box(0.05, 0.55, 0.05), mat(PAL.slate), -0.8 + i * 0.2, -0.3, 0, g); mesh(box(0.1, 0.1, 0.1), mat(PAL.dark), -0.8 + i * 0.2, -0.6, 0, g); }
    for (const x of [-0.98, 0.98]) mesh(box(0.2, 0.26, 0.26), mat(PAL.verm), x, 0, 0, g);
  },
  // a small drone with a scoop
  drone(g) {
    mesh(chamfer(0.6, 0.34, 0.46, 0.08), mat(PAL.cream), 0, 0, 0, g);
    mesh(box(0.62, 0.07, 0.48), mat(PAL.ochre), 0, 0.02, 0, g);
    const sc = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 12, 1, true, 0, Math.PI), mat(PAL.slate), 0.38, -0.08, 0, g); sc.rotation.x = Math.PI / 2;
    for (const z of [0.2, -0.2]) mesh(box(0.08, 0.08, 0.08), mat(PAL.dark), -0.3, 0.17, z, g);
  },
  // a curved mirror that brings sunlight to a point hot enough to melt rock
  furnace(g) {
    const d = mesh(new THREE.SphereGeometry(1.0, 20, 8, 0, Math.PI * 2, 0, 0.75), gold(), 0, 0.15, 0, g); d.rotation.x = Math.PI;
    for (let i = 0; i < 3; i++) { const a = i * 2.094, l = mesh(cyl(0.025, 0.025, 1.0, 6), metal(), Math.cos(a) * 0.35, -0.15, Math.sin(a) * 0.35, g); l.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); }
    mesh(cyl(0.14, 0.14, 0.22, 12), mat(PAL.dark), 0, -0.62, 0, g); mesh(cyl(0.08, 0.08, 0.06, 12), mat(PAL.verm, { e: 0xff7a40, ei: 0.8 }), 0, -0.75, 0, g);
  },
  // tanks of carbon monoxide and the pipes between them
  mond(g) {
    for (const [x, z, h] of [[-0.45, 0.25, 1.2], [0.1, -0.25, 1.4], [0.6, 0.2, 1.0]]) {
      mesh(cyl(0.26, 0.26, h, 16), mat(PAL.cream), x, 0, z, g); mesh(new THREE.SphereGeometry(0.26, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(PAL.cream), x, h / 2, z, g);
      mesh(cyl(0.27, 0.27, 0.08, 16), mat(PAL.ochre), x, h / 4, z, g);
    }
    along(mesh(cyl(0.05, 0.05, 1.1, 8), mat(PAL.verm), 0.07, 0.35, 0, g), 'x'); mesh(cyl(0.05, 0.05, 0.6, 8), mat(PAL.verm), -0.45, 0.35, 0, g).rotation.x = Math.PI / 2;
  },
  // a cell of molten rock with radiators: current in, metal and oxygen out
  moe(g) {
    mesh(chamfer(1.0, 0.7, 0.7, 0.1), mat(PAL.slate), 0, 0, 0, g);
    for (let i = 0; i < 5; i++) for (const z of [0.5, -0.5]) mesh(box(0.06, 0.6, 0.35), mat(PAL.cream), -0.4 + i * 0.2, 0, z, g);
    for (const x of [-0.22, 0.22]) mesh(cyl(0.06, 0.06, 0.5, 8), mat(PAL.dark), x, 0.55, 0, g);
    mesh(box(0.5, 0.1, 0.3), mat(PAL.verm, { e: 0xff5a20, ei: 0.5 }), 0, 0.37, 0, g);
  },
  // a launch rail ringed with coils
  driver(g) {
    along(mesh(cyl(0.12, 0.12, 2.6, 10), mat(PAL.dark), 0, 0, 0, g), 'x');
    for (let i = 0; i < 9; i++) { const r = mesh(torus(0.24, 0.07, 8, 16), mat(i % 2 ? PAL.ochre : PAL.dred), -1.15 + i * 0.29, 0, 0, g); r.rotation.y = Math.PI / 2; }
    mesh(box(0.3, 0.3, 0.3), mat(PAL.slate), -1.35, 0, 0, g);
  },
  // a wide, thin reflector and the bag that holds the rock it is boiling
  optic(g) {
    const d = mesh(cyl(1.05, 1.05, 0.04, 28), gold(), 0, 0.3, 0, g); d.rotation.z = 0.5;
    const r = mesh(torus(1.05, 0.04, 6, 28), metal(), 0, 0.3, 0, g); r.rotation.set(Math.PI / 2, 0.5, 0);
    mesh(new THREE.SphereGeometry(0.42, 16, 10), mat(PAL.cream, { r: 0.9 }), 0.55, -0.55, 0, g);
  },
  // a tug with four arms to hug a small asteroid
  tug(g) {
    along(mesh(cyl(0.3, 0.34, 1.0, 12), mat(PAL.ochre, { r: 0.7 }), 0, 0, 0, g), 'x');
    along(mesh(cyl(0.16, 0.3, 0.35, 12), metal(), -0.65, 0, 0, g), 'x');
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, c = Math.cos(a), sn = Math.sin(a);
      const arm = mesh(box(0.8, 0.07, 0.07), mat(PAL.slate), 0.8, c * 0.32, sn * 0.32, g); arm.rotation.set(a, 0, 0);
      mesh(box(0.12, 0.12, 0.12), mat(PAL.verm), 1.2, c * 0.42, sn * 0.42, g); }
  },
  // a ring of magnets around a column of plasma
  plasma(g) {
    const r = mesh(torus(0.7, 0.16, 10, 28), mat(PAL.slate), 0, 0, 0, g); r.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) { const a = i * 0.785; mesh(box(0.26, 0.42, 0.26), mat(PAL.ochre), Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7, g); }
    mesh(cyl(0.22, 0.22, 0.9, 16), mat(PAL.navy, { e: 0x6a5cff, ei: 0.9 }), 0, 0, 0, g);
  },
  // a box of machines making machines: arms, a furnace door, stacked parts
  seed(g) {
    mesh(chamfer(1.1, 0.9, 0.9, 0.12), mat(PAL.dark), 0, 0, 0, g);
    for (const [x, y] of [[-0.2, 0.15], [0.2, 0.15], [-0.2, -0.2], [0.2, -0.2]]) mesh(box(0.22, 0.2, 0.04), mat(PAL.verm, { e: 0xff6a30, ei: 0.7 }), x, y, 0.46, g);
    for (const s of [1, -1]) { const a = mesh(box(0.6, 0.08, 0.08), metal(), s * 0.75, 0.3, 0, g); a.rotation.z = s * 0.6; mesh(box(0.14, 0.14, 0.14), mat(PAL.cream), s * 0.98, 0.5, 0, g); }
    for (let i = 0; i < 3; i++) mesh(box(0.28, 0.12, 0.28), mat(PAL.cream), 0, 0.53 + i * 0.13, 0, g);
  }
};
export const MOD_IDS = Object.keys(MOD_BUILD);

// ---------- asteroids ----------
const NZ = new ImprovedNoise();

// colours and surfaces by type; patches are ice on a comet, pale basalt on Vesta's kin, olivine on an A-type
const ROCK = {
  C: { col: [0.36, 0.33, 0.3], var: 0.05, r: 0.95 }, B: { col: [0.3, 0.32, 0.36], var: 0.05, r: 0.9 },
  S: { col: [0.52, 0.43, 0.33], var: 0.08, r: 0.85 }, Q: { col: [0.6, 0.55, 0.48], var: 0.07, r: 0.8 },
  M: { col: [0.62, 0.6, 0.57], var: 0.07, r: 0.42, m: 0.35 }, V: { col: [0.5, 0.36, 0.3], var: 0.1, r: 0.8, patch: [0.66, 0.6, 0.52] },
  E: { col: [0.78, 0.76, 0.72], var: 0.05, r: 0.7 }, D: { col: [0.33, 0.2, 0.15], var: 0.05, r: 0.95 },
  P: { col: [0.27, 0.25, 0.24], var: 0.04, r: 0.95 }, A: { col: [0.56, 0.46, 0.3], var: 0.07, r: 0.8, patch: [0.45, 0.5, 0.26] },
  K: { col: [0.45, 0.4, 0.34], var: 0.07, r: 0.85 }, L: { col: [0.5, 0.42, 0.36], var: 0.07, r: 0.85, spots: { n: 4, col: [0.86, 0.83, 0.76] } },
  R: { col: [0.6, 0.38, 0.3], var: 0.08, r: 0.82 }, O: { col: [0.55, 0.52, 0.5], var: 0.07, r: 0.8 },
  comet: { col: [0.24, 0.22, 0.2], var: 0.04, r: 0.95, patch: [0.85, 0.88, 0.9] }, kbo: { col: [0.55, 0.32, 0.22], var: 0.08, r: 0.9 },
  ice: { col: [0.66, 0.7, 0.73], var: 0.09, r: 0.55, craters: 3 }
};
function rockGeo(type, seed, o = {}) {
  let k = ROCK[type] || ROCK.C; const R = rng(seed);
  // shown a little brighter than they are (a C-type is as dark as coal), so that they read against the sky
  if (!o.col) k = { ...k, col: k.col.map(x => Math.min(1, x * 1.35 + 0.04)) };
  const g = new THREE.IcosahedronGeometry(1, o.detail ?? 6), p = g.attributes.position, col = [];
  const off = [R() * 100, R() * 100, R() * 100], cr = [];
  const nC = o.craters ?? k.craters ?? 14;
  for (let i = 0; i < nC; i++) { const v = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); cr.push({ v, r: 0.12 + Math.pow(R(), 2) * 0.45, d: 0.04 + R() * 0.1 }); }
  const sc = o.shape || [1, 0.62 + R() * 0.3, 0.72 + R() * 0.25], lump = o.lump ?? 0.32;
  const v = new THREE.Vector3(), spots = o.spots || k.spots;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const f = (a, s) => NZ.noise(v.x * s + off[0] + a, v.y * s + off[1], v.z * s + off[2]);
    let h = 1 + lump * f(0, 1.2) + 0.12 * f(7, 2.6) + 0.04 * f(13, 6);
    for (const c of cr) { const d = Math.acos(Math.min(1, v.dot(c.v))); const x = d / c.r; if (x < 1) h -= c.d * (1 - x * x); else if (x < 1.35) h += c.d * 0.35 * Math.sin((x - 1) / 0.35 * Math.PI); }
    p.setXYZ(i, v.x * h * sc[0], v.y * h * sc[1], v.z * h * sc[2]);
    let c = (o.col || k.col).map((x, j) => x + (f(20 + j, 5) * 0.5 + f(40, 11) * 0.5) * k.var);
    const pt = f(60, 2.2);
    if (k.patch && pt > 0.18) c = c.map((x, j) => x + (k.patch[j] - x) * Math.min(1, (pt - 0.18) * 4));
    if (o.vein) { const vn = Math.abs(f(80, 3.5)); if (vn < 0.06) c = o.vein.slice(); }
    if (o.crystal && f(90, 4) > 0.25) c = o.crystal.slice();
    if (spots) for (const q of cr.slice(0, spots.n)) if (Math.acos(Math.min(1, v.dot(q.v))) < Math.max(0.24, q.r * 0.6)) c = spots.col.slice();
    if (o.hot) { const t = Math.max(0, v.dot(o.hot.dir)); c = c.map((x, j) => x + (o.hot.col[j] - x) * Math.pow(t, 2.2)); }
    col.push(...c);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere(); const bs = g.boundingSphere;
  g.translate(-bs.center.x, -bs.center.y, -bs.center.z); const s = 1 / bs.radius; g.scale(s, s, s);
  g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}
// a rubble pile: loose boulders held together by their own weak gravity
function rubbleGeo(seed) {
  const R = rng(seed), parts = [];
  for (let i = 0; i < 9; i++) {
    const r = 0.28 + R() * 0.3, g = rockGeo(R() < 0.6 ? 'C' : 'S', seed * 13 + i, { detail: 3, craters: 3, lump: 0.4 });
    g.scale(r, r, r); const a = R() * 6.28, b = Math.acos(2 * R() - 1), d = 0.55 - r * 0.6;
    g.translate(Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * 0.8, Math.sin(b) * Math.sin(a) * d); parts.push(g);
  }
  const g = mergeGeometries(parts); g.computeBoundingSphere(); const s = 1 / g.boundingSphere.radius; g.scale(s, s, s); g.computeBoundingSphere(); return g;
}
// orbital debris: a crumpled scrap of a spent rocket stage, white paint and gold foil
function debrisGeo(seed) {
  const R = rng(seed), g = new THREE.CylinderGeometry(0.5, 0.5, 1.5, 12, 3, true, 0, Math.PI * (1.1 + R() * 0.6)).toNonIndexed(), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = NZ.noise(x * 2.1 + seed, y * 2.1, z * 2.1);
    p.setXYZ(i, x * (1 + 0.35 * n), y + 0.15 * NZ.noise(x * 3, y * 3 + seed, z), z * (1 + 0.35 * n));
    col.push(...(Math.abs(y) < 0.25 ? [0.72, 0.56, 0.24] : n > 0.2 ? [0.5, 0.5, 0.52] : [0.86, 0.85, 0.82]));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere(); const bs = g.boundingSphere; g.translate(-bs.center.x, -bs.center.y, -bs.center.z); const s = 1 / bs.radius; g.scale(s, s, s);
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const hex3 = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// graphics level: 0 simple, 1 light (shadows, light from the world ahead, sky fill), 2 detail, 3 cinematic (glow)
let GFX = 3;
// fine surface detail from 3D noise (albedo and bumps), in the object's own space
const DETAIL_V = 'varying vec3 vOP;\n', DETAIL_F = `varying vec3 vOP; uniform mat3 normalMatrix; uniform vec4 uDet;
float dh(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float dn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float dfb(vec3 p){ return dn(p)*0.55+dn(p*2.3+7.)*0.3+dn(p*5.1+3.)*0.15; }
`;
function detail(m, f, bump, alb, panel) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    if (prev) prev(sh);
    if (GFX < 2) return;
    sh.uniforms.uDet = { value: new THREE.Vector4(f, bump, alb, panel) };
    sh.vertexShader = DETAIL_V + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;');
    sh.fragmentShader = DETAIL_F + sh.fragmentShader
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  { vec3 q=vOP*uDet.x; float e=0.08; float n0=dfb(q);
    vec3 g=vec3(dfb(q+vec3(e,0,0))-n0, dfb(q+vec3(0,e,0))-n0, dfb(q+vec3(0,0,e))-n0)/e;
    normal=normalize(normal-uDet.y*normalize(normalMatrix*g)*length(g)*0.2); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float n0=dfb(vOP*uDet.x*0.6), n1=dn(vOP*uDet.x*4.);
    diffuseColor.rgb*=1.-uDet.z*(0.55-n0)*1.3; if(uDet.y>0.) diffuseColor.rgb*=1.-uDet.z*0.35*step(0.82,n1);
    if(uDet.w>0.){ vec3 gq=abs(fract(vOP*uDet.w)-0.5); float seam=min(min(gq.x,gq.y),gq.z); diffuseColor.rgb*=0.72+0.28*smoothstep(0.0,0.035,seam);
      diffuseColor.rgb*=0.9+0.2*dh(floor(vOP*uDet.w)); } }`);
  };
  const pk = m.customProgramCacheKey;
  m.customProgramCacheKey = () => (pk ? pk() : '') + (GFX >= 2 ? 'det' + [f, bump, alb, panel].join('_') : 'plain');
}
// ---------- the renderer ----------
export function create3D(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  } catch (e) { console.error(e); return null; }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(60, 1, 0.3, 6000), NEAR = [0.3, 6000];
  cam.matrixAutoUpdate = false;
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.6), fill = new THREE.DirectionalLight(0xc8b08a, 0), amb = new THREE.AmbientLight(0x8090b0, 0.14);
  scene.add(sun, sun.target, fill, fill.target, amb);
  // the ship's floodlights (a lamp inside the hull lights the rocks round it, not the hull itself), and a soft light from the camera side
  const work = new THREE.PointLight(0xffd9a8, 700, 0, 2), camFill = new THREE.DirectionalLight(0xdfe4f2, 0.6);
  scene.add(work, camFill, camFill.target);
  amb.intensity = 0.45;
  // levels 1 and up: the Sun casts shadows, the world ahead lights the ship in its own colour, the sky gives a faint cool fill
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
  { const c = sun.shadow.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 10; c.far = 400; c.updateProjectionMatrix(); }
  const hemi = new THREE.HemisphereLight(0x7f95c8, 0x2a1c14, 0); scene.add(hemi);
  const rims = [];
  let LOOK = 1;
  let hemiI = 0; // the planet's light and the ship's own bounce, kept when the look is set again
  const L2 = { sun: 3.1, cam: 0.04, fill: 0.22, hemi: 0.42, bounce: 0.5, env: 0.8, rim: 0.1, glowT: 0.86, con: 1 };
  function lightsFor() {
    const on = GFX >= 1;
    renderer.shadowMap.enabled = on; sun.castShadow = on;
    amb.intensity = on ? 0.12 : 0.45; camFill.intensity = on ? 0.22 : 0.6; sun.intensity = on ? 3.2 : 2.6; hemi.intensity = on ? 0.5 : 0;
    for (const r of rims) r.u.value.copy(r.c).multiplyScalar(r.k * (on ? 0.45 : 1));
    if (LOOK === 2) { amb.intensity = 0; hemi.intensity = hemiI; camFill.intensity = L2.cam; sun.intensity = L2.sun; for (const r of rims) r.u.value.copy(r.c).multiplyScalar(r.k * L2.rim); }
    // the floodlight sits inside the hull: with the photographic looks it would light the cockpit through the walls
    work.intensity = LOOK === 1 ? 700 : 0;
    scene.environment = LOOK === 2 ? envTex : null; scene.environmentIntensity = L2.env;
  }
  // look 2: an environment of the dark sky, the glow of the world below and a soft halo round the Sun, for reflections and bounce light
  let envTex = null, envKey = '', pmrem = null;
  function makeEnv(sd, fd, fc, fi) {
    const key = [sd, fd, fc, fi].flat().map(v => Math.round(+v * 20)).join(','); // coarse, so a slow change of light rebuilds it now and then, not every frame
    if (key === envKey) return; envKey = key;
    const W = 256, H = 128, d = new Float32Array(W * H * 4);
    const n = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, S = n(sd), F = fd ? n(fd) : null;
    for (let j = 0; j < H; j++) { const th = ((j + 0.5) / H - 0.5) * Math.PI, cy = Math.sin(th), ch = Math.cos(th);
      for (let i = 0; i < W; i++) { const ph = ((i + 0.5) / W - 0.5) * Math.PI * 2, x = Math.cos(ph) * ch, z = Math.sin(ph) * ch, o = (j * W + i) * 4;
        let r = 0.006, g = 0.007, b = 0.011;
        if (F) { const k = Math.max(0, x * F[0] + cy * F[1] + z * F[2]); const w = Math.pow(k, 1.6) * fi * 0.55; r += fc[0] * w; g += fc[1] * w; b += fc[2] * w; }
        const ks = Math.max(0, x * S[0] + cy * S[1] + z * S[2]); const sw = Math.pow(ks, 24) * 2.2 + Math.pow(ks, 4) * 0.05; r += sw; g += sw * 0.96; b += sw * 0.9;
        d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 1; } }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true;
    if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
    if (envTex) envTex.dispose(); envTex = pmrem.fromEquirectangular(t).texture; t.dispose();
    if (LOOK === 2) scene.environment = envTex;
  }
  let lastLight = null, lastFill = null, camF = 1000;
  // once a frame: turn the light's directions into the camera's frame for the edge light. A ship seen from far away is
  // only a few dozen pixels, so its ink lines go and the light on it grows, or it would be a dark smudge on a dark sky
  const eV = new THREE.Vector3();
  function lightEdges() {
    cam.updateMatrixWorld();
    const L = lastLight || [0, 0, 1];
    EDGE.uSunV.value.set(L[0], L[1], L[2]).transformDirection(cam.matrixWorldInverse);
    if (lastFill) { const [d, c, k] = lastFill; EDGE.uPlV.value.set(d[0], d[1], d[2]).transformDirection(cam.matrixWorldInverse); EDGE.uPlC.value.setRGB(c[0] * k * 0.3, c[1] * k * 0.3, c[2] * k * 0.3); } else EDGE.uPlC.value.setRGB(0, 0, 0);
    let far = 0;
    if (shipInfo && ship && LOOK === 2) {
      cam.getWorldPosition(eV); const px = 2 * shipInfo.rad * camF / Math.max(1, eV.distanceTo(ship.position));
      far = 1 - Math.min(1, Math.max(0, (px - 70) / 190));
    }
    EDGE.uEdK.value = LOOK === 3 ? 0.25 : 1 + far * 1.8;
    if (LOOK === 2) { sun.intensity = L2.sun * (1 + 0.45 * far); shipHull.visible = far < 0.9; shipHull.uniforms.uPx.value = (L2.inkPx ?? 1) * (1 - far); edgeMat.visible = far < 0.9; edgeMat.opacity = (L2.edge ?? 0.3) * (1 - far); }
    else { shipHull.visible = edgeMat.visible = true; }
  }
  // look 2: the Sun's shadow camera hugs the ship, so a 4096 map gives millimetre shadows
  // look 3 (inside the cockpit): it hugs the cabin instead, so the canopy's frame and the panel cast crisp shadows
  function fitShadow() {
    if ((LOOK !== 2 && LOOK !== 3) || !shipInfo) return;
    const ck = LOOK === 3 && shipInfo.cabin;
    const [mn, mx] = shipInfo.box, c = ck ? shipInfo.cabin.c.slice() : [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], R = ck ? shipInfo.cabin.r : shipInfo.rad * 1.05 + 0.5;
    if (ship) c[1] += ship.position.y;
    const sc = sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 150 - R * 1.6; sc.far = 150 + R * 1.6; sc.updateProjectionMatrix();
    sun.target.position.set(...c); const L = lastLight || [0.5, 0.6, 0.6], l = Math.hypot(...L); sun.position.set(c[0] + L[0] / l * 150, c[1] + L[1] / l * 150, c[2] + L[2] / l * 150); sun.target.updateMatrixWorld();
  }
  function setLook(n, o = {}) {
    LOOK = n; Object.assign(L2, o);
    const big = n === 2 && GFX >= 3 ? 4096 : 2048; if (sun.shadow.mapSize.x !== big) { sun.shadow.mapSize.set(big, big); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    sun.shadow.bias = n === 2 ? -0.0003 : n === 3 ? -0.0002 : -0.0006; sun.shadow.normalBias = n === 2 ? 0.045 : n === 3 ? 0.012 : 0.06;
    if (n !== 2 && n !== 3) { const c = sun.shadow.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 10; c.far = 400; c.updateProjectionMatrix(); sun.target.position.set(0, 0, 0); }
    shipHull.uniforms.uCol.value.setRGB(...(n === 2 ? (L2.ink || [0.02, 0.022, 0.03]) : [0.95, 0.91, 0.82])); shipHull.uniforms.uPx.value = n === 2 ? (L2.inkPx ?? 1.0) : 1.6;
    edgeMat.opacity = n === 2 ? (L2.edge ?? 0.3) : 0.75;
    post.uniforms.uCon.value = n === 2 ? L2.con : 0; post.uniforms.uAOk.value = L2.aok ?? 1; post.uniforms.uGlowT.value = n === 2 ? L2.glowT : 0.62;
    lightsFor(); fitShadow();
  }
  const shipRoot = new THREE.Group(), rockRoot = new THREE.Group(), fxRoot = new THREE.Group();
  scene.add(shipRoot, rockRoot, fxRoot);
  let W = 1, H = 1, PR = 1, RT = null;

  // ink outlines: a silhouette hull a fixed number of pixels wide, and panel edges
  const hullMats = [];
  const hullMat = px => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uPx: { value: px }, uK: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uCol: { value: new THREE.Color(0.06, 0.05, 0.045) } }, side: THREE.BackSide,
      vertexShader: `uniform float uPx; uniform float uK; uniform vec2 uRes; void main(){ vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); vec2 o=normalize(n.xy+1e-5); c.xy+=o*uPx*uK*2./uRes*c.w; gl_Position=c; }`,
      fragmentShader: `uniform vec3 uCol; void main(){ gl_FragColor=vec4(uCol,1.); }`
    });
    hullMats.push(m); return m;
  };
  const setHullRes = (w, h, k) => hullMats.forEach(m => { m.uniforms.uRes.value.set(w, h); m.uniforms.uK.value = k; });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x15110e, transparent: true, opacity: 0.75 });
  // the Vector interface shows the ship in the hangar as a wireframe: lit edges over a dark fill that hides the lines behind
  const wireMat = new THREE.LineBasicMaterial({ color: 0x8af5ff }), wireFill = new THREE.MeshBasicMaterial({ color: 0x02080b, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const shipHull = hullMat(1.6); shipHull.uniforms.uCol.value.setRGB(0.95, 0.91, 0.82);
  // light that catches the edges: warm on the side the Sun is on, and the colour of the world nearby on the side facing it.
  // The directions are given in view space and are shared by every surface (see lightEdges)
  const EDGE = { uSunV: { value: new THREE.Vector3(0, 0, 1) }, uPlV: { value: new THREE.Vector3(0, -1, 0) }, uPlC: { value: new THREE.Color(0, 0, 0) }, uEdK: { value: 1 } };
  const rimify = (m, col, k) => { const r = { c: new THREE.Color(col), k, u: { value: new THREE.Color(col).multiplyScalar(k * (GFX >= 1 ? 0.45 : 1)) } }; rims.push(r); m.onBeforeCompile = sh => { sh.uniforms.uRim = r.u; Object.assign(sh.uniforms, EDGE);
    sh.fragmentShader = 'uniform vec3 uRim; uniform vec3 uSunV; uniform vec3 uPlV; uniform vec3 uPlC; uniform float uEdK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float fr=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.6);
    float sl=smoothstep(-0.25,0.65,dot(normal,uSunV)), pl=smoothstep(-0.25,0.85,dot(normal,uPlV));
    totalEmissiveRadiance+=uRim*fr*(0.12+sl*2.6*uEdK)+uPlC*(diffuseColor.rgb*pl*0.55+fr*pl*0.5)*uEdK; }`); }; m.customProgramCacheKey = () => 'edge'; return m; };
  // light that only adds (glows, plumes): premultiplied, so it adds to the sky below without covering it
  const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };

  function glassMat() {
    const m = new THREE.MeshStandardMaterial({ color: 0x0a1014, roughness: 0.03, metalness: 0.0, transparent: true, depthWrite: false, envMapIntensity: 2.2, side: THREE.FrontSide });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
  { float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.6); gl_FragColor.a=mix(0.16,0.94,fr); }`); };
    return m;
  }
  // merge a built ship into a few meshes (one per kind of surface), one ink hull and one set of panel lines
  function bake(g, edgeAngle = 30) {
    g.updateMatrixWorld(true);
    const groups = new Map(), hullParts = [], edgeParts = [], decals = [], glass = [], keepL = [];
    g.traverse(m => {
      if (m.isLight) { keepL.push(m); return; }
      if (!m.isMesh) return;
      if (m.userData.decal) { decals.push(m); return; }
      if (m.material && m.material.userData.glass) { glass.push(m); return; }
      const mt = m.material, smooth = !!mt.userData.smooth;
      let geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld);
      if (geo.index) geo = geo.toNonIndexed();
      const n = geo.attributes.position.count;
      let col;
      if (mt.vertexColors && geo.attributes.color) col = geo.attributes.color.array.slice();
      else { col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([mt.color.r, mt.color.g, mt.color.b], i * 3); }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', geo.attributes.position.clone()); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (smooth && geo.attributes.normal) out.setAttribute('normal', geo.attributes.normal.clone()); else out.computeVertexNormals();
      const key = [mt.roughness, mt.metalness, mt.emissive.getHex(), mt.emissiveIntensity, mt.side, smooth, mt.envMapIntensity, mt.userData.panel ?? -1, mt.userData.grime ?? -1, !!mt.userData.noCast].join('|');
      if (!groups.has(key)) groups.set(key, { mt, list: [] });
      groups.get(key).list.push(out);
      if (!m.userData.noInk) {
        const h = new THREE.BufferGeometry(); h.setAttribute('position', geo.attributes.position.clone());
        const mg = mergeVertices(h, 1e-4); mg.computeVertexNormals(); hullParts.push(mg);
        edgeParts.push(new THREE.EdgesGeometry(geo, edgeAngle));
      }
    });
    const out = new THREE.Group();
    for (const { mt, list } of groups.values()) {
      const sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: mt.roughness, metalness: mt.metalness, flatShading: !mt.userData.smooth, emissive: mt.emissive, emissiveIntensity: mt.emissiveIntensity, side: mt.side, envMapIntensity: mt.envMapIntensity });
      rimify(sm, 0xbfd8ff, 0.9); detail(sm, 2.2, mt.userData.smooth ? 0 : (mt.userData.bump ?? 0.5), mt.userData.smooth ? Math.min(0.1, mt.userData.grime ?? 0.1) : (mt.userData.grime ?? 0.22), mt.userData.panel ?? (sm.emissiveIntensity > 0.3 && mt.emissive.getHex() ? 0 : 0.9));
      { const me = new THREE.Mesh(mergeGeometries(list), sm); me.castShadow = !mt.userData.noCast; me.receiveShadow = true; out.add(me); }
    }
    if (hullParts.length) out.add(new THREE.Mesh(mergeGeometries(hullParts), shipHull));
    if (edgeParts.length) out.add(new THREE.LineSegments(mergeGeometries(edgeParts), edgeMat));
    for (const l of keepL) { l.matrixWorld.decompose(l.position, l.quaternion, l.scale); l.removeFromParent(); out.add(l); }
    for (const d of decals) { d.matrixWorld.decompose(d.position, d.quaternion, d.scale); d.removeFromParent(); if (LOOK === 2 && d.material.isMeshBasicMaterial) { const o = d.material; d.material = new THREE.MeshStandardMaterial({ map: o.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.55, metalness: 0 }); o.dispose(); d.receiveShadow = true; } out.add(d); }
    if (glass.length) { const gm = glassMat(); const list = glass.map(m => { let q = m.geometry.clone(); q.applyMatrix4(m.matrixWorld); if (q.index) q = q.toNonIndexed(); if (!q.attributes.normal) q.computeVertexNormals(); const o = new THREE.BufferGeometry(); o.setAttribute('position', q.attributes.position); o.setAttribute('normal', q.attributes.normal); return o; });
      const gl = new THREE.Mesh(mergeGeometries(list), gm); gl.renderOrder = 5; gl.castShadow = false; gl.receiveShadow = false; out.add(gl); }
    out.userData.info = g.userData.info;
    g.traverse(m => { if (m.isMesh && !m.userData.decal) { m.geometry.dispose(); m.material.dispose(); } });
    return out;
  }
  function disposeTree(o) { o.traverse(m => { if (m.geometry && !m.isSprite) m.geometry.dispose(); if (m.userData.om) { if (m.userData.om !== shipHull) m.userData.om.dispose(); m.userData.om = null; } if (m.material && m.material !== shipHull && m.material !== edgeMat && m.material !== wireMat && m.material !== wireFill) { if (m.material.map && m.material.map !== haloTex) m.material.map.dispose(); m.material.dispose(); } }); }
  function buildShip(model, name, no) {
    const [mid, cfg] = model.split('@'); const g = bake((BUILD[mid] || wren)(name, no, cfg), mid === 'petrel' ? 32 : 30);
    const bb = new THREE.Box3().setFromObject(g);
    const info = g.userData.info;
    info.box = [bb.min.toArray(), bb.max.toArray()];
    info.len = bb.max.x - bb.min.x; info.model = model; info.rad = bb.max.distanceTo(bb.min) / 2;
    return g;
  }

  // ---------- the player's ship ----------
  let ship = null, shipKey = '', shipInfo = null;
  const plumes = [];
  const plumeMat = () => new THREE.ShaderMaterial({
    ...ADD, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(1, 1, 1) }, uI: { value: 0 } },
    vertexShader: `varying float vT; void main(){ vT=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uI; varying float vT; void main(){ float a=pow(1.-vT,1.6)*uI; gl_FragColor=vec4(uCol,a); }`
  });
  // ships with sockets in the hull (the Lark): the modules are part of the build, one size per tier
  const tierOf = n => n >= 200 ? 5 : n >= 100 ? 4 : n >= 50 ? 3 : n >= 25 ? 2 : n >= 10 ? 1 : 0, TIER_N = [1, 10, 25, 50, 100, 200];
  let lastArgs = null;
  const integ = model => { const m = MODELS[model.split('@')[0]]; return !!(m && m.integ); };
  const withMods = model => { const own = MOD_IDS.filter(id => (modCounts[id] || 0) > 0); return own.length ? model + (model.includes('@') ? '' : '@') + '/M=' + own.map(id => id + ':' + TIER_N[tierOf(modCounts[id])]).join(',') : model; };
  function setShip(model, name, no, force) {
    lastArgs = [model, name, no];
    if (integ(model)) model = withMods(model);
    const key = model + '|' + name + '|' + no;
    if (key === shipKey && ship && !force) return shipInfo;
    if (ghostG) dropGhost();
    if (ship) { shipRoot.remove(ship); disposeTree(ship); }
    plumes.length = 0; modGroup = null; modKey = ''; orbiters.length = 0;
    ship = buildShip(model, name, no); shipKey = key; shipInfo = ship.userData.info;
    if (shipInfo.integ) { modSlots = { ...(shipInfo.modPts || {}) }; modBox = null; }
    // exhaust: a widening cone behind each nozzle, faint and see-through as a vacuum plume is
    for (const [x, y, z, r] of shipInfo.engines) {
      const L = r * 7, geo = new THREE.CylinderGeometry(r * 2.4, r * 0.95, L, 24, 1, true);
      const m = new THREE.Mesh(geo, plumeMat()); m.rotation.z = Math.PI / 2; m.position.set(x - L / 2, y, z); m.renderOrder = 5;
      ship.add(m); plumes.push(m);
    }
    if (shipInfo.star) {
      const s = halo(0xc9a24a, 1.4, 0.9); s.position.fromArray(shipInfo.star); s.visible = false; ship.add(s); shipInfo.starSprite = s;
    }
    {
      // navigation lights, by the convention of ships and aircraft: red to port, green to starboard, a white strobe on top; and the floodlights' glow
      const [mn, mx] = shipInfo.box, cx = (mn[0] + mx[0]) / 2, cy = (mn[1] + mx[1]) / 2;
      for (const [col, pos, sz] of shipInfo.navs ? shipInfo.navs.map(([c, p, z]) => [c, p, z * 0.55]) : [[0xff3a2a, [cx, cy, mn[2] - 0.1], 2.2], [0x3dff7a, [cx, cy, mx[2] + 0.1], 2.2], [0xffffff, [cx - 0.2 * (mx[0] - mn[0]), mx[1] + 0.1, 0], 1.8],
        [0xfff0d0, [mx[0] - 0.3, cy - 0.25 * (mx[1] - mn[1]), 0.35 * (mx[2] - mn[2])], 3.2], [0xfff0d0, [mx[0] - 0.3, cy - 0.25 * (mx[1] - mn[1]), -0.35 * (mx[2] - mn[2])], 3.2]]) {
        const h = halo(col, sz * 0.42, 0.85); h.position.fromArray(pos); ship.add(h); if (col === 0xffffff) shipInfo.strobe = h;
      }
    }
    shipRoot.add(ship);
    if (!shipInfo.integ) setMods(modCounts);
    fitShadow();
    return shipInfo;
  }

  // ---------- the modules, on a truss across the ship that grows outwards as you add kinds ----------
  let modCounts = {}, modGroup = null, modKey = '', modSlots = {}, modBox = null;
  const orbiters = [];
  // how many of a kind you see: 1, 2, 3 or 4 for 1, 3, 7 and 15 or more
  const visOf = n => n > 0 ? Math.min(4, Math.ceil(Math.log2(n + 1))) : 0;
  function setMods(counts, only) {
    modCounts = { ...counts };
    if (only) return modSlots;
    if (shipInfo && shipInfo.integ && lastArgs) { setShip(...lastArgs); return modSlots; }
    const key = MOD_IDS.map(id => visOf(modCounts[id] || 0)).join('');
    if (key === modKey && (modGroup ? modGroup.parent === ship : true) && ship) return modSlots;
    modKey = key;
    if (modGroup) { modGroup.removeFromParent(); disposeTree(modGroup); modGroup = null; }
    orbiters.length = 0; modSlots = {}; modBox = null;
    if (!ship || !shipInfo) return modSlots;
    const own = MOD_IDS.map((id, i) => [id, i, visOf(modCounts[id] || 0)]).filter(q => q[2] > 0);
    if (!own.length) return modSlots;
    const [mn, mx] = shipInfo.box, L = mx[0] - mn[0], s = Math.min(1.8, Math.max(0.8, L / 12));
    const xc = (mn[0] + mx[0]) / 2 - 0.08 * L, yc = (mn[1] + mx[1]) / 2, hz = Math.max(Math.abs(mn[2]), Math.abs(mx[2]));
    const raw = new THREE.Group(), step = 2.1 * s, tw = 0.42 * s;
    // kinds take turns on either side, the first on the near side
    const zOf = i => (i % 2 ? -1 : 1) * (hz + (Math.floor(i / 2) + 0.65) * step);
    let zp = hz * 0.5, zn = -hz * 0.5;
    for (const [, i] of own) { const z = zOf(i); if (z > 0) zp = Math.max(zp, z + 0.45 * step); else zn = Math.min(zn, z - 0.45 * step); }
    const tl = zp - zn, zm = (zp + zn) / 2;
    modBox = [[xc - 3.6 * s, yc - tw / 2 - 1.3 * s, zn], [xc + 3.6 * s, yc + tw / 2 + 1.3 * s, zp]];
    // the truss: four rails and zig-zag braces
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) along(mesh(cyl(0.05 * s, 0.05 * s, tl, 6), metal(), xc + dx * tw / 2, yc + dy * tw / 2, zm, raw), 'z');
    const nb = Math.max(2, Math.round(tl / tw)), seg = tl / nb;
    for (let k = 0; k < nb; k++) {
      const z = zn + (k + 0.5) * seg;
      for (const dy of [1, -1]) { const b = mesh(box(0.035 * s, 0.035 * s, Math.hypot(tw, seg)), metal(), xc, yc + dy * tw / 2, z, raw); b.rotation.y = (k % 2 ? 1 : -1) * Math.atan2(tw, seg); }
    }
    for (const [id, i, vis] of own) {
      const z = zOf(i);
      for (let k = 0; k < vis; k++) {
        const g = new THREE.Group(); MOD_BUILD[id](g); g.scale.setScalar(s);
        const x = xc + (k - (vis - 1) / 2) * 1.75 * s, up = k % 2 ? -1 : 1;
        g.position.set(x, yc + up * (tw / 2 + 0.62 * s), z);
        if (up < 0) g.rotation.x = Math.PI;
        raw.add(g);
        mesh(box(0.07 * s, 0.4 * s, 0.07 * s), metal(), x, yc + up * (tw / 2 + 0.16 * s), z, raw);
      }
      modSlots[id] = [xc, yc + tw / 2 + 1.0 * s, z];
    }
    modGroup = bake(raw, 30); ship.add(modGroup);
    // drones on their rounds about the ship
    const nd = Math.min(3, visOf(modCounts.drone || 0));
    for (let k = 0; k < nd; k++) {
      const r = new THREE.Group(); MOD_BUILD.drone(r); r.scale.setScalar(s * 0.8);
      const d = bake(r, 30); modGroup.add(d);
      orbiters.push({ o: d, ph: k * 2.1, r: 0.5 * L + 2.5 * s, y: yc + (k - 1) * 0.9 * s, x: xc });
    }
    return modSlots;
  }
  const PLUME = { chem: [0.75, 0.82, 1.0], ntr: [1.0, 0.86, 0.78], sep: [0.42, 0.58, 1.0], nep: [0.5, 0.52, 1.0] };
  function setBurn(k, kind) { const c = PLUME[kind] || PLUME.chem; for (const p of plumes) { p.material.uniforms.uI.value = k * (kind === 'sep' || kind === 'nep' ? 0.75 : 0.55); p.material.uniforms.uCol.value.setRGB(...c); p.visible = k > 0.01; } }

  // a soft glow sprite (rare objects)
  let haloTex = null;
  function halo(col, size, op = 0.5) {
    if (!haloTex) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      haloTex = new THREE.CanvasTexture(c);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: col, opacity: op, ...ADD }));
    sp.scale.set(size, size, 1); sp.renderOrder = 4; return sp;
  }

  // ---------- rocks ----------
  const geoCache = new Map(), matCache = new Map();
  const rockMat = (type, o = {}) => {
    const k = ROCK[type] || ROCK.C, key = type + '|' + (o.metal ?? '') + '|' + (o.glow ?? '');
    if (!matCache.has(key)) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: type === 'debris' ? 0.45 : k.r, metalness: o.metal ?? (type === 'debris' ? 0.5 : k.m || 0), flatShading: true, emissive: o.glow || 0, emissiveIntensity: o.glow ? 0.25 : 0 });
      rimify(m, 0xffe2b0, 1.1); detail(m, 7, type === 'M' || type === 'debris' ? 1.2 : 2.4, 0.5, 0); matCache.set(key, m); }
    return matCache.get(key);
  };
  function cachedGeo(key, make) {
    if (!geoCache.has(key)) {
      const g = make(), h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position.clone());
      const mg = mergeVertices(h, 1e-4); mg.computeVertexNormals();
      geoCache.set(key, { g, h: mg });
    }
    return geoCache.get(key);
  }
  // the looks of the rare specimens, by family: crystals, metal, chondrules, veins, a lit face, a moonlet, glass,
  // dark red ices, basalt, and the long thin shape of an interstellar visitor
  function specLook(p, inkHex) {
    const ink = hex3(inkHex || '#c9a24a'), R = rng(p.n * 7 + 3);
    switch (p.fam) {
      case 0: return { type: 'C', o: { crystal: ink }, shards: { n: 9, col: ink, k: 0.55 } };
      case 1: return { type: 'M', o: { vein: [0.86, 0.8, 0.6], metal: 0.6 } };
      case 2: return { type: 'L', o: { spots: { n: 9, col: [0.9, 0.86, 0.76] }, craters: 12 } };
      case 3: return { type: 'C', o: { vein: ink } };
      case 4: return { type: 'comet', o: { hot: { dir: new THREE.Vector3(R() - 0.5, 0.8, R() - 0.5).normalize(), col: ink } } };
      case 5: return { type: 'S', o: {}, moon: true };
      case 6: return { type: 'S', o: { spots: { n: 6, col: [0.13, 0.12, 0.12] }, craters: 20 } };
      case 7: return { type: 'D', o: { col: [0.42, 0.18, 0.12] } };
      case 8: return { type: 'V', o: { crystal: ink } };
      case 9: return { type: 'S', o: { shape: [1, 0.3, 0.36], col: [0.5, 0.33, 0.25], craters: 4 } };
    }
    return { type: 'C', o: {} };
  }
  // o: the game's rock {type, seed, spec, tint} -> a mesh of radius 1 (scale it to the rock's size)
  function addRock(o, tierCol, inkCol) {
    let mesh;
    if (o.spec) {
      const L = specLook(o.spec, inkCol), e = cachedGeo('spec' + o.spec.n, () => rockGeo(L.type, o.spec.n * 7 + 3, { detail: 8, ...L.o }));
      mesh = new THREE.Mesh(e.g, rockMat(L.type, { metal: L.o.metal, glow: inkCol }));
      if (L.shards) {
        const R = rng(o.spec.n), gm = new THREE.MeshStandardMaterial({ color: new THREE.Color(...L.shards.col), roughness: 0.2, metalness: 0.1, flatShading: true, emissive: new THREE.Color(...L.shards.col), emissiveIntensity: 0.4 });
        const pos = e.g.attributes.position, nor = e.g.attributes.normal;
        for (let i = 0; i < L.shards.n; i++) {
          const j = Math.floor(R() * pos.count), sh = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), gm);
          const len = (0.18 + R() * 0.28) * L.shards.k; sh.scale.set(len * 0.32, len, len * 0.32); sh.position.fromBufferAttribute(pos, j);
          sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().fromBufferAttribute(nor, j).normalize()); mesh.add(sh);
        }
      }
      if (L.moon) { const m = cachedGeo('moonlet', () => rockGeo('S', 77, { detail: 4 })); const mm = new THREE.Mesh(m.g, rockMat('S')); mm.scale.setScalar(0.22); mm.position.set(1.7, 0.2, 0); mm.userData.orbit = 1.7; mesh.add(mm); }
      const h = halo(tierCol, 4.6, 0.35); mesh.add(h);
    } else {
      const v = o.seed % 6;
      const e = o.type === 'rubble' ? cachedGeo('rubble' + v, () => rubbleGeo(v + 1)) : o.type === 'debris' ? cachedGeo('debris' + v, () => debrisGeo(v + 1))
        : cachedGeo(o.type + v, () => rockGeo(o.type, v * 7919 + o.type.length * 31 + 1, { detail: 6 }));
      mesh = new THREE.Mesh(e.g, rockMat(o.type));
    }
    const R = rng(o.seed);
    mesh.rotation.set(R() * 6, R() * 6, R() * 6);
    mesh.userData.axis = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
    mesh.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial) q.castShadow = q.receiveShadow = true; });
    rockRoot.add(mesh);
    return mesh;
  }
  function dropRock(mesh) { if (mesh) mesh.removeFromParent(); }
  function clearRocks() { while (rockRoot.children.length) rockRoot.children[0].removeFromParent(); }

  // ---------- dust and chips ----------
  // With no air, dust thrown off a rock flies in straight lines and never billows: each grain cloud keeps its speed,
  // spreads and thins. The GPU moves them; new ones overwrite the oldest
  const DN = 700, dA = { aP: 3, aV: 3, aB: 4, aC: 3 }, dGeo = new THREE.BufferGeometry(); let dI = 0, dLast = -99;
  for (const k in dA) dGeo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(DN * dA[k]).fill(k === 'aB' ? -99 : 0), dA[k]));
  dGeo.setAttribute('position', dGeo.attributes.aP);
  const dMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: { value: 0 }, uF: { value: 1000 }, uSunV: EDGE.uSunV },
    vertexShader: `attribute vec3 aP; attribute vec3 aV; attribute vec4 aB; attribute vec3 aC; uniform float uT; uniform float uF; varying vec3 vC; varying float vA; varying float vS;
void main(){ float dt=uT-aB.x, a=dt/max(aB.y,0.01); vC=aC; vS=aB.w; vA=0.; gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.;
  if(a<0.||a>=1.) return; vec4 mv=viewMatrix*vec4(aP+aV*dt,1.); if(mv.z>-0.5) return;
  gl_Position=projectionMatrix*mv; float s=aB.z*(0.45+1.7*sqrt(a)); gl_PointSize=clamp(s*uF/-mv.z,1.,220.); vA=(1.-a)*(1.-a)*min(1.,a*14.+0.4); }`,
    fragmentShader: `uniform vec3 uSunV; varying vec3 vC; varying float vA; varying float vS;
void main(){ vec2 q=(gl_PointCoord-0.5)*vec2(2.,-2.); float r=length(q); if(r>1.||vA<=0.) discard;
  float lump=0.75+0.25*sin(q.x*5.+vS*9.)*sin(q.y*4.+vS*17.); float a=pow(1.-r,1.3)*vA*0.42*lump;
  float l=0.6+0.55*dot(q,uSunV.xy)+0.25*max(uSunV.z,0.); gl_FragColor=vec4(vC*max(l,0.12)*a*1.5,a); }` });
  const dPts = new THREE.Points(dGeo, dMat); dPts.frustumCulled = false; dPts.renderOrder = 3; dPts.visible = false; fxRoot.add(dPts);
  const rv = () => { const u = Math.random() * 2 - 1, a = Math.random() * 6.2832, r = Math.sqrt(1 - u * u); return [r * Math.cos(a), u, r * Math.sin(a)]; };
  const typeCol = ty => { const c = (ROCK[ty] || ROCK.C).col; return ty === 'ice' || ty === 'comet' ? [0.86, 0.92, 1] : c.map(v => Math.min(1, v * 1.25 + 0.08)); };
  // o: { p, v: drift, n, r: where they start, sp: speed, s: size, life, type, dir: throw them this way }
  function dust(o, t) {
    const A = dGeo.attributes, c = o.col || typeCol(o.type);
    for (let i = 0; i < o.n; i++) {
      const j = dI++ % DN, d = rv(), k = (o.sp || 1) * (0.25 + Math.random()), D = o.dir ? d.map((x, m) => x * 0.55 + o.dir[m]) : d, g = 0.8 + Math.random() * 0.4;
      A.aP.setXYZ(j, o.p[0] + d[0] * (o.r || 0), o.p[1] + d[1] * (o.r || 0), o.p[2] + d[2] * (o.r || 0));
      const v = o.v || [0, 0, 0]; A.aV.setXYZ(j, v[0] + D[0] * k, v[1] + D[1] * k, v[2] + D[2] * k);
      A.aB.setXYZW(j, t, (o.life || 1.4) * (0.6 + Math.random() * 0.8), (o.s || 0.8) * (0.6 + Math.random() * 0.8), Math.random()); A.aC.setXYZ(j, c[0] * g, c[1] * g, c[2] * g);
    }
    for (const k in dA) A[k].needsUpdate = true; dLast = t;
  }
  // solid chips, tumbling
  const CN = 90, cMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }); rimify(cMat, 0xffe2b0, 1.1);
  const cMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), cMat, CN), cS = []; let cI = 0; cMesh.frustumCulled = false; cMesh.visible = false; fxRoot.add(cMesh);
  { const z = new THREE.Matrix4().makeScale(0, 0, 0), w = new THREE.Color(1, 1, 1); for (let i = 0; i < CN; i++) { cMesh.setMatrixAt(i, z); cMesh.setColorAt(i, w); } }
  function chips(o, t) {
    const c = o.col || typeCol(o.type), C = new THREE.Color();
    for (let i = 0; i < o.n; i++) {
      const j = cI++ % CN, d = rv(), k = (o.sp || 1) * (0.4 + Math.random() * 1.2), v = o.v || [0, 0, 0], D = o.dir ? d.map((x, m) => x * 0.6 + o.dir[m]) : d;
      cS[j] = { p: o.p.map((x, m) => x + d[m] * (o.r || 0)), v: v.map((x, m) => x + D[m] * k), t0: t, life: (o.life || 1.8) * (0.6 + Math.random() * 0.8), s: (o.s || 0.12) * (0.5 + Math.random()), ax: new THREE.Vector3(...rv()), w: 2 + Math.random() * 7, q: [0.7 + Math.random() * 0.6, 0.6 + Math.random() * 0.5] };
      const g = 0.7 + Math.random() * 0.5; cMesh.setColorAt(j, C.setRGB(c[0] * g, c[1] * g, c[2] * g));
    }
    cMesh.instanceColor.needsUpdate = true; cMesh.visible = true;
  }
  const cM = new THREE.Matrix4(), cQ = new THREE.Quaternion(), cP = new THREE.Vector3(), cZ = new THREE.Vector3();
  function debrisStep(t) {
    dMat.uniforms.uT.value = t; dMat.uniforms.uF.value = camF * PR; dPts.visible = t - dLast < 4;
    if (!cMesh.visible) return;
    let live = 0;
    for (let j = 0; j < CN; j++) { const c = cS[j]; if (!c) continue; const dt = t - c.t0, a = dt / c.life;
      if (a >= 1 || a < 0) { cMesh.setMatrixAt(j, cM.makeScale(0, 0, 0)); cS[j] = null; continue; }
      live++; const s = c.s * (a > 0.75 ? (1 - a) * 4 : 1); cQ.setFromAxisAngle(c.ax, c.w * dt);
      cMesh.setMatrixAt(j, cM.compose(cP.set(c.p[0] + c.v[0] * dt, c.p[1] + c.v[1] * dt, c.p[2] + c.v[2] * dt), cQ, cZ.set(s, s * c.q[0], s * c.q[1]))); }
    cMesh.instanceMatrix.needsUpdate = true; if (!live) cMesh.visible = false;
  }

  // ---------- the capture beam: an electron beam from the emitter in a pod's nose to the rock it holds. The
  // charge it leaves on the rock is what pulls (an electrostatic tractor); a real one would barely show, so the
  // light here is for the eye. Additive and premultiplied, so it glows over the sky as well as over the ship ----------
  const BADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const beamRoot = new THREE.Group(); scene.add(beamRoot);
  const B_VS = 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vY=uv.y; gl_Position=projectionMatrix*mv; }';
  const B_FS = `uniform vec3 uC; uniform float uK; uniform float uG; uniform float uL; uniform float uT; varying vec3 vN; varying vec3 vV; varying float vY;
    void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float core=pow(f,uK);
      float s=vY*uL; float pulse=0.72+0.28*sin(s*5.-uT*22.)*sin(s*1.3+uT*3.);
      float ends=smoothstep(0.,0.03,1.-vY)*(0.55+0.45*smoothstep(0.,0.25,vY));
      vec3 c=uC*core*pulse*ends*uG; gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))); }`;
  const S_VS = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }';
  const S_FS = `uniform vec3 uC; uniform float uG; uniform float uP; varying vec3 vN; varying vec3 vV;
    void main(){ float d=abs(dot(normalize(vN),normalize(vV))); float k=uP>0. ? pow(1.-d,uP)*smoothstep(0.,0.4,d) : pow(d,-uP); vec3 c=uC*k*uG; gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))); }`;
  const bSph = new THREE.SphereGeometry(1, 28, 18), bUp = new THREE.Vector3(0, 1, 0), bWhite = new THREE.Color(0xffffff);
  const shellM = p => new THREE.ShaderMaterial({ ...BADD, uniforms: { uC: { value: new THREE.Color() }, uG: { value: 1 }, uP: { value: p } }, vertexShader: S_VS, fragmentShader: S_FS });
  const beamPool = [];
  function makeBeam() {
    const g = new THREE.Group();
    // a wide soft sheath, the beam itself, and a white-hot core
    const layers = [[3.2, 5.5, 1.1, 0.2, 0], [1, 1.6, 1.8, 0.95, 0], [0.32, 0.45, 2.6, 1.9, 1]].map(([r0, r1, k, gain, hot]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 24, 1, true), new THREE.ShaderMaterial({ ...BADD,
        uniforms: { uC: { value: new THREE.Color() }, uK: { value: k }, uG: { value: gain }, uL: { value: 1 }, uT: { value: 0 } }, vertexShader: B_VS, fragmentShader: B_FS }));
      m.userData.hot = hot; m.userData.g0 = gain; m.frustumCulled = false; g.add(m); return m; });
    const ends = [0, 1].map(() => { const m = new THREE.Mesh(bSph, shellM(-3)); m.frustumCulled = false; g.add(m); return m; });
    const rim = new THREE.Mesh(bSph, shellM(2.4)), halo = new THREE.Mesh(bSph, shellM(-2.5));
    rim.frustumCulled = halo.frustumCulled = false; g.add(rim, halo);
    beamRoot.add(g);
    return { g, layers, ends, rim, halo };
  }
  // list: [{ a, b: [x, y, z] in the world, col, w: radius in metres, k: 0..1 strength, rock: { p, r } to wrap in the glow }]
  function setBeams(list = [], t = 0) {
    while (beamPool.length < list.length) beamPool.push(makeBeam());
    beamPool.forEach((B, i) => {
      const q = list[i]; B.g.visible = !!q; if (!q) return;
      const A = new THREE.Vector3(...q.a), E = new THREE.Vector3(...q.b), d = E.clone().sub(A), L = d.length();
      const col = new THREE.Color(q.col), hot = col.clone().lerp(bWhite, 0.65), k = q.k == null ? 1 : q.k, w = q.w || 0.09;
      const on = L > 0.05;
      for (const m of B.layers) {
        m.visible = on; if (!on) continue;
        m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(bUp, d.clone().divideScalar(L)); m.scale.set(w, L, w);
        const u = m.material.uniforms; u.uC.value.copy(m.userData.hot ? hot : col); u.uG.value = m.userData.g0 * k; u.uL.value = L; u.uT.value = t + i * 0.37;
      }
      // the glow where the beam leaves the emitter, and where it strikes
      [[A, w * 3, 1.1], [E, w * 4, 0.9]].forEach(([P, r, gn], j) => { const m = B.ends[j]; m.position.copy(P); m.scale.setScalar(r); m.material.uniforms.uC.value.copy(hot); m.material.uniforms.uG.value = gn * k; });
      // the rock it holds, wrapped in the beam's colour
      const R = q.rock; B.rim.visible = B.halo.visible = !!R;
      if (R) for (const [m, s, gn] of [[B.rim, 1.12, 0.9], [B.halo, 2.4, 0.16]]) { m.position.set(...R.p); m.scale.setScalar(R.r * s); m.material.uniforms.uC.value.copy(col); m.material.uniforms.uG.value = gn * k; }
    });
  }

  // ---------- camera: rows are its x, y, z axes in the world (it looks along -z), f in CSS px, cx, cy the point
  // straight ahead on screen ----------
  function setNear(n = 0.3, F = 6000) { NEAR[0] = n; NEAR[1] = F; }
  function setCam(pos, rows, f, cx, cy) {
    const [x, y, z] = rows; camF = f;
    cam.matrix.set(x[0], y[0], z[0], pos[0], x[1], y[1], z[1], pos[1], x[2], y[2], z[2], pos[2], 0, 0, 0, 1);
    camFill.position.set(pos[0] + y[0] * 30, pos[1] + y[1] * 30, pos[2] + y[2] * 30);
    cam.updateMatrixWorld(true);
    const n = NEAR[0], F = NEAR[1]; post.uniforms.uNF.value.set(n, F);
    cam.projectionMatrix.set(
      2 * f / W, 0, 1 - 2 * cx / W, 0,
      0, 2 * f / H, 2 * cy / H - 1, 0,
      0, 0, -(F + n) / (F - n), -2 * F * n / (F - n),
      0, 0, -1, 0);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  // light: the Sun's direction in the world, and a fill reflected from the planet below
  function setLight(dir, fillDir, fillCol, fillI) {
    lastLight = dir; lastFill = fillDir && fillCol ? [fillDir, fillCol, fillI || 0] : null;
    if (LOOK === 2) { makeEnv(dir, fillDir, fillCol || [0, 0, 0], fillI || 0);
      const fc = fillCol || [0, 0, 0], fi = fillI || 0;
      if (fillDir) hemi.position.set(fillDir[0], fillDir[1], fillDir[2]); hemi.color.setRGB(fc[0], fc[1], fc[2]); hemi.groundColor.setRGB(0.13 * L2.bounce, 0.12 * L2.bounce, 0.11 * L2.bounce);
      hemi.intensity = hemiI = fi * L2.hemi + L2.bounce; fillI = fi * L2.fill; }
    sun.position.set(dir[0] * 100, dir[1] * 100, dir[2] * 100);
    if (GFX >= 1) { sun.position.set(dir[0] * 150, dir[1] * 150, dir[2] * 150); if (fillDir) { fill.position.set(fillDir[0] * 100, fillDir[1] * 100, fillDir[2] * 100); fill.color.setRGB(...fillCol); fill.intensity = fillI; } else fill.intensity = 0; fitShadow(); return; }
    if (fillDir) { fill.position.set(fillDir[0] * 100, fillDir[1] * 100, fillDir[2] * 100); fill.color.setRGB(...fillCol); fill.intensity = fillI * 3; } else fill.intensity = 0;
  }

  // ---------- the print pass (four-colour process, the same screens as the planets) ----------
  const post = new THREE.ShaderMaterial({
    uniforms: { uBl1: { value: null }, uBl2: { value: null }, uBlK: { value: 0 }, uArt: { value: 0 }, uT: { value: 0 }, uDepth: { value: null }, uGfx: { value: GFX }, uAO: { value: 1 }, uAOk: { value: 1 }, uNF: { value: new THREE.Vector2(0.3, 6000) }, uRes: { value: new THREE.Vector2(1, 1) }, uScene: { value: null }, uDpr: { value: 1 }, uMix: { value: 0.48 }, uCon: { value: 0 }, uGlowT: { value: 0.62 }, uInk: { value: new THREE.Color(0x15110e) } },
    depthTest: false, depthWrite: false, transparent: false, blending: THREE.NoBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `
float h21(vec2 p);
uniform float uArt; uniform float uT; uniform sampler2D uScene; uniform sampler2D uDepth; uniform float uGfx; uniform float uAO; uniform float uAOk; uniform vec2 uRes; uniform float uDpr; uniform float uMix; uniform float uCon; uniform float uGlowT; uniform sampler2D uBl1; uniform sampler2D uBl2; uniform float uBlK; uniform vec3 uInk; varying vec2 vUv;
uniform vec2 uNF;
float lin(vec2 uv){ float z=texture2D(uDepth,uv).x*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
// ambient occlusion from the depth alone: a point is shaded when it lies deeper than the middle of pairs of points either side of it
// a dense fixed spiral, so no grain; shallow dips from the hull's own curve are ignored, and parts a metre apart
// don't shade each other, so only real contact shadows (a seam, a fin root, a pylon) darken
float aoAt(vec2 uv){
  float dc=lin(uv); if(dc>3000.) return 1.;
  float rad=min(0.06, 2.2*uAOk/dc*(uRes.y/uRes.x)*0.9), occ=0., n=0.;
  for(int i=0;i<24;i++){ float a=float(i)*2.39996, r=rad*sqrt((float(i)+0.5)/24.);
    vec2 o=vec2(cos(a),sin(a)*uRes.x/uRes.y)*r; float d1=lin(uv+o), d2=lin(uv-o);
    float w=step(abs(d1-dc),0.6*uAOk)*step(abs(d2-dc),0.6*uAOk); // parts a metre apart don't shade each other
    occ+=w*clamp((dc-(d1+d2)*0.5-0.04*uAOk)/(0.25*uAOk),0.,1.); n+=1.; }
  return 1.-clamp(occ/n*3.,0.,0.8); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }
float fb(vec2 p){ float s=0., a=0.5; for(int i=0;i<3;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.3); a*=0.5; } return s*1.3; }
float lum(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
vec3 grade(vec3 c){ float l=lum(c); c=mix(vec3(l),c,1.3)*1.08; return max(c-0.03,0.)/0.97; }
float screen(vec2 px,float ang,float v,float cell){ float c=cos(ang),s=sin(ang); vec2 g=mat2(c,-s,s,c)*px/cell*6.2832; float f=(cos(g.x)+cos(g.y))*0.5; return smoothstep(-0.18,0.18,f-(1.-2.*clamp(v,0.,1.))); }
vec3 process(vec3 c,vec2 px){
  c=clamp(c,0.,1.); float k=1.-max(max(c.r,c.g),c.b); k*=k; vec3 cmy=clamp((1.-c-k)/max(1.-k,1e-3),0.,1.); float cell=uGfx>1.5?1.75:2.1;
  float dc=screen(px,0.2618,cmy.x,cell), dm=screen(px,1.309,cmy.y,cell), dy=screen(px,0.,cmy.z,cell), dk=screen(px,0.7854,k,cell);
  vec3 col=vec3(0.96,0.93,0.86); col*=mix(vec3(1.),vec3(0.05,0.66,0.9),dc); col*=mix(vec3(1.),vec3(0.93,0.16,0.5),dm); col*=mix(vec3(1.),vec3(1.,0.9,0.1),dy); col*=mix(vec3(1.),uInk*0.85,dk); return col; }
void main(){
  vec4 s=texture2D(uScene,vUv); float a=s.a;
  vec2 px=gl_FragCoord.xy/uDpr;
  vec3 c=s.rgb/max(a,1e-3);
  if(uGfx>1.5 && uAO>0.5) c*=mix(1.,aoAt(vUv),smoothstep(0.2,0.6,a));
  vec3 glow=vec3(0.);
  if(uGfx>2.5||uArt>0.5){ // light spills from the brightest parts
    glow=(texture2D(uBl1,vUv).rgb*1.15+texture2D(uBl2,vUv).rgb*1.0)*uBlK;
    if(uArt>1.5&&uArt<2.5) glow*=vec3(1.2,0.62,0.45)*1.2; else if(uArt>2.5) glow*=vec3(1.1,0.84,0.74); c+=glow*1.4; c=c/(1.+0.18*c); c=pow(c,vec3(1.06)); }
  if(uArt>1.5){
    // photographic: no screens, no paper; film grain and the lens's fall-off
    vec3 ph=clamp((c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14),0.,1.);
    ph=mix(vec3(lum(ph)),ph,uArt<2.5?1.2:1.1);
    if(uCon>0.){ vec3 tw=smoothstep(0.08,0.45,ph); ph=mix(ph, ph*ph*(3.-2.*ph), 0.45*uCon*tw); ph=pow(ph, vec3(1.+0.12*uCon*tw.g)); } // contrast in the mid-tones; the shadows keep their detail
    if(uCon<=0.) ph+=(h21(floor(px*1.3)+uT)-0.5)*(uArt<2.5?0.05:0.025)*(0.35+0.65*sqrt(lum(ph)));
    vec2 q=vUv-0.5; ph*=1.-dot(q,q)*(uArt<2.5?0.75:0.45);
    vec3 pm=mix(clamp(s.rgb,0.,1.), ph*a, smoothstep(0.02,0.25,a));
    float ga=max(max(glow.r,glow.g),glow.b); pm+=glow*(1.-a)*0.9; a=max(a,min(1.,ga*0.9));
    gl_FragColor=vec4(pm,a); return; }
  c=grade(c);
  vec3 col=mix(mix(process(c,px),c,uMix),uInk,(1.-smoothstep(0.012,0.07,lum(c)))*0.85);
  float fib=vn(px*vec2(0.9,0.07))*0.5+vn(px*vec2(0.07,0.9))*0.5; float mott=fb(px*0.012);
  col*=0.93+0.07*fib; col*=0.94+0.1*mott; col=mix(col,col*vec3(1.02,0.98,0.9),0.5);
  vec2 q=vUv-0.5; col*=1.-dot(q,q)*0.35;
  vec3 pm=mix(clamp(s.rgb,0.,1.), col*a, smoothstep(0.02,0.25,a));
  float ga=max(max(glow.r,glow.g),glow.b); pm+=glow*(1.-a)*0.9; a=max(a,min(1.,ga*0.9));
  gl_FragColor=vec4(pm,a); }`
  });
  const postScene = new THREE.Scene(), postCam = new THREE.Camera();
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

  // the glow: the brightest parts, shrunk to a quarter and an eighth of the size and blurred there, so it spreads smoothly
  const blur = new THREE.ShaderMaterial({ blending: THREE.NoBlending, depthTest: false, depthWrite: false, uniforms: { uS: { value: null }, uD: { value: new THREE.Vector2() }, uT0: { value: -1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D uS; uniform vec2 uD; uniform float uT0; varying vec2 vUv;
void main(){
  if(uT0>=0.){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(mod(float(i),2.)*2.-1.,floor(float(i)/2.)*2.-1.); c+=min(max(texture2D(uS,vUv+o*uD).rgb-uT0,0.),vec3(2.)); } gl_FragColor=vec4(c*0.25*2.2,1.); return; }
  vec3 c=texture2D(uS,vUv).rgb*0.227; c+=(texture2D(uS,vUv+uD*1.385).rgb+texture2D(uS,vUv-uD*1.385).rgb)*0.316; c+=(texture2D(uS,vUv+uD*3.231).rgb+texture2D(uS,vUv-uD*3.231).rgb)*0.0703; gl_FragColor=vec4(c,1.); }` });
  const blurScene = new THREE.Scene(); blurScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur));
  let BL = null;
  function pass(src, dst, dx, dy, t0) { blur.uniforms.uS.value = src.texture; blur.uniforms.uD.value.set(dx, dy); blur.uniforms.uT0.value = t0 ?? -1; renderer.setRenderTarget(dst); renderer.render(blurScene, postCam); }
  function bloom() {
    const on = GFX > 2.5 || post.uniforms.uArt.value > 0.5; post.uniforms.uBlK.value = on ? (LOOK === 3 ? 0.55 : 1) : 0; if (!on || !BL) return;
    const [a, a2, b, b2] = BL;
    pass(RT, a, 1 / RT.width, 1 / RT.height, post.uniforms.uGlowT.value);
    pass(a, a2, 1 / a.width, 0); pass(a2, a, 0, 1 / a.height); pass(a, a2, 1.6 / a.width, 0); pass(a2, a, 0, 1.6 / a.height);
    pass(a, b, 1 / b.width, 0); pass(b, b2, 0, 1 / b.height); pass(b2, b, 2 / b.width, 0); pass(b, b2, 0, 2 / b.height);
    post.uniforms.uBl1.value = a.texture; post.uniforms.uBl2.value = b2.texture;
  }

  function resize(w, h, pr) {
    W = w; H = h; PR = pr;
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    const bw = Math.round(w * pr), bh = Math.round(h * pr);
    if (RT) RT.dispose();
    RT = new THREE.WebGLRenderTarget(bw, bh, { samples: 4 });
    if (BL) BL.forEach(t => t.dispose());
    BL = [4, 4, 8, 8].map(k => new THREE.WebGLRenderTarget(Math.max(1, Math.round(bw / k)), Math.max(1, Math.round(bh / k)), { depthBuffer: false, type: THREE.HalfFloatType }));
    post.uniforms.uRes.value.set(bw, bh); post.uniforms.uDepth.value = null;
    if (GFX >= 2) { RT.depthTexture = new THREE.DepthTexture(bw, bh); RT.depthTexture.type = THREE.UnsignedIntType; post.uniforms.uDepth.value = RT.depthTexture; }
    setHullRes(bw, bh, pr);
  }
  let shown = true;
  function render(o = {}) {
    if (!RT) return;
    rockRoot.visible = o.rocks !== false; beamRoot.visible = fxRoot.visible = rockRoot.visible;
    if (o.t != null) debrisStep(o.t);
    // the strobe: two short flashes every two seconds
    if (shipInfo && shipInfo.strobe && o.t != null) { const u = o.t % 2; shipInfo.strobe.material.opacity = u < 0.08 || (u > 0.22 && u < 0.3) ? 0.95 : 0.12; }
    if (o.t != null) for (const q of orbiters) { const a = o.t * 0.3 + q.ph; q.o.position.set(q.x + Math.cos(a) * q.r, q.y + Math.sin(a * 1.7) * 0.4, Math.sin(a) * q.r * 0.75); q.o.rotation.y = -a + Math.PI / 2; }
    lightEdges();
    renderer.setRenderTarget(RT); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    bloom();
    renderer.setRenderTarget(null); renderer.clear();
    post.uniforms.uScene.value = RT.texture; post.uniforms.uDpr.value = PR;
    renderer.render(postScene, postCam);
    shown = true;
  }
  function hide() { if (!shown) return; renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0); renderer.clear(); shown = false; }

  // ---------- small pictures of the four ships, for the mission screen ----------
  // pictures of the ships: three-quarter cards for the chooser, or (o.side) one ship seen from the side, nose right
  function thumbs(name, no, w = 360, h = 200, o = {}) {
    const out = {}, rt = new THREE.WebGLRenderTarget(w * 2, h * 2, { samples: 4 }), rt2 = new THREE.WebGLRenderTarget(w * 2, h * 2);
    const sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, w / h, 0.5, 500);
    const l = new THREE.DirectionalLight(0xfff4e6, 2.6); l.position.set(-30, 60, 70); sc.add(l, new THREE.AmbientLight(0x8090b0, 0.16));
    const keep = [W, H, PR];
    post.uniforms.uAO.value = 0; post.uniforms.uBlK.value = 0;
    setHullRes(w * 2, h * 2, 2);
    const px = new Uint8Array(w * 2 * h * 2 * 4), cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
    const g2 = cv.getContext('2d'), img = g2.createImageData(w * 2, h * 2);
    const AZ = o.side ? 0 : 0.62, EL = o.side ? 0.1 : 0.3;
    for (const id of o.ids || MODEL_IDS) {
      const s = buildShip(id, name || MODELS[id].name.toUpperCase(), no); sc.add(s);
      const [a, b] = s.userData.info.box, ctr = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      const rad = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2;
      let d = rad / Math.tan(15 * Math.PI / 180);
      const place = () => { c.position.set(ctr.x - Math.sin(AZ) * Math.cos(EL) * d, ctr.y + Math.sin(EL) * d, ctr.z + Math.cos(AZ) * Math.cos(EL) * d); c.lookAt(ctr); c.updateMatrixWorld(); };
      // move in until the ship's box fills the picture
      for (let it = 0; it < 4; it++) {
        place(); let k = 0;
        for (let q = 0; q < 8; q++) { const v = new THREE.Vector3(q & 1 ? b[0] : a[0], q & 2 ? b[1] : a[1], q & 4 ? b[2] : a[2]).project(c); k = Math.max(k, Math.abs(v.x) / 0.9, Math.abs(v.y) / 0.82); }
        if (!(k > 0)) break; d *= 0.35 + 0.65 * k;
      }
      place();
      const W2 = w * 2, H2 = h * 2;
      const shoot = () => {
        renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, c);
        post.uniforms.uScene.value = rt.texture; post.uniforms.uDpr.value = 2;
        renderer.setRenderTarget(rt2); renderer.clear(); renderer.render(postScene, postCam);
        renderer.readRenderTargetPixels(rt2, 0, 0, W2, H2, px);
      };
      shoot();
      // then crop the picture to the ship itself, with a margin, keeping the shape of the card
      let x0 = W2, x1 = -1, y0 = H2, y1 = -1;
      for (let y = 0; y < H2; y += 2) for (let x = 0; x < W2; x += 2) if (px[(y * W2 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 > x0 && y1 > y0) {
        let cw = (x1 - x0) * 1.2, ch = (y1 - y0) * 1.3;
        if (cw / ch > W2 / H2) ch = cw * H2 / W2; else cw = ch * W2 / H2;
        const cx = (x0 + x1) / 2, cy = H2 - (y0 + y1) / 2;
        if (cw < W2) { c.setViewOffset(W2, H2, cx - cw / 2, cy - ch / 2, cw, ch); shoot(); c.clearViewOffset(); }
      }
      // flip rows (GL reads from the bottom) and undo the premultiplied alpha
      for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) {
        const i = ((h * 2 - 1 - y) * w * 2 + x) * 4, j = (y * w * 2 + x) * 4, al = px[i + 3];
        img.data[j] = al ? Math.min(255, px[i] * 255 / al) : 0; img.data[j + 1] = al ? Math.min(255, px[i + 1] * 255 / al) : 0; img.data[j + 2] = al ? Math.min(255, px[i + 2] * 255 / al) : 0; img.data[j + 3] = al;
      }
      g2.putImageData(img, 0, 0);
      if (o.side) { const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; k.getContext('2d').drawImage(cv, 0, 0); out[id] = k; }
      else out[id] = cv.toDataURL('image/png');
      sc.remove(s); disposeTree(s);
    }
    rt.dispose(); rt2.dispose(); renderer.setRenderTarget(null); post.uniforms.uAO.value = 1;
    setHullRes(Math.round(keep[0] * keep[2]), Math.round(keep[1] * keep[2]), keep[2]);
    return out;
  }

  // one picture of one model, cropped to it, for the refit bay's small pictures: a canvas, or null when the model is empty
  // (o.az, o.el: where the camera looks from, in radians; o.dir: look from along this direction instead)
  const snapRT = new Map();
  function snap(model, w = 96, h = 50, o = {}) {
    const W2 = w * 2, H2 = h * 2, key = W2 + 'x' + H2;
    if (!snapRT.has(key)) snapRT.set(key, [new THREE.WebGLRenderTarget(W2, H2, { samples: 4 }), new THREE.WebGLRenderTarget(W2, H2), new Uint8Array(W2 * H2 * 4)]);
    const [rt, rt2, px] = snapRT.get(key);
    const sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, w / h, 0.05, 500);
    const l = new THREE.DirectionalLight(0xfff4e6, 3.2), head = new THREE.DirectionalLight(0xdfe8ff, 1.3); l.position.set(-30, 60, 70); sc.add(l, head, new THREE.AmbientLight(0x8090b0, 0.55));
    const s = buildShip(model, o.name || '', o.no || '00');
    s.traverse(m => { if (m.isLight) m.visible = false; });
    const bb = new THREE.Box3();
    s.traverse(m => { if ((m.isMesh || m.isLineSegments) && m.geometry && !m.isSprite) { m.geometry.computeBoundingBox(); if (m.geometry.boundingBox && isFinite(m.geometry.boundingBox.min.x)) bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
    if (bb.isEmpty()) { disposeTree(s); return null; }
    sc.add(s);
    const ctr = bb.getCenter(new THREE.Vector3()), rad = Math.max(0.05, bb.getSize(new THREE.Vector3()).length() / 2);
    let dir;
    if (o.dir) dir = new THREE.Vector3(...o.dir).normalize();
    else { const az = o.az ?? 0.62, el = o.el ?? 0.3; dir = new THREE.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); }
    l.position.copy(ctr).add(new THREE.Vector3(dir.x * 40 - 30, 60, dir.z * 40 + 40));
    const d = rad / Math.tan(14 * Math.PI / 180);
    c.position.copy(ctr).addScaledVector(dir, d); head.position.copy(c.position).add(new THREE.Vector3(0, rad, 0)); head.target.position.copy(ctr); sc.add(head.target); c.near = Math.max(0.01, d - rad * 2); c.far = d + rad * 2; c.updateProjectionMatrix(); c.lookAt(ctr); c.updateMatrixWorld();
    const keep = [W, H, PR], ao = post.uniforms.uAO.value;
    post.uniforms.uAO.value = 0; setHullRes(W2, H2, 2);
    const shoot = () => {
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, c);
      post.uniforms.uScene.value = rt.texture; post.uniforms.uDpr.value = 2;
      renderer.setRenderTarget(rt2); renderer.clear(); renderer.render(postScene, postCam);
      renderer.readRenderTargetPixels(rt2, 0, 0, W2, H2, px);
    };
    shoot();
    // crop to what was drawn, with a margin, keeping the shape of the picture
    let x0 = W2, x1 = -1, y0 = H2, y1 = -1;
    for (let y = 0; y < H2; y += 2) for (let x = 0; x < W2; x += 2) if (px[(y * W2 + x) * 4 + 3] > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    let ok = x1 > x0 && y1 > y0;
    if (ok) {
      const m = o.margin ?? 1.18; let cw = (x1 - x0 + 2) * m, ch = (y1 - y0 + 2) * m;
      if (cw / ch > W2 / H2) ch = cw * H2 / W2; else cw = ch * W2 / H2;
      const cx = (x0 + x1) / 2, cy = H2 - (y0 + y1) / 2;
      if (cw < W2 * 0.98) { c.setViewOffset(W2, H2, cx - cw / 2, cy - ch / 2, cw, ch); shoot(); c.clearViewOffset(); }
    }
    let cv = null;
    if (ok) {
      cv = document.createElement('canvas'); cv.width = W2; cv.height = H2;
      const g2 = cv.getContext('2d'), img = g2.createImageData(W2, H2);
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
        const i = ((H2 - 1 - y) * W2 + x) * 4, j = (y * W2 + x) * 4, al = px[i + 3];
        img.data[j] = al ? Math.min(255, px[i] * 255 / al) : 0; img.data[j + 1] = al ? Math.min(255, px[i + 1] * 255 / al) : 0; img.data[j + 2] = al ? Math.min(255, px[i + 2] * 255 / al) : 0; img.data[j + 3] = al;
      }
      g2.putImageData(img, 0, 0);
    }
    sc.remove(s); disposeTree(s);
    renderer.setRenderTarget(null); post.uniforms.uAO.value = ao;
    setHullRes(Math.round(keep[0] * keep[2]), Math.round(keep[1] * keep[2]), keep[2]);
    return cv;
  }

  // the part you are about to fit, drawn in place on the ship as lines of one colour (seen through the hull)
  let ghostG = null, ghostKey = '', ghostBox = null;
  const ghostMat = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, toneMapped: false });
  const ghostFill = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.07, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  function dropGhost() { if (ghostG) { ghostG.removeFromParent(); ghostG.traverse(m => { if (m.geometry) m.geometry.dispose(); }); } ghostG = null; ghostKey = ''; ghostBox = null; }
  function ghost(model, col) {
    if (col != null) { ghostMat.color.setHex(col); ghostFill.color.setHex(col); }
    if (!model || !ship) { if (ghostG) dropGhost(); return null; }
    if (model === ghostKey && ghostG && ghostG.parent === ship) return ghostBox;
    dropGhost();
    const s = buildShip(model, '', '00'), g = new THREE.Group(), bb = new THREE.Box3();
    s.updateMatrixWorld(true);
    s.traverse(m => {
      if (m.isLineSegments && m.geometry) { const q = m.geometry.clone().applyMatrix4(m.matrixWorld); const l = new THREE.LineSegments(q, ghostMat); l.renderOrder = 20; g.add(l); q.computeBoundingBox(); bb.union(q.boundingBox); }
      else if (m.isMesh && !m.isSprite && m.geometry && m.geometry.attributes && m.geometry.attributes.position && !(m.material && m.material.type === 'ShaderMaterial')) {
        const q = m.geometry.clone().applyMatrix4(m.matrixWorld); const f = new THREE.Mesh(q, ghostFill); f.renderOrder = 19; g.add(f); q.computeBoundingBox(); bb.union(q.boundingBox);
      }
    });
    disposeTree(s);
    if (bb.isEmpty()) return null;
    ghostG = g; ghostKey = model; ghostBox = [bb.min.toArray(), bb.max.toArray()];
    ship.add(g);
    return ghostBox;
  }

  // change the graphics level while the game runs: the materials are compiled again on the next frame
  function setGfx(n) {
    n = Math.max(0, Math.min(3, n | 0)); if (n === GFX) return;
    GFX = n; post.uniforms.uGfx.value = n; lightsFor();
    const all = new Set(); scene.traverse(q => { if (q.material) all.add(q.material); }); for (const m of matCache.values()) all.add(m);
    all.forEach(m => { m.needsUpdate = true; });
    if (RT) resize(W, H, PR);
  }
  lightsFor();
  // wireframe on or off; does nothing while neither the switch nor the ship has changed
  let wired = { on: false, ship: null, mod: null };
  function wire(on, col, fill) {
    if (col != null) wireMat.color.setHex(col);       // cheap, and follows a change of interface while the hangar is open
    if (fill != null) wireFill.color.setHex(fill);
    if (!ship || (on === wired.on && ship === wired.ship && modGroup === wired.mod)) return;
    wired = { on, ship, mod: modGroup };
    const list = []; ship.traverse(m => list.push(m));
    for (const m of list) {
      if (m.isLineSegments) { m.visible = m.userData.isWire ? on : !on; continue; }
      if (!m.isMesh || m.isSprite || m.userData.decal || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position) continue;
      const mt = m.userData.om || m.material;
      if (mt.type === 'ShaderMaterial' && mt !== shipHull) continue;   // plumes and glows stay as they are
      if (on) {
        if (!m.userData.om) m.userData.om = m.material;
        m.material = wireFill;
        if (mt === shipHull) { m.visible = false; continue; }
        if (!m.userData.wl) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 14), wireMat); l.userData.isWire = true; m.add(l); m.userData.wl = l; }
        m.userData.wl.visible = true;
      } else if (m.userData.om) { m.material = m.userData.om; m.userData.om = null; m.visible = true; if (m.userData.wl) m.userData.wl.visible = false; }
    }
  }
  return { setNear,
    wire,
    setArt: (n, t) => { post.uniforms.uArt.value = n; post.uniforms.uT.value = t || 0; },
    renderWith: (sc, c, o = {}) => { if (!RT) return; renderer.setRenderTarget(RT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, c);
      renderer.setRenderTarget(null); renderer.clear(); post.uniforms.uScene.value = RT.texture; post.uniforms.uDpr.value = PR; const ao = post.uniforms.uAO.value; post.uniforms.uAO.value = o.ao == null ? 0 : o.ao;
      renderer.render(postScene, postCam); post.uniforms.uAO.value = ao; shown = true; },
    renderer: () => renderer, size: () => [W, H, PR],
    setGfx, gfx: () => GFX, setMods, modSlots: () => modSlots, modBox: () => modBox, snap, ghost,
    THREE, scene, dust, chips, setLook, setShip, setBurn, addRock, dropRock, clearRocks, setBeams, setCam, setLight, resize, render, hide, thumbs,
    get info() { return shipInfo; }, ship: () => ship, rocks: rockRoot
  };
}

export const LAB = { THREE, mat, mesh, loft, chamfer, cyl, box, along, decal, glass, metal, lamp, rcs, harpoon, BUILD, MODELS, torus, gold, PAL };
