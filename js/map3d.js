// The 3D chart: the Solar System with its real orbits, the stars near the Sun, and the Milky Way.
// Drawn by the same three.js renderer as the ship, so it gets the same print (or photographic) finish.
// Distances are squeezed (logarithmic for the planets, square-root for the stars); sizes are enlarged.
import { BODIES } from './data.js';
import { BODY_COLOR, LOOK } from './gl.js';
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

export function createMap3D(G, R) {
  const THREE = G.THREE;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 4000);
  const view = { az: -0.6, el: 0.62, dist: 26, target: V(0, 0, 0), style: 1, scale: 'sun' };
  const res = new THREE.Vector2(1, 1);
  const tex = {};           // planet maps read back from the main renderer
  const labels = [];        // {el, p (Vector3), cls, off}
  const picks = [];         // {id, p}: what a tap can choose
  let groups = {}, built = false, labRoot = null;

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
  function label(text, p, cls = '', sub = '') {
    const el = document.createElement('div'); el.className = 'ml ' + cls; el.innerHTML = `<b>${text}</b>${sub ? `<i>${sub}</i>` : ''}`;
    labRoot.appendChild(el); const o = { el, p: p.clone ? p : V(...p), scale: view.scale }; labels.push(o); return o;
  }

  // ---------- planet maps ----------
  function grabMaps() {
    for (const id of [...PLANETS, 'lua', 'io', 'europa', 'ganimedes', 'calisto', 'tita', 'encelado', 'tritao', 'miranda']) {
      if (tex[id] || !LOOK[id]) continue;
      const b = R.readBody(id, 512); if (!b) { R.want(id, false); continue; }
      const c = document.createElement('canvas'); c.width = b.w; c.height = b.h;
      const im = c.getContext('2d').createImageData(b.w, b.h);
      for (let y = 0; y < b.h; y++) im.data.set(b.px.subarray((b.h - 1 - y) * b.w * 4, (b.h - y) * b.w * 4), y * b.w * 4);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
      c.getContext('2d').putImageData(im, 0, 0);
      const s = document.createElement('canvas'); s.width = 512; s.height = 256; s.getContext('2d').drawImage(c, 0, 0, 512, 256);
      const t = new THREE.CanvasTexture(s); t.colorSpace = THREE.SRGBColorSpace; tex[id] = t;
      if (groups.mats && groups.mats[id]) { groups.mats[id].map = t; groups.mats[id].color.set(0xffffff); groups.mats[id].needsUpdate = true; }
    }
    return [...PLANETS].every(id => tex[id]);
  }
  const want = () => { for (const id of [...PLANETS, 'lua', 'io', 'europa', 'ganimedes', 'calisto', 'tita', 'encelado', 'tritao', 'miranda']) if (LOOK[id] && !tex[id]) R.want(id, false); };

  // ---------- the Solar System ----------
  const size = id => 0.1 * Math.pow(BODIES[id].R / 1000, 0.42);
  function buildSun(st) {
    const g = new THREE.Group(); groups.mats = {};
    const date = st.date;
    const holo = view.style === 2;
    const C = { cream: 0xf2e8d3, verm: 0xe0592f, slate: 0x7c8a9c, soft: 0xb9b0a0 };
    // the Sun
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 24), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }));
    g.add(sun);
    g.add(points([{ p: [0, 0, 0], c: [1, 0.85, 0.6], s: 120 }, { p: [0, 0, 0], c: [1, 0.95, 0.85], s: 40 }], 1, true));
    const light = new THREE.PointLight(0xfff4e6, 34, 0, 0); g.add(light);
    g.add(new THREE.AmbientLight(0x8090a8, 0.5));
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
    if (holo) { const y0 = depth(0.6, 0) + 0.45; g.children.forEach(o => { if (o === sun || o.isPoints || o.isPointLight) o.position.y = y0; }); }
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
      label('Heliopause', V(nose[0] * rho(120), 1.2, nose[2] * rho(120)), 'zone', '120 AU · where the Sun’s wind ends');
      picks.push({ id: 'heliopausa', p: V(nose[0] * rho(120), 1.2, nose[2] * rho(120)), w: 1 });
    }
    // the worlds, lit by the Sun: enlarged, at their places on this date
    for (const id of PLANETS) {
      const p = sq(helio(id, date)), r = size(id), y = depth(p[0], p[2]);
      const m = new THREE.MeshStandardMaterial({ color: tex[id] ? 0xffffff : new THREE.Color(...(BODY_COLOR[id] || [0.6, 0.6, 0.6])), map: tex[id] || null, roughness: 1, metalness: 0 });
      groups.mats[id] = m;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), m); ball.position.set(p[0], y + r * (holo ? 0.6 : 0), p[2]);
      ball.rotation.z = (BODIES[id].tilt || 0) * D2R; g.add(ball);
      if (LOOK[id] && LOOK[id].ring) {
        const [i0, i1] = LOOK[id].ring, rg = new THREE.RingGeometry(r * i0, r * i1, 128, 1);
        const c = document.createElement('canvas'); c.width = 256; c.height = 4; const x = c.getContext('2d');
        for (let k = 0; k < 256; k++) { const f = k / 255, rr = i0 + (i1 - i0) * f; let a = id === 'saturno' ? (rr < 1.52 ? 0.18 : rr < 1.95 ? 0.85 : rr < 2.03 ? 0.05 : 0.6) : 0.35;
          x.fillStyle = `rgba(${id === 'saturno' ? '226,208,170' : '180,200,210'},${a})`; x.fillRect(k, 0, 1, 4); }
        const rt = new THREE.CanvasTexture(c);
        const uvs = rg.attributes.uv, ps = rg.attributes.position;
        for (let k = 0; k < uvs.count; k++) { const d = Math.hypot(ps.getX(k), ps.getY(k)); uvs.setXY(k, (d / r - i0) / (i1 - i0), 0.5); }
        const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
        ring.position.copy(ball.position); ring.rotation.x = -Math.PI / 2 + (id === 'saturno' ? 0.47 : 1.7); g.add(ring);
      }
      // moons the game visits, on little enlarged orbits
      const moons = Object.keys(BODIES).filter(k => BODIES[k].parent === id && LOOK[k]);
      moons.forEach((mid, j) => {
        const a = 2.0 + j * 0.65, ang = j * 2.1 + date / 864e5 * 0.05, mr = Math.max(0.025, size(mid) * 0.55);
        const mm = new THREE.MeshStandardMaterial({ color: tex[mid] ? 0xffffff : new THREE.Color(...(BODY_COLOR[mid] || [0.6, 0.6, 0.6])), map: tex[mid] || null, roughness: 1 });
        groups.mats[mid] = mm;
        const mb = new THREE.Mesh(new THREE.SphereGeometry(mr, 24, 12), mm); mb.position.set(ball.position.x + Math.cos(ang) * r * a, ball.position.y + Math.sin(ang * 0.7) * r * 0.2, ball.position.z + Math.sin(ang) * r * a); g.add(mb);
        picks.push({ id: mid, p: mb.position.clone(), w: 0.8 });
      });
      const vis = st.visited.includes(id), un = st.unlocked(id), here = st.here === id || BODIES[st.here] && BODIES[st.here].parent === id, sel = st.sel === id;
      const b = BODIES[id];
      const sub = holo ? `escape ${(Math.sqrt(2 * b.mu / b.R)).toFixed(1)} km/s` : `${b.a < 1.5 ? b.a.toFixed(2) : b.a.toFixed(1)} AU`;
      label(b.name, V(ball.position.x, ball.position.y + r + 0.18, ball.position.z), (sel ? 'sel ' : '') + (here ? 'here ' : '') + (vis ? 'vis' : un ? 'un' : 'lock'), sub);
      picks.push({ id, p: ball.position.clone(), w: 1 });
      if (here) { g.add(ribbon(circle(V(ball.position.x, ball.position.y, ball.position.z), r * 1.9, 64), lineMat(C.verm, 1.6, 1), true)); }
    }
    // the route: from here to where the target will be when the ship arrives
    const hs = st.here && (BODIES[st.here].kind === 'moon' ? BODIES[st.here].parent : st.here);
    if (st.sel && hs && EL[hs] && EL[st.sel]) {
      const from = sq(helio(hs, date)), to = sq(helio(st.sel, date + st.days * 864e5));
      const A = V(from[0], from[1] + depth(from[0], from[2]), from[2]), B = V(to[0], to[1] + depth(to[0], to[2]), to[2]);
      const pts = [];
      // a transfer orbit goes round the Sun: sweep the angle, ease the radius
      const a0 = Math.atan2(A.z, A.x), r0 = Math.hypot(A.x, A.z); let a1 = Math.atan2(B.z, B.x); const r1 = Math.hypot(B.x, B.z);
      let da = a1 - a0; while (da < 0) da += Math.PI * 2; if (da < 1) da += Math.PI * 2 * 0; // prograde, the way the planets go
      for (let k = 0; k <= 120; k++) { const f = k / 120, e = f * f * (3 - 2 * f), a = a0 - da * f * 0 + da * f, rr = r0 + (r1 - r0) * e;
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr; pts.push(V(x, holo ? depth(x, z) + 0.08 + Math.sin(Math.PI * f) * 0.3 : Math.sin(Math.PI * f) * 0.35 + A.y * (1 - f) + B.y * f, z)); }
      g.add(ribbon(pts, lineMat(C.verm, 2.2, 1, 0.22, 0.14)));
      const ghost = size(st.sel);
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
  function buildStars(st) {
    const g = new THREE.Group(), holo = view.style === 2;
    const C = { cream: 0xf2e8d3, verm: 0xe0592f, slate: 0x7c8a9c };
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
    const sx = a => (a[0] < 0 || Object.is(a[0], -0) ? -1 : 1) * (Math.abs(a[0]) + a[1] / 60 + a[2] / 3600);
    const galOf = id => { const b = BODIES[id]; const ra = sx(b.ra) * 15 * D2R, de = sx(b.dec) * D2R; const eq = [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)];
      const E2G = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
      return E2G.map(r => r[0] * eq[0] + r[1] * eq[1] + r[2] * eq[2]); };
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
    g.add(points(list, 1, true));
    return g;
  }

  // ---------- the Milky Way ----------
  function buildGalaxy() {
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
    g.add(ribbon(circle(sun, 0.55, 48), lineMat(0xe0592f, 1.6, 1), true));
    label('You are here', sun.clone().add(V(0, 0.7, 0)), 'here', '26,000 ly from the centre');
    label('Galactic centre', V(0, 1.2, 0), 'un', 'Sagittarius A*, a black hole of 4 million Suns');
    g.add(ribbon([sun, V(0, 0.05, 0)], lineMat(0xe0592f, 1.6, 0.9, 0.3, 0.2)));
    label('To Andromeda · 2.5 million ly', V(-22, 2, -10), 'zone');
    label('The Milky Way', V(0, 0, 50000 * K + 1.5), 'zone', 'about 100,000 light-years across');
    return g;
  }

  // ---------- frame ----------
  function build(st) {
    for (const k of Object.keys(groups)) if (groups[k] && groups[k].isObject3D) scene.remove(groups[k]);
    labels.forEach(l => l.el.remove()); labels.length = 0; picks.length = 0;
    groups = { mats: groups.mats };
    const g = view.scale === 'sun' ? buildSun(st) : view.scale === 'stars' ? buildStars(st) : buildGalaxy();
    groups.main = g; scene.add(g); built = true;
  }
  function frame(W, H) {
    const [cw, ch, pr] = G.size(); res.set(cw * pr, ch * pr);
    scene.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.uPR) o.material.uniforms.uPR.value = pr; });
    cam.aspect = cw / ch; cam.updateProjectionMatrix();
    const t = view.target, ce = Math.cos(view.el);
    cam.position.set(t.x + Math.cos(view.az) * ce * view.dist, t.y + Math.sin(view.el) * view.dist, t.z + Math.sin(view.az) * ce * view.dist);
    cam.lookAt(t);
    // the chart sits off-centre, to the left of the panel
    cam.setViewOffset(cw, ch, view.offX || 0, view.offY || 0, cw, ch);
    G.renderWith(scene, cam);
    cam.updateMatrixWorld();
    for (const l of labels) {
      const v = l.p.clone().project(cam); const x = (v.x + 1) / 2 * cw, y = (1 - v.y) / 2 * ch;
      const on = v.z < 1 && x > -60 && x < cw + 60 && y > -20 && y < ch + 20;
      l.el.style.display = on ? '' : 'none'; if (on) l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
  // the world nearest a tap, within about a fingertip
  function pick(x, y) {
    const [cw, ch] = G.size(); let best = null, bd = 46;
    for (const q of picks) {
      const v = q.p.clone().project(cam); if (v.z >= 1) continue;
      const d = Math.hypot((v.x + 1) / 2 * cw - x, (1 - v.y) / 2 * ch - y) / q.w;
      if (d < bd) { bd = d; best = q.id; }
    }
    return best;
  }
  return {
    scene, cam, view, grabMaps, want, build, frame, pick,
    mount: root => { labRoot = root; },
    clear: () => { labels.forEach(l => l.el.remove()); labels.length = 0; }
  };
}
