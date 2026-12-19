// Volume II: the journey to the stars.
// Distances come from each star's real position in the sky (right ascension, declination and distance),
// so the legs between stars are true too. Times come from special relativity:
//   speed of light c = 1 light-year per year, 1 g = 1.0323 light-years per year².
// A ship that accelerates for half the way and brakes for the other half takes
//   tau = (2c/a)·acosh(1 + a·d/2c²) by its own clock, and t = (2c/a)·sinh(a·tau/2c) by Earth's.
import { BODIES } from './data.js';

export const G_LY = 1.0323;          // 1 g, in light-years per year²
export const AGE_MAX = 120;         // the oldest person on record, Jeanne Calment, lived to 122

const rad = d => d * Math.PI / 180;
export function starXYZ(id) {
  const b = BODIES[id];
  if (!b || !b.v2) return [0, 0, 0];  // the Sun, and the heliopause around it
  const ra = rad((b.ra[0] + b.ra[1] / 60 + b.ra[2] / 3600) * 15);
  const s = b.dec[0] < 0 || Object.is(b.dec[0], -0) ? -1 : 1;
  const dec = rad(s * (Math.abs(b.dec[0]) + b.dec[1] / 60 + b.dec[2] / 3600));
  return [b.ly * Math.cos(dec) * Math.cos(ra), b.ly * Math.cos(dec) * Math.sin(ra), b.ly * Math.sin(dec)];
}
export const lyBetween = (a, b) => { const p = starXYZ(a), q = starXYZ(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

// How each engine crosses interstellar space.
//  Fusion: a slow push (about 0.03 g, as Project Daedalus) up to a cruise speed, then the same to brake.
//  Antimatter: 1 g, but it stops speeding up at 90% of light speed. Photon rocket: 1 g all the way.
export function drive(lvEng) {
  if (lvEng >= 20) return { kind: 'g', a: G_LY, cap: 0, name: 'photon rocket' };
  if (lvEng >= 19) return { kind: 'g', a: G_LY, cap: 0.9, name: 'antimatter engine' };
  if (lvEng >= 18) return { kind: 'f', a: 0.031, cap: 0.12, name: 'Daedalus at full power' };
  if (lvEng >= 17) return { kind: 'f', a: 0.031, cap: 0.07, name: 'Daedalus pulse engine' };
  if (lvEng >= 16) return { kind: 'f', a: 0.031, cap: 0.033, name: 'fusion drive' };
  return null;
}

// A trip of d light-years: by the ship's clock (tau) and by Earth's (te), in years, and the shape of it
export function profile(dv, d) {
  if (dv.kind === 'f') {
    // slow enough that relativity changes little: still worked out properly
    const b = dv.cap, g = 1 / Math.sqrt(1 - b * b), tA = b / dv.a, xA = b * tA / 2;
    const xa = Math.min(xA, d / 2), tAe = Math.sqrt(2 * xa / dv.a), bm = Math.min(b, dv.a * tAe);
    const gm = 1 / Math.sqrt(1 - bm * bm), tc = (d - 2 * xa) / bm;
    const te = 2 * tAe + tc;
    return { kind: 'f', d, a: dv.a, bmax: bm, tA: tAe / gm, tC: tc / gm, tau: 2 * tAe / gm + tc / gm, te };
  }
  const a = dv.a;
  let rap = Math.acosh(1 + a * d / 2);             // rapidity reached at the half-way point
  if (dv.cap && Math.tanh(rap) > dv.cap) rap = Math.atanh(dv.cap);
  const bm = Math.tanh(rap), gm = Math.cosh(rap), xA = (gm - 1) / a, tA = rap / a;
  const tc = Math.max(0, d - 2 * xA) / bm;          // coasting, by Earth's clock
  return { kind: 'g', d, a, bmax: bm, tA, tC: tc / gm, tau: 2 * tA + tc / gm, te: 2 * Math.sinh(rap) / a + tc };
}

// Speed (fraction of c) and Earth time elapsed (years) at a fraction p of the ship's own time
export function stateAt(pr, p) {
  const tau = clamp01(p) * pr.tau, { tA, tC } = pr;
  const gm = 1 / Math.sqrt(1 - pr.bmax * pr.bmax);
  const acc = s => pr.kind === 'g'
    ? { b: Math.tanh(pr.a * s), e: Math.sinh(pr.a * s) / pr.a }
    : { b: Math.min(pr.bmax, pr.a * s * gm), e: s * gm };
  if (tau <= tA) return acc(tau);
  const eA = acc(tA).e;
  if (tau <= tA + tC) return { b: pr.bmax, e: eA + (tau - tA) * gm };
  const r = acc(Math.max(0, pr.tau - tau));
  return { b: r.b, e: pr.te - r.e };
}
const clamp01 = x => Math.max(0, Math.min(1, x));
// How far the ship has gone (light-years) at a fraction p of its own time: speeding up, coasting, braking
export function distAt(pr, p) {
  const tau = clamp01(p) * pr.tau, { tA, tC } = pr;
  const gm = 1 / Math.sqrt(1 - pr.bmax * pr.bmax);
  const x = s => pr.kind === 'g' ? (Math.cosh(pr.a * s) - 1) / pr.a : pr.a * (s * gm) * (s * gm) / 2;
  if (tau <= tA) return x(tau);
  const xA = x(tA);
  if (tau <= tA + tC) return xA + pr.bmax * (tau - tA) * gm;
  return Math.max(0, pr.d - x(Math.max(0, pr.tau - tau)));
}

// the colour of a star's light, from its temperature
export function kelvin(k) {
  const t = k / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
  g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -0.0755);
  b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305;
  const c = [r, g, b].map(x => Math.min(255, Math.max(0, x)) / 255), m = Math.max(...c);
  return c.map(x => x / m);
}

// A year far in the future: dates while they fit, then just the year
export function fYear(launchMs, earthDays) {
  const y = 1970 + (launchMs / 864e5 + earthDays) / 365.2425;
  if (y < 9000) return new Date(launchMs + earthDays * 864e5).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }).replace('.', '');
  if (y < 1e6) return 'AD ' + (Math.round(y / 100) * 100).toLocaleString('en-GB');
  return 'AD ' + (y / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ' million';
}
export const fYears = y => y < 2 ? Math.round(y * 12) + ' months' : y < 100 ? (Math.round(y * 10) / 10).toLocaleString('en-GB') + ' years'
  : y < 1e6 ? Math.round(y).toLocaleString('en-GB') + ' years' : (y / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ' million years';
export const fLy = d => d < 100 ? (Math.round(d * 100) / 100).toLocaleString('en-GB') + ' light-years'
  : d < 1e6 ? Math.round(d).toLocaleString('en-GB') + ' light-years' : (d / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ' million light-years';
