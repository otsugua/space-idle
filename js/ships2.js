// Ship lab, round 2: sculpted hulls. Each hull is a smooth (or faceted) surface lofted through cross-sections, skinned
// with separate panels over a dark inner hull, so every seam is a real gap that catches shadow. Paint comes from a
// livery, parts sit in fixed hardpoints. Nose along +x, up +y, right +z. Units are metres.
import { LAB } from './w3d.js';
import { stageOf } from './ships.js';
const { THREE, mat, mesh, cyl, box, along, decal, BUILD, MODELS, torus } = LAB;
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), Yax = V(0, 1, 0);

// ---------- materials ----------
// a painted or bare surface; smooth keeps the surface's own normals through the bake
export function sm(c, o = {}) {
  const m = mat(c, { r: o.r ?? 0.5, m: o.m ?? 0.08, e: o.e, ei: o.ei });
  m.flatShading = !!o.flat; m.userData.smooth = !o.flat; m.userData.panel = 0; m.userData.grime = o.grime ?? 0.1; m.userData.bump = o.bump ?? 0.08;
  if (o.side) m.side = o.side; return m;
}
const tint = (c, k) => { const q = new THREE.Color(c); q.multiplyScalar(k); return q.getHex(); };

// ---------- liveries ----------
// regions: hull (main paint), top, belly, accent (stripes), trim (frames, dark details), alt (second panel tone), pod, fin
export const LIVERIES = {
  ash: { name: 'Ash', hull: 0xb3b1ab, top: 0xbbb9b3, belly: 0x3a3937, accent: 0xd0552a, trim: 0x2a2928, alt: 0x9f9d98, r: 0.5, m: 0.12 },
  survey: { name: 'Survey', hull: 0xbdb8ae, top: 0xc4bfb5, belly: 0x26344c, accent: 0xb8382a, trim: 0x1f2a3c, alt: 0xb6b2aa, r: 0.5, m: 0.06 },
  dune: { name: 'Dune', hull: 0xb39771, top: 0xbea27b, belly: 0x55463a, accent: 0xcf6a2c, trim: 0x342c25, alt: 0x9a8160, r: 0.62, m: 0.04 },
  racer: { name: 'Racer', hull: 0xa3241c, top: 0xa9271e, belly: 0x2a2523, accent: 0xe3d7bf, trim: 0x1d1918, alt: 0x8a1e17, r: 0.36, m: 0.12 },
  chrome: { name: 'Chrome', hull: 0xd3d6da, top: 0xd8dbdf, belly: 0xb2b5ba, accent: 0xb3261e, trim: 0x2b2b2d, alt: 0xc3c6ca, r: 0.24, m: 0.72 },
  night: { name: 'Night', hull: 0x2e3134, top: 0x33363a, belly: 0x1c1d1f, accent: 0x2ab3ad, trim: 0x121314, alt: 0x3b3f43, r: 0.46, m: 0.18 },
  prospector: { name: 'Prospector', hull: 0xcf9f2a, top: 0xd6a62e, belly: 0x2a2724, accent: 0x1d1b19, trim: 0x1d1b19, alt: 0xb88c22, r: 0.55, m: 0.06 },
  arctic: { name: 'Arctic', hull: 0xe4e6e8, top: 0xeceef0, belly: 0x2c3b52, accent: 0x2f7fd6, trim: 0x22303f, alt: 0xd3d7dc, r: 0.45, m: 0.05 },
  olive: { name: 'Olive', hull: 0x6c6f4c, top: 0x747752, belly: 0x2e2f26, accent: 0xe0c34a, trim: 0x23241d, alt: 0x5d6042, r: 0.7, m: 0.04 },
  ember: { name: 'Ember', hull: 0x2b2726, top: 0x312c2a, belly: 0x171514, accent: 0xff6a1f, trim: 0x121110, alt: 0x3a3330, r: 0.5, m: 0.25 },
  lagoon: { name: 'Lagoon', hull: 0xdfe3df, top: 0xe6e9e5, belly: 0x1f5b5c, accent: 0x18a39b, trim: 0x173c3e, alt: 0xb9d6d2, r: 0.42, m: 0.06 },
  graphite: { name: 'Graphite', hull: 0x45474b, top: 0x4b4d52, belly: 0x26272a, accent: 0xd9b25a, trim: 0x1b1c1e, alt: 0x55585d, r: 0.3, m: 0.55 },
  coral: { name: 'Coral', hull: 0xe9e1d6, top: 0xefe8de, belly: 0x5a3a3a, accent: 0xff6f61, trim: 0x3b2a2a, alt: 0xf2b8a8, r: 0.5, m: 0.05 }
};
export function painter(L) {
  const cache = {};
  const P = (region, k = 1) => {
    const c = region === 'metal' ? 0x8a8782 : region === 'dark' ? 0x242322 : L[region] ?? L.hull;
    const key = region + k.toFixed(3);
    if (!cache[key]) {
      const paint = !['metal', 'dark', 'trim'].includes(region);
      cache[key] = region === 'metal' ? sm(tint(c, k), { r: 0.34, m: 0.75 }) : region === 'dark' || region === 'trim' ? sm(tint(c, k), { r: 0.62, m: 0.15 })
        : sm(tint(c, k), { r: paint ? L.r : 0.5, m: paint ? L.m : 0.1, grime: L.m > 0.5 ? 0.04 : 0.1 });
    }
    cache[key].userData.noCast = true;
    return cache[key];
  };
  return P;
}
// each panel's paint varies a little, as real panels do
export const jit = seed => 0.95 + 0.1 * ((Math.sin(seed * 91.7 + 13.1) * 43758.5453) % 1 + 1) % 1;

// ---------- the surface ----------
const crs = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const KEYS = ['x', 'w', 't', 'b', 'y', 'z', 'n', 'nb'];
// stations: {x, w half-width, t top, b bottom, y centre, z centre, n superellipse top, nb bottom}; o.poly gives a
// polygon section instead (faceted), o.lin interpolates in straight lines
export function body(st, o = {}) {
  const S = st.map(s => { const q = { y: 0, z: 0, n: 2, ...s }; q.nb = s.nb ?? q.n; q.t = s.t ?? q.w; q.b = s.b ?? q.t; return q; }), n = S.length;
  const at = u => {
    u = Math.max(0, Math.min(n - 1, u)); const i = Math.min(n - 2, Math.floor(u)), t = u - i, q = {};
    for (const k of KEYS) { const g = j => S[Math.max(0, Math.min(n - 1, j))][k]; q[k] = o.lin ? g(i) + (g(i + 1) - g(i)) * t : crs(g(i - 1), g(i), g(i + 1), g(i + 2), t); }
    q.w = Math.max(q.w, 1e-3); q.t = Math.max(q.t, 1e-3); q.b = Math.max(q.b, 1e-3); return q;
  };
  const poly = o.poly;
  const P = (u, th) => {
    const s = at(u); let cz, cy;
    if (poly) { const N = poly.length, f = (((th / TAU) % 1) + 1) % 1 * N, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f); cz = poly[i][0] + (poly[j][0] - poly[i][0]) * t; cy = poly[i][1] + (poly[j][1] - poly[i][1]) * t; }
    else { const c = Math.cos(th), si = Math.sin(th), e = 2 / (si >= 0 ? s.n : s.nb); cz = Math.sign(c) * Math.pow(Math.abs(c), e); cy = Math.sign(si) * Math.pow(Math.abs(si), e); }
    return V(s.x, s.y + cy * (cy >= 0 ? s.t : s.b), s.z + cz * s.w);
  };
  const sg = Math.sign(S[n - 1].x - S[0].x) || 1;
  const N = (u, th) => {
    const h = 2e-3, a = Math.max(0, u - h), b = Math.min(n - 1, u + h);
    const pu = P(b, th).sub(P(a, th)), pt = P(u, th + h).sub(P(u, th - h)), v = V(0, 0, 0).crossVectors(pu, pt).multiplyScalar(sg);
    if (v.lengthSq() < 1e-16) return V(u < (n - 1) / 2 ? -sg : sg, 0, 0);
    return v.normalize();
  };
  // the u of a station x
  // (remembered: the cockpit asks for the same stations thousands of times)
  const uMemo = new Map();
  const u = x => { const hit = uMemo.get(x); if (hit !== undefined) return hit;
    let best = 0, bd = 1e9; for (let k = 0; k <= (n - 1) * 60; k++) { const uu = k / 60, d = Math.abs(at(uu).x - x); if (d < bd) { bd = d; best = uu; } }
    uMemo.set(x, best); return best; };
  return { P, N, n, at, S, u, flat: !!poly && !!o.lin };
}
// a nose or tail that closes a station elliptically: k stations from s (full size) to a point L further along dx
export function cap(s, L, k = 6, drop = 0) {
  const out = [];
  for (let i = 1; i <= k; i++) { const f = i / k, a = f * Math.PI / 2, c = Math.max(Math.cos(a), 0.004);
    out.push({ ...s, x: s.x + L * Math.sin(a), w: s.w * c, t: (s.t ?? s.w) * c, b: (s.b ?? s.t ?? s.w) * c, y: (s.y || 0) + drop * (1 - c) }); }
  return out;
}

// one panel (or a whole skin when the ranges cover it): a grid on the surface, lifted by off, shrunk by gap at the
// seams, with a small bevel at its edges so the seam catches the light
export function patch(B, g, ua, ub, ta, tb, m, o = {}) {
  const off = o.off ?? 0, gap = o.gap ?? 0, bev = gap > 0 ? (o.bev ?? gap * 0.5) : 0, res = o.res ?? 0.1;
  const um = (ua + ub) / 2, tm = (ta + tb) / 2, d = 2e-3;
  const Lu = Math.max(1e-3, B.P(Math.min(B.n - 1, um + d), tm).distanceTo(B.P(Math.max(0, um - d), tm)) / (Math.min(B.n - 1, um + d) - Math.max(0, um - d)));
  const Lt = Math.max(1e-3, B.P(um, tm + d).distanceTo(B.P(um, tm - d)) / (2 * d));
  const ring = tb - ta >= TAU - 1e-6;
  const cu0 = ua > 1e-6, cu1 = ub < B.n - 1 - 1e-6, ct = !ring;      // which edges are seams
  const gu = gap / 2 / Lu, gt = gap / 2 / Lt, bu = bev * 1.6 / Lu, bt = bev * 1.6 / Lt;
  const u0 = ua + (cu0 ? gu : 0), u1 = ub - (cu1 ? gu : 0), t0 = ta + (ct ? gt : 0), t1 = tb - (ct ? gt : 0);
  if (u1 <= u0 || t1 <= t0) return null;
  const lin = (a, b, nn) => Array.from({ length: nn + 1 }, (_, i) => a + (b - a) * i / nn);
  const nu = Math.max(1, Math.ceil((u1 - u0) * Lu / res)), nv = Math.max(ring ? 8 : 1, Math.ceil((t1 - t0) * Lt / res));
  const ba = bev && cu0 && u1 - u0 > 3 * bu, bb = bev && cu1 && u1 - u0 > 3 * bu, bt2 = bev && ct && t1 - t0 > 3 * bt;
  const U = [...(ba ? [u0] : []), ...lin(ba ? u0 + bu : u0, bb ? u1 - bu : u1, nu), ...(bb ? [u1] : [])];
  const T = [...(bt2 ? [t0] : []), ...lin(bt2 ? t0 + bt : t0, bt2 ? t1 - bt : t1, nv), ...(bt2 ? [t1] : [])];
  const pos = [], nor = [], idx = [], NU = U.length, NV = T.length;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const u = U[i], t = T[j], p = B.P(u, t), nn = B.N(u, t);
    const eu = (i === 0 && ba) || (i === NU - 1 && bb), et = bt2 && (j === 0 || j === NV - 1);
    p.addScaledVector(nn, off - (eu || et ? bev : 0));
    if (eu || et) { const tan = V(0, 0, 0);
      if (eu) { const du = B.P(Math.min(B.n - 1, u + d), t).sub(B.P(Math.max(0, u - d), t)).normalize(); tan.addScaledVector(du, i === 0 ? -1 : 1); }
      if (et) { const dt = B.P(u, t + d).sub(B.P(u, t - d)).normalize(); tan.addScaledVector(dt, j === 0 ? -1 : 1); }
      nn.addScaledVector(tan.normalize(), 0.9).normalize(); }
    pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z);
  }
  const sg = Math.sign(B.S[B.n - 1].x - B.S[0].x) || 1;
  for (let i = 0; i + 1 < NU; i++) for (let j = 0; j + 1 < NV; j++) { const a = i * NV + j, b = a + 1, c = a + NV, e = c + 1; if (sg > 0) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  const me = mesh(geo, m, 0, 0, 0, g); if (o.noInk) me.userData.noInk = true; return me;
}
// skin a body: a dark inner hull, then panels between the seams. rows: u cuts; cols(ri): θ cuts for that row;
// paint(ri, ci, centre, normal): a material, or null to leave the bay open
export function skin(B, g, o) {
  const rows = o.rows, gap = o.gap ?? 0.022, depth = o.depth ?? 0.035;
  if (o.inner !== false) patch(B, g, 0, B.n - 1, 0, TAU, o.inner || sm(0x1a1918, { r: 0.8 }), { off: -depth, res: o.res ?? 0.12, noInk: false });
  let id = 0;
  for (let r = 0; r + 1 < rows.length; r++) {
    const cols = typeof o.cols === 'function' ? o.cols(r) : o.cols;
    for (let c = 0; c + 1 < cols.length; c++) {
      const um = (rows[r] + rows[r + 1]) / 2, tm = (cols[c] + cols[c + 1]) / 2;
      const m = o.paint(r, c, B.P(um, tm), B.N(um, tm), id++);
      if (m) patch(B, g, rows[r], rows[r + 1], cols[c], cols[c + 1], m, { gap: o.seam ? o.seam(r, c) : gap, res: o.res ?? 0.1, noInk: o.ink === false });
    }
  }
}
// where the surface is at station x, on the side facing +z (z given): its y
export function surfY(B, x, z, up = true) { const u = B.u(x); let best = 0, bd = 1e9; for (let k = 0; k <= 200; k++) { const th = (up ? 1 : -1) * k / 200 * Math.PI / 2, p = B.P(u, th), d = Math.abs(p.z - z); if (d < bd) { bd = d; best = p.y; } } return best; }
export const topY = (B, x) => B.P(B.u(x), Math.PI / 2).y;
// lettering laid on the surface at station x and angle th
function letter(B, g, text, w, h, x, th, col = '#efe6d2', font, off = 0.012) {
  const u = B.u(x), p = B.P(u, th), n = B.N(u, th), d = decal(text, w, h, col, font || '600 70px Jost, sans-serif');
  d.position.copy(p).addScaledVector(n, off); g.add(d); d.lookAt(d.position.clone().add(n)); return d;
}
// a placed sub-group (for pods, pylons and fins built along their own x)
export function sub(g, x, y, z, rx = 0, ry = 0, rz = 0) { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.set(rx, ry, rz); g.add(s); return s; }
export const evenCols = (k, a0 = 0) => Array.from({ length: k + 1 }, (_, i) => a0 + i * TAU / k);

// ---------- small parts ----------
export function tube(g, a, b, r, m, s = 8) {
  const A = V(...a), Bv = V(...b), d = Bv.clone().sub(A), L = d.length();
  const o = mesh(cyl(r, r, L, s), m, 0, 0, 0, g); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(Yax, d.normalize()); return o;
}
// a smooth lathe along -x from x (its widest end behind): profile [[r, dx], ...]
export function lathe(g, prof, m, x, y, z, seg = 28) {
  const pts = prof.map(([r, dx]) => new THREE.Vector2(Math.max(r, 1e-3), dx));
  const geo = new THREE.LatheGeometry(pts, seg); const o = mesh(geo, m, x, y, z, g); o.rotation.z = Math.PI / 2; return o;
}
// a rocket nozzle: throat, bell, a regeneratively cooled upper part (copper tubes) and a darker radiative extension
export function nozzle(g, x, y, z, re, L, o = {}) {
  const rt = re * 0.3, P = [];
  for (let i = 0; i <= 14; i++) { const f = i / 14; P.push([rt + (re - rt) * Math.pow(f, 0.62), -L * f]); }
  const inner = sm(o.hot ? 0x3a2418 : 0x2a2826, { r: 0.55, m: 0.6, side: THREE.DoubleSide, e: o.hot ? 0xff7a2a : 0, ei: o.hot ? 0.35 : 0 });
  lathe(g, P, inner, x, y, z).userData.noInk = true;
  const outer = sm(o.col ?? 0x6f6b66, { r: 0.4, m: 0.7 });
  lathe(g, P.map(([r, d]) => [r * 1.035 + 0.01, d]).slice(0, o.ext ? 9 : 15), outer, x, y, z);
  if (o.ext) lathe(g, P.slice(8).map(([r, d]) => [r * 1.03 + 0.008, d]), sm(0x3b3836, { r: 0.35, m: 0.85 }), x, y, z);
  if (o.copper) for (const f of [0.12, 0.22]) { const r = rt + (re - rt) * Math.pow(f, 0.62); const h = mesh(torus(r * 1.06 + 0.012, 0.018, 6, 24), sm(0xb8743e, { r: 0.35, m: 0.85 }), x - L * f, y, z, g); h.rotation.y = Math.PI / 2; }
  // the turbopump and lines above the throat
  lathe(g, [[rt * 1.4, 0.25], [rt * 1.6, 0.1], [rt * 1.2, 0]], sm(0x5a5652, { r: 0.45, m: 0.6 }), x, y, z);
  return [x - L, y, z, re];
}
// a cluster of four small thrusters for attitude control
export function rcs(g, x, y, z, nrm, m) {
  const b = mesh(new THREE.CapsuleGeometry(0.09, 0.12, 4, 10), m || sm(0x3a3836, { r: 0.5, m: 0.4 }), x, y, z, g); b.quaternion.setFromUnitVectors(Yax, V(...nrm).normalize());
  for (const a of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { const c = mesh(cyl(0.025, 0.045, 0.08, 8), sm(0x5d5955, { r: 0.4, m: 0.7 }), a[0] * 0.11, 0.06, a[2] * 0.11, b); c.rotation.set(a[2] * Math.PI / 2, 0, -a[0] * Math.PI / 2); }
  return b;
}
export const glassM = () => sm(0x0c1016, { r: 0.06, m: 0.9, e: 0xffb070, ei: 0.05 });
// clear glass: kept out of the bake and drawn see-through, with the sky in it at a grazing angle
export const glassC = () => { const m = sm(0x0c1016, { r: 0.04, m: 0 }); m.userData.glass = true; return m; };
// the pilot, seated facing +x: suit, helmet with a gold visor, seat, and a console that glows
export function pilot(g, x, y, z = 0, k = 1) {
  const q = sub(g, x, y, z); q.scale.setScalar(k);
  const suit = sm(0xe6e3dc, { r: 0.62, m: 0 }), dk = sm(0x232427, { r: 0.7, m: 0.2 }), seat = sm(0x8c3a22, { r: 0.6 });
  mesh(box(0.1, 0.66, 0.5), seat, -0.27, 0.1, 0, q); mesh(box(0.09, 0.17, 0.28), dk, -0.25, 0.5, 0, q);
  { const t = mesh(new THREE.CapsuleGeometry(0.12, 0.24, 4, 12), suit, -0.06, 0.1, 0, q); t.rotation.x = Math.PI / 2; }
  mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.26, 16), suit, -0.07, -0.02, 0, q);
  { const r = mesh(torus(0.1, 0.028, 8, 20), dk, -0.05, 0.24, 0, q); r.rotation.x = Math.PI / 2; }
  mesh(new THREE.SphereGeometry(0.155, 22, 16), suit, -0.04, 0.37, 0, q);
  mesh(new THREE.SphereGeometry(0.158, 22, 16, Math.PI - 0.95, 1.9, 0.72, 1.0), sm(0xd2a650, { r: 0.16, m: 0.85, e: 0x7a5a22, ei: 0.35 }), -0.04, 0.37, 0, q);
  for (const s of [1, -1]) { const a = mesh(new THREE.CapsuleGeometry(0.05, 0.26, 4, 10), suit, 0.08, 0.06, s * 0.17, q); a.rotation.z = -1.2; }
  const c = sub(q, 0.36, 0.1, 0, 0, 0, -0.55); mesh(box(0.14, 0.05, 0.52), dk, 0, 0, 0, c);
  for (const [zz, col] of [[-0.13, 0x6ff2ff], [0.13, 0xffb45a], [0, 0x9cf0c8]]) { const sc = mesh(box(0.1, 0.012, 0.11), sm(0x081010, { e: col, ei: 1.3 }), 0, 0.03, zz, c); sc.userData.noInk = true; }
  return q;
}
// a lamp in a housing on the hull at p, facing n; returns where its glow sits
export function lamp(g, p, n, col, r = 0.045) {
  const h = mesh(new THREE.CylinderGeometry(r * 1.5, r * 1.9, r * 1.2, 14), sm(0x2a2928, { r: 0.5, m: 0.5 }), 0, 0, 0, g);
  h.position.copy(p).addScaledVector(n, r * 0.4); h.quaternion.setFromUnitVectors(Yax, n);
  const l = mesh(new THREE.SphereGeometry(r, 12, 10), sm(col, { e: col, ei: 1.1 }), 0, 0, 0, g); l.userData.noInk = true;
  l.position.copy(p).addScaledVector(n, r * 1.1);
  return p.clone().addScaledVector(n, r * 1.6).toArray();
}
export const strobe = (g, x, y, z, c = 0xfff2d8, r = 0.05) => { const s = mesh(new THREE.SphereGeometry(r, 10, 8), sm(c, { e: c, ei: 2.2 }), x, y, z, g); s.userData.noInk = true; return s; };
function name(g, text, w, h, x, y, z, ry = 0, col = '#efe6d2', font) { const d = decal(text, w, h, col, font || '600 70px Jost, sans-serif'); d.position.set(x, y, z); d.rotation.y = ry; g.add(d); return d; }

// a canopy that sits on a body: [x, half-width, height above the top]
function bubble(B, list) {
  return body(list.map(([x, w, h]) => { const y = surfY(B, x, w) - 0.05, top = topY(B, x) + h; return { x, w, y, t: Math.max(0.02, top - y), b: 0.15, n: 2.2 }; }));
}
// =====================================================================================================
// LARK · a sculpted courier. A teardrop fuselage with a bubble canopy, two engine pods on swept pylons and a radiator fin.
function lark(g, nm, no, L, o = {}) {
  const P = painter(L);
  const fus = body([
    { x: -3.75, w: 0.5, t: 0.46, b: 0.4, y: 0.05, n: 2.6, nb: 3 }, { x: -3.25, w: 0.82, t: 0.7, b: 0.58, y: 0.05, n: 2.8, nb: 3.2 },
    { x: -1.8, w: 1.3, t: 0.98, b: 0.78, y: 0, n: 3, nb: 3.4 }, { x: -0.2, w: 1.42, t: 1.06, b: 0.84, y: 0, n: 3, nb: 3.4 },
    { x: 1.3, w: 1.28, t: 0.96, b: 0.74, y: -0.05, n: 2.8, nb: 3.2 }, { x: 2.6, w: 0.92, t: 0.66, b: 0.54, y: -0.16, n: 2.5, nb: 2.8 },
    ...cap({ x: 2.6, w: 0.92, t: 0.66, b: 0.54, y: -0.16, n: 2.5, nb: 2.8 }, 1.8, 6, -0.16)
  ]);
  const u = fus.u, rows = [0, u(-3.3), u(-2.2), u(-1.0), u(0.3), u(1.5), u(2.6), u(3.55), fus.n - 1];
  const cols = r => r === 0 ? evenCols(6, TAU / 12) : r >= 7 ? evenCols(4, TAU / 8) : [0, 0.75, Math.PI / 2, Math.PI - 0.75, Math.PI, Math.PI + 0.9, TAU - 0.9, TAU];
  const CAB = !!PARTS.cabin;
  skin(fus, g, { rows, cols, inner: CAB ? false : undefined, paint: (r, c, p, n, id) => {
    if ((r === 6 || (CAB && r === 5)) && n.y > 0.55) return null;           // the canopy sits here
    if (r === 3 && n.z > 0.85) return P('accent');                          // a band round the cabin
    const reg = n.y < -0.45 ? 'belly' : n.y > 0.55 ? 'top' : r >= 7 ? 'alt' : 'hull';
    return P(reg, jit(id));
  } });
  // the canopy: a bubble of glass in a painted frame
  const cp = bubble(fus, [[1.35, 0.06, 0.02], [1.8, 0.48, 0.28], [2.45, 0.6, 0.5], [3.1, 0.54, 0.44], [3.6, 0.34, 0.24], [3.95, 0.06, 0.03]]);
  patch(cp, g, 0, cp.n - 1, 0, Math.PI, glassC(), { res: 0.06 });
  if (CAB) PARTS.cabin(g, fus, cp, P);
  else { patch(fus, g, u(1.45), u(3.85), Math.PI / 2 - 0.62, Math.PI / 2 + 0.62, sm(0x3b3d41, { r: 0.75, e: 0x3a2c1c, ei: 0.35 }), { off: 0.006, res: 0.06 }); pilot(g, 2.85, topY(fus, 2.85) - 0.12, 0, 1); }
  for (const uu of CAB ? [cp.u(1.72)] : [cp.u(2.2), cp.u(3.0)]) patch(cp, g, uu - 0.045, uu + 0.045, -0.15, Math.PI + 0.15, P('trim'), { off: 0.012, res: 0.05 });
  if (!CAB) patch(cp, g, 0, cp.n - 1, Math.PI / 2 - 0.05, Math.PI / 2 + 0.05, P('trim'), { off: 0.012, res: 0.05 });
  for (const s of [0, Math.PI]) patch(cp, g, 0.2, cp.n - 1.2, s - 0.07, s + 0.07, P('hull'), { off: 0.01, res: 0.05 });
  // two side pods on swept pylons. They hold the propellant, so they grow with the tanks: longer, fatter, and
  // in a new skin at each stage (paint, then carbon-fibre overwrap, then gold insulation round a cold depot)
  const tl = o.tank || 1, tst = stageOf('tank', tl), f = (tl - 1) / 19, kR = 1 + 0.3 * f;
  const xb = -4.15 - 0.3 * f, xf = -1.05 + 0.5 * f, mx = x => xb + (x + 4.15) / 3.1 * (xf - xb);
  const pod = body([{ x: xb, w: 0.4 * kR }, { x: mx(-3.85), w: 0.54 * kR }, { x: mx(-3.0), w: 0.6 * kR }, { x: mx(-1.7), w: 0.58 * kR }, { x: xf, w: 0.46 * kR }, ...cap({ x: xf, w: 0.46 * kR }, 0.55 * kR, 5)]);
  const pu = pod.u, prow = [0, pu(mx(-3.9)), pu(mx(-3.0)), pu(mx(-2.0)), pu(xf), pod.n - 1];
  const carbon = sm(0x232427, { r: 0.3, m: 0.4, bump: 0.12 }), mli = sm(0xc2963a, { r: 0.3, m: 0.9, bump: 0.55 }), dome = sm(0xdedbd3, { r: 0.55, m: 0.04 });
  const podPaint = (r, n, id) => {
    if (r === 4) return P('accent'); if (r === 0) return P('trim');
    if (tst >= 4) return r === 5 ? dome : mli;                     // the depot: tanks wrapped in gold foil, white domes
    if (tst >= 1 && (r === 2 || r === 3)) return carbon;          // composite tanks: a wound carbon-fibre middle
    return P(n.y < -0.5 ? 'belly' : 'hull', jit(id + 40));
  };
  const wet = tst >= 3, pt = wet ? 0.27 : 0.13;                   // from the modular stage the pylons are tanks too
  for (const s of [1, -1]) {
    const pg = sub(g, 0, -0.18, s * 2.45);
    skin(pod, pg, { rows: prow, cols: evenCols(6, TAU / 12), paint: (r, c, p, n, id) => podPaint(r, n, id) });
    if (tst >= 1 && tst < 4) for (const x of [mx(-3.0) + 0.05, (mx(-3.0) + mx(-1.7)) / 2, mx(-1.7) - 0.05]) { const ring = mesh(torus(0.6 * kR + 0.012, 0.022, 6, 32), sm(0xc49a3c, { r: 0.3, m: 0.9 }), x, 0, 0, pg); ring.rotation.y = Math.PI / 2; }
    const pyl = body([{ x: 0.9, w: 0.95, t: pt, b: pt, n: 2.4 }, { x: 1.7, w: 0.78, t: pt * 0.8, b: pt * 0.8, z: 0.25 * s, n: 2.4 }, { x: 2.3, w: 0.66, t: pt * 0.66, b: pt * 0.66, z: 0.4 * s, n: 2.4 }]);
    const pg2 = sub(g, -2.1, -0.12, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    skin(pyl, pg2, { rows: [0, pyl.u(1.45), pyl.n - 1], cols: [0, Math.PI, TAU], paint: (r, c, p, n, id) => wet && r === 0 ? carbon : P(n.y < 0 ? 'belly' : 'hull', jit(id + 70)) });
    rcs(g, mx(-2.0), -0.18 + 0.6 * kR + 0.02, s * 2.45, [0, 1, 0]);
  }
  // a dorsal radiator fin, swept back
  const fin = body([{ x: 0.5, w: 0.09, t: 1.15, b: 1.05, n: 2.2 }, { x: 1.3, w: 0.07, t: 0.82, b: 0.72, y: 0.35, n: 2.2 }, { x: 1.95, w: 0.05, t: 0.5, b: 0.42, y: 0.78, n: 2.2 }, { x: 2.15, w: 0.035, t: 0.3, b: 0.25, y: 0.92, n: 2.2 }]);
  const fg = sub(g, -2.15, 0, 0, 0, 0, Math.PI / 2);
  skin(fin, fg, { rows: [0, fin.u(1.0), fin.u(1.55), fin.n - 1], cols: [-1.3, 1.3, Math.PI - 1.3, Math.PI + 1.3, TAU - 1.3], paint: (r, c, p, n, id) => (c === 1 || c === 3) ? P('trim') : r === 2 ? P('accent') : P('alt', jit(id + 90)) });
  const navs = [];
  for (const s of [-1, 1]) navs.push([s > 0 ? 0x3dff7a : 0xff3a2a, lamp(g, V(xf - 0.2, -0.18, s * (2.45 + 0.5 * kR)), V(0.25, 0, s).normalize(), s > 0 ? 0x4dff7a : 0xff4a3a), 0.9]);
  navs.push([0xffffff, lamp(g, V(-3.08, 2.13, 0), V(-0.3, 1, 0).normalize(), 0xfff2d8, 0.04), 0.8]);
  for (const s of [-1, 1]) { const uu = fus.u(3.25), th = 1.5 * Math.PI + s * 0.5; navs.push([0xfff0d0, lamp(g, fus.P(uu, th), fus.N(uu, th), 0xfff4e0, 0.05), 1.2]); }
  // a belly keel with the sensor blister, nose thrusters, a hatch
  const keel = body([{ x: 0.5, w: 0.02, t: 0.02, b: 0.02, y: -0.74 }, { x: 0.9, w: 0.3, t: 0.18, b: 0.14, y: -0.8 }, { x: 1.55, w: 0.3, t: 0.18, b: 0.16, y: -0.78 }, { x: 1.95, w: 0.16, t: 0.1, b: 0.1, y: -0.7 }, { x: 2.15, w: 0.02, t: 0.02, b: 0.02, y: -0.66 }]);
  skin(keel, g, { rows: [0, keel.u(1.2), keel.n - 1], cols: evenCols(4, TAU / 8), paint: (r, c, p, n, id) => P(r ? 'trim' : 'belly', jit(id + 110)) });
  for (const s of [1, -1]) { rcs(g, 3.0, -0.05, s * (CAB ? 0.97 : 0.86), [0, 0, s]); rcs(g, -3.35, 0.55, s * 0.55, [0, 1, s * 0.6]); } // with a cabin inside, the nose quads sit out of the cockpit wall
  // name and number
  for (const th of [0.32, Math.PI - 0.32]) letter(fus, g, nm, 1.7, 0.3, 0.7, th, '#efe6d2');
  for (const s of [1, -1]) { const pg = g.children.find(c => c.isGroup && Math.abs(c.position.z - s * 2.45) < 1e-3); letter(pod, pg, no, 0.55, 0.42, -2.45, s > 0 ? 0.25 : Math.PI - 0.25, '#efe6d2', '800 120px "Saira Condensed", Jost, sans-serif'); }
  const H = Math.PI;
  return { aft: [-3.75, 0.05, 0], aftR: 0.48, mounts: [[xb, -0.18, 2.45, 0.4 * kR], [xb, -0.18, -2.45, 0.4 * kR]], pods: [1, -1].map(s => ({ xm: (xb + xf) / 2, y: -0.18, z: s * 2.45, r: 0.6 * kR, xf, xb })),
    emit: [1, -1].map(s => [xf + 0.55 * kR, -0.18, s * 2.45, 0.46 * kR]), finX: -2.15,
    nose: [4.4, -0.32, 0], chin: [2.55, -0.66, 0], belly: { x0: -2.7, x1: 0.4, y: -0.84, w: 1.1 }, spine: { x0: -0.9, x1: 1.25, y: 1.02 }, body: fus, len: 8.6,
    wide: 1.45, coils: [-2.4, 1.2], coilY: 0, saddle: { x0: -3.35, x1: -1.15, y: 0.3, z: 1.62, r: 0.28 }, armBase: [1.0, 0.9, 0.62], furnace: [-0.2, 0.98, -0.62],
    armour: [[-0.6, 1.9, 0.15, 1.15], [-0.6, 1.9, H - 1.15, H - 0.15], [-0.6, 1.9, -0.85, -0.05], [-0.6, 1.9, H + 0.05, H + 0.85], [-2.7, -0.6, 0.15, 1.15], [-2.7, -0.6, H - 1.15, H - 0.15],
      [-2.7, 1.9, H + 1.0, 2 * H - 1.0], [1.9, 3.4, -0.7, 0.35], [1.9, 3.4, H - 0.35, H + 0.7], [-0.9, 1.25, 1.2, H - 1.2]],
    navs,
    socks: [[-2.75, -1.75, -0.85, -0.2], [-2.75, -1.75, H + 0.2, H + 0.85], [-0.85, 0.15, 1.22, 1.92], [-1.55, -0.55, 0.3, 0.95], [-1.55, -0.55, H - 0.95, H - 0.3], [-2.75, -1.75, 0.3, 0.95], [0.3, 1.2, 1.22, 1.92], [-1.55, -0.55, -0.85, -0.2], [-2.75, -1.75, H - 0.95, H - 0.3], [-1.55, -0.55, H + 0.2, H + 0.85]] };
}

// =====================================================================================================
// MANTA · a faceted delta. One flat lifting shape cut from planes, two engine blocks in its trailing edge, canted
// radiator fins, and pods at the corners with feet for anchoring on a rock.
const MANTA_POLY = [[1, 0], [0.62, 0.42], [0.24, 1], [-0.24, 1], [-0.62, 0.42], [-1, 0], [-0.7, -0.62], [-0.22, -1], [0.22, -1], [0.7, -0.62]];
function manta(g, nm, no, L) {
  const P = painter(L), F = (c, o = {}) => { const m = sm(c, { ...o, flat: true }); return m; }, glassF = () => { const m = sm(0x0c1016, { r: 0.06, m: 0.9, e: 0xffb070, ei: 0.05, flat: true }); return m; };
  const st = [{ x: -4.25, w: 0.06, t: 0.05, b: 0.05 }, { x: -4.2, w: 3.3, t: 0.52, b: 0.42 }, { x: -3.0, w: 3.05, t: 0.72, b: 0.56 }, { x: -1.0, w: 2.35, t: 0.84, b: 0.6 },
    { x: 1.0, w: 1.55, t: 0.8, b: 0.54 }, { x: 3.0, w: 0.86, t: 0.6, b: 0.4, y: -0.03 }, { x: 4.4, w: 0.32, t: 0.28, b: 0.2, y: -0.07 }, { x: 5.0, w: 0.03, t: 0.03, b: 0.03, y: -0.1 }];
  const B = body(st, { poly: MANTA_POLY, lin: true }), u = B.u;
  const fpaint = (o, mats) => sm(0, { flat: true });
  const flatOf = m => { const q = m.clone(); q.flatShading = true; q.userData = { ...m.userData, smooth: false }; return q; };
  const PF = (r, k) => flatOf(P(r, k));
  const rows = [0, 1, u(-3.4), u(-2.4), u(-1.3), u(-0.1), u(1.0), u(2.1), u(3.1), u(4.0), B.n - 1];
  skin(B, g, { rows, cols: evenCols(10), inner: F(0x1a1918, { r: 0.8 }), paint: (r, c, p, n, id) => {
    if (r === 0) return PF('trim');
    if ((c === 2) && r >= 6 && r <= 8) return glassF();                                // the windows along the ridge
    if ((c === 1 || c === 3) && r === 7) return glassF();
    if ((c === 0 || c === 4) && (r === 3)) return PF('accent');
    if (c >= 5) return PF(c === 7 ? 'trim' : 'belly', jit(id));
    return PF(c === 2 ? 'top' : (r + c) % 3 === 0 ? 'alt' : 'hull', jit(id));
  } });
  // two engine blocks in the trailing edge
  const EP = [[1, 0], [0.7, 0.72], [-0.7, 0.72], [-1, 0], [-0.7, -0.72], [0.7, -0.72]];
  for (const s of [1, -1]) {
    const eb = body([{ x: -4.65, w: 0.46, t: 0.42, b: 0.42 }, { x: -4.3, w: 0.5, t: 0.46, b: 0.46 }, { x: -2.9, w: 0.5, t: 0.46, b: 0.46 }, { x: -2.1, w: 0.2, t: 0.2, b: 0.2 }], { poly: EP, lin: true });
    const eg = sub(g, 0, 0.12, s * 1.3);
    skin(eb, eg, { rows: [0, 1, 2, eb.n - 1], cols: evenCols(6), inner: F(0x1a1918), paint: (r, c, p, n, id) => PF(r === 0 ? 'trim' : r === 1 ? 'accent' : 'alt', jit(id + 30)) });
    // canted radiator fins
    const fin = body([{ x: 0.2, w: 0.06, t: 0.85, b: 0.85 }, { x: 1.4, w: 0.05, t: 0.5, b: 0.5, y: 0.6 }, { x: 1.6, w: 0.04, t: 0.38, b: 0.38, y: 0.72 }], { poly: [[1, 0], [0, 1], [-1, 0], [0, -1]], lin: true });
    const fg = sub(g, -3.3, 0.35, s * 1.9, s * -0.42, 0, Math.PI / 2);
    skin(fin, fg, { rows: [0, 1, fin.n - 1], cols: evenCols(4), inner: F(0x1a1918), paint: (r, c, p, n, id) => PF(r ? 'accent' : 'alt', jit(id + 50)) });
    // corner pods with an anchoring foot
    const pd = body([{ x: -3.95, w: 0.05, t: 0.05, b: 0.05 }, { x: -3.75, w: 0.3, t: 0.26, b: 0.26 }, { x: -2.3, w: 0.3, t: 0.26, b: 0.26 }, { x: -1.7, w: 0.05, t: 0.05, b: 0.05 }], { poly: EP, lin: true });
    const pg = sub(g, 0, -0.02, s * 3.2);
    skin(pd, pg, { rows: [0, 1, 2, pd.n - 1], cols: evenCols(6), inner: F(0x1a1918), paint: (r, c, p, n, id) => PF(r === 1 ? 'trim' : 'hull', jit(id + 70)) });
    tube(g, [-3.0, -0.25, s * 3.2], [-3.2, -0.75, s * 3.35], 0.05, sm(0x8b8780, { r: 0.36, m: 0.75 }));
    mesh(cyl(0.16, 0.2, 0.06, 14), sm(0x3a3836, { r: 0.5, m: 0.5 }), -3.2, -0.78, s * 3.35, g);
    rcs(g, -1.9, 0.0, s * 3.4, [0, 0, s]);
    strobe(g, -3.1, 0.12, s * 3.48, s > 0 ? 0x4dff7a : 0xff4a3a, 0.045);
  }
  for (const s of [1, -1]) rcs(g, 3.4, -0.05, s * 0.72, [0, 0, s]);
  letter(B, g, nm, 1.6, 0.28, 0.0, 0.42, '#efe6d2'); letter(B, g, nm, 1.6, 0.28, 0.0, Math.PI - 0.42, '#efe6d2');
  const H = Math.PI;
  return { aft: [-4.25, 0.05, 0], aftR: 0.4, mounts: [[-4.65, 0.12, 1.3, 0.38], [-4.65, 0.12, -1.3, 0.38]], pods: [1, -1].map(s => ({ xm: -2.8, y: 0.0, z: s * 3.2, r: 0.32 })),
    nose: [5.0, -0.1, 0], chin: [3.4, -0.4, 0], belly: { x0: -2.8, x1: 1.0, y: -0.62, w: 1.4 }, spine: { x0: -2.6, x1: 0.6, y: 0.86 }, body: B, len: 10, wide: 2.2, coils: [-2.6, 1.4], coilY: 0.1,
    armour: [[-0.1, 2.1, 0.08, 0.6], [-0.1, 2.1, H - 0.6, H - 0.08], [-0.1, 2.1, -0.6, -0.05], [-0.1, 2.1, H + 0.05, H + 0.6], [-2.4, -0.1, 0.08, 0.6], [-2.4, -0.1, H - 0.6, H - 0.08],
      [-2.4, 2.1, H + 0.65, 2 * H - 0.65], [2.1, 4.0, -0.55, 0.6], [2.1, 4.0, H - 0.6, H + 0.55], [-2.4, 0.8, 1.27, H - 1.27]],
    navs: [[0xff3a2a, [-3.1, 0.12, -3.5], 0.9], [0x3dff7a, [-3.1, 0.12, 3.5], 0.9], [0xffffff, [-1.0, 0.9, 0], 0.8], [0xfff0d0, [3.5, -0.3, 0.5], 1.3], [0xfff0d0, [3.5, -0.3, -0.5], 1.3]], socks: [[-2.2, -1.2, 5.73, 6.2], [-2.2, -1.2, 3.22, 3.69], [-2.6, -1.4, 1.34, 1.8], [-2.2, -1.2, 0.08, 0.55], [-2.2, -1.2, 2.59, 3.06], [-1.0, 0.0, 0.08, 0.55], [-1.2, -0.1, 1.34, 1.8], [0.2, 1.1, 0.08, 0.55], [-1.0, 0.0, 2.59, 3.06], [0.2, 1.1, 2.59, 3.06]] };
}

// =====================================================================================================
// COMET · a silver rocket of the old kind, made true: the fins are radiators, the outriggers carry the engines
function comet(g, nm, no, L) {
  const P = painter(L), Hp = Math.PI;
  const C = body([{ x: -4.6, w: 0.52 }, { x: -4.1, w: 0.74 }, { x: -2.6, w: 0.9 }, { x: -0.4, w: 0.95 }, { x: 1.6, w: 0.88 }, { x: 3.1, w: 0.68 }, { x: 4.2, w: 0.42 },
    ...cap({ x: 4.2, w: 0.42 }, 1.6, 7)]);
  const u = C.u, rows = [0, u(-4.0), u(-2.8), u(-1.5), u(-0.2), u(1.1), u(2.3), u(3.3), u(4.3), u(5.2), C.n - 1];
  skin(C, g, { rows, cols: r => r >= 8 ? evenCols(4, Hp / 4) : evenCols(8, Hp / 8), paint: (r, c, p, n, id) => {
    if (r >= 8) return P('accent', jit(id));
    if (r === 7 && n.y > -0.2) return glassM();                                            // the window band
    if (r === 0) return P('trim');
    if (r === 4) return P('accent', 1);
    return P(n.y < -0.6 ? 'belly' : 'hull', jit(id));
  } });
  tube(g, [5.75, 0, 0], [6.5, 0, 0], 0.025, sm(0x8b8780, { r: 0.3, m: 0.85 })); mesh(new THREE.SphereGeometry(0.05, 10, 8), sm(0xd5582b), 6.5, 0, 0, g);
  // portholes with brass rims
  for (const s of [1, -1]) for (const x of [0.5, 1.4]) { const th = s > 0 ? 0.35 : Hp - 0.35, uu = u(x), p = C.P(uu, th), n = C.N(uu, th);
    const w = mesh(new THREE.CircleGeometry(0.16, 20), glassM(), 0, 0, 0, g); w.position.copy(p).addScaledVector(n, 0.012); w.lookAt(w.position.clone().add(n)); w.userData.noInk = true;
    const r = mesh(torus(0.17, 0.03, 8, 24), sm(0xb48a3c, { r: 0.3, m: 0.9 }), 0, 0, 0, g); r.position.copy(p).addScaledVector(n, 0.02); r.lookAt(r.position.clone().add(n)); }
  // swept struts to the outrigger engine pods
  const pod = body([{ x: -4.4, w: 0.34 }, { x: -4.0, w: 0.4 }, { x: -1.9, w: 0.42 }, { x: -1.0, w: 0.3 }, ...cap({ x: -1.0, w: 0.3 }, 1.1, 6)]);
  for (const s of [1, -1]) {
    const pg = sub(g, 0, -0.22, s * 2.35);
    skin(pod, pg, { rows: [0, pod.u(-3.9), pod.u(-2.6), pod.u(-1.4), pod.u(-0.7), pod.n - 1], cols: evenCols(6, Hp / 6), paint: (r, c, p, n, id) => r >= 4 ? P('accent') : r === 0 ? P('trim') : P('hull', jit(id + 20)) });
    const st = body([{ x: 0.6, w: 0.95, t: 0.09, b: 0.09, n: 2.6 }, { x: 1.3, w: 0.8, t: 0.07, b: 0.07, z: 0.5 * s, y: -0.05, n: 2.6 }, { x: 2.0, w: 0.62, t: 0.06, b: 0.06, z: 0.95 * s, y: -0.12, n: 2.6 }, { x: 2.4, w: 0.55, t: 0.06, b: 0.06, z: 1.1 * s, y: -0.2, n: 2.6 }]);
    const sg = sub(g, -1.9, -0.05, 0, 0, s > 0 ? -Hp / 2 : Hp / 2, 0);
    skin(st, sg, { rows: [0, st.u(1.4), st.n - 1], cols: [0, Hp, 2 * Hp], paint: (r, c, p, n, id) => P(r ? 'accent' : 'hull', jit(id + 40)) });
    strobe(g, -0.15, -0.22, s * 2.35, s > 0 ? 0x4dff7a : 0xff4a3a, 0.04);
  }
  // a dorsal and a ventral fin: radiators, swept far back
  for (const s of [1, -1]) {
    const f = body([{ x: 0.5, w: 0.07, t: 1.25, b: 1.25, n: 2.2 }, { x: 1.4, w: 0.055, t: 0.8, b: 0.6, y: 0.75 * s, n: 2.2 }, { x: 1.9, w: 0.045, t: 0.45, b: 0.35, y: 1.25 * s, n: 2.2 }]);
    const fg = sub(g, -3.2, 0, 0, 0, 0, s * Hp / 2);
    skin(f, fg, { rows: [0, f.u(1.2), f.n - 1], cols: [-1.3, 1.3, Hp - 1.3, Hp + 1.3, 2 * Hp - 1.3], paint: (r, c, p, n, id) => (c === 1 || c === 3) ? P('trim') : r ? P('accent') : P('alt', jit(id + 60)) });
  }
  letter(C, g, nm, 1.5, 0.27, -1.3, 0.45, '#15110e'); letter(C, g, nm, 1.5, 0.27, -1.3, Hp - 0.45, '#15110e');
  return { aft: [-4.6, 0, 0], aftR: 0.5, mounts: [[-4.4, -0.22, 2.35, 0.34], [-4.4, -0.22, -2.35, 0.34]], pods: [1, -1].map(s => ({ xm: -2.6, y: -0.22, z: s * 2.35, r: 0.42 })),
    nose: [5.8, 0, 0], chin: [3.6, -0.62, 0], belly: { x0: -2.4, x1: 0.8, y: -0.95, w: 0.8 }, spine: { x0: -1.6, x1: 1.4, y: 0.95 }, body: C, len: 11, wide: 0.95, coils: [-2.2, 2.0], coilY: 0,
    armour: [[-0.2, 2.3, 0.1, 1.2], [-0.2, 2.3, Hp - 1.2, Hp - 0.1], [-0.2, 2.3, -1.0, -0.05], [-0.2, 2.3, Hp + 0.05, Hp + 1.0], [-1.5, -0.2, 0.1, 1.4], [-1.5, -0.2, Hp - 1.4, Hp - 0.1],
      [-1.5, 2.3, Hp + 1.1, 2 * Hp - 1.1], [2.3, 3.3, -1.2, 1.2], [2.3, 3.3, Hp - 1.2, Hp + 1.2], [-1.5, 2.3, 1.45, Hp - 1.45]],
    navs: [[0xff3a2a, [-0.15, -0.22, -2.4], 0.9], [0x3dff7a, [-0.15, -0.22, 2.4], 0.9], [0xffffff, [-4.6, 2.2, 0], 0.8], [0xfff0d0, [3.8, -0.4, 0.45], 1.3], [0xfff0d0, [3.8, -0.4, -0.45], 1.3]], socks: [[-1.5, -0.6, -0.85, -0.25], [-1.5, -0.6, Hp + 0.25, Hp + 0.85], [-1.5, -0.6, 1.27, 1.87], [-0.4, 0.4, 0.25, 0.85], [-0.4, 0.4, Hp - 0.85, Hp - 0.25], [-0.4, 0.4, 4.41, 5.01], [-0.4, 0.4, 1.27, 1.87], [1.6, 2.2, 4.41, 5.01], [1.6, 2.2, 0.25, 0.85], [1.6, 2.2, Hp - 0.85, Hp - 0.25]] };
}

// =====================================================================================================
// HORNET · a stubby racer. A round body under a bubble canopy, two fat engine nacelles, and four legs that fold
// under it, with screw feet to hold on to a rock.
function hornet(g, nm, no, L) {
  const P = painter(L), Hp = Math.PI, st = sm(0x8b8780, { r: 0.36, m: 0.75 }), dk = sm(0x262422, { r: 0.6, m: 0.3 });
  const Bd = body([{ x: -2.7, w: 0.6, t: 0.56, b: 0.5, n: 2.3 }, { x: -2.2, w: 0.98, t: 0.92, b: 0.8, n: 2.3 }, { x: -1.0, w: 1.24, t: 1.12, b: 0.96, n: 2.3 }, { x: 0.4, w: 1.2, t: 1.05, b: 0.92, n: 2.3 },
    { x: 1.6, w: 0.92, t: 0.78, b: 0.7, y: -0.04, n: 2.2 }, ...cap({ x: 1.6, w: 0.92, t: 0.78, b: 0.7, y: -0.04, n: 2.2 }, 1.45, 7, -0.12)]);
  const u = Bd.u, rows = [0, u(-2.3), u(-1.4), u(-0.4), u(0.6), u(1.5), u(2.3), Bd.n - 1];
  skin(Bd, g, { rows, cols: r => r >= 6 ? evenCols(4, Hp / 4) : [0, 0.6, Hp / 2, Hp - 0.6, Hp, Hp + 0.75, 2 * Hp - 0.75, 2 * Hp], paint: (r, c, p, n, id) => {
    if (r === 3 && (c === 0 || c === 3)) return P('accent');
    if (r === 3 && (c === 1 || c === 2)) return P('accent');
    return P(n.y < -0.5 ? 'belly' : n.y > 0.6 ? 'top' : 'hull', jit(id));
  } });
  const cp = bubble(Bd, [[-0.15, 0.05, 0.02], [0.2, 0.55, 0.36], [0.85, 0.72, 0.55], [1.55, 0.6, 0.38], [2.1, 0.3, 0.14], [2.35, 0.05, 0.02]]);
  patch(cp, g, 0, cp.n - 1, 0, Hp, glassC(), { res: 0.05 });
  patch(Bd, g, u(-0.05), u(2.25), Hp / 2 - 0.62, Hp / 2 + 0.62, sm(0x3b3d41, { r: 0.75, e: 0x3a2c1c, ei: 0.35 }), { off: 0.006, res: 0.06 });
  pilot(g, 0.95, topY(Bd, 0.95) - 0.12, 0, 1);
  patch(cp, g, cp.u(0.85) - 0.05, cp.u(0.85) + 0.05, -0.1, Hp + 0.1, P('trim'), { off: 0.012, res: 0.05 });
  for (const s of [0.02, Hp - 0.02]) patch(cp, g, 0, cp.n - 1, s - 0.06, s + 0.06, P('trim'), { off: 0.01, res: 0.05 });
  // two fat nacelles on stubby pylons
  const nac = body([{ x: -3.25, w: 0.62 }, { x: -3.0, w: 0.76 }, { x: -1.9, w: 0.82 }, { x: -0.9, w: 0.74 }, ...cap({ x: -0.9, w: 0.74 }, 0.7, 6)]);
  for (const s of [1, -1]) {
    const ng = sub(g, 0, -0.12, s * 2.05);
    skin(nac, ng, { rows: [0, nac.u(-3.05), nac.u(-2.4), nac.u(-1.5), nac.u(-0.9), nac.n - 1], cols: evenCols(8, Hp / 8), paint: (r, c, p, n, id) => r === 4 ? P('accent') : r === 0 || r === 3 ? P('trim') : P(n.y < -0.6 ? 'belly' : 'hull', jit(id + 20)) });
    const py = body([{ x: 0.7, w: 0.7, t: 0.2, b: 0.2, n: 2.6 }, { x: 1.4, w: 0.6, t: 0.16, b: 0.16, z: 0.12 * s, n: 2.6 }]);
    const pg = sub(g, -1.95, -0.1, 0, 0, s > 0 ? -Hp / 2 : Hp / 2, 0);
    skin(py, pg, { rows: [0, py.n - 1], cols: [0, Hp, 2 * Hp], paint: () => P('trim') });
    letter(nac, ng, no, 0.62, 0.48, -2.0, s > 0 ? 0.2 : Hp - 0.2, '#efe6d2', '800 120px "Saira Condensed", Jost, sans-serif');
    strobe(g, -0.2, -0.12, s * 2.05, s > 0 ? 0x4dff7a : 0xff4a3a, 0.05);
  }
  // four legs folded under the body: a hip, a thigh, a knee, a shin, a foot with a screw anchor
  for (const [x, s] of [[-1.6, 1], [-1.6, -1], [0.7, 1], [0.7, -1]]) {
    const hip = [x, -0.72, s * 0.78], knee = [x - 0.55, -1.1, s * 1.15], foot = [x + 0.15, -1.42, s * 1.0];
    mesh(new THREE.SphereGeometry(0.13, 14, 10), dk, ...hip, g); tube(g, hip, knee, 0.075, P('alt'), 12); mesh(new THREE.SphereGeometry(0.1, 12, 8), st, ...knee, g);
    tube(g, knee, foot, 0.06, st, 12); tube(g, [hip[0] - 0.1, hip[1], hip[2]], [knee[0] + 0.05, knee[1] + 0.12, knee[2]], 0.025, dk, 8);
    const f = mesh(cyl(0.2, 0.24, 0.07, 18), dk, foot[0], foot[1] - 0.04, foot[2], g);
    const sc = mesh(new THREE.ConeGeometry(0.06, 0.22, 10), st, foot[0], foot[1] - 0.18, foot[2], g); sc.rotation.x = Hp;
  }
  // mandibles: two curved guards under the bow
  for (const s of [1, -1]) { tube(g, [1.6, -0.55, s * 0.55], [2.6, -0.62, s * 0.42], 0.06, P('trim'), 10); tube(g, [2.6, -0.62, s * 0.42], [3.05, -0.5, s * 0.18], 0.05, P('accent'), 10); }
  for (const s of [1, -1]) rcs(g, 1.9, 0.1, s * 0.78, [0, 0.3, s]);
  letter(Bd, g, nm, 1.3, 0.24, -0.9, 0.32, '#efe6d2'); letter(Bd, g, nm, 1.3, 0.24, -0.9, Hp - 0.32, '#efe6d2');
  return { aft: [-2.7, 0, 0], aftR: 0.52, mounts: [[-3.25, -0.12, 2.05, 0.62], [-3.25, -0.12, -2.05, 0.62]], pods: [1, -1].map(s => ({ xm: -1.9, y: -0.12, z: s * 2.05, r: 0.82 })),
    nose: [3.05, -0.16, 0], chin: [2.05, -0.62, 0], belly: { x0: -2.4, x1: 0.3, y: -0.95, w: 0.7 }, spine: { x0: -2.2, x1: -0.3, y: 1.12 }, body: Bd, len: 7.6, wide: 1.25, coils: [-2.0, 1.0], coilY: 0,
    armour: [[-1.2, 1.4, 0.12, 1.1], [-1.2, 1.4, Hp - 1.1, Hp - 0.12], [-1.2, 1.4, -0.9, -0.05], [-1.2, 1.4, Hp + 0.05, Hp + 0.9], [-2.6, -1.2, 0.12, 1.2], [-2.6, -1.2, Hp - 1.2, Hp - 0.12],
      [-2.6, 1.4, Hp + 1.0, 2 * Hp - 1.0], [1.4, 2.4, -0.8, 0.4], [1.4, 2.4, Hp - 0.4, Hp + 0.8], [-2.4, -0.4, 1.25, Hp - 1.25]],
    navs: [[0xff3a2a, [-0.2, -0.12, -2.1], 0.9], [0x3dff7a, [-0.2, -0.12, 2.1], 0.9], [0xffffff, [-2.0, 1.2, 0], 0.8], [0xfff0d0, [2.8, -0.5, 0.4], 1.3], [0xfff0d0, [2.8, -0.5, -0.4], 1.3]], socks: [[-1.25, -0.3, -0.7, -0.15], [-1.25, -0.3, Hp + 0.15, Hp + 0.7], [-2.3, -1.4, 1.25, 1.9], [-2.3, -1.4, 0.35, 1.0], [-2.3, -1.4, Hp - 1.0, Hp - 0.35], [-1.3, -0.4, 0.35, 1.0], [-1.3, -0.4, 1.25, 1.9], [0.3, 1.2, 0.05, 0.55], [-1.3, -0.4, Hp - 1.0, Hp - 0.35], [0.3, 1.2, Hp - 0.55, Hp - 0.05]] };
}

// ---------- put a ship together. cfg: 'e5t4s1g2/L=dune' ----------
export function parse2(cfg = '') {
  const [lv, ...kv] = cfg.split('/'), o = { eng: 1, tank: 1, shield: 1, grab: 1, liv: null, mods: {}, bare: false };
  for (const m of (lv || '').matchAll(/([etsg])(\d+)/g)) o[{ e: 'eng', t: 'tank', s: 'shield', g: 'grab' }[m[1]]] = +m[2];
  if (/o0/.test(lv || '')) o.bare = true;
  const q = /o([etsgm])/.exec(lv || ''); o.only = q ? q[1] : null;
  for (const p of kv) { const [k, v] = p.split('='); if (k === 'L') o.liv = v; if (k === 'M') for (const q of v.split(',')) { const [a, b] = q.split(':'); o.mods[a] = +(b || 1); } }
  return o;
}
export const HULLS2 = { lark: { fn: lark, liv: 'ash', name: 'Lark', kind: 'Courier', len: 8.6 }, manta: { fn: manta, liv: 'dune', name: 'Manta', kind: 'Prospector', len: 10 },
  comet: { fn: comet, liv: 'chrome', name: 'Comet', kind: 'Rocket', len: 11.1 }, hornet: { fn: hornet, liv: 'racer', name: 'Hornet', kind: 'Racer', len: 7.6 } };
export const PARTS = {};      // filled by the parts file: eng, tank, shield, grab, mods
for (const [id, h] of Object.entries(HULLS2)) {
  BUILD[id] = (nm, no, cfg) => {
    const g = new THREE.Group(), o = parse2(cfg), L = LIVERIES[o.liv || h.liv], out = { engines: [], tips: [] };
    const hp = h.fn(o.only ? new THREE.Group() : g, nm, no, L, o); hp.pts = Object.assign({}, g.userData.ckPts || {}); hp.nrm = {};
    const want = k => o.only ? o.only === k[0] : !o.bare;
    // each system's part: where the hangar's tag points (the middle of what it added, or a fallback on the hull)
    const sysPt = {};
    for (const k of ['eng', 'tank', 'shield', 'grab']) if (PARTS[k] && want(k)) {
      const n0 = g.children.length; PARTS[k](g, hp, o[k], L, out);
      const add = g.children.slice(n0); if (!add.length) continue;
      g.updateMatrixWorld(true); const bb = new THREE.Box3(); for (const c of add) bb.expandByObject(c);
      if (!bb.isEmpty()) sysPt[k] = bb.getCenter(new THREE.Vector3()).toArray();
    }
    if (!sysPt.eng) sysPt.eng = out.engines.length ? [0, 1, 2].map(i => out.engines.reduce((a, e) => a + e[i], 0) / out.engines.length) : hp.aft;
    if (!sysPt.grab) sysPt.grab = out.tips[0] || hp.chin;
    if (!sysPt.tank) sysPt.tank = [(hp.belly.x0 + hp.belly.x1) / 2, hp.belly.y, 0];
    if (!sysPt.shield) sysPt.shield = hp.nose;
    hp.solo = o.only === 'm';
    if (PARTS.mods && (!o.only || o.only === 'm')) PARTS.mods(g, hp, o.mods, L, out);
    const modPts = {}; (PARTS.MODS || []).forEach((m, i) => { if (o.mods[m] && hp.pts['m' + i]) modPts[m] = hp.pts['m' + i]; });
    // the Lark's cockpit: where the pilot's eyes are, and the box the Sun's shadow hugs when you look from inside
    const cabin = id === 'lark' && PARTS.cabin ? { c: [2.55, 0.15, 0], r: 2.3 } : null, eye = cabin ? [2.31, 0.65, 0] : null;
    g.userData.info = { tips: out.tips, engines: out.engines, beam: out.beam, kind: out.kind, pts: Object.assign({}, hp.pts || {}, sysPt), hp, navs: hp.navs, modPts, integ: true, cabin, eye };
    return g;
  };
  MODELS[id] = { name: h.name, kind: h.kind, len: h.len, integ: true };
}
