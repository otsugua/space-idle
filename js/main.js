import { BIG } from './gate.js'; // first: it holds everything else back on a screen that is too small
import { BODIES, ORDER, REGIONS, ROCKS, TYPE_ORDER, WORLD, WORLD_GROUPS, WORLD_GROUPS2, UPG, SYSTEMS, MESSAGES, STREAMS, STREAM_OF, VOL2, MODULES, MOD_GROW, MILES } from './data.js';
import { drive, profile, lyBetween, stateAt, distAt, starXYZ, fYear, fYears, fLy, AGE_MAX, kelvin } from './stars.js';
import { brightStars, N_BRIGHT, EXTRA, skyOfGal, skyOfEq, G2S, E2S } from './catalog.js';
import { FAMILIES, SPECIMENS, TIERS, BONUS, REG_NAMES, SPEC_INK, inRegion, drawSpec, specSprite } from './specimens.js';
import { plan, playSeconds, sysOf, helioA, dryMass, deltaVMax } from './orbits.js';
import { createGL, LOOK, M3, BODY_COLOR } from './gl.js';
import { BODY_GLSL } from './shaders.js';
import * as F from './fg.js';
import { homeNav, stepNav, orbitState, leaveFrom, tripState, arriveNav, rotTo, rotAx, axis } from './flight.js';
import { create3D, MODELS } from './w3d.js';
// the Lark: its hull, the parts that change with each system's level, the modules in its sockets, the cockpit and the pilot
import { STAGES, stageOf } from './ships.js';
import { LIVERIES } from './ships2.js';
import './parts2.js';
import './crew.js';
import './cabin.js';
import { createMap3D, setMapPal } from './map3d.js';
import { createPad } from './pad.js';
import { audioInit, audioOn, audioWake, setMusic, setSfx, setMood, setPaused, sfx, STATIONS, radioInfo, onRadio, radioState, radioLoad, radioTune, radioSkip, setVolume } from './audio.js';

// an optional pack of extra worlds (pack.js), a galaxy of its own: the game does without it when the file isn't there
const PACK = await import('./pack.js').then(m => m.default, () => null);
if (PACK) PACK.install({ BODIES, WORLD, REGIONS, LOOK, BODY_COLOR, BODY_GLSL });
// its worlds; a few circle a giant planet that hangs in their sky
const XT = PACK ? PACK.ids : [], inX = id => XT.includes(id);
const parentOf = id => { const b = BODIES[id]; return b.kind === 'moon' || (b.film && b.parent) ? b.parent : null; };

{
const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const sstep = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const rnd = Math.random;
const nm = id => (BODIES[id].the ? 'the ' : '') + BODIES[id].name;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const KEY = 'heliopausa-v1';
const SHEETS = ['sheetMap', 'sheetMsg', 'sheetSet', 'sheetRadio', 'sheetPacks'];   // the side panels
const COSTK = { metal: 1, rare: 1, ice: 1 };

// ---------- formatting (en-GB) ----------
const nf = (x, d = 1) => (Math.abs(x) < 1e-9 ? 0 : x).toLocaleString('en-GB', { maximumFractionDigits: d });
// big tonnages: kilotonnes, megatonnes and up (a megatonne is a million tonnes)
const PFX = ['kt', 'Mt', 'Gt', 'Tt', 'Pt', 'Et', 'Zt', 'Yt'];
const fBig = x => { if (Math.abs(x) < 1e4) return nf(x, Math.abs(x) < 10 ? 1 : 0) + ' t'; let i = Math.min(PFX.length, Math.floor(Math.log10(Math.abs(x)) / 3)); const v = x / Math.pow(1000, i); return nf(v, v < 10 ? 2 : v < 100 ? 1 : 0) + ' ' + PFX[i - 1]; };
const fT = x => fBig(x);
const fRate = x => (x < 10 ? nf(x, x < 1 ? 2 : 1) + ' t' : fBig(x)) + '/s';
const fKg = x => nf(x, x < 1 ? 2 : x < 100 ? 1 : 0) + ' kg';
const fKm = km => km >= 1e9 ? nf(km / 1e9, 1) + ' billion km' : km >= 1e6 ? nf(km / 1e6, km >= 1e8 ? 0 : 1) + ' million km' : nf(Math.round(km / 100) * 100, 0) + ' km';
const fDays = d => d < 2 ? nf(d * 24, 0) + ' hours' : d < 730 ? nf(d, 0) + ' days' : nf(d / 365.25, 1) + ' years';
const fLight = au => { const m = au * 8.317; return m < 1 ? nf(m * 60, 0) + ' s' : m < 90 ? nf(m, 1) + ' min' : nf(m / 60, 1) + ' h'; };
const fAU = au => nf(au, au < 10 ? 2 : 0) + ' AU';
const fDate = ms => new Date(ms).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }).replace('.', '');
const fWait = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s < 60 ? s + ' s' : s < 3600 ? Math.floor(s / 60) + ' min ' + (s % 60) + ' s' : Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min'; };
const plur = (n, w) => nf(n, 0) + ' ' + w + (Math.round(n) === 1 ? '' : 's');
const cost = c => ({ metal: (c.metal || 0) * COSTK.metal, rare: (c.rare || 0) * COSTK.rare, ice: (c.ice || 0) * COSTK.ice });

// ---------- state ----------
const fresh = () => ({
  v: 4, loc: 'terra', trip: null,
  res: { prop: 30, ice: 0, metal: 3, rare: 0 },
  lv: { eng: 1, tank: 1, shield: 1, grab: 1 },
  age: 32, ship: 'KESTREL', model: null, named: false, mission: 1,
  msg: { got: [], sent: {} },
  visited: ['terra'], days: 0, born: Date.now(), t: Date.now(),
  sound: true, music: true, vibe: true, radio: { st: 0, tr: [0, 0], vol: 0.8 }, hints: {}, caught: 0, seen: {}, tc: {}, th: {}, spec: {}, skyOff: 0.6, started: false,
  fit: { xp: 0, today: 0, day: 0, t: 0, mode: 'run' }, jetsAt: 0,
  defl: 0, hits: 0,
  // Volume II: ex = days that passed on Earth beyond the ship's own (time dilation); ly = light-years travelled
  vol2: false, ex: 0, ly: 0,
  // the machines on board (count of each), everything ever produced, the legacy bonus (%) and the outposts left behind
  mods: {}, life: 0, legacy: 0, outposts: [], gfx: 'auto',
  // seconds played with the game open: this mission, and all missions together
  played: 0, playedAll: 0,
  // the place you left in each world pack you are not in now (goPack)
  park: {}
});
let S = fresh();
// Older saves had 8 levels per system and a crew to keep alive: map them onto the new 20 levels
const MIG = {
  eng: { 1: 1, 2: 2, 3: 8, 4: 9, 5: 11, 6: 12, 7: 14, 8: 15 },
  tank: { 1: 1, 2: 3, 3: 5, 4: 7, 5: 9, 6: 11, 7: 13, 8: 15 },
  grab: { 1: 1, 2: 2, 3: 4, 4: 6, 5: 7, 6: 9, 7: 11, 8: 17 }
};
function load(d) {
  let s = d && d.S;
  if (!s) { try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; } }
  if (!s || ![1, 2, 3, 4].includes(s.v)) return fresh();
  const f = fresh();
  const o = { ...f, ...s, res: { ...f.res, ...s.res }, lv: { ...f.lv, ...s.lv },
    msg: s.msg ? { got: s.msg.got || [], sent: s.msg.sent || {} } : f.msg, hints: s.hints || {}, seen: s.seen || {}, tc: s.tc || {}, th: s.th || {}, spec: s.spec || {}, fit: { ...f.fit, ...(s.fit || {}) }, mine: s.mine || {} };
  if (s.v === 1) MESSAGES.forEach(m => { if (m.on === 'start' || (m.on !== 'trip' && o.visited.includes(m.on))) o.msg.sent[m.id] = 1; });
  if (s.v < 3) {
    const L = s.lv || {};
    o.lv = { eng: MIG.eng[L.eng] || 1, tank: MIG.tank[L.tank] || 1, shield: clamp(2 * (L.shield || 1) - 1, 1, 17), grab: MIG.grab[L.grab] || 1 };
    o.res = { prop: s.res.prop || 0, ice: s.res.ice || 0, metal: s.res.metal || 0, rare: s.res.rare || 0 };
    for (const k of ['crew', 'ration', 'lost', 'food']) delete o[k];
    o.age = 32; o.ship = 'KESTREL'; o.named = true; o.mission = 1; o.v = 3;
    if (o.trip) delete o.trip.w;
  }
  o.res.prop = Math.min(o.res.prop, UPG.tank.lv[o.lv.tank - 1].cap);
  if (o.visited.includes('heliopausa')) o.vol2 = true;
  // before the modules: what you had counts as made, and a legacy for every world already visited
  if (o.v < 4) { o.mods = {}; o.life = o.res.metal || 0; o.legacy = Math.max(0, (o.visited.length - 1) * 5); o.outposts = []; o.v = 4; }
  o.mods = { ...(s.mods || o.mods || {}) }; o.outposts = s.outposts || o.outposts || [];
  // a save from a copy with other worlds: those this one doesn't have are kept aside, and you are back at the last one it knows
  const seenAll = [...new Set([...o.visited, ...(s.elsewhere || [])])], has = id => !!BODIES[id];
  o.visited = seenAll.filter(has); o.elsewhere = seenAll.filter(id => !has(id));
  o.park = { ...(s.park || {}) };
  if (o.trip && !(has(o.trip.from) && has(o.trip.to))) { o.loc = o.trip.from; o.trip = null; }
  // an earlier pack stood among the real stars: a trip to or from one of its worlds ends where it still makes sense
  if (o.trip && !o.trip.jump && (inX(o.trip.from) || inX(o.trip.to))) { o.loc = inX(o.trip.from) ? o.trip.to : o.trip.from; o.trip = null; }
  if (!has(o.loc)) {
    const q = o.park.real, ok = q && has(q.loc) && (!q.trip || (has(q.trip.from) && has(q.trip.to))); delete o.park.real;
    Object.assign(o, ok ? unpark(q) : { loc: o.vol2 ? 'heliopausa' : 'terra', trip: null, obsFix: null });
  }
  return o;
}
// a place kept aside: a trip under way waits with it, and goes on from the same point
const unpark = q => ({ loc: q.loc, trip: q.trip ? { ...q.trip, t0: Date.now() - (q.run || 0) } : null, skyM: q.skyM || null, obsFix: q.obsFix || null });
function save(force) { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } cloudPush(force === true || (force && force.type === 'pagehide')); }

// ---------- the save in your account (the artifact's database) ----------
// Safari can clear a page's local storage, and each device keeps its own; the copy in your account fixes both.
// The local copy stays as the fast one. When the game opens, the newer of the two (by the time it was saved) wins.
// Nothing is written to the account until it has answered once: a slow or cached answer never counts as "nothing saved".
const cloud = { doc: null, ready: false, done: false, sent: '', busy: false, again: false, last: -1e9, T0: 0 };
function cloudPush(force) {
  if (!cloud.ready || !cloud.doc) return;
  if (!force && performance.now() - cloud.last < 20000) return;
  if (cloud.busy) { cloud.again = true; return; }
  const js = JSON.stringify(S); if (js === cloud.sent) return;
  cloud.busy = true; cloud.last = performance.now();
  Promise.resolve().then(() => cloud.doc.set({ s: js, t: S.t || Date.now(), v: S.v || 4 }))
    .then(() => { cloud.sent = js; }, e => console.warn('save to account', e))
    .finally(() => { cloud.busy = false; if (cloud.again) { cloud.again = false; cloudPush(true); } });
}
function cloudSave(snap) {
  let cs = null;
  try { const d = snap.data(); cs = d && typeof d.s === 'string' ? JSON.parse(d.s) : null; } catch (e) { cs = null; }
  return cs && [1, 2, 3, 4].includes(cs.v) ? cs : null;
}
function cloudTake(cs) {
  if (!cs || (cs.t || 0) <= cloud.T0 + 1000) return false;
  cloud.T0 = cs.t;
  if (!S.started && $('setup').hidden) { boot({ S: cs }); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } return false; }
  // the game was already open: ask before replacing this journey
  const when = new Date(cs.t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  ask({ kick: 'A newer save', html: `Your account has a newer save, from ${esc(when)}: ${esc(cs.ship || 'your ship')}, ${cs.trip ? 'en route to ' + esc(nm(cs.trip.to)) : 'orbiting ' + esc(nm(cs.loc))}. Load it? This journey would be replaced.`,
    yes: 'Load it', no: 'Keep this one',
    go: () => { resetRun(); boot({ S: cs }); syncMods(); $('intro').hidden = false; $('intro').classList.remove('out'); $('ui').classList.add('off'); cloud.ready = true; save(true); },
    nogo: () => { cloud.ready = true; save(true); } });
  return true;   // the account waits for the answer
}
async function cloudInit() {
  const C = window.claude;
  const timer = setTimeout(() => { cloud.done = true; }, 10000);   // never hold the start button for longer
  try {
    if (!C || typeof C.use !== 'function') throw 0;
    const [db, user] = await Promise.all([C.use('db'), C.use('user')]);
    if (!db || !user) throw 0;
    const id = await user.id(); if (!id) throw 0;
    cloud.doc = db.doc('data/users/' + id + '/save');
    let off = null, stop = false;
    off = cloud.doc.onSnapshot(snap => {
      if (stop) return;
      // a copy from the browser's cache may be used before the game starts, never to decide that nothing is saved
      if (snap.metadata && snap.metadata.fromCache) { if (snap.exists && !S.started && $('setup').hidden) cloudTake(cloudSave(snap)); return; }
      stop = true; cloud.done = true; clearTimeout(timer);
      setTimeout(() => { if (off) off(); }, 0);
      const cs = snap.exists ? cloudSave(snap) : null;
      // another question on screen: wait for it to close before asking ours
      const settle = () => { if (!$('confirm').hidden) { setTimeout(settle, 1000); return; } if (!cloudTake(cs)) { cloud.ready = true; cloudPush(true); } };
      settle();
    }, e => { console.warn('account save', e); cloud.done = true; clearTimeout(timer); });
  } catch (e) { cloud.done = true; clearTimeout(timer); }
}
window.claude?.hot?.snapshot?.(() => ({ S }));

// ---------- vibration (Android browsers; iPhone and iPad browsers don't allow it) ----------
const canVibe = typeof navigator !== 'undefined' && 'vibrate' in navigator;
const buzz = p => { if (S.vibe && canVibe && S.started) { try { navigator.vibrate(p); } catch (e) { } } };
const HAPT = { stream: [20, 60, 20, 60, 20], shoot: 8, grab: [12, 40, 22], upgrade: [20, 50, 20, 50, 45], depart: [40, 40, 80, 40, 180], arrive: [30, 90, 30, 90, 70], alarm: [220, 120, 220], msg: [15, 70, 15], open: 14 };
const play = (k, quiet) => { sfx[k](); if (!quiet && HAPT[k]) buzz(HAPT[k]); };

// ---------- scene: sky and planets (gl), the ship and the rocks in 3D (g3), 2D marks over them (fg) ----------
const glc = $('gl'), fgc = $('fg'), g3c = $('g3');
let R = null, G = null;
try { R = createGL(glc); if (PACK) R.addSky(PACK.sky); } catch (e) { console.error(e); }
try { G = create3D(g3c); } catch (e) { console.error(e); }
// the 3D chart: the Sun's worlds on their real orbits, the nearby stars and the Milky Way (?map3d=0 turns it off, 2 shows gravity wells)
const MAP_Q = new URLSearchParams(location.search).get('map3d'), MAP3D = MAP_Q == null ? 1 : +MAP_Q;
let MAP = null;
if (MAP3D && G && R) { try { MAP = createMap3D(G, R); } catch (e) { console.error(e); MAP = null; } }
if (MAP) { const ml = document.createElement('div'); ml.id = 'mapLab'; document.body.appendChild(ml); MAP.mount(ml);
  const bar = document.createElement('div'); bar.id = 'mapBar';
  bar.innerHTML = '<button data-s="sun">Solar System</button><button data-s="stars">Nearby stars</button><button data-s="gal">Milky Way</button>' + (PACK ? `<button data-s="pack">${PACK.tab}</button><button id="mPacks">World packs</button>` : '') + '<span>Drag to turn · pinch to zoom · tap a world</span>';
  document.body.appendChild(bar);
  if ($('mPacks')) $('mPacks').onclick = () => toggleSheet('sheetPacks', renderPacks);
  bar.querySelectorAll('button[data-s]').forEach(b => b.onclick = () => { MAP.view.scale = b.dataset.s; buzz(8); mapBuild(); mapFocus(sel && scaleOf(sel) === b.dataset.s ? sel : mapHere(), true); renderMapCard(); }); }
function mapState() {
  const c = sel && !BODIES[sel].v2 ? check(sel) : null, o = c && c.opts[0];
  return { date: S.born + S.days * 864e5, visited: S.visited, unlocked, pack: XT, chart: PACK && PACK.chart, here: S.trip ? null : S.loc, sel, route: !!(sel && unlocked(sel) && !S.trip), days: o ? o.days : 0,
    arrTxt: o ? fDate(S.born + (S.days + o.days) * 864e5) + ' · ' + fDays(o.days) : '' };
}
// where the chart's camera starts at each scale, and how near or far it can go
const MAPV = {
  sun: { az: -2.05, el: 0.6, dist: 25, t: [0.5, 0, 1.5], min: 3, max: 60 },
  stars: { az: -1.2, el: 0.5, dist: 34, t: [0, 0, 0], min: 6, max: 110 },
  gal: { az: 0.35, el: 0.8, dist: 56, t: [-1, 0, 1], min: 10, max: 150 },  // turned so Andromeda shows above the Sun
  pack: { az: 1.5, el: 0.86, dist: 50, t: [0.6, 0, 1], min: 6, max: 90 }
};
function mapBuild() {
  if (!MAP) return; MAP.view.style = MAP3D;
  const v = MAP.view;
  if (v.was !== v.scale) { const d = MAPV[v.scale]; Object.assign(v, { az: d.az, el: d.el, dist: d.dist * mapK(), was: v.scale }); v.target.set(...d.t); }
  MAP.build(mapState());
  document.querySelectorAll('#mapBar button[data-s]').forEach(b => { b.classList.toggle('on', b.dataset.s === MAP.view.scale); b.hidden = (b.dataset.s === 'pack') !== inP(); });
}
// graphics: 'auto' starts cinematic and steps down by itself on a slow device (the level it settles on is remembered);
// a ?gfx= in the address forces one level, for tests
const GFX_Q = new URLSearchParams(location.search).get('gfx'), GFX_NAMES = ['Simple', 'Light', 'Detail', 'Cinematic'];
const gfxAuto = () => GFX_Q == null && (S.gfx == null || S.gfx === 'auto');
function gfxLevel() {
  if (GFX_Q != null) return +GFX_Q;
  if (!gfxAuto()) return +S.gfx;
  const v = +(localStorage.getItem('si-gfx-auto') ?? 3); return isNaN(v) ? 3 : v;
}
function applyGfx() { const l = gfxLevel(); if (G && G.setGfx) G.setGfx(l); if (R && R.setHD) R.setHD(l >= 2); }
// the interface: 'vector' (thin glowing lines, the default), three cassette-futurist terminals ('amber', 'phosphor',
// 'schema') or 'print' (the 70s printed look). The page's colours and faces follow html[data-ui] (and html[data-dark] for
// every style but print); this also recolours what is drawn on canvases: the marks over the view, the chart, the hangar.
const UI_STYLE = {
  vector: { fg: { ink: '#02080b', cream: '#8af5ff', verm: '#ff4a3d', dred: '#b3261e', slate: '#3d8c97', ochre: '#ffd166', navy: '#1d5c8c' },
    map: { cream: 0x8af5ff, verm: 0xffd166, slate: 0x2e7d87, soft: 0x5fb7c2 }, mono: '"Share Tech Mono", monospace', wire: [0x8af5ff, 0x02080b], bar: '#02080b' },
  amber: { fg: { ink: '#080403', cream: '#ffb347', verm: '#ff5233', dred: '#a52a17', slate: '#b4632a', ochre: '#ffd84a', navy: '#1f8a70' },
    map: { cream: 0xffb347, verm: 0xffd84a, slate: 0x8a4a1e, soft: 0xc98a48 }, mono: '"IBM Plex Mono", monospace', wire: [0xff9a3d, 0x080403], bar: '#080403' },
  phosphor: { fg: { ink: '#010902', cream: '#4dff7c', verm: '#ff5a45', dred: '#a8281c', slate: '#1e8f45', ochre: '#c8ff4d', navy: '#145c30' },
    map: { cream: 0x4dff7c, verm: 0xd4ff5a, slate: 0x1e6f3a, soft: 0x3fbf66 }, mono: '"VT323 SI", monospace', wire: [0x4dff7c, 0x010902], bar: '#010902' },
  schema: { fg: { ink: '#040906', cream: '#a3ffc4', verm: '#ff4747', dred: '#8f1d1d', slate: '#3e7a55', ochre: '#ffb02e', navy: '#1d4a33' },
    map: { cream: 0xa3ffc4, verm: 0xffb02e, slate: 0x6e2a2a, soft: 0x5fae7c }, mono: '"JetBrains Mono", monospace', wire: [0xff5252, 0x040906], bar: '#040906' },
  print: { fg: null, map: null, mono: '"Space Mono", monospace', wire: null, bar: '#15110e' }
};
// the order and the words in Settings › Interface
const UI_LIST = [
  ['vector', 'Vector', 'Thin glowing lines, like the vector screens of early space flight and arcades.'],
  ['amber', 'Amber', 'An amber cathode-ray screen: red-orange frames, yellow numbers, teal-green controls.'],
  ['phosphor', 'Phosphor', 'One green on black: dot-matrix glass, rounded bezels and segmented bars.'],
  ['schema', 'Schematic', 'A ship\'s console: mint text, boxed labels, red line-work, amber alerts.'],
  ['print', 'Print', 'The 1970s printed look: ink, paper and vermilion.']
];
const uiName = () => (S && UI_STYLE[S.ui] ? S.ui : 'vector');
function applyUI() {
  const n = uiName(), u = UI_STYLE[n];
  const d = document.documentElement; d.dataset.ui = n;
  if (n === 'print') delete d.dataset.dark; else d.dataset.dark = '';
  try { localStorage.setItem('si-ui', n); } catch (e) { }
  const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = u.bar;
  F.setPal(u.fg); setMapPal(u.map);
  HAZF = '700 11px ' + u.mono; SPOT = '700 10px ' + u.mono;
  if (MAP && !$('sheetMap').hidden) mapBuild();
}
// the hangar ship as a wireframe in the dark interfaces (does nothing when nothing changed but the colour)
function wireShip() { if (G && G.wire) G.wire(false); }   // the hangar shows the ship as it is, in every interface
F.initFG(fgc);
let W = 1, H = 1, DPR = 1, Q = 1, qMax = 2, t = 0;
let ship = null; // the 3D ship's measurements: harpoon tips, engines, labelled points, bounding box (metres)
let rocks = [], dust = [], tethers = [], parts = [];
let spawnT = 1, autoT = 4;
let L = norm([-0.8, 0.45, 0.3]);   // where the Sun is, in the first view's axes (flight.js)
let fx = { shake: 0, flash: 0, kick: [0, 0, 0], kv: [0, 0, 0], go: -99, come: -99 }, aims = [], chain = { n: 0, t: -9, win: 6 }, bon = {};
const hang = { open: false, z: 0, sel: 'eng', items: [], pc: [0, 0], dist: 30, daz: 0, del: 0, dk: 1, box: null, gbox: null, tab: 'sys', amt: 1, info: new Set(), sinfo: false, msel: null, hold: false };

// Opened from the Home Screen or in a browser tab (shown in Settings, to help with screen problems)
const STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const viewSize = () => [innerWidth, innerHeight];
function refit() { const [w, h] = viewSize(); if (w !== W || h !== H || Math.min(devicePixelRatio || 1, 2) !== DPR) resize(); }
function resize() {
  if (!BIG.matches) return;   // only the notice is on the screen: measure again when the window grows
  [W, H] = viewSize();
  $('gl').style.width = W + 'px'; $('gl').style.height = H + 'px';   // the picture keeps its true shape: round worlds stay round
  DPR = Math.min(devicePixelRatio || 1, 2);
  Q = Math.min(DPR, qMax);
  if (R) R.resize(Math.round(W * Q), Math.round(H * Q), Q);
  if (G) G.resize(W, H, Math.min(Q, 1.5));
  F.resizeFG(W, H, DPR);
  homeAngle();
  dust = Array.from({ length: Math.round(clamp(W * H / 9000, 40, 110)) }, () => newDust(true));
  if (hang.open) requestAnimationFrame(layoutHangar);
  if (!$('viewer').hidden) Object.assign(view, { x: W / 2, y: H * 0.5, R: fitR(view.id, W, H) });
  else if (!$('cat').hidden) requestAnimationFrame(renderCat);
}
const uiScale = () => clamp(Math.min(W, H) / 430, 0.72, 1.35);
const rockScale = () => clamp(Math.min(W, H) / 500, 0.85, 1.3);
const wide = () => W > 760 && W > H;

// ---------- composition ----------
// Orbit view: the body fills the lower half; the parent planet appears in the sky (true angular size)
// tx: how far the world's north leans away from us (radians); a0: which meridian faces us (longitude + 90 degrees); roll: its own lean on the screen
const VIEW = {
  terra: { tx: -0.2, a0: 1.3 }, lua: { tx: 0.12, a0: 1.57 }, venus: { tx: 0.2, a0: 0 }, marte: { tx: 0.16, a0: 0.42 },
  mercurio: { tx: -0.3, a0: -1.1 }, ceres: { tx: -0.25, a0: -0.4 }, jupiter: { tx: 0.24, a0: 0.75 }, io: { tx: 0.25, a0: 3.5 },
  europa: { tx: 0.12, a0: 3.1 }, ganimedes: { tx: -0.2, a0: -0.96 }, calisto: { tx: -0.2, a0: 0.75 }, saturno: { tx: -0.42, a0: 1, hero: 1 },
  tita: { tx: 0.3, a0: 0 }, encelado: { tx: 0.95, a0: 0.3 }, urano: { tx: -0.62, a0: 0.7, roll: 1.15 }, miranda: { tx: 1.05, a0: 1.2 },
  neptuno: { tx: 0.3, a0: 2.35 }, tritao: { tx: 0.5, a0: 1.6 }, plutao: { tx: -0.32, a0: 4.75 }, sol: { tx: 0.25, a0: 0.6 },
  proxb: { tx: 0.35, a0: 0 }, barnb: { tx: 0.5, a0: 0.8 }, epserib: { tx: 0.3, a0: 0.4 }, tauf: { tx: 0.3, a0: 1.2 }, trap1e: { tx: 0.35, a0: 0 }
};
// what lies behind each world: the galactic longitude and latitude at the middle of the screen, and how the Milky Way leans there.
// All real places on the sky, a different stretch for each world: the ship's orbit can face any way
const SKYAT = {
  terra: [8, 17, -24], lua: [284, 13, 18], mercurio: [195, 42, 0], venus: [78, -14, 32], marte: [206, -13, 38], ceres: [163, -27, -30],
  jupiter: [332, -13, 48], io: [354, 17, -58], europa: [121, -20, 25], ganimedes: [48, 12, -48], calisto: [300, 9, -34], saturno: [25, -15, 14],
  tita: [2, -7, 80], encelado: [280, -30, 30], urano: [103, 13, -36], miranda: [303, -36, 0], neptuno: [265, -9, -22], tritao: [70, 5, 66],
  plutao: [12, -16, 36], sol: [90, 60, 0], heliopausa: [16, 9, 22]
};
if (PACK) { Object.assign(VIEW, PACK.view); Object.assign(SKYAT, PACK.sky.at); }
const comp = () => ({ ship: [W * 0.5, H * (W < H ? 0.44 : 0.47)] });
// how large a world stands ahead of the ship in its orbit: its radius on the screen of the first view
const orbitR = id => VIEW[id].hero ? Math.min(W, H * 0.75) * 0.19 : Math.min(W, H) * (parentOf(id) ? 0.3 : 0.36);
const tripP = () => S.trip ? clamp((Date.now() - S.trip.t0) / S.trip.dur, 0, 1) : 0;
// ---------- the flight (flight.js): how the sky is turned, where the Sun is and where the worlds are, all in one space ----------
let nav = null, FLT = null, fltKey = '', FENV = null;
function flightEnv() {
  const key = W + 'x' + H; if (FENV && FENV.key === key && FENV.calm === calm.matches) return FENV;
  const nz = noseAt(), c = comp().ship, off = Math.hypot(nz.x - c[0], nz.y - c[1]), memo = {};
  return FENV = {
    key: key + (calm.matches ? 'c' : ''), N: vnorm(M3.mv(Q0, [1, 0, 0])), calm: calm.matches, sys: sysOf,
    parent: parentOf,
    // a pack's worlds can say which way their sunlight comes from, how high their sun stands, where the ship settles,
    // where their giant planet hangs, and which small moons they have (2.6 times their true size)
    side: id => BODIES[id].side, zeta: id => BODIES[id].zeta, settle: id => BODIES[id].settle, rise: id => BODIES[id].rise,
    moons: id => (BODIES[id].moonIds || []).map(m => { const b = BODIES[m]; return { id: m, psi: b.psi, lift: b.lift, r: b.r / b.R / 2.6 }; }),
    body: id => memo[id] != null ? memo[id] : memo[id] = LOOK[id] && VIEW[id] ? angR(orbitR(id), off, focal()) : 0,
    // a planet seen from its moon: 1.9 times its true size, so that even the Earth from the Moon is a disc and not a dot
    parentR: m => { const P = BODIES[BODIES[m].parent]; return clamp(1.9 * Math.asin(Math.min(0.9, P.R / BODIES[m].r)), 0.012, 0.52); },
    sky: id => M3.mul(P0C(), (isV2(id) && S.skyM) || skyBehind(id) || M3I),
    starSky: tr => M3.mul(P0C(), rotTo(skyW(tr.jump ? PACK.sky.way(tr.from, tr.to) : vnorm(vsub(PX(tr.to), PX(tr.from))), skyLon()), velW()))
  };
}
const navNow = () => nav && nav.id === S.loc ? nav : (nav = homeNav(flightEnv(), S.loc));
// the moment's picture; worked out once a frame
function flight() {
  const k = t + '|' + S.loc + '|' + (S.trip ? S.trip.t0 : '') + '|' + W + 'x' + H + calm.matches;
  if (k === fltKey && FLT) return FLT;
  fltKey = k;
  FLT = S.trip ? tripState(S.trip, flightEnv(), tripP() * S.trip.dur / 1000) : orbitState(navNow(), flightEnv());
  FLT.M = M3.mul(M3.tr(P0C()), FLT.K);
  return FLT;
}
const poses = () => flight().bodies;
// the turn of each world's own axes, and which meridian faces us. Next to the ship's orbit its own spin is slow
const baseOf = id => { const v = VIEW[id] || { tx: -0.2 }; return M3.mul(M3.Rx(v.tx), M3.Rz(-(v.roll != null ? v.roll : 0.15 * (BODIES[id].tilt || 0) * Math.PI / 180))); };
const spinOf = id => ((VIEW[id] || {}).a0 || 0) - t * 0.0005 * (BODIES[id].spin || 1);
const auOf = id => id === 'heliopausa' ? 121 : BODIES[id].v2 ? lightOf(id).au : helioA(id);
const auAt = p => Math.exp(lerp(Math.log(auOf(S.trip.from)), Math.log(auOf(S.trip.to)), p));
const sunAU = () => (S.trip && S.trip.star) || (!S.trip && isV2(S.loc)) ? sunNow().au : S.trip ? auAt(tripP()) : auOf(S.loc);

// ---------- Volume II: other stars ----------
const isV2 = id => !!(BODIES[id] && BODIES[id].v2);
// in the pack's galaxy, where no real distance or date applies
const inP = () => inX(S.loc);
const inV2 = () => inP() ? false : S.trip ? !!S.trip.star : isV2(S.loc) || S.loc === 'heliopausa';
const starLum = st => st.rs * st.rs * Math.pow(st.teff / 5772, 4);
const SOL = { teff: 5772, rs: 1, a: 121 };
// a star seen from where you are: its light as if it were the Sun at some distance (au), its size in the sky (radians) and colour
function lightOf(id) {
  const b = BODIES[id];
  if (!b.v2) { const au = id === 'heliopausa' ? 121 : helioA(id); return { au, disk: 0.00465 / au, col: null }; }
  if (b.deep && !b.star) return { au: 1e6, disk: 0, col: null, none: 1 };
  const st = b.star;
  return { au: st.a / Math.sqrt(starLum(st)), disk: 0.00465 * st.rs / st.a, col: kelvin(st.teff) };
}
function sunNow() {
  if (!S.trip) return lightOf(S.loc);
  if (!S.trip.star) { const au = auAt(tripP()); return { au, disk: 0.00465 / au, col: null }; }
  // between the stars: whichever star is brighter, the one left behind or the one ahead
  if (S.trip.jump) {   // the nearer star of the two, falling behind or coming up
    const p = tripP(), q = lightOf(p < 0.5 ? S.trip.from : S.trip.to), el = Math.min(p, 1 - p) * S.trip.dur / 1000, k = 1 + (el / 1.4) ** 3;
    return { ...q, au: q.au * k, disk: q.disk / k };
  }
  const tr = S.trip, f = tripF(), dAU = tr.pr.d * 63241;
  const end = (id, x) => {
    const b = BODIES[id], st = b.v2 ? b.star : SOL; if (!st) return null;
    const r = Math.max(st.a, x * dAU);
    return { au: r / Math.sqrt(starLum(st)), disk: 0.00465 * st.rs / r, col: b.v2 ? kelvin(st.teff) : null };
  };
  const A = end(tr.from, f), B = end(tr.to, 1 - f);
  return A && (!B || A.au < B.au) ? A : B || { au: 1e6, disk: 0, col: null, none: 1 };
}
// the light on the planets: warmer around red dwarfs (only partly: the eye adapts)
const tintOf = c => c ? c.map(x => lerp(1, x, 0.55)) : null;
// Earth's clock runs on while the ship's runs slow
const earthDays = () => S.days + (S.ex || 0) + (S.trip ? (S.trip.star && !S.trip.jump ? stateAt(S.trip.pr, tripP()).e * 365.25 : tripP() * S.trip.days) : 0);
const earthYear = (extra = 0) => fYear(S.born, earthDays() + extra);
// how the sky shows the speed on a pack's jump: up a few seconds after the burn, down before the world comes up
const jumpB = () => { const T = S.trip.dur / 1000, el = tripP() * T; return 0.9 * sstep(5, 11, el) * (1 - sstep(T - 13, T - 8, el)); };
const betaNow = () => S.trip && S.trip.star ? (S.trip.jump ? jumpB() : stateAt(S.trip.pr, tripP()).b) : 0;
// a second sun: where it stands, given the first, and its light. It turns with the sky like everything else
function sun2At(id, Lm) {
  const s = BODIES[id] && BODIES[id].star2; if (!s) return null;
  return { L: M3.mv(rotAx(axis(flightEnv(), id), s.sep * Math.PI / 180), Lm), au: s.a / Math.sqrt(starLum(s)), disk: 0.00465 * s.rs / s.a, col: kelvin(s.teff) };
}
function drawSun2(s, v, x0, y0, f, kz, k) {
  if (!s || v[2] > -0.03 || k <= 0.002) return;
  const M = Math.max(W, H);
  R.drawSun(x0 + f * v[0] / -v[2], y0 - f * v[1] / -v[2], s.disk * M * kz, (22 + 70 / Math.sqrt(s.au)) * uiScale() * kz, clamp(1.25 / Math.sqrt(s.au), 0.07, 1.5) * k, s.col);
}
// the Galactic centre (1) or the space between galaxies (2) on the sky, and how much of it shows (g)
function deepNow() {
  // a place with a black hole shows the hole itself (hole.js); the painted glow is only the fallback
  const k = id => { const b = BODIES[id]; return !b || !b.deep || b.deep > 2 || (b.hole && holeOn()) ? 0 : b.deep; };
  if (!S.trip) return { kind: k(S.loc), g: k(S.loc) ? 1 : 0 };
  if (!S.trip.star) return { kind: 0, g: 0 };
  const p = tripP(), a = k(S.trip.from), b = k(S.trip.to);
  if (b && p > 0.5) return { kind: b, g: sstep(0.86, 1, p) };
  if (a) return { kind: a, g: 1 - sstep(0, 0.14, p) };
  return { kind: 0, g: 0 };
}
function region() {
  if (!S.trip) return BODIES[S.loc].local;
  const { from, to } = S.trip;
  // between the stars: the systems at either end, and almost nothing in between
  if (S.trip.star) { const p = tripP(); return p < 0.05 ? BODIES[from].local : p > 0.95 ? BODIES[to].local : 'cruise'; }
  if (to === 'heliopausa' || from === 'heliopausa') return 'interstellar';
  if (sysOf(from) === sysOf(to)) return BODIES[to].local;
  const a1 = helioA(from), a2 = helioA(to), lo = Math.min(a1, a2), hi = Math.max(a1, a2);
  if (hi < 1.05 && lo > 0.95) return 'cislunar';
  if (hi >= 35) return 'kuiper';
  if (lo < 3.3 && hi > 2.0) return 'belt';
  if (hi <= 1.6) return 'inner';
  return 'outer';
}
// Music: warm near the Sun, darker among the giants, sparse beyond Neptune
function moodNow() { const au = sunAU(); return au > 25 ? 'deep' : au > 2.6 ? 'outer' : 'home'; }
const missionDay = () => S.days + (S.trip ? tripP() * S.trip.days : 0);
const ageNow = () => S.age + missionDay() / 365.25;

// ---------- 3D: metres, the ship at the origin with its nose along +x and +y up ----------
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vsc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vlen = a => Math.hypot(a[0], a[1], a[2]);
const vnorm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// the camera circles the ship: drag to turn it, pinch or scroll to move in and out
// the first angle looks over the ship's shoulder, far enough behind it that its course, and the planet ahead, is on screen
let AZ0 = -1.07; const EL0 = 0.1, HAZ = 0.58, HEL = 0.24;
// the hangar looks at the ship from the side for its systems, and from behind and above for the truss of modules
const hAz = () => HAZ, hEl = () => HEL;
// the camera starts as far out as it goes: the ship small against the world. Further out than this it would vanish
const DK0 = 3;
const cam3 = { az: AZ0, el: EL0, dk: DK0, taz: AZ0, tel: EL0, tdk: DK0, idle: 0 };
const d0 = () => ship ? 12 + 1.3 * ship.len : 25;
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// two unit vectors at right angles to u
const perp2 = u => { const a = vnorm(vcross(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [a, vcross(u, a)]; };
const shipT = () => ship ? ship.box[0].map((a, i) => (a + ship.box[1][i]) / 2) : [0, 0, 0];
// the camera's axes in the world: rows x (right), y (up), z (back towards the camera)
function camBasis(az, el) {
  const z = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], x = [Math.cos(az), 0, -Math.sin(az)];
  return [x, [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z];
}
let Q0 = camBasis(AZ0, EL0);
// how far the course sits to the side of the ship on screen sets the angle: tan = focal / offset
function homeAngle() {
  const was = AZ0, dx = (W < H ? 0.2 : 0.25) * W;
  AZ0 = -Math.atan(focal() / (dx * Math.cos(EL0))); Q0 = camBasis(AZ0, EL0);
  if (typeof cam3 !== 'undefined' && Math.abs(cam3.az - was) < 1e-6 && Math.abs(cam3.taz - was) < 1e-6) cam3.az = cam3.taz = AZ0;
}
// the ship's course (+x in the world), on the screen of the first angle: the planets sit straight ahead on it
// the chart is centred in the space the panel leaves free: to its left on a wide screen, above it on an upright one
// the chosen world sits a little left of centre on a wide screen (the card is to its right), above the card on an upright one
function mapFit() {
  const wide = W > 760 && W > H, gt = parseFloat(getComputedStyle(document.body).getPropertyValue('--gt')) || 12;
  let X = W / 2, Y = H / 2;
  if (wide) {   // the middle of the free space left of the sidebar
    const r = $('sheetMap').getBoundingClientRect(), gx = parseFloat(getComputedStyle(document.body).getPropertyValue('--gx')) || 16;
    X = r.width > 0 ? (gx + r.left) / 2 : W * 0.4; Y = (gt + 46 + H) / 2;
  }
  else { const r = $('sheetMap').getBoundingClientRect(), top = $('mapBar').getBoundingClientRect().bottom + 6; Y = (top + Math.max(top + 80, r.top)) / 2; }
  MAP.view.offX = W / 2 - X; MAP.view.offY = H / 2 - Y;
  const c = $('sheetMap').getBoundingClientRect(); MAP.view.avoid = [c.left - 50, c.top - 8, c.right + 50, c.bottom];
}
// ---------- the look: photographic light with a touch of film halation (?art=0..3 still picks the older looks, for tests) ----------
const ART_Q = new URLSearchParams(location.search).get('art'), ART = ART_Q == null ? 3 : +ART_Q;
const ARTP = {
  0: { mode: 0, spk: 0, spkS: 1, bloomK: 0, thr: 0.55 },
  1: { mode: 1, spk: 1, spkS: 4, bloomK: 0.75, thr: 0.4, relief: 0.9 },
  2: { mode: 2, spk: 3, spkS: 2.2, bloomK: 1.0, thr: 0.38, relief: 0.45 },
  3: { mode: 3, spk: 2, spkS: 3.2, bloomK: 0.6, thr: 0.5, relief: 0.3, halo: 0.45 }
};
window.__artO = window.__artO || {};
function artFrame(still) {
  const P = Object.assign({}, ARTP[ART] || ARTP[3]);
  const lv = gfxLevel();
  if (lv < 2) { P.bloomK = 0; P.halo = 0; P.spk = 0; P.relief = (P.relief || 0) * 0.5; P.lite = true; }   // the slow levels skip the glow passes
  else if (S.halo === false) { P.bloomK = 0; P.halo = 0; }                                    // Settings: no glow round bright light
  let zoom = 0;
  const nz = noseAt();
  // the light tunnel on star trips (an artistic touch, Settings can turn it off): it grows with the speed, already
  // plain at the fusion drive's 3% of light speed and full from about half of it. The renderer aims it along the
  // ship's course on the sky, whichever way the camera looks
  if (!still && S.trip && S.trip.star && ART > 0 && S.tunnel !== false) zoom = 0.45 * clamp(Math.sqrt(betaNow() / 0.5), 0, 1);
  Object.assign(P, { zoom, spin: 0, apex: [nz.x, nz.y], pivot: [W * 0.12, -H * 0.9], t: (t * 37) % 100, warp: lv < 2 ? 0.5 : 1 }, window.__artO);
  if (R && R.setArt) R.setArt(P);
  if (G && G.setArt) G.setArt(P.mode, P.t);
}
function noseAt() {
  const c = comp().ship, f = focal(), d = M3.mv(Q0, [1, 0, 0]);
  return { x: c[0] + f * d[0] / -d[2], y: c[1] - f * d[1] / -d[2] };
}
const CV = { pos: [0, 0, 25], rows: Q0, f: 1, cx: 0, cy: 0, rel: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
let lookNow = 0;
function viewAt(az, el, dist, cx, cy, T = shipT()) {
  const rows = camBasis(az, el), z = rows[2];
  return { pos: [T[0] + z[0] * dist, T[1] + z[1] * dist, T[2] + z[2] * dist], rows, f: focal(), cx, cy };
}
// a point in the world -> [x, y] on screen and its depth in front of the camera (NaN behind it)
function project(v, p) {
  const d = [p[0] - v.pos[0], p[1] - v.pos[1], p[2] - v.pos[2]], r = v.rows;
  const z = -vdot(r[2], d);
  if (z < 0.05) return [NaN, NaN, z];
  return [v.cx + v.f * vdot(r[0], d) / z, v.cy - v.f * vdot(r[1], d) / z, z];
}
const proj = p => project(CV, p);
// the direction in the world under a point on the screen
function rayDir(x, y, v = CV) { const r = v.rows, a = (x - v.cx) / v.f, b = -(y - v.cy) / v.f; return vnorm([0, 1, 2].map(i => r[0][i] * a + r[1][i] * b - r[2][i])); }
// ---------- the cockpit: the pilot's eyes. Drag to turn your head, pinch to zoom, double tap to look ahead again ----------
// p goes from 0 (outside) to 1 (in the seat); yaw turns the head to the left, pitch up
const pilotOf = { sh: null, o: null };
const ck = { on: false, p: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, zoom: 1, tzoom: 1 };
const CK_YAW = 2.6, CK_UP = 1.25, CK_DOWN = -0.95;
const ckReady = () => !!(ship && ship.eye);
// the same field of view as the cockpit pictures on the iPad (about 100° across), scaled by the screen's area
const ckFocal = () => 470 * Math.sqrt((W * H) / (1158 * 756));
// ---------- weight: the camera is held on a soft spring ----------
// A catch tugs it, a departure lets the ship pull ahead before it follows, an arrival starts close and drifts back
// to show where you are. With "reduce motion" on in the system, none of this moves
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wob = (s, a) => Math.sin(t * 37 + s) * 0.5 + Math.sin(t * 23.3 + s * 2.1) * 0.35 + Math.sin(t * 61.7 + s * 3.7) * 0.15 * a;
function tug(dir, k) { if (calm.matches) return; const l = vlen(dir) || 1; for (let i = 0; i < 3; i++) fx.kv[i] += dir[i] / l * k; }
function springStep(dt) {
  const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) { fx.kv[i] += (-120 * fx.kick[i] - 9 * fx.kv[i]) * h; fx.kick[i] += fx.kv[i] * h; }
}
const smooth = u => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const surge = u => u <= 0 || u >= 1 ? 0 : u < 0.28 ? smooth(u / 0.28) : 1 - smooth((u - 0.28) / 0.72);
// dust and chips off a rock, in the 3D scene: k scales the amount
function shed(o, k, opt = {}) {
  if (!G || !G.dust || !(o.z > 0.3)) return;
  const r = Math.max(0.35, o.rad * (o.scale || 1)), ty = o.type === 'rubble' ? 'C' : o.type;
  if (opt.dust !== 0) G.dust({ p: opt.p || o.p, v: o.v, n: Math.round((opt.dust || 10) * k), r: r * 0.7, sp: r * (opt.sp || 1.1), s: r * (opt.s || 0.9), life: opt.life || 1.5, type: ty, dir: opt.dir }, t);
  if (opt.chips) G.chips({ p: opt.p || o.p, v: o.v, n: Math.round(opt.chips * k), r: r * 0.6, sp: r * (opt.sp || 1.1) * 1.6, s: r * 0.13, life: (opt.life || 1.5) * 1.3, type: ty, dir: opt.dir }, t);
}
function setCockpit(on) {
  on = !!on && ckReady();
  if (on === ck.on) return;
  ck.on = on;
  if (on) { ck.yaw = ck.tyaw = 0; ck.pitch = ck.tpitch = 0; ck.zoom = ck.tzoom = 1; }
  const b = $('bCk'); if (b) { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Back outside the ship' : 'Look from the cockpit'); b.title = (on ? 'Back outside' : 'Cockpit view') + ' (C)'; }
  document.body.classList.toggle('inck', on);
  lastAct = t; sfx.tap();
}
function camStep(dt) {
  cam3.idle += dt;
  const k = 1 - Math.exp(-dt * 2.4);
  cam3.az += (cam3.taz - cam3.az) * k; cam3.el += (cam3.tel - cam3.el) * k; cam3.dk += (cam3.tdk - cam3.dk) * k;
  const e = ease(hang.z), c = comp().ship;
  const still = calm.matches, go = still ? 0 : surge((t - fx.go) / 5), cu = 1 - (still ? 0 : Math.max(1 - smooth((t - fx.come) / 5.5), S.trip ? smooth(1 - (1 - tripP()) * S.trip.dur / 6000) : 0)), sh = still ? 0 : fx.shake * fx.shake;
  const az = cam3.az + wrapPi(hAz() + hang.daz - cam3.az) * e + (1 - cu) * 0.3 * (1 - e), el = lerp(cam3.el, hEl() + hang.del, e) - (1 - cu) * 0.08 * (1 - e);
  const dist = lerp(d0() * cam3.dk * (1 - 0.5 * (1 - cu)) * (1 - 0.12 * go), hang.dist * hang.dk, e);
  const T = shipT(), D1 = dist * (1 - e); springStep(dt);
  T[0] -= go * D1 * 0.11;
  for (let i = 0; i < 3; i++) T[i] += fx.kick[i] * D1 + (sh > 0 ? wob(i * 7, 1) * sh * dist * 0.006 : 0);
  Object.assign(CV, viewAt(az, el, dist, lerp(c[0], hang.pc[0], e), lerp(c[1], hang.pc[1], e), T));
  // into the cockpit: over the canopy and down into the seat; the head turns as you drag
  if (ck.on && !ckReady()) ck.on = false;
  ck.p = clamp(ck.p + (ck.on ? 1 : -1) * dt / 1.1, 0, 1);
  const kk = 1 - Math.exp(-dt * 10);
  ck.yaw += (ck.tyaw - ck.yaw) * kk; ck.pitch += (ck.tpitch - ck.pitch) * kk; ck.zoom += (ck.tzoom - ck.zoom) * kk;
  if (ck.p > 0 && ckReady()) {
    const E = ck.p * ck.p * (3 - 2 * ck.p), by = bobY();
    const P2 = [ship.eye[0], ship.eye[1] + by, ship.eye[2]], P1 = [P2[0] - 3.2, P2[1] + 2.2, P2[2]], P0 = CV.pos, u = 1 - E;
    CV.pos = [0, 1, 2].map(i => u * u * P0[i] + 2 * u * E * P1[i] + E * E * P2[i]);
    const azI = -Math.PI / 2 + ck.yaw + wob(1, 1) * sh * 0.004 + fx.kick[2] * 0.25, elI = -ck.pitch + wob(9, 1) * sh * 0.005 + fx.kick[1] * 0.25;
    CV.rows = camBasis(az + wrapPi(azI - az) * E, lerp(el, elI, E));
    CV.f = lerp(CV.f, ckFocal() * ck.zoom, E); CV.cx = lerp(CV.cx, W / 2, E); CV.cy = lerp(CV.cy, H / 2, E);
  }
  CV.rel = M3.mul(CV.rows, M3.tr(Q0));
}
// the camera has no home: it stays where you leave it. A new mission starts at the first angle; R or a double tap
// only bring the zoom back
function recentre(now, full) {
  if (ck.on) { ck.tyaw = 0; ck.tpitch = 0; ck.tzoom = 1; if (now) { ck.yaw = ck.pitch = 0; ck.zoom = 1; } if (!full) return; }
  if (full) { cam3.taz = cam3.az + wrapPi(AZ0 - cam3.az); cam3.tel = EL0; }
  cam3.tdk = DK0;
  if (now) { cam3.az = cam3.taz; cam3.el = cam3.tel; cam3.dk = DK0; }
}
function orbitBy(dx, dy) {
  lastAct = t;
  const k = 0.0065; cam3.idle = 0;
  if (ck.on && !hang.open) {
    const a = 1 / Math.max(1, CV.f);
    ck.yaw = ck.tyaw = clamp(ck.tyaw + dx * a, -CK_YAW, CK_YAW); ck.pitch = ck.tpitch = clamp(ck.tpitch + dy * a, CK_DOWN, CK_UP);
    return;
  }
  if (hang.open) { hang.daz -= dx * k; hang.del = clamp(hang.del + dy * k, -1.2 - hEl(), 1.25 - hEl()); return; }
  cam3.az -= dx * k; cam3.taz = cam3.az;
  cam3.el = cam3.tel = clamp(cam3.el + dy * k, -1.2, 1.25);
}
function zoomCam(f) {
  cam3.idle = 0;
  if (ck.on && !hang.open) { ck.tzoom = clamp(ck.tzoom / f, 0.75, 2.6); return; }
  if (hang.open) { hang.dk = clamp(hang.dk * f, 0.5, 2.5); return; }
  const lo = ship ? (ship.rad + 3) / d0() : 0.4;
  cam3.dk = cam3.tdk = clamp(cam3.dk * f, lo, DK0);
}

// ---------- objects ----------
// fine grit around the ship: specks when you are still, streaks while you travel
// how fast the ship seems to go, 0 to 1: it picks up speed as it leaves and brakes as it arrives
const paceNow = () => { if (!S.trip) return 0; const T = S.trip.dur / 1000, el = tripP() * T; return smooth(el / 5) * smooth((T - el) / 7); };
const dustV = () => [-(0.05 + 1.05 * paceNow()) * d0(), 0, 0];
function newDust(init) {
  const D = d0(), T = shipT();
  return { p: [T[0] + (init ? rnd() * 2 - 1 : 1) * 2.6 * D, T[1] + (rnd() * 2 - 1) * 1.3 * D, T[2] + (rnd() * 2 - 1.3) * 2 * D], a: 0.12 + rnd() * 0.4 };
}
function pick(mix) {
  let r = rnd(), last = null;
  for (const k in mix) { last = k; if ((r -= mix[k]) < 0) return k; }
  return last;
}
// rare specimens: a few in every thousand objects, only in their own regions
const BASE = ['S', 'M', 'C', 'C', 'comet', 'S', 'S', 'D', 'V', 'S'];
function pickSpec(reg) {
  reg = (REGIONS[reg] && REGIONS[reg].like) || reg;
  const force = !S.hints.rare1 && S.trip && S.caught >= 4;
  const x = rnd(), oL = 1 / TIERS.L.odds, oV = oL + 1 / TIERS.V.odds, oR = oV + 1 / TIERS.R.odds;
  const tier = x < oL ? 'L' : x < oV ? 'V' : x < oR ? 'R' : null;
  if (!tier && !force) return null;
  for (const tr of tier ? [tier] : ['R', 'V', 'L']) {
    const list = SPECIMENS.filter(p => p.tier === tr && inRegion(p, reg) && (!force || p.how === 'C'));
    if (!list.length) continue;
    // ones you have not found yet come up twice as often
    let w = rnd() * list.reduce((a, p) => a + (S.spec[p.n] ? 1 : 2), 0);
    for (const p of list) { w -= S.spec[p.n] ? 1 : 2; if (w < 0) { if (force) S.hints.rare1 = 1; return p; } }
  }
  return null;
}
const heavyD = type => type === 'M' ? 4.5 : 7.5;
// does a rock on this path miss the ship?
function clearOfShip(p, v, rad) {
  if (!ship) return true;
  const [a, b] = ship.box, T = shipT(), u = vnorm(v), w = vsub(T, p), k = vdot(w, u), c = vsub(w, vsc(u, k));
  const half = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2];
  // closest approach to the middle of the ship, against the ship's size across the path
  const across = Math.hypot(half[1] * Math.abs(c[1]) / (vlen(c) || 1), half[2] * Math.abs(c[2]) / (vlen(c) || 1), half[0] * Math.abs(c[0]) / (vlen(c) || 1));
  return vlen(c) > across + rad + 2;
}
// a rock crosses the part of space the camera is looking at: pick a point in view, at some depth, and start the rock
// back along its path, out of sight
function throughView(rad, v, k0, k1) {
  const V = CV, D = d0(), u = vnorm(v);
  for (let i = 0; i < 16; i++) {
    const depth = D * (k0 + (k1 - k0) * rnd()), x = W * (0.12 + 0.76 * rnd()), y = H * (0.14 + 0.56 * rnd());
    const r = rayDir(x, y, V);
    let p = vadd(V.pos, vsc(r, depth / -vdot(r, V.rows[2]))), ok = false;
    for (let j = 0; j < 30; j++) {
      p = vsub(p, vsc(u, D * 0.3));
      const sc = project(V, p);
      if (!(sc[2] > 0)) break; // the path comes from behind the camera
      const m = rad * V.f / sc[2] + 8;
      if (sc[0] > W + m || sc[0] < -m || sc[1] < -m || sc[1] > H + m) { ok = true; break; }
    }
    if (ok && clearOfShip(p, v, rad) && clearOfCam(p, v, V.pos, D * 0.5 + rad)) return p;
  }
  return null;
}
// a direction within `cone` radians of `a`
function coneDir(a, cone) {
  const [b, c] = perp2(a), th = rnd() * 2 * Math.PI, cz = 1 - rnd() * (1 - Math.cos(cone)), sn = Math.sqrt(1 - cz * cz);
  return vnorm(vadd(vsc(a, cz), vadd(vsc(b, sn * Math.cos(th)), vsc(c, sn * Math.sin(th)))));
}
// the usual camera sits behind the ship, so rocks drift toward it: keep their paths away from the lens
function clearOfCam(p, v, cam, r) {
  const u = vnorm(v), w = vsub(cam, p), k = Math.max(0, vdot(w, u));
  return vlen(vsub(w, vsc(u, k))) > r;
}
// Now that the camera can turn, part of the rocks come from anywhere around the ship: in flight mostly from ahead
// (you fly into them), in orbit from every side, as orbital debris crosses at every angle
function around(rad, sp) {
  const D = d0(), T = shipT();
  for (let i = 0; i < 14; i++) {
    let u;
    if (S.trip) { const th = rnd() * 2 * Math.PI, c = 1 - rnd() * (1 - Math.cos(1.3)), sn = Math.sqrt(1 - c * c); u = [c, sn * Math.cos(th), sn * Math.sin(th)]; }
    else { const az = rnd() * 2 * Math.PI, el = (rnd() * 2 - 1) * 0.75; u = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)]; }
    // it misses the ship by half its length to nearly twice
    const [a, b] = perp2(u), th = rnd() * 2 * Math.PI, m = D * (0.5 + 1.3 * rnd());
    const v = vsc(u, -sp);
    let p = vadd(vadd(T, vsc(u, D * 3.1)), vadd(vsc(a, Math.cos(th) * m), vsc(b, Math.sin(th) * m)));
    if (!clearOfShip(p, v, rad) || !clearOfCam(p, v, CV.pos, D * 0.5 + rad)) continue;
    // if it would pop up in plain view, it starts further out, small, and fades in
    const sc = project(CV, p), vis = sc[2] > 0 && sc[0] > -40 && sc[0] < W + 40 && sc[1] > -40 && sc[1] < H + 40;
    if (vis) p = vadd(p, vsc(u, D * 3));
    return { p, v, vis };
  }
  return null;
}
function spawnRock(reg, forced) {
  const spec = forced || pickSpec(reg);
  let type = spec ? BASE[spec.fam] : pick(REGIONS[reg].mix);
  // more of the rocks are rubble piles: loose boulders held together by their own weak gravity, like Itokawa,
  // Bennu and Ryugu. Most asteroids bigger than a few hundred metres are thought to be built like this
  if (!spec && ['C', 'S', 'B', 'Q', 'K'].includes(type) && rnd() < (S.trip ? 0.28 : 0.16)) type = 'rubble';
  const info = ROCKS[type];
  let d = 0, mass;
  if (type === 'debris') mass = 0.5 + rnd() * 3.5;
  else {
    d = spec ? 3 + rnd() * 4 : type === 'rubble' ? 6 + rnd() * 5 : type === 'M' ? 2.2 + 3.3 * Math.pow(rnd(), 1.8) : 2.5 + 7.5 * Math.pow(rnd(), 1.8);
    mass = 4 / 3 * Math.PI * Math.pow(d / 2, 3) * info.d;
  }
  const photo = spec && spec.how === 'P', D = d0();
  // too big to reel in: seen from further away
  const rad = photo ? 7 + rnd() * 5 : type === 'debris' ? 0.7 + rnd() * 1.1 : Math.max(0.6, d / 2);
  const sp = D * (S.trip ? 0.14 : 0.055) * (0.75 + rnd() * 0.5) * (photo ? 0.5 : 1);
  // in flight you fly into them, so they come from ahead; in orbit, debris crosses at every angle
  const v = vsc(S.trip || !started3D() ? coneDir([1, 0, 0], started3D() ? 0.9 : 0.12) : coneDir([1, 0, 0], Math.PI), -sp);
  let ar = started3D() && rnd() < (photo ? 0.3 : S.trip ? 0.35 : 0.4) ? around(rad, sp) : null;
  let p = ar ? ar.p : throughView(rad, v, photo ? 2.2 : 0.55, photo ? 3.2 : 2.6);
  if (!p) { ar = around(rad, sp); if (!ar) return; p = ar.p; }
  addRock({
    type, mass, d, rad, scale: ar && ar.vis ? 0.05 : 1, p, v: ar ? ar.v : v, vr: (rnd() - 0.5) * 0.9, x: W * 2, y: 0, z: -1, r: 0,
    // comet nuclei are fragile: a tug on the tether breaks them, as 73P/Schwassmann–Wachmann broke into dozens of pieces
    split: !spec && type === 'comet',
    seed: 1 + Math.floor(rnd() * 1e6), state: 'free', spec, photo, dist: photo ? Math.round(30 + rnd() * 370) : 0, age: 0,
    heavy: !spec && type !== 'rubble' && type !== 'debris' && d >= heavyD(type)
  });
  if (photo && !S.hints.photo) { S.hints.photo = 1; hint(`Something rare, too big to pull in: ${say('tap it', 'mark it and press {a}')}, and the beam lifts a sample off its surface as it passes.`, 6000); }
}
const started3D = () => S.started && !!ship;
function addRock(o) {
  o.mesh = G ? G.addRock(o, o.spec ? TIERS[o.spec.tier].col : null, o.spec ? SPEC_INK[o.spec.ink] : null) : null;
  rocks.push(o); return o;
}
// rocks that drifted away, were caught or broke up leave the scene
function pruneRocks(keep) { rocks = rocks.filter(o => { if (keep(o)) return true; if (G && o.mesh) G.dropRock(o.mesh); return false; }); }

// ---------- meteoroid streams ----------
// Every few minutes the ship crosses the trail of grit and stones that a comet or a broken asteroid left along
// its orbit: a burst of small, fast stones, all from one direction, in a haze of dust too fine to catch.
const STREAM_BONUS = 1.5, STORM_WARN = 9, STORM_ON = 36;
const storm = { next: 75 + rnd() * 35, phase: null, t: 0, s: null, u: [0.85, 0.5, 0], n: 0, y: { ice: 0, metal: 0, rare: 0 }, spawn: 0, gr: 0, last: '', big: [], spk: 0 };
// a stream thickens as the ship crosses the middle of the trail, then thins out again
const stormProf = () => storm.phase === 'on' ? 0.25 + 0.75 * Math.exp(-Math.pow((storm.t / STORM_ON - 0.5) / 0.2, 2)) : 0;
const stormStage = () => storm.t / STORM_ON < 0.32 ? 'Rising' : storm.t / STORM_ON < 0.68 ? 'Peak' : 'Thinning';
// in flight you cross more of them than in orbit
const stormGap = () => S.trip ? 45 + rnd() * 30 : 210 + rnd() * 120;
let sdust = [];
function stormUpdate(dt) {
  // only counts while you are playing: not behind a card, the catalogue, the viewer or the hangar
  if (modal() || hang.open || !$('card').hidden || !$('setup').hidden || !$('confirm').hidden) return;
  if (!storm.phase && REGIONS[region()].calm) return; // nothing to cross between the stars
  if (!storm.phase) { storm.next -= dt; if (storm.next <= 0) stormWarn(); return; }
  storm.t += dt;
  if (storm.phase === 'warn' && storm.t >= STORM_WARN) {
    storm.phase = 'on'; storm.t = 0; storm.spawn = 0;
    // two or three big stones come through near the peak
    storm.big = Array.from({ length: S.trip ? 3 : 2 }, () => STORM_ON * (0.3 + rnd() * 0.4)).sort((a, b) => a - b);
  }
  else if (storm.phase === 'on') {
    const pr = stormProf();
    storm.spawn -= dt;
    if (storm.spawn <= 0) { if (rocks.length < 32) spawnStreamRock(false); storm.spawn = ((S.trip ? 0.16 : 0.24) + rnd() * 0.14) / pr; }
    while (storm.big.length && storm.t >= storm.big[0]) { storm.big.shift(); spawnStreamRock(true); }
    // the dust of the stream: most of it is grains smaller than sand
    storm.gr += dt * 46 * pr;
    while (storm.gr >= 1) { storm.gr--; sdust.push(newGrain()); }
    // and some of it hits the ship: the outer layer of the shield flashes as grains vaporise on it
    storm.spk -= dt;
    if (storm.spk <= 0 && ship) { storm.spk = (0.4 + rnd() * 0.6) / (2.5 * pr); hullSpark(); }
    if (storm.t >= STORM_ON) { storm.phase = 'tail'; storm.t = 0; }
  } else if (storm.phase === 'tail') {
    // the last stones go by before the tally
    if (storm.t > 5 || !rocks.some(o => o.stream === storm.s && o.state === 'free')) stormEnd();
  }
  renderStorm();
}
function stormWarn() {
  const rg = region(), list = STREAMS[STREAM_OF[REGIONS[rg].like || rg] || 'near'];
  let s = list[Math.floor(rnd() * list.length)];
  if (list.length > 1 && s.name === storm.last) s = list[(list.indexOf(s) + 1) % list.length];
  // the radiant: the point in the sky that all the stones seem to come from, because they fly in parallel.
  // Half the time it is ahead and above, in the usual view; half the time anywhere, and you turn to find it
  let u;
  if (!S.hints.storm || rnd() < 0.5) { const a = (15 + rnd() * 20) * Math.PI / 180; u = vnorm([Math.cos(a), Math.sin(a), (rnd() - 0.5) * 0.12]); }
  else { const az = rnd() * 2 * Math.PI, el = (rnd() * 2 - 1) * 0.6; u = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)]; }
  Object.assign(storm, { phase: 'warn', t: 0, s, n: 0, y: { ice: 0, metal: 0, rare: 0 }, u, last: s.name, big: [], spk: 0 });
  play('stream');
  if (!S.hints.storm) { S.hints.storm = 1; hint('A meteoroid stream is coming: small, fast stones, all from one point in the sky, the radiant. Aim well ahead of them.', 9000); }
  else if (!S.hints.radiant && !onScreenDir(u)) { S.hints.radiant = 1; hint('This stream comes from behind you. Follow the red mark at the edge to turn toward its radiant.', 8000); }
  renderStorm();
}
function stormEnd() {
  const y = storm.y, got = [];
  if (y.ice > 0.05) got.push('+' + fT(y.ice) + ' ice');
  if (y.metal > 0.05) got.push('+' + fT(y.metal) + ' metal');
  if (y.rare > 0.004) got.push('+' + fKg(y.rare) + ' rare metals');
  toast(`${storm.s.name} passed · ${storm.n ? plur(storm.n, 'stone') + ' caught' : 'none caught'}${got.length ? ' · ' + got.join(' · ') : ''}`);
  storm.phase = null; storm.next = stormGap();
  renderStorm(); save();
}
// a stream's stones and grit all fly one way, away from the radiant, fast, past the ship on every side
const streamDir = j => vnorm(vadd(vsc(storm.u, -1), [(rnd() - 0.5) * j, (rnd() - 0.5) * j, (rnd() - 0.5) * j]));
function streamPath(rad, dir) {
  const D = d0(), T = shipT(), [a, b] = perp2(dir);
  let pp = T;
  for (let i = 0; i < 10; i++) {
    const th = rnd() * 2 * Math.PI, m = D * (0.3 + 1.5 * Math.sqrt(rnd()));
    pp = vadd(T, vadd(vadd(vsc(a, Math.cos(th) * m), vsc(b, Math.sin(th) * m)), vsc(dir, (rnd() - 0.5) * D)));
    const st = vsub(pp, vsc(dir, D * 3.2));
    if (clearOfShip(pp, dir, rad) && clearOfCam(st, dir, CV.pos, D * 0.35 + rad)) break;
  }
  return vsub(pp, vsc(dir, D * 3.2));
}
function spawnStreamRock(big) {
  const type = pick(storm.s.mix), info = ROCKS[type];
  const d = big ? 5.5 + rnd() * 3 : 2 + 3 * Math.pow(rnd(), 1.3), mass = 4 / 3 * Math.PI * Math.pow(d / 2, 3) * info.d;
  const dir = streamDir(0.06), sp = d0() * (S.trip ? 0.32 : 0.22) * (0.9 + rnd() * 0.3) * (big ? 0.75 : 1), rad = d / 2;
  addRock({ type, mass, d, rad, scale: 1, p: streamPath(rad, dir), v: vsc(dir, sp), vr: (rnd() - 0.5) * (big ? 0.8 : 2), x: W * 2, y: 0, z: -1, r: 0,
    seed: 1 + Math.floor(rnd() * 1e6), state: 'free', spec: null, photo: false, dist: 0, heavy: false, stream: storm.s, big, age: 0,
    // meteoroids are fragile, porous crumbs of their parent: half the big ones break up when the harpoon bites
    split: big && rnd() < 0.5 });
  if (big && !S.hints.big) { S.hints.big = 1; hint('A big stone in the stream: it pays three times as much.', 5000); }
}
function newGrain() {
  const dir = streamDir(0.04), sp = d0() * (S.trip ? 0.4 : 0.3) * (0.9 + rnd() * 0.5);
  return { p: streamPath(0.2, dir), v: vsc(dir, sp), a: 0.15 + rnd() * 0.35, age: 0, life: 6.4 * d0() / sp };
}
// a grain vaporises on the shield: a pinprick of light on the side that faces the radiant
function hullSpark() {
  const pts = [...Object.values(ship.pts), ...ship.tips], T = shipT();
  const cand = pts.map(p => [p, vdot(vnorm(vsub(p, T)), storm.u)]).sort((a, b) => b[1] - a[1]).slice(0, Math.max(2, Math.ceil(pts.length / 2)));
  const p0 = cand[Math.floor(rnd() * cand.length)][0], p = vadd(p0, [(rnd() - 0.5) * 0.8, bobY() + (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.8]);
  const s = proj(p); if (!(s[2] > 0.3)) return;
  for (let i = 0; i < 4; i++) { const a = rnd() * 6.283, v = 10 + rnd() * 40; parts.push({ x: s[0], y: s[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.18 + rnd() * 0.2, s: i ? 1.5 : 3, col: i % 2 ? F.CREAM : F.OCHRE }); }
}
const setTx = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function renderStorm() {
  const e = $('storm'), on = storm.phase === 'warn' || storm.phase === 'on';
  if (e.hidden === on) e.hidden = !on;
  if (!on) return;
  const warn = storm.phase === 'warn', left = (warn ? STORM_WARN : STORM_ON) - storm.t;
  e.classList.toggle('on', !warn);
  // out of the way while a panel is open
  e.classList.toggle('under', SHEETS.some(id => !$(id).hidden));
  setTx('stK', warn ? 'Meteoroid stream ahead' : 'Meteoroid stream');
  setTx('stN', storm.s.name);
  setTx('stS', storm.s.from + '. ' + storm.s.note + '.');
  setTx('stC', warn ? 'In ' + Math.max(1, Math.ceil(left)) + ' s · its stones pay 50% more, and chains last 50% longer' : stormStage() + ' · ' + plur(storm.n, 'stone') + ' caught · ' + Math.max(0, Math.ceil(left)) + ' s');
  $('stBar').style.width = clamp(left / (warn ? STORM_WARN : STORM_ON), 0, 1) * 100 + '%';
}

// ---------- the ship ----------
let tipI = 0;
const bobY = () => Math.sin(t * 0.6) * 0.12;
function beamList(fade) {
  const out = [], st = ship.beam ? ship.beam.st : 0, col = ship.beam ? ship.beam.col : 0x4fb8ff;
  // a little wider when the camera is far back, so it still reads at the default distance
  const w = (0.07 + 0.006 * st) * clamp(vlen(CV.pos) / 14, 1, 6);
  for (const q of tethers) {
    const A = tipW(q.tip); let B, rock = null, k = q.auto ? 0.65 : 1;
    if (q.phase === 'shoot' && q.auto) B = q.hp;
    else if (q.phase === 'shoot' || q.phase === 'miss') { B = vadd(A, vsc(q.u, Math.max(0, q.len))); if (q.phase === 'miss') k *= 0.55; }
    else if (q.rock) {
      const r = q.rock.rad * (q.rock.scale || 1), d = vsub(q.rock.p, A), l = vlen(d) || 1;
      B = vadd(A, vsc(d, Math.max(0, l - r * 0.85) / l)); rock = { p: q.rock.p, r };
    } else continue;
    out.push({ a: A, b: B, col, w, k: k * fade, rock });
  }
  return out;
}
// A rocket brakes with its main engine, so it has to fly tail first: just before the capture the ship turns round, burns,
// and turns its nose back to the world. Electric engines push gently all the way and don't need to. From the pilot's seat
// and in the ship panel the ship keeps still.
const BRAKES = { chem: 1, ntr: 1 };
const brk = { at: -99 };            // when the last braking trip ended
function brakeClock() {             // seconds from the arrival (below 0: still to come), or null
  if (calm.matches) return null;
  if (S.trip) { const T = S.trip.dur / 1000; return !S.trip.star && LOOK[S.trip.to] && T > 26 && BRAKES[UPG.eng.lv[S.lv.eng - 1].kind] ? (tripP() - 1) * T : null; }
  return t - brk.at < 8 ? t - brk.at : null;
}
function flipNow() {
  const c = brakeClock(); if (c == null) return 0;
  return Math.PI * smooth((c + 11) / 4) * (1 - smooth((c - 2.5) / 4)) * (1 - ck.p) * (1 - hang.z);
}
function brakeNow() { const c = brakeClock(); return c == null ? 0 : 0.95 * smooth((c + 6.5) / 0.6) * (1 - smooth((c - 1) / 1.2)); }
// a point of the ship, turned with it about its middle
function shipTurn(p) { const a = flipNow(); if (!a) return p; const c = Math.cos(a), s = Math.sin(a), x = p[0], z = p[2]; return [c * x + s * z, p[1], -s * x + c * z]; }
const tipW = i => { let p = ship.tips[i % ship.tips.length]; if (flipNow()) { const T = shipT(); p = vadd(T, shipTurn(vsub(p, T))); } return [p[0], p[1] + bobY(), p[2]]; };
const nextTip = () => tipI++ % ship.tips.length;
const tetherPt = i => { const s = proj(tipW(i)); return [s[0], s[1]]; };
const ptW = k => { const p = ship.pts[k]; return [p[0], p[1] + bobY(), p[2]]; };
// where a hangar tag points: a system's part, or a module on the truss
function anchorW(k) {
  if (ship.pts[k]) return ptW(k);
  const p = G && G.modSlots ? G.modSlots()[k] : null; return p ? [p[0], p[1] + bobY(), p[2]] : null;
}
// the ship's outline on screen, from the corners of its box
function shipRect(v = CV, withMods, extra) {
  if (v === CV && ck.p > 0.5) return [W * 0.38, H * 0.56, W * 0.62, H * 0.8];
  if (!ship) return [0, 0, 0, 0];
  const mb = extra || (withMods && G && G.modBox ? G.modBox() : null);
  const a = mb ? ship.box[0].map((q, i) => Math.min(q, mb[0][i])) : ship.box[0], b = mb ? ship.box[1].map((q, i) => Math.max(q, mb[1][i])) : ship.box[1];
  const y = bobY(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const X of [a[0], b[0]]) for (const Y of [a[1], b[1]]) for (const Z of [a[2], b[2]]) {
    const s = project(v, [X, Y + y, Z]); if (!(s[2] > 0)) continue;
    x0 = Math.min(x0, s[0]); y0 = Math.min(y0, s[1]); x1 = Math.max(x1, s[0]); y1 = Math.max(y1, s[1]);
  }
  return x0 > x1 ? [0, 0, 0, 0] : [x0, y0, x1, y1];
}
// the one ship, the Lark. Its parts change only when a system reaches a new stage, so the build is keyed on the
// first level of each system's stage, not the level itself
const SHIP_ID = 'lark';
function shipModel() {
  const q = k => STAGES[k][stageOf(k, S.lv[k] || 1)][0];
  return SHIP_ID + '@e' + q('eng') + 't' + q('tank') + 's' + q('shield') + 'g' + q('grab') + (S.paint && LIVERIES[S.paint] ? '/L=' + S.paint : '');
}
function applyShip(force) {
  if (!G) return;
  if (G.setMods) G.setMods(S.mods || {}, true);   // the counts only: the build below puts the modules in
  ship = G.setShip(shipModel(), S.ship || 'KESTREL', pad2(S.mission || 1), force);
  document.body.classList.toggle('noeye', !ckReady());
}
function syncMods() { if (G && G.setMods) { G.setMods(S.mods || {}); if (G.info) ship = G.info; } }

// ---------- capture ----------
const grabLv = () => UPG.grab.lv[S.lv.grab - 1];
// completed families give small bonuses
const famDone = i => SPECIMENS.every(p => p.fam !== i || S.spec[p.n]);
function calcBonus() {
  const d = FAMILIES.map((_, i) => famDone(i));
  bon = { speed: d[0] ? 1.2 : 1, metal: d[1] ? 1.1 : 1, rare: d[2] ? 1.1 : 1, ice: d[3] ? 1.1 : 1, cables: d[4] ? 1 : 0, chain: d[5] ? 1 : 0,
    tension: d[6] ? 0.75 : 1, auto: d[7] ? 0.9 : 1, ref: d[8] ? 1.2 : 1, star: d[9], done: d };
}
calcBonus();
const cables = () => grabLv().cables + bon.cables;
// the harpoon reaches about three ship-lengths and a bit; it flies at about a ship-length a second
const range = () => d0() * 3.2;
const hSpeed = () => d0() * 1.1 * bon.speed;
const modal = () => !$('rare').hidden || !$('cat').hidden || !$('viewer').hidden;

// ---------- modules: machines that make metal every second ----------
const modN = id => S.mods[id] || 0;
const modsTotal = () => MODULES.reduce((a, m) => a + modN(m.id), 0);
// each milestone (10, 25, 50, 100, 150, 200 of a kind) doubles what that kind makes
const milesOf = n => MILES.filter(x => n >= x).length;
const nextMile = n => MILES.find(x => n < x);
const modRate = (m, n = modN(m.id)) => m.rate * n * Math.pow(2, milesOf(n));
const modCost = (m, n = modN(m.id)) => m.cost * Math.pow(MOD_GROW, n);
// the price of k more, and how many you can afford
const modCostK = (m, k, n = modN(m.id)) => m.cost * Math.pow(MOD_GROW, n) * (Math.pow(MOD_GROW, k) - 1) / (MOD_GROW - 1);
const modMax = (m, metal = S.res.metal, n = modN(m.id)) => Math.max(0, Math.floor(Math.log(metal * (MOD_GROW - 1) / (m.cost * Math.pow(MOD_GROW, n)) + 1) / Math.log(MOD_GROW) + 1e-9));
// a module shows once you have nearly enough for it, or the one before it
const modSeen = i => i === 0 || modN(MODULES[i - 1].id) > 0 || modN(MODULES[i].id) > 0 || S.res.metal >= MODULES[i].cost * 0.4;
// the legacy bonus grows with the cube root of everything ever made: 10% at a thousand tonnes, 100% at a million
const legacyOf = life => Math.floor(10 * Math.cbrt(Math.max(0, life) / 1000));
const legMult = () => 1 + (S.legacy || 0) / 100;
let boostT = 0, boostK = 1;
const prodBase = () => MODULES.reduce((a, m) => a + modRate(m), 0);
const prodRate = () => prodBase() * legMult() * bon.metal * (t < boostT ? boostK : 1);
function buyMod(id, k) {
  const m = MODULES.find(x => x.id === id); if (!m) return false;
  const n = modN(id), want = k === 'max' ? modMax(m) : k, c = modCostK(m, want, n);
  if (want < 1 || c > S.res.metal + 1e-9) { sfx.deny?.(); return false; }
  const before = milesOf(n);
  S.res.metal -= c; S.mods[id] = n + want;
  if (!S.hints.mod1) S.hints.mod1 = 1;
  play('upgrade');
  if (milesOf(n + want) > before) toast(m.name + ' × ' + (n + want) + ' · output doubled');
  syncMods();
  updateHUD(true); save();
  return true;
}
// leaving a world: the modules and the metal stay behind as an outpost, the ship leaves light
function leaveOutpost() {
  const n = modsTotal(), was = S.legacy || 0, now = Math.max(was, legacyOf(S.life));
  // with no modules and only a little metal there is nothing to leave behind: keep it (no dialog was shown)
  if (n === 0 && S.res.metal < 50) { S.legacy = now; return { n, was, now }; }
  S.outposts.push({ at: S.loc, n, metal: Math.round(S.res.metal), rate: prodBase(), day: Math.floor(missionDay()) + 1 });
  S.legacy = now; S.mods = {}; S.res.metal = 0; boostT = 0;
  syncMods();
  return { n, was, now };
}
function launch(rock, auto) {
  rock.state = 'target';
  const tip = nextTip();
  tethers.push({ rock, auto, phase: 'shoot', k: 0, tip, hp: tipW(tip) });
  play('shoot', auto);
}
// when does a harpoon at speed s from 'from' meet a rock drifting at constant velocity?
function intercept(o, from, s) {
  const r = vsub(o.p, from), v = o.v, a = vdot(v, v) - s * s, b = 2 * vdot(r, v), c = vdot(r, r);
  let tt;
  if (Math.abs(a) < 1e-6) tt = -c / b;
  else { const disc = b * b - 4 * a * c; if (disc < 0) return null; const q = Math.sqrt(disc); tt = Math.min(...[(-b - q) / (2 * a), (-b + q) / (2 * a)].filter(x => x > 0).concat(1e9)); }
  if (!(tt > 0) || tt > 1e8) return null;
  return { t: tt, p: vadd(o.p, vsc(v, tt)) };
}
// a harpoon at a chosen rock: it flies straight to where the rock will be when it gets there
function fireAt(o) {
  const tip = nextTip(), from = tipW(tip), sp = hSpeed();
  const ic = intercept(o, from, sp) || { t: vlen(vsub(o.p, from)) / sp, p: o.p.slice() };
  const d = vsub(ic.p, from), l = vlen(d) || 1;
  tethers.push({ auto: false, phase: 'shoot', tip, u: vsc(d, 1 / l), len: 0, max: l + o.rad * 2 + 3, rock: null, lock: o, k: 0 });
  aims.push({ p: ic.p, t: 0, T: ic.t, o });
  play('shoot');
}
// a tap on empty space: the harpoon flies towards that point, out to its full reach
function fireRay(x, y) {
  // from the cockpit the eyes are a metre from the gun, so aim at a point out at the harpoon's reach, where the pilot looks
  const tip = nextTip(), from = tipW(tip), reach = ck.p > 0.5 ? range() * 0.8 : vlen(vsub(shipT(), CV.pos)) * 1.3, pt = vadd(CV.pos, vsc(rayDir(x, y), reach));
  const d = vsub(pt, from), l = vlen(d) || 1;
  tethers.push({ auto: false, phase: 'shoot', tip, u: vsc(d, 1 / l), len: 0, max: range(), rock: null, k: 0 });
  aims.push({ p: pt, t: 0 });
  play('shoot');
}
function segDist3(p, a, b) {
  const v = vsub(b, a), l = vdot(v, v) || 1, k = clamp(vdot(vsub(p, a), v) / l, 0, 1);
  return vlen(vsub(p, vadd(a, vsc(v, k))));
}
function attach(q, o) {
  if (o.type === 'rubble' || o.split) o = scatter(o);
  else { const d = vnorm(vsub(tipW(q.tip), o.p)); shed(o, 1, { p: vadd(o.p, vsc(d, o.rad * 0.8)), dust: 9, chips: 4, dir: vsc(d, 0.7), sp: 0.9 }); }
  if (!q.auto) tug(vsub(o.p, tipW(q.tip)), clamp(0.05 + o.mass / 900, 0.05, 0.22));
  q.rock = o; o.state = 'reel'; q.phase = 'reel'; q.k = 0; q.p0 = o.p.slice(); q.v0 = o.v.slice(); q.ten = 0;
  q.heavy = !!o.heavy; q.dur = q.heavy ? clamp(0.8 + o.mass / 150, 1.6, 4) : 0.8;
  if (q.heavy && !q.auto && !S.hints.heavy) { S.hints.heavy = 1; hint(`Heavy rock: ${say('tap it', 'press {a}')} to pull it in faster. Not too fast, or the beam loses its hold.`, 6000); }
  play('shoot', true);
}
// a rubble pile is loose rocks held by weak gravity, like Bennu and Ryugu: the harpoon scatters it.
// A comet nucleus is weaker still, a fluffy mix of dust and ice: it breaks into a few icy chunks.
// Catch every piece for half as much again.
function scatter(o) {
  const comet = o.type === 'comet', D = d0();
  const n = comet ? 3 + Math.floor(rnd() * 3) : 5 + Math.floor(rnd() * 5), out = [];
  const grp = { n, got: 0, y: { ice: 0, metal: 0, rare: 0 }, name: comet ? 'Comet nucleus' : 'Rubble pile' };
  for (let i = 0; i < n; i++) {
    const dir = vnorm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
    const type = comet ? (rnd() < 0.6 ? 'ice' : 'C') : rnd() < 0.65 ? 'C' : 'S', d = comet ? 1.4 + rnd() * 1.6 : 1 + rnd() * 1.8;
    out.push(addRock({ type, d, mass: 4 / 3 * Math.PI * Math.pow(d / 2, 3) * ROCKS[type].d, rad: d / 2, scale: 1,
      p: vadd(o.p, vsc(dir, o.rad * 0.4)), v: vadd(o.v, vsc(dir, D * (0.08 + rnd() * 0.12))), vb: o.v.slice(), grp,
      vr: (rnd() - 0.5) * 2, seed: 1 + Math.floor(rnd() * 1e6), state: 'free', x: o.x, y: o.y, z: o.z, r: 0, age: 0, stream: o.stream }));
  }
  o.state = 'gone';
  shed(o, 1, { dust: comet ? 44 : 30, chips: comet ? 10 : 18, sp: comet ? 1.9 : 1.3, s: comet ? 1.5 : 1.1, life: 2.6 });
  const key = comet ? 'comet' : 'rubble', isNew = !S.seen[key]; S.seen[key] = 1; S.tc[key] = (S.tc[key] || 0) + 1;
  fx.shake = Math.max(fx.shake, 0.35); buzz([20, 30, 20]);
  floatText((isNew ? 'New · ' : '') + (comet ? 'Comet nucleus · fragile' : 'Rubble pile'), [(comet ? 'Broke into ' : 'Scattered into ') + n + ' pieces', 'Catch them all: +50%'], o.x + 14, o.y - 60, false);
  return out[0];
}
function pull(q) {
  q.k += 0.12; q.ten += 0.34 * bon.tension; buzz(6); sfx.tap();
  if (q.ten >= 1) {
    const o = q.rock, d = vsub(o.p, tipW(q.tip)), l = vlen(d) || 1;
    q.phase = 'miss'; q.len = l; q.u = vsc(d, 1 / l);
    o.state = 'free'; o.v = q.v0.slice(); q.rock = null;
    fx.shake = 0.6; play('alarm', true); buzz([60, 30, 60]);
    floatText(null, ['Beam lost hold'], o.x + 10, o.y - 30, false);
  }
}
// a big rare object cannot be reeled in: the harpoon bites into it and comes back with a core, as the Philae
// lander was built to do on comet 67P. The core is a few kilograms; the object sails on
function sample(q, o) {
  o.shot = t; q.rock = o; q.phase = 'core'; q.k = 0;
  fx.flash = 0.6; fx.shake = 0.3; buzz([10, 40, 10]); play('grab');
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.283, v = 30 + rnd() * 90; parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + rnd() * 0.6, s: 2, col: i % 2 ? F.OCHRE : F.CREAM }); }
}
function coreHome(q) {
  const o = q.coreRock, kg = +(1.5 + rnd() * 3).toFixed(1);
  for (let i = 0; i < 14; i++) { const [sx, sy] = tetherPt(q.tip), a = rnd() * 6.283, v = 20 + rnd() * 60; parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + rnd() * 0.5, s: 2, col: F.OCHRE }); }
  collect(o.spec, 'P', kg, o, haulOf(o.spec, null));
}
// a rare specimen pays a fortune: as much as 8 good catches for a rare one, 25 for a very rare one and 80 for a legendary
// one, and never less than the price of 1.5, 4 or 12 upgrades
const HAUL = { R: [8, 1.5], V: [25, 4], L: [80, 12] };
// the average price of the next upgrade, and a good catch: 300 tonnes of stony or carbonaceous rock
function avgCost() {
  const avg = { metal: 0, ice: 0, rare: 0 };
  for (const k of SYSTEMS) { const lv = UPG[k].lv, c = lv[Math.min(S.lv[k], lv.length - 1)].cost || {}; for (const r in avg) avg[r] += (c[r] || 0) / SYSTEMS.length; }
  return avg;
}
const goodCatch = () => { const e = grabLv().eff; return { metal: 300 * ROCKS.S.metal * e, rare: 0.3 * ROCKS.S.rare * e, ice: 300 * ROCKS.C.ice * e }; };
function haulOf(p, o) {
  const avg = { metal: 0, ice: 0, rare: 0 };
  for (const k of SYSTEMS) { const lv = UPG[k].lv, c = lv[Math.min(S.lv[k], lv.length - 1)].cost || {}; for (const r in avg) avg[r] += (c[r] || 0) / SYSTEMS.length; }
  // a good catch: 300 tonnes of stony rock (metal, rare metals) or of carbonaceous rock (water ice)
  const e = grabLv().eff, good = { metal: 300 * ROCKS.S.metal * e, rare: 0.3 * ROCKS.S.rare * e, ice: 300 * ROCKS.C.ice * e };
  const [n, f] = HAUL[p.tier], y = o ? yieldOf(o) : { ice: 0, metal: 0, rare: 0 }, h = {};
  for (const r in avg) h[r] = Math.max(n * good[r], f * avg[r]) + y[r] * 3;
  return h;
}
const haulLines = h => [h.metal > 0.05 && '+' + fT(h.metal) + ' metal', h.ice > 0.05 && '+' + fT(h.ice) + ' ice', h.rare > 0.004 && '+' + fKg(h.rare) + ' rare metals'].filter(Boolean);
// the rock nearest a point on the screen, if one is close
// Rocks in reach that are off the screen (behind you, above, below) get a mark at the edge, pointing to them.
// Tapping a mark turns the camera toward it.
let edgeMarks = [], edgeBox = { l: 22, r: 100, t: 60, b: 100, at: -9 };
function edgeRect() {
  if (t - edgeBox.at < 0.5) return edgeBox;
  const vis = id => { const e = $(id); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.1 ? r : null; };
  const bot = vis('bot'), hair = vis('hair');
  // below the title, the buttons and the stream panel, above the bottom bar
  const top = ['tr', 'top', 'storm', 'ctr'].map(vis).filter(Boolean).reduce((m, r) => Math.max(m, r.bottom + 14), 36);
  edgeBox = { l: 22, r: W - 22, t: Math.min(top, H * 0.45), b: Math.min(H - 26, bot ? bot.top - 14 : hair ? hair.top - 12 : H - 26), at: t };
  return edgeBox;
}
// where a direction in view space meets the edge of the screen
function edgeAt(w) {
  const E = edgeRect(), cx = clamp(CV.cx, E.l + 1, E.r - 1), cy = clamp(CV.cy, E.t + 1, E.b - 1);
  let dx, dy;
  if (w[2] < -0.05) { dx = CV.f * w[0] / -w[2]; dy = -CV.f * w[1] / -w[2]; dx += CV.cx - cx; dy += CV.cy - cy; }
  else { dx = w[0]; dy = -w[1]; if (Math.hypot(dx, dy) < 1e-3) dy = 1; }
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  let k = 1e9;
  if (dx > 0) k = Math.min(k, (E.r - cx) / dx); if (dx < 0) k = Math.min(k, (E.l - cx) / dx);
  if (dy > 0) k = Math.min(k, (E.b - cy) / dy); if (dy < 0) k = Math.min(k, (E.t - cy) / dy);
  return { x: cx + dx * k, y: cy + dy * k, dx, dy };
}
const toView = d => [vdot(CV.rows[0], d), vdot(CV.rows[1], d), vdot(CV.rows[2], d)];
const onScreenDir = u => { const w = toView(u); if (w[2] > -0.05) return false; const x = CV.cx + CV.f * w[0] / -w[2], y = CV.cy - CV.f * w[1] / -w[2]; return x > 0 && x < W && y > 0 && y < H; };
function chevron(m, col, a, txt) {
  const ctx = F.getCtx(), s = 8.5, px = -m.dy, py = m.dx, x = m.x - m.dx * 3, y = m.y - m.dy * 3;
  ctx.globalAlpha = a; ctx.fillStyle = col; ctx.strokeStyle = F.INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + m.dx * s, y + m.dy * s); ctx.lineTo(x - m.dx * s + px * s, y - m.dy * s + py * s); ctx.lineTo(x - m.dx * s * 0.3, y - m.dy * s * 0.3); ctx.lineTo(x - m.dx * s - px * s, y - m.dy * s - py * s); ctx.closePath();
  ctx.stroke(); ctx.fill();
  if (txt) { ctx.font = SPOT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; const tx = x - m.dx * 22, ty = y - m.dy * 16; ctx.strokeText(txt, tx, ty); ctx.fillText(txt, tx, ty); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
  ctx.globalAlpha = 1;
}
function drawEdgeMarks(a) {
  edgeMarks = [];
  if (!S.started || !ship || hudOff || a < 0.05) return;
  const from = tipW(0), Rg = range();
  const inView = (x, y, z, r) => z > 0.3 && x > -r * 0.5 && x < W + r * 0.5 && y > -r * 0.5 && y < H + r * 0.5;
  // (not the ones about to drift into view anyway)
  const soon = o => { const q = proj(vadd(o.p, vsc(o.v, 2.5))); return inView(q[0], q[1], q[2], o.r); };
  const off = rocks.filter(o => o.state === 'free' && !inView(o.x, o.y, o.z, o.r) && (o.haz || !soon(o)))
    .map(o => [o, vlen(vsub(o.p, from))]).filter(q => q[0].haz || q[1] <= Rg * (q[0].spec || q[0].big ? 1.8 : 1.15)).sort((p, q) => (q[0].haz ? 1 : 0) - (p[0].haz ? 1 : 0) || p[1] - q[1]).slice(0, 6);
  for (const [o, dist] of off) {
    const m = edgeAt(toView(vsub(o.p, CV.pos))), col = o.haz ? F.VERM : o.spec ? TIERS[o.spec.tier].col : o.big ? F.VERM : F.CREAM;
    if (edgeMarks.some(e => Math.hypot(e.x - m.x, e.y - m.y) < 26)) continue;
    chevron(m, col, (o.haz ? 0.75 + 0.25 * Math.sin(t * 11) : o.spec ? 0.7 + 0.3 * Math.sin(t * 5) : 0.7) * a, o.haz ? 'Collision course' : Math.round(dist) + ' m');
    edgeMarks.push({ x: m.x, y: m.y, p: o.p });
  }
  if (off.length && !S.hints.edge) { S.hints.edge = 1; hint('Rocks come from every side now. The marks at the edge point to them: ' + say('tap one to turn toward it, or drag.', 'push the left stick that way to turn toward one.'), 8000); }
}
// the radiant of a stream: a ring in the sky where the stones come from, or a red mark at the edge
function drawRadiant(a) {
  if (!(storm.phase === 'warn' || storm.phase === 'on') || hudOff || a < 0.05) return;
  const w = toView(storm.u);
  if (onScreenDir(storm.u)) {
    const x = CV.cx + CV.f * w[0] / -w[2], y = CV.cy - CV.f * w[1] / -w[2], ctx = F.getCtx(), r = 15 + Math.sin(t * 3) * 2;
    ctx.globalAlpha = 0.8 * a; ctx.strokeStyle = F.VERM; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 8; i++) { const an = i * 0.785 + 0.39; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * (r + 5), y + Math.sin(an) * (r + 5)); ctx.lineTo(x + Math.cos(an) * (r + 13), y + Math.sin(an) * (r + 13)); ctx.stroke(); }
    ctx.font = SPOT; ctx.fillStyle = F.VERM; ctx.fillText('Radiant · ' + storm.s.name, x + r + 18, y + 4); ctx.globalAlpha = 1;
  } else {
    const m = edgeAt(w); chevron(m, F.VERM, (0.75 + 0.25 * Math.sin(t * 6)) * a, 'Radiant');
    edgeMarks.push({ x: m.x, y: m.y, dir: storm.u });
  }
}
// turn the camera so that a point (or a direction) comes into view beside the ship
function lookToward(p, dir) {
  const T = shipT(), u = dir || vnorm(vsub(p, T));
  if (ck.on) { ck.tyaw = clamp(Math.atan2(-u[2], u[0]), -CK_YAW, CK_YAW); ck.tpitch = clamp(Math.asin(clamp(u[1], -1, 1)), CK_DOWN, CK_UP); return; }
  const z = vnorm([-u[0], -u[1] + 0.35, -u[2]]);
  const az = Math.atan2(z[0], z[2]) + 0.3, el = clamp(Math.asin(clamp(z[1], -1, 1)), -1.1, 1.1);
  cam3.taz = cam3.az + wrapPi(az - cam3.az); cam3.tel = el; cam3.idle = 0;
}
function rockAt(x, y, tol = 90) {
  let best = null, bd = tol;
  for (const o of rocks) {
    if ((o.state !== 'free' && o.state !== 'target') || !(o.z > 0.3) || (o.photo && o.shot)) continue;
    const d = Math.hypot(o.x - x, o.y - y) - o.r;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
const busy = () => tethers.filter(q => !q.auto && q.phase !== 'miss').length >= cables();
function aimAt(o, x, y) {
  if (busy()) { floatText(null, ['Beams busy'], x, y - 20, true); return; }
  const dist = vlen(vsub(o.p, tipW(tipI)));
  if (!o.haz && dist > range()) { floatText(null, ['Out of reach · ' + Math.round(dist) + ' m'], x, y - 20, true); return; }
  fireAt(o);
}
let lastTap = { t: -9, x: 0, y: 0 };
function onTap(x, y) {
  if (!S.started || modal() || !ship) return;
  lastAct = t;
  // a comet: through its tail
  if (comet) { const s = proj(comet.p); if (s[2] > 0.3 && Math.hypot(s[0] - x, s[1] - y) < 60) { catchComet(); return; } }
  // a mark at the edge turns the camera
  const em = edgeMarks.find(m => Math.hypot(m.x - x, m.y - y) < 30);
  if (em) { lookToward(em.p, em.dir); sfx.tap(); return; }
  // pull a heavy rock that is being reeled in
  for (const q of tethers) if (q.phase === 'reel' && q.heavy && Math.hypot(q.rock.x - x, q.rock.y - y) < q.rock.r + 34) { pull(q); return; }
  // a rock: the harpoon aims itself ahead of it
  const o = rockAt(x, y);
  if (o) { aimAt(o, x, y); return; }
  // a double tap on empty space brings the camera home
  if (t - lastTap.t < 0.35 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) { recentre(); lastTap.t = -9; return; } // zoom back
  lastTap = { t, x, y };
  if (busy()) { floatText(null, ['Beams busy'], x, y - 20, true); return; }
  fireRay(x, y);
}
// Space: the nearest rock within reach, the one the harpoon would meet soonest
function fireBest() {
  if (!S.started || modal() || !ship || hang.open) return;
  const hz0 = hazOn(); if (hz0 && hz0.z > 0.3) { lastAct = t; aimAt(hz0, hz0.x, hz0.y); return; }
  const from = tipW(tipI), sp = hSpeed();
  let best = null, bt = 1e9;
  for (const o of rocks) {
    if (o.state !== 'free' || (o.photo && o.shot) || !(o.z > 0.3)) continue;
    if (vlen(vsub(o.p, from)) > range()) continue;
    const ic = intercept(o, from, sp); if (ic && ic.t < bt) { bt = ic.t; best = o; }
  }
  if (best) aimAt(best, best.x, best.y);
  else { const [x, y] = tetherPt(tipI); floatText(null, ['Nothing within reach'], x + 10, y - 30, true); }
}
function yieldOf(o) {
  const k = ROCKS[o.type], e = grabLv().eff;
  return { ice: o.mass * k.ice * e * bon.ice, metal: o.mass * k.metal * e * bon.metal, rare: o.mass * k.rare / 1000 * e * bon.rare };
}
let metalBump = false;
function addRes(y) { S.res.ice += y.ice; S.res.metal += y.metal; S.res.rare += y.rare; S.life += Math.max(0, y.metal); if (y.metal > 0) metalBump = true; }
// labels that appear close together stack downwards instead of overlapping
let ftLast = { t: -9, x: 0, y: 0, n: 0 };
function floatText(kick, lines, x, y, soft) {
  if (hudOff) return;
  if (t - ftLast.t < 1.4 && Math.abs(x - ftLast.x) < 160 && Math.abs(y - ftLast.y) < 120) { ftLast.n = (ftLast.n + 1) % 3; y += ftLast.n * 70; }
  else { ftLast.n = 0; ftLast.x = x; ftLast.y = y; }
  ftLast.t = t;
  const e = document.createElement('div');
  e.className = 'ft' + (soft ? ' soft' : '');
  e.innerHTML = (kick ? `<i>${esc(kick)}</i>` : '') + lines.map(l => `<b>${esc(l)}</b>`).join('');
  e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px';
  $('fx').appendChild(e); setTimeout(() => e.remove(), 2500);
  const w = e.offsetWidth, h = e.offsetHeight;
  if (x + w > W - 8) e.style.left = Math.max(8, W - 8 - w) + 'px';
  if (y < 8) e.style.top = '8px'; else if (y + h > H - 8) e.style.top = (H - 8 - h) + 'px';
}
const chainMult = n => Math.min(2.5, 1 + 0.15 * (n - 1));
function capture(o, tip, auto) {
  let mult = 1;
  if (!auto) {
    mult = bumpStreak(o);
  }
  const y = o.spec ? haulOf(o.spec, o) : yieldOf(o);
  if (!o.spec) { const k = mult * (o.stream ? STREAM_BONUS : 1) * (o.big ? 3 : 1); y.ice *= k; y.metal *= k * legMult(); y.rare *= k; addRes(y); }
  // a piece of a pile or a nucleus: all of them pay half as much again
  let grpDone = null;
  if (o.grp) { const g = o.grp; g.got++; for (const r in g.y) g.y[r] += y[r]; if (g.got === g.n) grpDone = g; }
  if (o.stream && o.stream === storm.s) { storm.n++; storm.y.ice += y.ice; storm.y.metal += y.metal; storm.y.rare += y.rare; }
  S.caught++;
  goalAdd('catch'); goalAdd('type', 1, g => g.type === o.type); if (o.stream) goalAdd('stream');
  goalAdd('haul', y.metal, g => g.res === 'metal'); goalAdd('haul', y.ice, g => g.res === 'ice');
  S.tc[o.type] = (S.tc[o.type] || 0) + 1; S.th[o.type] = Math.max(S.th[o.type] || 0, o.mass);
  // the catch feeds the machines: three seconds of production
  if (!o.spec && !auto) { const pb = prodRate() * 3 * mult; if (pb > 0) { addRes({ ice: 0, metal: pb, rare: 0 }); y.metal += pb; } }
  const [sx, sy] = tetherPt(tip);
  const lines = [];
  if (y.ice > 0.05) lines.push('+' + fT(y.ice) + ' ice');
  if (y.metal > 0.05) lines.push('+' + fT(y.metal) + ' metal');
  if (y.rare > 0.004) lines.push('+' + fKg(y.rare) + ' rare metals');
  if (o.grp) lines.push('Piece ' + o.grp.got + ' of ' + o.grp.n);
  const isNew = !S.seen[o.type]; S.seen[o.type] = 1;
  if (grpDone) {
    const b = { ice: grpDone.y.ice * 0.5, metal: grpDone.y.metal * 0.5, rare: grpDone.y.rare * 0.5 }; addRes(b);
    setTimeout(() => floatText('Every piece · ' + grpDone.name, haulLines(b).length ? haulLines(b) : ['+50%'], sx + 16, sy - 120, false), 450);
    buzz([30, 40, 30]); fx.flash = Math.max(fx.flash, 0.25);
    goalAdd('pile');
  }
  if (o.spec) collect(o.spec, 'C', o.mass, o, y);
  else floatText((isNew ? 'New type · ' : '') + (o.big ? 'Big stone · ' : '') + (o.stream ? o.stream.name + ' · ' + ROCKS[o.type].code + '-type' : ROCKS[o.type].short), lines.length ? lines : ['Nothing worth keeping'], sx + 16, sy - 30 - lines.length * 22);
  const col = o.spec ? F.OCHRE : o.type === 'ice' || o.type === 'comet' ? F.CREAM : o.type === 'M' ? F.OCHRE : F.VERM;
  // what is left of the rock goes to dust at the pod, and the cargo flies to the counters it adds to
  // (into the hold while the counters are put away)
  { const tp = tipW(tip), r = Math.max(0.5, o.rad * 0.5); if (G && G.dust && o.z > 0.3) { G.dust({ p: tp, n: o.spec ? 16 : 9, r: r * 0.3, sp: r * 1.6, s: r * 0.9, life: 0.9, type: o.type }, t); G.chips({ p: tp, n: o.spec ? 9 : 5, r: r * 0.2, sp: r * 2.4, s: r * 0.1, life: 1, type: o.type }, t); }
    if (!auto) tug(vsub(tp, shipT()), 0.07); }
  { let k = 0; for (const [r, min, to, c] of [['metal', 0.05, 'cMetal', F.OCHRE], ['ice', 0.05, 'rIce', '#cfeaff'], ['rare', 0.004, 'rRare', '#cda4ff']]) { if (!(y[r] > min)) continue;
      const n = auto ? 3 : 7; for (let i = 0; i < n; i++, k++) parts.push({ x: sx, y: sy, vx: 0, vy: 0, t: -k * 0.035, life: 0.95 + rnd() * 0.15, s: 2, col: c, fly: i, to, last: i === 0, hold: hudOff, bend: (rnd() - 0.5) * 120 }); } }
  if (!S.hints.tap && !auto) { S.hints.tap = 1; hint(''); }
  play('grab', auto);
  updateHUD(true);
}
// a rare specimen goes into the catalogue (or, if you have it, pays a small bonus)
function collect(p, how, val, o, haul) {
  const had = S.spec[p.n];
  if (had) {
    // one you already have still pays, at half the haul
    for (const r in haul) haul[r] *= 0.5;
    addRes(haul); had.c++;
    floatText('Already in your catalogue', [p.name, ...haulLines(haul)], (o ? o.x : W / 2) + 14, (o ? o.y : H / 2) - 50, false);
    updateHUD(true); return;
  }
  addRes(haul);
  S.spec[p.n] = { c: 1, d: Math.floor(missionDay()) + 1, loc: S.trip ? S.trip.to : S.loc, how, v: val };
  calcBonus(); save();
  showRare(p, how, val, haul);
}

// ---------- streaks ----------
// Catches in quick succession pay more: each one within six seconds of the last adds 15%, up to two and a half times
const STREAK_T = 6, MILE_S = [3, 5, 8, 11];
function bumpStreak(o) {
  chain.n = t - chain.t < chain.win ? chain.n + 1 : 1; chain.t = t;
  // in a meteoroid stream a streak lasts half as long again
  chain.win = (o && o.stream ? STREAK_T * 1.5 : STREAK_T) + bon.chain;
  if (chain.n >= 2) {
    const e = $('streak');
    sfx.streak(chain.n);
    $('skN').textContent = '×' + chain.n; $('skB').textContent = '+' + Math.round(chainMult(chain.n) * 100 - 100) + '%';
    e.classList.remove('pop'); void e.offsetWidth; e.classList.add('on', 'pop');
    if (MILE_S.includes(chain.n)) buzz([15, 30, 15, 30, 40]);
    if (!S.hints.streak && !hudOff) { S.hints.streak = 1; hint('A streak: every catch within six seconds of the last pays 15% more. It shows under your metal.', 6000); }
  }
  goalMax('streak', chain.n);
  return chainMult(chain.n);
}
function endStreak() { chain.n = 0; chain.t = -9; $('streak').classList.remove('on'); }
function streakStep() {
  if (chain.n < 2) return;
  const k = 1 - (t - chain.t) / chain.win;
  if (k <= 0) { endStreak(); return; }
  $('skBar').style.transform = `scaleX(${k.toFixed(3)})`; $('streak').classList.toggle('low', k < 0.3);
}
// a puff of dust where something is struck
function puff(x, y, n, col, sp = 70) {
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = sp * (0.25 + rnd()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + rnd() * 0.5, s: 1.5 + (rnd() < 0.3) * 1.5, col: i % 3 ? col : F.CREAM }); }
}

// ---------- collision course ----------
// Now and then a stone is on a path that ends at the ship. A blow from a harpoon turns it aside, as the DART probe
// turned the little moon Dimorphos in 2022. These only come while you are playing: the clock stops when you are away.
let hazT = 60, lastAct = -99;
const HAZ_T = 9;
const hazGap = () => S.trip ? 55 + rnd() * 60 : 130 + rnd() * 110;
const hazOn = () => rocks.find(o => o.haz && o.state === 'free');
const sheetsShut = () => SHEETS.every(id => $(id).hidden);
// with the interface put away no warning can be shown either, so none is sent
const away = () => hudOff || modal() || hang.open || document.hidden || !$('card').hidden || !sheetsShut() || !$('confirm').hidden || !$('setup').hidden;
const shipHit = () => ship ? Math.max(1.5, vlen(vsub(ship.box[1], ship.box[0])) * 0.3) : 2;
function spawnHazard() {
  const D = d0(), T = shipT(), dist = D * 4.4;
  const [sx0, sy0, sx1, sy1] = shipRect(), cx = (sx0 + sx1) / 2, cy = (sy0 + sy1) / 2, cd = vlen(vsub(T, CV.pos));
  let u = null;
  // it starts where you can see it: somewhere on the screen, away from the ship
  for (let i = 0; i < 24 && !u; i++) {
    const x = W * (0.1 + 0.8 * rnd()), y = H * (0.16 + 0.56 * rnd());
    if (Math.hypot(x - cx, y - cy) < Math.min(W, H) * 0.28) continue;
    const c = vnorm(vsub(vadd(CV.pos, vsc(rayDir(x, y), cd + D * (0.4 + 2 * rnd()))), T)), s = proj(vadd(T, vsc(c, dist)));
    if (s[2] > 0.3 && s[0] > 30 && s[0] < W - 30 && s[1] > 70 && s[1] < H - 120) u = c;
  }
  if (!u) u = coneDir([1, 0, 0], S.trip ? 0.9 : Math.PI);
  const mix = REGIONS[region()].mix;
  let type = pick(mix);
  if (['debris', 'rubble', 'comet'].includes(type) || !ROCKS[type]) type = mix.S ? 'S' : mix.ice ? 'ice' : 'C';
  const d = 2.4 + rnd() * 2.2;
  addRock({ type, d, mass: 4 / 3 * Math.PI * Math.pow(d / 2, 3) * ROCKS[type].d, rad: d / 2, scale: 0.05, p: vadd(T, vsc(u, dist)), v: vsc(u, -dist / HAZ_T),
    vr: (rnd() - 0.5) * 1.8, x: W * 2, y: 0, z: -1, r: 0, seed: 1 + Math.floor(rnd() * 1e6), state: 'free', age: 0, haz: { t0: t } });
  play('alarm'); toast('Collision course · tap the stone', true);
  if (!S.hints.haz) { S.hints.haz = 1; hint(`A stone is heading straight for the ship. ${say('Tap it', 'Press {a}')}: the beam pushes it off course.`, 7000); }
}
// knock it off its path, sideways as you see it
function nudge(o, k) {
  const T = shipT(), u = vnorm(o.v), sp = vlen(o.v), left = Math.max(0.5, vlen(vsub(o.p, T)) / sp);
  let side = vsub(CV.rows[1], vsc(u, vdot(CV.rows[1], u)));
  if (vlen(side) < 0.2) side = perp2(u)[0];
  side = vsc(vnorm(side), rnd() < 0.5 ? -1 : 1);
  o.v = vadd(o.v, vsc(side, Math.max(sp * 0.4, (d0() * k + o.rad) / left)));
  o.haz = null;
}
function deflect(q, o) {
  nudge(o, 1.1); o.vr *= 3; o.defl = t;
  q.phase = 'miss'; q.lock = null;
  S.defl = (S.defl || 0) + 1;
  fx.flash = Math.max(fx.flash, 0.45); fx.shake = Math.max(fx.shake, 0.5); play('grab'); sfx.thud(); buzz([30, 30, 60]);
  puff(o.x, o.y, 12, F.VERM, 120);
  { const d = vnorm(vsub(tipW(q.tip), o.p)); shed(o, 1, { p: vadd(o.p, vsc(d, o.rad * 0.8)), dust: 26, chips: 14, dir: vsc(d, 0.8), sp: 1.5, life: 2.2 }); tug(vsub(o.p, shipT()), 0.12); }
  bumpStreak(o);
  floatText('Deflected', ['It will miss the ship', 'Catch it for the ore'], o.x + 16, o.y - 56, false);
  goalAdd('deflect');
}
function impact(o) {
  const lv = S.lv.shield, loss = 0.3 * (1 - 0.9 * (lv - 1) / 19);
  const lost = { ice: S.res.ice * loss, metal: S.res.metal * loss, rare: S.res.rare * loss };
  for (const r in lost) S.res[r] -= lost[r];
  o.state = 'gone'; o.haz = null; S.hits = (S.hits || 0) + 1;
  fx.shake = 1.5; fx.flash = 1; play('alarm', true); sfx.thud(); buzz([140, 50, 220]);
  const [x0, y0, x1, y1] = shipRect(), x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  puff(x, y, 24, F.VERM, 190); puff(x, y, 12, F.OCHRE, 90);
  if (G && G.dust) { const c = shipT(); G.dust({ p: c, n: 26, r: 2, sp: 5, s: 2.6, life: 1.8, type: o.type }, t); G.chips({ p: c, n: 26, r: 2, sp: 6, s: 0.2, life: 2, type: o.type }, t); }
  tug(vsub(shipT(), o.p), 0.35);
  endStreak();
  const ls = [lost.metal > 0.05 && '−' + fT(lost.metal) + ' metal', lost.ice > 0.05 && '−' + fT(lost.ice) + ' ice', lost.rare > 0.004 && '−' + fKg(lost.rare) + ' rare metals'].filter(Boolean);
  floatText('Impact · ' + UPG.shield.lv[lv - 1].n + ' held', ls.length ? ls : ['No cargo to lose'], x0, y0 - 70, false);
  if (!S.hints.hit) { S.hints.hit = 1; hint(`The shields took the blow, but ${Math.round(loss * 100)}% of the cargo was knocked loose. Better shields lose less.`, 8000); }
  updateHUD(true);
}
function hazardStep(dt) {
  if (!ship) return;
  const h = hazOn();
  if (!h) {
    // the clock only runs while you play
    if (t - lastAct < 25 && !away()) hazT -= dt;
    if (hazT <= 0) {
      if (S.caught >= 3 && S.visited.length >= 2 && !storm.phase) spawnHazard();
      hazT = hazGap();
    }
    return;
  }
  // a panel opened, or you looked away: it passes wide instead
  if (away()) { nudge(h, 1.6); return; }
  if (vlen(vsub(h.p, shipT())) < h.rad + shipHit()) impact(h);
}
let HAZF = '700 11px "Space Mono", monospace';
function drawHazards(ctx, a) {
  for (const o of rocks) {
    if (!o.haz || o.state !== 'free' || !(o.z > 0.3)) continue;
    const T = shipT(), left = Math.max(0, (vlen(vsub(o.p, T)) - shipHit() - o.rad) / (vlen(o.v) || 1)), s = proj(T);
    const k = Math.max(15, o.r * 1.5) + Math.sin(t * 11) * 2.5;
    ctx.globalAlpha = a; F.brackets(o.x - k, o.y - k, o.x + k, o.y + k, 9, F.VERM, 2.4);
    // its path, as far as the ship
    ctx.save(); ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t * 34; ctx.strokeStyle = F.VERM; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.75 * a;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(lerp(o.x, s[0], 0.86), lerp(o.y, s[1], 0.86)); ctx.stroke(); ctx.restore();
    // the label, on its own dark plate so it reads over any sky
    const l1 = 'Collision course · ' + left.toFixed(1) + ' s', l2 = 'Tap to deflect';
    ctx.font = HAZF; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = a;
    const tw = Math.max(ctx.measureText('Collision course · 0.0 s').width, ctx.measureText(l2).width) + 12;
    const tx = o.x + k + 8 + tw > W - 8 ? o.x - k - 8 - tw : o.x + k + 8, ty = clamp(o.y - 18, 8, H - 44);
    ctx.fillStyle = F.INK || '#15110e'; ctx.fillRect(tx, ty, tw, 36);
    ctx.strokeStyle = F.VERM; ctx.lineWidth = 1.2; ctx.strokeRect(tx + 0.5, ty + 0.5, tw - 1, 35);
    ctx.fillStyle = F.VERM; ctx.fillText(l1, tx + 6, ty + 14);
    ctx.fillStyle = F.CREAM; ctx.fillText(l2, tx + 6, ty + 29);
    ctx.globalAlpha = 1;
  }
}

// ---------- comets ----------
// Now and then, while you are playing, a comet crosses the sky. Tap it in time and the ship flies through its tail,
// as Stardust flew through the dust of comet Wild 2 in 2004: the dust and ice feed the machines for a while, or fill
// the tank. The dust tail is broad and pale, the ion tail thin and blue; both point away from the Sun.
const COMET_T = 12, COMET_GAP = () => 150 + rnd() * 150;
let comet = null, cometNext = COMET_GAP();
function cometStep(dt) {
  if (!S.started) return;
  if (comet) { comet.k += dt; comet.p = vadd(comet.p, vsc(comet.v, dt)); if (comet.k > COMET_T) { comet = null; cometNext = COMET_GAP(); } return; }
  if (t - lastAct > 120 || modal() || hang.open || !$('card').hidden) return;
  cometNext -= dt;
  if (cometNext <= 0) spawnComet();
}
function spawnComet() {
  const r = CV.rows, dist = 14 * d0(), hw = dist * (W / 2) / CV.f, hh = dist * (H / 2) / CV.f, side = rnd() < 0.5 ? -1 : 1;
  const fwd = vsc(r[2], -1), y = (0.28 + rnd() * 0.2) * hh;
  const p = vadd(CV.pos, vadd(vsc(fwd, dist), vadd(vsc(r[0], -side * 0.85 * hw), vsc(r[1], y))));
  comet = { p, v: vadd(vsc(r[0], side * 1.7 * hw / COMET_T), vsc(r[1], -0.12 * hh / COMET_T)), k: 0, tail: dist * 0.45 };
  sfx.tap?.();
  if (!S.hints.comet) { S.hints.comet = 1; hint(`A comet! ${say('Tap it', 'Mark it and press {a}')} before it passes to fly through its tail.`, 7000); }
}
function catchComet() {
  const c = comet; comet = null; cometNext = COMET_GAP();
  const s = proj(c.p), x = s[2] > 0.3 ? s[0] : W / 2, y = s[2] > 0.3 ? s[1] : H / 3;
  const r = prodBase() * legMult() * bon.metal;
  if (r > 0 && rnd() < 0.65) {
    boostT = t + 40; boostK = 5;
    floatText('Through the tail', ['Production × 5 for 40 s'], x + 16, y - 20);
  } else {
    const cap = UPG.tank.lv[S.lv.tank - 1].cap, h = { ice: Math.max(10, cap), metal: Math.max(25, r * 180), rare: 0 };
    addRes(h);
    floatText('Comet ice and dust', haulLines(h), x + 16, y - 20);
  }
  fx.flash = Math.max(fx.flash, 0.35); play('grab'); buzz([20, 40, 20, 40, 60]);
  if (!S.hints.comet2) { S.hints.comet2 = 1; setTimeout(() => hint('Stardust flew through the dust of comet Wild 2 in 2004 and brought the grains home in 2006.', 7000), 1600); }
  updateHUD(true);
}
function drawComet(a) {
  if (!comet || a < 0.05) return;
  const c = comet, ctx = F.getCtx(), s = proj(c.p), fade = clamp(Math.min(c.k / 1.2, (COMET_T - c.k) / 1.5), 0, 1) * a;
  if (!(s[2] > 0.3) || s[0] < -30 || s[0] > W + 30 || s[1] < -30 || s[1] > H + 30) {
    if (hudOff) return;
    const m = edgeAt(toView(vsub(c.p, CV.pos))); chevron(m, F.OCHRE, (0.7 + 0.3 * Math.sin(t * 5)) * fade, 'Comet'); edgeMarks.push({ x: m.x, y: m.y, p: c.p });
    return;
  }
  const away = vsc(L, -1), back = vnorm(vsc(c.v, -1));
  const tailTo = (k, bend) => proj(vadd(c.p, vadd(vsc(away, c.tail * k), vsc(back, c.tail * bend))));
  ctx.save();
  // the dust tail: a broad pale fan that curves back along the path
  const d1 = tailTo(0.55, 0.12), d2 = tailTo(1, 0.4);
  if (d2[2] > 0.3 && d1[2] > 0.3) {
    const dx = d2[0] - s[0], dy = d2[1] - s[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w0 = 5, w1 = Math.min(60, l * 0.28);
    const g = ctx.createLinearGradient(s[0], s[1], d2[0], d2[1]); g.addColorStop(0, 'rgba(242,232,211,0.75)'); g.addColorStop(0.5, 'rgba(232,206,150,0.25)'); g.addColorStop(1, 'rgba(232,206,150,0)');
    ctx.globalAlpha = fade; ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(s[0] + nx * w0, s[1] + ny * w0);
    ctx.quadraticCurveTo(d1[0] + nx * w1 * 0.6, d1[1] + ny * w1 * 0.6, d2[0] + nx * w1, d2[1] + ny * w1);
    ctx.lineTo(d2[0] - nx * w1 * 0.4, d2[1] - ny * w1 * 0.4);
    ctx.quadraticCurveTo(d1[0] - nx * w1 * 0.2, d1[1] - ny * w1 * 0.2, s[0] - nx * w0, s[1] - ny * w0);
    ctx.closePath(); ctx.fill();
  }
  // the ion tail: thin, straight, blue
  const i2 = tailTo(1.25, 0);
  if (i2[2] > 0.3) {
    const g = ctx.createLinearGradient(s[0], s[1], i2[0], i2[1]); g.addColorStop(0, 'rgba(150,190,255,0.85)'); g.addColorStop(1, 'rgba(120,160,255,0)');
    ctx.globalAlpha = fade; ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(i2[0], i2[1]); ctx.stroke();
  }
  // the coma, and a ring that runs out with the time left
  const gl = ctx.createRadialGradient(s[0], s[1], 0, s[0], s[1], 16); gl.addColorStop(0, 'rgba(255,250,235,1)'); gl.addColorStop(0.35, 'rgba(242,232,211,0.6)'); gl.addColorStop(1, 'rgba(242,232,211,0)');
  ctx.globalAlpha = fade; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(s[0], s[1], 16, 0, 6.283); ctx.fill();
  if (!hudOff) {
    const left = 1 - c.k / COMET_T, rr = 24 + Math.sin(t * 5) * 1.5;
    ctx.strokeStyle = F.OCHRE; ctx.lineWidth = 2; ctx.globalAlpha = 0.9 * fade;
    ctx.beginPath(); ctx.arc(s[0], s[1], rr, -Math.PI / 2, -Math.PI / 2 + left * 6.283); ctx.stroke();
    ctx.font = SPOT; ctx.fillStyle = F.OCHRE; ctx.textBaseline = 'alphabetic';
    const lab = 'Comet · tap · ' + Math.ceil(COMET_T - c.k) + ' s', tw = ctx.measureText(lab).width;
    ctx.fillText(lab, s[0] + rr + 8 + tw > W - 8 ? s[0] - rr - 8 - tw : s[0] + rr + 8, s[1] + 4);
  }
  ctx.restore();
}

// ---------- Mission Control's goals for the trip ----------
// Up to three small jobs each trip. Mission Control cannot send cargo across space: what it can send is
// information. Each goal met earns tracking time on the big radio dishes on Earth, and a finer fix on your path
// trims the arrival burn, so propellant is left over. Meet them all for a little more.
const niceT = x => x < 10 ? Math.round(x) : x < 100 ? Math.round(x / 5) * 5 : x < 1000 ? Math.round(x / 50) * 50 : Math.round(x / 500) * 500;
function makeGoals(secs, reg) {
  const R0 = REGIONS[reg], mix = R0.mix, rate = R0.rate, n = secs < 45 ? 1 : secs < 90 ? 2 : 3;
  const nCatch = clamp(Math.round(secs * rate * 0.22), 3, 40);
  const pool = [{ k: 'catch', need: nCatch }, { k: 'streak', need: (secs < 60 ? 3 : secs < 150 ? 4 : 5) + (rate >= 0.8 ? 1 : 0) }];
  const types = Object.keys(mix).filter(k => mix[k] >= 0.12 && !['debris', 'rubble', 'comet'].includes(k));
  if (types.length) { const ty = types[Math.floor(rnd() * types.length)]; pool.push({ k: 'type', type: ty, need: clamp(Math.round(secs * rate * mix[ty] * 0.3), 2, 12) }); }
  if (secs >= 70 && S.caught >= 3) pool.push({ k: 'deflect', need: 1 });
  if (secs >= 60 && (mix.rubble || 0) + (mix.comet || 0) >= 0.12) pool.push({ k: 'pile', need: 1, comet: !mix.rubble });
  if (secs >= 130) pool.push({ k: 'stream', need: 4 });
  const e = grabLv().eff;
  for (const r of ['metal', 'ice']) {
    let per = 0; for (const k in mix) per += mix[k] * (k === 'debris' ? 2.2 : 130 * ROCKS[k].d) * ROCKS[k][r];
    const need = niceT(per * e * nCatch * 0.9);
    if (need >= 2) pool.push({ k: 'haul', res: r, need });
  }
  // a different mix each trip, never two of the same kind
  const out = [];
  while (out.length < n && pool.length) { const g = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; if (!out.some(x => x.k === g.k)) out.push({ ...g, have: 0, done: 0 }); }
  return out;
}
const goalText = g => g.k === 'catch' ? `Catch ${g.need} rocks` : g.k === 'type' ? `Catch ${g.need} × ${ROCKS[g.type].short}` : g.k === 'streak' ? `Reach a ×${g.need} streak`
  : g.k === 'deflect' ? 'Deflect a stone on a collision course' : g.k === 'pile' ? (g.comet ? 'Catch every piece of a comet nucleus' : 'Catch every piece of a rubble pile')
  : g.k === 'stream' ? `Catch ${g.need} stones of a meteoroid stream` : `Bring in ${fT(g.need)} of ${g.res === 'ice' ? 'water ice' : 'metal'}`;
const goalProg = g => g.k === 'haul' ? fT(Math.min(g.have, g.need)) + ' / ' + fT(g.need) : g.need > 1 ? Math.min(g.have, g.need) + ' / ' + g.need : '';
let goalT = 0;
function showGoals(ms) { const e = $('goals'); e.classList.remove('min'); $('gTog').setAttribute('aria-expanded', 'true'); clearTimeout(goalT); if (ms) goalT = setTimeout(() => { e.classList.add('min'); $('gTog').setAttribute('aria-expanded', 'false'); }, ms); }
function renderGoals() {
  const gs = S.trip && S.trip.goals, el = $('goals');
  if (el.hidden !== !gs) el.hidden = !gs;
  if (!gs) return;
  setHTML($('gList'), gs.map(g => `<li class="${g.done ? 'done' : ''}"><i></i><span>${esc(goalText(g))}</span><b>${g.done ? 'Done' : goalProg(g)}</b></li>`).join(''));
  setHTML($('gPips'), gs.map(g => `<i class="${g.done ? 'on' : ''}"></i>`).join(''));
}
function goalAdd(k, amt = 1, f) {
  const gs = S.trip && S.trip.goals; if (!gs) return;
  for (const g of gs) if (g.k === k && !g.done && (!f || f(g))) { g.have += amt; if (g.have >= g.need - 1e-9) goalDone(g); }
}
function goalMax(k, v) {
  const gs = S.trip && S.trip.goals; if (!gs) return;
  for (const g of gs) if (g.k === k && !g.done) { g.have = Math.max(g.have, v); if (g.have >= g.need) goalDone(g); }
}
const burnTrim = tr => { const cap = UPG.tank.lv[S.lv.tank - 1].cap, x = Math.max(0, Math.min(cap - S.res.prop, Math.max(1, 0.06 * tr.use))); S.res.prop += x; return x; };
function goalDone(g) {
  g.done = 1; g.have = g.need;
  const tr = S.trip, x = burnTrim(tr), all = tr.goals.every(q => q.done);
  // the news appears under the list of goals
  const gb = $('goals').getBoundingClientRect(), x0 = gb.left + 132, y0 = Math.max(120, gb.bottom) - 18;
  play('upgrade', true); buzz([20, 40, 20]);
  setTimeout(() => floatText('Goal met · Mission Control', ['Finer course fix uplinked', x > 0.05 ? '+' + fT(x) + ' propellant saved on arrival' : 'Tank already full'], Math.max(12, x0 - 120), y0 + 30, false), 700);
  if (all && tr.goals.length > 1) {
    tr.tip = 1;
    const x2 = burnTrim(tr);
    setTimeout(() => floatText('Every goal met', ['Extra tracking time', x2 > 0.05 ? '+' + fT(x2) + ' propellant saved' : 'Tank already full'], Math.max(12, x0 - 120), y0 + 30, false), 3300);
  }
  renderGoals(); showGoals(5000); updateHUD(true);
}

// ---------- letters from home (they travel at the speed of light) ----------
const lightDelay = au => Math.max(1.3, Math.abs(au - 1) * 499) * 1000;
function queueMsg(list, au) {
  const now = Date.now();
  list.forEach((m, i) => { S.msg.sent[m.id] = 1; S.msg.got.push({ id: m.id, s: now, at: now + lightDelay(au) + i * 5000, day: Math.floor(missionDay()) + 1, read: false, n: false }); });
}
const queueFor = (on, au) => queueMsg(MESSAGES.filter(m => m.on === on && !S.msg.sent[m.id]), au);
function checkMsgs() {
  const now = Date.now();
  let got = 0;
  for (const g of S.msg.got) if (!g.n && g.at <= now) { g.n = true; got++; if (S.started) { const m = MESSAGES.find(x => x.id === g.id); toast('New letter · ' + m.from); } }
  if (got && S.started) play('msg');
  const unread = S.msg.got.filter(g => g.at <= now && !g.read).length;
  unreadN = unread; $('badge').textContent = unread; $('badge').hidden = !unread; syncDots();
  if (!$('sheetMsg').hidden) renderMsgs();
}
function renderMsgs() {
  const now = Date.now();
  const got = S.msg.got.slice().sort((a, b) => b.at - a.at);
  const inc = got.filter(g => g.at > now), del = got.filter(g => g.at <= now);
  const h = inc.map(g => {
    const k = g.s ? clamp((now - g.s) / (g.at - g.s), 0, 1) : 0.5;
    return `<div class="incoming"><b>Incoming signal</b>Travelling at the speed of light · arrives in ${fWait(g.at - now)}<div class="sig"><u style="width:${(k * 100).toFixed(1)}%"></u></div></div>`;
  }).join('') +
    del.map(g => { const m = MESSAGES.find(x => x.id === g.id); return `<article class="letter${g.read ? '' : ' new'}"><p class="lh">${esc(m.from)}<span>${g.sent ? 'Sent ' + esc(g.sent) : 'Day ' + nf(g.day, 0)}</span></p><p>${esc(m.t)}</p></article>`; }).join('') +
    (got.length ? '' : '<p class="note">No letters yet.</p>') +
    '<p class="note">Radio signals travel at the speed of light: from Mars they take minutes to reach you, from Neptune about four hours. Here the wait is real.</p>';
  setHTML($('msgList'), h);
  del.forEach(g => { g.read = true; });
  $('badge').hidden = true; unreadN = 0; syncDots();
}

// ---------- travel ----------
const unlocked = id => { const b = BODIES[id], by = [].concat(b.by || []); return inX(id) || (!b.v2 || S.vol2) && (!by.length || by.some(x => S.visited.includes(x))); };
function check(id) {
  const pl = plan(S, S.loc, id, UPG), b = BODIES[id];
  const shieldOk = S.lv.shield >= b.rad;
  const opts = pl.opts.map(o => {
    const why = [];
    if (!shieldOk) why.push('shield');
    if (!o.okTank) why.push('tank'); else if (!o.ok) why.push('prop');
    return { ...o, why, go: why.length === 0 };
  });
  return { pl, opts, shieldOk };
}
const WHY = { shield: 'Shields too weak', tank: 'Tank too small', prop: 'Not enough propellant' };
// To the stars: the engine sets the shape of the trip; it needs a full tank and shields for the dust.
// Age does not stop you: the map only says when the trip would outlast a human life.
const WHY2 = { engine: 'Needs a fusion drive', shield: 'Shields too weak', fill: 'The tank must be full' };
function starCheck(id) {
  const dv = drive(S.lv.eng), d = lyBetween(S.loc, id), cap = UPG.tank.lv[S.lv.tank - 1].cap;
  const pr = dv ? profile(dv, d) : null, why = [];
  const need = !dv || dv.kind === 'f' ? 18 : dv.cap ? 19 : 20;
  if (!dv) why.push('engine');
  if (S.lv.shield < need) why.push('shield');
  if (S.res.prop < cap - 0.05) why.push('fill');
  const ageA = ageNow() + (pr ? pr.tau : 0);
  return { d, dv, pr, need, cap, why, go: !why.length, ageA };
}
function departStar(to) {
  if (S.trip) return;
  const c = starCheck(to); if (!c.go) return;
  endStreak();
  const op = leaveOutpost();
  S.res.prop = 0; // the whole tank, burnt on the way out and on the way in
  const days = c.pr.tau * 365.25;
  S.trip = { from: S.loc, to, t0: Date.now(), dur: playSeconds(days) * 1000, days, kind: 'star', star: 1, pr: c.pr, eng: c.dv.name, dist: c.d * 9.4607e12, use: c.cap, nv: leaveFrom(navNow(), flightEnv()) };
  rocks.forEach(r => { if (r.state === 'free' && !r.stream) r.v = vsc(r.v, 2.5); });
  closeSheets(); closeHangar(true);
  play('depart'); fx.shake = 1.15; fx.go = t;
  if (!S.hints.rel) { S.hints.rel = 1; hint('Near the speed of light the stars crowd ahead of you, bluer, and fade behind you. Your clock runs slower than Earth\u2019s.', 9000); }
  save(); updateHUD(true);
}
// in a pack's galaxy you can go anywhere from anywhere: a jump takes the whole tank, and the modules and the cargo stay on board
const tankFull = () => S.res.prop >= UPG.tank.lv[S.lv.tank - 1].cap - 0.05;
function departJump(to) {
  if (S.trip || !inX(to) || !inP() || to === S.loc || !tankFull()) return;
  endStreak();
  const T = PACK.trip, from = S.loc;
  S.trip = { from, to, t0: Date.now(), dur: T.secs * 1000, days: T.days(from, to), kind: 'jump', star: 1, jump: 1, ly: T.ly(from, to), use: S.res.prop, nv: leaveFrom(navNow(), flightEnv()) };
  S.res.prop = 0;
  rocks.forEach(r => { if (r.state === 'free' && !r.stream) r.v = vsc(r.v, 2.5); });
  closeSheets(); closeHangar(true);
  play('depart'); fx.shake = 1.15; fx.go = t;
  save(); updateHUD(true);
}
// letters waiting at another star: the latest to catch up with you left Earth years before you got here
function queueHere(on) {
  const now = Date.now(), b = BODIES[on];
  MESSAGES.filter(m => m.on === on && !S.msg.sent[m.id]).forEach((m, i) => {
    S.msg.sent[m.id] = 1;
    S.msg.got.push({ id: m.id, s: now, at: now + 2500 + i * 4000, day: Math.floor(missionDay()) + 1, read: false, n: false, sent: fYear(S.born, earthDays() - b.ly * 365.25) });
  });
}
function depart(to, kind) {
  if (S.trip) return;
  const c = check(to), o = c.opts.find(x => x.kind === kind);
  if (!o || !o.go) return;
  const op = leaveOutpost();
  S.res.prop = Math.max(0, S.res.prop - o.use);
  const secs = playSeconds(o.days);
  S.trip = { from: S.loc, to, t0: Date.now(), dur: secs * 1000, days: o.days, kind, dv: o.dv, dist: o.dist, use: o.use, nv: leaveFrom(navNow(), flightEnv()) };
  S.trip.goals = makeGoals(secs, region());
  hazT = S.trip.goals.some(g => g.k === 'deflect') ? 16 + rnd() * 14 : hazGap() * 0.6;
  endStreak(); renderGoals(); showGoals(9000);
  rocks.forEach(r => { if (r.state === 'free' && !r.stream) r.v = vsc(r.v, 2.5); });
  if (!storm.phase) storm.next = Math.min(storm.next, 12 + rnd() * 13);
  closeSheets(); closeHangar(true);
  play('depart'); fx.shake = 1.15; fx.go = t;
  if (!S.hints.tap) hint(say('Tap an asteroid: the beam locks on and pulls it in. Drag to look around the ship.', 'The left stick marks an asteroid and {a} pulls it in. The right stick looks around the ship.'));
  else if (op.now > op.was) hint('Outpost left behind. Legacy ' + op.now + '%: every module now makes ' + op.now + '% more.', 6000);
  save(); updateHUD(true);
}
function arrive() {
  const tr = S.trip;
  nav = arriveNav(tr, flightEnv());   // the capture swings straight on into the orbit
  if (tr.star) S.skyM = M3.mul(M3.tr(P0C()), nav.K0);
  if (tr.star && !tr.jump) { if (isDeep(tr.to)) S.obsFix = obsNow(); S.ex = (S.ex || 0) + tr.pr.te * 365.25 - tr.days; S.ly = (S.ly || 0) + tr.pr.d; }
  S.days += tr.days; S.loc = tr.to; S.trip = null;
  if (!S.visited.includes(tr.to)) S.visited.push(tr.to);
  if (tr.to === 'heliopausa') S.vol2 = true;
  hazT = hazGap();
  if (!inX(tr.to)) { if (isV2(tr.to)) queueHere(tr.to); else queueFor(tr.to, auOf(tr.to)); }
  closeHangar(true); menu(false);
  play('arrive'); hint(''); fx.come = t; brk.at = BRAKES[UPG.eng.lv[S.lv.eng - 1].kind] && !tr.star && LOOK[tr.to] && tr.dur > 26000 ? t : -99; fx.shake = Math.max(fx.shake, 0.6);
  showCard(tr.to, tr);
  save(); updateHUD(true);
  prefetch();
}
function prefetch() {
  if (!R) return;
  const ids = new Set();
  const add = id => { if (LOOK[id]) ids.add(id); if (parentOf(id)) ids.add(parentOf(id)); (BODIES[id].moonIds || []).forEach(m => ids.add(m)); };
  add(S.loc); if (S.trip) add(S.trip.to);
  if (inP()) {
    [...ids].forEach((id, i) => R.want(id, i < 2)); pinShown();
    if (MAP && !prefetch.packs) { prefetch.packs = 1; setTimeout(() => XT.forEach(id => R.want(id, false, true)), 5000); }
    return;
  }
  ORDER.forEach(id => { if (id !== S.loc && unlocked(id) && !S.visited.includes(id)) add(id); });
  if (S.vol2) VOL2.forEach(id => { if (id !== S.loc && unlocked(id) && !S.visited.includes(id)) add(id); });
  [...ids].slice(0, 6).forEach((id, i) => R.want(id, i < 2));
  pinShown();
  // small copies of every map the chart paints, made in the background so the chart opens complete
  if (MAP && !prefetch.minis) { prefetch.minis = 1; setTimeout(() => ORDER.forEach(id => { if (LOOK[id] && !BODIES[id].v2) R.want(id, false, true); }), 5000); }
}
// the worlds on screen now stay in the renderer's memory, whatever the chart asks for
function pinShown() {
  if (!R || !R.pin) return;
  const ids = new Set(shownPoses().map(p => p.id));
  ids.add(S.loc); if (parentOf(S.loc)) ids.add(parentOf(S.loc)); if (S.trip) { ids.add(S.trip.to); ids.add(S.trip.from); }
  R.pin([...ids]);
}

// ---------- loop ----------
let last = performance.now(), hudT = 0, msgT = 0, slow = 0;
function update(dt) {
  t += dt;
  stepViewerMove(dt);
  if (S.trip && tripP() >= 1) arrive();
  if (!S.trip && !view.id) stepNav(navNow(), flightEnv(), dt);   // round the world it orbits (it waits while you study a world)
  L = flight().L;
  hang.z = clamp(hang.z + (hang.open ? dt : -dt) / 0.5, 0, 1);
  camStep(dt);
  // the modules at work
  if (S.started) { const pr = prodRate() * dt; S.res.metal += pr; S.life += pr; }
  cometStep(dt);
  // electrolysis: ice -> hydrogen and oxygen propellant
  const tk = UPG.tank.lv[S.lv.tank - 1];
  if (S.res.prop < tk.cap && S.res.ice > 0) {
    const m = Math.min(S.res.ice, tk.cap - S.res.prop, dt * Math.max(2, tk.cap * 0.06) * tk.ref); S.res.ice -= m; S.res.prop += m;
  }
  // grit drifting past; it wraps around a box that travels with the ship
  const dv = dustV(), D = d0(), T = shipT();
  for (const d of dust) {
    d.p = vadd(d.p, vsc(dv, dt));
    if (d.p[0] < T[0] - 2.6 * D || d.p[0] > T[0] + 2.6 * D) Object.assign(d, newDust(false), d.p[0] > T[0] ? { p: [T[0] - 2.6 * D, d.p[1], d.p[2]] } : {});
  }
  for (const o of rocks) if (o.mesh && o.mesh.userData.axis) o.mesh.rotateOnAxis(o.mesh.userData.axis, o.vr * dt);
  if (!S.started) return;
  // encounters
  const reg = region(), rate = REGIONS[reg].rate * (S.trip ? 1 : 0.6);
  spawnT -= dt;
  if (spawnT <= 0) { if (rocks.length < 14 && !modal() && storm.phase !== 'on') spawnRock(reg); spawnT = -Math.log(1 - rnd()) / rate; }
  stormUpdate(dt);
  hazardStep(dt);
  // automatic capture: the nearest rock within reach
  const g = grabLv();
  if (g.auto && ship) {
    autoT -= dt;
    if (autoT <= 0) {
      const from = tipW(0);
      const c = rocks.filter(o => o.state === 'free' && !o.photo && !o.haz && o.type !== 'rubble' && !o.split && vlen(vsub(o.p, from)) < range()).sort((a, b) => vlen(vsub(a.p, from)) - vlen(vsub(b.p, from)))[0];
      if (c && !modal()) { launch(c, true); autoT = g.auto * bon.auto; } else autoT = 0.5;
    }
  }
  for (const o of rocks) {
    o.age = (o.age || 0) + dt;
    if (o.state === 'free' || o.state === 'target') {
      // scattered pieces settle back into the drift
      if (o.vb) { const k = Math.min(1, dt * 0.35); o.v = vadd(o.v, vsc(vsub(o.vb, o.v), k)); }
      if (o.scale < 1) o.scale = Math.min(1, o.scale + dt * 1.5);
      o.p = vadd(o.p, vsc(o.v, dt));
    }
  }
  pruneRocks(o => o.state === 'reel' || o.state === 'target' || (o.p[0] > T[0] - 7 * D && vlen(vsub(o.p, T)) < 11 * D && o.age < 150));
  for (const g of sdust) { g.p = vadd(g.p, vsc(g.v, dt)); g.age += dt; }
  sdust = sdust.filter(g => g.age < g.life);
  // tethers
  if (ship) {
    const hs = hSpeed();
    for (const q of tethers) {
      const o = q.rock, tp = tipW(q.tip);
      if (q.phase === 'shoot' && q.auto) {
        // automatic tethers home in on their target
        const d = vsub(o.p, q.hp), l = vlen(d), step = hs * 1.4 * dt;
        q.hp = l <= step + o.rad ? o.p.slice() : vadd(q.hp, vsc(d, step / l));
        if (l <= step + o.rad) attach(q, o);
        else if (o.state === 'gone' || !rocks.includes(o)) q.phase = 'done';
      } else if (q.phase === 'shoot') {
        const l0 = q.len; q.len += hs * dt;
        const a = vadd(tp, vsc(q.u, l0)), b = vadd(tp, vsc(q.u, q.len));
        let hit = null, hd = 1e9;
        for (const r of rocks) {
          if (r.state !== 'free' || (r.photo && r.shot)) continue;
          // the rock it was aimed at is caught a little more generously
          const d = segDist3(r.p, a, b) - r.rad * 0.9 - (r === q.lock ? 0.6 + r.rad * 0.6 : 0.35);
          if (d < 0 && d < hd) { hit = r; hd = d; }
        }
        if (hit) { if (hit.photo) sample(q, hit); else if (hit.haz) deflect(q, hit); else attach(q, hit); }
        else if (q.len >= q.max) q.phase = 'miss';
      } else if (q.phase === 'core') {
        // the harpoon holds on for a moment while it cuts, then lets go and comes home with the core
        q.k += dt / 0.7;
        if (q.k >= 1) {
          const d = vsub(o.p, tp), l = vlen(d) || 1;
          q.phase = 'miss'; q.len = l; q.u = vsc(d, 1 / l); q.coreRock = o; q.rock = null; q.slow = 1;
        }
      } else if (q.phase === 'miss') {
        q.len -= (q.slow ? 0.8 : 1.8) * hs * dt;
        if (q.len <= 0) { q.phase = 'done'; if (q.coreRock) coreHome(q); }
      } else if (q.phase === 'reel') {
        let e;
        if (q.heavy) { q.k += dt / q.dur; q.ten = Math.max(0, q.ten - 0.5 * dt); e = ease(Math.min(1, q.k)); }
        else { q.k += dt / 0.8; e = q.k * q.k; }
        o.p = vadd(q.p0, vsc(vsub(tp, q.p0), Math.min(1, e)));
        // grains shake loose on the way in
        if (rnd() < dt * 22) shed(o, 1, { dust: 1, chips: rnd() < 0.2 ? 1 : 0, dir: vsc(vnorm(vsub(o.p, tp)), 0.5), sp: 0.7, s: 0.55, life: 1.2 });
        o.scale = 1 - 0.75 * Math.min(1, e);
        if (q.k >= 1) { q.phase = 'done'; o.state = 'gone'; capture(o, q.tip, q.auto); }
      }
    }
  }
  tethers = tethers.filter(q => q.phase !== 'done');
  pruneRocks(o => o.state !== 'gone');
  // particles; in orbit some fly down to the resources
  const box = {}, spot = p => {
    if (p.hold) { const r = box.ship || (box.ship = ship ? shipRect() : [W / 2, H / 2, W / 2, H / 2]); return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; }
    const r = box[p.to] || (box[p.to] = $(p.to).getBoundingClientRect()); return [r.left + r.width / 2, r.top + r.height / 2];
  };
  for (const p of parts) {
    p.t += dt;
    if (p.to) {
      if (hang.open || hudOff) { p.t = p.life; continue; }   // no counter on screen to fly to
      if (p.t < 0) continue;
      const k = clamp(p.t / p.life, 0, 1); if (p.sx == null) { p.sx = p.x; p.sy = p.y; }
      const [tx, ty] = spot(p), at = k => { const e = k * k * (1.6 - 0.6 * k), m = Math.sin(k * Math.PI), dx = tx - p.sx, dy = ty - p.sy, l = Math.hypot(dx, dy) || 1; return [lerp(p.sx, tx, e) - dy / l * m * p.bend, lerp(p.sy, ty, e) + dx / l * m * p.bend]; };
      [p.x, p.y] = at(k); p.tail = [at(Math.max(0, k - 0.05)), at(Math.max(0, k - 0.1))];
      if (k >= 1 && p.last && !p.hold) landed(p.to);
    } else { p.x += p.vx * dt; p.y += p.vy * dt; }
  }
  parts = parts.filter(p => p.t < p.life);
  streakStep();
  fx.shake = Math.max(0, fx.shake - dt * 0.6);
  fx.flash = Math.max(0, fx.flash - dt * 3);
  for (const a of aims) a.t += dt;
  aims = aims.filter(a => a.T ? a.t < a.T + 0.3 && tethers.some(q => q.lock === a.o && q.phase === 'shoot') : a.t < 0.6);
  // a letter on long trips
  if (S.trip && !S.trip.star && !S.trip.msg && tripP() > 0.4) {
    S.trip.msg = 1;
    const m = MESSAGES.find(x => x.on === 'trip' && !S.msg.sent[x.id] && missionDay() >= (x.minDays || 0));
    if (m && S.trip.days > 20) queueMsg([m], sunAU());
  }
  hudT -= dt;
  if (hudT <= 0) { updateHUD(false); setMood(moodNow(), !!S.trip, sunAU()); radioTick(); hudT = 0.25; }
  msgT -= dt; if (msgT <= 0) { checkMsgs(); msgT = 1; }
  if (Math.floor(t / 5) !== Math.floor((t - dt) / 5)) save();
}

// A world is far away: as the camera turns it must stay put among the stars, showing the same face, and near the edges
// of the screen it must grow and stretch just as the sky round it does (a wide lens does that to everything).
// So each one is painted on the sky as a round disc in a reference picture, and the renderer carries every pixel's line
// of sight back into that picture (BODY_FS, uDec). Its view turn (V) and light (Ls) are those of that picture.
// The reference is the usual view (outside: the first camera angle; in the cockpit: straight ahead from the seat), turned
// toward the world as the world comes toward the middle of the screen: so it is round in the usual view, round in the
// middle, and on its way to the edges it stays fixed on the sky, stretching with the stars.
// rows of the matrix whose columns are: across the line of sight (screen right), up, and back along it toward the viewer
function sightCols(u) {
  const z = vsc(u, -1), x = vnorm(vsub([1, 0, 0], vsc(z, z[0]))), y = vcross(z, x);
  return [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]];
}
const M3I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// the turn taking the view axis (0, 0, -1) toward the direction u by the angle a
function turnToward(u, a) {
  const k0 = [u[1], -u[0], 0], sl = Math.hypot(k0[0], k0[1]);
  if (sl < 1e-6 || Math.abs(a) < 1e-6) return M3I;
  const k = [k0[0] / sl, k0[1] / sl, 0], c = Math.cos(a), sn = Math.sin(a), C = 1 - c;
  return [[c + C * k[0] * k[0], C * k[0] * k[1] - sn * k[2], C * k[0] * k[2] + sn * k[1]],
    [C * k[1] * k[0] + sn * k[2], c + C * k[1] * k[1], C * k[1] * k[2] - sn * k[0]],
    [C * k[2] * k[0] - sn * k[1], C * k[2] * k[1] + sn * k[0], c + C * k[2] * k[2]]];
}
// a disc of radius r whose middle is o from the principal point of a picture with focal length f: its mean angular radius
const angR = (r, o, f) => ((Math.atan((o + r) / f) - Math.atan((o - r) / f)) / 2 + Math.atan(r / Math.hypot(f, o))) / 2;
function shownPoses(all) {
  const out = [], c = comp().ship, f0 = focal(), cam = [CV.cx, CV.cy, CV.f], rT = M3.tr(CV.rel);
  const E = ck.p > 0 && ckReady() ? ck.p * ck.p * (3 - 2 * ck.p) : 0;
  const relK = E ? M3.mul(camBasis(-Math.PI / 2, 0), M3.tr(Q0)) : null;
  const relB = !E ? M3I : E < 1 ? blendRot(M3I, relK, E) : relK, fB = lerp(f0, ckFocal(), E), cB = [lerp(c[0], W / 2, E), lerp(c[1], H / 2, E)];
  for (const p of poses()) {
    // its line of sight now, and in the usual picture (the camera only turns: the same line in the world)
    const u = M3.mv(CV.rel, p.u), ub = M3.mv(relB, p.u), rho = p.rho;
    const as = Math.acos(clamp(-ub[2], -1, 1)), an = Math.acos(clamp(-u[2], -1, 1)), rg = (LOOK[p.id].ring || [0, 1])[1];
    if (!all && an - Math.min(1.2, rho * rg) > 1.15) continue;      // out of the picture, rings and all
    const z = Math.min(-0.02, u[2]), q = { id: p.id, z: p.z, fade: p.fade, x: CV.cx - CV.f * u[0] / z, y: CV.cy + CV.f * u[1] / z, R: CV.f * Math.tan(rho) };
    q.B = M3.mul(baseOf(p.id), M3.tr(p.Q));
    // the reference picture: the usual one while the world is near its middle, else one turned most of the way toward it
    const beta = Math.max(as > 0.01 ? sstep(0, 1, 1 - an / as) : 1, 1 - 1.1 / Math.max(as, 1.1));
    const relR = M3.mul(M3.tr(turnToward(ub, beta * as)), relB), ur = M3.mv(relR, p.u);
    // the same size in the sky, whichever picture it is round in
    const oR = fB * Math.tan((1 - beta) * as);
    let lo = 0, hi = 2.5 * fB * Math.tan(rho) + 4;
    for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (angR(m, oR, fB) < rho) lo = m; else hi = m; }
    const at = [cB[0] + fB * ur[0] / -ur[2], cB[1] - fB * ur[1] / -ur[2], lo];
    q.V = M3.mul(M3.tr(relR), sightCols(ur)); q.Ls = M3.mv(M3.tr(q.V), L);
    q.dec = { U: M3.mul(relR, rT), cam, ref: [cB[0], cB[1], fB], at };
    out.push(q);
  }
  return out;
}
let SPOT = '700 10px "Space Mono", monospace';
// dust and stream grit, projected; a speck behind the ship is hidden by it
function drawGrit(a) {
  const ctx = F.getCtx(), r = shipRect(), sd = proj(shipT())[2], tr = !!S.trip, dv = dustV(), D = d0();
  ctx.fillStyle = F.CREAM; ctx.strokeStyle = F.CREAM;
  const one = (p, al, v, blur) => {
    const s = proj(p); if (!(s[2] > 0.5) || s[0] < -30 || s[0] > W + 30 || s[1] < -30 || s[1] > H + 30) return;
    if (s[2] > sd && s[0] > r[0] && s[0] < r[2] && s[1] > r[1] && s[1] < r[3]) return;
    const near = D / s[2];
    ctx.globalAlpha = al * a * clamp(near, 0.25, 1);
    if (blur) { const e = proj(vsub(p, vsc(v, blur))); if (e[2] > 0.5) { ctx.lineWidth = near > 1.2 ? 1.6 : 1; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(e[0], e[1]); ctx.stroke(); return; } }
    const z = near > 1.2 ? 2 : 1.2; ctx.fillRect(s[0], s[1], z, z);
  };
  for (const d of dust) one(d.p, d.a, dv, tr ? 0.09 : 0);
  for (const g of sdust) one(g.p, g.a, g.v, 0.07);
  ctx.globalAlpha = 1;
}
// Volume II: where the galaxies sit, fixed to the ship like the planets (directions in the sky's frame)
function deepDirs(kind) {
  const Ct = M3.tr(camRot(P0, 0)), f = focal();
  const dirAt = (sx, sy) => norm(M3.mv(Ct, norm([(sx - CV.cx) / f, (CV.cy - sy) / f, -1])));
  const up = norm(M3.mv(Ct, [0, 1, 0])), right = norm(M3.mv(Ct, [1, 0, 0]));
  const perp = (v, a) => norm(vsub(v, vsc(a, vdot(a, v))));
  const n = noseAt();   // straight ahead, like the planets
  if (kind === 1) { const A = dirAt(n.x, n.y); return [A, perp(vadd(up, vsc(right, 0.35)), A)]; }
  const A = dirAt(n.x, n.y);
  const B = norm(vadd(vsc(A, -1), vadd(vsc(up, 0.25), vsc(right, -0.5))));
  return [A, norm(vadd(vsc(A, -0.55), vadd(vsc(up, 0.8), vsc(right, -0.25)))), B, norm(vadd(vsc(B, -0.6), vsc(up, 0.7)))];
}
// the way the ship flies (+x in the 3D world), in the sky's frame: for the light-speed effects
const velW = () => norm(M3.mv(M3.tr(camRot(P0, 0)), M3.mv(Q0, [1, 0, 0])));
// ---------- black holes: Sagittarius A* and Gaia BH1 (drawn by hole.js, described in data.js) ----------
const holeOf = id => (BODIES[id] && BODIES[id].hole) || null;
const holeOn = () => !!(R && R.holeOK && R.holeOK());
const canView = id => !!(LOOK[id] || (holeOf(id) && holeOn()));
// how finely the light is traced, by graphics level: step scale, most steps, octaves of gas texture, traced pixels, sky atlas size.
// A slow device steps this down by itself before anything else in the picture (frame())
const HOLE_Q = [[1.8, 170, 1, 0.22e6, 512], [1.5, 240, 2, 0.4e6, 640], [1.2, 320, 3, 0.65e6, 768], [1, 420, 3, 1.0e6, 768]];
// the level is found again in each session, from the frame rate (it used to be kept, and only ever went down)
let holeLv = 3, holeSeen = 0, holeFast = 0, holeUps = 0;
try { localStorage.removeItem('si-hole-auto'); } catch (e) { }
// a graphics level the player chose limits it; one the game lowered by itself for the planets does not
const holeLevel = () => gfxAuto() ? holeLv : Math.min(gfxLevel(), holeLv);
const FACES = [ // rows: right, up, back, for cameras looking along +x, -x, +y, -y, +z, -z
  [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]];
// how the sky sits in the 3D world (rows): the world direction of a point on the sky map is this times its direction
const skyTurnM = cam => { const c = Math.cos(cam.lon), sn = Math.sin(cam.lon), B = [[-c, -sn, 0], [0, 0, 1], [sn, -c, 0]]; return cam.M ? M3.mul(cam.M, B) : B; };
const HK = { key: '', t: -9, W0: null };
// a star beside the hole, as a bare disc (no glare): the hole bends the star's light, not the camera's
function holeStar(cam, dir, rad, col) {
  const p = M3.mv(cam.C, dir); if (p[2] > -0.02) return;
  const k = cam.f / -p[2], dk = rad * cam.f;
  R.drawSun(cam.x + p[0] * k, cam.y - p[1] * k, dk, Math.max(2, dk * 0.3), 0, col);
}
// the hole to draw on the game screen and how near it is (1 = parked beside it)
function holeHere() {
  if (!S.trip) return holeOf(S.loc) ? { id: S.loc, k: 1 } : null;
  if (!S.trip.star) return null;
  const p = tripP(), durS = S.trip.dur / 1000, pShow = Math.max(0.88, 1 - 25 / durS), pGone = Math.min(0.06, 6 / durS);
  if (holeOf(S.trip.to) && p > pShow) return { id: S.trip.to, k: sstep(pShow, 1, p) };
  if (holeOf(S.trip.from) && p < pGone) return { id: S.trip.from, k: 1 - sstep(0, pGone, p) };
  return null;
}
// o: tag, A (where the hole is, a direction in the world), D (how far, Rs), n (the disc's axis), star (a direction or null)
function holeDraw(cam, sA, id, o) {
  const h = holeOf(id), q = HOLE_Q[holeLevel()], S2 = q[4], th = Math.tan(47.5 * Math.PI / 180), Wn = skyTurnM(cam);
  const col = h.comp ? kelvin(BODIES[id].star.teff) : null;
  if (o.star) holeStar(cam, o.star, h.comp, col);
  // the sky all round, for light that comes from off the screen: drawn again only when it changes
  const key = [o.tag, id, S2, obsNow().map(x => x.toFixed(2)).join(), (sA[3] || 0).toFixed(2), R.skyDone && R.skyDone() ? 1 : 0, o.star ? Wn.flat().concat(o.star).map(x => x.toFixed(3)).join() : ''].join('|');
  if (key !== HK.key && (!HK.W0 || HK.tag !== o.tag || t - HK.t > 0.7)) {
    R.atlasBegin(S2);
    FACES.forEach((C, i) => { R.atlasFace(i); const fc = { C, lon: cam.lon, M: cam.M, f: (S2 / 2) / th, x: S2 / 2, y: S2 / 2 }; skyDraw(fc, ...sA); if (o.star) holeStar(fc, o.star, h.comp, col); R.atlasStore(i); });
    R.atlasEnd(); Object.assign(HK, { key, t, W0: Wn, tag: o.tag });
  }
  const A = o.A, D = o.D, n = o.n, e1 = norm(vsub(A, vsc(n, vdot(n, A))));
  const disc = h.disc || [0, 0, 0, 0];
  // time by the hole's own clock (one unit is the time light takes to cross its radius), run faster to be seen
  const T = h.disc ? (performance.now() / 1000 * h.lapse / h.rs) % 20000 : 0;
  let spot = [0, 0, 0, 1];
  if (h.spot) {
    // a flare: a blob of hot gas that circles the hole a couple of times and fades, as the GRAVITY instrument saw in 2018
    const cyc = T / 190, x = cyc - Math.floor(cyc), env = sstep(0, 0.12, x) * (1 - sstep(0.62, 0.86, x));
    const r = h.spot[0] + 0.9 * Math.sin(Math.floor(cyc) * 2.4);
    spot = [r, Math.floor(cyc) * 1.9 + Math.sqrt(0.5 / (r * r * r)) * T, h.spot[1] * env, h.spot[2]];
  }
  const px = R.size ? R.size() : [W, H];
  R.drawHole(cam, { pos: vsc(A, -D), n, e1, diskG: disc, diskL: h.light || [6000, 1, 3, 1], t: T, spot, tanA: th, far: Math.max(3 * D, 120),
    rot: M3.mul(Wn, M3.tr(HK.W0)), q: [q[0], q[1], h.disc ? Math.max(disc[1] * 1.2 + 2, 12) : 14, q[2]], budget: q[3], scale: Math.sqrt(q[3] / Math.max(1, px[0] * px[1])) });
  holeSeen = t;
}
// on the game screen: straight ahead of the ship, like the planets; the disc lies level, tipped a little towards the camera
function holeMain(cam, sA) {
  const hh = holeHere(); if (!hh || !holeOn()) return;
  const h = holeOf(hh.id), Ct = M3.tr(camRot(P0, 0)), f = focal(), nz = noseAt();
  const A = norm(M3.mv(Ct, norm([(nz.x - CV.cx) / f, (CV.cy - nz.y) / f, -1])));
  const up = norm(M3.mv(Ct, [0, 1, 0])), upP = norm(vsub(up, vsc(A, vdot(A, up))));
  const n = norm(vadd(vsc(upP, Math.cos(h.incl || 0)), vsc(A, -Math.sin(h.incl || 0))));
  const D = h.d * (1 + 45 * (1 - hh.k) * (1 - hh.k));
  holeDraw(cam, sA, hh.id, { tag: 'main', A, D, n, star: null });
  // where it is on the screen, and how wide the ring of bent light round it: a small hole gets faint marks (render())
  const pc = M3.mv(cam.C, A);
  HK.mark = pc[2] < -0.05 ? { id: hh.id, x: cam.x + pc[0] * cam.f / -pc[2], y: cam.y - pc[1] * cam.f / -pc[2], r: Math.sqrt(2 / D) * cam.f, at: t } : null;
}
// in the viewer: the camera circles the hole; the disc and the companion star keep their places in the world
const holeStarDir = () => {
  // Gaia BH1's companion, put in front of the bright middle of the Milky Way
  const at = window.__holeStar || [8, 30];
  return norm(M3.mv(skyTurnM(mainCam()), skyOfGal(at[0], at[1])));
};
function holeView(cam, C, id) {
  const h = holeOf(id), A = vsc(C[2], -1), star = h.comp ? view.star || holeStarDir() : null;
  holeDraw(cam, [0.9, [1, 1, 1], 0.9, 0], id, { tag: 'view', A, D: h.dv, n: [0, 1, 0], star });
  if (!star) return;
  const cb = clamp(vdot(A, star), -1, 1), beta = Math.acos(cb), tE = Math.sqrt(2 / h.dv);
  // the camera's own glare round the star, laid where the hole shifts its brighter image to (not when it is drawn out into a ring)
  if (beta > 1e-4) {
    const th = (beta + Math.sqrt(beta * beta + 4 * tE * tE)) / 2, u = norm(vsub(star, vsc(A, cb)));
    const pc = M3.mv(cam.C, vadd(vsc(A, Math.cos(th)), vsc(u, Math.sin(th))));
    if (pc[2] < -0.02) { const k = cam.f / -pc[2]; R.drawSun(cam.x + pc[0] * k, cam.y - pc[1] * k, 0.5, 20 * uiScale(), 0.3 * sstep(tE * 0.5, tE * 1.6, beta), kelvin(BODIES[id].star.teff)); }
  }
  // left alone, the view drifts: the star slides behind the hole and its light is drawn out into a ring (the ship's own
  // nine-second orbit does this, here slowed several hundred times)
  const d = Math.min(0.05, Math.max(0, t - (view.tp || t))); view.tp = t;
  if (t - (view.touch || -9) > 3) {
    if (beta > 0.2 && beta > (view.b0 || 0)) view.drift = -(view.drift || 1);
    view.yaw += (view.drift || 1) * 0.006 * clamp(beta / 0.05, 0.22, 1) * d;   // slower while the ring forms
  }
  view.b0 = beta;
}
// the viewer's first look at a hole: the disc nearly edge-on, or the companion star a little to one side
function holeStartView(id) {
  const hl = holeOf(id); view.star = null; view.drift = 1; view.b0 = 0;
  view.zoom = hl.zoom[2]; view.pitch = hl.pitch; view.yaw = 0;
  if (!hl.comp) return;
  view.star = holeStarDir();
  const up = Math.abs(view.star[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], sd = norm(vcross(view.star, up));
  Object.assign(view, lookAlong(norm(vadd(view.star, vadd(vsc(sd, 0.085), vsc(norm(vcross(sd, view.star)), 0.002))))));
  // drift towards the star first
  const ang = y => Math.acos(clamp(vdot(vsc(camRot(view.pitch, y)[2], -1), view.star), -1, 1));
  view.drift = ang(view.yaw + 0.01) < ang(view.yaw - 0.01) ? 1 : -1;
}
// the camera's turn (pitch, yaw) that looks along a direction in the world
const lookAlong = d => ({ pitch: clamp(Math.asin(clamp(-d[1], -1, 1)), -1.45, 1.45), yaw: Math.atan2(-d[0], -d[2]) });

function skyDraw(cam, gSky, tint, gStars, beta) {
  const dp = deepNow(), sk = skyFrame(cam);
  R.setObs(obsNow());
  R.setMotion(sk(velW()), beta || 0);
  R.drawSky(cam, gSky * lerp(1, dp.kind === 1 ? 0.3 : 0, dp.g), tint);
  R.drawStars(cam, gStars * lerp(1, dp.kind === 1 ? 1.1 : 0.12, dp.g));
  if (dp.g > 0) R.drawDeep(cam, dp.kind, dp.g, ...deepDirs(dp.kind).map(sk));
  starGlows(cam, 1);
}
// directions in the 3D world, turned back onto the sky's own frame (cam.M turns the whole sky)
const skyFrame = cam => { const Mt = cam.M ? M3.tr(cam.M) : null; return v => Mt ? M3.mv(Mt, v) : v; };

// ---------- the real sky ----------
// The stars are the real ones, at their real distances (catalog.js), so the sky changes as the ship moves among them.
// Where a place is among the stars (light-years, on the sky map): the Sun and its planets at the centre.
const PX = id => isV2(id) ? skyOfEq(starXYZ(id)) : [0, 0, 0];
const tripF = () => { const tr = S.trip; return tr.jump ? tripP() : tr.pr.d > 0 ? clamp(distAt(tr.pr, tripP()) / tr.pr.d, 0, 1) : 1; };
// Thousands of light-years out, the catalogue's stars are all far behind; the ones around you would be others,
// so on the way to the galaxies the stars stop moving after the first 40 light-years and stand in for them.
const isDeep = id => !!(BODIES[id] && BODIES[id].deep);
function obsNow() {
  if (inP()) return [0, 0, 0];
  if (!S.trip) return isDeep(S.loc) ? S.obsFix || [0, 0, 0] : PX(S.loc);
  if (!S.trip.star) return [0, 0, 0];
  const tr = S.trip, a = PX(tr.from), b = PX(tr.to), f = tripF();
  if (isDeep(tr.from)) return S.obsFix || [0, 0, 0];
  const o = a.map((x, i) => lerp(x, b[i], f));
  if (!isDeep(tr.to)) return o;
  const d = vsub(o, a), l = vlen(d);
  return l > 40 ? vadd(a, vsc(d, 40 / l)) : o;
}
const skyLon = () => 2 * Math.PI * (S.skyOff - 0.25);
// a direction on the sky map, in the 3D world before the sky's turn (the same steps as the star shader)
function skyW(s0, lon) {
  const c = Math.cos(lon), sn = Math.sin(lon);
  const x = s0[0] * c + s0[1] * sn, y = -s0[0] * sn + s0[1] * c;
  return [-x, s0[2], -y];
}
// the turn of the sky that puts a world's stretch of it behind the ship
function skyBehind(id, lon = skyLon()) {
  const a = SKYAT[id]; if (!a || !P0C) return null;
  const f = skyW(skyOfGal(a[0], a[1]), lon), n = skyW(skyOfGal(0, 90), lon), g = a[2] * Math.PI / 180;
  const u = vnorm(vsub(n, vsc(f, vdot(n, f)))), r = vcross(f, u), c = Math.cos(g), k = Math.sin(g);
  const X = vadd(vsc(r, c), vsc(u, k)), Y = vsub(vsc(u, c), vsc(r, k));
  return M3.mul(M3.tr(P0C()), [X, Y, vsc(f, -1)]);
}
const skyMat = () => flight().M;
// Very bright stars get a glow: Alpha Centauri seen from Proxima, the Sun behind you as you leave it,
// the star ahead as you get there. Magnitudes from each star's real distance from the ship.
let NEAR = null;
function nearStars() {
  if (NEAR) return NEAR;
  const B = brightStars(); NEAR = [];
  for (let i = 0; i < N_BRIGHT; i++) { const o = i * 6, d = B[o + 3]; if (d < 60) NEAR.push({ p: [B[o] * d, B[o + 1] * d, B[o + 2] * d], d0: d, m: B[o + 4], col: kelvin(B[o + 5]) }); }
  NEAR.push({ p: [0, 0, 0], d0: 32.616, m: 4.83, col: [1, 0.965, 0.92] });
  for (const e of EXTRA) { const v = skyOfGal(e.l, e.b); NEAR.push({ p: v.map(x => x * e.ly), d0: e.ly, m: e.V, col: kelvin(e.K) }); }
  return NEAR;
}
// leaving a star and reaching one, the Sun drawn beside the ship hands over to the star at its real place
function compSun() {
  const tr = S.trip; if (!tr || !tr.star) return 1;
  const el = (Date.now() - tr.t0) / 1000, rem = tr.dur / 1000 - el;
  return Math.max(1 - sstep(0, 2.5, el), 1 - sstep(0, 2.5, rem));
}
function starGlows(cam, k) {
  if (!R || k <= 0 || R.skyNow()) return;   // not under a pack's sky: these are our own near stars
  const o = obsNow(), CM = cam.M ? M3.mul(cam.C, cam.M) : cam.C, tr = S.trip && S.trip.star ? S.trip : null;
  const ends = tr ? [PX(tr.from), PX(tr.to)] : [], cs = compSun();
  const b = betaNow(), vel = skyFrame(cam)(velW());
  glowLog.length = 0;
  for (const s of nearStars()) {
    const q = vsub(s.p, o), d = vlen(q);
    if (d < 0.12) continue;   // the star you are at: drawn as the Sun
    const m = s.m + 5 * Math.log10(d / s.d0);
    if (m > -2) continue;
    let w = skyW(vsc(q, 1 / d), cam.lon), D = 1;
    if (b > 0.001) {
      const c = vdot(w, vel), pp = vsub(w, vsc(vel, c)), pl = vlen(pp), co = (c + b) / (1 + b * c);
      if (pl > 1e-5) w = vadd(vsc(vel, co), vsc(pp, Math.sqrt(Math.max(0, 1 - co * co)) / pl));
      D = (1 + b * c) / Math.sqrt(1 - b * b);
    }
    const p = M3.mv(CM, w);
    if (p[2] > -0.02) continue;
    const x = cam.x + p[0] * cam.f / -p[2], y = cam.y - p[1] * cam.f / -p[2];
    const au = Math.pow(10, (m + 26.74) / 5);                 // as bright as the Sun seen from this far (AU)
    const inten = Math.max(clamp(0.05 * (-2 - m), 0, 0.45), au < 1e4 ? clamp(1.25 / Math.sqrt(au), 0, 1.5) : 0);
    let f = k * clamp(D * D, 0, 3);
    if (ends.some(e => vlen(vsub(e, s.p)) < 0.01)) f *= 1 - cs;
    if (f <= 0.002) continue;
    R.drawSun(x, y, 0, (20 + 70 / Math.sqrt(au)) * uiScale(), inten, s.col.map(c => c * f));
    glowLog.push([Math.round(x), Math.round(y), +m.toFixed(2), +f.toFixed(2)]);
  }
}
const glowLog = [];
// The real sky behind the chart, seen from the Sun and turned with the chart's camera: the Solar System chart lies
// in the plane of the ecliptic, the nearby stars and the Milky Way in the plane of the galaxy.
const rows9 = a => [[a[0], a[1], a[2]], [a[3], a[4], a[5]], [a[6], a[7], a[8]]];
const OBLIQ = 23.4393 * Math.PI / 180;
function mapSkyCam() {
  const v = MAP.view, E = MAP.cam.matrixWorldInverse.elements;
  const Rv = [[E[0], E[4], E[8]], [E[1], E[5], E[9]], [E[2], E[6], E[10]]];       // chart -> camera
  const Gm = rows9(G2S), swap = [[1, 0, 0], [0, 0, -1], [0, 1, 0]];            // chart (x, y up, z) -> (x, -z, y)
  let A;                                                                       // chart -> the sky map
  if (v.scale === 'sun') A = M3.mul(rows9(E2S), M3.mul(M3.Rx(OBLIQ), swap));   // ecliptic -> equator -> sky
  else if (v.scale !== 'gal') A = M3.mul(Gm, swap);
  else { const a = 2.62, c = [-Math.cos(a), 0, -Math.sin(a)]; A = M3.mul(Gm, [c, [c[2], 0, -c[0]], [0, 1, 0]]); }
  const Wm = [[-1, 0, 0], [0, 0, 1], [0, -1, 0]];                               // the sky map -> the shaders' world
  return { C: M3.mul(Rv, M3.mul(M3.tr(A), M3.tr(Wm))), lon: 0, M: null, f: MAP.cam.projectionMatrix.elements[5] * H / 2, x: W / 2 - (v.offX || 0), y: H / 2 - (v.offY || 0) };
}
function mapSkyDraw(cam) {
  const gal = MAP.view.scale === 'gal' || MAP.view.scale === 'pack';   // from outside the Milky Way there is no band across the sky, only faint far galaxies
  R.setObs([0, 0, 0]); R.setMotion([0, 0, 1], 0);
  R.drawSky(cam, gal ? 0 : 0.95, [1, 1, 1]);
  R.drawStars(cam, gal ? 0.12 : 1);
}
function drawChartWorlds() {
  const tt = performance.now() / 1000;
  for (const b of MAP.shown()) {
    if (b.R < 0.6) continue;
    const v = VIEW[b.id] || { a0: 0 }, mini = !(R.readyFull && R.readyFull(b.id));
    if (b.id === 'sol') R.drawSun(b.x, b.y, 1, b.R * 0.8, 0.4, [1, 0.5, 0.14]);
    // on the chart every world shows a lit face: one between us and the Sun would be a black disc, so its light comes round the side
    let Lc = b.L; if (Lc[2] < 0.5) { const m = Math.hypot(Lc[0], Lc[1]) || 1, k = 0.866 / m; Lc = [Lc[0] * k, Lc[1] * k, 0.5]; }
    R.drawBody(b.id, b.x, b.y, b.R, { spin: v.a0 + tt * 0.05 * (BODIES[b.id].spin || 1), L: Lc, B: b.B, expo: 1.0, mini, amb: 0.05 });
  }
}
let hop = null;   // moving to another world pack (goPack)
function render() {

  const sl = sunNow(), au = sl.au;
  const lg = clamp(Math.log10(au + 0.3) / 2, 0, 1);
  const M = Math.max(W, H);
  const hz = ease(hang.z);
  const catOpen = !$('cat').hidden;
  const moving = view.mode === 'viewer' && view.id && (vt.dir !== 0 || vt.k < 1);
  artFrame(!!(view.id || catOpen || (MAP && !$('sheetMap').hidden)));   // no light tunnel behind the chart
  if (R && !R.isLost()) R.useSky(inX(view.id || S.loc) ? 1 : 0);   // each galaxy has its own sky
  if ((view.id || catOpen) && !moving) {
    // catalogue and viewer: the sky, the Sun and the chosen world, seen by a camera that circles it
    if (G) G.hide();
    if (R && !R.isLost()) {
      R.pump(64); R.begin();
      let ok = true;
      if (view.id) {
        const C = camRot(view.pitch, view.yaw), V = M3.mul(view.C0, M3.tr(C));
        const hv = holeOf(view.id) && holeOn();
        // a black hole is looked at through a long lens: the zoom changes the lens, not the size of a globe
        const cam = { C, lon: view.lon, M: skyMat(), f: focal() * (hv ? view.zoom : 1), x: view.x, y: view.y };
        if (hv) { skyDraw(cam, 0.9, [1, 1, 1], 0.9, 0); holeView(cam, C, view.id); R.finish(0); $('vMsg').hidden = true; F.clear(); return; }
        R.setObs(obsNow()); R.setMotion(skyFrame(cam)(velW()), 0); R.drawSky(cam, 0.9, [1, 1, 1]); R.drawStars(cam, 0.9); starGlows(cam, 1);
        // the Sun (or the world's own star) stays put in the sky: turn far enough and it shines from behind the world
        const Lv = M3.mv(M3.tr(V), VIEW_L), vl = lightOf(view.id), sa = vl.au;
        if (view.id === 'sol') { const r = view.R * view.zoom; R.drawSun(view.x, view.y, 1, r * 0.4, 0.16, [1, 0.42, 0.1]); }
        else if (Lv[2] < -0.02 && !vl.none) {
          const k = cam.f / -Lv[2];
          R.drawSun(view.x + Lv[0] * k, view.y - Lv[1] * k, vl.disk * M, (26 + 70 / Math.sqrt(sa)) * uiScale(), clamp(1.25 / Math.sqrt(sa), 0.12, 1.5), vl.col);
        }
        viewerSun2(V, view.x, view.y, cam.f, 1);
        drawCompanions(0, view.x, view.y, view.R * view.zoom, V, Lv, cam.f, 1);
        ok = R.drawBody(view.id, view.x, view.y, view.R * view.zoom, { spin: view.spin, L: Lv, B: heroBase(view.id), expo: 1.0, V, lc: tintOf(vl.col) });
        drawCompanions(1, view.x, view.y, view.R * view.zoom, V, Lv, cam.f, 1);
      } else skyDraw(mainCam(), 0.9, [1, 1, 1], 0.9, 0);
      R.finish(catOpen && !view.id ? 0.5 : 0);
      $('vMsg').hidden = ok || $('viewer').hidden;
    }
    F.clear();
    return;
  }
  const e = moving ? ease(vt.k) : 0;
  const mapOpen = !!(MAP && !$('sheetMap').hidden);
  if (R && !R.isLost()) {
    R.pump(S.started && !hop ? 48 : 256);
    R.begin();
    // while moving to or from the viewer, e goes from 0 (game) to 1 (viewer)
    const tint = [lerp(1.04, 0.9, lg), lerp(0.98, 0.96, lg), lerp(0.92, 1.1, lg)].map(x => lerp(x, 1, e));
    let cam = mainCam(), V = null, Lv = null;
    if (moving) {
      const C = camRot(view.pitch, view.yaw);
      V = M3.mul(view.C0, M3.tr(C)); Lv = M3.mv(M3.tr(V), VIEW_L);
      cam = { C: blendRot(cam.C, C, e), lon: cam.lon + wrapPi(view.lon - cam.lon) * e, M: cam.M, f: cam.f, x: lerp(cam.x, view.x, e), y: lerp(cam.y, view.y, e) };
    }
    if (mapOpen && !moving) { mapStep(); MAP.camUpdate(); mapSkyDraw(mapSkyCam()); }
    else { const sA = [lerp(0.85 + lg * 0.45, 0.9, e), tint, lerp(0.8 + lg * 0.4, 0.9, e), betaNow() * (1 - e)]; skyDraw(cam, ...sA); holeMain(cam, sA); }
    const disk = sl.disk * M, lv = M3.mv(CV.rel, L), sun = lv[2] < -0.03 ? [CV.cx + CV.f * lv[0] / -lv[2], CV.cy - CV.f * lv[1] / -lv[2]] : null;
    const cs = compSun();
    const shown = shownPoses();
    // at the Sun, the star is the world ahead of the ship: its glare sits behind the disc
    const solP = mapOpen ? null : shown.find(p => p.id === 'sol');
    // far away it is only a glare; close to, a disc: one hands over to the other as it grows
    const solK = solP ? sstep(4, 34, solP.R) : 0;
    if (solK > 0) R.drawSun(solP.x, solP.y, 1, solP.R * 0.45, 0.24 * solK, [1, 0.42, 0.1]);
    // the Sun grows and shrinks with the camera's zoom, like the worlds beside it (shownPoses)
    const kz = CV.f / focal();
    if (!mapOpen && solK < 1 && e < 1 && sun && !sl.none && cs > 0.002) R.drawSun(sun[0], sun[1], solP ? Math.min(disk * kz, solP.R) : disk * kz, (26 + 70 / Math.sqrt(au)) * uiScale() * kz, clamp(1.25 / Math.sqrt(au), 0.12, 1.5) * (1 - e) * (1 - solK) ** 2, (sl.col || [1, 0.965, 0.92]).map(c => c * cs));
    if (!mapOpen && cs > 0.002 && e < 1) {
      const at = S.trip ? (S.trip.star ? (tripP() < 0.5 ? S.trip.from : S.trip.to) : null) : S.loc, s2 = at && sun2At(at, L);
      if (s2) drawSun2(s2, M3.mv(CV.rel, s2.L), CV.cx, CV.cy, CV.f, kz, cs * (1 - e));
    }
    const vl = moving ? lightOf(view.id) : null;
    if (moving && Lv[2] < -0.02 && !vl.none) {
      const sa = vl.au, k = cam.f / -Lv[2];
      R.drawSun(cam.x + Lv[0] * k, cam.y - Lv[1] * k, vl.disk * M, (26 + 70 / Math.sqrt(sa)) * uiScale(), clamp(1.25 / Math.sqrt(sa), 0.12, 1.5) * e, vl.col);
      viewerSun2(V, cam.x, cam.y, cam.f, e);
    }
    const lc = tintOf(sl.col);
    let hero = null;
    if (mapOpen) drawChartWorlds();
    if (moving) hero = shownPoses(true).find(p => p.id === view.id);
    for (const p of shown) {
      if (mapOpen) break;
      if (moving && p.id === view.id) continue;
      R.drawBody(p.id, p.x, p.y, p.R, { spin: spinOf(p.id), L: p.Ls, B: p.B, expo: p.id === 'sol' ? 2 - sstep(0.1, 1, solK) : 1, fade: (1 - e) * (p.fade == null ? 1 : p.fade) * (p.id === 'sol' ? Math.min(1, solK * 8) : 1), V: p.V, dec: p.dec, lc });
    }
    // the chosen world flies to the middle of the screen and grows, turning to face the viewer's light
    if (hero) {
            const hx = lerp(hero.x, view.x, e), hy = lerp(hero.y, view.y, e), hR = Math.exp(lerp(Math.log(hero.R), Math.log(view.R * view.zoom), e));
      const cf = clamp((e - 0.45) / 0.55, 0, 1);
      drawCompanions(0, hx, hy, hR, V, Lv, cam.f, cf);
      R.drawBody(hero.id, hx, hy, hR, {
        spin: lerp(spinOf(hero.id), view.spin, e), L: norm(hero.Ls.map((x, i) => lerp(x, Lv[i], e))),
        B: blendRot(hero.B, heroBase(hero.id), e), expo: 1.0, V: blendRot(hero.V, V, e), dec: hero.dec, flat: e, lc
      });
      drawCompanions(1, hx, hy, hR, V, Lv, cam.f, cf);
    }
    fgc.style.opacity = moving ? String(1 - e) : '';
    R.finish(Math.max(hz * 0.7, mapOpen ? 0.45 : 0), mapOpen ? 0 : undefined);
  }
  g3c.style.opacity = moving ? String(1 - e) : '';
  // ----- the ship and the rocks, in 3D -----
  const ek = UPG.eng.lv[S.lv.eng - 1].kind;
  let burn = 0;
  if (S.trip) {
    const el = Date.now() - S.trip.t0, rem = S.trip.t0 + S.trip.dur - Date.now();
    if (ek === 'chem' || ek === 'ntr') burn = el < 6500 ? smooth(el / 400) * (1 - 0.35 * el / 6500) * smooth((6500 - el) / 900) : 0;
    else burn = 0.55 * clamp(Math.min(el, rem) / 1500, 0, 1);
  }
  burn = Math.max(burn, brakeNow());
  for (const o of rocks) { const s = proj(o.p); o.x = s[0]; o.y = s[1]; o.z = s[2]; o.r = s[2] > 0 ? o.rad * o.scale * CV.f / s[2] : 0; }
  if (G && ship) {
    const inside = ck.p > 0.92 ? 3 : 2;
    if (inside !== lookNow) { lookNow = inside; G.setLook(inside, inside === 3 ? { aok: 0.08 } : { aok: 0.3 }); }
    G.setNear(ck.p > 0 ? 0.02 : 0.3, ck.p > 0 ? 3000 : 6000);
    G.setCam(CV.pos, CV.rows, CV.f, CV.cx, CV.cy);
    // the key light comes from the Sun; with the Sun beyond the ship it is swung some way round towards us, so that the
    // side you see is never quite dark
    const Lk = norm([L[0], L[1] + 0.15 * clamp(-L[2], 0, 1), L[2] + 0.7 + 0.85 * clamp(-L[2], 0, 1)]);
    // the nearest world lights the ship in its own colour, from wherever it stands
    const wd = poses().reduce((a, b) => !a || b.rho > a.rho ? b : a, null);
    if (G.gfx() >= 1) {
      const bc = (wd && BODY_COLOR[wd.id]) || [0.6, 0.6, 0.6], mx = Math.max(...bc);
      G.setLight(M3.mv(M3.tr(Q0), Lk), M3.mv(M3.tr(Q0), norm(vadd(wd ? wd.u : [0.4, -1, 0], [0, -0.12, 0.1]))), bc.map(x => 0.5 + 0.5 * x / mx), wd ? 1.7 * clamp(wd.rho / 0.36, 0, 1.1) : 0);
    } else G.setLight(M3.mv(M3.tr(Q0), Lk), M3.mv(M3.tr(Q0), norm([0.25, -1, 0.35])), [0.8, 0.72, 0.6], wd ? 0.12 + 0.23 * clamp(wd.rho / 0.36, 0, 1) : 0.12);
    const sh = G.ship(), T0 = shipT(), Tr = shipTurn(T0); sh.position.set(T0[0] - Tr[0], bobY(), T0[2] - Tr[2]); sh.rotation.set(Math.sin(t * 0.37) * 0.012 * (1 - ck.p), flipNow(), 0);
    // on the way into the seat the camera passes through the pilot's helmet: the pilot steps aside until you are in
    if (sh !== pilotOf.sh) { pilotOf.sh = sh; pilotOf.o = sh.getObjectByName('pilot'); }
    if (pilotOf.o) pilotOf.o.visible = !(ck.p > 0.15 && ck.p < 0.985);
    G.setBurn(clamp(burn, 0, 1), ek);
    if (ship.starSprite) ship.starSprite.visible = !!bon.star;
    for (const o of rocks) if (o.mesh) {
      o.mesh.position.set(o.p[0], o.p[1], o.p[2]); o.mesh.scale.setScalar(o.rad * o.scale);
      // too close to the lens: out of the way
      o.mesh.visible = o.z > o.rad * 1.2 + 0.5;
    }
    if (G.setBeams) G.setBeams(mapOpen || hz >= 0.6 ? [] : beamList(1 - hz), t);
    if (mapOpen) MAP.frame(); else { wireShip(); G.render({ rocks: hz < 0.6, t }); }
  }
  // ----- marks over them, in CSS pixels -----
  F.clear();
  if (mapOpen) return;
  const ctx = F.getCtx();
  const rockA = 1 - hz;
  if (rockA > 0.02 && ship) {
    drawGrit(rockA);
    for (const o of rocks) {
      if (!(o.z > 0.3)) continue;
      if (o.photo && !hudOff) {
        if (o.shot) { const k = t - o.shot; if (k < 1.2) F.brackets(o.x - o.r * 1.7, o.y - o.r * 1.7, o.x + o.r * 1.7, o.y + o.r * 1.7, 12, F.VERM, 2.2); }
        else F.finder(o.x, o.y, o.r * 1.7 + Math.sin(t * 4) * 2, 0.85 * rockA, F.CREAM);
      }
      // no air out here, so nothing glows: the lines are only the blur of their speed
      if (o.stream && o.state === 'free') {
        const s2 = proj(vsub(o.p, vsc(o.v, 0.3))), dx = s2[0] - o.x, dy = s2[1] - o.y, l = Math.hypot(dx, dy);
        if (l > 1) F.streak(o.x, o.y, dx / l, dy / l, Math.max(l * 1.6, o.r * 4), o.r * 0.42, 0.2 * rockA);
      }
    }
    // the nearest rocks within reach get faint corner marks and their distance
    if (!hudOff && S.started) {
      const from = tipW(0), Rg = range();
      const near = rocks.filter(o => o.state === 'free' && o.z > 0.3 && o.x > 0 && o.x < W && o.y > 0 && o.y < H && !o.photo)
        .map(o => [o, vlen(vsub(o.p, from))]).filter(q => q[1] <= Rg).sort((a, b) => a[1] - b[1]).slice(0, 3);
      ctx.font = SPOT; ctx.textBaseline = 'alphabetic';
      for (const [o, d] of near) {
        const s = Math.max(9, o.r * 1.25), col = o.spec ? TIERS[o.spec.tier].col : F.CREAM;
        ctx.globalAlpha = 0.55 * rockA; if (o !== aim.o || !padOn()) F.brackets(o.x - s, o.y - s, o.x + s, o.y + s, 5, col, 1.2);
        ctx.fillStyle = col; ctx.fillText(Math.round(d) + ' m', o.x + s + 4, o.y - s + 8);
      }
      ctx.globalAlpha = 1;
    }
    // a black hole too small to notice: marks round the ring of light it bends, and its name
    if (!hudOff && S.started && HK.mark && t - HK.mark.at < 0.2 && HK.mark.r < 110 && hz <= 0) {
      const m = HK.mark, s = Math.max(14, m.r + 10);
      ctx.globalAlpha = 0.5; F.brackets(m.x - s, m.y - s, m.x + s, m.y + s, 6, F.CREAM, 1.2);
      ctx.font = SPOT; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = F.CREAM; ctx.fillText(BODIES[m.id].name.replace(/^The /, '').toUpperCase(), m.x + s + 6, m.y - s + 8);
      ctx.globalAlpha = 1;
    }
    // big stones in a stream get red brackets
    if (!hudOff) for (const o of rocks) if (o.big && o.state === 'free' && o.z > 0.3) { const s = Math.max(12, o.r * 1.4) + Math.sin(t * 6) * 2; ctx.globalAlpha = 0.85 * rockA; F.brackets(o.x - s, o.y - s, o.x + s, o.y + s, 7, F.VERM, 1.6); ctx.font = SPOT; ctx.fillStyle = F.VERM; ctx.fillText('Big stone', o.x + s + 4, o.y - s + 8); ctx.globalAlpha = 1; }
    if (hz <= 0 && !hudOff) drawHazards(ctx, rockA);
    if (hz <= 0) drawAim(ctx, rockA);
    if (hz <= 0) { drawEdgeMarks(rockA); if (S.started) drawRadiant(rockA); drawComet(rockA); } else edgeMarks = [];
    // a locked shot: brackets on the rock, and the point where harpoon and rock will meet
    if (!hudOff) for (const q of tethers) if (q.lock && q.phase === 'shoot' && q.lock.z > 0.3) { const o = q.lock, s = Math.max(12, o.r * 1.35); F.brackets(o.x - s, o.y - s, o.x + s, o.y + s, 7, F.VERM, 1.8); }
    if (!hudOff) for (const q of tethers) if (q.phase === 'reel' && q.heavy && q.rock.z > 0.3) F.gauge(q.rock.x, q.rock.y, q.rock.r + 14, q.ten, Math.min(1, q.k));
    if (!hudOff) for (const a of aims) {
      const s = proj(a.p); if (!(s[2] > 0.3)) continue;
      if (a.T) {
        F.reticle(s[0], s[1], 0.85 * rockA, 10);
        ctx.font = SPOT; ctx.fillStyle = F.VERM; ctx.globalAlpha = 0.85 * rockA;
        ctx.fillText(Math.max(0, a.T - a.t).toFixed(1) + ' s', s[0] + 16, s[1] + 4); ctx.globalAlpha = 1;
      } else F.reticle(s[0], s[1], (1 - a.t / 0.6) * rockA, 12 + a.t * 10);
    }
  }
  if (ship && hz <= 0) {
    for (const q of tethers) {
      // the line in the world, from the harpoon gun to its far end; seen from the cockpit the gun is under the pilot's
      // feet, so the line is cut where it passes a metre in front of the eyes, and comes up from below the panel
      const A = tipW(q.tip); let Bw, sag;
      if (q.phase === 'shoot' && q.auto) { Bw = q.hp; sag = 8; }
      else if (q.phase === 'shoot' || q.phase === 'miss') { Bw = vadd(A, vsc(q.u, q.len)); sag = q.phase === 'miss' ? 4 : 8; }
      else { Bw = q.rock.p; sag = q.phase === 'reel' ? (q.heavy ? 1 - q.ten * 6 : 2) : 1; }
      const end = proj(Bw); if (!(end[2] > 0.3)) continue;
      let tp = proj(A); const NEAR = ck.p > 0 ? 1 : 0.3;
      if (!(tp[2] > NEAR)) { const za = tp[2], zb = end[2], k = (NEAR - za) / ((zb - za) || 1e-6); tp = proj(vadd(A, vsc(vsub(Bw, A), Math.min(1, Math.max(0, k))))); }
      if (!(tp[0] === tp[0])) continue;
      if (q.coreRock) F.sparkle(end[0], end[1], 7 * uiScale(), F.OCHRE);
    }
  } else if (ship && hz >= 1) {
    // the parts stay tappable, but nothing is drawn around the ship
    for (const it of hang.items) { const w = anchorW(it.k); if (!w) continue; const s = proj(w); it.x = s[0]; it.y = s[1]; }
    hang.box = shipRect(CV);
  }
  F.drawParticles(parts);
  if (fx.flash > 0) F.flash(fx.flash * fx.flash * (calm.matches ? 0.08 : 0.2));
}

// the menu button carries a dot for unread letters or for something to build; the Ship item says so too
let unreadN = 0, dotsKey = '';
function syncDots() {
  const buy = !!(S.started && (anyUpgrade() || anyModule())), k = unreadN + '|' + buy;
  if (k === dotsKey) return;
  dotsKey = k;
  $('badge2').hidden = !(unreadN || buy); $('shipDot').hidden = !buy;
}

const QSTEPS = [2, 1.5, 1.25, 1];
let playShown = -1;
let held = false; // tests only: the clock moves by hand
function frame(now) {
  if (!BIG.matches) { last = now; requestAnimationFrame(frame); return; }
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  // time played: only while the game is open and a mission has begun
  if (S.started && !document.hidden && raw > 0) { const d = Math.min(1, raw); S.played = (S.played || 0) + d; S.playedAll = (S.playedAll || 0) + d; }
  if (!$('sheetSet').hidden && Math.floor(S.played / 60) !== playShown) showPlayed();
  try { PAD.tick(Math.min(0.1, raw)); } catch (e) { console.error(e); }
  try { if (!held) { update(dt); render(); } } catch (e) { console.error(e); }
  hopStep();
  // keep the frame rate up: render the planets at a lower resolution if frames are slow
  slow = hop ? 0 : dt > 0.03 ? slow + dt : Math.max(0, slow - dt * 0.5);   // painting a new sky behind the veil is not a slow game
  // beside a black hole: frames that stay quick for a while earn the finer level back (a few times a session at most)
  if (t - holeSeen < 0.5 && raw > 0) {
    holeFast = raw < 0.0185 ? holeFast + raw : Math.max(0, holeFast - raw * 2);
    if (holeFast > 6 && holeLv < 3 && holeUps < 3) { holeLv++; holeUps++; holeFast = 0; slow = 0; }
  }
  if (slow > 3) {
    // first the glow, then the resolution, then the fine detail
    const g = G ? G.gfx() : 0, drop = n => { G.setGfx(n); try { localStorage.setItem('si-gfx-auto', n); } catch (e) { } };
    // beside a black hole it is the traced light that costs: make that coarser first, and leave the rest of the picture alone
    if (t - holeSeen < 0.5 && holeLevel() > 0) { holeLv = holeLevel() - 1; holeFast = 0; }
    else if (gfxAuto() && g > 2) drop(2);
    else if (Q > 1) { qMax = QSTEPS.find(q => q < Q) || 1; resize(); }
    else if (gfxAuto() && g > 1) drop(1);
    slow = 0;
  }
  if (!S.started) introProgress();
  requestAnimationFrame(frame);
}

// ---------- interface ----------
function closeSheets() { SHEETS.forEach(id => ($(id).hidden = true)); sel = null; }
let hintTimer = 0;
function hint(s, ms) {
  const h = $('hint'); h.textContent = s; h.hidden = !s;
  clearTimeout(hintTimer); if (s && ms) hintTimer = setTimeout(() => (h.hidden = true), ms);
}
function toast(s, warn) { const e = $('toast'); e.textContent = s; e.classList.toggle('warn', !!warn); e.hidden = false; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(() => (e.hidden = true), 3400); }
// shrink a heading until its longest word fits on one line
function fitText(el, min = 22) {
  el.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth + 1 && fs > min) { fs -= 2; el.style.fontSize = fs + 'px'; }
}
const setHTML = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; };

const afford = c => c.metal <= S.res.metal + 1e-9 && c.rare <= S.res.rare + 1e-9 && c.ice <= S.res.ice + 1e-9;
const nextLv = k => UPG[k].lv[S.lv[k]];
const locked = n => n.lock === 'vol2' && !S.vol2;
const canBuy = k => { const n = nextLv(k); return !!n && !locked(n) && afford(cost(n.cost)); };
const anyUpgrade = () => SYSTEMS.some(canBuy);
const anyModule = () => MODULES.some((m, i) => modSeen(i) && modCost(m) <= S.res.metal + 1e-9);
function canGoSomewhere() {
  if (S.trip) return false;
  if (inP()) return tankFull() && XT.some(id => id !== S.loc && !S.visited.includes(id));
  if (inV2()) return VOL2.some(id => id !== S.loc && unlocked(id) && !S.visited.includes(id) && starCheck(id).go);
  return ORDER.some(id => id !== S.loc && unlocked(id) && !S.visited.includes(id) && check(id).opts.some(o => o.go));
}

let peekTimer = 0;
function peek(on) {
  document.body.classList.toggle('peek', on);
  clearTimeout(peekTimer);
  if (on) peekTimer = setTimeout(() => peek(false), 8000);
}
// the HUD title shrinks to stay clear of the buttons

// a counter that has just grown flashes
// a counter lights up for a moment when cargo reaches it
function landed(id) { const e = $(id), b = id === 'cMetal' ? e : e.closest('.r') || e; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); }
function setRes(id, tx, v) {
  const e = $(id);
  if (e._v != null && v > e._v + Math.max(0.05, e._v * 0.002) && S.started) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  e._v = v; if (e.textContent !== tx) e.textContent = tx;
}
function updateHUD(full) {
  const cap = UPG.tank.lv[S.lv.tank - 1].cap;
  $('rProp').textContent = nf(S.res.prop, S.res.prop < 10 ? 1 : 0) + ' t';
  $('rPropBar').style.width = clamp(S.res.prop / cap * 100, 0, 100) + '%';
  $('rProp').closest('.r').classList.toggle('low', S.res.prop < cap * 0.12);
  setRes('rIce', fT(S.res.ice), S.res.ice); setRes('rRare', fKg(S.res.rare), S.res.rare);
  // the counter: metal, and what the modules make every second
  { const e = $('cMetal'), tx = fT(S.res.metal); if (e.textContent !== tx) e.textContent = tx; if (metalBump) { metalBump = false; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }
  const pr = prodRate(), bst = t < boostT;
  const rt = pr > 0 ? '+' + fRate(pr) : modsTotal() || hang.open ? '' : S.started && S.res.metal >= MODULES[0].cost ? 'Menu ☰ › Ship: build a module' : '';
  if ($('cRate').textContent !== rt) $('cRate').textContent = rt;
  $('cBoost').hidden = !bst; if (bst) $('cBoost').textContent = '× ' + boostK + ' · ' + Math.ceil(boostT - t) + ' s';
  renderGoals();
  const day = Math.floor(missionDay()) + 1;
  document.body.classList.toggle('travel', !!S.trip);
  const meta = inV2() && S.vol2 ? `Age ${nf(Math.floor(ageNow()), 0)} · on Earth ${earthYear()} · ${S.ship}` : `Day ${nf(day, 0)} · age ${nf(Math.floor(ageNow()), 0)} · ${S.ship}`;
  const pl = S.trip ? '→ ' + BODIES[S.trip.to].name : S.loc === 'heliopausa' ? 'The Heliopause' : BODIES[S.loc].name;
  if ($('placeN').textContent !== pl) $('placeN').textContent = pl;
  const legTxt = S.legacy ? ' · legacy +' + S.legacy + '%' : '';
  if ($('meta').textContent !== meta + legTxt) $('meta').textContent = meta + legTxt;
  if (S.trip) {
    const p = tripP(), tr = S.trip;
    $('hFrom').textContent = BODIES[tr.from].name; $('hTo').textContent = BODIES[tr.to].name;
    $('hDot').style.left = (p * 100) + '%'; $('hDay').style.left = (p * 100) + '%';
    $('hDay').textContent = tr.jump ? PACK.trip.hud : tr.star ? fYears(p * tr.pr.tau) + ' · Earth ' + earthYear() : tr.days >= 2 ? 'Day ' + nf(day, 0) : fDays(p * tr.days);
  }
  if (full || !$('sheetMap').hidden || Math.random() < 0.2) $('bMap').classList.toggle('pulse', canGoSomewhere());
  if (S.started && !S.hints.ship && (anyUpgrade() || S.res.metal >= MODULES[0].cost) && $('hint').hidden && $('card').hidden && !hang.open && $('sheetMap').hidden && $('sheetMsg').hidden) hint('Something to build: open the menu ☰, then Ship.');
  syncDots();
  if (hang.open) renderHangar(full);
}

// ----- map -----
let sel = null;
// the 3D chart: no list beside it. A tap on a world (or on a chip in the card) picks it, the camera glides to it,
// and a small card next to it says whether you can go and how.
function renderMap(opening) {
  if (!MAP) { if (inP()) renderPackCard(); else renderMapList(); return; }
  document.body.classList.add('map3d');
  const here = mapHere();
  if (opening === true || !MAP.view.set) { MAP.view.scale = scaleOf(sel || here); MAP.view.set = 1; }
  mapBuild();
  mapFocus(sel || here, opening === true);
  renderMapCard();
}
const mapHere = () => S.trip ? S.trip.to : S.loc;
// which chart a world is on
const scaleOf = id => { const b = BODIES[id]; return !b ? 'sun' : inX(id) ? 'pack' : b.deep ? 'gal' : b.v2 ? 'stars' : id === 'heliopausa' && inV2() ? 'stars' : 'sun'; };
// how far back the camera stands to frame a world (and its moons)
function mapDist(id) {
  const sc = MAP.view.scale, k = mapK();
  if (sc === 'stars') return 17 * k;
  if (sc === 'gal') return 46 * k;
  if (sc === 'pack') return (inX(id) ? 24 : 52) * k;
  if (id === 'heliopausa') return 36 * k;
  if (id === 'sol') return 9 * k;
  const b = BODIES[id]; if (!b) return MAPV.sun.dist * k;
  const P = b.kind === 'moon' ? b.parent : id, r = 0.1 * Math.pow(BODIES[P].R / 1000, 0.42);
  const moons = ORDER.filter(m => BODIES[m].parent === P).length;
  return (7.5 + r * (moons ? 9 : 8)) * k;
}
function mapFocus(id, now) {
  const v = MAP.view, p = MAP.posOf(id) || MAP.posOf('@here');
  if (!p) return;
  v.goal = p; v.goalD = mapDist(id);
  if (now) { v.target.copy(p); v.dist = v.goalD; v.goalD = null; }
}
// each frame: the camera eases toward the chosen world, and the chart moves aside for the card
let mapT = 0;
function mapStep() {
  const v = MAP.view, now = performance.now(), dt = Math.min(0.1, (now - (mapT || now)) / 1000); mapT = now;
  mapFit();
  if (!v.goal) return;
  const k = 1 - Math.exp(-dt * 5.5);
  v.target.lerp(v.goal, k);
  if (v.goalD) { v.dist += (v.goalD - v.dist) * k; if (Math.abs(v.goalD - v.dist) < 0.005) v.goalD = null; }
  if (v.target.distanceTo(v.goal) < 1e-4 && !v.goalD) v.goal = null;
}
function mapSelect(id) {
  const here = mapHere();
  sel = !id || id === here ? null : id;
  const sc = scaleOf(sel || here);
  if (sc !== MAP.view.scale && (BODIES[sel || here].v2 || sc === 'sun')) MAP.view.scale = sc;
  sfx.tap(); buzz(8);
  mapBuild(); mapFocus(sel || here); renderMapCard();
}
const auTxt = a => (a < 1.5 ? nf(a, 2) : nf(a, a < 10 ? 1 : 0)) + ' AU from the Sun';
function mapChip(id, on, note, ok = true) {
  const b = BODIES[id];
  return `<button class="mchip${on ? ' on' : ''}${ok ? '' : ' no'}" data-id="${id}">${esc(b.v2 && b.star && !b.deep && !inX(id) ? b.star.name : b.name.replace(/^The /, ''))}${note ? `<i>${esc(note)}</i>` : ''}</button>`;
}
const mapKickOf = (fid, here) => S.trip && fid === here ? 'Where you are going' : fid === here ? 'You are here' : S.visited.includes(fid) ? 'Visited' : unlocked(fid) ? 'Destination' : 'Not yet';
// a pack's world on its own chart: a jump takes you anywhere
function renderPackCard() {
  const here = mapHere(), fid = sel || here, b = BODIES[fid], T = PACK.trip;
  $('mapKick').textContent = mapKickOf(fid, here); $('mapTitle').textContent = b.name;
  let h = `<p class="msub">${esc(b.sub)}</p>`;
  if (S.trip) h += `<p class="note">${fid === here ? esc(T.name) + ' from ' + esc(nm(S.trip.from)) + '.' : 'You can plan the next trip when you arrive.'}</p>`;
  else if (fid !== here) {
    const ok = tankFull();
    h += `<div class="opts"><button class="opt" data-k="jump" ${ok ? '' : 'disabled'}><span class="oh"><span>${esc(T.name)}</span></span>
      <span>About a minute · the whole tank</span><span class="soft">${esc(T.why)}</span>${ok ? '' : '<span class="bad">' + WHY2.fill + '</span>'}</button></div>`;
    if (!ok) h += `<p class="warn">You have ${fT(S.res.prop)} of ${UPG.tank.lv[S.lv.tank - 1].cap} t. Collect ice.</p>`;
  }
  h += '<dl class="mfacts">' + b.rows.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('') + '</dl>';
  h += `<p class="note">${esc(b.facts[0])}</p>` + (canView(fid) ? '<div class="mchips" style="margin-top:10px"><button class="mchip" id="mView">View in 3D</button></div>' : '');
  if (fid === here && !S.trip) h += '<p class="mhd">Where next · tap a world</p><div class="mchips">' + XT.filter(id => id !== S.loc).map(id => mapChip(id, false, S.visited.includes(id) ? '✓' : '', true)).join('') + '</div>';
  if (fid !== here) h += `<div class="mchips"><button class="mchip back" data-id="${here}">← ${esc(BODIES[here].name)}</button></div>`;
  h += `<details class="about"><summary>Where does this map come from?</summary><p>${esc(PACK.mapNote)}</p></details>`;
  fillMapCard(h, fid);
}
function fillMapCard(h, fid) {
  const el = $('mapList');
  el.innerHTML = h;
  el.querySelectorAll('.mchip[data-id]').forEach(x => x.onclick = () => { if (MAP) mapSelect(x.dataset.id); else { sel = x.dataset.id === mapHere() ? null : x.dataset.id; renderMap(); } });
  el.querySelectorAll('.opt').forEach(x => x.onclick = () => { const to = sel, k = x.dataset.k; if (k === 'jump') departJump(to); else if (k === 'star') askDepart(() => departStar(to)); else askDepart(() => depart(to, k)); });
  if ($('restart')) $('restart').onclick = () => askRestart();
  if ($('mView')) $('mView').onclick = () => { cat.world = fid; cat.picked = 1; openCat('worlds'); openViewer(fid); };
}
function renderMapCard() {
  if (inP()) { renderPackCard(); return; }
  const here = mapHere(), fid = sel || here, b = BODIES[fid], v2 = !!b.v2 || (fid === 'heliopausa' && inV2());
  const un = unlocked(fid);
  $('mapKick').textContent = mapKickOf(fid, here);
  $('mapTitle').textContent = b.name;
  let h = `<p class="msub">${esc(b.star && b.v2 && !b.deep ? b.star.name + ' · ' + fLy(b.ly) : b.deep ? b.sub + ' · ' + fLy(b.ly) : b.sub)}${!b.v2 && b.a && fid !== 'sol' ? ' · ' + auTxt(fid === 'heliopausa' ? 121 : helioA(fid)) : ''}</p>`;
  const age = ageNow();
  if (S.trip) {
    const tr = S.trip;
    if (fid === here) h += tr.star
      ? `<p class="note">On the ${esc(tr.eng)}. By the ship's clock you arrive at ${nf(Math.floor(S.age + (S.days + tr.days) / 365.25), 0)} years old; on Earth it will be ${fYear(S.born, S.days + (S.ex || 0) + tr.pr.te * 365.25)}.</p>`
      : `<p class="note">Arrival ${fDate(S.born + (S.days + tr.days) * 864e5)}, at ${nf(Math.floor(S.age + (S.days + tr.days) / 365.25), 0)} years old.</p>`;
    else h += `<p class="note">You can plan the next trip when you arrive.</p>`;
  } else if (fid === here) {
    const dests = (v2 ? VOL2 : ORDER).filter(id => id !== S.loc && unlocked(id));
    if (S.loc === 'andromeda' || (!S.vol2 && S.loc === 'heliopausa')) {
      h += `<p class="note">${S.loc === 'andromeda' ? 'This is as far as the journey goes.' : 'You have reached the heliopause, where the Sun\u2019s wind ends. Beyond here lies interstellar space.'}</p>`;
      h += `<p><button class="ghost danger" id="restart">Start a new mission</button></p>`;
    }
    const chip2 = id => { const c = starCheck(id); return mapChip(id, false, c.go ? fYears(c.pr.tau) : '', c.go); };
    if (dests.length) {
      h += `<p class="mhd">Where next · tap a world</p><div class="mchips">` + dests.map(id => {
        if (v2) return chip2(id);
        const c = check(id), o = c.opts.find(x => x.go); return mapChip(id, false, o ? fDays(o.days) : '', !!o);
      }).join('') + '</div>';
    } else if (S.loc !== 'andromeda' && S.loc !== 'heliopausa') h += `<p class="note">Nowhere new to go from here yet.</p>`;
  } else if (!un) {
    const by = [].concat(b.by || []);
    h += `<p class="warn">${b.v2 && !S.vol2 ? 'Cross the heliopause first: the stars come after the Solar System.' : 'Visit ' + by.map(x => esc(nm(x).replace(/^The /, 'the '))).join(' or ') + ' first.'}</p>`;
  } else if (v2) {
    const c = starCheck(fid), pct = c.pr ? nf(c.pr.bmax * 100, c.pr.bmax < 0.1 ? 1 : 0) : '';
    if (c.pr) h += `<div class="opts"><button class="opt" data-k="star" ${c.go ? '' : 'disabled'}>
      <span class="oh"><span>${esc(c.dv.name[0].toUpperCase() + c.dv.name.slice(1))}</span></span>
      <span>${fYears(c.pr.tau)} on board · ${fYears(c.pr.te)} on Earth</span>
      <span class="soft">Top speed ${pct}% of light · age ${nf(Math.floor(c.ageA), 0)} on arrival</span>
      ${c.go ? '' : `<span class="bad">${WHY2[c.why[0]]}</span>`}</button></div>`;
    const ws = [];
    if (c.why.includes('engine')) ws.push('Crossing between the stars needs at least a fusion drive: engines level 16.');
    if (c.why.includes('shield')) ws.push(`At ${pct ? pct + '% of' : 'a good fraction of'} light speed, a grain of dust hits like a bomb: you need level ${c.need} shields. Yours are level ${S.lv.shield}.`);
    if (c.why.includes('fill')) ws.push(`A trip to another star burns the whole tank: you have ${fT(S.res.prop)} of ${c.cap} t. Collect ice.`);
    h += ws.map(x => `<p class="warn">${x}</p>`).join('');
    if (c.pr && c.ageA > AGE_MAX) h += `<p class="note">You would arrive at ${nf(Math.floor(c.ageA), 0)}. A real crew would need something no one has built yet, such as long sleep or a ship where generations follow one another.</p>`;
  } else {
    const c = check(fid), eco = c.opts[0];
    h += '<div class="opts">' + c.opts.map(o => {
      const arr = S.born + (S.days + o.days) * 864e5;
      return `<button class="opt" data-k="${o.kind}" ${o.go ? '' : 'disabled'}>
        <span class="oh"><span>${o.kind === 'eco' ? (c.opts.length > 1 ? 'Economy' : 'Route') : 'Fast'}</span></span>
        <span>${fDays(o.days)} · ${fT(o.ok ? o.use : o.minProp)} propellant</span>
        <span class="soft">Δv ${nf(o.dv, 1)} km/s · ${fDate(arr)} · age ${nf(Math.floor(age + o.days / 365.25), 0)}</span>
        ${o.go ? '' : `<span class="bad">${WHY[o.why[0]]}</span>`}</button>`;
    }).join('') + '</div>';
    const ws = [], all = new Set(c.opts.every(x => !x.go) ? eco.why : []);
    if (all.has('shield')) ws.push(`${fid === 'sol' ? 'Heat' : 'Radiation'}${b.radTxt ? ' (' + b.radTxt + ')' : ''}: you need level ${b.rad} shields. Yours are level ${S.lv.shield}.`);
    if (all.has('tank')) ws.push(`This trip needs ${fT(eco.minProp)} and your tank holds ${c.pl.cap} t. Upgrade the tank or the engines.`);
    if (all.has('prop')) ws.push(`You need ${fT(eco.minProp - S.res.prop)} more propellant. Collect ice: C-type asteroids, comets and ice blocks.`);
    if (c.pl.eng.note) ws.push(c.pl.eng.note);
    h += ws.map(x => `<p class="warn">${x}</p>`).join('');
  }
  // the worlds of the same system, one tap away
  if (!b.v2) {
    const P = b.kind === 'moon' ? b.parent : fid, fam = [P, ...ORDER.filter(m => BODIES[m].parent === P)];
    if (fam.length > 1) h += `<p class="mhd">${esc(BODIES[P].name)} and its moons</p><div class="mchips">` + fam.map(id => mapChip(id, id === fid, id === S.loc && !S.trip ? 'here' : '', unlocked(id) || S.visited.includes(id))).join('') + '</div>';
  }
  if (fid !== here) h += `<div class="mchips"><button class="mchip back" data-id="${here}">← ${esc(BODIES[here].name.replace(/^The /, ''))}</button></div>`;
  h += v2 || inV2() ? `<details class="about"><summary>How is this calculated?</summary>
    <p>Distances come from each star's real position in the sky. A fusion ship pushes gently, about 3% of Earth's gravity, as in the Project Daedalus design, then coasts and brakes. The antimatter engine and the photon rocket accelerate at a steady 1 g for half the way and brake for the other half.</p>
    <p>Near the speed of light, time on board runs slower than on Earth: this is special relativity, and GPS satellites correct for it every day.</p>
    <p>The antimatter engine and the photon rocket are speculation: nobody knows how to make or store enough antimatter. Here a full tank stands for it.</p></details>`
    : `<details class="about"><summary>How is this calculated?</summary>
    <p>The Δv (change in velocity) of each trip comes from Hohmann transfers and patched conics, the method used in the early planning of real missions, with the real masses and orbits of every body. Propellant comes from the Tsiolkovsky rocket equation.</p>
    <p>Going to the Sun is the hardest trip of all: you have to cancel the Earth's speed round it. Parker Solar Probe needed seven flybys of Venus to get close.</p>
    <p>Time is compressed: a 259-day trip to Mars takes about 3 minutes. The chart squeezes distances and enlarges the worlds, or they would be too small to see.</p></details>`;
  fillMapCard(h, fid);
}
// without WebGL: the list and the strip of the earlier map
function renderMapList() {
  $('mapKick').textContent = inV2() ? 'Chart of interstellar space' : 'Chart of the Solar System';
  if (inV2()) { renderMap2(); return; }
  const el = $('mapList'), box = $('strip');
  const w = Math.max(280, box.clientWidth), h = 132;
  const lx = a => 26 + (Math.log10(a) - Math.log10(0.3)) / (Math.log10(130) - Math.log10(0.3)) * (w - 40);
  const planets = ORDER.filter(id => BODIES[id].kind !== 'moon'), labels = [];
  const C = { ink: '#15110e', cream: '#f2e8d3', verm: '#e0592f', slate: '#7c8a9c', soft: 'rgba(242,232,211,0.6)' };
  const Y = 46;
  let s = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="M0 ${Y - 22} A22 22 0 0 1 0 ${Y + 22} Z" fill="${C.verm}"/>
    <line x1="26" y1="${Y}" x2="${w - 4}" y2="${Y}" stroke="${C.soft}" stroke-width="1" stroke-dasharray="1 4"/>`;
  // the route so far: dotted line through the visited worlds; the chosen route: dashed vermilion
  const here = S.trip ? null : S.loc;
  const ax = id => lx(auOf(sysOf(id) === 'heliopausa' ? 'heliopausa' : sysOf(id)));
  const vx = S.visited.map(ax);
  if (vx.length > 1) s += `<line x1="${Math.min(...vx)}" y1="${Y}" x2="${Math.max(...vx)}" y2="${Y}" stroke="${C.cream}" stroke-width="2" stroke-dasharray="2 3"/>`;
  if (sel && here) { const a = ax(here), b = ax(sel); s += `<path d="M${a} ${Y} Q ${(a + b) / 2} ${Y - 26 - Math.abs(b - a) * 0.12} ${b} ${Y}" fill="none" stroke="${C.verm}" stroke-width="2" stroke-dasharray="6 4"/>`; }
  planets.forEach(id => {
    const b = BODIES[id], x = lx(b.a), vis = S.visited.includes(id), un = unlocked(id);
    const r = id === 'heliopausa' ? 0 : clamp(Math.log10(b.R) * 2.4 - 4.6, 2.2, 8);
    if (id === 'heliopausa') s += `<line x1="${x}" y1="${Y - 26}" x2="${x}" y2="${Y + 26}" stroke="${vis || un ? C.cream : C.slate}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    else s += `<circle cx="${x}" cy="${Y}" r="${r}" fill="${vis ? C.cream : C.ink}" stroke="${vis || un ? C.cream : C.slate}" stroke-width="1.5"/>`;
    const moons = ORDER.filter(m => BODIES[m].parent === id);
    moons.forEach((m, j) => {
      const mv = S.visited.includes(m), mu = unlocked(m);
      s += `<circle cx="${x}" cy="${Y + 16 + j * 8}" r="2.4" fill="${mv ? C.cream : C.ink}" stroke="${mv || mu ? C.cream : C.slate}" stroke-width="1"/>`;
      if (m === here) s += `<circle cx="${x}" cy="${Y + 16 + j * 8}" r="6" fill="none" stroke="${C.verm}" stroke-width="2"/>`;
    });
    if (id === here) s += `<circle cx="${x}" cy="${Y}" r="${r + 5}" fill="none" stroke="${C.verm}" stroke-width="2"/>`;
    if (un || vis) labels.push({ id, x, r, moons: moons.length, name: b.name.toUpperCase(), col: id === sel ? C.verm : vis ? C.cream : C.soft });
  });
  // labels: above or below, whichever is free; the current place and the chosen one win
  const edge = [-1e9, -1e9];
  labels.sort((a, b) => a.x - b.x);
  const must = l => l.id === here || l.id === sel;
  for (const l of labels) {
    const hw = l.name.length * 4.1 + 4;
    let row = edge[0] <= l.x - hw ? 0 : edge[1] <= l.x - hw ? 1 : must(l) ? (edge[0] < edge[1] ? 0 : 1) : -1;
    if (row < 0) continue;
    edge[row] = l.x + hw;
    const xx = clamp(l.x, hw, w - hw);
    s += `<text x="${xx}" y="${row === 0 ? Y - 14 - l.r : Y + 24 + Math.max(l.r, l.moons * 8)}" text-anchor="middle" fill="${l.col}">${l.name}</text>`;
  }
  if (S.trip) { const x = lx(sunAU()); s += `<path d="M${x - 6} ${Y - 12} L${x + 7} ${Y - 7} L${x - 6} ${Y - 2} Z" fill="${C.verm}"/>`; }
  s += `<text x="${w - 2}" y="${h - 2}" text-anchor="end" fill="${C.soft}" style="font:400 10px 'Space Mono',monospace;letter-spacing:0">distance from the Sun · logarithmic</text></svg>`;
  box.innerHTML = s;

  if (S.trip) {
    el.innerHTML = `<p class="note">Travelling to ${nm(S.trip.to)}. Expected arrival: ${fDate(S.born + (S.days + S.trip.days) * 864e5)}, at ${nf(Math.floor(S.age + (S.days + S.trip.days) / 365.25), 0)} years old.</p>`;
    return;
  }
  if (S.loc === 'heliopausa') {
    el.innerHTML = `<p class="note">You have reached the heliopause, where the Sun's wind ends. Beyond here lies interstellar space.</p><p><button class="ghost danger" id="restart">Start a new mission</button></p>`;
    $('restart').onclick = () => askRestart();
    return;
  }
  const dests = ORDER.filter(id => id !== S.loc && unlocked(id));
  const age = S.age + S.days / 365.25;
  el.innerHTML = dests.map(id => {
    const b = BODIES[id], c = check(id), eco = c.opts[0];
    const vis = S.visited.includes(id);
    let body = '';
    if (sel === id) {
      body = '<div class="opts">' + c.opts.map(o => {
        const arr = S.born + (S.days + o.days) * 864e5, ageA = age + o.days / 365.25;
        return `<button class="opt" data-k="${o.kind}" ${o.go ? '' : 'disabled'}>
          <span class="oh"><span>${o.kind === 'eco' ? (c.opts.length > 1 ? 'Economy' : 'Route') : 'Fast'}</span></span>
          <span>${fDays(o.days)} · ${fT(o.ok ? o.use : o.minProp)} propellant · Δv ${nf(o.dv, 1)} km/s</span>
          <span class="soft">Arrival ${fDate(arr)} · age ${nf(Math.floor(ageA), 0)}</span>
          ${o.go ? '' : `<span class="bad">${WHY[o.why[0]]}</span>`}</button>`;
      }).join('');
      const ws = [];
      const all = new Set(c.opts.every(x => !x.go) ? eco.why : []);
      if (all.has('shield')) ws.push(`Radiation${b.radTxt ? ' (' + b.radTxt + ')' : ''}: you need level ${b.rad} shields. Yours are level ${S.lv.shield}.`);
      if (all.has('tank')) ws.push(`Tank too small: this trip needs ${fT(eco.minProp)} and you can carry ${c.pl.cap} t. Upgrade the tank or the engines.`);
      if (all.has('prop')) ws.push(`You need ${fT(eco.minProp - S.res.prop)} more propellant. Collect ice: C-type asteroids, comets and ice blocks.`);
      if (c.pl.eng.note) ws.push(c.pl.eng.note);
      body += ws.map(x => `<p class="warn">${x}</p>`).join('') + '</div>';
    }
    const ok = c.opts.some(x => x.go);
    const state = ok ? fDays(c.opts.find(x => x.go).days) : WHY[eco.why[0]];
    return `<div class="dest${sel === id ? ' on' : ''}${ok ? '' : ' dim'}">
      <button class="row" data-id="${id}" aria-expanded="${sel === id}"><span class="dn">${b.name}</span><span class="ds">${b.sub} · ${vis ? 'visited' : 'unexplored'}</span><span class="dr">${state}</span></button>${body}</div>`;
  }).join('') + `<details class="about"><summary>How is this calculated?</summary>
    <p>The Δv (change in velocity) of each trip is worked out with Hohmann transfers and patched conics, the method used in the early planning of real missions, with the real masses and orbits of every body. Propellant comes from the Tsiolkovsky rocket equation: the higher the engine's specific impulse, the less propellant you burn.</p>
    <p>Some places need stronger shields: Jupiter's radiation belts are strong enough to kill an unprotected astronaut in minutes near Io.</p>
    <p>Time is compressed: a 259-day trip to Mars takes about 3 minutes. So are asteroid encounters: in the belt, large asteroids are on average hundreds of thousands of kilometres apart. Launch windows are ignored.</p></details>`;
  el.querySelectorAll('.row').forEach(b => b.onclick = () => { sel = sel === b.dataset.id ? null : b.dataset.id; sfx.tap(); renderMap(); });
  el.querySelectorAll('.opt').forEach(b => b.onclick = () => { const to = sel, k = b.dataset.k; askDepart(() => depart(to, k)); });
}

// Volume II: the stars, on a scale of light-years that has to stretch from the next star to the next galaxy
function renderMap2() {
  const el = $('mapList'), box = $('strip');
  const w = Math.max(280, box.clientWidth), h = 132, Y = 46;
  const lx = ly => 34 + (Math.log10(Math.max(ly, 1)) - Math.log10(3)) / (Math.log10(4e6) - Math.log10(3)) * (w - 58);
  const C = { ink: '#15110e', cream: '#f2e8d3', verm: '#e0592f', slate: '#7c8a9c', soft: 'rgba(242,232,211,0.6)' };
  const here = S.trip ? null : S.loc;
  const at = id => isV2(id) ? lx(BODIES[id].ly) : 12;
  let sv = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <circle cx="12" cy="${Y}" r="6" fill="${C.verm}"/><circle cx="12" cy="${Y}" r="11" fill="none" stroke="${C.soft}" stroke-width="1" stroke-dasharray="2 3"/>
    <line x1="24" y1="${Y}" x2="${w - 4}" y2="${Y}" stroke="${C.soft}" stroke-width="1" stroke-dasharray="1 4"/>`;
  const vis = VOL2.filter(id => S.visited.includes(id));
  if (vis.length) sv += `<line x1="12" y1="${Y}" x2="${Math.max(...vis.map(at))}" y2="${Y}" stroke="${C.cream}" stroke-width="2" stroke-dasharray="2 3"/>`;
  if (sel && here) { const a = at(here), b = at(sel); sv += `<path d="M${a} ${Y} Q ${(a + b) / 2} ${Y - 26 - Math.abs(b - a) * 0.1} ${b} ${Y}" fill="none" stroke="${C.verm}" stroke-width="2" stroke-dasharray="6 4"/>`; }
  const labels = [{ id: 'sol', x: 12, r: 6, name: 'SUN', col: C.soft }];
  VOL2.forEach(id => {
    const b = BODIES[id], x = at(id), v = S.visited.includes(id), un = unlocked(id);
    const r = b.deep ? 5 : 3.2;
    if (b.deep && b.deep < 3) sv += `<ellipse cx="${x}" cy="${Y}" rx="${r + 3}" ry="${r - 1.5}" fill="${v ? C.cream : C.ink}" stroke="${v || un ? C.cream : C.slate}" stroke-width="1.5"/>`;
    else sv += `<circle cx="${x}" cy="${Y}" r="${r}" fill="${v ? C.cream : C.ink}" stroke="${v || un ? C.cream : C.slate}" stroke-width="1.5"/>`;
    if (id === here) sv += `<circle cx="${x}" cy="${Y}" r="${r + 6}" fill="none" stroke="${C.verm}" stroke-width="2"/>`;
    if (un || v) labels.push({ id, x, r, name: (b.star && !b.deep ? b.star.name : b.name.replace(/^The /, '')).toUpperCase(), col: id === sel ? C.verm : v ? C.cream : C.soft });
  });
  const edge = [-1e9, -1e9];
  for (const l of labels.sort((a, b) => a.x - b.x)) {
    const hw = l.name.length * 4.1 + 4, must = l.id === here || l.id === sel;
    let row = edge[0] <= l.x - hw ? 0 : edge[1] <= l.x - hw ? 1 : must ? (edge[0] < edge[1] ? 0 : 1) : -1;
    if (row < 0) continue;
    edge[row] = l.x + hw;
    sv += `<text x="${clamp(l.x, hw, w - hw)}" y="${row === 0 ? Y - 14 - l.r : Y + 24 + l.r}" text-anchor="middle" fill="${l.col}">${esc(l.name)}</text>`;
  }
  if (S.trip) { const tr = S.trip, f = stateAt(tr.pr, tripP()).e / tr.pr.te, a = at(tr.from), b = at(tr.to), x = lerp(a, b, f); sv += `<path d="M${x - 6} ${Y - 12} L${x + 7} ${Y - 7} L${x - 6} ${Y - 2} Z" fill="${C.verm}"/>`; }
  sv += `<text x="${w - 2}" y="${h - 2}" text-anchor="end" fill="${C.soft}" style="font:400 10px 'Space Mono',monospace;letter-spacing:0">distance from the Sun · light-years · logarithmic</text></svg>`;
  box.innerHTML = sv;

  if (S.trip) {
    const tr = S.trip;
    el.innerHTML = `<p class="note">Travelling to ${esc(nm(tr.to))} on the ${esc(tr.eng)}. By the ship's clock you arrive at ${nf(Math.floor(S.age + (S.days + tr.days) / 365.25), 0)} years old; on Earth it will be ${fYear(S.born, S.days + (S.ex || 0) + tr.pr.te * 365.25)}.</p>`;
    return;
  }
  const dests = VOL2.filter(id => id !== S.loc && unlocked(id));
  let html = dests.map(id => {
    const b = BODIES[id], c = starCheck(id), v = S.visited.includes(id);
    let body = '';
    if (sel === id) {
      const pct = c.pr ? nf(c.pr.bmax * 100, c.pr.bmax < 0.1 ? 1 : 0) : '';
      body = '<div class="opts">' + (c.pr ? `<button class="opt" data-k="star" ${c.go ? '' : 'disabled'}>
          <span class="oh"><span>${esc(c.dv.name[0].toUpperCase() + c.dv.name.slice(1))}</span></span>
          <span>${fYears(c.pr.tau)} on board · ${fYears(c.pr.te)} on Earth · ${fLy(c.d)}</span>
          <span class="soft">Top speed ${pct}% of light · arrival ${fYear(S.born, earthDays() + c.pr.te * 365.25)} · age ${nf(Math.floor(c.ageA), 0)}</span>
          ${c.go ? '' : `<span class="bad">${WHY2[c.why[0]]}</span>`}</button>` : '');
      const ws = [];
      if (c.why.includes('engine')) ws.push('Crossing between the stars needs at least a fusion drive: engines level 16.');
      if (c.why.includes('shield')) ws.push(`At ${pct ? pct + '% of' : 'a good fraction of'} light speed, a grain of dust hits like a bomb: you need level ${c.need} shields. Yours are level ${S.lv.shield}.`);
      if (c.why.includes('fill')) ws.push(`A trip to another star burns the whole tank: you have ${fT(S.res.prop)} of ${c.cap} t. Collect ice.`);
      body += ws.map(x => `<p class="warn">${x}</p>`).join('');
      if (c.pr && c.ageA > AGE_MAX) body += `<p class="note">By the ship's clock this trip takes ${fYears(c.pr.tau)}: you would arrive at ${nf(Math.floor(c.ageA), 0)}. The oldest person on record lived to 122, so a real crew would need something no one has built yet, such as long sleep or a ship where generations follow one another. A faster engine makes your clock run slower.</p>`;
      body += '</div>';
    }
    const state = c.go ? fYears(c.pr.tau) + ' on board' : WHY2[c.why[0]];
    return `<div class="dest${sel === id ? ' on' : ''}${c.go ? '' : ' dim'}">
      <button class="row" data-id="${id}" aria-expanded="${sel === id}"><span class="dn">${esc(b.name)}</span><span class="ds">${esc(b.star ? b.star.name : b.sub)} · ${fLy(b.ly)} · ${v ? 'visited' : 'unexplored'}</span><span class="dr">${state}</span></button>${body}</div>`;
  }).join('');
  if (!dests.length) html += `<p class="note">${S.loc === 'andromeda' ? 'This is as far as the journey goes.' : 'Nowhere new to go from here.'}</p>`;
  html += `<details class="about"><summary>How is this calculated?</summary>
    <p>Distances come from each star's real position in the sky. A fusion ship pushes gently, about 3% of Earth's gravity, as in the Project Daedalus design, then coasts and brakes. The antimatter engine and the photon rocket accelerate at a steady 1 g for half the way and brake for the other half.</p>
    <p>Near the speed of light, time on board runs slower than on Earth: this is special relativity, and GPS satellites correct for it every day. At 1 g, Andromeda is about 29 years away by the ship's clock and 2.5 million years by Earth's.</p>
    <p>The antimatter engine and the photon rocket are speculation: nobody knows how to make or store enough antimatter, and a real ship would need far more fuel than any tank could hold. Here a full tank stands for it.</p></details>`;
  if (S.loc === 'heliopausa' || S.loc === 'andromeda') html += `<p><button class="ghost danger" id="restart">Start a new mission</button></p>`;
  el.innerHTML = html;
  if ($('restart')) $('restart').onclick = () => askRestart();
  el.querySelectorAll('.row').forEach(b => b.onclick = () => { sel = sel === b.dataset.id ? null : b.dataset.id; sfx.tap(); renderMap(); });
  el.querySelectorAll('.opt').forEach(b => b.onclick = () => { const to = sel; askDepart(() => departStar(to)); });
}

// ----- the ship panel: open it from the menu -----
const eraOf = (k, lv) => UPG[k].eras.filter(e => e[0] <= lv).pop()[1];
function openHangar() {
  if (!S.started || hang.open || !$('card').hidden || !ship) return;
  closeSheets(); hint('');
  S.hints.ship = 1;
  if (!canBuy(hang.sel)) hang.sel = SYSTEMS.find(canBuy) || hang.sel;
  if (anyUpgrade()) hang.tab = 'sys';
  if (ck.on) setCockpit(false);
  hang.open = true; hang.daz = 0; hang.del = 0; hang.dk = 1;
  document.body.classList.add('hangar');
  $('hangar').hidden = false;
  renderHangar(true);
  layoutHangar();
  play('open');
}
function closeHangar(now) {
  if (!hang.open) return;
  hang.open = false;
  if (now) hang.z = 0;
  document.body.classList.remove('hangar');
  $('hangar').hidden = true;
}
// the ship fills the space the panel leaves free: left of the column on wide screens, above the sheet on upright ones.
// The panel is the same size on every tab, so the ship never moves when the tab changes
function layoutHangar() {
  if (!ship) return;
  const top = $('hTop').getBoundingClientRect().bottom + 12, pr = $('hPanel').getBoundingClientRect();
  const side = !$('hangar').hidden && pr.width > 0 && pr.left > W * 0.35 && pr.top < H * 0.3;
  const x0 = 12, x1 = side ? pr.left - 16 : W - 12, y1 = (side || $('hangar').hidden) ? H - 16 : pr.top - 8;
  const availW = (x1 - x0) * 0.86, availH = Math.max(60, y1 - top - 24);
  const mid = [(x0 + x1) / 2, (top + y1) / 2];
  hang.pc = mid.slice();
  // back the camera off until the whole ship fits, and shift it so its outline (not its centre of mass) sits in the
  // middle of the free space (never closer than 1.6 times the ship's radius)
  const dmin = ship.rad * 1.6;
  let dist = Math.max(dmin, ship.len * focal() / availW);
  for (let i = 0; i < 16; i++) {
    const r = shipRect(viewAt(hAz(), hEl(), dist, hang.pc[0], hang.pc[1])), k = Math.max((r[2] - r[0]) / availW, (r[3] - r[1]) / availH);
    if (!(k > 0)) { dist *= 1.5; continue; }
    hang.pc[0] += (mid[0] - (r[0] + r[2]) / 2) * 0.8;
    hang.pc[1] += (mid[1] - (r[1] + r[3]) / 2) * 0.8;
    const nd = Math.max(dmin, dist * Math.pow(k, 0.85));
    const done = Math.abs(nd - dist) < dist * 0.005 && Math.abs(mid[1] - (r[1] + r[3]) / 2) < 3;
    dist = nd;
    if (done) break;
  }
  hang.dist = dist;
  const v = viewAt(hAz() + hang.daz, hEl() + hang.del, dist * hang.dk, hang.pc[0], hang.pc[1]);
  hang.items = SYSTEMS.map(k => { const s = project(v, ptW(k)); return { k, x: s[0], y: s[1] }; });
  hang.box = shipRect(v);
}
function selectSys(k) { if (hang.sel === k) return; hang.sel = k; hang.sinfo = false; sfx.tap(); renderHangar(true); }
// a tap on one of the ship's parts picks its system, on the Systems tab
function hangarTap(x, y) {
  if (hang.tab !== 'sys') return;
  let best = null, bd = 1e9;
  for (const it of hang.items) { const d = Math.hypot(x - it.x, y - it.y); if (d < bd) { bd = d; best = it; } }
  if (best && bd < 56) selectSys(best.k);
}
// small glyphs: what each module, system and resource is
const GLY = {
  metal: '<path d="M8 1.5l5.5 3.2v6.6L8 14.5l-5.5-3.2V4.7zM2.5 4.7L8 8l5.5-3.3M8 8v6.5"/>',
  prop: '<path d="M8 1.5c3 3.6 4.5 6 4.5 8.3a4.5 4.5 0 0 1-9 0C3.5 7.5 5 5.1 8 1.5z"/>',
  ice: '<path d="M8 1v14M2 4.5l12 7M14 4.5l-12 7"/>', rare: '<path d="M8 1.5L13.5 8 8 14.5 2.5 8z"/><path d="M5.5 8h5"/>',
  info: '<circle cx="8" cy="8" r="6.2"/><path d="M8 7.2v4M8 4.8v.3"/>', lock: '<rect x="4" y="7.5" width="8" height="6"/><path d="M5.8 7.5V5.3a2.2 2.2 0 0 1 4.4 0v2.2"/>',
  rake: '<path d="M2 4h12M3.5 4v6M6 4v7.5M8.5 4v7.5M11 4v7.5M13.5 4v6"/>',
  drone: '<rect x="5" y="6" width="6" height="4"/><path d="M5 7H2M11 7h3M2 5.5v3M14 5.5v3M7 10v2.5M9 10v2.5"/>',
  furnace: '<path d="M2 4c3 4.5 9 4.5 12 0"/><path d="M8 8.5v5M5.5 13.5h5"/><path d="M8 2v2.5" stroke-dasharray="1 1.3"/>',
  mond: '<path d="M5 2h6M6 2v4L3 13.5h10L10 6V2M4.5 10h7"/>', moe: '<path d="M3 6h10l-1.5 7.5h-7zM5 6V3.5h6V6M6.5 9.5h3"/>',
  driver: '<path d="M2 12L13 3M4 14l10-8.5M5.5 9.2l2 2.2M8.5 6.8l2 2.2"/>', optic: '<path d="M8 2c3 2 3 10 0 12C5 12 5 4 8 2zM10.3 8H15M1 5l4 2M1 11l4-2"/>',
  tug: '<path d="M1.5 8h5M6.5 5h4l3 3-3 3h-4zM9 5V2.5M9 11v2.5"/>', plasma: '<ellipse cx="8" cy="8" rx="6.2" ry="2.6"/><path d="M8 2.5v11"/>',
  seed: '<path d="M3 13h10M4 13V5h8v8M6 5V2.5h4V5M8 7.5v3"/>',
  eng: '<path d="M1.5 6h6l3.5-2.5v9L7.5 10h-6zM11 8h3.5"/>', tank: '<rect x="4" y="1.5" width="8" height="13" rx="4"/><path d="M4 8h8"/>',
  shield: '<path d="M8 1.5l5.5 2v4c0 3.5-2.5 5.8-5.5 7-3-1.2-5.5-3.5-5.5-7v-4z"/>', grab: '<path d="M2 14l7-7M9 7l1.2-3.5L13.5 6.8 10 8z"/>',
  ok: '<path d="M3.2 8.4l3 3 6.6-7"/>'
};
const gly = (n, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true">${GLY[n] || ''}</svg>`;
function setTab(k) { if (hang.tab === k) return; hang.tab = k; hang.msel = null; renderHangar(true); $('hPanel').scrollTop = 0; }
$('tMods').onclick = () => { setTab('mods'); sfx.tap(); };
$('tSys').onclick = () => { setTab('sys'); sfx.tap(); };
$('tPaint').onclick = () => { setTab('paint'); sfx.tap(); };
const paintOf = () => (S.paint && LIVERIES[S.paint] ? S.paint : 'ash');
// the paint: any livery on any level, kept from one mission to the next
const hexc = c => '#' + c.toString(16).padStart(6, '0');
const LIV_NOTE = { ash: 'Grey primer and a red-orange stripe: the plain finish the Lark leaves the works in.', survey: 'Light grey over a dark blue belly: white paint reflects most sunlight, so the cabin keeps cooler.',
  chrome: 'Polished metal reflects sunlight too, but it also holds the heat in: a bare-metal ship runs warm in the shade.' };
function renderPaint() {
  const cur = paintOf();
  setHTML($('pList'), Object.entries(LIVERIES).map(([id, L]) => `<button class="p-dot" data-id="${id}" aria-pressed="${id === cur}" aria-label="${esc(L.name)}" title="${esc(L.name)}" style="--h:${hexc(L.hull)};--a:${hexc(L.accent)};--b:${hexc(L.belly)}"></button>`).join(''));
  setHTML($('pCur'), `<p class="k">On the ship</p><h3>${esc(LIVERIES[cur].name)}</h3><p>${esc(LIV_NOTE[cur] || 'The paint only changes the look: every livery protects the hull the same.')}</p>`);
  if (document.activeElement !== $('pName')) $('pName').value = S.ship || '';
  $('pNo').textContent = pad2(S.mission || 1);
}
$('pList').onclick = e => {
  const b = e.target.closest('.p-dot'); if (!b) return;
  const id = b.dataset.id; if (paintOf() === id) return;
  S.paint = id; sfx.tap(); applyShip(true); save(); renderHangar(true);
};
// the name painted on the hull
$('pName').oninput = e => { const v = cleanName(e.target.value); if (v !== e.target.value) e.target.value = v; if (v.trim()) { S.ship = v.trim(); $('hName').textContent = S.ship; } };
$('pName').onchange = () => { if (!$('pName').value.trim()) $('pName').value = S.ship; applyShip(true); save(); };
$('pName').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
document.querySelectorAll('.amt button').forEach(b => b.onclick = () => { hang.amt = b.dataset.a === 'max' ? 'max' : +b.dataset.a; sfx.tap(); renderHangar(true); });
// the module list is not redrawn while a finger is on it
$('mList').addEventListener('pointerdown', () => { hang.hold = true; });
addEventListener('pointerup', () => setTimeout(() => { hang.hold = false; }, 60), true);
addEventListener('pointercancel', () => { hang.hold = false; }, true);
$('mList').onclick = e => {
  const by = e.target.closest('.m-buy'); if (by) { if (!by.disabled) { hang.hold = false; buyMod(by.dataset.id, hang.amt); } return; }
  const r = e.target.closest('tr[data-id]'); if (!r) return;
  hang.msel = hang.msel === r.dataset.id ? null : r.dataset.id; hang.hold = false; sfx.tap(); renderHangar(true);
};
// the next new place you could go, and how soon you would get there with the best route your ship can fly
function nextDest() { if (S.trip || inP() || inV2()) return null; return ORDER.find(id => id !== S.loc && unlocked(id) && !S.visited.includes(id)) || null; }
function bestDays(st, to) {
  if (st.lv.shield < BODIES[to].rad) return null;
  const ok = plan(st, S.loc, to, UPG).opts.filter(o => o.okTank);
  return ok.length ? Math.min(...ok.map(o => o.days)) : null;
}
// a system's numbers now and after the next level
function sysNums(k, lv) {
  const a = UPG[k].lv[lv - 1], b = UPG[k].lv[lv] || a, up = { ...S, lv: { ...S.lv, [k]: lv + 1 } }, rows = [];
  const auto = c => c.auto ? 'every ' + nf(c.auto, 1) + ' s' : 'off';
  if (k === 'eng') rows.push(['Isp', nf(a.isp, 0) + ' s', nf(b.isp, 0) + ' s']);
  if (k === 'tank') rows.push(['Propellant', a.cap + ' t', b.cap + ' t'], ['Ice refinery', '×' + nf(a.ref, 2), '×' + nf(b.ref, 2)]);
  if (k === 'shield') rows.push(['Shielding', nf(a.gcm, 1) + ' g/cm²', nf(b.gcm, 1) + ' g/cm²']);
  if (k === 'grab') rows.push(['Beams', a.cables, b.cables], ['Recovered', Math.round(a.eff * 100) + '%', Math.round(b.eff * 100) + '%'], ['Automatic', auto(a), auto(b)]);
  if (k !== 'grab' && UPG[k].lv[lv]) {
    rows.push(['Δv', nf(deltaVMax(S, UPG), 1) + ' km/s', nf(deltaVMax(up, UPG), 1) + ' km/s']);
    const to = nextDest();
    if (to) { const d0 = bestDays(S, to), d1 = bestDays(up, to); rows.push(['To ' + BODIES[to].name, d0 == null ? '—' : fDays(d0), d1 == null ? '—' : fDays(d1)]); }
  }
  return rows;
}
const costChips = c => [['metal', c.metal, S.res.metal, fT], ['ice', c.ice, S.res.ice, fT], ['rare', c.rare, S.res.rare, fKg]]
  .filter(q => q[1] > 0).map(([n, v, have, f]) => `<span class="chip${have + 1e-9 < v ? ' lack' : ''}">${gly(n)}${f(v)}</span>`).join('');
function renderHangar(full) {
  const cap = UPG.tank.lv[S.lv.tank - 1].cap;
  setHTML($('hRes'), [['prop', 'Propellant', nf(S.res.prop, S.res.prop < 10 ? 1 : 0) + ' / ' + nf(cap, 0) + ' t'], ['ice', 'Ice', fT(S.res.ice)], ['rare', 'Rare metals', fKg(S.res.rare)]]
    .map(([k, l, v]) => `<span class="hr ${k}">${gly(k)}<span><i>${l}</i><b>${v}</b></span></span>`).join(''));
  if (document.activeElement !== $('pName')) $('hName').textContent = S.ship;
  $('hKick').textContent = MODELS[SHIP_ID].name + ' · ' + MODELS[SHIP_ID].kind;
  setHTML($('hStats'), `<div><span>Mass</span><b>${fT(dryMass(S, UPG))}</b></div><div><span>Δv</span><b>${nf(deltaVMax(S, UPG), 1)} km/s</b></div>`);
  const tab = hang.tab;
  $('tMods').setAttribute('aria-selected', tab === 'mods'); $('tSys').setAttribute('aria-selected', tab === 'sys'); $('tPaint').setAttribute('aria-selected', tab === 'paint');
  $('hMods').hidden = tab !== 'mods'; $('hSysW').hidden = tab !== 'sys'; $('hPaint').hidden = tab !== 'paint';
  $('tSysDot').hidden = !anyUpgrade() || tab === 'sys';
  if (tab === 'mods') renderMods(); else if (tab === 'paint') renderPaint(); else renderSys();
}
// modules: one row each, with how many, a ring that fills to the next milestone, and the price of the next
function renderMods() {
  const amt = hang.amt, mult = legMult() * bon.metal;
  setHTML($('mTot'), `<b>${nf(modsTotal(), 0)}</b> machines · <b>+${fRate(prodRate())}</b>` + (S.legacy ? ` · legacy <b>+${S.legacy}%</b>` : '') + (t < boostT ? ` · comet <b>×${boostK}</b>` : ''));
  document.querySelectorAll('.amt button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.a) === String(amt)));
  if (hang.hold) return;
  let teaser = true;
  const rows = MODULES.map((m, i) => {
    const n = modN(m.id);
    if (!modSeen(i)) {
      if (!teaser) return ''; teaser = false;
      return `<tr class="unk"><td class="ti">?</td><td class="mn"><b>? ? ?</b><small>Not yet known</small></td><td class="q"></td><td><button class="m-buy" disabled>${fT(m.cost)}</button></td></tr>`;
    }
    const k = amt === 'max' ? Math.max(1, modMax(m)) : amt, c = modCostK(m, k, n), can = c <= S.res.metal + 1e-9;
    const nm = nextMile(n), prev = [0, ...MILES].filter(x => x <= n).pop(), pct = nm ? Math.round((n - prev) / (nm - prev) * 100) : 100, open = hang.msel === m.id;
    const rate = n ? '+' + fRate(modRate(m, n) * mult) : fRate(m.rate * mult) + ' each';
    return `<tr class="${can ? '' : 'off'}${open ? ' sel' : ''}" data-id="${m.id}"><td class="ti">${gly(m.id)}</td><td class="mn"><b>${esc(m.name)}${m.spec ? '<i class="spec2">Speculative</i>' : ''}</b><small>${rate}</small></td>` +
      `<td class="q">${n}<span class="ring" style="--p:${pct}" title="${nm ? 'Output ×2 at ' + nm : 'Every milestone reached'}"><i>${nm || '✓'}</i></span></td>` +
      `<td><button class="m-buy" data-id="${m.id}" ${can ? '' : 'disabled'} aria-label="Build ${k} ${esc(m.name)} for ${fT(c)}">+${k} · ${fT(c)}</button></td></tr>` +
      (open ? `<tr class="dsc"><td colspan="4">${esc(m.d)}${nm ? ` <em>Output ×2 at ${nm}.</em>` : ''}</td></tr>` : '');
  }).join('');
  setHTML($('mList'), rows);
}
// systems: four buttons, then the chosen system's stages as a ladder, its next level, and the price
function renderSys() {
  setHTML($('sChips'), SYSTEMS.map(k => `<button class="s-sys${k === hang.sel ? ' on' : ''}${canBuy(k) ? ' up' : ''}" data-k="${k}" aria-pressed="${k === hang.sel}">${gly(k)}<b>${esc(UPG[k].name)}</b><span>LV ${S.lv[k]}</span></button>`).join(''));
  const k = hang.sel, sys = UPG[k], lv = S.lv[k], st = STAGES[k], cs = stageOf(k, lv), max = sys.lv.length, nxt = sys.lv[lv], lk = !!nxt && locked(nxt);
  setHTML($('sTitle'), `<b>${gly(k)}${esc(sys.name)}</b><span>LV ${lv} / ${max}</span>`);
  setHTML($('sLad'), st.map((q, i) => {
    const a = q[0], z = st[i + 1] ? st[i + 1][0] - 1 : max, state = i < cs ? 'done' : i === cs ? 'cur' : 'todo';
    let segs = '';
    if (i === cs) { for (let L = a; L <= z; L++) segs += `<i class="${L <= lv ? 'f' : L === lv + 1 ? (lk ? 'lk' : 'nx') : locked(sys.lv[L - 1]) ? 'lk' : ''}"></i>`; segs = `<span class="s-segs" aria-hidden="true">${segs}</span>`; }
    return `<li class="${state}"><span class="dot">${state === 'done' ? gly('ok') : ''}</span><span class="nm"><b>${esc(q[1])}</b><small>${esc(q[2])}</small>${segs}</span><span class="rg">LV ${a}${z > a ? '–' + z : ''}</span></li>`;
  }).join(''));
  let nx, by;
  if (!nxt) { nx = `<p class="k">Maximum</p><h3>${esc(sys.lv[lv - 1].n)}</h3>`; by = `<span class="lkd" style="color:var(--soft)">Every level fitted</span>`; }
  else {
    const ns = stageOf(k, lv + 1), nw = ns !== cs;
    nx = `<p class="k">Next · LV ${lv + 1}${nw ? ' · ' + esc(st[ns][1]) : ''}</p><h3>${esc(nxt.n)}<button class="s-inf" id="sInf" aria-expanded="${hang.sinfo}" aria-label="About this level">${gly('info')}</button></h3>` +
      (hang.sinfo ? `<p class="d">${nxt.d}</p>` : '') +
      `<div class="nums">${sysNums(k, lv).map(([lab, a, b]) => `<span>${esc(lab)}</span><b>${a}${String(a) !== String(b) ? `<i>→</i><u>${b}</u>` : ''}</b>`).join('')}</div>`;
    if (lk) by = `<span class="lkd">${gly('lock')}Opens in Volume II</span><button class="btn" disabled>Locked</button>`;
    else { const c = cost(nxt.cost); by = `<div class="cost">${costChips(c)}</div><button class="btn" id="sGo" data-k="${k}" ${afford(c) ? '' : 'disabled'}>${nw ? 'Install' : 'Upgrade'}</button>`; }
  }
  if (setHTML($('sNext'), nx)) { const si = $('sInf'); if (si) si.onclick = () => { hang.sinfo = !hang.sinfo; sfx.tap(); renderHangar(true); }; }
  if (setHTML($('sBuy'), by)) { const g = $('sGo'); if (g) g.onclick = () => { if (!g.disabled) buy(g.dataset.k); }; }
}
$('sChips').onclick = e => { const b = e.target.closest('.s-sys'); if (b) selectSys(b.dataset.k); };
function buy(k) {
  const nxt = nextLv(k); if (!nxt || locked(nxt)) return;
  const c = cost(nxt.cost); if (!afford(c)) return;
  S.res.metal -= c.metal; S.res.rare -= c.rare; S.res.ice -= c.ice;
  const st0 = stageOf(k, S.lv[k]);
  S.lv[k]++;
  play('upgrade'); toast(UPG[k].name + ' · ' + nxt.n);
  applyShip();
  save(); updateHUD(true);
  // the ship's parts change only with a new stage: then it is fitted to the free space again
  if (hang.open && stageOf(k, S.lv[k]) !== st0) requestAnimationFrame(layoutHangar);
}

// ----- arrival card -----
// the arrival card: one fact in full, the others a tap away (they are all in the catalogue too)
function cardFacts(list, all) {
  const li = a => a.map(f => `<li>${f}</li>`).join('');
  $('cFacts').innerHTML = li(all ? list : list.slice(0, 1)); $('cFacts').classList.toggle('lead', !all);
  $('cFacts2').innerHTML = all ? '' : li(list.slice(1)); $('cMore').hidden = all || list.length < 2; $('cMore').open = false;
}
// a card that comes up while the interface is put away waits until it is back
const heldUp = { card: false, away: false, rare: false }, heldRares = [];
function openCard() {
  if (hudOff) { heldUp.card = true; return; }
  $('card').hidden = false; $('card').scrollTop = 0;
  fitText($('cName'));
  $('cGo').focus({ preventScroll: true });
}
function showHeld() {
  if (heldUp.card) { heldUp.card = false; openCard(); }
  for (const id of ['away', 'rare']) if (heldUp[id]) { heldUp[id] = false; $(id).hidden = false; }
  nextRare();
}
function nextRare() { if (heldRares.length && $('rare').hidden && $('card').hidden) showRare(...heldRares.shift()); }
const cardData = rows => { $('cData').innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join(''); };
function showCard(id, tr) {
  const b = BODIES[id], au = auOf(id);
  if (inX(id)) { showCardP(id, tr); return; }
  if (b.v2) { showCard2(id, tr); return; }
  $('cKick').textContent = `Arrived · day ${nf(Math.floor(S.days) + 1, 0)}`;
  $('cName').textContent = b.name;
  $('cSub').textContent = b.sub;
  $('cTrip').textContent = tr ? `${fDays(tr.days)} · ${fKm(tr.dist)}` : '';
  cardFacts(b.facts);
  cardData([['From the Sun', fAU(au)], ['Sunlight takes', fLight(au)], b.R ? ['Diameter', nf(b.R * 2, 0) + ' km'] : ['Voyager 1', 'Aug 2012']]);
  $('cGo').textContent = id === 'heliopausa' ? 'See the end' : 'Continue';
  $('cView').hidden = !canView(id);
  openCard();
}
function showCardP(id, tr) {
  const b = BODIES[id], row = k => b.rows.find(r => r[0] === k);
  $('cKick').textContent = tr ? `Arrived · day ${nf(Math.floor(S.days) + 1, 0)}` : 'World pack · ' + PACK.name;
  $('cName').textContent = b.name;
  $('cSub').textContent = b.sub + ' · ' + PACK.tag;
  $('cTrip').textContent = tr ? PACK.trip.name + (tr.ly > 50 ? ' · ' + fLy(Math.round(tr.ly / 100) * 100) : '') : '';
  cardFacts(b.facts);
  cardData(['Region', 'Diameter', 'Climate'].map(row).filter(Boolean));
  $('cGo').textContent = 'Continue'; $('cView').hidden = !canView(id);
  openCard();
}
function showCard2(id, tr) {
  const b = BODIES[id], age = Math.floor(ageNow()), w = WORLD[id];
  $('cKick').textContent = `Arrived · age ${nf(age, 0)}`;
  $('cName').textContent = b.name;
  $('cSub').textContent = b.sub + (b.kind === 'exo' ? ' · artist\u2019s impression' : '');
  $('cTrip').textContent = tr && tr.pr ? `${fYears(tr.pr.tau)} on board · ${fYears(tr.pr.te)} on Earth · ${fLy(tr.pr.d)}` : '';
  cardFacts(b.facts);
  cardData([['From the Sun', fLy(b.ly)], b.star && !b.deep ? ['Star', b.star.name] : w.rows[0], ['On Earth', earthYear()]]);
  $('cGo').textContent = id === 'andromeda' ? 'See the end' : 'Continue';
  $('cView').hidden = !canView(id);
  openCard();
}
$('cGo').onclick = () => {
  $('card').hidden = true; sfx.tap();
  if ((S.loc === 'heliopausa' || S.loc === 'andromeda') && !$('card').dataset.end) { $('card').dataset.end = 1; if (S.loc === 'andromeda') showFinale(); else showEnd(); return; }
  if (S.loc === 'heliopausa' && $('card').dataset.end && !S.hints.vol2) { delete $('card').dataset.end; S.hints.vol2 = 1; hint('Volume II is open: new engines and shields in the hangar, and the stars on the map.', 9000); updateHUD(true); return; }
  delete $('card').dataset.end;
  if (!S.hints.planet && LOOK[S.loc]) { S.hints.planet = 1; hint('The menu has your catalogue: every world and stone you have met is in it.', 7000); }
  else if (canGoSomewhere()) hint('Open the map to choose your next destination.', 5000);
  updateHUD(true); nextRare();
};
function showEnd() {
  const age = S.age + S.days / 365.25;
  $('cKick').textContent = 'Volume I · complete';
  $('cName').textContent = 'Interstellar space';
  $('cSub').textContent = 'Beyond the reach of the solar wind';
  $('cTrip').textContent = `You left Earth at ${S.age} aboard the ${S.ship} and reached the edge of the Solar System at ${nf(Math.floor(age), 0)}.`;
  cardFacts(['The Voyager 1 and 2 probes, launched in 1977, are the only human-made objects to have come this far.', 'Even at their speed, the nearest star is more than 70,000 years away.',
    'Volume II begins: the journey to the stars. Fusion and antimatter engines, and the shields to survive them, are now open in the hangar.'], true);
  $('cData').innerHTML = [['Worlds visited', nf(S.visited.filter(id => !inX(id)).length - 1, 0)], ['Objects caught', nf(S.caught, 0)], ['Years away', nf((S.days / 365.25), 1)]]
    .map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('cGo').textContent = 'Continue'; $('cView').hidden = true;
  $('card').hidden = false;
  fitText($('cName'));
}
// the end of Volume II
function showFinale() {
  const age = ageNow(), ey = earthDays() / 365.25, onboard = S.days / 365.25;
  $('cKick').textContent = 'The end of the journey';
  $('cName').textContent = 'Andromeda';
  $('cSub').textContent = 'Two and a half million light-years from home';
  $('cTrip').textContent = `You left Earth at ${S.age} aboard the ${S.ship} and reached another galaxy at ${nf(Math.floor(age), 0)}. On Earth, ${fYears(ey)} have passed.`;
  cardFacts(['The Milky Way you see behind you is light that left it 2.5 million years ago, around the time our ancestors in Africa were making some of the first stone tools.',
    `By the ship's clock your whole journey took ${fYears(onboard)}. The difference is real: the same effect that GPS satellites correct for every day.`,
    'No one knows how to build the engine that brought you here. Everything else on the way was real.'], true);
  $('cData').innerHTML = [['Worlds visited', nf(S.visited.filter(id => !inX(id)).length - 1, 0)], ['Light-years', nf(S.ly || 0, 0)], ['Years on board', nf(onboard, 1)], ['Years on Earth', fYears(ey)], ['Objects caught', nf(S.caught, 0)]]
    .map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('cGo').textContent = 'Close'; $('cView').hidden = true;
  $('card').hidden = false;
  fitText($('cName'));
}
// one dialog for every question that needs a yes
let askYes = null, askNo = null;
function ask(o) {
  $('cfK').textContent = o.kick; $('cfP').innerHTML = o.html; $('cfYes').textContent = o.yes; $('cfNo').textContent = o.no || 'Cancel';
  $('cfYes').classList.toggle('danger', !!o.danger);
  askYes = o.go; askNo = o.nogo || null; $('confirm').hidden = false; $('cfNo').focus();
}
function askRestart() { ask({ kick: 'New mission', html: 'Start a new mission from Earth? Your current journey will be erased. Your catalogue is kept.', yes: 'Start over', go: newMission, danger: true }); }
// leaving a world leaves the modules and the metal behind; say so first, with what the legacy becomes
function askDepart(go) {
  const n = modsTotal();
  if (n === 0 && S.res.metal < 50) { go(); return; }
  const was = S.legacy || 0, now = Math.max(was, legacyOf(S.life));
  ask({ kick: 'Leave an outpost at ' + BODIES[S.loc].name,
    html: `<span class="cfn"><b>${nf(n, 0)}</b><i>modules stay</i></span><span class="cfn"><b>${fT(S.res.metal)}</b><i>metal stays</i></span><span class="cfn hot"><b>${was}% → ${now}%</b><i>legacy, for ever</i></span>` +
      `<span class="cfx">Carrying them would take far more propellant, so they stay here as an outpost. You start again with no modules, and every one you build from now on makes ${now}% more.</span>`,
    yes: 'Depart →', no: 'Spend it first', go });
}
// A new mission from Earth orbit: choose age and name again; settings and the catalogue stay
function newMission() {
  const keep = { sound: S.sound, music: S.music, vibe: S.vibe, tunnel: S.tunnel, halo: S.halo, ui: S.ui, radio: S.radio, paint: S.paint, age: S.age, ship: S.ship, model: S.model, mission: (S.mission || 1) + 1, playedAll: S.playedAll || 0,
    hints: { ship: S.hints.ship, tap: S.hints.tap, peek: S.hints.peek, heavy: S.hints.heavy, photo: S.hints.photo, rare1: S.hints.rare1, planet: S.hints.planet },
    // the catalogue is kept from one mission to the next
    spec: S.spec, tc: S.tc, th: S.th, seen: S.seen };
  try { localStorage.removeItem(KEY); } catch (e) { }
  S = { ...fresh(), ...keep }; calcBonus(); syncMods();
  resetRun();
  prefetch(); save(true);
  showSetup();
}
// nothing left flying about the ship
function clearAround() {
  comet = null; boostT = 0; cometNext = COMET_GAP();
  if (G) G.clearRocks();
  rocks = []; tethers = []; parts = []; sdust = []; aims = []; edgeMarks = [];
  endStreak(); hazT = 60; renderGoals();
  Object.assign(storm, { phase: null, next: 75 + rnd() * 35 }); renderStorm();
}
// clears what is flying about this journey: before a new mission, or a newer save from your account
function resetRun() {
  setCockpit(false); ck.p = 0;
  $('confirm').hidden = true; $('card').hidden = true; delete $('card').dataset.end;
  if (!$('viewer').hidden) closeViewer(); if (!$('cat').hidden) closeCat();
  closeSheets(); closeHangar(true); hint(''); menu(false);
  clearAround();
  document.body.classList.remove('travel');
  $('ui').classList.add('off');
}
$('cfYes').onclick = () => { $('confirm').hidden = true; const f = askYes; askYes = askNo = null; if (f) f(); };
$('cfNo').onclick = () => { $('confirm').hidden = true; const f = askNo; askYes = askNo = null; if (f) f(); };

// ----- new mission: age and ship name -----
const YEAR = new Date().getFullYear();
const NAMES = ['KESTREL', 'SAUDADE', 'LONG WAY HOME', 'MERIDIAN'];
const MORE = ['ALBATROSS', 'HALCYON', 'WANDERER', 'LODESTAR', 'CARAVEL', 'DAYBREAK', 'SWALLOW', 'FAR SHORE', 'SEXTANT', 'LANTERN', 'PATIENCE', 'KINGFISHER', 'NORTH STAR', 'MAREA', 'BOA VIAGEM', 'TIDEWATER', 'QUIET HOUR', 'GULL'];
// days to each milestone along the usual path, on fast routes with the engines you'd likely have by then
const MILE = (() => {
  const path = [['terra'], ['lua', 1], ['marte', 2], ['ceres', 5], ['jupiter', 6], ['saturno', 11], ['urano', 13], ['neptuno', 15]];
  let d = 0; const out = {};
  for (let i = 1; i < path.length; i++) {
    const s = { lv: { eng: path[i][1], tank: 20, shield: 20, grab: 1 }, res: { prop: 0 } };
    const o = plan(s, path[i - 1][0], path[i][0], UPG).opts;
    d += (o[1] || o[0]).days; out[path[i][0]] = d;
  }
  return out;
})();
const cleanName = v => v.toUpperCase().replace(/[^A-Z0-9 '\-.]/g, '').replace(/\s+/g, ' ').slice(0, 14);
function patchSVG(name, mission) {
  const fs = name.length > 11 ? 8.5 : name.length > 8 ? 10 : 12;
  return `<svg width="104" height="104" viewBox="-59 -59 118 118" aria-hidden="true">
    <defs><path id="ptA" d="M -40 0 A 40 40 0 0 1 40 0"/><path id="ptB" d="M -48.5 0 A 48.5 48.5 0 0 0 48.5 0"/><clipPath id="ptC"><circle r="33"/></clipPath></defs>
    <circle r="57" fill="#e0592f" stroke="#15110e" stroke-width="2.5"/><circle r="52" fill="none" stroke="#15110e" stroke-width="1" stroke-dasharray="1.5 2.5"/>
    <circle r="33" fill="#15110e"/>
    <path d="M -40 15 A 64 64 0 0 1 40 15 L 40 40 L -40 40 Z" fill="#33507a" clip-path="url(#ptC)"/>
    <circle r="33" fill="none" stroke="#15110e" stroke-width="3"/>
    <circle cx="-14" cy="-14" r="1.3" fill="#f2e8d3"/><circle cx="12" cy="-20" r="1" fill="#f2e8d3"/><circle cx="20" cy="-6" r="1.4" fill="#f2e8d3"/><circle cx="-22" cy="2" r="0.9" fill="#f2e8d3"/>
    <path d="M -20 -2 L 16 -6 L 24 -4 L 16 0 L -20 2 Z" fill="#f2e8d3"/><path d="M -20 -2 L -26 -4 L -26 2 L -20 2 Z" fill="#c9a24a"/>
    <text fill="#15110e" style="font:700 ${fs}px Jost,sans-serif;letter-spacing:1.6px"><textPath href="#ptA" startOffset="50%" text-anchor="middle">${esc(name || 'KESTREL')}</textPath></text>
    <text fill="#15110e" style="font:700 7px 'Space Mono',monospace;letter-spacing:1px"><textPath href="#ptB" startOffset="50%" text-anchor="middle">MISSION ${pad2(mission)} · ${YEAR}</textPath></text></svg>`;
}
let pending = { age: 32, name: 'KESTREL', model: SHIP_ID }, thumbT = 0;
// the ship behind the card, with the name you type on its hull
function previewShip() { if (!G) return; ship = G.setShip(SHIP_ID, pending.name || 'KESTREL', pad2(S.mission || 1)); }
function renderSetup() {
  const a = pending.age, n = pending.name;
  $('ageNum').textContent = a; $('ageIn').value = a;
  $('ageBorn').textContent = `Launch ${YEAR} · born ${YEAR - a}`;
  const at = id => Math.floor(a + MILE[id] / 365.25);
  $('ageNote').innerHTML = `Taking the fast routes, you would be about <b>${at('marte')}</b> at Mars, <b>${at('saturno')}</b> at Saturn and <b>${at('neptuno')}</b> at Neptune. Your age changes the story, not the difficulty.`;
  if ($('nameIn').value !== n) $('nameIn').value = n;
  $('nameLen').textContent = n.length + ' / 14';
  const chips = NAMES.includes(n) ? NAMES : [...NAMES.slice(0, 3), n || 'KESTREL'];
  setHTML($('nameChips'), chips.map(c => `<button data-n="${esc(c)}" aria-pressed="${c === n}">${esc(c)}</button>`).join('') + '<button data-n="" aria-label="A random name">↻ Random</button>');
  $('nameChips').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.n === n); b.onclick = () => {
    let v = b.dataset.n;
    if (!v) { const pool = MORE.filter(x => x !== n); v = pool[Math.floor(rnd() * pool.length)]; }
    pending.name = v; sfx.tap(); renderSetup(); nameChanged();
  }; });
  $('patch').innerHTML = patchSVG(n, S.mission || 1);
  const only = $('setup').classList.contains('shiponly');
  $('setup').querySelector('.k').textContent = only ? 'Mission ' + pad2(S.mission || 1) + ' · new ships in the hangar' : 'Pre-flight · mission ' + pad2(S.mission || 1);
  $('setupT').textContent = only ? 'Your ship' : 'New mission';
}
function nameChanged() { clearTimeout(thumbT); thumbT = setTimeout(previewShip, 450); }
function showSetup(shipOnly) {
  pending = { age: S.age || 32, name: S.ship || 'KESTREL', model: SHIP_ID };
  $('intro').hidden = true;
  $('setup').classList.toggle('shiponly', !!shipOnly);
  $('bLaunch').textContent = shipOnly ? 'Continue' : 'Launch';
  $('setup').hidden = false; $('setup').scrollTop = 0;
  renderSetup(); previewShip();
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(previewShip);
}
$('ageIn').oninput = e => { pending.age = +e.target.value; renderSetup(); };
$('ageIn').onchange = () => sfx.tap();
$('nameIn').oninput = e => { const v = cleanName(e.target.value); if (v !== e.target.value) e.target.value = v; pending.name = v; renderSetup(); nameChanged(); };
$('nameIn').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('bLaunch').onclick = () => {
  const only = $('setup').classList.contains('shiponly');
  clearTimeout(thumbT);
  S.model = SHIP_ID;
  if (!only) {
    S.age = pending.age; S.ship = (pending.name || 'KESTREL').trim() || 'KESTREL';
    S.named = true; S.born = Date.now(); S.t = Date.now();
  }
  $('setup').hidden = true;
  applyShip(); recentre(true, true);
  go(!only);
};


// ---------- rare specimen card ----------
const NNN = n => String(n).padStart(3, '0');
const oddsTxt = tr => 'About 1 in ' + nf(TIERS[tr].odds, 0) + ' objects';
const famCount = i => SPECIMENS.filter(p => p.fam === i && S.spec[p.n]).length;
function paintSpec(cv, p, got, rr) {
  const b = cv.getBoundingClientRect(), w = Math.max(1, b.width), h = Math.max(1, b.height);
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
  const c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, w, h);
  drawSpec(c, p, w / 2, h / 2, rr || Math.min(w, h) * 0.27, got);
}
function showRare(p, how, val, haul) {
  if (hudOff) { heldRares.push([p, how, val, haul]); play('upgrade'); return; }
  $('rKick').textContent = `New specimen · No. ${NNN(p.n)} / 100`;
  $('rName').textContent = p.name;
  $('rTier').textContent = TIERS[p.tier].name; $('rTier').className = 'tier ' + p.tier;
  $('rOdds').textContent = oddsTxt(p.tier);
  $('rFact').textContent = p.fact;
  $('rData').innerHTML = [['Family', FAMILIES[p.fam][0] + ' ' + famCount(p.fam) + '/10'], ['Collected by', how === 'P' ? 'Surface sample' : 'Capture beam'],
    how === 'P' ? ['Core', nf(val, 1) + ' kg'] : ['Mass', fT(val)]].map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('') +
    (haul ? `<div class="haul"><span>Haul</span>${haulLines(haul).map(l => `<b>${esc(l)}</b>`).join('')}</div>` : '');
  $('rare').hidden = false; $('rare').scrollTop = 0;
  fitText($('rName'), 20);
  paintSpec($('rareCv'), p, true);
  play('upgrade');
  if (famDone(p.fam)) toast('Family complete · ' + FAMILIES[p.fam][0] + ' · ' + BONUS[p.fam]);
}
$('rGo').onclick = () => { $('rare').hidden = true; sfx.tap(); updateHUD(true); nextRare(); };

// ---------- catalogue ----------
const cat = { tab: 'types', type: 'C', fam: 0, n: 1, world: 'terra', all: false };
const visitedW = id => S.visited.includes(id);
const WORLD_IDS = [...WORLD_GROUPS, ...WORLD_GROUPS2].flatMap(g => g[1]).concat(XT);
const worldGroups = () => [...WORLD_GROUPS, ...(S.vol2 ? WORLD_GROUPS2 : []), ...(PACK ? [[PACK.name, XT]] : [])].sort((a, b) => inP() ? (b[1] === XT) - (a[1] === XT) : 0);
const CAT_TYPES = [...TYPE_ORDER.slice(0, 16), 'rubble', 'ice', 'debris'];
function openCat(tab) {
  closeSheets(); closeHangar(); hint('');
  if (tab) cat.tab = tab;
  if (S.loc && WORLD[S.loc] && cat.tab === 'worlds' && !cat.picked) cat.world = S.loc;
  $('cat').hidden = false; overlay(); renderCat(); sfx.tap();
}
// the HUD hides behind the catalogue and the viewer
const overlay = () => document.body.classList.toggle('over', !$('cat').hidden || (!$('viewer').hidden && vt.dir >= 0));
function closeCat() { $('cat').hidden = true; view.id = null; view.mode = null; overlay(); sfx.tap(); updateHUD(true); }
function tileRock(cv, type, got, r) {
  const b = cv.getBoundingClientRect(), w = b.width || 64, h = b.height || 52;
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
  const c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  F.useCtx(c);
  const o = { type, seed: 7 + type.charCodeAt(0) * 31 + (type.charCodeAt(1) || 0), x: w / 2, y: h / 2, r: r || Math.min(w, h) * 0.36, rot: 0.4, alpha: got ? 1 : 0.35, tail: type === 'comet' && got ? 0.5 : 0 };
  if (type === 'rubble') F.drawRubble(o, -0.75, -0.65); else F.drawRock(o, -0.75, -0.65);
  F.useCtx();
}
function renderCat() {
  const tab = cat.tab, nR = Object.keys(S.spec).length, nW = WORLD_IDS.filter(visitedW).length;
  $('tnR').textContent = `${nR} / 100`; $('tnW').textContent = `${nW} / ${WORLD_IDS.length}`;
  document.querySelectorAll('.ctabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  $('cat').classList.toggle('worlds', tab === 'worlds');
  const body = $('catBody'), det = $('catDet');
  // keep the list where it was when something is chosen
  const scroller = () => body.querySelector('.wlist') || body;
  const keep = cat.lastTab === tab ? scroller().scrollTop : 0; cat.lastTab = tab;
  view.id = null;
  det.hidden = !wide() && !cat.sheet;
  if (tab === 'types') {
    $('catKick').textContent = 'Catalogue · real asteroid types'; $('catTitle').textContent = 'Asteroids';
    body.innerHTML = '<div class="tgrid">' + CAT_TYPES.map(k => {
      const r = ROCKS[k], n = S.tc[k] || 0, got = !!S.seen[k];
      return `<button class="tile${got ? '' : ' dim'}${cat.type === k ? ' on' : ''}" data-k="${k}"><span class="code">${esc(r.code)}</span><canvas></canvas><span class="tn">${esc(r.name)}</span><span class="tx">${esc(r.ab)}<br>${got ? 'e.g. ' + esc(r.ex) + '<br><b>Caught ' + nf(n, 0) + '</b>' : 'Not seen yet<br>—'}</span></button>`;
    }).join('') + '</div>';
    body.querySelectorAll('.tile').forEach(b => { tileRock(b.querySelector('canvas'), b.dataset.k, !b.classList.contains('dim')); b.onclick = () => { cat.type = b.dataset.k; cat.sheet = true; renderCat(); sfx.tap(); }; });
    const r = ROCKS[cat.type], n = S.tc[cat.type] || 0, got = !!S.seen[cat.type];
    const yl = [r.metal > 0.01 && 'metal ' + Math.round(r.metal * 100) + '%', r.ice > 0.01 && 'ice ' + Math.round(r.ice * 100) + '%', r.rare > 0.3 && 'rare ' + nf(r.rare, 1) + ' g/t'].filter(Boolean).join(' · ') || 'little of use';
    det.innerHTML = `<button class="close x" aria-label="Close">×</button><canvas class="big"></canvas><p class="k">Type ${esc(r.code)}</p><h3 class="pt">${esc(r.name)}</h3><p class="fact">${esc(r.desc)}</p>
      <div class="rows"><div><span>Best-known example</span><b>${esc(r.ex)}</b></div><div><span>Density</span><b>${cat.type === 'debris' ? 'varies' : '≈' + nf(r.d, 1) + ' g/cm³'}</b></div><div><span>Where</span><b>${esc(r.where)}</b></div>
      <div><span>In the game</span><b>${esc(yl)}</b></div><div><span>You caught</span><b>${got ? nf(n, 0) + (S.th[cat.type] ? ' · heaviest ' + fT(S.th[cat.type]) : '') : 'Not seen yet'}</b></div></div>
      <p class="cnote">Colours are exaggerated to show what each type is made of, like NASA's false-colour images. Real asteroids are mostly shades of grey.</p>`;
    tileRock(det.querySelector('canvas'), cat.type, true, 62);
  } else if (tab === 'rares') {
    $('catKick').textContent = 'Catalogue · rare specimens'; $('catTitle').textContent = cat.all ? 'All 100' : FAMILIES[cat.fam][0];
    const fams = `<div class="fams"><button class="fam${cat.all ? ' on' : ''}" data-f="all"><i>★</i><b>All 100</b><span>${nR}</span><u><s style="width:${nR}%"></s></u></button>` + FAMILIES.map((f, i) => {
      const c = famCount(i);
      return `<button class="fam${!cat.all && cat.fam === i ? ' on' : ''}${c === 10 ? ' done' : ''}" data-f="${i}"><i>${pad2(i + 1)}</i><b>${esc(f[0])}</b><span>${c}/10</span><u><s style="width:${c * 10}%"></s></u></button>`;
    }).join('') + '</div>';
    let grid;
    if (cat.all) {
      const tl = ['R', 'V', 'L'].map(tr => { const all = SPECIMENS.filter(p => p.tier === tr), g = all.filter(p => S.spec[p.n]).length; return `<div><span>${TIERS[tr].name}</span><b>${g} / ${all.length}</b><u><s style="width:${g / all.length * 100}%;background:${TIERS[tr].col}"></s></u></div>`; }).join('');
      grid = `<div><div class="tiers">${tl}</div><div class="allg">` + SPECIMENS.map(p => `<button data-n="${p.n}" class="${cat.n === p.n ? 'on' : ''}" aria-label="No. ${p.n}"><canvas></canvas></button>`).join('') + '</div></div>';
    } else {
      grid = '<div class="sgrid">' + SPECIMENS.filter(p => p.fam === cat.fam).map(p => {
        const got = !!S.spec[p.n];
        return `<button class="spec${cat.n === p.n ? ' on' : ''}" data-n="${p.n}"><span class="no">No. ${NNN(p.n)}</span><canvas></canvas><span class="sn">${got ? esc(p.name) : '? ? ?'}</span><span class="tier ${p.tier}">${TIERS[p.tier].name}</span><span class="hw">${p.how === 'P' ? 'Surface sample' : 'Capture beam'}</span></button>`;
      }).join('') + '</div>';
    }
    body.innerHTML = `<div class="rwrap">${fams}${grid}</div>`;
    body.querySelectorAll('.fam').forEach(b => b.onclick = () => {
      if (b.dataset.f === 'all') cat.all = true; else { cat.all = false; cat.fam = +b.dataset.f; cat.n = cat.fam * 10 + 1; }
      renderCat(); sfx.tap();
    });
    body.querySelectorAll('[data-n]').forEach(b => {
      const p = SPECIMENS[b.dataset.n - 1], cv = b.querySelector('canvas');
      paintSpec(cv, p, !!S.spec[p.n], cat.all ? null : 20);
      b.onclick = () => { cat.n = p.n; cat.sheet = true; renderCat(); sfx.tap(); };
    });
    const p = SPECIMENS[cat.n - 1], got = S.spec[p.n], fc = famCount(p.fam);
    det.innerHTML = `<button class="close x" aria-label="Close">×</button><canvas class="big"></canvas><p class="k">No. ${NNN(p.n)} · ${esc(FAMILIES[p.fam][0])}</p><h3 class="pt">${got ? esc(p.name) : '? ? ?'}</h3>
      <p style="margin:10px 0 0"><span class="tier ${p.tier}">${TIERS[p.tier].name}</span><span class="odds">${oddsTxt(p.tier)}</span></p>
      <p class="fact">${got ? esc(p.fact) : 'Not found yet. ' + esc(FAMILIES[p.fam][1]) + '.'}</p>
      <div class="rows"><div><span>Where</span><b>${p.reg.map(r => esc(REG_NAMES[r])).join(' · ')}</b></div><div><span>Collected by</span><b>${p.how === 'P' ? 'Surface sample' : 'Capture beam'}</b></div>
      <div><span>You have</span><b>${got ? nf(got.c, 0) + ' · first on day ' + nf(got.d, 0) : '—'}</b></div></div>
      <div class="bonus${fc === 10 ? ' done' : ''}"><p class="k">Set bonus · all 10 ${esc(FAMILIES[p.fam][0].toLowerCase())} · ${fc}/10</p><b>${esc(BONUS[p.fam])}${fc === 10 ? ' · active' : ''}</b></div>`;
    paintSpec(det.querySelector('canvas'), p, !!got, 58);
  } else {
    $('catKick').textContent = 'Catalogue · worlds'; $('catTitle').textContent = 'Worlds';
    body.innerHTML = '<div class="cwg"><div class="wlist">' + worldGroups().map(([g, ids]) => `<h3>${esc(g)}</h3>` + ids.map(id => {
      const v = visitedW(id);
      return `<button class="wrow${v ? '' : ' no'}${cat.world === id ? ' on' : ''}" data-w="${id}"><i style="background:${WORLD[id].ink}${v ? '' : ';opacity:.45'}"></i>${esc(nm(id))}<em>${v ? '✓' : '—'}</em></button>`;
    }).join('')).join('') + '</div><div id="catStage"><span class="ghost">Drag to turn</span></div></div>';
    body.querySelectorAll('.wrow').forEach(b => b.onclick = () => { cat.world = b.dataset.w; cat.picked = 1; cat.sheet = true; renderCat(); sfx.tap(); });
    if (!WORLD[cat.world] || !worldGroups().some(g => g[1].includes(cat.world))) cat.world = 'terra';
    const id = cat.world, b = BODIES[id], w = WORLD[id], v = visitedW(id), au = auOf(id), moon = b.kind === 'moon';
    const no = inX(id) ? PACK.code + pad2(XT.indexOf(id) + 1) : b.v2 ? 21 + VOL2.indexOf(id) : id === 'sol' ? 0 : ORDER.filter(x => x !== 'sol').indexOf(id) + 1;   // the Sun is No. 00
    const rows = id === 'sol' ? [['Closest pass', '6.1 million km above the surface'], ['Sunlight takes', fLight(au) + ' to here, 8 min 20 s to Earth'], ['Diameter', nf(b.R * 2, 0) + ' km'], ['Turns once in', w.day], ['Orbit', w.orbit], ['Gravity', w.g], ['Planets', w.moons], ['Temperature', w.temp], ['Atmosphere', w.atm]]
      : !b.v2 ? [['From the Sun', fAU(au)], ['Sunlight takes', fLight(au)], ['Diameter', nf(b.R * 2, 0) + ' km'], ['Day', w.day], [moon ? 'Orbit' : 'Year', w.orbit], ['Gravity', w.g], ['Moons', w.moons], ['Temperature', w.temp], ['Atmosphere', w.atm]]
      : inX(id) ? w.rows
      : b.deep ? [['From the Sun', fLy(b.ly)], ...w.rows]
      : [['From the Sun', fLy(b.ly)], ['Star', b.star.name + ' · ' + nf(b.star.teff, 0) + ' K'], ['Diameter', '\u2248 ' + nf(Math.round(b.R * 2 / 100) * 100, 0) + ' km' + (b.est ? ' (est.)' : '')], ['Day', w.day], ['Year', w.orbit], ['Gravity', w.g], ['Moons', w.moons], ['Temperature', w.temp], ['Atmosphere', w.atm]];
    det.innerHTML = `<button class="close x" aria-label="Close">×</button><p class="k">No. ${inX(id) ? no : pad2(no)} · ${v ? 'visited' : 'not visited yet'}</p><h3 class="pt">${esc(b.name)}</h3><p class="cs" style="margin-top:8px">${esc(b.sub)}</p>
      <div class="data">${rows.map(([k, x]) => `<div><span>${k}</span><b>${esc(x)}</b></div>`).join('')}</div>
      ${inX(id) ? '<p class="cnote">' + esc(PACK.note) + '</p>' : b.kind === 'exo' ? '<p class="cnote">Artist\u2019s impression: nobody has seen this planet\u2019s surface.</p>' : ''}
      ${v ? '<ol>' + b.facts.map((f, i) => `<li><em>${pad2(i + 1)}</em><span>${esc(f)}</span></li>`).join('') + '</ol>' : '<p class="cnote">Visit ' + esc(nm(id)) + ' to unlock three facts about it.</p>'}
      <div class="sp"></div>${canView(id) ? '<button class="btn" id="catView">Open in 3D viewer</button>' : ''}`;
    if ($('catView')) $('catView').onclick = () => openViewer(id);
    { const gh = $('catStage') && $('catStage').querySelector('.ghost'); if (gh) gh.hidden = !LOOK[id]; }   // nothing to turn where there is no globe
    if (!LOOK[id] && view.mode === 'cat') view.id = null;
    // the planet turns in the middle of the screen, behind the catalogue
    if (wide() && LOOK[id]) {
      const st = $('catStage').getBoundingClientRect();
      const same = (view.mode === 'cat' || view.mode === 'viewer') && view.id === id;
      Object.assign(view, { id, mode: 'cat', x: st.left + st.width / 2, y: st.top + st.height * 0.46, R: fitR(id, st.width, st.height), zoom: 1, spin: VIEW[id] ? VIEW[id].a0 : 0, tx: 0.25 }, same ? {} : viewStart());
      R && R.want(id, true);
      dragRotate($('catStage'));
    }
  }
  scroller().scrollTop = keep;
  const x = det.querySelector('.x'); if (x) x.onclick = () => { cat.sheet = false; det.hidden = true; sfx.tap(); };
  const pt = det.querySelector('.pt'); if (pt) fitText(pt, 18);
}
document.querySelectorAll('.ctabs button').forEach(b => b.onclick = () => { cat.tab = b.dataset.tab; cat.sheet = false; $('catBody').scrollTop = 0; renderCat(); sfx.tap(); });
$('catClose').onclick = closeCat;
$('bCat').onclick = () => { menu(false); openCat(); };

// ---------- the sky: a sphere all around, seen through a camera ----------
// The camera looks a little above the plane of the Milky Way; its lens shows about 105° across the long side.
const P0 = -0.19;
const focal = () => Math.max(W, H) / 2;
const camRot = (pitch, yaw) => M3.mul(M3.Rx(pitch), M3.Ry(-yaw));
// the sky turns with the 3D camera: rel is how far it has turned from where it starts
var P0C = () => camRot(P0, 0);
const mainCam = () => ({ C: M3.mul(CV.rel, camRot(P0, 0)), lon: skyLon(), M: skyMat(), f: CV.f, x: CV.cx, y: CV.cy });

// ---------- the move between the game and the viewer (k: 0 = game, 1 = viewer) ----------
const vt = { k: 0, dir: 0, y0: 0, p0: P0, z0: 1, a0: null };
// halfway between two rotations (rows), made orthonormal again
function blendRot(A, B, e) {
  const x = vnorm(A[0].map((a, i) => lerp(a, B[0][i], e))), y0 = A[1].map((a, i) => lerp(a, B[1][i], e));
  const y = vnorm(vsub(y0, vsc(x, vdot(x, y0))));
  return [x, y, vcross(x, y)];
}
const VT_DUR = 1.05;
const wrapPi = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
function stepViewerMove(dt) {
  if (!vt.dir) return;
  vt.k = clamp(vt.k + vt.dir * dt / VT_DUR, 0, 1);
  // the game's camera swings round to face the world as it flies out, and back to where you left it afterwards
  if (vt.a0) { const a = vt.a0, e = ease(vt.k); cam3.az = cam3.taz = a.az + wrapPi(AZ0 - a.az) * e; cam3.el = cam3.tel = lerp(a.el, EL0, e); cam3.dk = cam3.tdk = lerp(a.dk, DK0, e); }
  if (vt.dir < 0) {
    const e = ease(vt.k);
    view.yaw = vt.y0 * e; view.pitch = lerp(P0, vt.p0, e); view.zoom = lerp(1, vt.z0, e);
    if (vt.k <= 0) viewerDone();
  } else if (vt.k >= 1) vt.dir = 0;
}

// ---------- world viewer: drag to circle the world, pinch or scroll to zoom ----------
const view = { id: null, mode: null, x: 0, y: 0, R: 100, zoom: 1, spin: 0, tx: 0.25, yaw: 0, pitch: P0, C0: camRot(P0, 0), lon: 0 };
// the camera starts where the game's camera is, so the sky carries on from the main screen
const viewStart = () => ({ yaw: 0, pitch: P0, C0: camRot(P0, 0), lon: mainCam().lon });
const VIEW_L = norm([-0.62, 0.38, 0.69]);
function viewerSun2(V, x, y, f, k) {
  const s = sun2At(view.id, VIEW_L); if (!s) return;
  const a = BODIES[view.id].star2.sep * Math.PI / 180;
  drawSun2(s, M3.mv(M3.tr(V), M3.mv(rotAx(norm([0.4, 0.9, 0.05]), a), VIEW_L)), x, y, f, 1, k);
}

// ---------- what else is in the sky around the world in the viewer (seen, not touched) ----------
// Around a planet: its moons, on its equator (the Moon's orbit is tipped about 23° to Earth's). Their sizes are true
// to the planet's; their distances are squeezed on a log scale so they fit. Above a moon: its planet and the other
// moons, drawn 2.5 times their true size, as on the game screen.
const COMP_D = 8, FAR_K = 2.5, FAR_CAP = 18 * Math.PI / 180;
const INCL = { lua: 0.4 };
const v3 = {
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sc: (a, k) => [a[0] * k, a[1] * k, a[2] * k]
};
const moonsOf = id => BODIES[id].moonIds || ORDER.filter(m => BODIES[m] && BODIES[m].parent === id && LOOK[m]);
const tiltRoll = id => 0.45 * (BODIES[id].tilt || 0) * Math.PI / 180;
// the world's own frame in the viewer, before the camera moves (rows: its x, y, z axes)
const heroBase = id => M3.mul(M3.Rx(view.tx), M3.Rz(-tiltRoll(id)));
let compKey = '', compList = [];
function companions() {
  const id = view.id, b = BODIES[id], key = id + '|' + W + 'x' + H;
  if (key === compKey) return compList;
  compKey = key; compList = [];
  const Rh = view.R, f = focal(), hw = Math.max(0.6, (W / 2 - 24) / Rh);
  if (!parentOf(id)) {
    // the moons around a planet: aim each one at a spot across the screen, behind the planet or beside it
    const ms = moonsOf(id); if (!ms.length) return compList;
    const B0 = heroBase(id), axis = M3.mv(M3.tr(B0), [0, 1, 0]);
    let e1 = norm(v3.add([1, 0, 0], axis, -axis[0])), e2 = v3.cross(axis, e1);
    if (INCL[ms[0]]) { const i = INCL[ms[0]]; e2 = norm(v3.add(v3.sc(e2, Math.cos(i)), axis, Math.sin(i))); }
    const ring = LOOK[id].ring ? LOOK[id].ring[1] + 0.3 : 0;
    const AIM = [[0.8, 1], [-0.72, 1], [-0.96, -1], [0.97, -1], [0.45, 1]];
    let last = 0;
    ms.sort((x, y) => BODIES[x].r - BODIES[y].r).forEach((m, i) => {
      let d = 1.3 + 0.3 * Math.log2(BODIES[m].r / b.R);
      d = Math.max(d, ring, last + 0.28); last = d;
      const [ax, side] = AIM[i % AIM.length], want = ax * hw;
      let best = 0, bestE = 1e9;
      for (let k = 0; k < 360; k++) {
        const th = k * Math.PI / 180, ss = Math.sin(th);
        if (ss * side < 0.15) continue;
        const P = v3.add(v3.sc(e1, d * Math.cos(th)), e2, d * ss), sc = COMP_D / (COMP_D - P[2]);
        const err = Math.abs(P[0] * sc - want);
        if (err < bestE) { bestE = err; best = th; }
      }
      const P = v3.add(v3.sc(e1, d * Math.cos(best)), e2, d * Math.sin(best));
      compList.push({ id: m, near: 1, P, r: BODIES[m].R / b.R, B: B0 });
    });
    return compList;
  }
  // above a moon: its planet up and to the right, and the planet's other moons strung along its equator
  const P = BODIES[b.parent], rv = b.r;
  const ox = W * (wide() ? 0.3 : 0.22), oy = H * (wide() ? 0.26 : 0.3);
  const u0 = norm([ox, oy, -f]);
  const angP = Math.asin(Math.min(0.95, P.R / rv)), K = Math.min(FAR_K, FAR_CAP / angP);
  // the planet's equator is a line across the sky, and the other moons sit on it. Try a few slopes and keep the
  // flattest one that leaves every moon on screen, clear of the world in front and of the title
  const reach = angP * K * (LOOK[b.parent].ring ? LOOK[b.parent].ring[1] : 1);
  const sibs = moonsOf(b.parent).filter(m => m !== id);
  const ui = uiScale();
  const layout = phi => {
    const sx = Math.cos(phi), sy = Math.sin(phi);
    const q = norm([u0[0] + 0.05 * sx * -u0[2], u0[1] + 0.05 * sy * -u0[2], u0[2]]);
    const w = norm(v3.add(q, u0, -v3.dot(q, u0)));
    let bad = 0;
    const ms = sibs.map((m, i) => {
      const rs = BODIES[m].r;
      let a = (reach + 0.075 + 0.07 * i) / K;
      if (rs < rv) a = Math.min(a, Math.asin(rs / rv) * 0.97);
      const sa = Math.sin(a), ca = Math.cos(a), disc = Math.sqrt(Math.max(0, rs * rs - rv * rv * sa * sa));
      const t2 = rs < rv ? rv * ca - disc : rv * ca + disc;
      const u = norm(v3.add(v3.sc(u0, Math.cos(a * K)), w, Math.sin(a * K)));
      const k = f / Math.max(0.05, -u[2]), x = W / 2 + u[0] * k, y = H / 2 - u[1] * k;
      if (u[2] > -0.1 || x < 16 || x > W - 16 || y < 16 || y > H - 70 * ui || Math.hypot(x - W / 2, y - H / 2) < Rh + 10 ||
        (x < 320 * ui && y < 90 * ui) || (x > W - 80 * ui && y < 80 * ui)) bad++;
      return { id: m, u, ang: Math.asin(Math.min(0.5, BODIES[m].R / t2)) * K };
    });
    return { w, ms, cost: bad * 10 + Math.abs(sy) + (sx > 0 ? 0.15 : 0) };
  };
  let best = null;
  for (let k = 0; k < 36; k++) { const L1 = layout(Math.PI - 0.15 + k * Math.PI / 18); if (!best || L1.cost < best.cost - 1e-6) best = L1; }
  const w = best.w;
  let n = norm(v3.cross(w, u0)); if (n[1] < 0) n = v3.sc(n, -1);
  n = norm(v3.add(n, u0, id === 'lua' ? 0.45 : 0.07)); // the Moon's orbit is tipped to Earth's equator; the others hardly at all
  const ex = norm(v3.add(w, n, -v3.dot(w, n))), BP = [ex, n, v3.cross(ex, n)];
  compList.push({ id: b.parent, near: 0, u: u0, ang: angP * K, B: BP });
  for (const m of best.ms) compList.push({ id: m.id, near: 0, u: m.u, ang: m.ang, B: BP });
  return compList;
}
// a world off to the side is seen along its own line of sight: Q turns that line onto the screen's depth axis,
// so rings, phases and shading are those you would really see from here
function lineOfSight(d) {
  const v = [d[1] * -1 - 0, 0 - d[0] * -1, 0], c = -d[2], k = 1 / (1 + c); // v = d × (0,0,-1)
  const X = [[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]], X2 = M3.mul(X, X);
  return [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? 1 : 0) + X[i][j] + X2[i][j] * k));
}
// draw them: pass 0 is everything behind the world, pass 1 what is in front of it
function drawCompanions(pass, cx, cy, Rh, V, Lv, f, fade) {
  if (!R || view.mode !== 'viewer' || fade <= 0.01) return;
  const Vt = M3.tr(V), minR = 3.2 * uiScale();
  const put = (c, x, y, r, d) => {
    const Q = lineOfSight(d);
    R.drawBody(c.id, x, y, r, { spin: VIEW[c.id] ? VIEW[c.id].a0 : 0, L: M3.mv(Q, Lv), B: c.B, V: M3.mul(V, M3.tr(Q)), expo: 1, fade });
  };
  for (const c of companions()) {
    if (c.near) {
      const p = M3.mv(Vt, c.P), dz = COMP_D - p[2];
      if ((p[2] > 0) !== (pass === 1) || dz < 1.5) continue;
      const sc = COMP_D / dz;
      put(c, cx + p[0] * sc * Rh, cy - p[1] * sc * Rh, Math.max(minR, c.r * sc * Rh), norm([p[0], p[1], p[2] - COMP_D]));
    } else {
      if (pass) continue;
      const d = M3.mv(Vt, c.u);
      if (d[2] > -0.08) continue;
      const k = f / -d[2];
      put(c, cx + d[0] * k, cy - d[1] * k, Math.min(f * 0.9, Math.max(minR, f * Math.tan(c.ang) / Math.pow(-d[2], 1.5))), d);
    }
  }
}
// radius that fits a world (and its rings) in a box
const fitR = (id, w, h) => Math.min(w * 0.44 / (LOOK[id] && LOOK[id].ring ? LOOK[id].ring[1] : 1), Math.min(w, h) * 0.36);
function dragRotate(el, onZoom) {
  const pts = new Map(); let pinch = 0;
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  el.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 2 && onZoom) {
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) onZoom(d / pinch); pinch = d; return;
    }
    // the camera circles the world: the world, the Sun and the whole sky turn together
    const k = 1.1 / (view.R * Math.max(view.zoom, 0.8)); view.touch = t;
    view.yaw -= (e.clientX - p[0]) * k; view.pitch = clamp(view.pitch + (e.clientY - p[1]) * k, -1.45, 1.45);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
  };
  el.onpointerup = el.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0; };
}
function zoomBy(f) { const z = (holeOf(view.id) || {}).zoom || [0.3, 6]; view.zoom = clamp(view.zoom * f, z[0], z[1]); $('vKick').textContent = 'World viewer · zoom ×' + nf(view.zoom, 1); }
function openViewer(id) {
  closeSheets(); hint('');
  const b = BODIES[id];
  if (vt.dir < 0 && view.id === id) { vt.dir = 1; viewerUI(true); overlay(); return; } // changed its mind while closing
  // from the game screen the world flies from where it is to the middle of the screen (seen from the usual camera)
  if ($('cat').hidden && !vt.a0) vt.a0 = { az: cam3.az, el: cam3.el, dk: cam3.dk };
  const hero = $('cat').hidden && poses().find(p => p.id === id);
  $('vName').textContent = b.name; $('vSub').textContent = b.sub;
  Object.assign(view, { id, mode: 'viewer', back: !$('cat').hidden, x: W / 2, y: H * 0.5, R: fitR(id, W, H), zoom: 1, spin: VIEW[id] ? VIEW[id].a0 : 0, tx: 0.25 }, view.mode === 'cat' && view.id === id ? {} : viewStart());
  if (hero) { view.spin = spinOf(id); vt.k = 0; vt.dir = 1; }
  else { vt.k = 1; vt.dir = 0; }
  const hl = holeOf(id); view.star = null;
  if (hl) holeStartView(id);
  $('vNote').textContent = hl ? hl.note : ''; $('vNote').hidden = !hl;
  zoomBy(1);
  $('cat').hidden = true;
  $('viewer').hidden = false; viewerUI(true, hero ? 600 : 0); overlay();
  R && LOOK[id] && R.want(id, true);
  if (!S.hints.viewer) S.hints.viewer = 1;
  sfx.tap();
}
function closeViewer() {
  sfx.tap();
  // back to the game: the world flies back to its place, and the camera turns back with it
  if (!view.back && poses().some(p => p.id === view.id)) {
    Object.assign(vt, { dir: -1, y0: wrapPi(view.yaw), p0: view.pitch, z0: view.zoom });
    viewerUI(false); overlay(); return;
  }
  $('viewer').hidden = true; vt.k = 0; vt.dir = 0;
  if (view.back) { $('cat').hidden = false; renderCat(); } else { view.id = null; view.mode = null; }
  overlay();
}
function viewerDone() {
  $('viewer').hidden = true; $('viewer').classList.remove('fade', 'closing');
  view.id = null; view.mode = null; vt.dir = 0; vt.k = 0;
  updateHUD(true);
  if (vt.a0) { const a = vt.a0; cam3.az = cam3.taz = a.az; cam3.el = cam3.tel = a.el; cam3.dk = cam3.tdk = a.dk; vt.a0 = null; }
  fgc.style.opacity = ''; overlay();
}
// the viewer's titles and buttons fade in once the world has arrived, and out as it leaves
let vuiT = 0;
function viewerUI(on, delay) {
  const el = $('viewer'); clearTimeout(vuiT);
  el.classList.toggle('closing', !on);
  if (!on) { el.classList.add('fade'); return; }
  el.classList.add('fade'); void el.offsetWidth;
  vuiT = setTimeout(() => el.classList.remove('fade'), delay || 0);
}
dragRotate($('viewer'), zoomBy);
$('viewer').addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
$('vIn').onclick = e => { e.stopPropagation(); zoomBy(1.4); };
$('vOut').onclick = e => { e.stopPropagation(); zoomBy(1 / 1.4); };
$('vReset').onclick = e => { e.stopPropagation(); view.zoom = 1; view.yaw = 0; view.pitch = P0; if (holeOf(view.id)) holeStartView(view.id); zoomBy(1); };
$('vClose').onclick = e => { e.stopPropagation(); closeViewer(); };
['vIn', 'vOut', 'vReset', 'vClose', 'vHud'].forEach(k => $(k).addEventListener('pointerdown', e => e.stopPropagation()));
$('gTog').onclick = () => { const e = $('goals'); if (e.classList.contains('min')) showGoals(8000); else { clearTimeout(goalT); e.classList.add('min'); $('gTog').setAttribute('aria-expanded', 'false'); } sfx.tap(); };
// put the interface away (in orbit, while travelling and in the viewer); the eye, or the H key, brings it back
let hudOff = false;
function setHud(off) {
  hudOff = off;
  document.body.classList.toggle('nohud', off); $('viewer').classList.toggle('nohud', off);
  for (const id of ['bHud', 'vHud']) { const b = $(id); b.setAttribute('aria-pressed', off); b.setAttribute('aria-label', off ? 'Show the interface' : 'Hide the interface'); b.title = (off ? 'Show' : 'Hide') + ' the interface (H)'; }
  if (off) { closeSheets(); closeHangar(); hint(''); menu(false); edgeMarks = []; for (const id in heldUp) if (!$(id).hidden) { $(id).hidden = true; heldUp[id] = true; } }
  else showHeld();
  sfx.tap();
}
$('bHud').onclick = e => { e.stopPropagation(); setHud(!hudOff); };
$('bCk').onclick = e => { e.stopPropagation(); menu(false); setCockpit(!ck.on); };
addEventListener('keydown', e => { if ((e.key === 'c' || e.key === 'C') && !e.metaKey && !e.ctrlKey && !(e.target.closest && e.target.closest('input,textarea')) && S.started && $('setup').hidden && !hang.open && !modal()) setCockpit(!ck.on); });
$('vHud').onclick = e => { e.stopPropagation(); setHud(!hudOff); };
addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && !e.metaKey && !e.ctrlKey && !(e.target.closest && e.target.closest('input,textarea')) && !$('ui').classList.contains('off') && $('setup').hidden) setHud(!hudOff); });
$('cView').onclick = () => { $('card').hidden = true; openViewer(S.loc); };

// ----- wallpaper: the picture as it is now, without the interface, at the screen's full sharpness -----
// Only the sky, worlds, ship and rocks go in (the WebGL layers); buttons, labels and aim marks stay out.
// The picture is encoded at once, inside the tap, so the share sheet is still allowed to open (Save Image on iPad).
let shotBusy = false;
function wallpaper() {
  if (shotBusy || !R) return; shotBusy = true;
  const d = Math.min(devicePixelRatio || 1, 3), w = Math.round(W * d), h = Math.round(H * d), g3q = Math.min(Q, 1.5), big = Q < d || g3q < d;   // the screen's full sharpness, up to 3×
  let url = '';
  try {
    if (big) { R.resize(w, h, d); if (G) G.resize(W, H, d); }
    render();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.drawImage(glc, 0, 0, w, h);
    const cs = getComputedStyle(g3c), a = +cs.opacity;
    if (cs.display !== 'none' && cs.visibility !== 'hidden' && a > 0) { g.globalAlpha = a; g.drawImage(g3c, 0, 0, w, h); g.globalAlpha = 1; }
    url = c.toDataURL('image/jpeg', 0.94);
  } catch (e) { console.error(e); }
  if (big) { R.resize(Math.round(W * Q), Math.round(H * Q), Q); if (G) G.resize(W, H, g3q); }
  shotBusy = false;
  if (!url.startsWith('data:image/jpeg')) { toast('The picture could not be made', true); return; }
  const fx = $('shotFx'); fx.classList.add('on'); void fx.offsetWidth; requestAnimationFrame(() => fx.classList.remove('on'));
  play('shoot'); buzz(10);
  const bin = atob(url.slice(url.indexOf(',') + 1)), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const where = view.id && BODIES[view.id] ? BODIES[view.id].name : S.trip ? 'to ' + BODIES[S.trip.to].name : BODIES[S.loc] ? BODIES[S.loc].name : 'space';
  const day = new Date().toISOString().slice(0, 10);
  const name = ('space-idle-' + where + '-' + day).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-') + '.jpg';
  const file = new File([bytes], name, { type: 'image/jpeg' });
  const download = () => {
    const a = document.createElement('a'), u = URL.createObjectURL(file);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 20000);
    toast('Picture saved · ' + w + ' × ' + h);
  };
  if (location.search.includes('debug')) window.__shot = { name, w, h, size: file.size, url };   // for the tests
  // tablets: the share sheet (Save Image puts it in Photos); elsewhere, a download
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: 'Space Idle' }).catch(e => { if (e && e.name !== 'AbortError') download(); });
  } else download();
}
$('bShot').onclick = e => { e.stopPropagation(); menu(false); wallpaper(); };
$('vShot').onclick = e => { e.stopPropagation(); wallpaper(); };
$('vShot').addEventListener('pointerdown', e => e.stopPropagation());
addEventListener('keydown', e => { if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey && !(e.target.closest && e.target.closest('input,textarea')) && $('setup').hidden) wallpaper(); });

// test hook, only with ?debug in the address
if (location.search.includes('debug')) window.__si = {
  PAD: () => PAD, get aim() { return aim; }, aimSpots: () => aimSpots(), aimStep: () => aimStep(), MAPSEL: () => sel, ck, hang, hud: () => hudOff,
  place: list => { pruneRocks(() => false); for (const q of list) { const dir = rayDir(q.sx, q.sy), k = q.z / -vdot(CV.rows[2], dir), p = vadd(CV.pos, vsc(dir, k)), info = ROCKS[q.type] || ROCKS.C, d = q.d;
    addRock({ type: q.type, mass: 4 / 3 * Math.PI * Math.pow(d / 2, 3) * (info.d || 1), d, rad: q.rad || d / 2, scale: 1, p, v: [0, 0, 0], vr: 0.15, x: 0, y: 0, z: -1, r: 0, split: !!q.split, seed: q.seed || 7, state: 'free', spec: q.spec != null ? SPECIMENS[q.spec] : null, photo: !!q.photo, dist: q.photo ? 120 : 0, age: 0, heavy: !!q.heavy }); } },
 shown: () => shownPoses(true), depart, capture, chain: () => chain, spawnHazard, hazOn, impact, makeGoals, goalAdd, view, bumpStreak, setHazT: v => (hazT = v), setAct: () => (lastAct = t), arrive, edgeMarks: () => edgeMarks, lookToward, stormProf, cam3, CV, proj, fireAt, fireBest, recentre, orbitBy, zoomCam, G: () => G, ship: () => ship, openHangar, closeHangar, showSetup, companions, setReal: n => R && R.setReal(n), setSky: n => R && R.setSky(n), view, vt, S: () => S, rocks: () => rocks, tethers: () => tethers, spawn: spawnRock, collect, openCat, openViewer, SPECIMENS, fireRay, onTap, storm, stormWarn, radioInfo,
  // Volume II tests: jump to a place, or start a trip to the stars part-way through
  MAP: () => MAP, R: () => R, mapSkyCam, mapBuild, mapState, mapSelect, mapHere, openViewer, zoomBy,
  PACKS: () => PACKS, goPack: k => goPack(k), departJump, inP, hop: () => hop,
  goto: (id, lv) => { if (inX(id) !== inP() || inX(id)) { S.skyM = null; nav = null; } S.vol2 = true; S.trip = null; S.loc = id; if (!S.visited.includes(id)) S.visited.push(id); if (!S.visited.includes('heliopausa')) S.visited.push('heliopausa'); if (lv) Object.assign(S.lv, lv); $('card').hidden = true; save(); updateHUD(true); prefetch(); },
  star: (to, p) => { S.res.prop = UPG.tank.lv[S.lv.tank - 1].cap; departStar(to); if (S.trip) { S.trip.t0 = Date.now() - p * S.trip.dur; } return S.trip; },
  starCheck, renderMap, earthDays, deepNow, sunNow, betaNow, showCard, showFinale, showEnd,
  obsNow, skyMat, mainCam: () => mainCam(), PX, tripF, holeHere, holeLevel, setHoleLv: n => { holeLv = n; }, lookAlong, camRot, holeStarDir, canView, noseAt: () => noseAt(), skyW, nearStars, velW, glowLog: () => glowLog,
  // the incremental economy
  mods: o => { Object.assign(S.mods, o); syncMods(); updateHUD(true); }, buyMod, prodRate, prodBase, legacyOf, leaveOutpost, askDepart, modsTotal,
  hold: v => { held = v; }, step: s => { const n = Math.max(1, Math.round(s * 40)); for (let i = 0; i < n; i++) update(s / n); render(); }, FX: () => fx,
  G3: () => G, res: o => { Object.assign(S.res, o); updateHUD(true); }, ui: n => { S.ui = n; applyUI(); if (hang.open) renderHangar(true); }, hangDbg: () => ({ z: hang.z, dist: hang.dist, pc: hang.pc, box: hang.box, rect: shipRect(CV), mrect: shipRect(CV, true), tags: [...document.querySelectorAll('#hCallouts .tag')].map(e => [e.dataset.k, e.style.left, e.style.top]), d: vlen(vsub(CV.pos, shipT())), rad: ship.rad, len: ship.len, top: $('hTop').getBoundingClientRect().bottom }),
  rareCard: i => showRare(SPECIMENS[i], 'H', 1400, { metal: 320, ice: 110, rare: 0.4 }), askRestart: () => askRestart(),
  comet: () => { spawnComet(); return comet; }, catchComet, cometObj: () => comet, setMetal: v => { S.res.metal = v; updateHUD(true); }, offline, openHangar, setTab: k => setTab(k), applyShip, beamList: () => beamList(1), lv: o => { Object.assign(S.lv, o); applyShip(true); updateHUD(true); } };
// ----- buttons -----
const toggleSheet = (id, render) => { const o = $(id).hidden; closeSheets(); closeHangar(); if (o) { $(id).hidden = false; render && render(); hint(''); } sfx.tap(); };
$('bMap').onclick = () => toggleSheet('sheetMap', () => renderMap(true));
$('bMsg').onclick = () => { menu(false); toggleSheet('sheetMsg', renderMsgs); };
$('bSet').onclick = () => { menu(false); toggleSheet('sheetSet', () => { bkHide(); renderSettings(); }); };
// ----- the menu: everything that isn't the counter, the cargo and the map -----
function menu(open) {
  const m = $('menu'); if (open == null) open = m.hidden;
  m.hidden = !open; $('bMenu').setAttribute('aria-expanded', open);
  document.body.classList.toggle('peek', open && !!S.trip);
  if (open) { closeSheets(); hint(''); }
}
$('bMenu').onclick = e => { e.stopPropagation(); menu(); sfx.tap(); };
addEventListener('pointerdown', e => { if (!$('menu').hidden && !e.target.closest('#menu,#bMenu')) menu(false); }, true);
const viaMenu = f => () => { menu(false); f(); };
$('bShip').onclick = viaMenu(() => { openHangar(); sfx.tap(); });
$('bMap2').onclick = viaMenu(() => toggleSheet('sheetMap', () => renderMap(true)));
$('hClose').onclick = () => { closeHangar(); sfx.tap(); };
document.querySelectorAll('.panel .close').forEach(b => { if (b.id !== 'hClose') b.onclick = () => { closeSheets(); sfx.tap(); }; });
// ----- world packs: the real Solar System and what lies beyond it, and a pack's own galaxy -----
// One ship, one hold, one set of upgrades; only the place changes. Each pack keeps where you left it, and a trip under way waits.
const PACKS = PACK ? ['real', PACK.key] : ['real'];
const packHere = () => inP() ? PACK.key : 'real';
const packOf = k => k === 'real'
  ? { name: 'Solar System', about: 'The real planets and moons, the nearest stars and the galaxies beyond.', ids: [...ORDER, ...VOL2] }
  : { name: PACK.name, about: PACK.about, ids: XT };
function packAt(k) {
  if (k === packHere()) return { loc: S.loc, trip: S.trip, run: S.trip ? Date.now() - S.trip.t0 : 0 };
  const q = (S.park || {})[k], ok = q && BODIES[q.loc] && inX(q.loc) === (k !== 'real') && (!q.trip || (BODIES[q.trip.from] && BODIES[q.trip.to]));
  return ok ? q : { loc: k !== 'real' ? PACK.start : S.vol2 ? 'heliopausa' : 'terra', trip: null, run: 0 };
}
function goPack(k) {
  if (hop || k === packHere() || !PACKS.includes(k)) return;
  if (!$('viewer').hidden) closeViewer(); if (!$('cat').hidden) closeCat();
  menu(false); closeSheets(); closeHangar(true); hint('');
  const q = packAt(k);
  $('vlK').textContent = 'World pack'; $('vlN').textContent = packOf(k).name;
  $('veil').classList.add('on'); play('depart', true);
  hop = { k, at: performance.now(), went: false, first: !S.visited.includes(q.loc) };
  setTimeout(() => {
    S.park = { ...S.park, [packHere()]: { loc: S.loc, trip: S.trip, run: S.trip ? Date.now() - S.trip.t0 : 0, skyM: S.skyM, obsFix: S.obsFix } };
    delete S.park[k];
    Object.assign(S, unpark(q));
    nav = null; FLT = null; fltKey = ''; brk.at = -99;
    $('card').hidden = true; delete $('card').dataset.end;
    clearAround();
    if (S.trip) hazT = hazGap();
    if (!S.visited.includes(S.loc)) S.visited.push(S.loc);
    prefetch(); save(true); updateHUD(true);
    hop.went = true; hop.at = performance.now();
  }, 420);
}
// behind the veil the new sky and the world ahead are painted; then it lifts
function hopStep() {
  if (!hop || !hop.went) return;
  const need = [S.trip ? S.trip.to : S.loc]; if (parentOf(need[0])) need.push(parentOf(need[0]));
  const ms = performance.now() - hop.at;
  if (ms < 500 || (R && !R.isLost() && ms < 12000 && !(R.skyReady() && need.every(id => !LOOK[id] || R.ready(id))))) return;
  const first = hop.first; hop = null;
  $('veil').classList.remove('on'); fx.come = t; play('arrive');
  if (first) showCard(S.loc);
}
// a small picture of each pack: orbits round the Sun, or a galaxy seen at a slant
function packArt(cv, k) {
  const b = cv.getBoundingClientRect(), w = b.width || 320, h = b.height || 130, d = Math.min(2, devicePixelRatio || 1), c = cv.getContext('2d');
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.setTransform(d, 0, 0, d, 0, 0);
  let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.2832 * r());
  c.fillStyle = '#03050a'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(225,235,255,${(0.1 + 0.5 * r() ** 3).toFixed(2)})`; const q = 0.4 + 0.7 * r(); c.beginPath(); c.arc(r() * w, r() * h, q, 0, 7); c.fill(); }
  const ball = (x, y, q, col, lx, ly) => {   // lit from (lx, ly)
    const m = Math.hypot(lx - x, ly - y) || 1, g = c.createRadialGradient(x + (lx - x) / m * q * 0.62, y + (ly - y) / m * q * 0.62, 0, x, y, q * 1.25);
    g.addColorStop(0, `rgb(${col.map(v => Math.min(255, v * 330 + 25) | 0)})`); g.addColorStop(0.55, `rgb(${col.map(v => v * 190 | 0)})`); g.addColorStop(1, 'rgb(4,5,9)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill();
  };
  c.globalCompositeOperation = 'lighter';
  if (k === 'real') {
    const sx = w * 0.06, sy = h * 0.56, g = c.createRadialGradient(sx, sy, 0, sx, sy, h * 1.1);
    g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(0.1, 'rgba(255,205,130,.85)'); g.addColorStop(0.3, 'rgba(255,140,50,.2)'); g.addColorStop(1, 'rgba(255,110,30,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    [['mercurio', 0.17, 2, 0.5], ['venus', 0.25, 3.4, -0.62], ['terra', 0.345, 3.8, 0.42], ['marte', 0.43, 2.8, -0.3], ['jupiter', 0.585, 11, 0.2], ['saturno', 0.75, 9, -0.34], ['urano', 0.87, 5.4, 0.3], ['neptuno', 0.965, 5.2, -0.12]].forEach(([id, x, q, a]) => {
      const R0 = x * w - sx, e = 0.4; c.strokeStyle = 'rgba(200,220,245,.2)'; c.lineWidth = 1; c.beginPath(); c.ellipse(sx, sy, R0, R0 * e, 0, -1.6, 1.6); c.stroke();
      const px = sx + Math.cos(a) * R0, py = sy + Math.sin(a) * R0 * e, col = BODY_COLOR[id] || [0.6, 0.6, 0.6];
      const ring = f => { if (id !== 'saturno') return; c.strokeStyle = 'rgba(226,204,160,.75)'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(px, py, q * 1.85, q * 0.55, -0.32, f ? 0 : Math.PI, f ? Math.PI : 2 * Math.PI); c.stroke(); };
      ring(false); ball(px, py, q, col, sx, sy); ring(true);
    });
  } else {
    const cx = w * 0.5, cy = h * 0.5, A = w * 0.4, tl = -0.16, e = 0.36, P = (x, y) => [cx + x * Math.cos(tl) - y * e * Math.sin(tl), cy + x * Math.sin(tl) + y * e * Math.cos(tl)];
    const glow = (x, y, q, col) => { const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, 2 * q, 2 * q); };
    for (let i = 0; i < 5200; i++) {
      const arm = i % 2 * Math.PI, u = r() ** 0.8, q = 0.1 + 0.9 * u, a = arm + Math.log(q / 0.1) * 2.5 + gs() * (r() < 0.3 ? 0.7 : 0.17), y = r() < 0.55;
      const [x, z] = P(Math.cos(a) * q * A, Math.sin(a) * q * A), f = (1 - u ** 3 * 0.75);
      c.fillStyle = r() < 0.02 ? `rgba(255,110,150,${0.8 * f})` : y ? `rgba(130,180,255,${0.36 * f})` : `rgba(255,225,190,${0.3 * f})`; const m = 0.5 + r() * 0.75; c.fillRect(x, z, m, m);
    }
    c.save(); c.translate(cx, cy); c.rotate(tl); c.scale(1, 0.55); c.translate(-cx, -cy); glow(cx, cy, w * 0.17, 'rgba(255,206,130,.9)'); glow(cx, cy, w * 0.34, 'rgba(150,150,230,.28)'); c.restore();
    c.globalCompositeOperation = 'source-over';
    (PACK.faces || []).forEach(([id, x, y, q]) => ball(x * w, y * h, q, BODY_COLOR[id] || [0.6, 0.6, 0.6], cx, cy));
  }
}
function renderPacks() {
  const now = packHere();
  $('packList').innerHTML = PACKS.map(k => {
    const p = packOf(k), q = packAt(k), on = k === now, seen = p.ids.filter(id => S.visited.includes(id)).length, been = seen > 0 || on;
    const at = q.trip ? (on ? 'On the way to ' : 'Your trip to ') + nm(q.trip.to) + (on ? '' : ' waits at ' + Math.floor(clamp(q.run / q.trip.dur, 0, 1) * 100) + '%')
      : on ? 'You are at ' + nm(q.loc) : been ? 'You left it at ' + nm(q.loc) : 'You come in at ' + nm(q.loc);
    return `<div class="pk${on ? ' on' : ''}"><canvas aria-hidden="true"></canvas><div class="pkt"><h3>${esc(p.name)}</h3><span class="pkn">${seen} / ${p.ids.length} worlds</span></div>
      <p>${esc(p.about)}</p><div class="pkb"><span>${esc(at)}</span>${on ? '' : `<button class="btn" data-k="${k}">Go there</button>`}</div></div>`;
  }).join('');
  $('packList').querySelectorAll('canvas').forEach((cv, i) => packArt(cv, PACKS[i]));
  $('packList').querySelectorAll('.btn').forEach(b => b.onclick = () => goPack(b.dataset.k));
}
$('bPacks').hidden = !PACK;
$('bPacks').onclick = viaMenu(() => toggleSheet('sheetPacks', renderPacks));

// ----- radio: stations from the ship's own library (the dial shows only when there are two or more) -----
const fmtT = x => Math.floor(x / 60) + ':' + pad2(Math.floor(x % 60));
const DIAL = STATIONS.map((_, i) => STATIONS.length < 2 ? 150 : 80 + i * 140 / (STATIONS.length - 1));
function dialSVG() {
  let tk = '';
  for (let x = 10; x <= 290; x += 7) tk += `<path d="M${x} 20v${DIAL.some(d => Math.abs(d - x) < 4) ? 14 : 6}"/>`;
  const lab = STATIONS.map((st, i) => `<text x="${DIAL[i]}" y="48" text-anchor="middle">${pad2(i + 1)}</text><text class="nm" x="${DIAL[i]}" y="60" text-anchor="middle">${esc(st.name.split(' ')[0].toUpperCase())}</text>`).join('');
  return `<svg viewBox="0 0 300 64" aria-hidden="true"><path class="base" d="M6 20H294"/><g class="tk">${tk}</g>${lab}<g id="needle"><path d="M0 8V40"/><circle cx="0" cy="8" r="3.4"/></g></svg>`;
}
$('dial').innerHTML = dialSVG();
$('dial').hidden = STATIONS.length < 2; $('dial').setAttribute('aria-valuemax', STATIONS.length);
$('rNote').textContent = STATIONS.length < 2 ? 'Pieces stored in the ship\'s computer, so they play anywhere in space.' : (['', 'One', 'Two', 'Three', 'Four'][STATIONS.length] || STATIONS.length) + ' stations stored in the ship\'s computer, so they play anywhere in space. Drag the needle to tune.';
function setNeedle(x) { $('needle').style.transform = `translateX(${x}px)`; }
// tune by choice: turning to a station or a track means you want to hear it
function listen(st, k) {
  radioTune(st, k);
  if (!S.music) { S.music = true; applySound(); }
  sfx.tap();
}
function renderRadio() {
  const info = radioInfo(), st = info.st;
  setNeedle(DIAL[st]);
  $('dial').setAttribute('aria-valuenow', st + 1); $('dial').setAttribute('aria-valuetext', STATIONS[st].name);
  const now = (k, t, by) => `<div class="now"><span class="k2">${S.music ? 'Now playing' : 'Paused'}</span><b>${esc(t)}</b><span class="by">${esc(by)}</span>` +
    (info.dur !== Infinity ? '<div class="rp"><u id="rpBar"></u></div><div class="rt"><span id="rpPos"></span><span id="rpDur"></span></div>' : '') +
    (info.fact ? `<p class="fact">${esc(info.fact)}</p>` : '') + '</div>';
  const html = STATIONS.map((x, i) => {
    const on = i === st;
    let body = '';
    if (on) {
      body = `<p class="about">${esc(x.about)}</p>` + now(info.k, info.t, info.by);
      body += '<ol class="tl">' + x.tracks.map((tr, k) => `<li><button data-trk="${k}" class="${k === info.k ? 'cur' : ''}"><em>${pad2(k + 1)}</em><span>${esc(tr.t)}<small>${esc(tr.by + (tr.y ? ', ' + tr.y : ''))}</small></span><i>${fmtT(tr.dur)}</i></button></li>`).join('') + '</ol>';
    }
    return `<div class="stn${on ? ' on' : ''}"><button class="sh" data-tune="${i}" aria-pressed="${on}"><span class="no">${pad2(i + 1)}</span><span class="sn"><b>${esc(x.name)}</b><i>${esc(x.gen)}</i></span></button>${body}</div>`;
  }).join('');
  setHTML($('stations'), html);
  const play = $('rPlay');
  play.classList.toggle('paused', !S.music); play.setAttribute('aria-label', S.music ? 'Pause' : 'Play');
  radioProgress(info);
}
function radioProgress(info) {
  info = info || radioInfo();
  if (!$('rpBar') || info.dur === Infinity) return;
  $('rpBar').style.width = clamp(info.pos / info.dur, 0, 1) * 100 + '%';
  setTx('rpPos', fmtT(info.pos)); setTx('rpDur', fmtT(info.dur));
}
// the little line at the top while travelling, with what is playing
function radioTick() {
  const info = radioInfo(), np = $('np');
  np.classList.toggle('live', !!S.music && S.started);
  setTx('npS', STATIONS[info.st].name); setTx('npT', info.t);
  if (!$('sheetRadio').hidden) { if (!$('stations').querySelector('.stn.on .now') || $('stations')._k !== info.st + '|' + info.k + '|' + info.t + '|' + S.music) renderRadioKeyed(); else radioProgress(info); }
}
function renderRadioKeyed() { const i = radioInfo(); $('stations')._k = i.st + '|' + i.k + '|' + i.t + '|' + S.music; renderRadio(); }
onRadio(() => { S.radio = radioState(); save(); radioTick(); });
$('bRadio').onclick = () => { menu(false); toggleSheet('sheetRadio', renderRadioKeyed); };
$('np').onclick = e => { e.stopPropagation(); if ($('sheetRadio').hidden) toggleSheet('sheetRadio', renderRadioKeyed); };
$('stations').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tune != null) { const i = +b.dataset.tune; if (i !== radioInfo().st) listen(i); else if (!S.music) listen(i); }
  else if (b.dataset.trk != null) listen(radioInfo().st, +b.dataset.trk);
};
$('rPlay').onclick = () => { S.music = !S.music; applySound(); renderRadioKeyed(); save(); sfx.tap(); };
$('rPrev').onclick = () => { radioSkip(-1); if (!S.music) { S.music = true; applySound(); } sfx.tap(); };
$('rNext').onclick = () => { radioSkip(1); if (!S.music) { S.music = true; applySound(); } sfx.tap(); };
$('rVol').oninput = e => { setVolume(e.target.value / 100); S.radio.vol = e.target.value / 100; };
$('rVol').onchange = () => save();
// the dial: drag or swipe the needle to a station, or use the arrow keys
{
  const d = $('dial'); let drag = null;
  const xOf = e => { const r = d.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width * 300, 20, 280); };
  const nearest = x => DIAL.reduce((b, v, i) => Math.abs(v - x) < Math.abs(DIAL[b] - x) ? i : b, 0);
  d.addEventListener('pointerdown', e => { drag = { x0: e.clientX, moved: false }; d.setPointerCapture(e.pointerId); d.classList.add('drag'); });
  d.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x0) > 4) drag.moved = true; setNeedle(xOf(e)); });
  const up = e => {
    if (!drag) return; drag = null; d.classList.remove('drag');
    const i = nearest(xOf(e));
    setNeedle(DIAL[i]);
    if (i !== radioInfo().st || !S.music) listen(i);
  };
  d.addEventListener('pointerup', up); d.addEventListener('pointercancel', () => { drag = null; d.classList.remove('drag'); setNeedle(DIAL[radioInfo().st]); });
  d.addEventListener('keydown', e => {
    const st = radioInfo().st, k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (k && st + k >= 0 && st + k < STATIONS.length) { e.preventDefault(); listen(st + k); }
  });
}
// ----- settings -----
function applySound() {
  if ((S.sound || S.music) && !audioInit()) return;
  setSfx(S.sound); setMusic(S.music);
}
// 42 min, 3 h 05 min, 120 h
function fPlayed(sec) {
  const m = Math.floor((sec || 0) / 60), h = Math.floor(m / 60);
  return h >= 100 ? nf(h, 0) + ' h' : h ? h + ' h ' + pad2(m % 60) + ' min' : m + ' min';
}
function showPlayed() {
  playShown = Math.floor((S.played || 0) / 60);
  $('playT').textContent = fPlayed(S.played);
  $('playNote').textContent = (S.mission || 1) > 1 || (S.playedAll || 0) - (S.played || 0) > 60
    ? 'This mission. All missions together: ' + fPlayed(S.playedAll) + '.' : 'This mission. Counted while the game is open.';
}
function renderSettings() {
  const sw = (id, on, dis) => { const b = $(id); b.setAttribute('aria-checked', on); b.textContent = on ? 'ON' : 'OFF'; b.disabled = !!dis; };
  { const n = uiName(), box = $('uiPick');
    if (!box.children.length) box.innerHTML = UI_LIST.map(([k, t]) => `<button class="uiopt" role="radio" data-ui="${k}">${t}</button>`).join('');
    for (const b of box.children) b.setAttribute('aria-checked', b.dataset.ui === n);
    $('uiNote').textContent = UI_LIST.find(u => u[0] === n)[2]; }
  sw('swMusic', S.music); sw('swSfx', S.sound); sw('swVibe', S.vibe && canVibe, !canVibe); sw('swTunnel', S.tunnel !== false); sw('swHalo', S.halo !== false);
  { const b = $('swGfx'), lv = gfxLevel(); b.textContent = gfxAuto() ? 'AUTO' : GFX_NAMES[lv].toUpperCase(); $('gfxNote').textContent = (gfxAuto() ? 'Now: ' : '') + GFX_NAMES[lv] + ['. Fastest.', '. Shadows and light from the world ahead.', '. Plus surface detail and shading in the corners.', '. Plus glow from engines and lights.'][lv]; }
  $('vibeNote').textContent = canVibe ? 'Short pulses when you catch an asteroid, upgrade, depart or arrive.' : "This browser doesn't allow vibration (browsers on iPhone and iPad never do).";
  showPlayed(); renderPad();
  $('scrNote').textContent = `${STANDALONE ? 'Home Screen app' : 'In the browser'} · page ${innerWidth} × ${innerHeight} · screen ${screen.width} × ${screen.height}`;
  $('setStats').textContent = `Mission ${pad2(S.mission || 1)} · day ${nf(Math.floor(missionDay()) + 1, 0)} · ${plur(S.visited.length - 1, 'world')} visited · ${plur(S.caught, 'object')} caught.`;
}
$('swMusic').onclick = () => { S.music = !S.music; applySound(); renderSettings(); radioTick(); save(); };
$('swSfx').onclick = () => { S.sound = !S.sound; applySound(); renderSettings(); sfx.tap(); save(); };
$('swVibe').onclick = () => { S.vibe = !S.vibe; renderSettings(); buzz(30); save(); };
$('swTunnel').onclick = () => { S.tunnel = S.tunnel === false; renderSettings(); sfx.tap(); save(); };
$('swHalo').onclick = () => { S.halo = S.halo === false; renderSettings(); sfx.tap(); save(); };
$('uiPick').onclick = e => { const b = e.target.closest('.uiopt'); if (!b || b.dataset.ui === uiName()) return; S.ui = b.dataset.ui; applyUI(); renderSettings(); sfx.tap(); save(); };
// auto, then cinematic down to simple, then auto again
$('swGfx').onclick = () => { const o = ['auto', 3, 2, 1, 0], i = o.indexOf(S.gfx == null ? 'auto' : S.gfx); S.gfx = o[(i + 1) % o.length]; applyGfx(); renderSettings(); sfx.tap(); save(); };
$('bRestart').onclick = () => { closeSheets(); askRestart(); sfx.tap(); };

// ---------- backup code: the whole save as one line of text, to carry a journey to another device ----------
// "SPACEIDLE1." + the save compressed (deflate) in base64url, or "SPACEIDLE0." uncompressed where the browser can't compress.
// The home-screen app on iPhone and iPad keeps its own storage, apart from Safari's: this is also how a journey moves between the two.
const b64u = u8 => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = t => { const r = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u8 = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u8[i] = r.charCodeAt(i); return u8; };
const squeeze = async (u8, st) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(st)).arrayBuffer());
async function backupCode() {
  S.t = Date.now();
  const raw = new TextEncoder().encode(JSON.stringify(S));
  if (typeof CompressionStream === 'function') { try { return 'SPACEIDLE1.' + b64u(await squeeze(raw, new CompressionStream('deflate'))); } catch (e) { } }
  return 'SPACEIDLE0.' + b64u(raw);
}
// the save in a code, or null when it isn't one; 'old' when it is, but this browser can't open it
async function readBackup(txt) {
  const m = String(txt || '').replace(/\s+/g, '').match(/^SPACEIDLE([01])\.([A-Za-z0-9_-]+)$/);
  if (!m) return null;
  try {
    let u8 = unb64u(m[2]);
    if (m[1] === '1') { if (typeof DecompressionStream !== 'function') return 'old'; u8 = await squeeze(u8, new DecompressionStream('deflate')); }
    const c = JSON.parse(new TextDecoder().decode(u8));
    const ok = c && typeof c === 'object' && [1, 2, 3, 4].includes(c.v) && BODIES[c.loc] && (!c.trip || BODIES[c.trip.to]) && c.res && c.lv;
    return ok ? c : null;
  } catch (e) { return null; }
}
function bkShow(mode, text, msg, bad) {
  const box = $('bkBox'), t = $('bkIn');
  box.hidden = false; box.dataset.mode = mode;
  t.value = text; t.readOnly = mode === 'show'; t.placeholder = mode === 'paste' ? 'Paste a backup code here' : '';
  $('bkGo').hidden = mode !== 'paste'; $('bkCancel').textContent = mode === 'show' ? 'Done' : 'Cancel';
  bkMsg(msg, bad);
  if (mode === 'show') { t.focus({ preventScroll: true }); t.select(); } else t.focus();
}
function bkMsg(msg, bad) { const e = $('bkMsg'); e.textContent = msg || ''; e.classList.toggle('bad', !!bad); }
function bkHide() { $('bkBox').hidden = true; $('bkIn').value = ''; bkMsg(''); }
$('bkCopy').onclick = async () => {
  sfx.tap();
  const p = backupCode();
  let ok = false;
  // Safari only lets a page copy while the tap is still fresh: hand the clipboard a promise of the code
  try { if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': p.then(c => new Blob([c], { type: 'text/plain' })) })]); ok = true; } } catch (e) { ok = false; }
  const code = await p;
  if (!ok) { try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { ok = false; } }
  bkShow('show', code, ok ? `Copied: ${nf(code.length, 0)} characters. Keep it in a note or a message to yourself. It holds this journey as it is now.`
    : "This page can't copy by itself here. Select the whole code and copy it.");
};
$('bkLoad').onclick = () => { sfx.tap(); bkShow('paste', '', 'Paste a code you copied from Space Idle, then load it.'); };
$('bkCancel').onclick = () => { sfx.tap(); bkHide(); };
$('bkGo').onclick = async () => {
  const c = await readBackup($('bkIn').value);
  if (!c || c === 'old') { bkMsg(c === 'old' ? "This browser is too old to open this code. Try a newer one." : "That isn't a whole Space Idle backup code. Check that it was copied from start to end.", true); return; }
  const when = new Date(c.t || Date.now()).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  bkHide(); closeSheets();
  ask({ kick: 'Backup code', html: `This code holds ${esc(c.ship || 'a ship')}, ${c.trip ? 'en route to ' + esc(nm(c.trip.to)) : 'orbiting ' + esc(nm(c.loc))}, mission ${pad2(c.mission || 1)}, saved ${esc(when)}. Load it? This journey would be replaced.`,
    yes: 'Load it', danger: true,
    go: () => { resetRun(); boot({ S: c }); syncMods(); $('intro').hidden = false; $('intro').classList.remove('out'); $('ui').classList.add('off');
      cloud.T0 = Date.now(); save(true); } });
};
// the chart: drag turns it, two fingers or the wheel zoom, a tap picks the world under the finger
function mapTurn(dx, dy) { const v = MAP.view; v.az += dx * 0.006; v.el = clamp(v.el + dy * 0.005, 0.06, 1.45); }
function mapZoom(k) { const v = MAP.view, d = MAPV[v.scale]; if (v.goalD) { v.dist = v.goalD; v.goalD = null; } v.dist = clamp(v.dist * k, d.min, d.max * mapK()); }
// a tall, narrow screen needs the camera further back to fit the same chart
const mapK = () => W < H ? 1.9 : 1;
function mapTap(x, y) {
  const id = MAP.pick(x, y); if (!id || !BODIES[id]) return;
  mapSelect(id);
}
// ---------- a game controller ----------
// pad.js reads the sticks and buttons; here is what they do. The left stick marks a rock and jumps from one to the next,
// A (or the cross) sends the beam to it, the right stick looks around, the triggers zoom. In the panels a ring walks from button to button.
const padOn = () => PAD.on();
const say = (touch, pad) => padOn() ? pad.replace(/\{(\w+)\}/g, (m, k) => PAD.names()[k]) : touch;
const aim = { o: null, t: -9, haz: null, want: null, wantT: -9 };
// what the beam could go for right now: rocks within reach, a stone on its way to the ship, a heavy rock already held, a comet
function aimSpots() {
  const from = tipW(tipI), Rg = range(), out = [], see = (x, y) => x > 0 && x < W && y > 0 && y < H;
  for (const o of rocks) {
    if ((o.state !== 'free' && o.state !== 'target') || !(o.z > 0.3) || (o.photo && o.shot) || !see(o.x, o.y)) continue;
    if (!o.haz && vlen(vsub(o.p, from)) > Rg) continue;
    if (tethers.some(q => q.lock === o && q.phase === 'shoot')) continue;
    out.push({ o, x: o.x, y: o.y, r: o.r });
  }
  for (const q of tethers) if (q.phase === 'reel' && q.heavy && q.rock && q.rock.z > 0.3 && see(q.rock.x, q.rock.y)) out.push({ o: q.rock, q, x: q.rock.x, y: q.rock.y, r: q.rock.r });
  if (comet) { const c = proj(comet.p); if (c[2] > 0.3 && see(c[0], c[1])) out.push({ o: comet, comet: 1, x: c[0], y: c[1], r: 16 }); }
  return out;
}
// the mark stays on a rock while the beam can still go for it; then it moves to the next: a stone on a collision course,
// a heavy rock being pulled in, or the rock the beam would reach first
function aimStep() {
  const sp = aimSpots(), hz0 = sp.find(q => q.o.haz);
  if (hz0 && aim.haz !== hz0.o) { aim.haz = hz0.o; if (aim.o !== hz0.o) { aim.o = hz0.o; aim.t = t; } }
  if (aim.want) { const q = sp.find(q => q.o === aim.want); if (q) { aim.o = q.o; aim.t = t; aim.want = null; } else if (t - aim.wantT > 3) aim.want = null; }
  let cur = sp.find(q => q.o === aim.o);
  if (!cur && sp.length) {
    const from = tipW(tipI), v = hSpeed(), late = q => q.o.haz ? -2 : q.q ? -1 : q.comet ? 1e6 : (intercept(q.o, from, v) || { t: 1e5 }).t;
    cur = sp.map(q => [q, late(q)]).sort((a, b) => a[1] - b[1])[0][0]; aim.t = t;
  }
  aim.o = cur ? cur.o : null;
  return cur || null;
}
// the next one in the direction of the stick; with none on screen that way, the camera turns to a mark at the edge
const toward = (list, x0, y0, dx, dy) => { let best = null, bs = 1e9; for (const q of list) { const x = q.x - x0, y = q.y - y0, d = Math.hypot(x, y); if (d < 6) continue; const c = (x * dx + y * dy) / d; if (c < 0.45) continue; const s = d * (1 + 3 * (1 - c)); if (s < bs) { bs = s; best = q; } } return best; };
function aimMove(dx, dy, again) {
  const cur = aimStep(), x0 = cur ? cur.x : CV.cx, y0 = cur ? cur.y : CV.cy;
  const n = toward(aimSpots().filter(q => q.o !== aim.o), x0, y0, dx, dy);
  if (n) { aim.o = n.o; aim.t = t; aim.want = null; sfx.tap(); return; }
  if (again) return;
  const m = toward(edgeMarks, CV.cx, CV.cy, dx, dy); if (!m) return;
  lookToward(m.p, m.dir); sfx.tap(); aim.want = m.p ? rocks.find(o => o.p === m.p) || (comet && comet.p === m.p ? comet : null) : null; aim.wantT = t;
}
function aimFire() {
  const q = aimStep();
  if (!q) { const m = edgeMarks[0]; if (m) { lookToward(m.p, m.dir); sfx.tap(); } else fireBest(); return; }
  if (q.q) { if (t - aim.t > 0.35) pull(q.q); return; }   // the mark has just moved to a heavy rock: a quick press meant for the last one doesn't tug it
  S.hints.padN = (S.hints.padN || 0) + 1;
  if (q.comet) catchComet(); else aimAt(q.o, q.o.x, q.o.y);
}
function drawAim(ctx, a) {
  if (!padOn() || hudOff || !S.started || PAD.layer() !== 'fly') return;
  const q = aimStep(); if (!q) return;
  const k = 1 - Math.pow(1 - clamp((t - aim.t) / 0.22, 0, 1), 3), s = Math.max(17, q.r * 1.55) * (1.7 - 0.7 * k) + Math.sin(t * 5);
  ctx.globalAlpha = (0.4 + 0.6 * k) * a; F.brackets(q.x - s, q.y - s, q.x + s, q.y + s, Math.max(8, s * 0.42), q.o.haz ? F.VERM : F.OCHRE, 2.6);
  // which button, until you know it
  if ((S.hints.padN || 0) < 6 || q.q) { ctx.font = SPOT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = q.o.haz ? F.VERM : F.OCHRE; ctx.fillText(PAD.names().a, q.x, q.y + s + (q.q ? 30 : 17)); ctx.textAlign = 'left'; }
  ctx.globalAlpha = 1;
}
// the right stick, in radians a second. Outside, the camera circles the ship; in the cockpit the head turns
function padLook(x, y, dt) {
  if (ck.on && !hang.open) { const k = dt * CV.f / Math.max(1, ck.zoom); orbitBy(-x * 1.7 * k, -y * 1.2 * k); }
  else orbitBy(x * 2.1 * dt / 0.0065, y * 1.4 * dt / 0.0065);
}
const viewLook = (x, y, dt) => { const k = 1.9 * dt / Math.max(1, Math.sqrt(view.zoom)); view.touch = t; view.yaw -= x * k; view.pitch = clamp(view.pitch + y * k * 0.8, -1.45, 1.45); };
function padMenu() { if (hudOff) setHud(false); closeHangar(); menu(); sfx.tap(); }
function padMap() { if (hudOff) setHud(false); menu(false); $('bMap').click(); }
const press = id => () => $(id).click(), up = id => !$(id).hidden;
// what is on top, and what the controller does there. 'fly' is the game itself; null while something is moving
function padLayer() {
  if (hop || !R) return null;
  if (up('confirm')) return { id: 'confirm', roots: [$('confirm')], first: '#cfNo', back: press('cfNo') };
  if (up('away')) return { id: 'away', sudden: 1, roots: [$('away')], back: press('awOk') };
  if (up('setup')) return { id: 'setup', roots: [$('setup')], first: '#bLaunch', pane: () => $('setup') };
  if (up('intro')) return $('intro').classList.contains('out') ? null : { id: 'intro', roots: [$('intro')], first: '#iGo', menu: press('iGo') };
  if (up('viewer')) return vt.dir < 0 ? null : { id: 'viewer', look: viewLook, zoom: f => zoomBy(1 / f), back: closeViewer, centre: press('vReset'), hide: () => setHud(!hudOff) };
  if (up('cat')) return { id: 'cat', roots: [$('cat')], first: ['.tile.on', '.spec.on', '.allg .on', '.wrow.on'], back: closeCat, tabs: () => [...document.querySelectorAll('.ctabs button')], look: cat.tab === 'worlds' && view.mode === 'cat' ? viewLook : null, pane: () => $('catDet') };
  if (up('rare')) return { id: 'rare', sudden: 1, roots: [$('rare')], first: '#rGo', back: press('rGo'), pane: () => $('rare') };
  if (up('card')) return { id: 'card', sudden: 1, roots: [$('card')], first: '#cGo', back: press('cGo'), pane: () => $('card') };
  if (hang.open) return { id: 'ship', roots: [$('hPanel')], first: hang.tab === 'sys' ? ['#sGo', '.s-sys.on'] : hang.tab === 'mods' ? '.m-buy:not(:disabled)' : '.p-dot[aria-pressed=true]', back: press('hClose'), menu: padMenu, look: padLook, zoom: zoomCam,
    centre: () => { hang.daz = hang.del = 0; hang.dk = 1; }, tabs: () => [$('tSys'), $('tMods'), $('tPaint')] };
  if (up('menu')) return { id: 'menu', roots: [$('menu')], back: () => { menu(false); sfx.tap(); }, menu: padMenu, map: padMap };
  if (up('sheetMap')) return { id: 'map', roots: [$('sheetMap'), ...(MAP ? [$('mapBar')] : [])], fresh: 1, first: ['#mapList .opt', '#mapList .mchip'], back: () => { closeSheets(); sfx.tap(); }, map: padMap, menu: padMenu, pane: () => $('mapList').scrollHeight > $('mapList').clientHeight + 2 ? $('mapList') : $('sheetMap'),
    ...(MAP ? { look: (x, y, dt) => mapTurn(x * 260 * dt, y * 230 * dt), zoom: mapZoom, centre: () => mapFocus(sel || mapHere()), tabs: () => [...document.querySelectorAll('#mapBar button[data-s]')],
      pick: (dx, dy) => { const l = MAP.spots().filter(q => BODIES[q.id]), c = l.find(q => q.id === (sel || mapHere())), n = toward(l.filter(q => q !== c), c ? c.x : W * 0.33, c ? c.y : H / 2, dx, dy); if (n) mapSelect(n.id); } } : {}) };
  const id = SHEETS.find(up);
  if (id) return { id, roots: [$(id)], first: id === 'sheetRadio' ? '#rPlay' : null, back: () => { closeSheets(); sfx.tap(); }, menu: padMenu, map: padMap, pane: () => $(id), side: id === 'sheetRadio' ? d => $(d > 0 ? 'rNext' : 'rPrev').click() : null };
  if (!S.started || !ship) return null;
  return { id: 'fly', fly: 1, look: padLook, zoom: zoomCam, pick: aimMove, fire: aimFire, map: padMap, menu: padMenu, hide: () => setHud(!hudOff), cockpit: () => setCockpit(!ck.on),
    centre: () => (ck.on ? recentre() : recentre(false, true)), back: () => { if (hudOff) setHud(false); else if (ck.on) setCockpit(false); } };
}
// playing without touching the screen: keep it from going dark while the pad is in use, where the browser allows it
let awake = null, awakeT = -1e9, padT = -1e9, soundT = 0;
function padUsed() {
  const now = performance.now(); padT = now; lastAct = t;
  if (!awake && navigator.wakeLock && now - awakeT > 20000) { awakeT = now; navigator.wakeLock.request('screen').then(l => { awake = l; l.addEventListener('release', () => { awake = null; }); }, () => { }); }
  if (!S.started || PAD.layer() !== 'fly' || !$('hint').hidden) return;
  if (!S.hints.pad) { S.hints.pad = 1; hint(say('', 'Controller: the left stick marks a rock, {a} pulls it in, {x} is the map and {menu} the menu. Every button is listed in Settings.'), 10000); }
  // browsers start sound only after a touch
  else if (!soundT && (S.sound || S.music) && !audioOn()) { soundT = 1; hint('Touch the screen once to turn the sound on.', 8000); }
}
setInterval(() => { if (awake && performance.now() - padT > 300000) awake.release(); }, 30000);
addEventListener('pointerup', () => { if (S.started) audioWake(); }, true);
const PAD = createPad({ layer: padLayer, used: padUsed, no: () => sfx.tap(), link: (more, name) => { if (S && S.started) toast(more ? name + ' connected' : 'Controller disconnected', !more); if (up('sheetSet')) renderPad(); } });
// the row in Settings: what is connected, and what every button does
function renderPad() {
  const n = PAD.names(), c = PAD.count();
  $('padNote').textContent = !PAD.allowed() ? 'This page is not allowed to read controllers.' : c ? 'Connected: ' + PAD.name() + '.' : 'None connected. Pair one in the Bluetooth settings, then press any of its buttons.';
  setHTML($('padKeys'), [['Left stick', 'Mark a rock; choose a world on the map'], [n.a, 'Send the beam, or press the button in the ring'], ['Right stick', 'Look around; press it to look ahead again'], [n.l2 + ' ' + n.r2 + ', or up and down', 'Zoom'],
    [n.x, 'Map'], [n.y, 'Cockpit'], [n.b, 'Close, or go back'], ['Direction buttons', 'Move the ring'], [n.l1 + ' ' + n.r1, 'Change tab, or track on the radio'], [n.menu, 'Menu'], [n.view, 'Hide or show the interface']]
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(''));
}
// a touch that moves less than 8 px is a tap; more, and it turns the camera. Two fingers zoom.
const ptrs = new Map(); let gest = null;
const mapOn = () => MAP && !$('sheetMap').hidden;
glc.addEventListener('pointerdown', e => {
  if (!mapOn() && !sheetsShut()) { closeSheets(); return; }
  try { glc.setPointerCapture(e.pointerId); } catch (er) { }
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 1) gest = { mode: 'tap', x0: e.clientX, y0: e.clientY };
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gest = { mode: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; }
  cam3.idle = 0;
});
glc.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p || !gest) return;
  const x = e.clientX, y = e.clientY;
  ptrs.set(e.pointerId, [x, y]);
  const zoom = mapOn() ? mapZoom : zoomCam, turn = mapOn() ? mapTurn : orbitBy;
  if (gest.mode === 'pinch' && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gest.d > 0 && d > 0) zoom(gest.d / d); gest.d = d; return; }
  if (gest.mode === 'tap' && Math.hypot(x - gest.x0, y - gest.y0) > 8) { gest.mode = 'orbit'; turn(x - gest.x0, y - gest.y0); return; }
  if (gest.mode === 'orbit') turn(x - p[0], y - p[1]);
});
const ptrUp = e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (gest && gest.mode === 'tap' && e.type === 'pointerup' && !ptrs.size) {
    if (mapOn()) mapTap(e.clientX, e.clientY);
    else if (hang.open) { if (hang.z >= 1) hangarTap(e.clientX, e.clientY); }
    else onTap(e.clientX, e.clientY);
  }
  if (!ptrs.size) gest = null; else if (gest && gest.mode === 'pinch') gest = { mode: 'none' };
};
glc.addEventListener('pointerup', ptrUp); glc.addEventListener('pointercancel', ptrUp);
// a mouse wheel zooms; a trackpad pinch (ctrl + wheel) zooms; a two-finger trackpad swipe turns the camera
glc.addEventListener('wheel', e => {
  e.preventDefault();
  if (!S.started && $('setup').hidden) return;
  const pad = !e.ctrlKey && (Math.abs(e.deltaX) > 0.5 || (e.deltaMode === 0 && e.deltaY % 1 !== 0 && Math.abs(e.deltaY) < 50));
  if (pad) (mapOn() ? mapTurn : orbitBy)(-e.deltaX, -e.deltaY);
  else (mapOn() ? mapZoom : zoomCam)(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
}, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input,textarea,button,select'))) return;
  if (!S.started || !$('setup').hidden || modal()) return;
  if (e.key === 'r' || e.key === 'R') { recentre(); cam3.idle = 0; }
  else if (e.key === ' ') { e.preventDefault(); fireBest(); }
});
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('viewer').hidden) closeViewer(); else if (!$('cat').hidden) closeCat(); closeSheets(); closeHangar(); $('confirm').hidden = true; } });
addEventListener('resize', resize);
// the size can settle a moment after launch or after turning the device: look again
addEventListener('orientationchange', () => setTimeout(refit, 350));
window.visualViewport?.addEventListener('resize', refit);
for (const ms of [300, 1200, 3000]) setTimeout(refit, ms);
// out of sight, or in a window too small for the game: save and rest; the time away counts as usual
const nap = () => { if (document.hidden || !BIG.matches) { save(true); setPaused(true); } else { last = performance.now(); offline(); setPaused(false); } };
document.addEventListener('visibilitychange', nap);
BIG.addEventListener('change', nap);
addEventListener('pagehide', save);
// any touch counts as playing (comets only come while you are)
addEventListener('pointerdown', () => { lastAct = t; }, true);
document.fonts?.ready?.then(() => { if (ship) applyShip(true); if (hang.open) layoutHangar(); });

// ----- offline progress (automatic capture) -----
function offline() {
  const away = (Date.now() - S.t) / 1000;
  const g = grabLv();
  if (!S.started || away < 60) { S.t = Date.now(); return; }
  const secs = Math.min(away, 8 * 3600);
  // the modules never stop: up to eight hours of their work
  const made = prodBase() * legMult() * bon.metal * secs;
  if (made > 0) { addRes({ ice: 0, metal: made, rare: 0 }); showAway(secs, made); }
  if (!g.auto) { S.t = Date.now(); save(); return; }
  const reg = region();
  const n = Math.floor(secs / g.auto * 0.6 * Math.min(1, REGIONS[reg].rate * 2));
  const tot = { ice: 0, metal: 0, rare: 0 };
  for (let i = 0; i < n; i++) {
    const type = pick(REGIONS[reg].mix), info = ROCKS[type];
    const d = type === 'M' ? 2.2 + 3.3 * Math.pow(rnd(), 1.8) : 2.5 + 7.5 * Math.pow(rnd(), 1.8);
    const mass = type === 'debris' ? 0.5 + rnd() * 3.5 : 4 / 3 * Math.PI * Math.pow(d / 2, 3) * info.d;
    const y = yieldOf({ type, mass }); tot.ice += y.ice; tot.metal += y.metal; tot.rare += y.rare;
    S.tc[type] = (S.tc[type] || 0) + 1; S.seen[type] = 1;
  }
  addRes(tot); S.caught += n; S.t = Date.now();
  if (n > 0) { if (made > 0) awayExtra(n, tot); else toast(`While you were away: ${n} automatic captures · +${fT(tot.ice)} ice · +${fT(tot.metal)} metal · +${fKg(tot.rare)} rare metals`); }
  save();
}
// a note on what the machines made while you were away
function showAway(secs, made) {
  $('awT').textContent = fWait(secs * 1000); $('awM').textContent = '+' + fT(made);
  $('awX').textContent = ''; if (hudOff) heldUp.away = true; else $('away').hidden = false;
}
function awayExtra(n, tot) { $('awX').textContent = plur(n, 'automatic capture') + ' · +' + fT(tot.metal) + ' · +' + fT(tot.ice) + ' ice'; }
$('awOk').onclick = () => { $('away').hidden = true; sfx.tap(); };

// ----- intro -----
function introProgress() {
  if ($('intro').hidden) return;
  const p = R ? R.progress() : 1;
  const need = [S.loc]; if (parentOf(S.loc)) need.push(parentOf(S.loc));
  const ready = !R || (R.skyReady() && need.every(id => !LOOK[id] || R.ready(id)));
  $('iLoad').textContent = ready ? (cloud.done ? '' : 'Looking for your save…') : 'Generating planets… ' + Math.round(p * 100) + '%';
  $('iGo').disabled = !ready || !cloud.done;
}
$('iGo').onclick = () => {
  applySound(); sfx.tap();
  if (!S.named) { $('intro').classList.add('out'); setTimeout(() => showSetup(false), 350); return; }
  go(false);
};
function go(launch) {
  fx.come = t;
  S.started = true;
  $('intro').classList.add('out'); $('ui').classList.remove('off');
  setTimeout(() => ($('intro').hidden = true), 900);
  if (!S.msg.sent.m0) queueFor('start', 1);
  if (S.loc === 'terra' && !S.trip && S.visited.length === 1) hint('Open the map and set off for the Moon.');
  else if (S.trip && !S.hints.tap) hint(say('Tap an asteroid: the beam locks on and pulls it in. Drag to look around the ship.', 'The left stick marks an asteroid and {a} pulls it in. The right stick looks around the ship.'));
  if (launch) play('depart', true);
  updateHUD(true); save();
}

function start(d) {
  boot(d); cloudInit();
  requestAnimationFrame(t0 => { last = t0; requestAnimationFrame(frame); });
}
function boot(d) {
  $('away').hidden = true;
  S = load(d); cloud.T0 = Math.max(cloud.T0, S.t || 0); calcBonus(); applyGfx(); applyUI();
  if (S.named) S.model = SHIP_ID;   // the Wren, Petrel, Skua and Tern were retired: everyone flies the Lark
  radioLoad(S.radio); $('rVol').value = Math.round((S.radio.vol ?? 0.8) * 100);
  const returning = S.started && S.named;
  S.started = false;
  resize();
  applyShip(); recentre(true, true); camStep(0);
  if (!R) { $('iLoad').textContent = "This browser doesn't support WebGL, so the planets can't be drawn."; }
  prefetch();
  if (returning) {
    $('iGo').textContent = 'Continue';
    $('iSub').textContent = `${S.ship} · ${S.trip ? 'en route to ' + nm(S.trip.to) : 'orbiting ' + nm(S.loc)} · day ${nf(Math.floor(missionDay()) + 1, 0)}.`;
    S.started = true; offline(); S.started = false;
  }
  updateHUD(true);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
