// The pilot. An original pressure suit built from real parts: a hard helmet with a clear pressure visor and a gold
// sun visor (the gold film keeps out the Sun's infrared and ultraviolet), helmet lamps and a camera, a neck ring,
// bearings at shoulders, waist and wrists so the joints turn under pressure, bellows ("convolutes") at elbows and
// knees so they bend, a chest unit with the suit's controls, and colour-coded hose connectors (blue: oxygen in,
// red: out). Orange bands mark the commander, as red bands have since Apollo 13, so they can be told apart on camera.
// Inside the ship the suit runs on the ship's air through hoses (IVA); outside it carries its own backpack (EVA).
// Figure frame: x forward, y up, z to the right. Metres.
import { LAB } from './w3d.js';
import { sm, PARTS } from './ships2.js';
const { THREE, mesh, BUILD, MODELS } = LAB;
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- materials ----------
const M = {};
function mats() {
  if (M.suit) return M;
  M.suit = sm(0xe7e4db, { r: 0.86, m: 0, grime: 0.05 });
  M.suit2 = sm(0xd9d5cb, { r: 0.9, m: 0, grime: 0.05 });          // the cover's second layer, a shade darker
  M.band = sm(0xd0552a, { r: 0.72, m: 0, grime: 0.05 });
  M.rub = sm(0x2b2b2d, { r: 0.74, m: 0.05 });
  M.grip = sm(0x3a3a3d, { r: 0.8, m: 0 });
  M.alu = sm(0xb8babc, { r: 0.3, m: 0.85 });
  M.dark = sm(0x1e1f22, { r: 0.55, m: 0.4 });
  M.shell = sm(0xf1f0ea, { r: 0.3, m: 0.04 });
  M.gold = sm(0xd8aa4c, { r: 0.1, m: 1, e: 0x3a2a10, ei: 0.25 });
  M.blue = sm(0x2f5fb8, { r: 0.35, m: 0.5 });
  M.red = sm(0xb8322a, { r: 0.35, m: 0.5 });
  M.cap = sm(0x6a5442, { r: 0.85, m: 0 });
  M.capw = sm(0xe9e6de, { r: 0.85, m: 0 });
  M.skin = sm(0xb98466, { r: 0.7, m: 0 });
  M.lens = sm(0xfff3dc, { e: 0xfff3dc, ei: 1.2 }); M.lens.userData.noInk = true;
  M.led = sm(0x0b1410, { e: 0x7cf0b4, ei: 0.9 });
  M.vis = sm(0x1b1e23, { r: 0.07, m: 0.95 });
  return M;
}

// ---------- geometry ----------
// a tube along a smooth path; rad(t, a) gives the radius at t (0..1 along) and angle a. Outward faces, smooth normals.
function tube(pts, rad, { seg = 40, ring = 30, cap0 = false, cap1 = false, closed = false } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), F = cv.computeFrenetFrames(seg, closed);
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = cv.getPointAt(t % 1), N = F.normals[i % (closed ? seg : seg + 1)], B = F.binormals[i % (closed ? seg : seg + 1)];
    for (let j = 0; j <= ring; j++) { const a = j / ring * TAU, r = rad(t, a), ca = Math.cos(a), sa = Math.sin(a);
      pos.push(c.x + (N.x * ca + B.x * sa) * r, c.y + (N.y * ca + B.y * sa) * r, c.z + (N.z * ca + B.z * sa) * r); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const fan = (i, flip) => { const c = cv.getPointAt(i / seg), k = pos.length / 3; pos.push(c.x, c.y, c.z); for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j; flip ? idx.push(k, a + 1, a) : idx.push(k, a, a + 1); } };
  if (cap0) fan(0, false); if (cap1) fan(seg, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a loft through sections {c, F (forward), Z (right), w (half width), f (front depth), b (back depth), n (squareness)}
function loftS(S, { ring = 36, sub = 4, cap0 = true, cap1 = true, wob } = {}) {
  const rows = [];
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < sub; k++) {
    const t = k / sub, A = S[Math.max(0, i - 1)], B0 = S[i], B1 = S[i + 1], C = S[Math.min(S.length - 1, i + 2)];
    const cr = (p0, p1, p2, p3) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    const q = {}; for (const key of ['w', 'f', 'b', 'n']) q[key] = cr(A[key], B0[key], B1[key], C[key]);
    q.c = V(cr(A.c.x, B0.c.x, B1.c.x, C.c.x), cr(A.c.y, B0.c.y, B1.c.y, C.c.y), cr(A.c.z, B0.c.z, B1.c.z, C.c.z));
    q.F = B0.F.clone().lerp(B1.F, t).normalize(); q.Z = B0.Z.clone().lerp(B1.Z, t).normalize(); q.u = (i + t) / (S.length - 1); rows.push(q);
  }
  rows.push({ ...S[S.length - 1], u: 1 });
  const pos = [], idx = [];
  for (const q of rows) for (let j = 0; j <= ring; j++) {
    const a = j / ring * TAU, ca = Math.cos(a), sa = Math.sin(a), e = 2 / q.n;
    const px = Math.sign(ca) * Math.pow(Math.abs(ca), e), pz = Math.sign(sa) * Math.pow(Math.abs(sa), e);
    const k = 1 + (wob ? wob(q.u, a) : 0), d = (px > 0 ? q.f : q.b) * k, w = q.w * k;
    pos.push(q.c.x + q.F.x * px * d + q.Z.x * pz * w, q.c.y + q.F.y * px * d + q.Z.y * pz * w, q.c.z + q.F.z * px * d + q.Z.z * pz * w);
  }
  const R = ring + 1;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < ring; j++) { const a = i * R + j, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const fan = (i, flip) => { const c = rows[i].c, k = pos.length / 3; pos.push(c.x, c.y, c.z); for (let j = 0; j < ring; j++) { const a = i * R + j; flip ? idx.push(k, a + 1, a) : idx.push(k, a, a + 1); } };
  if (cap0) fan(0, true); if (cap1) fan(rows.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const put = (g, geo, m) => { const o = new THREE.Mesh(geo, m); o.userData.noInk = !!INK.off; g.add(o); return o; };
export const INK = { off: true };
// a ring (torus) round an axis at a point
function ringAt(g, c, axis, r, t, m) { const o = put(g, new THREE.TorusGeometry(r, t, 10, 36), m); o.position.copy(c); o.quaternion.setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()); return o; }
// a hoop following a body section: centre, forward, right, half width, front and back depth, squareness, tube radius
function hoop(g, c, F, Z, w, f, b, n, r, m) {
  const pts = []; for (let j = 0; j < 48; j++) { const a = j / 48 * TAU, ca = Math.cos(a), sa = Math.sin(a), e = 2 / n, px = Math.sign(ca) * Math.pow(Math.abs(ca), e), pz = Math.sign(sa) * Math.pow(Math.abs(sa), e);
    pts.push(c.clone().addScaledVector(F, px * (px > 0 ? f : b)).addScaledVector(Z, pz * w)); }
  return put(g, tube(pts, () => r, { seg: 96, ring: 10, closed: true }), m);
}
// a short cylinder along an axis
function cylAt(g, c, axis, r0, r1, h, m, s = 24) { const o = put(g, new THREE.CylinderGeometry(r1, r0, h, s), m); o.position.copy(c); o.quaternion.setFromUnitVectors(V(0, 1, 0), axis.clone().normalize()); return o; }
function boxAt(g, c, w, h, d, m, q) { const o = put(g, new THREE.BoxGeometry(w, h, d), m); o.position.copy(c); if (q) o.quaternion.copy(q); return o; }
// a quaternion from a frame (x forward, y up, z right)
const frameQ = (Fx, Uy, Zz) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Fx, Uy, Zz));

// cloth: ridges round a limb, wavy, sharp on top, soft between; k ridges along it
const ridge = (t, a, k, amp, seed) => amp * Math.pow(0.5 + 0.5 * Math.sin(TAU * t * k + 0.45 * Math.sin(a * 2 + seed) + seed * 3.1), 3);
// bellows: deep regular rings over a window
const bellows = (t, t0, t1, n, amp) => t < t0 || t > t1 ? 0 : amp * Math.pow(Math.abs(Math.sin(Math.PI * n * (t - t0) / (t1 - t0))), 0.55) * sst(t0, t0 + 0.02, t) * (1 - sst(t1 - 0.02, t1, t));

// ---------- poses ----------
// joint positions in the figure frame; the pelvis is the origin. Each pose also says how the hands hold.
function pose(kind) {
  const P = { hand: 'relax' };
  const set = o => Object.assign(P, o);
  if (kind === 'seat') {
    // reclined 14 degrees in the seat, hands on the two controllers, heels on the rests
    const U = V(-0.24, 0.97, 0).normalize();
    set({ U, Pel: V(0, 0, 0), hand: 'grip' });
    P.Sh = s => V(0, 0, 0).addScaledVector(U, 0.47).add(V(0, 0, s * 0.235));
    P.El = s => P.Sh(s).add(V(0.11, -0.27, s * 0.085));
    P.Wr = s => P.El(s).add(V(0.27, -0.06, s * 0.01));
    P.Hd = s => V(1, 0.05, 0).normalize();
    P.Hip = s => V(0.02, -0.03, s * 0.115);
    P.Kn = s => V(0.44, 0.07, s * 0.14);
    P.An = s => V(0.6, -0.33, s * 0.14);
    P.Toe = s => V(0.86, -0.37, s * 0.15);
    P.look = V(1, -0.05, 0);
  } else if (kind === 'float') {
    const U = V(0.12, 0.99, 0).normalize();
    set({ U, Pel: V(0, 0, 0), hand: 'relax' });
    P.Sh = s => V(0, 0, 0).addScaledVector(U, 0.47).add(V(0, 0, s * 0.235));
    P.El = s => P.Sh(s).add(s > 0 ? V(0.05, -0.14, 0.2) : V(0.12, -0.05, -0.22));
    P.Wr = s => P.El(s).add(s > 0 ? V(0.1, -0.2, 0.12) : V(0.24, 0.04, -0.08));
    P.Hd = s => s > 0 ? V(0.3, -1, 0.3).normalize() : V(1, 0.2, -0.3).normalize();
    P.Hip = s => V(0.02, -0.03, s * 0.115);
    P.Kn = s => s > 0 ? V(0.3, -0.33, 0.16) : V(0.12, -0.42, -0.15);
    P.An = s => s > 0 ? V(0.12, -0.7, 0.18) : V(-0.1, -0.8, -0.17);
    P.Toe = s => P.An(s).add(s > 0 ? V(0.2, -0.12, 0.01) : V(0.2, -0.04, -0.01));
    P.look = V(1, 0.15, 0.2);
  } else {
    // standing, arms a little away from the body (a pressurised suit holds them there)
    const U = V(0, 1, 0);
    set({ U, Pel: V(0, 0, 0) });
    P.Sh = s => V(0, 0.47, s * 0.235);
    P.El = s => V(-0.02, 0.2, s * 0.31);
    P.Wr = s => V(0.06, -0.04, s * 0.33);
    P.Hd = s => V(0.15, -1, s * 0.05).normalize();
    P.Hip = s => V(0, -0.03, s * 0.115);
    P.Kn = s => V(0.035, -0.47, s * 0.125);
    P.An = s => V(-0.005, -0.9, s * 0.125);
    P.Toe = s => V(0.21, -0.97, s * 0.13);
    P.look = V(1, 0, 0);
  }
  return P;
}

// ---------- parts ----------
function torso(g, P, eva) {
  const m = mats(), U = P.U, Z = V(0, 0, 1), F = U.clone().cross(Z).normalize();   // forward, perpendicular to the spine
  const at = (s, fwd = 0) => V(0, 0, 0).addScaledVector(U, s).addScaledVector(F, fwd);
  // crotch to neck: soft below, the hard upper torso above
  const S = [
    { s: -0.13, w: 0.1, f: 0.09, b: 0.08, n: 2.2, fw: 0.0 }, { s: -0.06, w: 0.165, f: 0.125, b: 0.12, n: 2.5, fw: 0 },
    { s: 0.02, w: 0.19, f: 0.14, b: 0.13, n: 2.6, fw: 0.005 }, { s: 0.13, w: 0.178, f: 0.135, b: 0.125, n: 2.6, fw: 0.01 },
    { s: 0.24, w: 0.2, f: 0.15, b: 0.13, n: 2.8, fw: 0.015 }, { s: 0.35, w: 0.228, f: 0.16, b: 0.135, n: 3, fw: 0.02 },
    { s: 0.45, w: 0.236, f: 0.15, b: 0.13, n: 3.2, fw: 0.01 }, { s: 0.52, w: 0.2, f: 0.12, b: 0.115, n: 2.8, fw: 0 },
    { s: 0.565, w: 0.13, f: 0.1, b: 0.1, n: 2.2, fw: 0 }].map(q => ({ c: at(q.s, q.fw), F, Z, w: q.w, f: q.f, b: q.b, n: q.n, s: q.s }));
  // folds at the waist, a few creases over the belly
  const wob = (u, a) => { const s = lerp(-0.13, 0.565, u); return ridge(s, a, 22, 0.03, 1.3) * sst(-0.02, 0.04, s) * (1 - sst(0.17, 0.22, s)) + ridge(s, a + 1, 9, 0.012, 4.2) * (1 - sst(0.3, 0.4, s)); };
  put(g, loftS(S, { ring: 44, sub: 6, wob }), m.suit);
  // the waist bearing and the brief's band
  hoop(g, at(0.205, 0.012), F, Z, 0.19, 0.142, 0.132, 2.7, 0.011, m.alu);
  // the hard upper torso's front plate, the chest unit with its controls, and the hose connectors on the belly
  const q = frameQ(F, U, Z);
  { const d = put(g, LAB.chamfer(0.05, 0.085, 0.15, 0.012), m.shell); d.position.copy(at(0.3, 0.17)); d.quaternion.copy(q); }
  boxAt(g, at(0.318, 0.196), 0.006, 0.026, 0.06, m.led, q).userData.noInk = true;
  for (const [dy, dz, mm] of [[-0.022, -0.045, m.dark], [-0.022, 0.045, m.dark], [-0.026, 0, m.alu], [0.022, 0.058, m.band]]) cylAt(g, at(0.3 + dy, 0.197).addScaledVector(Z, dz), F, 0.011, 0.011, 0.02, mm, 16);
  for (const [s, dz, mm] of [[0.07, -0.055, m.blue], [0.07, 0.055, m.red]]) {
    const c = at(s, 0.14).addScaledVector(Z, dz); cylAt(g, c, F, 0.02, 0.02, 0.026, m.alu, 20); cylAt(g, c.clone().addScaledVector(F, 0.018), F, 0.016, 0.016, 0.018, mm, 20);
  }
  // straps of the harness the suit is laced into, and the name tag
  if (eva) backpack(g, P, F, U, Z, at);
  else { // the back: a vent port where the ship's air comes in when the hoses are on
    boxAt(g, at(0.3, -0.135), 0.03, 0.18, 0.16, m.suit2, q);
    cylAt(g, at(0.36, -0.15), F.clone().negate(), 0.03, 0.03, 0.02, m.alu);
  }
  return { F, U, Z, at, q };
}
function backpack(g, P, F, U, Z, at) {
  const m = mats(), q = frameQ(F, U, Z);
  const body = put(g, LAB.chamfer(0.2, 0.62, 0.46, 0.045), m.suit); body.position.copy(at(0.24, -0.27)); body.quaternion.copy(q);
  // cloth flaps with tabs, a vent and two handles (the life-support pack: oxygen, fans, water for the cooling garment)
  for (let i = 0; i < 4; i++) for (const dz of [-0.12, 0.12]) boxAt(g, at(0.43 - i * 0.12, -0.375).addScaledVector(Z, dz), 0.01, 0.018, 0.09, m.suit2, q);
  boxAt(g, at(0.02, -0.375), 0.012, 0.06, 0.3, m.suit2, q);
  cylAt(g, at(0.14, -0.38), F, 0.02, 0.02, 0.012, m.dark);
  for (const dz of [-0.2, 0.2]) { const h = put(g, new THREE.TorusGeometry(0.05, 0.009, 8, 20, Math.PI), m.alu); h.position.copy(at(0.56, -0.27).addScaledVector(Z, dz)); h.quaternion.copy(frameQ(F, U, Z)); }
  cylAt(g, at(0.6, -0.33).addScaledVector(Z, 0.18), U, 0.006, 0.006, 0.12, m.dark, 8);
}
function helmet(g, P, T, visor, eva = true) {
  const m = mats(), U = T.U, F = T.F, Z = T.Z;
  const look = P.look.clone().normalize(), Fh = look.clone().addScaledVector(U, -look.dot(U)).normalize(), Uh = U.clone().addScaledVector(look, 0.0).normalize();
  const H = T.at(0.74, 0.015), Uq = Uh.clone().addScaledVector(Fh, -Uh.dot(Fh)).normalize();
  const hg = new THREE.Group(); hg.position.copy(H); hg.quaternion.copy(frameQ(Fh, Uq, new THREE.Vector3().crossVectors(Fh, Uq))); g.add(hg);
  // in the helmet's frame: x forward, y up, z right. Sphere angles: three's phi runs from -x round through +z.
  const R = 0.165, front = Math.PI;                      // phi = pi faces +x
  const S = (r, p0, p1, t0, t1, mm, ws = 48, hs = 32) => put(hg, new THREE.SphereGeometry(r, ws, hs, p0, p1 - p0, t0, t1 - t0), mm);
  // shell: back and crown, brow and chin, leaving the face open for the visors
  S(R, front + 1.12, front - 1.12 + TAU, 0, 2.35, m.shell);
  S(R, front - 1.12, front + 1.12, 0, 0.5, m.shell);
  S(R, front - 1.12, front + 1.12, 2.05, 2.35, m.shell);
  // the visors: an opaque mirrored visor, and the gold sun visor over it outside the ship (raised inside)
  S(R + 0.006, front - 1.18, front + 1.18, 0.45, 2.1, m.vis, 48, 32);
  if (visor === 'gold') S(R + 0.014, front - 1.22, front + 1.22, 0.42, 1.55, m.gold, 48, 24);
  else S(R + 0.012, front - 1.2, front + 1.2, 0.5, 0.74, m.gold, 48, 12);   // raised: a gold strip under the housing
  // the visor housing over the brow, its side pivots, the lamps and the camera
  S(R + 0.008, front - 1.15, front + 1.15, 0.26, 0.66, m.shell, 48, 12); // a band over the brow, clear of the crown
  for (const s of [-1, 1]) {
    const pv = put(hg, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), m.shell); pv.position.set(0.01, 0.0, s * (R + 0.012)); pv.rotation.x = Math.PI / 2;
    if (!eva) continue; // the helmet lamps and camera are spacewalk kit
    const lg = new THREE.Group(); lg.position.set(0.02, 0.06, s * 0.17); hg.add(lg);
    const body = put(lg, new THREE.CapsuleGeometry(0.026, 0.07, 6, 16), m.shell); body.rotation.z = Math.PI / 2;
    const rim = put(lg, new THREE.CylinderGeometry(0.024, 0.024, 0.012, 20), m.dark); rim.rotation.z = Math.PI / 2; rim.position.x = 0.055;
    const ln = put(lg, new THREE.CircleGeometry(0.019, 20), m.lens); ln.rotation.y = Math.PI / 2; ln.position.x = 0.0615;
    if (s > 0) { const cam = put(lg, new THREE.BoxGeometry(0.05, 0.03, 0.03), m.dark); cam.position.set(0.02, 0.045, 0); const cl = put(lg, new THREE.CylinderGeometry(0.01, 0.01, 0.012, 14), m.alu); cl.rotation.z = Math.PI / 2; cl.position.set(0.05, 0.045, 0); }
  }
  // the neck ring: the helmet locks to the suit here
  const nr = ringAt(g, T.at(0.585, 0.01), U, 0.122, 0.02, m.alu); ringAt(g, T.at(0.575, 0.01), U, 0.126, 0.008, m.band);
}
function arm(g, P, s) {
  const m = mats(), Sh = P.Sh(s), El = P.El(s), Wr = P.Wr(s);
  const dA = El.clone().sub(Sh).normalize(), dF = Wr.clone().sub(El).normalize(), L1 = Sh.distanceTo(El), L2 = El.distanceTo(Wr);
  // straight segments joined at the joints, so the cloth never folds through itself; bellows gather either side of the elbow
  const up = (t, a) => lerp(0.079, 0.068, t) * (1 + ridge(t, a, 6, 0.035, s * 2.1 + 1) * (1 - sst(0.62, 0.7, t)) + bellows(t, 0.7, 1.0, 3, 0.1));
  const lo = (t, a) => lerp(0.066, 0.056, t) * (1 + bellows(t, 0.0, 0.28, 2, 0.1) + ridge(t, a, 5, 0.03, s * 3.3) * sst(0.3, 0.36, t));
  put(g, tube([Sh.clone().addScaledVector(dA, -0.05), Sh.clone().addScaledVector(dA, L1 * 0.5), El.clone().addScaledVector(dA, 0.012)], up, { seg: 120, ring: 40 }), m.suit);
  put(g, tube([El.clone().addScaledVector(dF, -0.012), El.clone().addScaledVector(dF, L2 * 0.5), Wr], lo, { seg: 110, ring: 40 }), m.suit);
  put(g, new THREE.SphereGeometry(0.069, 24, 18), m.suit).position.copy(El);
  // the shoulder: a rounded cap over the bearing, then the bearing ring
  put(g, new THREE.SphereGeometry(0.084, 28, 20), m.suit).position.copy(Sh.clone().addScaledVector(dA, 0.012));
  ringAt(g, Sh.clone().addScaledVector(dA, 0.06), dA, 0.081, 0.009, m.alu);
  // the commander's band on the upper arm
  { const r0 = 0.079 * 1.05 + 0.003, b0 = Sh.clone().addScaledVector(dA, L1 * 0.34), b1 = Sh.clone().addScaledVector(dA, L1 * 0.44); put(g, tube([b0, b1.clone().lerp(b0, 0.5), b1], () => r0, { seg: 4, ring: 32 }), m.band); }
  glove(g, Wr, dF, P.Hd(s), s, P.hand);
}
function glove(g, Wr, dF, hd, s, kind) {
  const m = mats();
  // the gauntlet over the wrist bearing
  ringAt(g, Wr.clone().addScaledVector(dF, -0.012), dF, 0.058, 0.011, s > 0 ? m.red : m.blue);
  put(g, tube([Wr.clone().addScaledVector(dF, -0.005), Wr.clone().addScaledVector(dF, 0.05)], t => lerp(0.06, 0.05, t), { seg: 6, ring: 28 }), m.suit2);
  // hand frame: x along the hand, y the back of the hand, z towards the thumb
  const X = dF.clone().lerp(hd, 0.5).normalize(), Y = V(0, 0, s).addScaledVector(X, -X.z * s).normalize();
  const o = Wr.clone().addScaledVector(dF, 0.05), q = frameQ(X, Y, X.clone().cross(Y).normalize());
  const hg = new THREE.Group(); hg.position.copy(o); hg.quaternion.copy(q); g.add(hg);
  const thumbSide = -s;
  // palm and back
  const palm = put(hg, new THREE.SphereGeometry(0.05, 24, 18), m.suit); palm.scale.set(1.0, 0.62, 1.0); palm.position.set(0.04, 0, 0);
  const pad = put(hg, new THREE.SphereGeometry(0.048, 24, 18, 0, TAU, Math.PI * 0.5, Math.PI * 0.5), m.grip); pad.scale.set(1.02, 0.66, 1.02); pad.position.set(0.04, -0.002, 0);
  // fingers: three joints each, curled round a grip or relaxed
  const curl = kind === 'grip' ? [0.95, 1.15, 0.9] : [0.45, 0.55, 0.4];
  const fz = [-0.03, -0.01, 0.01, 0.03].map(z => z * thumbSide), fl = [0.036, 0.04, 0.038, 0.03];
  fz.forEach((z, i) => {
    const p = [V(0.08, 0.005, z)]; let dir = V(1, 0, 0), q2 = p[0].clone();
    for (let k = 0; k < 3; k++) { dir.applyAxisAngle(V(0, 0, 1), -curl[k]); q2 = q2.clone().addScaledVector(dir, fl[i] * (1 - k * 0.15)); p.push(q2); }
    put(hg, tube(p, t => lerp(0.0125, 0.0105, t), { seg: 12, ring: 14, cap1: true }), m.grip);
    put(hg, tube([p[0].clone().add(V(-0.004, 0.003, 0)), p[1].clone().add(V(0, 0.003, 0))], () => 0.0128, { seg: 3, ring: 14 }), m.suit);
  });
  // the thumb
  const tp = [V(0.03, -0.005, 0.042 * thumbSide), V(0.065, -0.02, 0.06 * thumbSide), V(0.09, -0.035, (kind === 'grip' ? 0.035 : 0.06) * thumbSide)];
  put(hg, tube(tp, t => lerp(0.015, 0.012, t), { seg: 10, ring: 14, cap1: true }), m.grip);
}
function leg(g, P, s) {
  const m = mats(), Hip = P.Hip(s), Kn = P.Kn(s), An = P.An(s), Toe = P.Toe(s);
  const dT = Kn.clone().sub(Hip).normalize(), dS = An.clone().sub(Kn).normalize(), L1 = Hip.distanceTo(Kn), L2 = Kn.distanceTo(An);
  const th = (t, a) => lerp(0.104, 0.084, t) * (1 + ridge(t, a, 7, 0.03, s * 1.7 + 2) * (1 - sst(0.66, 0.74, t)) + bellows(t, 0.74, 1.0, 3, 0.09));
  const sh = (t, a) => lerp(0.08, 0.07, t) * (1 + bellows(t, 0.0, 0.22, 2, 0.09) + ridge(t, a, 6, 0.03, s * 2.9) * sst(0.24, 0.3, t));
  put(g, tube([Hip.clone().addScaledVector(dT, -0.07), Hip.clone().addScaledVector(dT, L1 * 0.5), Kn.clone().addScaledVector(dT, 0.012)], th, { seg: 140, ring: 40 }), m.suit);
  put(g, tube([Kn.clone().addScaledVector(dS, -0.012), Kn.clone().addScaledVector(dS, L2 * 0.5), An], sh, { seg: 130, ring: 40 }), m.suit);
  put(g, new THREE.SphereGeometry(0.083, 24, 18), m.suit).position.copy(Kn);
  // thigh bearing, the commander's band, and the boot
  ringAt(g, Hip.clone().addScaledVector(dT, 0.1), dT, 0.103, 0.009, m.alu);
  { const r0 = lerp(0.104, 0.084, 0.5) * 1.05 + 0.003, b0 = Hip.clone().addScaledVector(dT, L1 * 0.46), b1 = Hip.clone().addScaledVector(dT, L1 * 0.56); put(g, tube([b0, b1.clone().lerp(b0, 0.5), b1], () => r0, { seg: 4, ring: 32 }), m.band); }
  boot(g, An, dS, Toe, s);
}
function boot(g, An, dS, Toe, s) {
  const m = mats();
  // the shaft over the lower leg, a ring at the top, the foot, a thick sole
  const top = An.clone().addScaledVector(dS, -0.16);
  put(g, tube([top, An.clone().addScaledVector(dS, -0.04)], (t, a) => 0.074 + 0.004 * Math.sin(t * 18 + a), { seg: 10, ring: 30 }), m.suit2);
  ringAt(g, top, dS, 0.075, 0.009, m.alu);
  const fwd = Toe.clone().sub(An); fwd.addScaledVector(dS, -fwd.dot(dS)); fwd.normalize();
  const up = dS.clone().negate(), Z = up.clone().cross(fwd).normalize(), Zs = fwd.clone().cross(up).normalize();
  const heel = An.clone().addScaledVector(dS, 0.045).addScaledVector(fwd, -0.06);
  const S = [0, 0.08, 0.17, 0.25, 0.3].map((x, i) => ({ c: heel.clone().addScaledVector(fwd, x).addScaledVector(up, [0.02, 0.03, 0.01, -0.005, -0.015][i]), F: up, Z,
    w: [0.05, 0.062, 0.066, 0.058, 0.03][i], f: [0.085, 0.085, 0.068, 0.055, 0.035][i], b: 0.038, n: 2.4 }));
  put(g, loftS(S, { ring: 32, sub: 5 }), m.suit2);
  const sole = put(g, LAB.chamfer(0.33, 0.03, 0.135, 0.008), m.rub); sole.position.copy(heel.clone().addScaledVector(fwd, 0.15).addScaledVector(up, -0.045));
  sole.quaternion.copy(frameQ(fwd, up, Zs));
}
function patches(g, T) {
  // a round mission patch (an orbit round a world) on the left shoulder, a name tag on the chest
  const tex = (draw, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const patch = tex((x, w) => {
    x.fillStyle = '#16202c'; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 4, 0, TAU); x.fill(); x.lineWidth = 14; x.strokeStyle = '#d0552a'; x.stroke();
    x.fillStyle = '#3d6fa8'; x.beginPath(); x.arc(w * 0.5, w * 0.56, w * 0.2, 0, TAU); x.fill();
    x.strokeStyle = '#efe6d2'; x.lineWidth = 7; x.beginPath(); x.ellipse(w / 2, w * 0.52, w * 0.34, w * 0.12, -0.35, 0, TAU); x.stroke();
    x.fillStyle = '#efe6d2'; x.font = '700 34px Jost, sans-serif'; x.textAlign = 'center'; x.fillText('LARK', w / 2, w * 0.22);
  }, 256, 256);
  const pm = new THREE.MeshStandardMaterial({ map: patch, roughness: 0.8, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 });
  const pl = new THREE.Mesh(new THREE.CircleGeometry(0.045, 32), pm); pl.userData.decal = true;
  return pl;
}

// the whole figure; o.pose: seat | stand | float, o.eva: backpack and gold visor down
export function astronaut(g, o = {}) {
  mats();
  const P = pose(o.pose || 'stand'), eva = !!o.eva;
  const T = torso(g, P, eva);
  helmet(g, P, T, o.visor || (eva ? 'gold' : 'up'), eva);
  for (const s of [-1, 1]) { if (!o.noarm) arm(g, P, s); if (!o.noleg) leg(g, P, s); }
  // the mission patch, on the outside of the left upper arm
  const pl = patches(g, T), Sh = P.Sh(-1), El = P.El(-1), d = El.clone().sub(Sh).normalize();
  const c = Sh.clone().addScaledVector(d, 0.07), out = V(0, 0, -1).addScaledVector(d, d.z).normalize();
  pl.position.copy(c).addScaledVector(out, 0.083); pl.lookAt(pl.position.clone().add(out)); g.add(pl);
  return { P, T };
}
PARTS.crew = astronaut;

// a figure on its own, for studio shots: astro@stand | astro@seat | astro@float, add +eva
BUILD.astro = (nm, no, cfg = 'stand') => {
  const g = new THREE.Group(), [p, ...fl] = cfg.split('+');
  astronaut(g, { pose: p, eva: fl.includes('eva'), noarm: fl.includes('noarm'), noleg: fl.includes('noleg'), visor: fl.includes('gold') ? 'gold' : fl.includes('up') ? 'up' : undefined });
  if (fl.includes('dbg')) { g.updateMatrixWorld(true); g.children.forEach((m, i) => { if (!m.isMesh && !m.isGroup) return; const b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3()); if (Math.max(sz.x, sz.y, sz.z) > 0.45) console.error('BIG', i, m.type, m.geometry ? m.geometry.type : 'grp', m.material ? m.material.color.getHexString() : '', sz.toArray().map(v => v.toFixed(2)).join(','), b.min.toArray().map(v => v.toFixed(2)).join(',')); }); }
  g.userData.info = { tips: [], engines: [], pts: {}, hp: {}, navs: [] };
  return g;
};
MODELS.astro = { name: 'Pilot', kind: 'Crew', len: 0.6 };

export { tube, loftS, put, frameQ, cylAt, boxAt, ringAt, hoop, mats, pose };
