// Renderizador WebGL: céu, estrelas, Sol e corpos com mapas procedimentais gerados na GPU.
import { VS_QUAD, PACK_FS, NOISE, GEN_COMMON, GEN_MAIN, BODY_GLSL, SKY_LIB, SKY_FS, SKY_DRAW_FS, STAR_VS, STAR_FS, SUN_FS, BODY_FS, PRINT_FS, REL_GLSL, DEEP_FS, BRIGHT_FS, BLUR_FS, TRAIL_VS, TRAIL_FS, WARP_VS, WARP_FS } from './shaders.js';
import { HOLE_FS, HOLE_MIX_FS, HOLE_FS2, HOLE_MIX_FS2 } from './hole.js';
import { EARTH_MASK } from './earthmask.js';
import { brightStars, N_BRIGHT, EXTRA, skyOfGal } from './catalog.js';

// Aparência de cada corpo no ecrã
export const LOOK = {
  terra:    { atm: [0.3, 0.58, 1.0], atmStr: 1.35, atmTh: 0.026, mode: 0, bump: 0.6, aux: 1, seed: [1.3, 7.1, 2.2] },
  lua:      { mode: 1, bump: 2.6, seed: [4.1, 2.3, 9.9] },
  venus:    { atm: [1.0, 0.9, 0.72], atmStr: 0.95, atmTh: 0.045, mode: 0, limb: 0.35, seed: [2.2, 5.5, 1.1] },
  marte:    { atm: [0.95, 0.62, 0.48], atmStr: 0.35, atmTh: 0.028, mode: 0, bump: 1.2, seed: [8.8, 1.4, 3.3] },
  mercurio: { mode: 1, bump: 2.6, seed: [3.7, 3.7, 6.1] },
  ceres:    { mode: 1, bump: 2.2, seed: [5.2, 8.4, 4.4] },
  jupiter:  { atm: [0.95, 0.87, 0.74], atmStr: 0.35, atmTh: 0.02, mode: 2, limb: 0.65, seed: [6.6, 2.9, 7.7] },
  io:       { mode: 1, bump: 0.6, seed: [1.9, 9.1, 5.5] },
  europa:   { mode: 1, bump: 0.6, seed: [7.3, 4.6, 2.8] },
  ganimedes:{ mode: 1, bump: 1.4, seed: [9.4, 6.2, 8.1] },
  calisto:  { mode: 1, bump: 2.2, seed: [2.6, 1.8, 9.3] },
  saturno:  { atm: [0.95, 0.87, 0.68], atmStr: 0.3, atmTh: 0.02, mode: 2, limb: 0.55, ring: [1.11, 2.34, 1], seed: [4.9, 5.1, 3.9] },
  tita:     { atm: [0.93, 0.62, 0.3], atmStr: 1.05, atmTh: 0.075, mode: 0, limb: 0.6, haze2: [0.45, 0.62, 0.98], seed: [8.1, 7.4, 1.6] },
  encelado: { mode: 1, bump: 1.2, seed: [3.3, 6.6, 7.2] },
  urano:    { atm: [0.65, 0.92, 0.95], atmStr: 0.7, atmTh: 0.03, mode: 2, limb: 0.55, ring: [1.55, 2.04, 2], seed: [5.8, 3.2, 6.4] },
  miranda:  { mode: 1, bump: 1.8, seed: [6.1, 8.8, 2.1] },
  neptuno:  { atm: [0.45, 0.65, 1.0], atmStr: 0.7, atmTh: 0.03, mode: 2, limb: 0.55, seed: [7.7, 5.9, 4.8] },
  tritao:   { mode: 1, bump: 0.8, seed: [9.9, 2.7, 3.6] },
  plutao:   { atm: [0.42, 0.62, 1.0], atmStr: 0.3, atmTh: 0.06, mode: 1, bump: 1.3, seed: [1.1, 4.4, 8.6] },
  // the Sun: it shines by itself (mode 3); its thin outer air, the corona, glows past the edge
  sol:      { mode: 3, atm: [1.0, 0.45, 0.12], atmStr: 1, atmTh: 1.4, seed: [2.9, 6.7, 4.3] },
  // Volume II: artist's impressions
  proxb:    { lock: 1, atm: [0.75, 0.7, 0.66], atmStr: 0.45, atmTh: 0.035, mode: 0, bump: 0.7, seed: [2.4, 6.3, 1.7] },
  barnb:    { mode: 1, bump: 2.0, seed: [5.6, 1.2, 8.3] },
  epserib:  { atm: [0.85, 0.8, 0.7], atmStr: 0.3, atmTh: 0.02, mode: 2, limb: 0.6, seed: [3.1, 8.2, 5.4] },
  tauf:     { atm: [0.55, 0.72, 1.0], atmStr: 0.8, atmTh: 0.05, mode: 0, bump: 0.5, seed: [7.2, 3.3, 9.1] },
  trap1e:   { lock: 1, atm: [0.5, 0.68, 1.0], atmStr: 0.6, atmTh: 0.04, mode: 0, bump: 0.5, seed: [1.6, 9.4, 4.2] }
};
// worlds that probes have mapped: their real surfaces (maps/, see maps/CREDITS.md). z: how strongly the height map
// shades the ground (0: the shadows are already in the picture). The others are painted by the shaders
export const MAPS = {   // k: exposure, so the brightest worlds keep their detail
  terra: { z: 0.55, k: 1.04 }, lua: { z: 0.9, k: 1.02 }, marte: { z: 0.9, k: 1 }, mercurio: { z: 1.1, k: 0.92 }, ceres: { z: 1.2, k: 1.2 },
  io: { z: 0, k: 0.86 }, europa: { z: 0, k: 0.84 }, ganimedes: { z: 0, k: 0.95 }, calisto: { z: 0, k: 1.05 }, encelado: { z: 0, k: 0.82 }, tritao: { z: 0, k: 0.86 }, plutao: { z: 0, k: 0.9 },
  // these are clouds, which no map can hold: painted from measured colours and winds, then stirred by them
  venus: { z: 0, k: 0.78 }, jupiter: { z: 0, k: 0.88 }, saturno: { z: 0, k: 0.9 }, urano: { z: 0, k: 0.78 }, neptuno: { z: 0, k: 0.82 }
};
const HAS_Z = { terra: 1, lua: 1, marte: 1, mercurio: 1, ceres: 1 };
// a picture's pixels, decoded off the main thread where the browser can
async function picture(url) {
  const ac = self.AbortController ? new AbortController() : null, to = ac && setTimeout(() => ac.abort(), 30000);
  try {
    const r = await fetch(url, ac ? { signal: ac.signal } : undefined); if (!r.ok) throw new Error(url + ' ' + r.status);
    const b = await r.blob();
    if (self.createImageBitmap) { try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) {} }
    const im = new Image(), u = URL.createObjectURL(b); im.src = u; await im.decode(); setTimeout(() => URL.revokeObjectURL(u), 5000); return im;
  } finally { clearTimeout(to); }
}
const NIGHT = [1, 0.72, 0.38, 0], CLOUD = [0.955, 0.965, 0.98];   // city lights and clouds, unless a world has its own
export const BODY_COLOR = {
  terra: [0.2, 0.35, 0.6], lua: [0.55, 0.55, 0.55], venus: [0.9, 0.85, 0.7], marte: [0.75, 0.45, 0.3], mercurio: [0.55, 0.52, 0.5],
  ceres: [0.3, 0.3, 0.3], jupiter: [0.8, 0.7, 0.55], io: [0.85, 0.75, 0.4], europa: [0.8, 0.75, 0.65], ganimedes: [0.5, 0.47, 0.42],
  calisto: [0.3, 0.27, 0.24], saturno: [0.85, 0.76, 0.58], tita: [0.85, 0.6, 0.28], encelado: [0.95, 0.95, 0.96], urano: [0.65, 0.85, 0.88],
  miranda: [0.6, 0.6, 0.6], neptuno: [0.38, 0.56, 0.84], tritao: [0.8, 0.75, 0.7], plutao: [0.78, 0.65, 0.52], sol: [1, 0.5, 0.14],
  proxb: [0.55, 0.5, 0.5], barnb: [0.35, 0.3, 0.28], epserib: [0.75, 0.68, 0.58], tauf: [0.75, 0.8, 0.85], trap1e: [0.35, 0.45, 0.55],
  sgra: [1, 0.7, 0.38]   // the glow of the gas round the black hole
};

// ---------- matrizes 3x3 (linha-maior) ----------
const mul = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mv = (A, v) => [0, 1, 2].map(i => A[i][0] * v[0] + A[i][1] * v[1] + A[i][2] * v[2]);
const tr = A => [0, 1, 2].map(i => [A[0][i], A[1][i], A[2][i]]);
const Rx = t => { const c = Math.cos(t), s = Math.sin(t); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
const Ry = t => { const c = Math.cos(t), s = Math.sin(t); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
const Rz = t => { const c = Math.cos(t), s = Math.sin(t); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
const colMajor = M => [M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]];
export const M3 = { mul, mv, tr, Rx, Ry, Rz };

function kelvinRGB(k) {
  const t = k / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
  g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -0.0755);
  b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305;
  return [r, g, b].map(x => Math.min(255, Math.max(0, x)) / 255);
}

const HERE = 0.12;
export function createGL(canvas) {
  let gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const PREC = hp && hp.precision > 0 ? 'precision highp float;\n' : 'precision mediump float;\n';
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const TEXW = maxTex >= 2048 ? 2048 : 1024;

  let quad, progs = {}, genProgs = {}, sky = null, stars = null, skies = [], sky2 = null, mask = null, maskReady = false;
  let scene = null, plan = null; // sky layer and planet layer
  const bodies = new Map(); // id -> {tex, aux, w, h, row, done, used}
  const queue = [];
  let lost = false;
  const lodX = gl.getExtension('EXT_shader_texture_lod'); // lets the planets use smaller copies of their maps far away without a seam
  const packs = []; let hdOn = false; const noHD = new Set(), noMap = new Set();
  let mot = { v: [1, 0, 0], b: 0 }; // the ship's motion through the sky, for light-speed effects
  let obs = [0, 0, 0];               // where the ship is among the stars (light-years, on the sky map)
  let here = HERE;
  // looks: the sky and the planets are printed in four-colour process, like space photographs in 1970s books
  let skyM = 1; // sky: 0 the old print inks, 1 four-colour process, 2 finer inks
  let real = 1; // planets: 0 the old print inks, 1 four-colour process, 2 photographic
  // looks: 0 the old print, 1 print with light, 2 long exposure on film, 3 telescope photo (the game default)
  let art = { mode: 0, spk: 0, spkS: 1, bloomK: 0, thr: 0.55, apex: [0, 0], zoom: 0, pivot: [0, 0], spin: 0, wid: 1, t: 0 };
  let bloomA = null, bloomB = null, trails = null, warp = null;
  let lastCam = null; // the camera the stars were last drawn with: the light tunnel's course is found on it

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); console.error(log, src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')); throw new Error(log); }
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    // an #extension line has to come before anything else in the shader
    const ext = fs.startsWith('#extension') ? fs.slice(0, fs.indexOf('\n') + 1) : '';
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, ext + PREC + fs.slice(ext.length)));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
    return { p, u, a: gl.getAttribLocation(p, 'aP') };
  }
  function tex(w, h, wrapS) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS || gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function fboFor(t) {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  }
  function useQuad(pr) {
    gl.useProgram(pr.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(pr.a); gl.vertexAttribPointer(pr.a, 2, gl.FLOAT, false, 0, 0);
  }

  function newSky(prog) {
    const sw = Math.min(2048, maxTex), k = { prog, tex: tex(sw, sw / 2), w: sw, h: sw / 2, row: 0, done: false, stars, trails };
    k.fbo = fboFor(k.tex); return k;
  }
  // which sky is drawn: 0 the real one, 1 a pack's own (sky2: how it is painted and its stars), made when it is first needed
  let skyWant = 0;
  function useSky(n) {
    skyWant = n = n && sky2 ? 1 : 0;
    if (lost || sky === skies[n]) return;
    if (!skies[n]) { buildStars(sky2.stars(kelvinRGB)); skies[n] = newSky(program(VS_QUAD, NOISE + SKY_LIB + sky2.fs)); }
    sky = skies[n]; stars = sky.stars; trails = sky.trails;
  }

  function init() {
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    progs.skyGen = program(VS_QUAD, NOISE + SKY_FS);
    progs.sky = program(VS_QUAD, NOISE + REL_GLSL + SKY_DRAW_FS);
    progs.deep = program(VS_QUAD, NOISE + DEEP_FS);
    progs.sun = program(VS_QUAD, SUN_FS);
    progs.body = program(VS_QUAD, (lodX ? '#extension GL_EXT_shader_texture_lod : enable\n#define TX(t,u) texture2DLodEXT(t,u,vLod)\n' : '#define TX(t,u) texture2D(t,u)\n') + NOISE + BODY_FS);
    progs.pack = program(VS_QUAD, PACK_FS);
    progs.post = program(VS_QUAD, PRINT_FS);
    progs.bright = program(VS_QUAD, BRIGHT_FS); progs.blur = program(VS_QUAD, BLUR_FS);
    { const tp = gl.createProgram(); gl.attachShader(tp, compile(gl.VERTEX_SHADER, TRAIL_VS)); gl.attachShader(tp, compile(gl.FRAGMENT_SHADER, PREC + TRAIL_FS)); gl.linkProgram(tp);
      progs.trail = { p: tp, u: Object.fromEntries(['uRes', 'uC', 'uF', 'uLon', 'uCam', 'uGain', 'uDpr', 'uVel', 'uBeta', 'uObs', 'uHere', 'uZoom', 'uPivot', 'uSpin', 'uSeg', 'uWid'].map(k => [k, gl.getUniformLocation(tp, k)])),
        aPos: gl.getAttribLocation(tp, 'aPos'), aSize: gl.getAttribLocation(tp, 'aSize'), aMag: gl.getAttribLocation(tp, 'aMag'), aCol: gl.getAttribLocation(tp, 'aCol'), aK: gl.getAttribLocation(tp, 'aK') }; }
    { const wp = gl.createProgram(); gl.attachShader(wp, compile(gl.VERTEX_SHADER, WARP_VS)); gl.attachShader(wp, compile(gl.FRAGMENT_SHADER, PREC + WARP_FS)); gl.linkProgram(wp);
      progs.warp = { p: wp, u: Object.fromEntries(['uRes', 'uC', 'uF', 'uCam', 'uVel', 'uK', 'uT', 'uGain', 'uDpr'].map(k => [k, gl.getUniformLocation(wp, k)])),
        aP: gl.getAttribLocation(wp, 'aP'), aK: gl.getAttribLocation(wp, 'aK') }; }
    scene = null; plan = null; warp = null;
    const sp = gl.createProgram();
    gl.attachShader(sp, compile(gl.VERTEX_SHADER, STAR_VS)); gl.attachShader(sp, compile(gl.FRAGMENT_SHADER, PREC + STAR_FS));
    gl.linkProgram(sp);
    progs.star = { p: sp, u: Object.fromEntries(['uRes', 'uC', 'uF', 'uLon', 'uCam', 'uGain', 'uDpr', 'uVel', 'uBeta', 'uObs', 'uHere', 'uSpk', 'uSpkS'].map(k => [k, gl.getUniformLocation(sp, k)])),
      aPos: gl.getAttribLocation(sp, 'aPos'), aSize: gl.getAttribLocation(sp, 'aSize'), aMag: gl.getAttribLocation(sp, 'aMag'), aCol: gl.getAttribLocation(sp, 'aCol') };
    genProgs = {};
    // the sky: 2048x1024, painted a few rows at a time
    skies = []; buildStars(); skies[0] = newSky(progs.skyGen);
    sky = skies[0];
    mask = gl.createTexture(); maskReady = false;
    const img = new Image();
    img.onload = () => {
      if (lost) return;
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      maskReady = true;
    };
    img.src = EARTH_MASK;
  }

  // The stars: the real ones you can see with your own eyes (catalog.js), the Sun among them, then a dust of
  // faint unresolved stars along the Milky Way. Each: position (ly) and the distance its magnitude is given at
  // (0 for the faint ones, which are too far to move), a size and colour given outright (faint ones) or worked out
  // from the magnitude in the shader (real ones), and the magnitude.
  // own: a pack's stars instead, already in that form
  function buildStars(own) {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const data = [];
    const push = (x, y, z, w, size, mag, col) => data.push(x, y, z, w, size, mag, col[0], col[1], col[2]);
    let nTrail = N_BRIGHT, nBase;
    if (own) { for (const q of own.bright) push(...q); nTrail = nBase = data.length / 9; for (const q of own.faint) push(...q); } else {
    const B = brightStars();
    for (let i = 0; i < N_BRIGHT; i++) {
      const o = i * 6, d = B[o + 3];
      push(B[o] * d, B[o + 1] * d, B[o + 2] * d, d, 0, B[o + 4], kelvinRGB(B[o + 5]));
    }
    push(0, 0, 0, 32.616, 0, 4.83, kelvinRGB(5772));        // the Sun: magnitude 4.83 from 10 parsecs
    for (const e of EXTRA) { const v = skyOfGal(e.l, e.b); push(v[0] * e.ly, v[1] * e.ly, v[2] * e.ly, e.ly, 0, e.V, kelvinRGB(e.K)); }
    nBase = data.length / 9;
    const temps = [[3400, 0.28], [4500, 0.26], [5700, 0.2], [6700, 0.12], [9000, 0.09], [15000, 0.05]];
    // faint unresolved stars, crowded along the Milky Way and towards its centre: shown with the finer sky
    for (let i = 0; i < 16000; i++) {
      let l, b;
      if (rnd() < 0.8) {
        l = rnd() < 0.3 ? gauss() * 40 : rnd() * 360 - 180;
        const lt = l / 360, gc = Math.exp(-lt * lt / 0.004);
        b = gauss() * (11.2 + 2.2 * Math.cos((l * 2 + 34) * Math.PI / 180) + 12.6 * gc) * 0.75;
      } else { l = rnd() * 360; b = Math.asin(2 * rnd() - 1) * 180 / Math.PI; }
      const v = skyOfGal(l, b);
      let r = rnd(), T = 5700; for (const [t, wt] of temps) { if (r < wt) { T = t; break; } r -= wt; }
      const m = Math.pow(rnd(), 3);
      push(v[0], v[1], v[2], 0, 1.2 + m * 1.2, 0, kelvinRGB(T).map(x => x * (0.16 + m * 0.7)));
    }
    }
    stars = { buf: gl.createBuffer(), n: data.length / 9, nBase };
    gl.bindBuffer(gl.ARRAY_BUFFER, stars.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    // trails: the brightest 2000 stars, the Sun and the extra nearby stars, each a ribbon of SEG segments
    const SEG = 6, pick = [...Array(nTrail).keys()];
    for (let i = nTrail; i < nBase; i++) pick.push(i);
    const tv = new Float32Array(pick.length * SEG * 6 * 11); let o = 0;
    for (const i of pick) for (let sg = 0; sg < SEG; sg++) for (let cn = 0; cn < 6; cn++) { for (let k = 0; k < 9; k++) tv[o++] = data[i * 9 + k]; tv[o++] = sg; tv[o++] = cn; }
    trails = { buf: gl.createBuffer(), n: pick.length * SEG * 6, seg: SEG };
    gl.bindBuffer(gl.ARRAY_BUFFER, trails.buf); gl.bufferData(gl.ARRAY_BUFFER, tv, gl.STATIC_DRAW);
    if (warp) return;
    // the light tunnel's specks: across the tube, round it, along it and a random number; 6 corners each
    const NW = 3600, wv = new Float32Array(NW * 6 * 5); o = 0;
    for (let i = 0; i < NW; i++) {
      const a = [Math.sqrt(rnd()), rnd(), rnd(), rnd()];
      for (let cn = 0; cn < 6; cn++) { wv[o++] = a[0]; wv[o++] = a[1]; wv[o++] = a[2]; wv[o++] = a[3]; wv[o++] = cn; }
    }
    warp = { buf: gl.createBuffer(), n: NW };
    gl.bindBuffer(gl.ARRAY_BUFFER, warp.buf); gl.bufferData(gl.ARRAY_BUFFER, wv, gl.STATIC_DRAW);
  }
  // where the ship's course meets the sky on the screen (CSS px), with 1 when it is ahead of the camera and -1 when
  // it is behind (then the point is where the ship comes from, and the sky streams towards it)
  function courseOnScreen() {
    if (!lastCam) return null;
    const c = lastCam, p = mv(c.M ? mul(c.C, c.M) : c.C, mot.v);
    if (Math.abs(p[2]) < 1e-4) p[2] = -1e-4;
    const k = c.f / -p[2], sg = p[2] < 0 ? 1 : -1;
    return { x: c.x + p[0] * k, y: c.y - p[1] * k, s: sg };
  }

  function genProg(id, pass) {
    const key = id + pass;
    if (!genProgs[key]) {
      const fs = NOISE + GEN_COMMON + BODY_GLSL[id] + GEN_MAIN.replace('BODYFN', pass ? 'aux' : 'surf');
      genProgs[key] = program(VS_QUAD, fs);
    }
    return genProgs[key];
  }

  // Pedir o mapa de um corpo (gera em faixas ao longo de vários fotogramas)
  // mini: a 512 x 256 copy kept apart, for the chart, where every world is small and all are on screen at once
  // hd: a 4096 x 2048 one of a real map, for a world that fills the screen
  function want(id, prio, mini, hd) {
    const key = id + (mini ? '~m' : hd ? '~h' : '');
    let e = bodies.get(key);
    if (!e) {
      const L = LOOK[id]; if (!L) return null;
      const photo = !!MAPS[id] && !noMap.has(id);
      const w = mini ? 512 : hd ? 4096 : photo ? Math.min(2048, maxTex) : TEXW, h = w / 2;
      e = { id, key, mini: !!mini, hd: !!hd, photo, w, h, row: 0, pass: 0, done: false, tex: null, aux: null, used: performance.now() };
      bodies.set(key, e);
      if (photo) load(e); else generate(e, prio);
      evict();
    }
    e.used = performance.now();
    return e;
  }
  function generate(e, prio) {
    e.tex = tex(e.w, e.h); e.aux = LOOK[e.id].aux ? tex(e.w, e.h) : null;
    e.fbo = fboFor(e.tex); if (e.aux) e.fboAux = fboFor(e.aux);
    if (prio) queue.unshift(e.key); else queue.push(e.key);
  }
  // the files of a real map; if one can't be fetched the world is painted by the shaders, as before
  function load(e) {
    const k = e.mini ? 's' : e.hd ? 'h' : 'm', u = n => picture('maps/' + n + '.webp');
    const want3 = [u(e.id + '-' + k), HAS_Z[e.id] && !e.mini ? u(e.id + '-z') : null];
    if (e.id === 'terra') want3.push(u('terra-c-' + k), u('terra-n'));
    Promise.all(want3).then(p => { if (bodies.get(e.key) === e) packs.push({ e, p }); }, err => {
      console.warn('map', e.key, err && err.message); if (bodies.get(e.key) !== e) return;
      if (e.hd) { noHD.add(e.id); bodies.delete(e.key); return; }
      noMap.add(e.id); e.photo = false; if (!e.mini) { e.w = TEXW; e.h = TEXW / 2; } generate(e, true);
    });
  }
  function mips(t) { if (!lodX) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  // colour and height, or clouds, city lights and water, put together in one texture each
  function pack({ e, p }) {
    const up = im => {
      if (!im) return null;
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      if (im.close) im.close();
      return t;
    };
    const pr = progs.pack; gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    const go = (mode, a, b) => {
      const A = up(a), B = up(b), t = tex(e.w, e.h), f = fboFor(t);
      useQuad(pr); gl.viewport(0, 0, e.w, e.h);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B || A); gl.uniform1i(pr.u.uB, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A); gl.uniform1i(pr.u.uA, 0);
      gl.uniform2f(pr.u.uRes, e.w, e.h); gl.uniform4f(pr.u.uRect, 0, 0, e.w, e.h); gl.uniform1f(pr.u.uMode, mode);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.deleteTexture(A); if (B) gl.deleteTexture(B); mips(t);
      return [t, f];
    };
    [e.tex, e.fbo] = go(p[1] ? 1 : 0, p[0], p[1]);
    if (p[2]) [e.aux, e.fboAux] = go(2, p[2], p[3]);
    e.done = true;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const KEEP = 14; // maps kept in memory, counted in 2048-wide ones (a 4096 one is four): a planet and its four moons fit
  let pins = new Set(); // worlds the game is showing: never thrown away, whatever else is asked for
  const drop = e => { for (const t of [e.tex, e.aux]) if (t) gl.deleteTexture(t); for (const f of [e.fbo, e.fboAux]) if (f) gl.deleteFramebuffer(f); bodies.delete(e.key); };
  function evict() {
    const cost = e => (e.w > 2048 ? 4 : 1) * (e.id === 'terra' ? 2 : 1), now = performance.now();
    const full = [...bodies.values()].filter(e => !e.mini);
    let n = full.reduce((t, e) => t + cost(e), 0); if (n <= KEEP) return;
    // first the big copies nobody is looking at, then the worlds left behind longest
    const list = full.filter(e => e.done && now - e.used > (e.hd ? 1500 : 0) && (e.hd || !pins.has(e.id))).sort((a, b) => (b.hd - a.hd) || a.used - b.used);
    while (n > KEEP && list.length) { const e = list.shift(); n -= cost(e); drop(e); }
  }

  // Trabalho de geração por fotograma
  function pump(rowsBudget) {
    let budget = rowsBudget;
    if (packs.length) { pack(packs.shift()); budget *= 0.5; }
    gl.disable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    if (!sky.done) {
      const pr = sky.prog; useQuad(pr);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sky.fbo); gl.viewport(0, 0, sky.w, sky.h);
      gl.uniform2f(pr.u.uRes, sky.w, sky.h); gl.uniform4f(pr.u.uRect, 0, 0, sky.w, sky.h); gl.uniform1f(pr.u.uGrain, skyM > 0 ? (art.mode >= 2 ? 0.035 : 0.1) : 1);
      const rows = Math.min(sky.h - sky.row, 32);
      gl.scissor(0, sky.row, sky.w, rows); gl.drawArrays(gl.TRIANGLES, 0, 6);
      sky.row += rows; if (sky.row >= sky.h) sky.done = true;
      budget -= rows * 2;
    }
    while (budget > 0 && queue.length) {
      const e = bodies.get(queue[0]);
      if (!e) { queue.shift(); continue; }
      if (e.id === 'terra' && !maskReady) break;
      const pr = genProg(e.id, e.pass); useQuad(pr);
      gl.bindFramebuffer(gl.FRAMEBUFFER, e.pass ? e.fboAux : e.fbo); gl.viewport(0, 0, e.w, e.h);
      gl.uniform2f(pr.u.uRes, e.w, e.h); gl.uniform4f(pr.u.uRect, 0, 0, e.w, e.h);
      gl.uniform3fv(pr.u.uSeed, LOOK[e.id].seed);
      if (pr.u.uMask) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mask); gl.uniform1i(pr.u.uMask, 0); }
      const step = e.w > 1024 ? 32 : 64;
      const rows = Math.min(e.h - e.row, step);
      gl.scissor(0, e.row, e.w, rows); gl.drawArrays(gl.TRIANGLES, 0, 6);
      e.row += rows; budget -= rows * (e.w / 1024);
      if (e.row >= e.h) {
        if (e.aux && e.pass === 0) { e.pass = 1; e.row = 0; }
        else { e.done = true; queue.shift(); mips(e.tex); if (e.aux) mips(e.aux); }
      }
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  let W = 1, H = 1, dpr = 1;
  // The scene (sky, Sun, planets) is drawn into a texture at render scale d (device pixels per CSS pixel);
  // the final pass turns it into a halftone print.
  function resize(aw, ah, d) {
    W = Math.max(1, aw); H = Math.max(1, ah); dpr = d;
    canvas.width = W; canvas.height = H;
    for (const L of [scene, plan, bloomA, bloomB]) if (L) { gl.deleteTexture(L.tex); gl.deleteFramebuffer(L.fbo); }
    const layer = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return { tex: t, fbo: fboFor(t) };
    };
    scene = layer(); plan = layer();
    const small = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return { tex: t, fbo: fboFor(t), w, h }; };
    const bw = Math.ceil(W / 4), bh = Math.ceil(H / 4); bloomA = small(bw, bh); bloomB = small(bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function begin() {
    gl.viewport(0, 0, W, H);
    if (plan) { gl.bindFramebuffer(gl.FRAMEBUFFER, plan.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene ? scene.fbo : null);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  }

  const PAL = new Float32Array(['#15110e', '#f2e8d3', '#d9532b', '#8e2a1a', '#7c8a9c', '#c9a24a', '#33507a']
    .flatMap(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)));
  function finish(dim, dimP) {
    if (!scene) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    if (art.bloomK > 0 && bloomA) {
      const bp = progs.bright; useQuad(bp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fbo); gl.viewport(0, 0, bloomA.w, bloomA.h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.uniform1i(bp.u.uScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, plan.tex); gl.uniform1i(bp.u.uPlan, 1);
      gl.uniform2f(bp.u.uRes, bloomA.w, bloomA.h); gl.uniform2f(bp.u.uSrc, W / 2, H / 2); gl.uniform1f(bp.u.uThr, art.thr); gl.uniform4f(bp.u.uRect, 0, 0, bloomA.w, bloomA.h);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      const bl = progs.blur; useQuad(bl); gl.uniform2f(bl.u.uRes, bloomA.w, bloomA.h); gl.uniform4f(bl.u.uRect, 0, 0, bloomA.w, bloomA.h);
      for (const k of [1, 2.5]) for (const [src, dst, dx, dy] of [[bloomA, bloomB, 1, 0], [bloomB, bloomA, 0, 1]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(bl.u.uTex, 0);
        gl.uniform2f(bl.u.uDir, dx * k / bloomA.w, dy * k / bloomA.h); gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    }
    const pr = progs.post; useQuad(pr);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.uniform1i(pr.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, plan.tex); gl.uniform1i(pr.u.uPlan, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, bloomA ? bloomA.tex : scene.tex); gl.uniform1i(pr.u.uBloom, 2);
    gl.uniform1f(pr.u.uArt, art.mode); gl.uniform1f(pr.u.uBloomK, art.bloomK); gl.uniform1f(pr.u.uT, art.t); if (pr.u.uHalo) gl.uniform1f(pr.u.uHalo, art.halo || 0);
    const co = art.zoom > 0.002 ? courseOnScreen() : null, ap = co ? [co.x, co.y] : art.apex;
    gl.uniform4f(pr.u.uStr, ap[0] * dpr, H - ap[1] * dpr, art.zoom * (co ? co.s * 0.5 : 1), art.spin);   // the streaks are drawn: the smear is for the glow of the sky gl.uniform2f(pr.u.uPivot, art.pivot[0] * dpr, H - art.pivot[1] * dpr);
    gl.uniform2f(pr.u.uRes, W, H); gl.uniform4f(pr.u.uRect, 0, 0, W, H);
    gl.uniform1f(pr.u.uDim, dim || 0); if (pr.u.uDimP) gl.uniform1f(pr.u.uDimP, dimP == null ? dim || 0 : dimP); gl.uniform1f(pr.u.uDpr, dpr);
    gl.uniform3fv(pr.u.uP, PAL); gl.uniform1f(pr.u.uReal, real); gl.uniform1f(pr.u.uSkyM, skyM);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  // cam = {C: view-from-world rotation (row-major 3x3), lon: turn of the sky about its pole,
  //        f: focal length in CSS px, x, y: the point straight ahead, in CSS px}
  function camU(pr, cam) {
    gl.uniform2f(pr.u.uRes, W, H);
    gl.uniform2f(pr.u.uC, cam.x * dpr, H - cam.y * dpr); gl.uniform1f(pr.u.uF, cam.f * dpr);
    gl.uniform1f(pr.u.uLon, cam.lon); gl.uniformMatrix3fv(pr.u.uCam, false, colMajor(cam.M ? mul(cam.C, cam.M) : cam.C));
  }
  const toSky = () => { if (scene) gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo); };
  function drawSky(cam, gain, tint) {
    if (!sky.done && sky.row < sky.h * 0.98) return;
    toSky();
    gl.disable(gl.BLEND);
    const pr = progs.sky; useQuad(pr);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sky.tex); gl.uniform1i(pr.u.uSky, 0);
    camU(pr, cam); gl.uniform4f(pr.u.uRect, 0, 0, W, H);
    gl.uniform1f(pr.u.uGain, gain * (1 - Math.min(0.75, art.zoom * 1.9))); gl.uniform3fv(pr.u.uTint, tint);
    gl.uniform1f(pr.u.uDet, skyM > 0 ? 1 : 0); gl.uniform2f(pr.u.uTx, 1 / sky.w, 1 / sky.h);
    gl.uniform1f(pr.u.uRelief, art.relief || 0); gl.uniform1f(pr.u.uDetK, art.lite ? -1 : art.mode >= 2 ? 1 : 0);
    gl.uniform3fv(pr.u.uVel, mot.v); gl.uniform1f(pr.u.uBeta, mot.b);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  // Volume II: the Galactic centre (kind 1) or the space between galaxies (kind 2), added onto the sky
  function drawDeep(cam, kind, gain, A, N, B, NB) {
    if (gain <= 0.002) return;
    toSky();
    const pr = progs.deep; useQuad(pr);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    camU(pr, cam); gl.uniform4f(pr.u.uRect, 0, 0, W, H);
    gl.uniform1f(pr.u.uGain, gain); gl.uniform1f(pr.u.uKind, kind);
    gl.uniform3fv(pr.u.uA, A); gl.uniform3fv(pr.u.uN, N); gl.uniform3fv(pr.u.uB, B || A); gl.uniform3fv(pr.u.uNB, NB || N);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function drawStars(cam, gain) {
    toSky();
    const pr = progs.star; gl.useProgram(pr.p);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindBuffer(gl.ARRAY_BUFFER, stars.buf);
    gl.enableVertexAttribArray(pr.aPos); gl.vertexAttribPointer(pr.aPos, 4, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(pr.aSize); gl.vertexAttribPointer(pr.aSize, 1, gl.FLOAT, false, 36, 16);
    gl.enableVertexAttribArray(pr.aMag); gl.vertexAttribPointer(pr.aMag, 1, gl.FLOAT, false, 36, 20);
    gl.enableVertexAttribArray(pr.aCol); gl.vertexAttribPointer(pr.aCol, 3, gl.FLOAT, false, 36, 24);
    camU(pr, cam); gl.uniform1f(pr.u.uGain, gain); gl.uniform1f(pr.u.uDpr, 0.5); lastCam = cam;
    gl.uniform3fv(pr.u.uVel, mot.v); gl.uniform1f(pr.u.uBeta, mot.b); gl.uniform3fv(pr.u.uObs, obs); gl.uniform1f(pr.u.uHere, here);
    gl.uniform1f(pr.u.uSpk, art.spk); gl.uniform1f(pr.u.uSpkS, art.spk > 0 ? art.spkS : 1);
    const streak = art.zoom > 0.002 || Math.abs(art.spin) > 0.002;
    if (streak) gl.drawArrays(gl.POINTS, stars.nBase, stars.n - stars.nBase);
    else gl.drawArrays(gl.POINTS, 0, skyM > 0 ? stars.n : stars.nBase);
    gl.disableVertexAttribArray(pr.aPos); gl.disableVertexAttribArray(pr.aSize); gl.disableVertexAttribArray(pr.aMag); gl.disableVertexAttribArray(pr.aCol);
    if (streak && trails) {
      const tp = progs.trail; gl.useProgram(tp.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, trails.buf);
      gl.enableVertexAttribArray(tp.aPos); gl.vertexAttribPointer(tp.aPos, 4, gl.FLOAT, false, 44, 0);
      gl.enableVertexAttribArray(tp.aSize); gl.vertexAttribPointer(tp.aSize, 1, gl.FLOAT, false, 44, 16);
      gl.enableVertexAttribArray(tp.aMag); gl.vertexAttribPointer(tp.aMag, 1, gl.FLOAT, false, 44, 20);
      gl.enableVertexAttribArray(tp.aCol); gl.vertexAttribPointer(tp.aCol, 3, gl.FLOAT, false, 44, 24);
      gl.enableVertexAttribArray(tp.aK); gl.vertexAttribPointer(tp.aK, 2, gl.FLOAT, false, 44, 36);
      camU(tp, cam); gl.uniform1f(tp.u.uGain, gain); gl.uniform1f(tp.u.uDpr, dpr);
      gl.uniform3fv(tp.u.uVel, mot.v); gl.uniform1f(tp.u.uBeta, mot.b); gl.uniform3fv(tp.u.uObs, obs); gl.uniform1f(tp.u.uHere, here);
      gl.uniform1f(tp.u.uZoom, art.zoom);
      gl.uniform2f(tp.u.uPivot, art.pivot[0] * dpr, H - art.pivot[1] * dpr); gl.uniform1f(tp.u.uSpin, art.spin);
      gl.uniform1f(tp.u.uSeg, trails.seg); gl.uniform1f(tp.u.uWid, art.wid);
      gl.drawArrays(gl.TRIANGLES, 0, trails.n);
      for (const a of [tp.aPos, tp.aSize, tp.aMag, tp.aCol, tp.aK]) gl.disableVertexAttribArray(a);
    }
    if (art.zoom > 0.002 && warp && art.warp !== 0) {
      const wp = progs.warp; gl.useProgram(wp.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, warp.buf);
      gl.enableVertexAttribArray(wp.aP); gl.vertexAttribPointer(wp.aP, 4, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(wp.aK); gl.vertexAttribPointer(wp.aK, 1, gl.FLOAT, false, 20, 16);
      gl.uniform2f(wp.u.uRes, W, H); gl.uniform2f(wp.u.uC, cam.x * dpr, H - cam.y * dpr); gl.uniform1f(wp.u.uF, cam.f * dpr);
      gl.uniformMatrix3fv(wp.u.uCam, false, colMajor(cam.M ? mul(cam.C, cam.M) : cam.C)); gl.uniform3fv(wp.u.uVel, mot.v);
      gl.uniform1f(wp.u.uK, Math.min(1, art.zoom / 0.45)); gl.uniform1f(wp.u.uT, (performance.now() / 1000) % 4000);
      gl.uniform1f(wp.u.uGain, gain); gl.uniform1f(wp.u.uDpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, Math.round(warp.n * (art.warp || 1)) * 6);
      gl.disableVertexAttribArray(wp.aP); gl.disableVertexAttribArray(wp.aK);
    }
  }

  // x,y em píxeis CSS com origem no canto superior esquerdo
  function drawSun(x, y, disk, glow, inten, col) {
    toSky();
    const pr = progs.sun; useQuad(pr);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const cx = x * dpr, cy = H - y * dpr, g = glow * dpr;
    const ext = g * 5;
    gl.uniform2f(pr.u.uRes, W, H); gl.uniform4f(pr.u.uRect, cx - ext, cy - ext, cx + ext, cy + ext);
    gl.uniform2f(pr.u.uC, cx, cy); gl.uniform1f(pr.u.uDisk, Math.max(1, disk * dpr)); gl.uniform1f(pr.u.uGlow, g); gl.uniform1f(pr.u.uI, inten);
    gl.uniform3fv(pr.u.uCol, col || [1, 0.965, 0.92]); gl.uniform1f(pr.u.uSpk, art.spk);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  // Desenha um corpo. o = {spin, L:[x,y,z] (vista), fade, expo, tiltX, V: extra rotation of the view (camera orbit)}
  function drawBody(id, x, y, R, o) {
    const L = LOOK[id]; if (!L) return false;
    let e = want(id, false, o.mini);
    if (e && !e.done && !o.mini) e = bodies.get(id + '~m');     // until the map is here, its small copy
    if (!e || !e.done) return false;
    if (plan) gl.bindFramebuffer(gl.FRAMEBUFFER, plan.fbo);
    const pr = progs.body; useQuad(pr);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const cx = x * dpr, cy = H - y * dpr;
    let r = Math.max(0.5, R * dpr);
    const extK = (L.ring ? L.ring[1] + 0.05 : 1 + (L.atmTh || 0) + 0.02) * (o.ext || 1);
    let rect = [cx - r * extK, cy - r * extK, cx + r * extK, cy + r * extK];
    const d = o.dec;
    if (d) {
      // painted on the sky (see BODY_FS): the box round its outline as this camera sees it, and its size here for the fine detail
      const Ut = tr(d.U);
      const toScr = (qx, qy) => {
        const v = mv(Ut, [qx - d.ref[0], -(qy - d.ref[1]), -d.ref[2]]);
        if (v[2] > -1e-3 * Math.hypot(v[0], v[1], v[2])) return null;
        return [(d.cam[0] + d.cam[2] * v[0] / -v[2]) * dpr, H - (d.cam[1] - d.cam[2] * v[1] / -v[2]) * dpr];
      };
      const er = d.at[2] * extK;
      let b = [Infinity, Infinity, -Infinity, -Infinity], full = false;
      for (let k = 0; k < 48 && !full; k++) {
        const a = k / 48 * 2 * Math.PI, q = toScr(d.at[0] + er * Math.cos(a), d.at[1] + er * Math.sin(a));
        if (!q) full = true; else b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])];
      }
      if (full) b = [0, 0, W, H];
      if (o.flat > 0) b = [Math.min(b[0], rect[0]), Math.min(b[1], rect[1]), Math.max(b[2], rect[2]), Math.max(b[3], rect[3])];
      rect = [Math.max(0, b[0] - 2), Math.max(0, b[1] - 2), Math.min(W, b[2] + 2), Math.min(H, b[3] + 2)];
      if (rect[2] <= rect[0] || rect[3] <= rect[1]) return true;
      if (!(o.flat > 0)) {
        const c0 = toScr(d.at[0], d.at[1]), h = d.at[2] * 0.25, qx = toScr(d.at[0] + h, d.at[1]), qy = toScr(d.at[0], d.at[1] + h);
        if (c0 && qx && qy) r = Math.max(0.5, (Math.hypot(qx[0] - c0[0], qx[1] - c0[1]) + Math.hypot(qy[0] - c0[0], qy[1] - c0[1])) * 2);
        else r = Math.max(0.5, d.at[2] * dpr * d.cam[2] / d.ref[2]);
      }
      gl.uniformMatrix3fv(pr.u.uDU, false, colMajor(d.U));
      gl.uniform3f(pr.u.uDC, d.cam[0] * dpr, H - d.cam[1] * dpr, d.cam[2] * dpr);
      gl.uniform3f(pr.u.uDR, d.ref[0] * dpr, H - d.ref[1] * dpr, d.ref[2] * dpr);
      gl.uniform3f(pr.u.uDP, d.at[0] * dpr, H - d.at[1] * dpr, Math.max(0.5, d.at[2] * dpr));
    }
    gl.uniform1f(pr.u.uDec, d ? 1 : 0); gl.uniform1f(pr.u.uFlat, d ? o.flat || 0 : 0);
    gl.uniform2f(pr.u.uRes, W, H);
    gl.uniform4f(pr.u.uRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform2f(pr.u.uC, cx, cy); gl.uniform1f(pr.u.uR, r);
    const roll = -(o.roll != null ? o.roll : 0.45 * (o.tilt || 0) * Math.PI / 180);
    // o.B, when given, places the world's axis directly (rows: the world's x, y and z axes in view space)
    const base = o.B || mul(Rx(o.tiltX != null ? o.tiltX : -0.32), Rz(roll));
    // a tidally locked world keeps one face to its star: turn the sub-stellar point (+x) toward the light
    let spin = o.spin;
    if (L.lock) { const lb = mv(base, o.V ? mv(o.V, o.L) : o.L); spin = Math.atan2(lb[2], lb[0]); }
    let M = mul(Ry(spin), base);
    let Mc = mul(Ry(spin * 1.12 + 0.9), base);
    if (o.V) { M = mul(M, o.V); Mc = mul(Mc, o.V); }
    const Lv = o.L;
    gl.uniformMatrix3fv(pr.u.uM, false, colMajor(M));
    gl.uniformMatrix3fv(pr.u.uMc, false, colMajor(Mc));
    gl.uniform3fv(pr.u.uLb, mv(M, Lv)); gl.uniform3fv(pr.u.uVb, mv(M, [0, 0, 1])); gl.uniform3fv(pr.u.uL, Lv);
    gl.uniform3fv(pr.u.uAxis, mv(tr(M), [0, 1, 0]));
    if (e.photo && !e.mini && hdOn && maxTex >= 4096 && !noHD.has(id) && r * 6.283 > e.w * 1.1) { const h = want(id, false, false, true); if (h && h.done) e = h; }
    gl.uniform1f(pr.u.uLod, Math.max(0, Math.log2(e.w / (6.283 * r)) - 0.35));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.uniform1i(pr.u.uTex, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.aux || e.tex); gl.uniform1i(pr.u.uAux, 1);
    gl.uniform2f(pr.u.uTexel, 1.5 / e.w, 1.5 / e.h);
    gl.uniform3fv(pr.u.uAtm, L.atm || [0, 0, 0]); gl.uniform1f(pr.u.uAtmStr, L.atmStr || 0); gl.uniform1f(pr.u.uAtmTh, L.atmTh || 0);
    gl.uniform3fv(pr.u.uHaze2, L.haze2 || [0, 0, 0]);
    gl.uniform4f(pr.u.uOpt, L.mode, (e.photo ? (e.mini ? 0 : MAPS[id].z) : L.bump || 0) * (e.w / 2048) * 2.0, L.aux ? 1 : 0, L.limb || 0);
    const rg = L.ring;
    gl.uniform4f(pr.u.uRing, rg ? rg[0] : 0, rg ? rg[1] : 0, rg ? rg[2] : 0, Math.min(1, Math.max(0, (r - 60) / 500)));
    gl.uniform1f(pr.u.uReal, real);
    gl.uniform1f(pr.u.uExpo, (o.expo || 1) * (e.photo ? MAPS[id].k : 1)); gl.uniform1f(pr.u.uFade, o.fade == null ? 1 : o.fade); gl.uniform1f(pr.u.uAmb, o.amb || 0.012);
    if (pr.u.uTime) gl.uniform1f(pr.u.uTime, performance.now() / 1000 + (self.__sunT || 0));
    if (pr.u.uSeed) gl.uniform3fv(pr.u.uSeed, L.seed || [0, 0, 0]);
    if (L.aux) { gl.uniform4fv(pr.u.uNite, L.night || NIGHT); gl.uniform3fv(pr.u.uCloud, L.cloud || CLOUD); }
    gl.uniform3fv(pr.u.uLc, o.lc || [1, 1, 1]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return true;
  }

  // ---------- black holes (hole.js) ----------
  // compiled the first time one is drawn; if this device can't, the game carries on without
  let holeP = null, holeBad = false, atlas = null, aFace = null, aSaved = null, lensH = null, lensF = null;
  // two pictures written at once, where the device can: the sky is then looked up at full size (sharp stars)
  let DB = null, DB_TRIED = false, hInfo = null;
  function holeOK() {
    if (holeBad) return false;
    if (!holeP) try { holeP = { a: program(VS_QUAD, NOISE + HOLE_FS), b: program(VS_QUAD, NOISE + HOLE_MIX_FS) }; }
    catch (e) { holeBad = true; console.warn('black hole shader', e); return false; }
    if (!DB_TRIED) {
      DB_TRIED = true;
      try {
        const x = gl.getExtension('WEBGL_draw_buffers');
        if (x && gl.getParameter(x.MAX_DRAW_BUFFERS_WEBGL) >= 2) { holeP.a2 = program(VS_QUAD, HOLE_FS2.replace('\n', '\n' + NOISE)); holeP.b2 = program(VS_QUAD, NOISE + HOLE_MIX_FS2); DB = x; }
      } catch (e) { DB = null; console.warn('black hole: one picture at a time', e); }
    }
    return true;
  }
  // the part of the screen whose light passes within bz of the hole (rays further out are bent in one step by the second pass):
  // a box round the projected cone, in device pixels with y up; null if none of it is on the screen
  function holeBox(cam, pos, bz) {
    const D = Math.hypot(pos[0], pos[1], pos[2]);
    if (D <= bz * 1.05) return [0, 0, W, H];
    const th = Math.asin(bz / D); if (th > 1.25) return [0, 0, W, H];
    const C = cam.C, hd = [-pos[0] / D, -pos[1] / D, -pos[2] / D];
    const a = Math.abs(hd[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u1 = [hd[1] * a[2] - hd[2] * a[1], hd[2] * a[0] - hd[0] * a[2], hd[0] * a[1] - hd[1] * a[0]];
    const l1 = Math.hypot(...u1); u1 = u1.map(v => v / l1);
    const u2 = [hd[1] * u1[2] - hd[2] * u1[1], hd[2] * u1[0] - hd[0] * u1[2], hd[0] * u1[1] - hd[1] * u1[0]];
    const cx = cam.x * dpr, cy = H - cam.y * dpr, F = cam.f * dpr, ct = Math.cos(th * 1.04), st = Math.sin(th * 1.04);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let k = 0; k < 32; k++) {
      const ph = k / 32 * 2 * Math.PI, c = Math.cos(ph) * st, sn = Math.sin(ph) * st;
      const d = [hd[0] * ct + u1[0] * c + u2[0] * sn, hd[1] * ct + u1[1] * c + u2[1] * sn, hd[2] * ct + u1[2] * c + u2[2] * sn];
      const p = [C[0][0] * d[0] + C[0][1] * d[1] + C[0][2] * d[2], C[1][0] * d[0] + C[1][1] * d[1] + C[1][2] * d[2], C[2][0] * d[0] + C[2][1] * d[1] + C[2][2] * d[2]];
      if (p[2] > -0.02) return [0, 0, W, H];
      const X = cx + p[0] * F / -p[2], Y = cy + p[1] * F / -p[2];
      x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
    }
    const m = 6;
    x0 = Math.max(0, Math.floor(x0 - m)); y0 = Math.max(0, Math.floor(y0 - m)); x1 = Math.min(W, Math.ceil(x1 + m)); y1 = Math.min(H, Math.ceil(y1 + m));
    return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null;
  }
  // the whole sky round the camera, six 95° faces in one texture (3S × 2S), for light that bends back from off the screen
  function atlasBegin(S) {
    if (!atlas || atlas.S !== S) {
      if (atlas) { gl.deleteTexture(atlas.tex); gl.deleteTexture(aFace.tex); gl.deleteFramebuffer(aFace.fbo); }
      atlas = { tex: tex(3 * S, 2 * S, gl.CLAMP_TO_EDGE), S };
      const ft = tex(S, S, gl.CLAMP_TO_EDGE); aFace = { tex: ft, fbo: fboFor(ft) };
    }
    aSaved = { W, H, dpr, scene }; W = S; H = S; dpr = 1; scene = aFace;
  }
  function atlasFace() { gl.bindFramebuffer(gl.FRAMEBUFFER, aFace.fbo); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  function atlasStore(i) {
    const S = atlas.S; gl.bindFramebuffer(gl.FRAMEBUFFER, aFace.fbo);
    gl.bindTexture(gl.TEXTURE_2D, atlas.tex); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, (i % 3) * S, Math.floor(i / 3) * S, 0, 0, S, S);
  }
  function atlasEnd() { ({ W, H, dpr, scene } = aSaved); aSaved = null; gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, scene ? scene.fbo : null); }
  // o: pos (the camera from the hole, Rs), n (the disc's axis), e1, diskG, diskL, t, spot, tanA, far, rot,
  // q (step scale, most steps, one-step bend past this impact parameter, noise octaves), scale (of the traced picture)
  function drawHole(cam, o) {
    if (!scene || !atlas || !holeOK()) return false;
    let two = !!(DB && holeP.a2);
    const box = holeBox(cam, o.pos, (o.q ? o.q[2] : 14) + 4);
    const area = box ? (box[2] - box[0]) * (box[3] - box[1]) : 1;
    // the traced rays: as many as the budget allows over the part that needs them, up to one a pixel
    const s = o.budget ? Math.min(1, Math.max(0.2, Math.sqrt(o.budget / Math.max(1, area)))) : Math.min(1, Math.max(0.2, o.scale || 1));
    const lw = W, lh = H;
    const mk = (w, h, old, dirs) => {
      if (old && old.w === w && old.h === h && !!old.dtex === !!dirs) return old;
      if (old) { gl.deleteTexture(old.tex); if (old.dtex) gl.deleteTexture(old.dtex); gl.deleteFramebuffer(old.fbo); }
      const t = tex(w, h, gl.CLAMP_TO_EDGE), f = fboFor(t);
      if (!dirs) return { tex: t, fbo: f, w, h };
      // the directions must not be blended by the texture unit: their bytes are halves of 16-bit numbers
      const dt = tex(w, h, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, DB.COLOR_ATTACHMENT0_WEBGL, gl.TEXTURE_2D, t, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, DB.COLOR_ATTACHMENT1_WEBGL, gl.TEXTURE_2D, dt, 0);
      DB.drawBuffersWEBGL([DB.COLOR_ATTACHMENT0_WEBGL, DB.COLOR_ATTACHMENT1_WEBGL]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteTexture(dt); DB = null; return null; }
      return { tex: t, dtex: dt, fbo: f, w, h };
    };
    lensH = mk(lw, lh, lensH, two) || (two = false, lensH = null, mk(lw, lh, null, false)); lensF = mk(W, H, lensF, false);
    gl.disable(gl.BLEND);
    const set = (pr, lens) => {
      useQuad(pr);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.uniform1i(pr.u.uScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlas.tex); gl.uniform1i(pr.u.uAtlas, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lens ? lensH.tex : null); if (pr.u.uLens) gl.uniform1i(pr.u.uLens, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, lens && lensH.dtex ? lensH.dtex : null); if (pr.u.uLensD) gl.uniform1i(pr.u.uLensD, 3);
      gl.uniform2f(pr.u.uRes, W, H); gl.uniform4f(pr.u.uRect, 0, 0, W, H);
      gl.uniform2f(pr.u.uC, cam.x * dpr, H - cam.y * dpr); gl.uniform1f(pr.u.uF, cam.f * dpr);
      gl.uniformMatrix3fv(pr.u.uCw, false, colMajor(cam.C));
      gl.uniform3fv(pr.u.uPos, o.pos); if (pr.u.uN) { gl.uniform3fv(pr.u.uN, o.n); gl.uniform3fv(pr.u.uE1, o.e1); }
      if (pr.u.uDiskG) gl.uniform4fv(pr.u.uDiskG, o.diskG); if (pr.u.uDiskL) gl.uniform4fv(pr.u.uDiskL, o.diskL);
      if (pr.u.uT) gl.uniform1f(pr.u.uT, o.t || 0); if (pr.u.uSpot) gl.uniform4fv(pr.u.uSpot, o.spot || [0, 0, 0, 1]);
      gl.uniform1f(pr.u.uTanA, o.tanA); if (pr.u.uFar) gl.uniform1f(pr.u.uFar, o.far);
      gl.uniformMatrix3fv(pr.u.uRot, false, colMajor(o.rot || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]));
      gl.uniform4fv(pr.u.uQ, o.q || [1, 420, 10, 3]); gl.uniform1f(pr.u.uS, s); if (pr.u.uLensRes) gl.uniform2f(pr.u.uLensRes, lw, lh);
      hInfo = { s, box, two };
    };
    // 1: the light near the hole, traced: only in the box round it, at the scale the budget allows
    if (box) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, lensH.fbo); gl.viewport(0, 0, Math.ceil(W * s), Math.ceil(H * s));
      gl.enable(gl.SCISSOR_TEST);
      const bx0 = Math.max(0, Math.floor(box[0] * s) - 2), by0 = Math.max(0, Math.floor(box[1] * s) - 2);
      gl.scissor(bx0, by0, Math.min(lw, Math.ceil(box[2] * s) + 2) - bx0, Math.min(lh, Math.ceil(box[3] * s) + 2) - by0);
      set(two ? holeP.a2 : holeP.a); gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disable(gl.SCISSOR_TEST);
    }
    // 2: everything at full size, the rest of the sky bent in one step; then back into the scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, lensF.fbo); gl.viewport(0, 0, W, H);
    set(two ? holeP.b2 : holeP.b, true); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
    return true;
  }

  canvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false; bodies.clear(); queue.length = 0; packs.length = 0; progs = {}; scene = null; holeP = null; DB = null; DB_TRIED = false; atlas = null; lensH = null; lensF = null; sky = null; init(); useSky(skyWant); resize(W, H, dpr);
  });

  init();

  return {
    setReal: n => { real = n; },
    setHD: on => { hdOn = on; }, maps: () => [...bodies.values()].map(e => [e.key, e.w, e.photo, e.done]),
    holeOK, atlasBegin, atlasFace, atlasStore, atlasEnd, drawHole, holeInfo: () => hInfo,
    size: () => [W, H], skyDone: () => !!(sky && sky.done),
    setSky: n => { if ((n > 0) !== (skyM > 0)) for (const k of skies) if (k) { k.row = 0; k.done = false; } skyM = n; },
    addSky: o => { sky2 = o; }, useSky, skyNow: () => sky === skies[0] ? 0 : 1,
    setMotion: (v, b) => { mot = { v, b: Math.min(0.995, Math.max(0, b)) }; },
    // where the sky is seen from; stars nearer than this (light-years) are the one you are at, drawn as the Sun
    setObs: (p, near) => { obs = p; here = near || HERE; },
    setArt: o => { art = Object.assign(art, o); }, getArt: () => art,
    // a planet's map, read back small for other renderers (the 3D chart)
    pin: ids => { pins = new Set(ids); },
    readyMini: id => { const e = bodies.get(id + '~m'); return !!(e && e.done); },
    readyFull: id => { const e = bodies.get(id); return !!(e && e.done); },
    readBody: (id, w) => { const e = bodies.get(id); if (!e || !e.done) return null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, e.fbo); const px = new Uint8Array(e.w * e.h * 4); gl.readPixels(0, 0, e.w, e.h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { w: e.w, h: e.h, px }; },
    gl, resize, begin, finish, pump, drawSky, drawStars, drawSun, drawBody, drawDeep, want,
    ready: id => { const e = bodies.get(id); return !!(e && e.done); },
    skyReady: () => sky.done,
    progress: () => {
      let t = sky.h, d = sky.row;
      for (const e of bodies.values()) { if (e.mini || e.hd) continue; const tot = e.h * (e.aux ? 2 : 1); t += tot; d += e.done ? tot : e.row + (e.pass ? e.h : 0); }
      return d / t;
    },
    isLost: () => lost,
    texSize: TEXW
  };
}
