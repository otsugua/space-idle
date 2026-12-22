// The 3D chart: the Solar System with its real orbits, the stars near the Sun, and the Milky Way.
// Drawn by the same three.js renderer as the ship, so it gets the same print (or photographic) finish.
// Distances are squeezed (logarithmic for the planets, square-root for the stars); sizes are enlarged.
import { BODIES } from './data.js';
import { LOOK } from './gl.js';
import { brightStars, N_BRIGHT, EXTRA, G2S } from './catalog.js';

const D2R = Math.PI / 180;
// Mean orbital elements at J2000 (JPL, Standish): a (AU), e, i, L, long. of perihelion, long. of node (deg), and L's rate (deg/century)
const EL = {
  mercurio: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411175],
  venus:    [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729],
  terra:    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 35999.37244981],
  marte:    [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499],
  ceres:    [2.7675, 0.0785, 10.59, 159, 153.87, 80.27, 7819],
  jupiter:  [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775],
  saturno:  [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201],
  urano:    [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, 428.48202785],
  neptuno:  [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 218.45945325],
  plutao:   [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, 145.20780515]
};
export const PLANETS = Object.keys(EL);
const jd = ms => ms / 864e5 + 2440587.5;
// heliocentric ecliptic position (AU) at a date, from the elements: solve Kepler's equation
export function helio(id, ms, mOff = 0) {
  const [a, e, I, L0, wb, Om, Ld] = EL[id], T = (jd(ms) - 2451545) / 36525;
  const L = L0 + Ld * T, M = ((L - wb + mOff) % 360 + 540) % 360 - 180;
  let E = M * D2R; for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M * D2R) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (wb - Om) * D2R, O = Om * D2R, i = I * D2R;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  return [(cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp,
          (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp,
          sw * si * xp + cw * si * yp];
}
const period = id => 36525 * 360 / EL[id][6];  // days
// the squeeze: 0.39 AU -> 2.5, 1 AU -> 4.4, 5.2 AU -> 8.7, 30 AU -> 13.8, 120 AU -> 18
export const rho = r => 3 * Math.log(1 + r / 0.3);
const sq = v => { const r = Math.hypot(v[0], v[1], v[2]) || 1e-9, k = rho(r) / r; return [v[0] * k, v[2] * k, -v[1] * k]; }; // ecliptic -> chart (y up)
const kelvin = k => { const t = k / 100; let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  return [r, g, b].map(x => Math.min(1, Math.max(0, x / 255))); };

// the interface style recolours the chart's lines; empty: the print colours
let PAL = {};
export function setMapPal(p) { PAL = p || {}; }

export function createMap3D(G, R) {
  const THREE = G.THREE;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 4000);
  const view = { az: -0.6, el: 0.62, dist: 26, target: V(0, 0, 0), style: 1, scale: 'sun' };
  const res = new THREE.Vector2(1, 1);
  const labels = [];        // {el, p (Vector3), cls, off}
  const picks = [];         // {id, p}: what a tap can choose
  const bodies = [];        // {id, p, r, tilt}: the worlds the main renderer paints, exactly as in the 3D view
  let groups = {}, built = false, labRoot = null;
  // the worlds themselves are painted by the main renderer underneath this layer: here they only hide what passes behind them
  const occ = new THREE.MeshBasicMaterial({ colorWrite: false });
  const ball = (p, r, id, tilt = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 32, 16), occ); m.position.copy(p); m.renderOrder = 0; bodies.push({ id, p: p.clone(), r, tilt }); return m; };

  // ---------- lines with a width in pixels (and dashes) ----------
  const lineMat = (col, w, op, dash = 0, gap = 0, add = false) => new THREE.ShaderMaterial({
    uniforms: { uRes: { value: res }, uW: { value: w }, uCol: { value: new THREE.Color(col) }, uOp: { value: op }, uDash: { value: dash }, uGap: { value: gap }, uFade: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec3 aPrev; attribute vec3 aNext; attribute float aSide; attribute float aDist; uniform vec2 uRes; uniform float uW; varying float vD; varying float vS; varying float vZ;
      void main(){ mat4 m=projectionMatrix*modelViewMatrix; vec4 c=m*vec4(position,1.), a=m*vec4(aPrev,1.), b=m*vec4(aNext,1.);
        float asp=uRes.x/uRes.y; vec2 sa=a.xy/a.w*vec2(asp,1.), sb=b.xy/b.w*vec2(asp,1.); vec2 d=sb-sa; d=length(d)>1e-6?normalize(d):vec2(1.,0.);
        vec2 n=vec2(-d.y,d.x); n.x/=asp; c.xy+=n*aSide*uW/uRes.y*2.*c.w; gl_Position=c; vD=aDist; vS=aSide; vZ=c.w; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uDash; uniform float uGap; uniform float uFade; varying float vD; varying float vS; varying float vZ;
      void main(){ if(uDash>0.&&mod(vD,uDash+uGap)>uDash) discard; float a=uOp*(1.-smoothstep(0.55,1.,abs(vS))*0.6);
        a*=1.-uFade*smoothstep(10.,60.,vZ)*0.8; gl_FragColor=vec4(uCol*(uOp>1.?uOp:1.),min(a,1.)); }`
  });
  function ribbon(pts, mat, closed = false) {
    const n = pts.length + (closed ? 1 : 0), P = i => pts[(i + pts.length) % pts.length];
    const pos = [], prev = [], next = [], side = [], dist = [], idx = []; let d = 0;
    for (let i = 0; i < n; i++) {
      const p = P(i), pp = i === 0 && !closed ? p : P(i - 1), pn = i === n - 1 && !closed ? p : P(i + 1);
      if (i > 0) d += p.distanceTo(P(i - 1));
      for (const s of [-1, 1]) { pos.push(p.x, p.y, p.z); prev.push(pp.x, pp.y, pp.z); next.push(pn.x, pn.y, pn.z); side.push(s); dist.push(d); }
      if (i < n - 1) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPrev', new THREE.Float32BufferAttribute(prev, 3));
    g.setAttribute('aNext', new THREE.Float32BufferAttribute(next, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
    g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 2; return m;
  }
  // soft round points (stars, belts, glows)
  const ptsMat = (sizeK, add = true) => new THREE.ShaderMaterial({
    uniforms: { uK: { value: sizeK }, uPR: { value: 1 } }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float aSize; attribute vec3 aCol; uniform float uK; uniform float uPR; varying vec3 vC; varying float vPs;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vC=aCol; float s=aSize*uK*uPR; vPs=s; gl_PointSize=max(s,1.5*uPR); }`,
    fragmentShader: `varying vec3 vC; varying float vPs; void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q)*2.; float a=exp(-d*d*4.)+exp(-d*9.)*0.6; a*=1.-smoothstep(0.85,1.,d);
      gl_FragColor=vec4(vC*a,a*0.9); }`
  });
  function points(arr, sizeK, add) {
    const g = new THREE.BufferGeometry(), n = arr.length;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
    arr.forEach((o, i) => { pos.set(o.p, i * 3); col.set(o.c, i * 3); sz[i] = o.s; });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    const m = new THREE.Points(g, ptsMat(sizeK, add)); m.frustumCulled = false; m.renderOrder = 3; return m;
  }
  function label(text, p, cls = '', sub = '', near = 0) {
    const el = document.createElement('div'); el.className = 'ml ' + cls; el.innerHTML = `<b>${text}</b>${sub ? `<i>${sub}</i>` : ''}`;
    labRoot.appendChild(el); const o = { el, p: p.clone ? p : V(...p), scale: view.scale, near }; labels.push(o); return o;
  }

  // ---------- the Solar System ----------
  const size = id => 0.1 * Math.pow(BODIES[id].R / 1000, 0.42);
  const SUN_R = 0.5;
  function buildSun(st) {
    const g = new THREE.Group();
    const date = st.date;
    const holo = view.style === 2;
    const C = { cream: 0xf2e8d3, verm: 0xe0592f, slate: 0x7c8a9c, soft: 0xb9b0a0, ...PAL };
    // the Sun: its photosphere, spots and corona are painted by the main renderer, like every world
    const sun = ball(V(0, 0, 0), SUN_R, 'sol', 7.25);
    g.add(sun);
    const sv = st.visited.includes('sol'), su = st.unlocked('sol');
    label('The Sun', V(0, SUN_R + 0.55, 0), (st.sel === 'sol' ? 'sel ' : '') + (st.here === 'sol' ? 'here ' : '') + (sv ? 'vis' : su ? 'un' : 'lock'), su || sv ? '6.1 million km above it' : '');
    picks.push({ id: 'sol', p: V(0, 0, 0), w: 1.2 });
    // the plane of the Earth's orbit: rings at 1, 5, 10, 30 and 100 AU, and spokes every 30°
    if (!holo) {
      for (const r of [1, 5, 10, 30, 100]) {
        const pts = []; for (let k = 0; k <= 180; k++) { const a = k / 180 * Math.PI * 2; pts.push(V(Math.cos(a) * rho(r), 0, Math.sin(a) * rho(r))); }
        g.add(ribbon(pts, lineMat(C.slate, 0.7, 0.35, 0.08, 0.16), true));
        const l = label(r + ' AU', V(rho(r) * Math.cos(-2.3), 0, rho(r) * Math.sin(-2.3)), 'au');
      }
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.add(ribbon([V(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2), V(Math.cos(a) * rho(100), 0, Math.sin(a) * rho(100))], lineMat(C.slate, 0.5, 0.18, 0.05, 0.25))); }
    }
    // gravity wells: depth is the speed it takes - orbital speed around the Sun, escape speed for each world
    let depth = () => 0;
    if (holo) {
      const wells = PLANETS.map(id => { const p = sq(helio(id, date)); const ve = Math.sqrt(2 * BODIES[id].mu / BODIES[id].R); return { x: p[0], z: p[2], D: 0.045 * ve, w: 0.22 + size(id) * 0.9 }; });
      depth = (x, z) => {
        const rr = Math.hypot(x, z); const r = 0.3 * (Math.exp(rr / 3) - 1);
        let h = -0.11 * 29.78 / Math.sqrt(Math.max(r, 0.12));
        for (const w of wells) { const d = Math.hypot(x - w.x, z - w.z); h -= w.D * w.w / Math.sqrt(w.w * w.w + d * d) * Math.exp(-d / (w.w * 5)); }
        return h;
      };
      const NR = 220, NA = 320, R0 = 0.55, R1 = rho(60);
      const pos = new Float32Array((NR + 1) * (NA + 1) * 3), uv = new Float32Array((NR + 1) * (NA + 1) * 2), idx = [];
      for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) {
        const rr = R0 + (R1 - R0) * Math.pow(i / NR, 1.15), a = j / NA * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr, o = i * (NA + 1) + j;
        pos.set([x, depth(x, z), z], o * 3); uv.set([rr, a / (Math.PI * 2)], o * 2);
        if (i < NR && j < NA) { const b = o + NA + 1; idx.push(o, b, o + 1, o + 1, b, b + 1); }
      }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        extensions: {},
        vertexShader: `varying vec2 vUv; varying float vH; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vH=position.y; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `varying vec2 vUv; varying float vH; varying vec3 vN; varying vec3 vV;
          vec3 spec(float h){ return 0.5+0.5*cos(6.2832*(h+vec3(0.,0.33,0.67))); }
          float grid(float x,float n){ float f=abs(fract(x*n)-0.5); float w=fwidth(x*n); return 1.-smoothstep(0.,w*1.4,f-0.5+w*1.4+0.0); }
          void main(){
            float r=vUv.x; float a=vUv.y;
            // distance to the nearest grid line, in units of the line spacing; anti-aliased by its screen size
            float xr=r*2., xa=a*48.;
            float dr=0.5-abs(fract(xr)-0.5), da=0.5-abs(fract(xa)-0.5);
            float lr=1.-smoothstep(0.,fwidth(xr)*1.3,dr), la=1.-smoothstep(0.,fwidth(xa)*1.3,da);
            float major=1.-smoothstep(0.,fwidth(r*0.5)*1.3,0.5-abs(fract(r*0.5)-0.5));
            float line=max(max(lr*0.55,la*0.4),major);
            float fr=pow(1.-abs(dot(vN,vV)),2.);
            vec3 c=spec(vH*0.07+r*0.035+0.55);
            float fade=smoothstep(0.55,1.4,r)*(1.-smoothstep(10.,14.5,r));
            vec3 col=c*(line*1.1+0.012+fr*0.03)*fade;
            gl_FragColor=vec4(col,(line*0.7+0.01)*fade); }`
      });
      const surf = new THREE.Mesh(gg, sm); surf.renderOrder = 1; g.add(surf);
    }
    if (holo) { const y0 = depth(0.6, 0) + 0.45; sun.position.y = y0; bodies[0].p.y = y0; picks[0].p.y = y0; }
    // orbits, with their real tilt and shape
    for (const id of PLANETS) {
      const T = period(id), pts = [];
      for (let k = 0; k < 240; k++) { const p = sq(helio(id, date, k / 240 * 360)); pts.push(V(p[0], p[1] + depth(p[0], p[2]), p[2])); }
      const vis = st.visited.includes(id), un = st.unlocked(id);
      g.add(ribbon(pts, lineMat(holo ? 0xcfe6ff : (vis || un ? C.cream : C.slate), holo ? 0.9 : 1.1, holo ? 0.35 : (vis || un ? 0.7 : 0.4)), true));
    }
    // the asteroid belt (2.1-3.3 AU) and the Kuiper belt (30-50 AU)
    const belt = [];
    let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 2600; k++) { const r = 2.1 + rnd() * 1.2, a = rnd() * 6.283, z = (rnd() - 0.5) * 0.3 * r, p = sq([Math.cos(a) * r, Math.sin(a) * r, z]); belt.push({ p: [p[0], p[1] + depth(p[0], p[2]), p[2]], c: [0.55, 0.5, 0.45], s: 1.6 + rnd() * 1.6 }); }
    for (let k = 0; k < 2200; k++) { const r = 30 + rnd() * 20, a = rnd() * 6.283, z = (rnd() - 0.5) * 0.4 * r, p = sq([Math.cos(a) * r, Math.sin(a) * r, z]); belt.push({ p: [p[0], p[1] + depth(p[0], p[2]), p[2]], c: [0.42, 0.48, 0.58], s: 1.4 + rnd() * 1.4 }); }
    g.add(points(belt, 1, true));
    label('Asteroid belt', V(...sq([0, -2.7, 0])).add(V(0, -0.2, 0)), 'zone');
    label('Kuiper belt', V(...sq([0, -40, 0])).add(V(0, -0.3, 0)), 'zone');
    // the heliopause: the bubble the Sun's wind blows, its nose toward the wind between the stars
    if (!holo) {
      const hp = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide,
        vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(vN,vV)),3.); gl_FragColor=vec4(vec3(0.49,0.6,0.75)*f*0.9,f*0.5); }` }));
      const nose = sq([Math.cos(255 * D2R), Math.sin(255 * D2R), 0.09]).map(x => x / rho(1.01));
      hp.scale.set(rho(120) * 1.25, rho(120) * 0.95, rho(120) * 1.25); hp.position.set(-nose[0] * 4.5, 0, -nose[2] * 4.5); g.add(hp);
      label('Heliopause', V(nose[0] * rho(120), 1.2, nose[2] * rho(120)), 'zone' + (st.sel === 'heliopausa' ? ' sel' : ''), '120 AU · where the Sun’s wind ends');
      picks.push({ id: 'heliopausa', p: V(nose[0] * rho(120), 1.2, nose[2] * rho(120)), w: 1 });
    }
    // the worlds, lit by the Sun: enlarged, at their places on this date
    for (const id of PLANETS) {
      const p = sq(helio(id, date)), r = size(id), y = depth(p[0], p[2]);
      const ba = ball(V(p[0], y + r * (holo ? 0.6 : 0), p[2]), r, id, BODIES[id].tilt || 0); g.add(ba);
      const bp = ba.position;
      // moons the game visits, on little enlarged orbits
      const moons = Object.keys(BODIES).filter(k => BODIES[k].parent === id && LOOK[k]);
      moons.forEach((mid, j) => {
        const a = 2.0 + j * 0.65, ang = j * 2.1 + date / 864e5 * 0.05, mr = Math.max(0.025, size(mid) * 0.55);
        const mp = V(bp.x + Math.cos(ang) * r * a, bp.y + Math.sin(ang * 0.7) * r * 0.2, bp.z + Math.sin(ang) * r * a);
        g.add(ball(mp, mr, mid, BODIES[mid].tilt || 0));
        g.add(ribbon(circle(bp, Math.hypot(mp.x - bp.x, mp.z - bp.z), 64), lineMat(C.slate, 0.6, 0.3), true));
        const mv = st.visited.includes(mid), mu = st.unlocked(mid);
        // a moon's name shows only up close, or when it or its planet is the one in view
        const focus = st.sel === mid || st.sel === id || st.here === mid || st.here === id;
        label(BODIES[mid].name, V(mp.x, mp.y + mr + 0.1, mp.z), 'moon ' + (st.sel === mid ? 'sel ' : '') + (st.here === mid ? 'here ' : '') + (mv ? 'vis' : mu ? 'un' : 'lock'), '', focus ? 0 : 7);
        picks.push({ id: mid, p: mp, w: 0.8 });
      });
      const vis = st.visited.includes(id), un = st.unlocked(id), here = st.here === id || BODIES[st.here] && BODIES[st.here].parent === id, sel = st.sel === id;
      const b = BODIES[id];
      const sub = holo ? `escape ${(Math.sqrt(2 * b.mu / b.R)).toFixed(1)} km/s` : `${b.a < 1.5 ? b.a.toFixed(2) : b.a.toFixed(1)} AU`;
      label(b.name, V(bp.x, bp.y + r * (LOOK[id] && LOOK[id].ring ? 1.25 : 1) + 0.18, bp.z), (sel ? 'sel ' : '') + (st.here === id ? 'here ' : '') + (vis ? 'vis' : un ? 'un' : 'lock'), sub);
      picks.push({ id, p: bp.clone(), w: 1 });
      if (here) { g.add(ribbon(circle(V(bp.x, bp.y, bp.z), r * (LOOK[id] && LOOK[id].ring ? 2.6 : 1.9), 64), lineMat(C.verm, 1.6, 1), true)); }
    }
    // the route: from here to where the target will be when the ship arrives
    const sysOf = id => id && BODIES[id].kind === 'moon' ? BODIES[id].parent : id;
    const hs = sysOf(st.here), ts = sysOf(st.sel);
    const okEnd = id => id === 'sol' || EL[id];
    if (st.route && hs && ts && hs !== ts && okEnd(hs) && okEnd(ts)) {
      let A = null, B = null;
      if (hs !== 'sol') { const from = sq(helio(hs, date)); A = V(from[0], from[1] + depth(from[0], from[2]), from[2]); }
      if (ts !== 'sol') { const to = sq(helio(ts, date + st.days * 864e5)); B = V(to[0], to[1] + depth(to[0], to[2]), to[2]); }
      // the Sun: the ship reaches its closest pass on the far side, half an orbit later
      const near = (o, k) => V(-o.x, 0, -o.z).setLength(SUN_R * k);
      if (!A) A = near(B, 1.7); if (!B) B = near(A, 1.7);
      const pts = [];
      // a transfer orbit goes round the Sun: sweep the angle, ease the radius
      const a0 = Math.atan2(A.z, A.x), r0 = Math.hypot(A.x, A.z); let a1 = Math.atan2(B.z, B.x); const r1 = Math.hypot(B.x, B.z);
      let da = a1 - a0; while (da < 0) da += Math.PI * 2; if (da < 1) da += Math.PI * 2 * 0; // prograde, the way the planets go
      for (let k = 0; k <= 120; k++) { const f = k / 120, e = f * f * (3 - 2 * f), a = a0 - da * f * 0 + da * f, rr = r0 + (r1 - r0) * e;
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr; pts.push(V(x, holo ? depth(x, z) + 0.08 + Math.sin(Math.PI * f) * 0.3 : Math.sin(Math.PI * f) * 0.35 + A.y * (1 - f) + B.y * f, z)); }
      g.add(ribbon(pts, lineMat(C.verm, 2.2, 1, 0.22, 0.14)));
      const ghost = st.sel === 'sol' ? SUN_R * 0.5 : size(st.sel);
      g.add(ribbon(circle(B, ghost * 1.9, 48), lineMat(C.verm, 1.4, 0.9, 0.06, 0.06), true));
      label('Arrival', B.clone().add(V(0, -ghost - 0.25, 0)), 'arr', st.arrTxt);
    }
    // the ship, where it is
    return g;
  }
  function circle(c, r, n) { const p = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; p.push(V(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r)); } return p; }

  // ---------- the stars near the Sun ----------
  // galactic coordinates from the sky frame: G2S maps galactic to the sky map, so its transpose maps back
  const toGal = v => [G2S[0] * v[0] + G2S[3] * v[1] + G2S[6] * v[2], G2S[1] * v[0] + G2S[4] * v[1] + G2S[7] * v[2], G2S[2] * v[0] + G2S[5] * v[1] + G2S[8] * v[2]];
  const srho = d => 3.1 * Math.sqrt(d);
  const sPos = (g3, d) => { const k = srho(d) / Math.max(d, 1e-6); return V(g3[0] * d * k, g3[2] * d * k, -g3[1] * d * k); };
  // where a world's star really is on the sky, in the galaxy's frame
  const sx = a => (a[0] < 0 || Object.is(a[0], -0) ? -1 : 1) * (Math.abs(a[0]) + a[1] / 60 + a[2] / 3600);
  const galOf = id => { const b = BODIES[id]; const ra = sx(b.ra) * 15 * D2R, de = sx(b.dec) * D2R; const eq = [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)];
    const E2G = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
    return E2G.map(r => r[0] * eq[0] + r[1] * eq[1] + r[2] * eq[2]); };
  function buildStars(st) {
    const g = new THREE.Group(), holo = view.style === 2;
    const C = { cream: 0xf2e8d3, verm: 0xe0592f, slate: 0x7c8a9c, ...PAL };
    for (const r of [5, 10, 20, 40]) { g.add(ribbon(circle(V(0, 0, 0), srho(r), 160), lineMat(holo ? 0x9fd0ff : C.slate, 0.8, holo ? 0.45 : 0.4, 0.1, 0.18), true)); label(r + ' ly', V(srho(r) * 0.71, 0, srho(r) * 0.71), 'au'); }
    const B = brightStars(), list = [];
    const named = { 'Sirius': 1, 'Procyon': 1, 'Altair': 1, 'Vega': 1, 'Fomalhaut': 1, 'Arcturus': 1, 'Pollux': 1, '61 Cyg': 1 };
    const pushStar = (gal, d, m, K, name, cls, sub) => {
      if (d > 45) return;
      const P = sPos(gal, d), M = m - 5 * Math.log10(d / 32.616);           // absolute magnitude
      const s = Math.max(3, 15 - M * 1.2), c = kelvin(K);
      list.push({ p: [P.x, P.y, P.z], c: c.map(x => x * 1.1), s: s * 2.2 });
      // a stem down to the plane of the galaxy, so you can read how far above or below it a star is: only for the named ones
      if (name) {
        g.add(ribbon([P, V(P.x, 0, P.z)], lineMat(holo ? 0x9fd0ff : C.slate, 0.7, holo ? 0.45 : 0.5)));
        g.add(ribbon(circle(V(P.x, 0, P.z), 0.12, 20), lineMat(holo ? 0x9fd0ff : C.slate, 0.8, 0.6), true));
      }
      if (name && name.trim()) label(name, P.clone().add(V(0, 0.45, 0)), cls, sub);
    };
    const FAM = [[-1.46, 8.6, 'Sirius'], [0.34, 11.46, 'Procyon'], [0.03, 25.04, 'Vega'], [-0.05, 36.66, 'Arcturus'], [0.77, 16.73, 'Altair'], [1.16, 25.13, 'Fomalhaut'], [1.14, 33.78, 'Pollux']];
    for (let i = 0; i < N_BRIGHT; i++) { const o = i * 6, d = B[o + 3]; if (d > 45) continue;
      const f = FAM.find(q => Math.abs(q[0] - B[o + 4]) < 0.2 && Math.abs(q[1] - d) < 0.4);
      pushStar(toGal([B[o], B[o + 1], B[o + 2]]), d, B[o + 4], B[o + 5], f ? f[2] : '', 'fs', f ? d.toFixed(1) + ' ly' : ''); }
    // the destinations
    const dest = { proxb: 'Proxima Centauri', barnb: 'Barnard\u2019s Star', epserib: 'Epsilon Eridani', tauf: 'Tau Ceti', trap1e: 'TRAPPIST-1' };
    for (const e of EXTRA) { const l = e.l * D2R, b = e.b * D2R; pushStar([Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)], e.ly, e.V, e.K); }
    for (const [id, nm] of Object.entries(dest)) {
      const b = BODIES[id]; if (!b || b.ra == null) continue;
      const P = sPos(galOf(id), b.ly);
      const sel = st.sel === id, vis = st.visited.includes(id);
      label(nm, P.clone().add(V(0, 0.55, 0)), (sel ? 'sel ' : '') + (vis ? 'vis' : 'un'), `${b.ly} ly · ${b.name}`);
      picks.push({ id, p: P.clone(), w: 1 });
      g.add(ribbon([P, V(P.x, 0, P.z)], lineMat(sel ? C.verm : C.cream, 0.9, sel ? 0.9 : 0.55)));
      g.add(ribbon(circle(V(P.x, 0, P.z), 0.16, 24), lineMat(sel ? C.verm : C.cream, 1, sel ? 0.9 : 0.6), true));
      if (sel) { const pts = []; for (let k = 0; k <= 60; k++) { const f = k / 60; pts.push(V(P.x * f, P.y * f + Math.sin(Math.PI * f) * 0.6, P.z * f)); } g.add(ribbon(pts, lineMat(C.verm, 2.2, 1, 0.3, 0.18))); }
    }
    // the Sun
    list.push({ p: [0, 0, 0], c: [1, 0.92, 0.75], s: 26 });
    label('The Sun', V(0, 0.55, 0), 'here', 'and every planet you have visited');
    picks.push({ id: 'heliopausa', p: V(0, 0, 0), w: 0 }, { id: '@here', p: V(0, 0, 0), w: 0 });
    g.add(points(list, 1, true));
    return g;
  }

  // ---------- a pack's own galaxy (st.chart): regions, routes and worlds in their places on its map ----------
  function buildPackGalaxy(st) {
    const M = st.chart, g = new THREE.Group(), C = { cream: 0xf2e8d3, verm: 0xe0592f, slate: 0x7c8a9c, soft: 0xb9b0a0, ...PAL }, U = M.unit;
    const at = (x, y, h = 0) => V((x - M.centre[0]) / U, h, (y - M.centre[1]) / U);
    let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * rnd()); };
    // the disc: two broad arms and two thin ones, blue where stars are young, a warm swollen middle
    const list = [], glow = [], arms = [[0.4, 1], [0.4 + Math.PI, 1], [0.4 + Math.PI * 0.5, 0.45], [0.4 + Math.PI * 1.5, 0.45]], R0 = 3.2, R1 = 20.5, wind = 1 / Math.tan(17 * D2R);
    for (let k = 0; k < 36000; k++) {
      let x, z, y, c, s;
      if (k % 9 === 0) { const r = Math.abs(gauss()) * 1.7, a = rnd() * 6.283; x = Math.cos(a) * r; z = Math.sin(a) * r; y = gauss() * 0.5 * Math.exp(-r * 0.4); c = [0.75, 0.62, 0.46]; s = 1.4 + rnd() * 1.8; }
      else {
        const m = arms[Math.floor(rnd() * 4)], r = R0 + Math.pow(rnd(), 0.75) * (R1 - R0), loose = rnd() < 0.3 ? 0.75 : 0.17, a = m[0] + Math.log(r / R0) * wind + gauss() * loose * (1.3 - m[1] * 0.4);
        x = Math.cos(a) * r; z = Math.sin(a) * r; y = gauss() * 0.12; const young = rnd() < 0.5 * m[1];
        c = young ? [0.5, 0.7, 1] : [0.95, 0.86, 0.74]; s = (young ? 1.9 : 1.3) + rnd() * 1.5; if (rnd() < 0.02 * m[1]) { c = [1, 0.42, 0.62]; s = 3.4; }
        const f = 1 - Math.pow(r / R1, 3) * 0.6; c = c.map(v => v * f);
      }
      list.push({ p: [x, y, z], c: c.map(v => v * 0.34), s });
    }
    for (let k = 0; k < 1500; k++) {
      const m = arms[Math.floor(rnd() * 4)], r = R0 + Math.pow(rnd(), 0.8) * (R1 - R0 - 1), a = m[0] + Math.log(r / R0) * wind + gauss() * 0.13, f = m[1] * (1 - Math.pow(r / R1, 2) * 0.7);
      glow.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], c: (rnd() < 0.6 ? [0.014, 0.026, 0.05] : [0.034, 0.022, 0.034]).map(v => v * f), s: 40 + rnd() * 46 });
    }
    for (let k = 0; k < 150; k++) { const r = Math.abs(gauss()) * 1.5, a = rnd() * 6.283; glow.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], c: [0.036, 0.027, 0.016], s: 40 + rnd() * 44 }); }
    g.add(points(list, 1, true)); g.add(points(glow, 1, true));
    // the grid of the map, five thousand light-years to a square, only as far as the galaxy goes
    const q = M.square, X = k => M.grid0[0] + k * q, Y = k => M.grid0[1] + k * q, edge = 1530;
    for (let k = -5; k <= 14; k++) { const x = X(k), h = Math.sqrt(Math.max(0, edge * edge - (x - M.centre[0]) ** 2)); if (h > 200) g.add(ribbon([at(x, M.centre[1] - h), at(x, M.centre[1] + h)], lineMat(C.slate, 0.6, 0.2))); }
    for (let k = -9; k <= 12; k++) { const y = Y(k), h = Math.sqrt(Math.max(0, edge * edge - (y - M.centre[1]) ** 2)); if (h > 200) g.add(ribbon([at(M.centre[0] - h, y), at(M.centre[0] + h, y)], lineMat(C.slate, 0.6, 0.2))); }
    // the regions: a smooth curve through the measured edge
    const rim = (e, a) => { const n = e.length; let i = n - 1; for (let k = 0; k < n; k++) if (a >= e[k][0]) i = k; const p = k => { const m = e[(k % n + n) % n]; return [m[0] + 360 * Math.floor(k / n), m[1]]; };
      const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2), t = (a - p1[0]) / (p2[0] - p1[0]), m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]);
      return (2 * t ** 3 - 3 * t * t + 1) * p1[1] + (t ** 3 - 2 * t * t + t) * m1 + (3 * t * t - 2 * t ** 3) * p2[1] + (t ** 3 - t * t) * m2; };
    const curve = e => { const o = []; for (let k = 0; k < 240; k++) { const a = k * 1.5, r = rim(e, a); o.push(at(M.centre[0] + Math.cos(a * D2R) * r, M.centre[1] + Math.sin(a * D2R) * r)); } return o; };
    const selR = st.sel && BODIES[st.sel].region, n = M.regions.length;
    M.regions.forEach((r, i) => {
      const pts = curve(r.edge), on = selR && selR.replace(/ Worlds$/, '') === r.name;
      const sh = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(v => new THREE.Vector2(v.x, v.z)))), new THREE.MeshBasicMaterial({ color: C.cream, transparent: true, opacity: 0.018, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      sh.rotation.x = Math.PI / 2; sh.position.y = -0.02; sh.renderOrder = 1; g.add(sh);
      g.add(ribbon(pts, lineMat(on ? C.verm : C.cream, on ? 1.5 : 1, on ? 0.75 : 0.26 + 0.05 * (n - i)), true));
      const a = r.at, d = rim(r.edge, a), l = i ? d - (d - rim(M.regions[i - 1].edge, a)) * 0.5 : 0;
      label(r.name, at(M.centre[0] + Math.cos(a * D2R) * l, M.centre[1] + Math.sin(a * D2R) * l), 'zone rg' + (on ? ' on' : ''));
    });
    // the five great routes
    for (const [name, w] of M.routes) {
      const c = new THREE.CatmullRomCurve3(w.map(v => at(v[0], v[1], 0.02)), false, 'centripetal').getPoints(90);
      g.add(ribbon(c, lineMat(C.soft, 1.3, 0.6)));
    }
    // the worlds, each on a stem over its true place
    for (const id of st.pack || []) {
      const b = BODIES[id], o = M.apart[id] || [0, 1.2, 0], F = at(b.map[0], b.map[1]), P = V(F.x + o[0], o[1], F.z + o[2]), sel = st.sel === id, here = st.here === id, vis = st.visited.includes(id);
      const r = 0.4 + 0.11 * Math.log2(Math.max(1, b.R / 2000)), k = lineMat(sel ? C.verm : C.cream, sel ? 1.6 : 1, sel ? 1 : 0.6);
      g.add(ball(P, r, id, b.tilt || 0)); g.add(ribbon([V(P.x, P.y, P.z), F], k)); g.add(ribbon(circle(F, 0.13, 24), k, true));
      label(b.name, P.clone().add(V(0, r * 1.45 + 0.12, 0)), here ? 'here' : (sel ? 'sel ' : '') + (vis ? 'vis' : 'un'), sel || here ? b.region + (b.off ? '' : ' \u00b7 ' + b.grid) : '');
      picks.push({ id, p: P.clone(), w: 1 }); if (here) picks.push({ id: '@here', p: P.clone(), w: 0 });
      if (sel && st.here && BODIES[st.here].map && !here) {
        const h = BODIES[st.here], q0 = M.apart[st.here] || [0, 1.2, 0], A = at(h.map[0], h.map[1]).add(V(q0[0], q0[1], q0[2])), pts = [], D = A.distanceTo(P);
        for (let j = 0; j <= 70; j++) { const f = j / 70; pts.push(V(A.x + (P.x - A.x) * f, A.y + (P.y - A.y) * f + Math.sin(Math.PI * f) * (0.6 + D * 0.12), A.z + (P.z - A.z) * f)); }
        g.add(ribbon(pts, lineMat(C.verm, 2.2, 1, 0.3, 0.18)));
      }
    }
    if (!picks.some(p => p.id === '@here')) picks.push({ id: '@here', p: V(0, 0, 0), w: 0 });
    label(M.title, at(M.centre[0], M.centre[1] - 1610), 'zone', M.sub);
    return g;
  }

  // ---------- the Milky Way ----------
  function buildGalaxy(st) {
    const g = new THREE.Group(); const list = [];
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * rnd()); };
    const K = 1 / 2600; // 1 unit = 2,600 light-years
    // four arms wound at about 12°, a bar 27,000 ly long, the Sun 26,000 ly out in the Orion Spur
    const arms = [[0, 1], [Math.PI / 2, 0.55], [Math.PI, 1], [Math.PI * 1.5, 0.55]];
    for (let k = 0; k < 42000; k++) {
      let x, z, c, s;
      const pick = rnd();
      if (pick < 0.12) { // the bar and bulge
        const t = gauss() * 0.5, w = gauss() * 0.16; const ba = 0.48; x = (t * Math.cos(ba) - w * Math.sin(ba)) * 13500 * K * 1.3; z = (t * Math.sin(ba) + w * Math.cos(ba)) * 13500 * K * 1.3;
        c = [0.62, 0.48, 0.32]; s = 1.6 + rnd() * 2;
      } else {
        const arm = arms[Math.floor(rnd() * 4)]; const r = 6000 + Math.pow(rnd(), 0.8) * 46000; const th = arm[0] + Math.log(r / 6000) / Math.tan(12 * D2R) + gauss() * 0.18 * (1.2 - arm[1] * 0.5);
        const rr = r * (1 + gauss() * 0.05); x = Math.cos(th) * rr * K; z = Math.sin(th) * rr * K;
        const young = rnd() < 0.35 * arm[1]; c = young ? [0.6, 0.75, 1] : [1, 0.9, 0.75]; s = (young ? 2.2 : 1.4) + rnd() * 1.6;
        if (rnd() < 0.03 * arm[1]) { c = [1, 0.45, 0.6]; s = 3.5; }
      }
      list.push({ p: [x, gauss() * 300 * K, z], c: c.map(v => v * 0.42), s: s * 1.15 });
    }
    g.add(points(list, 1, true));
    // the light of the stars too faint to count: a broad glow along the arms and a bright bulge
    const glow = [];
    for (let k = 0; k < 1400; k++) {
      const arm = arms[Math.floor(rnd() * 4)]; const r = 5000 + Math.pow(rnd(), 0.9) * 42000; const th = arm[0] + Math.log(r / 6000) / Math.tan(12 * D2R) + gauss() * 0.12;
      const young = rnd() < 0.25 * arm[1];
      glow.push({ p: [Math.cos(th) * r * K, 0, Math.sin(th) * r * K], c: young ? [0.022, 0.03, 0.05] : [0.04, 0.03, 0.02], s: 34 + rnd() * 40 });
    }
    for (let k = 0; k < 160; k++) { const t = gauss() * 0.45, w = gauss() * 0.2, ba = 0.48; glow.push({ p: [(t * Math.cos(ba) - w * Math.sin(ba)) * 6.5, 0, (t * Math.sin(ba) + w * Math.cos(ba)) * 6.5], c: [0.035, 0.026, 0.016], s: 70 + rnd() * 60 }); }
    g.add(points(glow, 1, true));
    // the Sun, in the Orion Spur, between the Perseus and Sagittarius arms
    const sun = V(26000 * K * Math.cos(2.62), 0.02, 26000 * K * Math.sin(2.62));
    g.add(points([{ p: [sun.x, sun.y, sun.z], c: [1, 0.9, 0.7], s: 18 }], 1, true));
    g.add(ribbon(circle(sun, 0.55, 48), lineMat(PAL.verm || 0xe0592f, 1.6, 1), true));
    label('You are here', sun.clone().add(V(0, 0.7, 0)), 'here', '26,000 ly from the centre');
    label('Galactic centre', V(0, 1.2, 0), st.sel === 'sgra' ? 'sel' : st.visited.includes('sgra') ? 'vis' : 'un', 'Sagittarius A*, a black hole of 4 million Suns');
    g.add(ribbon([sun, V(0, 0.05, 0)], lineMat(PAL.verm || 0xe0592f, 1.6, 0.9, 0.3, 0.2)));
    // Andromeda, in its true direction from the Sun (galactic longitude 121°, latitude −22°), much nearer and
    // smaller than it really is: at this scale it would sit 960 units away and be twice the Milky Way's size
    const cdir = V(-sun.x, 0, -sun.z).normalize(), side = V(cdir.z, 0, -cdir.x), lA = 121.2 * D2R, bA = -21.6 * D2R;
    const dA = cdir.clone().multiplyScalar(Math.cos(bA) * Math.cos(lA)).add(side.clone().multiplyScalar(Math.cos(bA) * Math.sin(lA))).add(V(0, Math.sin(bA), 0)).normalize();
    const and = sun.clone().add(dA.clone().multiplyScalar(27));
    g.add(buildAndromeda(and, dA, rnd, gauss));
    g.add(ribbon([sun, and], lineMat(PAL.soft || 0xb9b0a0, 1.2, 0.35, 0.25, 0.35)));
    label('Andromeda', and.clone().add(V(0, 6, 0)), st.sel === 'andromeda' ? 'sel' : st.visited.includes('andromeda') ? 'vis' : 'un', '2.5 million ly · drawn much nearer');
    // Gaia BH1, the nearest known black hole: in its true direction (galactic longitude 22.6°, latitude +18°), but drawn
    // five times farther out than it is, or it would hide under the Sun's own mark (1,560 ly is 0.6 of a unit here)
    const lG = 22.63 * D2R, bG = 18.05 * D2R;
    const dG = cdir.clone().multiplyScalar(Math.cos(bG) * Math.cos(lG)).add(side.clone().multiplyScalar(Math.cos(bG) * Math.sin(lG))).add(V(0, Math.sin(bG), 0)).normalize();
    const gbh = sun.clone().add(dG.multiplyScalar(3));
    if (BODIES.gaiabh1) {
      const selG = st.sel === 'gaiabh1', visG = st.visited.includes('gaiabh1');
      g.add(points([{ p: [gbh.x, gbh.y, gbh.z], c: [0.75, 0.82, 1], s: 9 }], 1, true));
      g.add(ribbon(circle(gbh, 0.28, 32), lineMat(selG ? (PAL.verm || 0xe0592f) : (PAL.cream || 0xf2e8d3), 1.2, selG ? 1 : 0.7), true));
      g.add(ribbon([sun, gbh], lineMat(PAL.soft || 0xb9b0a0, 1, 0.4, 0.2, 0.2)));
      label('Gaia BH1', gbh.clone().add(V(0, -1.5, 0)), selG ? 'sel' : visG ? 'vis' : 'un', '1,560 ly · drawn farther out');
      picks.push({ id: 'gaiabh1', p: gbh.clone(), w: 1 });
    }
    const hereP = st.here === 'sgra' ? V(0, 0, 0) : st.here === 'andromeda' ? and.clone() : st.here === 'gaiabh1' ? gbh.clone() : sun.clone();
    picks.push({ id: 'sgra', p: V(0, 0, 0), w: 1 }, { id: 'andromeda', p: and.clone(), w: 1 }, { id: '@here', p: hereP, w: 0 });
    label('The Milky Way', V(0, 0, 50000 * K + 1.5), 'zone', 'about 100,000 light-years across');
    return g;
  }

  // Andromeda (M31): a big bulge, a dusty disc with a ring of young stars about 30,000 ly out, and two
  // companions, M32 and M110. Seen from the Sun its disc is tipped 77° from face-on
  function buildAndromeda(c, d, rnd, gauss) {
    const g = new THREE.Group(), R = 5.5, list = [], glow = [];
    // the disc's axes: its pole 77° from the line to the Sun, turned 38° (its position angle on our sky)
    let up = V(0, 1, 0).sub(d.clone().multiplyScalar(d.y)).normalize();
    up.applyAxisAngle(d, 38 * D2R);
    const pole = d.clone().negate().multiplyScalar(Math.cos(77 * D2R)).add(up.clone().multiplyScalar(Math.sin(77 * D2R))).normalize();
    const ex = V().crossVectors(pole, d).normalize(), ez = V().crossVectors(ex, pole).normalize();
    const at = (x, y, z) => [c.x + ex.x * x + pole.x * y + ez.x * z, c.y + ex.y * x + pole.y * y + ez.y * z, c.z + ex.z * x + pole.z * y + ez.z * z];
    for (let k = 0; k < 2600; k++) {   // the bulge: old, yellow stars
      const r = Math.abs(gauss()) * R * 0.13, a = rnd() * 6.283, h = gauss() * R * 0.07;
      list.push({ p: at(Math.cos(a) * r, h, Math.sin(a) * r), c: [1, 0.84, 0.6].map(v => v * 0.5), s: 1.4 + rnd() * 1.8 });
    }
    for (let k = 0; k < 8000; k++) {   // the disc: two wound arms, a bright ring of young stars, a dark lane inside it
      const kind = rnd(); let r, a;
      if (kind < 0.28) { r = R * (0.5 + gauss() * 0.035); a = rnd() * 6.283; }
      else if (kind < 0.75) { r = R * (0.14 + Math.pow(rnd(), 0.9) * 0.9); a = (rnd() < 0.5 ? 0 : Math.PI) + Math.log(r / (R * 0.14)) / Math.tan(14 * D2R) + gauss() * 0.22; }
      else { r = Math.min(R * 1.1, R * 0.1 - Math.log(1 - rnd() * 0.98) * R * 0.24); a = rnd() * 6.283; }
      if (Math.abs(r - R * 0.41) < R * 0.03 && rnd() < 0.8) continue;   // the dust lane
      const blue = r > R * 0.42 && rnd() < 0.5, ring = kind < 0.28;
      let col = blue ? [0.62, 0.76, 1] : [1, 0.88, 0.7], sz = (blue ? 1.9 : 1.3) + rnd() * 1.4;
      if (ring && rnd() < 0.06) { col = [1, 0.46, 0.6]; sz = 3; }
      list.push({ p: at(Math.cos(a) * r, gauss() * R * 0.012, Math.sin(a) * r), c: col.map(v => v * 0.5), s: sz });
    }
    for (let k = 0; k < 90; k++) { const r = Math.pow(rnd(), 0.7) * R * 0.8, a = rnd() * 6.283; glow.push({ p: at(Math.cos(a) * r, 0, Math.sin(a) * r), c: [0.035, 0.03, 0.026], s: 40 + rnd() * 40 }); }
    for (let k = 0; k < 14; k++) glow.push({ p: at(gauss() * R * 0.05, 0, gauss() * R * 0.05), c: [0.06, 0.045, 0.028], s: 60 + rnd() * 50 });
    // M32, small and round, just off the disc; M110, a fainter oval further out
    for (const [x, z, n, w] of [[R * 0.12, -R * 0.34, 260, 0.035], [-R * 0.08, R * 0.62, 420, 0.08]]) {
      for (let k = 0; k < n; k++) list.push({ p: at(x + gauss() * R * w, gauss() * R * w * 0.7, z + gauss() * R * w * 1.4), c: [1, 0.88, 0.7].map(v => v * 0.4), s: 1.2 + rnd() * 1.2 });
      glow.push({ p: at(x, 0, z), c: [0.03, 0.025, 0.018], s: 26 });
    }
    g.add(points(list, 1, true)); g.add(points(glow, 1, true));
    return g;
  }

  // ---------- frame ----------
  function build(st) {
    for (const k of Object.keys(groups)) if (groups[k] && groups[k].isObject3D) scene.remove(groups[k]);
    labels.forEach(l => l.el.remove()); labels.length = 0; picks.length = 0;
    groups = {}; bodies.length = 0;
    const g = view.scale === 'sun' ? buildSun(st) : view.scale === 'stars' ? buildStars(st) : view.scale === 'pack' ? buildPackGalaxy(st) : buildGalaxy(st);
    groups.main = g; scene.add(g); built = true;
  }
  // the camera for this frame: the main renderer needs it first, to paint the worlds where this layer expects them
  function camUpdate() {
    const [cw, ch, pr] = G.size(); res.set(cw * pr, ch * pr);
    cam.aspect = cw / ch; cam.updateProjectionMatrix();
    const t = view.target, ce = Math.cos(view.el);
    cam.position.set(t.x + Math.cos(view.az) * ce * view.dist, t.y + Math.sin(view.el) * view.dist, t.z + Math.sin(view.az) * ce * view.dist);
    cam.lookAt(t);
    // the chart can sit off-centre, to leave room for the card
    cam.setViewOffset(cw, ch, view.offX || 0, view.offY || 0, cw, ch);
    cam.updateMatrixWorld();
  }
  // a world on the screen: centre, radius in pixels, its axes and the way to the Sun in the camera's frame
  const _v = new THREE.Vector3(), _q = new THREE.Vector3();
  function shown() {
    const [cw, ch] = G.size(), out = [], E = cam.matrixWorldInverse.elements, k = cam.projectionMatrix.elements[5] * ch / 2;
    const rot = v => [E[0] * v[0] + E[4] * v[1] + E[8] * v[2], E[1] * v[0] + E[5] * v[1] + E[9] * v[2], E[2] * v[0] + E[6] * v[1] + E[10] * v[2]];
    const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (const b of bodies) {
      _v.copy(b.p).applyMatrix4(cam.matrixWorldInverse); const w = -_v.z; if (w < 0.05) continue;
      _q.copy(b.p).project(cam); const x = (_q.x + 1) / 2 * cw, y = (1 - _q.y) / 2 * ch, R = b.r * k / w;
      if (x < -R * 3 || x > cw + R * 3 || y < -R * 3 || y > ch + R * 3) continue;
      // the pole, tipped by the world's obliquity; the other two axes square to it
      const t = b.tilt * Math.PI / 180, ya = [Math.sin(t), Math.cos(t), 0], xa = nrm(cross([0, 0, 1], ya)), za = cross(xa, ya);
      const L = b.id === 'sol' ? [0, 0, 1] : nrm(rot([-b.p.x, -b.p.y, -b.p.z]));
      out.push({ id: b.id, x, y, R, w, B: [nrm(rot(xa)), nrm(rot(ya)), nrm(rot(za))], L });
    }
    return out.sort((a, b) => b.w - a.w);
  }
  function frame(W, H) {
    const [cw, ch, pr] = G.size();
    scene.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.uPR) o.material.uniforms.uPR.value = pr; });
    camUpdate();
    G.renderWith(scene, cam);
    for (const l of labels) {
      const v = l.p.clone().project(cam); const x = (v.x + 1) / 2 * cw, y = (1 - v.y) / 2 * ch;
      const av = view.avoid, under = av && x > av[0] && x < av[2] && y > av[1] && y < av[3] + 24;   // never over the card
      const on = v.z < 1 && x > -60 && x < cw + 60 && y > -20 && y < ch + 20 && !under && !(l.near && cam.position.distanceTo(l.p) > l.near);
      l.el.style.display = on ? '' : 'none'; if (on) l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
  // the world nearest a tap, within about a fingertip
  function pick(x, y) {
    const [cw, ch] = G.size(); let best = null, bd = 46;
    for (const q of picks) {
      if (!q.w) continue;
      const v = q.p.clone().project(cam); if (v.z >= 1) continue;
      const d = Math.hypot((v.x + 1) / 2 * cw - x, (1 - v.y) / 2 * ch - y) / q.w;
      if (d < bd) { bd = d; best = q.id; }
    }
    return best;
  }
  // every world that can be picked, and where it is on the screen now
  function spots() {
    const [cw, ch] = G.size();
    return picks.filter(q => q.w).map(q => { const v = q.p.clone().project(cam); return { id: q.id, x: (v.x + 1) / 2 * cw, y: (1 - v.y) / 2 * ch, z: v.z }; }).filter(q => q.z < 1);
  }
  // where a world sits on the chart at this scale (the Sun's place when it isn't on it)
  const posOf = id => { const q = picks.find(p => p.id === id); return q ? q.p.clone() : null; };
  return {
    scene, cam, view, build, frame, pick, spots, camUpdate, shown, posOf, sunR: SUN_R,
    mount: root => { labRoot = root; },
    clear: () => { labels.forEach(l => l.el.remove()); labels.length = 0; }
  };
}
