// Foreground in the 70s print style: dust, asteroids, tethers and sparks, drawn in CSS pixels
// on a full-resolution canvas that sits on top of the planets.
import { rng } from './kit.js';

export let INK = '#15110e', CREAM = '#f2e8d3', VERM = '#d9532b', DRED = '#8e2a1a', SLATE = '#7c8a9c', OCHRE = '#c9a24a', NAVY = '#33507a';
// the interface style recolours the marks drawn over the view (brackets, tethers, labels); no palette: the print colours
const PRINT = { INK, CREAM, VERM, DRED, SLATE, OCHRE, NAVY };
export function setPal(p) {
  const q = p ? { INK: p.ink, CREAM: p.cream, VERM: p.verm, DRED: p.dred, SLATE: p.slate, OCHRE: p.ochre, NAVY: p.navy } : PRINT;
  ({ INK, CREAM, VERM, DRED, SLATE, OCHRE, NAVY } = q);
}
let cv = null, ctx = null, W = 1, H = 1, dpr = 1;

export function initFG(c) { cv = c; ctx = c.getContext('2d'); }
export function resizeFG(w, h, d) {
  W = w; H = h; dpr = d;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
}
export function clear() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H); }
export const getCtx = () => ctx;
// draw into another canvas for a while (catalogue tiles); call with no argument to switch back
let main = null;
export function useCtx(c) { if (c) { if (!main) main = ctx; ctx = c; } else if (main) { ctx = main; main = null; } }

// How each kind of object looks: dark bodies get light hatching on their sunlit side,
// pale ones get ink hatching on their shadow side.
export const LOOKS = {
  debris: { body: SLATE, n: 6, jag: 0.55, squash: 0.7 },
  C: { body: '#4c3a30' },
  B: { body: '#3e4a5c' },
  S: { body: '#a67d55', pale: 1 },
  Q: { body: '#c09a74', pale: 1 },
  M: { body: '#8f9bab', pale: 1, glint: 1 },
  V: { body: '#4c5c74', jag: 0.5 },
  E: { body: '#d8d0c0', pale: 1 },
  D: { body: '#5a2a20' },
  P: { body: '#3a3230' },
  A: { body: '#6a8a50', pale: 1 },
  K: { body: '#806a5a' },
  L: { body: '#8a7060', pale: 1, spots: 1 },
  R: { body: '#a06048', pale: 1 },
  O: { body: '#9a8a70', pale: 1 },
  comet: { body: '#3b3a42' },
  ice: { body: '#cfd8dc', pale: 1 },
  kbo: { body: DRED },
  rubble: { body: '#5a4c42' },
  fg: { body: '#2b1e18' }
};

function shape(o) {
  if (o.pts) return o.pts;
  const L = LOOKS[o.type] || LOOKS.C, R = rng(o.seed), n = L.n || 13, jag = L.jag || 0.38;
  o.pts = [];
  for (let i = 0; i < n; i++) o.pts.push([i / n * Math.PI * 2 + R() * (L.n ? 0.5 : 0.25), 0.72 + R() * jag]);
  o.squash = L.squash || (0.8 + R() * 0.15);
  return o.pts;
}
function trace(o, x, y, r) {
  const pts = shape(o), n = pts.length, rot = o.rot || 0, sq = o.squash;
  const P = pts.map(([a, k]) => { const c = Math.cos(a + rot), s = Math.sin(a + rot); return [x + c * r * k, y + s * r * k * sq]; });
  ctx.beginPath();
  if (LOOKS[o.type] && LOOKS[o.type].n) { P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); return; }
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (i === 0) { const z = P[n - 1]; ctx.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); }
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

// o: {x, y, r, type, seed, rot, alpha, scale, tail}; lx, ly: unit vector toward the Sun
export function drawRock(o, lx, ly) {
  const L = LOOKS[o.type] || LOOKS.C, r = o.r * (o.scale == null ? 1 : o.scale), x = o.x, y = o.y;
  if (r < 0.6) return;
  const A = o.alpha == null ? 1 : o.alpha;
  if (o.tail > 0) {
    // the tail points away from the Sun
    ctx.strokeStyle = CREAM; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const len = r * (5 + i * 2.2) * o.tail, off = (i - 1.5) * r * 0.28;
      ctx.globalAlpha = A * (0.55 - i * 0.1);
      ctx.lineWidth = Math.max(0.8, r * (0.5 - i * 0.09));
      ctx.beginPath(); ctx.moveTo(x - ly * off, y + lx * off); ctx.lineTo(x - lx * len - ly * off * 1.8, y - ly * len + lx * off * 1.8); ctx.stroke();
    }
  }
  ctx.globalAlpha = A;
  trace(o, x, y, r); ctx.fillStyle = L.body; ctx.fill();
  if (r > 2.2) {
    ctx.save(); trace(o, x, y, r); ctx.clip();
    // crescent: the lit side for dark bodies, the shadow side for pale ones
    const s = L.pale ? 1 : -1, cx = x + s * lx * r * 0.62, cy = y + s * ly * r * 0.62;
    ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, 7); ctx.moveTo(cx + r * 0.98, cy); ctx.arc(cx, cy, r * 0.98, 0, Math.PI * 2); ctx.clip('evenodd');
    ctx.strokeStyle = L.pale ? INK : CREAM;
    const ang = Math.atan2(ly, lx) + Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    const sp = Math.max(2.2, Math.min(3.4, r * 0.13)), lw = r > 40 ? 1.1 : 0.9;
    for (let d = -r * 1.3; d < r * 1.3; d += sp) {
      const k = L.pale ? Math.max(0, (d / r) * 0.5 + 0.5) : Math.max(0, -(d / r) * 0.5 + 0.5);
      ctx.lineWidth = lw * (0.45 + 0.9 * k);
      const x0 = x + (-sa) * d, y0 = y + ca * d;
      ctx.beginPath(); ctx.moveTo(x0 - ca * r * 2, y0 - sa * r * 2); ctx.lineTo(x0 + ca * r * 2, y0 + sa * r * 2); ctx.stroke();
    }
    ctx.restore();
    if (L.spots && r > 6) { const R = rng(o.seed + 7); ctx.fillStyle = CREAM; ctx.globalAlpha = A * 0.8; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (R() - 0.5) * r, y + (R() - 0.5) * r * 0.7, r * 0.08, 0, 7); ctx.fill(); } }
    if (L.glint && r > 5) { ctx.globalAlpha = A; sparkle(x + lx * r * 0.35, y + ly * r * 0.35, Math.max(3, r * 0.45)); }
  }
  ctx.globalAlpha = 1;
}
export function sparkle(x, y, s, col) {
  ctx.fillStyle = col || CREAM; ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s * 0.7, y); ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s * 0.7, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill();
}
// thin rings around the object being reeled in
export function drawRing(x, y, r, a) {
  ctx.strokeStyle = CREAM; ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.8 * a; ctx.beginPath(); ctx.arc(x, y, r + 8, 0, 7); ctx.stroke();
  ctx.globalAlpha = 0.35 * a; ctx.beginPath(); ctx.arc(x, y, r + 16, 0, 7); ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawDust(list) {
  ctx.fillStyle = CREAM; ctx.strokeStyle = CREAM;
  for (const d of list) {
    ctx.globalAlpha = d.a;
    const s = d.z > 1 ? 2 : 1.2;
    if (d.streak > 0.2) { ctx.lineWidth = s; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.streak * 14 * d.z, d.y); ctx.stroke(); }
    else ctx.fillRect(d.x, d.y, s, s);
  }
  ctx.globalAlpha = 1;
}

// tether with a harpoon, from (x0, y0) to (x1, y1)
export function drawTether(x0, y0, x1, y1, auto, sag) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + (sag == null ? 8 : sag);
  ctx.strokeStyle = CREAM; ctx.lineWidth = 1.3; ctx.globalAlpha = auto ? 0.75 : 1;
  if (auto) ctx.setLineDash([5, 3]);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(y1 - my, x1 - mx);
  ctx.fillStyle = VERM; ctx.beginPath();
  ctx.moveTo(x1 + Math.cos(a) * 7, y1 + Math.sin(a) * 7); ctx.lineTo(x1 + Math.cos(a + 2.5) * 6, y1 + Math.sin(a + 2.5) * 6); ctx.lineTo(x1 + Math.cos(a - 2.5) * 6, y1 + Math.sin(a - 2.5) * 6);
  ctx.fill(); ctx.globalAlpha = 1;
}

export function drawParticles(list) {
  for (const p of list) {
    const k = p.t / p.life; if (k < 0) continue;
    if (p.to) {
      // cargo on its way to a counter: a bead of light with a short tail
      const a = Math.min(1, k * 8) * Math.min(1, (1 - k) * 9 + 0.35); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = ctx.fillStyle = p.col; ctx.lineCap = 'round';
      if (p.tail) { ctx.globalAlpha = 0.28 * a; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(p.tail[1][0], p.tail[1][1]); ctx.quadraticCurveTo(p.tail[0][0], p.tail[0][1], p.x, p.y); ctx.stroke(); }
      ctx.globalAlpha = 0.22 * a; ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 0.95 * a; ctx.beginPath(); ctx.arc(p.x, p.y, 1.9, 0, 6.2832); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; continue;
    }
    ctx.globalAlpha = Math.max(0, 1 - k * k);
    ctx.fillStyle = p.col;
    ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
  }
  ctx.globalAlpha = 1;
}

// corner brackets around a box
export function brackets(x0, y0, x1, y1, a, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = lw || 2; ctx.beginPath();
  for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    ctx.moveTo(x + sx * a, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * a);
  }
  ctx.stroke();
}
// a line with a dot at its anchor (hangar callouts)
export function callout(x0, y0, x1, y1, sel) {
  ctx.strokeStyle = sel ? VERM : CREAM; ctx.lineWidth = sel ? 1.8 : 1.1;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.fillStyle = sel ? VERM : CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x0, y0, 3.5, 0, 7); ctx.fill(); ctx.stroke();
}

// a rubble pile: a loose cluster of small boulders
export function drawRubble(o, lx, ly) {
  if (!o.bits) { const R = rng(o.seed); o.bits = []; for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 0.62; o.bits.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8, k: 0.26 + R() * 0.2, seed: o.seed + i * 13 }); } }
  const r = o.r * (o.scale == null ? 1 : o.scale), c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  for (const b of o.bits) drawRock({ type: 'rubble', seed: b.seed, x: o.x + (b.dx * c - b.dy * s) * r, y: o.y + (b.dx * s + b.dy * c) * r, r: r * b.k, rot: o.rot, alpha: o.alpha }, lx, ly);
}
// aiming mark where the player tapped
export function reticle(x, y, a, s) {
  ctx.globalAlpha = a; ctx.strokeStyle = VERM; ctx.lineWidth = 1.6; s = s || 14;
  ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.stroke();
  ctx.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * s * 0.55, y + dy * s * 0.55); ctx.lineTo(x + dx * s * 1.45, y + dy * s * 1.45); } ctx.stroke();
  ctx.globalAlpha = 1;
}
// tension of a heavy tether: an arc that goes slate, ochre, vermilion
export function gauge(x, y, r, t, prog) {
  ctx.lineCap = 'butt';
  ctx.globalAlpha = 0.35; ctx.strokeStyle = CREAM; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.globalAlpha = 1; ctx.strokeStyle = t > 0.75 ? VERM : t > 0.45 ? OCHRE : SLATE; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, t)); ctx.stroke();
  if (prog != null) { ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 6, Math.PI * 0.5 - Math.PI * 0.24 * prog, Math.PI * 0.5 + Math.PI * 0.24 * prog); ctx.stroke(); }
}
// dashed viewfinder corners for objects you photograph
export function finder(x, y, r, a, col) {
  ctx.globalAlpha = a; ctx.setLineDash([3, 3]);
  brackets(x - r, y - r, x + r, y + r, Math.max(6, r * 0.35), col || CREAM, 1.3);
  ctx.setLineDash([]); ctx.globalAlpha = 1;
}
// draw a cached canvas centred at x, y (sprites made at device pixels)
export function blit(cv, x, y, half, a) {
  ctx.globalAlpha = a == null ? 1 : a; ctx.drawImage(cv, x - half, y - half, half * 2, half * 2); ctx.globalAlpha = 1;
}
export function flash(a) { ctx.globalAlpha = a; ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }

// motion blur behind a fast stone: (ux, uy) points back along its path
export function streak(x, y, ux, uy, len, w, a) {
  const g = ctx.createLinearGradient(x, y, x + ux * len, y + uy * len);
  g.addColorStop(0, 'rgba(242,232,211,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(242,232,211,0)');
  const nx = -uy * w, ny = ux * w;
  ctx.fillStyle = g; ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.moveTo(x + nx, y + ny); ctx.lineTo(x + ux * len, y + uy * len); ctx.lineTo(x - nx, y - ny); ctx.closePath(); ctx.fill();
}
// the fine dust of a meteoroid stream, drawn as short blurred lines along its path
export function drawGrains(list, k) {
  ctx.strokeStyle = CREAM; ctx.lineWidth = 1;
  for (const g of list) {
    const v = Math.hypot(g.vx, g.vy) || 1;
    ctx.globalAlpha = g.a * k;
    ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - g.vx / v * g.l, g.y - g.vy / v * g.l); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
