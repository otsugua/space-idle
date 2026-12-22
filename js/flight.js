// How the ship flies. Everything outside the ship (the stars, the Sun, the worlds) is one rigid space: when the ship
// turns, all of it turns together; when the ship moves, only what is near slides past. Nothing here draws anything:
// it only says, for a moment of an orbit or a trip, how the sky is turned, where the Sun is and where each world is.
//
// Directions are in the axes of the game's first view: x to the right, y up, z towards us. N is the ship's nose,
// which points at the world it orbits or is heading for.
//
//  in orbit   · the nose follows the world, so the ground passes below and the Sun and the stars wheel slowly round.
//               The orbit is tilted 45 degrees to the sunlight, like the "high beta" orbits of real satellites: the ship
//               never enters the shadow, and the world goes from three quarters lit to a crescent and back. It is
//               slightly oval, closest over the night side (Kepler: closer is faster).
//  leaving    · a burn along the orbit. The world slides beneath the ship and falls behind, while the ship turns
//               to its course.
//  cruising   · the Sun and the stars stand still; the world ahead is a point that grows.
//  arriving   · the ship swings round the world as it is captured, and the swing dies down into the orbit.
//  moons      · the ship orbits the moon. Its planet hangs among the stars and turns with them: it falls behind on the
//               way to the moon, and rises over the moon's edge after the capture, as Earth did for Apollo 8.

const DEG = Math.PI / 180, PI2 = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = u => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mv = (A, v) => A.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const tr = A => [0, 1, 2].map(i => [A[0][i], A[1][i], A[2][i]]);
export const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

// a turn by the angle a round the unit axis n
export function rotAx(n, a) {
  const c = Math.cos(a), s = Math.sin(a), C = 1 - c, [x, y, z] = n;
  return [[c + C * x * x, C * x * y - s * z, C * x * z + s * y], [C * y * x + s * z, c + C * y * y, C * y * z - s * x], [C * z * x - s * y, C * z * y + s * x, c + C * z * z]];
}
// the smallest turn that takes direction a onto direction b (rows)
export function rotTo(a, b) {
  const v = cross(a, b), c = dot(a, b);
  if (c < -0.9999) {
    const ax = unit(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]));
    return [0, 1, 2].map(i => [0, 1, 2].map(j => 2 * ax[i] * ax[j] - (i === j ? 1 : 0)));
  }
  const k = 1 / (1 + c);
  return [[v[0] * v[0] * k + c, v[0] * v[1] * k - v[2], v[0] * v[2] * k + v[1]],
          [v[1] * v[0] * k + v[2], v[1] * v[1] * k + c, v[1] * v[2] * k - v[0]],
          [v[2] * v[0] * k - v[1], v[2] * v[1] * k + v[0], v[2] * v[2] * k + c]];
}
// turns as quaternions, to blend two of them smoothly however far apart
function quatOf(m) {
  const t = m[0][0] + m[1][1] + m[2][2];
  let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [s / 4, (m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s]; }
  else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; q = [(m[2][1] - m[1][2]) / s, s / 4, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s]; }
  else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; q = [(m[0][2] - m[2][0]) / s, (m[0][1] + m[1][0]) / s, s / 4, (m[1][2] + m[2][1]) / s]; }
  else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; q = [(m[1][0] - m[0][1]) / s, (m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, s / 4]; }
  return q;
}
function matOf(q) {
  const [w, x, y, z] = q;
  return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
          [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
          [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
}
export function slerpRot(A, B, e) {
  if (e <= 0) return A; if (e >= 1) return B;
  const a = quatOf(A); let b = quatOf(B);
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  if (d < 0) { b = b.map(x => -x); d = -d; }
  let q;
  if (d > 0.9995) q = a.map((x, i) => lerp(x, b[i], e));
  else { const th = Math.acos(d), s = Math.sin(th); q = a.map((x, i) => (Math.sin((1 - e) * th) * x + Math.sin(e * th) * b[i]) / s); }
  const l = Math.hypot(...q); return matOf(q.map(x => x / l));
}
export const angOf = R => Math.acos(clamp((R[0][0] + R[1][1] + R[2][2] - 1) / 2, -1, 1));
const part = (a, b, e) => mv(slerpRot(I3, rotTo(a, b), e), a);      // from direction a towards b
// the frame whose first axis is a, with b in its first plane (rows)
const frame = (a, b) => { const y = unit(add(b, sc(a, -dot(a, b)))); return [a, y, cross(a, y)]; };

// ---------- the orbits ----------
const ZETA = 45 * DEG;              // the angle between the sunlight and the orbit's axis (env.zeta(id): a world's own)
const ECC = 0.15;                   // how oval the orbit is
const W0 = 0.4 * DEG, W0M = 0.22 * DEG;  // how fast the ship goes round at its farthest: a turn takes about eleven minutes, twenty at a moon
const TA = 11, TB = 12;              // the capture: this long before and after the arrival (seconds)
// which side the sunlight comes from at each planet (its moons share it): 0 from the left, 90 from above
const SIDE = { terra: 45, mercurio: 38, venus: 54, marte: 41, ceres: 50, jupiter: 47, saturno: 40, urano: 52, neptuno: 43, plutao: 48 };
// where on the orbit the ship settles after the capture (degrees; 0 is the day side at its fullest)
const SETTLE = { venus: -38, mercurio: -20 };

// env: N (the nose), parent(id), sys(id), body(id) -> its angular radius from orbit (0: nothing to orbit),
// parentR(moon) -> the planet's angular radius seen from its moon, sky(id) -> the sky's turn at that world, starSky(trip), calm;
// optional, for worlds that bring their own: side(id), zeta(id), settle(id), rise(id) (degrees), moons(id) -> [{ id, psi, lift, r }] seen from the world
export function axis(env, id) {
  const er = unit(cross(env.N, [0, 1, 0])), eu = cross(er, env.N), k = (id === 'up' ? 90 : (env.side && env.side(id)) || SIDE[env.sys(id)] || 45) * DEG;
  return unit(add(sc(er, -Math.cos(k)), sc(eu, Math.sin(k))));
}
const sizeAt = th => (1 - ECC * Math.cos(th)) / (1 - ECC);          // how much larger the world looks than on the day side
const zeta = (env, id) => { const z = env.zeta && env.zeta(id); return z ? z * DEG : ZETA; };
const sunAt = (env, id, n, th) => id === 'sol' ? env.N : mv(rotAx(n, -th), add(sc(n, Math.cos(zeta(env, id))), sc(env.N, -Math.sin(zeta(env, id)))));
const FARSUN = unit([-0.8, 0.3, 0.5]);                              // where there is no world to orbit
const TILT = 5 * DEG;                                               // the planet passes a little off the moon's middle
const parentAt = (env, n, psi) => add(sc(mv(rotAx(n, -psi), env.N), Math.cos(TILT)), sc(n, Math.sin(TILT)));
const settle = (env, id) => { const s = env.settle && env.settle(id); return (s != null ? s : SETTLE[id] != null ? SETTLE[id] : -12) * DEG; };
// a small moon seen from the world it circles: psi degrees ahead of the nose when the ship settles, lift degrees above its orbit
const moonAt = (env, id, n, m, th) => add(sc(mv(rotAx(n, -(m.psi * DEG + th - settle(env, id))), env.N), Math.cos(m.lift * DEG)), sc(n, Math.sin(m.lift * DEG)));
const moonsOf = (env, id) => (env.moons && env.moons(id)) || [];
// the planet is just rising over the moon's edge as the ship settles
const psi0Of = (env, id) => {
  const r = env.rise && env.rise(id);                               // or where a world says: degrees ahead of the nose
  return (r != null ? r * DEG : env.body(id) + 0.35 * env.parentR(id) - 0.5 * DEG) - settle(env, id);
};

// the ship's place in its orbit: th the angle along it, K0 the sky's turn at th = 0
export function homeNav(env, id) {
  const has = env.body(id) > 0, nav = { id, th: has ? settle(env, id) : 0, K0: env.sky(id), age: 99, a: 0 };
  if (env.parent(id)) { nav.psi0 = psi0Of(env, id); nav.Qp0 = I3; }
  return nav;
}
export function stepNav(nav, env, dt) {
  nav.age += dt;
  if (env.body(nav.id) > 0) nav.th += (env.parent(nav.id) ? W0M : W0) * sizeAt(nav.th) ** 2 * (nav.a ? smooth((nav.age - TB * 0.4) / 14) : 1) * dt;
  else nav.th += 0.06 * DEG * dt;                                   // no world here: the ship only drifts round, slowly
}
export function orbitState(nav, env) {
  const id = nav.id, has = env.body(id) > 0;
  const th = nav.th - (nav.a ? nav.a * (1 - smooth((nav.age + nav.ta) / (nav.ta + TB))) : 0);
  const n = axis(env, has || id === 'heliopausa' ? id : 'up'), G = rotAx(n, -th), out = { th, n, K: mul(G, nav.K0), bodies: [] };
  out.L = has ? sunAt(env, id, n, th) : mv(G, FARSUN);
  if (!has) return out;
  const s = sizeAt(th), r = 1 / Math.sin(env.body(id));
  if (nav.psi0 != null) out.bodies.push({ id: env.parent(id), u: parentAt(env, n, nav.psi0 + th), r: 1 / Math.sin(env.parentR(id)), Q: mul(G, nav.Qp0), z: 0 });
  for (const m of moonsOf(env, id)) out.bodies.push({ id: m.id, u: moonAt(env, id, n, m, th), r: m.r, Q: G, z: 0 });
  out.bodies.push({ id, u: env.N, r: r / s, Q: G, z: 1 });
  return fin(out);
}
const fin = o => { o.bodies.forEach(b => { b.rho = Math.asin(clamp(1 / b.r, 0, 0.94)); }); o.bodies = o.bodies.filter(b => b.rho > 0.0006); return o; };

// ---------- the trips ----------
const rnd4 = x => Math.round(x * 1e4) / 1e4, pack = a => a && a.flat().map(rnd4);
const un9 = a => { const x = unit([a[0], a[1], a[2]]), y0 = [a[3], a[4], a[5]], y = unit(add(y0, sc(x, -dot(x, y0)))); return [x, y, cross(x, y)]; };
// what a trip keeps of the moment it left, so that it can be picked up again after closing the game
export function leaveFrom(nav, env) {
  const o = orbitState(nav, env), b = o.bodies.find(q => q.id === nav.id), p = o.bodies.find(q => q.id !== nav.id);
  return { K: pack(o.K), L: pack(o.L), th: rnd4(o.th % PI2), r: b ? rnd4(b.r) : 0, Q: b && pack(b.Q), up: p && pack(p.u), rp: p && rnd4(p.r), Qp: p && pack(p.Q) };
}
const plans = new WeakMap();
function planOf(trip, env) {
  const hit = plans.get(trip); if (hit && hit.key === env.key) return hit;
  const A = trip.from, B = trip.to, T = trip.dur / 1000, N = env.N, star = !!trip.star;
  const d = trip.nv || leaveFrom(homeNav(env, A), env);
  const hasA = env.body(A) > 0, hasB = env.body(B) > 0, PA = env.parent(A), PB = env.parent(B);
  const same = !star && hasA && hasB && env.sys(A) === env.sys(B), toP = same && PA === B, fromP = same && PB === A;
  const nA = axis(env, hasA ? A : 'up'), nB = axis(env, hasB || B === 'heliopausa' ? B : 'up');
  const Kd = un9(d.K), Ld = unit(d.L), Qd = d.Q ? un9(d.Q) : I3, up = d.up && unit(d.up), Qpd = d.Qp ? un9(d.Qp) : I3;
  // where on its orbit the ship comes in, and where it settles: the swing between the two is the capture
  let ths = hasB ? settle(env, B) : 0, thc = ths;
  if (toP) {   // the planet is already in the sky, at a known angle from the Sun: come in where that angle is right
    thc = -Math.acos(clamp(-dot(up, Ld) / Math.sin(ZETA), -1, 1));
    if (ths < thc + 12 * DEG) ths = thc + (env.calm ? 0 : 12 * DEG);
    if (env.calm) ths = thc;
  } else if (hasB && B !== 'sol' && !env.calm) {
    const [lo, hi] = PB ? [ths - 130 * DEG, ths - 100 * DEG] : [ths - 110 * DEG, ths - 35 * DEG], m = (lo + hi) / 2;
    const x = hasA && A !== 'sol' ? d.th + PI2 * Math.round((m - d.th) / PI2) : m;
    thc = clamp(x, lo, hi);                                         // as near as it can be to where the ship is now: less to turn
  }
  const Lc = hasB ? sunAt(env, B, nB, thc) : FARSUN;
  // the ship's turn to its course
  let D;
  if (star) D = mul(env.starSky(trip), tr(Kd));                     // the star it is heading for, dead ahead
  else if (toP) D = mul(tr(frame(N, Lc)), frame(up, Ld));
  else D = rotTo(Ld, Lc);
  const aD = angOf(D), Td = clamp(7 + aD * 4.6, 7, Math.max(7, Math.min(20, T * 0.45)));
  const ta = Math.min(TA, T * 0.27);
  // on the long way to another planet the ship also rolls, slowly, until that planet's own stretch of sky is behind it
  let E = I3;
  const Kc = mul(D, Kd);
  if (hasB && !same && !star) {
    const W = mul(mul(rotAx(nB, -thc), env.sky(B)), tr(Kc)), a = angOf(W);
    E = slerpRot(I3, W, Math.min(1, 0.55 * DEG * Math.max(0, T - ta - Td * 0.5) / Math.max(a, 1e-6)));
  }
  const res = rotTo(mv(D, Ld), Lc);
  const p = { key: env.key, res, A, B, T, star, d, hasA, hasB, PA, PB, same, toP, fromP, nA, nB, Kd, Ld, Qd, up, Qpd, ths, thc, Lc, D, Td, ta, E };
  if (PB) { p.psi0 = psi0Of(env, B); p.psiC = p.psi0 + thc; p.rpB = 1 / Math.sin(env.parentR(B)); }
  if (up && !same) { const e = mv(D, up), q = add(e, sc(N, -dot(e, N))); if (len(q) > 0.35) p.wP = unit(q); }   // it falls away on the side where it already is
  plans.set(trip, p); return p;
}
// a world left behind: it starts at the direction u, r radii away, slides beneath the ship (towards w) and falls behind
function leaving(N, w, u, r, el, tx, star) {
  const k = el / tx, x = k * k * (star ? 1 + (el / 12) ** 3 : 1);
  const v = add(add(sc(u, r), sc(N, -r * x)), sc(w, Math.max(0.8 * r, 1.5) * smooth(k)));
  return { u: unit(v), r: len(v) };
}
// a world ahead, rem seconds before the ship is there: how many times farther than its orbit
const ahead = (rem, T) => { const x = rem / 5; return 1 + x * x / (1 + x) + 78 * (rem / T) ** 3; };

export function tripState(trip, env, el) {
  const p = planOf(trip, env), { T, Td, ta, A, B } = p, N = env.N;
  el = clamp(el, 0, T);
  const rem = T - el, calm = env.calm;
  const turn = smooth(el / Td), D = slerpRot(I3, p.D, turn), cr = smooth(el / Math.max(1, T - ta));
  const roll = slerpRot(I3, p.E, easeLin((el - Td * 0.5) / Math.max(1, T - ta - Td * 0.5)));
  const sw = smooth((el - (T - ta)) / (ta + TB)), th = p.thc + (p.ths - p.thc) * sw, G = p.hasB ? rotAx(p.nB, -(th - p.thc)) : I3;
  const out = { th, n: p.nB, bodies: [], el, rem };
  const wA = cross(p.nA, N);
  out.K = mul(G, mul(roll, mul(D, p.Kd)));
  // the Sun turns with the stars; res is the little that is left over at the end of the turn (between stars: the next sun)
  out.L = mv(G, p.star ? part(p.Ld, p.Lc, cr) : mv(slerpRot(I3, p.res, p.toP ? cr : turn), mv(D, p.Ld)));
  // the world left behind
  if (p.hasA && !p.fromP) {
    if (A === 'sol') out.bodies.push({ id: A, u: out.L, r: p.d.r * (1 + (el / 5) ** 2), Q: mul(D, p.Qd), z: 1 });
    else if (calm) { const f = 1 - smooth(el / 2.5); if (f > 0) out.bodies.push({ id: A, u: N, r: p.d.r, Q: p.Qd, z: 3, fade: f }); }
    else out.bodies.push({ id: A, ...leaving(N, wA, N, p.d.r, el, p.star ? 7 : 8.5, p.star), Q: mul(D, p.Qd), z: 3 });
  }
  if (p.hasA && !calm) for (const m of moonsOf(env, A)) out.bodies.push({ id: m.id, ...leaving(N, wA, mv(D, moonAt(env, A, p.nA, m, p.d.th)), m.r, el, 8, false), Q: mul(D, p.Qd), z: 2 });
  // the planet of the moon left behind
  if (p.PA && p.up && !p.toP && !p.same) {
    if (calm) { const f = 1 - smooth(el / 2.5); if (f > 0) out.bodies.push({ id: p.PA, u: p.up, r: p.d.rp, Q: p.Qpd, z: 2, fade: f }); }
    else out.bodies.push({ id: p.PA, ...leaving(N, p.wP || wA, mv(D, p.up), p.d.rp, el, 8, false), Q: mul(D, p.Qpd), z: 2 });
  }
  if (!p.hasB) return fin(out);
  const far = p.star ? Math.min(T, 70) : T, s = sizeAt(th), rB = 1 / Math.sin(env.body(B));
  // the world ahead
  if (p.toP) {
    const Q1 = rotAx(p.nB, -p.thc);
    out.bodies.push({ id: B, u: unit(part(mv(D, p.up), N, cr)), r: Math.exp(lerp(Math.log(p.d.rp), Math.log(rB / s), smooth(el / T))), Q: mul(G, slerpRot(mul(D, p.Qpd), Q1, cr)), z: 1 });
  } else if (rem < far) {
    out.bodies.push({ id: B, u: B === 'sol' ? out.L : N, r: rB / s * ahead(rem, far), Q: rotAx(p.nB, -th), z: 1 });
  }
  for (const m of moonsOf(env, B)) {
    const h = (Math.max(0, rem - ta) / Math.min(20, T / 9)) ** 2, v = add(sc(moonAt(env, B, p.nB, m, th), m.r), sc(N, m.r * h));
    out.bodies.push({ id: m.id, u: unit(v), r: len(v), Q: rotAx(p.nB, -th), z: 0 });
  }
  // its planet, when it is a moon
  if (p.PB) {
    const uc = mv(G, parentAt(env, p.nB, p.psiC));
    if (p.fromP) {
      // the planet left behind stays in the sky: it slides beneath the ship, falls behind and shrinks to its size from the moon
      const Tl = Math.min(12, T * 0.4), psi = p.psiC * smooth(el / Tl), k = smooth((el - 1.5) / Math.max(4, T - ta - 1.5)), kt = smooth(el / Tl);
      const dip = calm ? 0 : 0.15 * Math.sin(Math.PI * clamp(el / Tl, 0, 1)) ** 2;
      const u = add(sc(mv(rotAx(p.nB, -psi), N), Math.cos(TILT * kt)), sc(p.nB, Math.sin(TILT * kt)));
      out.bodies.push({ id: p.PB, u: mv(G, u), r: Math.exp(lerp(Math.log(p.d.r), Math.log(p.rpB), k)) * (1 - dip), Q: mul(G, mul(D, p.Qd)), z: el < T * 0.5 ? 2 : 0 });
    } else if (p.same) {
      const k = smooth((el - T * 0.08) / (T * 0.7));
      out.bodies.push({ id: p.PB, u: mv(G, unit(part(mv(D, p.up), parentAt(env, p.nB, p.psiC), k))), r: Math.exp(lerp(Math.log(p.d.rp), Math.log(p.rpB), k)), Q: mul(G, mul(D, p.Qpd)), z: 0 });
    } else {
      // coming from another planet: the ship flies past the planet on its way in to the moon
      const h = (Math.max(0, rem - ta) / Math.min(20, T / 9)) ** 2, v = add(sc(parentAt(env, p.nB, p.psiC), p.rpB), sc(N, p.rpB * h));
      out.bodies.push({ id: p.PB, u: h > 0 ? unit(v) : uc, r: len(v), Q: rotAx(p.nB, -th), z: 0 });
    }
  }
  out.bodies.sort((a, b) => a.z - b.z);
  return fin(out);
}
// steady in the middle, gentle at both ends
function easeLin(u) { u = clamp(u, 0, 1); const a = 0.15, k = 1 / (1 - a); return u < a ? k * u * u / (2 * a) : u > 1 - a ? 1 - k * (1 - u) * (1 - u) / (2 * a) : k * (u - a / 2); }

// the orbit a trip ends in, carrying on from its last moment
export function arriveNav(trip, env) {
  const p = planOf(trip, env), B = p.B, Kc = mul(p.E, mul(p.D, p.Kd));
  const nav = { id: B, th: p.ths, age: 0, a: p.ths - p.thc, ta: p.ta, K0: p.hasB ? mul(rotAx(p.nB, p.thc), Kc) : Kc };
  if (p.PB) {
    nav.psi0 = p.psi0;
    nav.Qp0 = p.fromP ? mul(rotAx(p.nB, p.thc), mul(p.D, p.Qd)) : p.same ? mul(rotAx(p.nB, p.thc), mul(p.D, p.Qpd)) : I3;
  }
  return nav;
}
