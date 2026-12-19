// Drawing kit for the ship: flat ink print style (and the other modes kept from the style lab).
// can be rendered painted (airbrush), flat (ink print), or as line art (screen blueprint).
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toCss = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${a})`;
const mixA = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function kit(ctx, opt = {}) {
  const mode = opt.mode || 'paint';
  const lw = opt.lw || 1;
  const ink = hex(opt.ink || '#15110e');
  const neon = hex(opt.neon || '#8dffb0');
  const SH = hex(opt.shadow || '#151a34');
  const HI = hex(opt.hi || '#fff5e6');
  const pal = (opt.palette || []).map(hex);
  const R = rng(opt.seed || 7);
  const font = opt.font || '"Barlow Condensed"';
  const C = c => (typeof c === 'string' ? hex(c) : c);
  const LF = opt.lineFill || 'rgba(2,14,12,0.9)';

  function tone(c, k) { c = C(c); return k >= 0 ? mixA(c, HI, k) : mixA(c, SH, -k); }
  function flat(c) {
    c = C(c); if (!pal.length) return c;
    let best = pal[0], bd = 1e9;
    for (const p of pal) { const d = (p[0] - c[0]) ** 2 * 0.3 + (p[1] - c[1]) ** 2 * 0.59 + (p[2] - c[2]) ** 2 * 0.11; if (d < bd) { bd = d; best = p; } }
    return best;
  }
  function path(pts) {
    ctx.beginPath();
    pts.forEach((p, i) => {
      if (typeof p[0] === 'string') {
        if (p[0] === 'q') ctx.quadraticCurveTo(p[1], p[2], p[3], p[4]);
        else if (p[0] === 'c') ctx.bezierCurveTo(p[1], p[2], p[3], p[4], p[5], p[6]);
        else if (p[0] === 'a') ctx.arc(p[1], p[2], p[3], p[4], p[5], !!p[6]);
        else if (p[0] === 'e') ctx.ellipse(p[1], p[2], p[3], p[4], 0, p[5], p[6], !!p[7]);
      } else if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    });
    ctx.closePath();
  }
  function bbox(pts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    for (const p of pts) {
      if (typeof p[0] !== 'string') add(p[0], p[1]);
      else if (p[0] === 'a') { add(p[1] - p[3], p[2] - p[3]); add(p[1] + p[3], p[2] + p[3]); }
      else if (p[0] === 'e') { add(p[1] - p[3], p[2] - p[4]); add(p[1] + p[3], p[2] + p[4]); }
      else for (let i = 1; i < p.length; i += 2) add(p[i], p[i + 1]);
    }
    return { x0, y0, x1, y1 };
  }
  function hatch(b, from, dense, ang) {
    // diagonal ink hatching over the lower part of the current clip
    const yA = b.y0 + (b.y1 - b.y0) * from;
    ctx.save();
    ctx.beginPath(); ctx.rect(b.x0 - 5, yA, b.x1 - b.x0 + 10, b.y1 - yA + 5); ctx.clip();
    ctx.strokeStyle = toCss(ink, 0.9); ctx.lineWidth = 0.9 * lw;
    const sp = (dense ? 3.2 : 5) * lw, h = b.y1 - b.y0 + 20, k = ang || 0.9;
    ctx.beginPath();
    for (let x = b.x0 - h; x < b.x1 + 10; x += sp) { ctx.moveTo(x, b.y1 + 5); ctx.lineTo(x + h * k, b.y1 + 5 - h); }
    ctx.stroke();
    ctx.restore();
  }
  function bevel(pts, s = 1) {
    ctx.save(); path(pts); ctx.clip();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4 * lw * s; ctx.strokeStyle = toCss(HI, 0.5);
    ctx.translate(1.2 * lw * s, 2.0 * lw * s); path(pts); ctx.stroke();
    ctx.restore();
    ctx.save(); path(pts); ctx.clip();
    ctx.lineWidth = 2.6 * lw * s; ctx.strokeStyle = toCss(SH, 0.42);
    ctx.translate(-1.0 * lw * s, -2.0 * lw * s); path(pts); ctx.stroke();
    ctx.restore();
  }
  // filled hard-surface shape; light from above
  function shape(pts, base, o = {}) {
    const b = bbox(pts);
    if (mode === 'line') {
      path(pts); ctx.fillStyle = o.lineFill || LF; ctx.fill();
      ctx.strokeStyle = toCss(neon, o.lineA || 1); ctx.lineWidth = (o.lineW || 1.5) * lw; ctx.lineJoin = 'round'; ctx.stroke();
      return b;
    }
    if (mode === 'flat') {
      path(pts); ctx.fillStyle = toCss(flat(o.flat || base)); ctx.fill();
      if (o.hatch !== false) { ctx.save(); path(pts); ctx.clip(); hatch(b, o.hatchFrom != null ? o.hatchFrom : 0.62, false); if (o.hatchFrom2 !== false) hatch(b, 0.86, true, -0.9); ctx.restore(); }
      path(pts); ctx.strokeStyle = toCss(ink); ctx.lineWidth = (o.inkW || 2.2) * lw; ctx.lineJoin = 'round'; ctx.stroke();
      return b;
    }
    const y0 = o.y0 != null ? o.y0 : b.y0, y1 = o.y1 != null ? o.y1 : b.y1;
    const g = ctx.createLinearGradient(0, y0, (y1 - y0) * 0.15, y1);
    const hi = o.hi != null ? o.hi : 1;
    g.addColorStop(0, toCss(tone(base, 0.34 * hi)));
    g.addColorStop(0.16, toCss(tone(base, 0.1 * hi)));
    g.addColorStop(0.55, toCss(tone(base, -0.06)));
    g.addColorStop(0.9, toCss(tone(base, -0.42 * (o.lo || 1))));
    g.addColorStop(1, toCss(tone(base, -0.28 * (o.lo || 1))));
    path(pts); ctx.fillStyle = g; ctx.fill();
    if (o.bevel !== false) bevel(pts, o.bev || 1);
    if (o.outline !== false) { path(pts); ctx.strokeStyle = toCss(SH, o.outA || 0.55); ctx.lineWidth = 1 * lw; ctx.lineJoin = 'round'; ctx.stroke(); }
    return b;
  }
  // horizontal cylinder (axis along x)
  function cyl(x0, x1, cy, r, base, o = {}) {
    const pts = [[x0, cy - r], [x1, cy - r], [x1, cy + r], [x0, cy + r]];
    if (o.round) { pts.length = 0; pts.push([x0 + r * 0.4, cy - r], [x1 - r * 0.4, cy - r], ['q', x1, cy - r, x1, cy], ['q', x1, cy + r, x1 - r * 0.4, cy + r], [x0 + r * 0.4, cy + r], ['q', x0, cy + r, x0, cy], ['q', x0, cy - r, x0 + r * 0.4, cy - r]); }
    if (mode !== 'paint') { shape(pts, base, { ...o, hatchFrom: 0.58 }); return; }
    const g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    g.addColorStop(0, toCss(tone(base, 0.05)));
    g.addColorStop(0.22, toCss(tone(base, 0.42)));
    g.addColorStop(0.42, toCss(tone(base, 0.08)));
    g.addColorStop(0.8, toCss(tone(base, -0.5)));
    g.addColorStop(0.94, toCss(tone(base, -0.62)));
    g.addColorStop(1, toCss(tone(base, -0.3)));
    path(pts); ctx.fillStyle = g; ctx.fill();
    path(pts); ctx.strokeStyle = toCss(SH, 0.5); ctx.lineWidth = lw; ctx.stroke();
  }
  function bands(x0, x1, cy, r, xs, base) {
    for (const x of xs) {
      if (mode === 'line') { seg(x, cy - r, x, cy + r, 0.7); continue; }
      if (mode === 'flat') { ctx.strokeStyle = toCss(ink); ctx.lineWidth = 1.6 * lw; ctx.beginPath(); ctx.moveTo(x, cy - r); ctx.lineTo(x, cy + r); ctx.stroke(); continue; }
      cyl(x - 3 * lw, x + 3 * lw, cy, r * 1.04, tone(base, -0.25));
    }
  }
  function sphere(cx, cy, r, base, o = {}) {
    if (mode === 'line') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = LF; ctx.fill(); ctx.strokeStyle = toCss(neon); ctx.lineWidth = 1.5 * lw; ctx.stroke(); ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.35, r, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.3, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return; }
    if (mode === 'flat') {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = toCss(flat(base)); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.moveTo(cx - r * 0.28 + r * 1.02, cy - r * 0.3); ctx.arc(cx - r * 0.28, cy - r * 0.3, r * 1.02, 0, Math.PI * 2); ctx.clip('evenodd');
      hatch({ x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r }, 0, false); ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.strokeStyle = toCss(ink); ctx.lineWidth = 2.2 * lw; ctx.stroke();
      return;
    }
    const g = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.45, r * 0.05, cx - r * 0.1, cy - r * 0.1, r * 1.25);
    g.addColorStop(0, toCss(tone(base, 0.6)));
    g.addColorStop(0.3, toCss(tone(base, 0.12)));
    g.addColorStop(0.72, toCss(tone(base, -0.45)));
    g.addColorStop(1, toCss(tone(base, -0.8)));
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = g; ctx.fill();
    // reflected rim light
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    ctx.lineWidth = 3 * lw; ctx.strokeStyle = toCss(o.rim || tone(base, 0.1), 0.35); ctx.beginPath(); ctx.arc(cx - 1.5 * lw, cy - 2 * lw, r, 0.1, 1.9); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.strokeStyle = toCss(SH, 0.5); ctx.lineWidth = lw; ctx.stroke();
  }
  // engraved panel line
  function seg(x0, y0, x1, y1, a = 1) {
    if (mode === 'line') { ctx.strokeStyle = toCss(neon, 0.55 * a); ctx.lineWidth = 0.9 * lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); return; }
    if (mode === 'flat') { ctx.strokeStyle = toCss(ink, a); ctx.lineWidth = 1.2 * lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); return; }
    ctx.lineCap = 'round';
    ctx.strokeStyle = toCss(SH, 0.5 * a); ctx.lineWidth = 1.1 * lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = toCss(HI, 0.28 * a); ctx.lineWidth = 0.9 * lw; ctx.beginPath(); ctx.moveTo(x0 + 0.5 * lw, y0 + 1.1 * lw); ctx.lineTo(x1 + 0.5 * lw, y1 + 1.1 * lw); ctx.stroke();
  }
  function poly(pts, col, a = 1) {
    if (mode === 'line') { path(pts); ctx.strokeStyle = toCss(neon, 0.7 * a); ctx.lineWidth = lw; ctx.stroke(); return; }
    path(pts); ctx.fillStyle = toCss(mode === 'flat' ? flat(col) : C(col), a); ctx.fill();
  }
  function withClip(pts, fn) { ctx.save(); path(pts); ctx.clip(); fn(); ctx.restore(); }
  // painted livery stripe, worn at the edges
  function stripe(clipPts, pts, col, wear = 0.6) {
    withClip(clipPts, () => {
      if (mode === 'line') { path(pts); ctx.strokeStyle = toCss(neon, 0.5); ctx.lineWidth = 0.8 * lw; ctx.setLineDash([4 * lw, 3 * lw]); ctx.stroke(); ctx.setLineDash([]); return; }
      const b = bbox(pts);
      path(pts); ctx.fillStyle = toCss(mode === 'flat' ? flat(col) : C(col)); ctx.fill();
      if (mode === 'paint') {
        // shade the stripe with the hull: darker low
        const g = ctx.createLinearGradient(0, b.y0, 0, b.y1);
        g.addColorStop(0, 'rgba(255,240,220,0.18)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, toCss(SH, 0.35));
        path(pts); ctx.fillStyle = g; ctx.fill();
        // chipped paint
        path(pts); ctx.save(); ctx.clip();
        const n = Math.round((b.x1 - b.x0) * (b.y1 - b.y0) / 90 * wear);
        for (let i = 0; i < n; i++) {
          const x = b.x0 + R() * (b.x1 - b.x0), y = b.y0 + R() * (b.y1 - b.y0);
          ctx.fillStyle = toCss(opt.chip || [232, 226, 212], 0.35 + R() * 0.5);
          ctx.fillRect(x, y, (0.6 + R() * 2.4) * lw, (0.5 + R() * 1.4) * lw);
        }
        ctx.restore();
      }
    });
  }
  function grime(clipPts, n, col = [40, 30, 24], a = 0.1) {
    if (mode !== 'paint') return;
    withClip(clipPts, () => {
      const b = bbox(clipPts);
      for (let i = 0; i < n; i++) {
        const x = b.x0 + R() * (b.x1 - b.x0), y = b.y0 + R() * (b.y1 - b.y0);
        ctx.strokeStyle = toCss(col, a * (0.3 + R()));
        ctx.lineWidth = (0.6 + R() * 1.6) * lw;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (6 + R() * 26) * lw, y + (R() - 0.5) * 2 * lw); ctx.stroke();
      }
    });
  }
  function glass(pts, o = {}) {
    const b = bbox(pts);
    if (mode === 'line') { path(pts); ctx.fillStyle = toCss(neon, 0.12); ctx.fill(); ctx.strokeStyle = toCss(neon); ctx.lineWidth = 1.1 * lw; ctx.stroke(); return; }
    if (mode === 'flat') {
      path(pts); ctx.fillStyle = toCss(o.lit ? flat(o.lit) : ink); ctx.fill();
      withClip(pts, () => { ctx.strokeStyle = toCss(flat('#f4ead5')); ctx.lineWidth = 1.6 * lw; ctx.beginPath(); ctx.moveTo(b.x0 + (b.x1 - b.x0) * 0.25, b.y1); ctx.lineTo(b.x0 + (b.x1 - b.x0) * 0.55, b.y0); ctx.stroke(); });
      path(pts); ctx.strokeStyle = toCss(ink); ctx.lineWidth = 2 * lw; ctx.stroke();
      return;
    }
    const g = ctx.createLinearGradient(0, b.y0, 0, b.y1);
    g.addColorStop(0, o.top || '#3c5f86'); g.addColorStop(0.45, o.mid || '#0d1a2e'); g.addColorStop(1, o.bot || '#05080f');
    path(pts); ctx.fillStyle = g; ctx.fill();
    withClip(pts, () => {
      if (o.lit) { const gl = ctx.createRadialGradient(b.x0 + (b.x1 - b.x0) * 0.4, b.y1, 0, b.x0 + (b.x1 - b.x0) * 0.4, b.y1, (b.x1 - b.x0) * 0.8); gl.addColorStop(0, o.lit); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = 'rgba(220,235,255,0.22)';
      const w = b.x1 - b.x0, h = b.y1 - b.y0;
      ctx.beginPath(); ctx.moveTo(b.x0 + w * 0.18, b.y1 + 2); ctx.lineTo(b.x0 + w * 0.18 + h * 0.6, b.y0 - 2); ctx.lineTo(b.x0 + w * 0.3 + h * 0.6, b.y0 - 2); ctx.lineTo(b.x0 + w * 0.3, b.y1 + 2); ctx.fill();
      ctx.fillStyle = 'rgba(220,235,255,0.1)';
      ctx.beginPath(); ctx.moveTo(b.x0 + w * 0.36, b.y1 + 2); ctx.lineTo(b.x0 + w * 0.36 + h * 0.6, b.y0 - 2); ctx.lineTo(b.x0 + w * 0.39 + h * 0.6, b.y0 - 2); ctx.lineTo(b.x0 + w * 0.39, b.y1 + 2); ctx.fill();
    });
    path(pts); ctx.strokeStyle = 'rgba(10,12,20,0.9)'; ctx.lineWidth = 1.4 * lw; ctx.stroke();
  }
  function text(str, x, y, size, col, o = {}) {
    ctx.save();
    ctx.font = `${o.weight || 700} ${o.italic ? 'italic ' : ''}${size}px ${o.font || font}`;
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
    if (o.track) ctx.letterSpacing = o.track + 'px';
    if (mode === 'line') { ctx.fillStyle = toCss(neon, 0.85); ctx.fillText(str, x, y); ctx.restore(); return; }
    ctx.fillStyle = toCss(mode === 'flat' ? flat(col) : C(col), o.a || 1);
    if (o.clip) { path(o.clip); ctx.clip(); }
    ctx.fillText(str, x, y);
    ctx.restore();
  }
  function grille(x, y, w, h, n, base = '#2a2c31') {
    shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], base, { bevel: false, hi: 0.2, hatch: false });
    for (let i = 1; i < n; i++) { const yy = y + h * i / n; seg(x + 1.5 * lw, yy, x + w - 1.5 * lw, yy, 0.9); }
  }
  // additive glow
  function lamp(x, y, r, col, a = 1) {
    if (mode === 'flat') { ctx.beginPath(); ctx.arc(x, y, Math.max(1.2 * lw, r * 0.25), 0, 7); ctx.fillStyle = toCss(flat(col)); ctx.fill(); return; }
    const c = mode === 'line' ? neon : C(col);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, toCss(mixA(c, [255, 255, 255], 0.7), a)); g.addColorStop(0.18, toCss(c, 0.8 * a)); g.addColorStop(1, toCss(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.restore();
  }
  // exhaust plume going toward -x
  function plume(x, y, r, len, kind = 'chem', a = 1) {
    const K = {
      chem: [[255, 250, 235], [255, 190, 90], [255, 110, 40]],
      ion: [[230, 245, 255], [120, 190, 255], [60, 90, 255]],
      ntr: [[255, 250, 255], [210, 190, 255], [140, 120, 255]]
    }[kind];
    if (mode === 'flat') {
      len *= 0.42;
      const p = [[x, y - r], ['q', x - len * 0.4, y - r * 1.1, x - len, y], ['q', x - len * 0.4, y + r * 1.1, x, y + r]];
      path(p); ctx.fillStyle = toCss(flat(K[1])); ctx.fill();
      const p2 = [[x, y - r * 0.5], ['q', x - len * 0.3, y - r * 0.5, x - len * 0.6, y], ['q', x - len * 0.3, y + r * 0.5, x, y + r * 0.5]];
      path(p2); ctx.fillStyle = toCss(flat([250, 240, 220])); ctx.fill();
      path(p); ctx.strokeStyle = toCss(ink); ctx.lineWidth = 1.8 * lw; ctx.stroke();
      return;
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const layers = [[1.0, 1.0, K[2], 0.35], [0.7, 0.62, K[1], 0.55], [0.4, 0.3, K[0], 0.9]];
    for (const [lk, rk, c, al] of layers) {
      const L = len * lk, rr = r * rk * 1.15;
      ctx.save(); ctx.translate(x, y); ctx.scale(L / rr, 1);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rr);
      const cc = mode === 'line' ? neon : c;
      g.addColorStop(0, toCss(cc, al * a)); g.addColorStop(0.35, toCss(cc, al * 0.6 * a)); g.addColorStop(1, toCss(cc, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rr, Math.PI / 2, Math.PI * 1.5); ctx.fill();
      ctx.restore();
    }
    if (kind === 'chem') for (let i = 1; i <= 3; i++) lamp(x - len * 0.16 * i, y, r * (0.55 - i * 0.1), K[0], 0.5 / i);
    ctx.restore();
  }
  // nozzle bell opening toward -x
  function bell(x, y, r0, r1, len, base) {
    const pts = [[x, y - r0], ['q', x - len * 0.55, y - r0 * 1.05, x - len, y - r1], [x - len, y + r1], ['q', x - len * 0.55, y + r0 * 1.05, x, y + r0]];
    if (mode !== 'paint') { shape(pts, base, { hatchFrom: 0.5 }); if (mode === 'flat') { ctx.beginPath(); ctx.ellipse(x - len, y, r1 * 0.22, r1, 0, 0, 7); ctx.fillStyle = toCss(ink); ctx.fill(); } return; }
    const g = ctx.createLinearGradient(0, y - r1, 0, y + r1);
    const c = C(base);
    g.addColorStop(0, toCss(tone(c, 0.1))); g.addColorStop(0.25, toCss(tone(c, 0.5))); g.addColorStop(0.5, toCss(tone(c, -0.1))); g.addColorStop(0.85, toCss(tone(c, -0.6))); g.addColorStop(1, toCss(tone(c, -0.3)));
    path(pts); ctx.fillStyle = g; ctx.fill();
    // heat tint at the throat
    withClip(pts, () => { const h = ctx.createLinearGradient(x, 0, x - len, 0); h.addColorStop(0, 'rgba(120,60,200,0.25)'); h.addColorStop(0.35, 'rgba(255,140,60,0.12)'); h.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = h; ctx.fillRect(x - len, y - r1, len, r1 * 2); });
    path(pts); ctx.strokeStyle = toCss(SH, 0.6); ctx.lineWidth = lw; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x - len, y, r1 * 0.2, r1, 0, 0, 7); ctx.fillStyle = '#0a0b10'; ctx.fill();
    ctx.strokeStyle = toCss(tone(c, 0.3), 0.8); ctx.lineWidth = 1.2 * lw; ctx.stroke();
  }
  // square lattice truss along x
  function truss(x0, x1, cy, h, base, step = 24) {
    const col = C(base);
    if (mode === 'paint') { cyl(x0, x1, cy - h, 2.2 * lw, col); cyl(x0, x1, cy + h, 2.2 * lw, tone(col, -0.3)); }
    else { seg(x0, cy - h, x1, cy - h); seg(x0, cy + h, x1, cy + h); }
    ctx.lineWidth = 1.6 * lw;
    ctx.strokeStyle = mode === 'line' ? toCss(neon, 0.7) : mode === 'flat' ? toCss(ink) : toCss(tone(col, -0.2));
    ctx.beginPath();
    for (let x = x0, k = 0; x < x1 - 1; x += step, k++) {
      ctx.moveTo(x, cy - h); ctx.lineTo(x, cy + h);
      const xn = Math.min(x1, x + step);
      if (k % 2) { ctx.moveTo(x, cy - h); ctx.lineTo(xn, cy + h); } else { ctx.moveTo(x, cy + h); ctx.lineTo(xn, cy - h); }
    }
    ctx.stroke();
  }
  return { ctx, mode, lw, R, tone, flat, path, bbox, shape, cyl, bands, sphere, seg, poly, withClip, stripe, grime, glass, text, grille, lamp, plume, bell, truss, css: toCss, C };
}
