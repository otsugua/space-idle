// Mecânica orbital: transferências de Hohmann + cónicas ligadas (patched conics).
// É o método usado no planeamento inicial de missões reais.
import { BODIES, AU, MU_SUN, G0 } from './data.js';

const sq = Math.sqrt;

// Planeta "dono" do sistema (a própria, se for planeta)
export const sysOf = id => BODIES[id].kind === 'moon' ? BODIES[id].parent : id;
export const helioA = id => BODIES[sysOf(id)].a;

function park(b) {
  const p = b.park;
  if (p.type === 'ell') {
    const rp = p.rp * b.R, ra = p.ra * b.R;
    return { rp, vp: sq(b.mu * (2 / rp - 2 / (rp + ra))) };
  }
  const r = b.R + p.h;
  return { rp: r, vp: sq(b.mu / r) };
}

// Δv para sair da órbita de estacionamento com excesso hiperbólico vinf (Oberth no periapsis)
function escapeDv(b, vinf) {
  const { rp, vp } = park(b);
  return Math.max(0, sq(vinf * vinf + 2 * b.mu / rp) - vp);
}

function hohmann(mu, r1, r2) {
  const a = (r1 + r2) / 2;
  const v1 = sq(mu / r1), v2 = sq(mu / r2);
  const t1 = sq(mu * (2 / r1 - 1 / a)), t2 = sq(mu * (2 / r2 - 1 / a));
  return { d1: Math.abs(t1 - v1), d2: Math.abs(v2 - t2), t1, t2, t: Math.PI * sq(a * a * a / mu) };
}

// Partida/chegada de uma lua quando o veículo precisa de vinf relativo ao planeta-mãe
function moonEndDv(m, vinfPlanet) {
  const P = BODIES[m.parent];
  const vNeed = sq(vinfPlanet * vinfPlanet + 2 * P.mu / m.r);
  const vM = sq(P.mu / m.r);
  return escapeDv(m, Math.max(0, vNeed - vM));
}

function inSystem(fromId, toId) {
  const A = BODIES[fromId], B = BODIES[toId];
  const P = BODIES[sysOf(fromId)];
  const pp = park(P);
  const r1 = A.kind === 'moon' ? A.r : pp.rp;
  const r2 = B.kind === 'moon' ? B.r : pp.rp;
  const a = (r1 + r2) / 2;
  const vt1 = sq(P.mu * (2 / r1 - 1 / a)), vt2 = sq(P.mu * (2 / r2 - 1 / a));
  const d1 = A.kind === 'moon' ? escapeDv(A, Math.abs(vt1 - sq(P.mu / r1))) : Math.abs(vt1 - pp.vp);
  const d2 = B.kind === 'moon' ? escapeDv(B, Math.abs(sq(P.mu / r2) - vt2)) : Math.abs(vt2 - pp.vp);
  return { dv: d1 + d2, t: Math.PI * sq(a * a * a / P.mu), dist: Math.abs(r2 - r1), helio: false };
}

// The Sun "destination" is a Parker Solar Probe-like orbit round the Sun itself: closest pass
// rp, farthest ra. Arriving or leaving happens at its closest pass, where it is fastest.
const parkerV = b => { const rp = b.park.rp * AU, ra = b.park.ra * AU; return sq(MU_SUN * (2 / rp - 2 / (rp + ra))); };

function interplanetary(fromId, toId) {
  const A = BODIES[fromId], B = BODIES[toId];
  const PA = BODIES[sysOf(fromId)], PB = BODIES[sysOf(toId)];
  const r1 = PA.a * AU, r2 = PB.a * AU;
  const h = hohmann(MU_SUN, r1, r2);
  const end = (b, d, t) => b.kind === 'star' ? Math.abs(parkerV(b) - t) : b.kind === 'moon' ? moonEndDv(b, d) : escapeDv(b, d);
  const d1 = end(A, h.d1, h.t1), d2 = end(B, h.d2, h.t2);
  return { dv: d1 + d2, t: h.t, dist: Math.abs(r2 - r1), helio: true };
}

// Viagem até à heliopausa: cruzeiro a velocidade constante depois de escapar do Sol
function toEdge(fromId, cruise) {
  const PA = BODIES[sysOf(fromId)];
  const dist = (BODIES.heliopausa.a - PA.a) * AU;
  const vEsc = sq(2 * MU_SUN / (PA.a * AU)), vOrb = sq(MU_SUN / (PA.a * AU));
  const vinf = sq(cruise * cruise + vEsc * vEsc) - vOrb; // relativo ao planeta, depois do escape solar
  const A = BODIES[fromId];
  // from the Sun's closest pass the burn is cheap: the Oberth effect at nearly 200 km/s
  const dv = A.kind === 'star' ? Math.max(0, sq(cruise * cruise + vEsc * vEsc) - parkerV(A)) : A.kind === 'moon' ? moonEndDv(A, vinf) : escapeDv(A, vinf);
  return { dv, t: dist / cruise, dist, helio: true };
}

export function engineFor(lvEng, fromId, toId, UPG) {
  let e = UPG.eng.lv[lvEng - 1];
  let note = '';
  // Solar electric propulsion: sunlight falls with 1/r². Past ~3 AU the ship falls back on the best
  // engine it has that doesn't need the Sun (the nuclear rocket, if it has one, or the chemical engine).
  const far = Math.max(helioA(fromId), toId === 'heliopausa' ? 121 : helioA(toId));
  if (e.kind === 'sep' && far > 3) {
    let b = UPG.eng.lv.slice(0, lvEng).filter(x => x.kind === 'chem' || x.kind === 'ntr').pop();
    e = { ...b, mass: e.mass };
    note = `Too little sunlight out here for the electric thrusters: the ${b.kind === 'ntr' ? 'nuclear rocket' : 'chemical engine'} does the burns.`;
  }
  return { ...e, note };
}

export function dryMass(S, UPG) {
  const eng = UPG.eng.lv[S.lv.eng - 1];
  const cap = UPG.tank.lv[S.lv.tank - 1].cap;
  // cabin, structure and the astronaut's supplies: about 12 t
  return 12 + eng.mass + 0.06 * cap + 0.45 * (S.lv.shield - 1);
}

// Opções de viagem: económica (Hohmann) e rápida (mais Δv, menos tempo)
export function plan(S, fromId, toId, UPG) {
  const sameSys = sysOf(fromId) === sysOf(toId) && toId !== 'heliopausa';
  const eng = engineFor(S.lv.eng, fromId, toId, UPG);
  const ve = eng.isp * G0 / 1000; // km/s
  const dry = dryMass(S, UPG);
  const cap = UPG.tank.lv[S.lv.tank - 1].cap;
  const opts = [];
  const mk = (kind, base, f) => {
    let dv = base.dv, t = base.t;
    if (kind === 'fast') {
      // Δv extra ≈ velocidade média adicional para encurtar a viagem (aproximação)
      dv = base.dv + 1.2 * (1 / f - 1) * (base.dist / base.t);
      t = base.t * f;
    }
    const x = dv / ve;
    const minProp = dry * (Math.exp(x) - 1);
    const use = (dry + S.res.prop) * (1 - Math.exp(-x));
    return { kind, dv, days: t / 86400, dist: base.dist, minProp, use, okTank: minProp <= cap, ok: minProp <= S.res.prop + 1e-6, helio: base.helio };
  };
  if (toId === 'heliopausa') {
    const lv = S.lv.eng;
    opts.push(mk('eco', toEdge(fromId, 17), 1));
    opts.push(mk('eco', toEdge(fromId, 17 + 2.7 * lv), 1));
    opts[1].kind = 'fast';
  } else {
    const base = sameSys ? inSystem(fromId, toId) : interplanetary(fromId, toId);
    opts.push(mk('eco', base, 1));
    if (!sameSys) opts.push(mk('fast', base, eng.f));
  }
  return { opts, eng, dry, cap, ve };
}

// Tempo real de jogo (s) para uma viagem de N dias: comprimido com raiz quadrada
export const playSeconds = days => Math.min(1800, 20 + 10 * Math.sqrt(days));

export const deltaVMax = (S, UPG) => {
  const eng = UPG.eng.lv[S.lv.eng - 1];
  const dry = dryMass(S, UPG);
  // the relativistic rocket equation: the same as Tsiolkovsky's at everyday speeds, never above light speed
  const C = 299792.458, ve = eng.isp * G0 / 1000;
  return C * Math.tanh(ve / C * Math.log((dry + S.res.prop) / dry));
};
