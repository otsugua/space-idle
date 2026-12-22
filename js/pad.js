// A game controller (PlayStation, Xbox, or any other with the standard layout), read through the browser's Gamepad API.
// This file reads the sticks and buttons, and moves a ring over the buttons on screen. What each button does in the game
// comes from main.js: h.layer() says what is on top right now, and how to look, zoom, pick and go back there.
// Touch keeps working all the time: the ring goes away with the first touch and comes back with the pad.

const A = 0, B = 1, X = 2, Y = 3, L1 = 4, R1 = 5, L2 = 6, R2 = 7, VIEW = 8, MENU = 9, R3 = 11, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
const DEAD = 0.16;
// what each make prints on its buttons
const NAMES = {
  ps: { a: '✕', b: '○', x: '□', y: '△', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', view: 'Create', menu: 'Options' },
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', view: 'View', menu: 'Menu' },
  any: { a: '✕ / A', b: '○ / B', x: '□ / X', y: '△ / Y', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', view: 'Create / View', menu: 'Options / Menu' }
};
const kindOf = id => /xbox|xinput|045e/i.test(id) ? 'xbox' : /dualsense|dualshock|playstation|054c|wireless controller/i.test(id) ? 'ps' : 'any';
const nameOf = id => (String(id).split('(')[0].replace(/extended gamepad|standard gamepad/ig, '').replace(/\s+/g, ' ').trim() || 'Controller').slice(0, 40);

export function createPad(h) {
  const seen = new Map();          // pad index → the buttons as they were in the last frame
  let on = false, off = false, kind = 'any', name = '', count = 0;
  let sx = 0, sy = 0;              // the right stick, smoothed
  let dir = null, dirT = 0;        // the direction held on the D-pad or the left stick, and when it repeats
  let lay = null, cur = null, key = '', box = null, wait = 0;   // the layer on top, the control under the ring, how to find it again, and until when a card that has just come up by itself takes no press
  const ring = document.createElement('div'); ring.id = 'padRing'; ring.hidden = true; ring.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ring);

  // ---------- the controls on screen ----------
  const PICK = 'button,summary,input[type=range],[role=slider],#mList tr[data-id] .mn';
  const skip = '#vShot,#bShot';    // sharing a picture needs a real touch
  const shows = e => { const r = e.getBoundingClientRect(); if (!(r.width > 2 && r.height > 2)) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.pointerEvents !== 'none'; };
  const all = () => lay.roots.flatMap(r => [...r.querySelectorAll(PICK)]).filter(e => !e.matches(skip) && shows(e));
  // panels are drawn again as numbers change: a control is known by its id or its data, not by the element itself
  const keyOf = e => { const d = e.matches('.mn') ? e.closest('tr').dataset : e.dataset; return e.tagName + '|' + e.id + '|' + JSON.stringify(d) + '|' + (e.id || Object.keys(d).length ? '' : (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40)); };
  const mid = r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
  function put(e, quiet) {
    cur = e; key = e ? keyOf(e) : ''; if (!e) { box = null; return; }
    reveal(e); box = e.getBoundingClientRect();
    if (!quiet) h.moved && h.moved();
  }
  const scrollerOf = e => { for (let p = e; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p).overflowY; if ((s === 'auto' || s === 'scroll') && p.scrollHeight > p.clientHeight + 2) return p; } return null; };
  function reveal(e) {
    const p = scrollerOf(e.parentElement); if (!p) return;
    const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(), top = q.top + Math.min(84, q.height * 0.2), bot = q.bottom - Math.min(110, q.height * 0.2);
    if (r.height > bot - top) return;
    if (r.top < top) p.scrollTop -= top - r.top; else if (r.bottom > bot) p.scrollTop += r.bottom - bot;
  }
  function first() {
    const l = all(); if (!l.length) return null;
    for (const s of [].concat(lay.first || [])) { const e = l.find(x => x.matches(s) && !x.disabled); if (e) return e; }
    return l.find(e => !e.disabled && !e.matches('.close')) || l[0];
  }
  // still the same control? Look it up again if the panel was redrawn
  function keep() {
    if (cur && cur.isConnected && cur.getClientRects().length) { box = cur.getBoundingClientRect(); return; }
    const l = all(), same = key && l.find(e => keyOf(e) === key);
    if (same) { cur = same; box = same.getBoundingClientRect(); return; }
    if (!l.length) { put(null); return; }
    if (lay.fresh || !box) { put(first(), true); return; }
    const [x, y] = mid(box); put(l.map(e => [e, mid(e.getBoundingClientRect())]).sort((a, b) => Math.hypot(a[1][0] - x, a[1][1] - y) - Math.hypot(b[1][0] - x, b[1][1] - y))[0][0], true);
  }
  // the next control in a direction: straight ahead counts for more than near but off to the side
  function go(dx, dy) {
    if (cur && dx && cur.matches('input[type=range]')) {
      const st = +cur.step || 1, big = (cur.max - cur.min) / st > 60 ? st * 5 : st; cur.value = +cur.value + dx * big;
      cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    if (cur && dx && cur.matches('[role=slider]')) { cur.dispatchEvent(new KeyboardEvent('keydown', { key: dx > 0 ? 'ArrowRight' : 'ArrowLeft' })); return; }
    if (!cur) { put(first()); return; }
    const r = cur.getBoundingClientRect(), [cx, cy] = mid(r); let best = null, bs = 1e9, far = null, fs = 1e9; const tabs = lay.tabs ? lay.tabs() : [];
    for (const e of all()) {
      if (e === cur || cur.contains(e) || e.contains(cur)) continue;
      const q = e.getBoundingClientRect(), [x, y] = mid(q), ahead = dx ? (x - cx) * dx : (y - cy) * dy; if (ahead < 4) continue;
      const gap = dx ? (dx > 0 ? q.left - r.right : r.left - q.right) : dy > 0 ? q.top - r.bottom : r.top - q.bottom;
      if (gap < -0.45 * (dx ? Math.min(q.width, r.width) : Math.min(q.height, r.height))) continue;
      const side = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right), skew = dx ? Math.abs(y - cy) : Math.abs(x - cx);
      const s = Math.max(0, gap) + side * 2.4 + skew * 0.12;
      if (dx && side > 60) { if (gap > 0 && s < fs && !e.matches('.close') && !tabs.includes(e)) { fs = s; far = e; } continue; }   // left and right stay on the row, unless it ends there
      if (s < bs) { bs = s; best = e; }
    }
    if (!best) best = far;
    if (best) put(best); else if (dy) scroll(dy * 130);
  }
  const pane = () => (lay && lay.pane && lay.pane()) || (cur && scrollerOf(cur)) || (lay && lay.roots.map(r => [r, ...r.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))).find(Boolean));
  function scroll(d) { const p = pane(); if (p) p.scrollTop += d; }
  function press() {
    if (performance.now() < wait) return;
    if (!cur || !cur.isConnected) { keep(); if (!cur) return; }
    if (cur.disabled) { h.no && h.no(); return; }
    ring.classList.remove('hit'); void ring.offsetWidth; ring.classList.add('hit');
    if (cur.matches('input,[role=slider]')) return;
    cur.click();
  }
  function tab(d) {
    const l = lay && lay.tabs ? lay.tabs().filter(shows) : []; if (l.length < 2) { if (lay && lay.side) lay.side(d); return; }
    const i = l.findIndex(e => e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.classList.contains('on'));
    l[(Math.max(0, i) + d + l.length) % l.length].click(); lay = h.layer() || lay; put(first(), true);   // the new tab has its own first button
  }

  // ---------- each frame ----------
  const curve = v => { const a = Math.abs(v); return a < DEAD ? 0 : Math.sign(v) * Math.pow((a - DEAD) / (1 - DEAD), 1.7); };
  function read() {
    let list; try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { off = true; return null; }   // a page may not be allowed to
    const now = { b: [], hit: [], ax: [0, 0, 0, 0], n: 0 };
    for (const g of list || []) {
      if (!g || !g.connected || g.buttons.length < 10 || g.axes.length < 2) continue;
      now.n++;
      const v = g.buttons.map(q => Math.max(q.value || 0, q.pressed ? 1 : 0)), was = seen.get(g.index);
      // the press that wakes a pad up does nothing else
      if (!was) { seen.set(g.index, v); kind = kindOf(g.id); name = nameOf(g.id); continue; }
      v.forEach((q, i) => { now.b[i] = Math.max(now.b[i] || 0, q); if (q > 0.5 && !(was[i] > 0.5)) now.hit[i] = 1; });
      for (let i = 0; i < 4; i++) { const q = g.axes[i] || 0; if (Math.abs(q) > Math.abs(now.ax[i])) now.ax[i] = q; }
      if (now.hit.length || g.axes.some((q, i) => i < 4 && Math.abs(q) > 0.3)) { kind = kindOf(g.id); name = nameOf(g.id); }
      seen.set(g.index, v);
    }
    if (now.n < seen.size) { const live = new Set([...(list || [])].filter(g => g && g.connected).map(g => g.index)); for (const i of [...seen.keys()]) if (!live.has(i)) seen.delete(i); }
    if (now.n !== count) { const more = now.n > count; count = now.n; if (!count) { on = false; ring.hidden = true; } h.link(more, name); }
    return now.n ? now : null;
  }
  function tick(dt) {
    if (off) return;
    const q = read(); if (!q) { sx = sy = 0; return; }
    const t = performance.now(), [lx, ly] = q.ax, used = q.hit.length > 0 || q.ax.some(v => Math.abs(v) > 0.3) || q.b.some(v => v > 0.3);
    if (used) { on = true; h.used(); }
    const l = h.layer();
    if (!l || !lay || l.id !== lay.id) { lay = l; cur = null; key = ''; box = null; wait = l && l.sudden ? t + 700 : 0; if (l && l.roots && on) put(first(), true); } else lay = l;
    if (!on) return;
    const k = 1 - Math.exp(-dt * 14); sx += (curve(q.ax[2]) - sx) * k; sy += (curve(q.ax[3]) - sy) * k;
    if (Math.abs(sx) < 0.003) sx = 0; if (Math.abs(sy) < 0.003) sy = 0;
    if (l) {
      if (l.look) { if (sx || sy) l.look(sx, sy, dt); } else if (sy && l.roots) scroll(sy * 900 * dt);
      const z = (q.b[R2] || 0) - (q.b[L2] || 0) + (l.fly ? ((q.b[UP] || 0) - (q.b[DOWN] || 0)) * 0.8 : 0);
      if (l.zoom && Math.abs(z) > 0.06) l.zoom(Math.exp(-z * 1.5 * dt));
      // a direction: the D-pad walks through the buttons; the left stick too, unless this layer has something to pick with it
      const m = Math.hypot(lx, ly), dp = [(q.b[RIGHT] > 0.5 ? 1 : 0) - (q.b[LEFT] > 0.5 ? 1 : 0), l.fly ? 0 : (q.b[DOWN] > 0.5 ? 1 : 0) - (q.b[UP] > 0.5 ? 1 : 0)];
      let d = null;
      if (dp[0] || dp[1]) d = { x: dp[0], y: dp[0] ? 0 : dp[1], pad: 1 };
      else if (m > (dir && !dir.pad ? 0.4 : 0.6)) d = l.pick ? { x: lx / m, y: ly / m } : Math.abs(lx) > Math.abs(ly) ? { x: Math.sign(lx), y: 0 } : { x: 0, y: Math.sign(ly) };
      const turned = d && dir && (l.pick && !d.pad ? d.x * dir.x + d.y * dir.y < 0.6 : d.x !== dir.x || d.y !== dir.y);
      if (!d) dir = null;
      else if (!dir || turned || t > dirT) {
        const again = !!dir && !turned; dir = d; dirT = t + (again ? (l.pick && !d.pad ? 300 : 110) : 400);
        if (l.pick && (!d.pad || l.fly)) l.pick(d.x, d.y, again); else if (l.roots) { keep(); go(d.x, d.y); }
      }
      if (q.hit[A]) { if (l.fly) l.fire(); else if (l.roots) press(); }
      if (q.hit[B] && l.back && t > wait) l.back();
      if (q.hit[X] && l.map) l.map();
      if (q.hit[Y] && l.cockpit) l.cockpit();
      if (q.hit[L1]) tab(-1);
      if (q.hit[R1]) tab(1);
      if (q.hit[VIEW] && l.hide) l.hide();
      if (q.hit[MENU] && l.menu) l.menu();
      if (q.hit[R3] && l.centre) l.centre();
    }
    // the ring over the chosen control
    const L = h.layer(); if (!L || !lay || L.id !== lay.id) { ring.hidden = true; return; }   // something opened or closed just now: next frame
    if (!lay.roots || lay.bare) { ring.hidden = true; return; }
    keep(); if (!cur) { ring.hidden = true; return; }
    const g = 4, r = box; ring.hidden = false;
    ring.style.transform = `translate(${(r.left - g).toFixed(1)}px,${(r.top - g).toFixed(1)}px)`; ring.style.width = (r.width + g * 2).toFixed(1) + 'px'; ring.style.height = (r.height + g * 2).toFixed(1) + 'px';
    ring.classList.toggle('off', !!cur.disabled);
  }
  addEventListener('pointerdown', () => { if (on) { on = false; ring.hidden = true; } }, true);
  return {
    tick, on: () => on, count: () => count, name: () => name, names: () => NAMES[kind], allowed: () => !off,
    focus: () => (cur ? key : null), layer: () => (lay ? lay.id : null)
  };
}
