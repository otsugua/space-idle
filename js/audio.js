// Sound: the on-board radio (two stations) and synthesised effects (Web Audio). Starts only after a tap.
//  01 Drift: ambient, seven pieces composed live by the code; the first darkens as you leave the Sun behind
//  02 Lagrange Nights: synthwave, four original tracks, also composed by the code (the same notes every time)
let ac = null, master = null, musicBus = null, sfxBus = null, verbIn = null, echoIn = null, noiseBuf = null;
let musicOn = false, sfxOn = false, timer = 0, vol = 0.8;

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const rnd = Math.random;
// a small seeded random generator, so a "track" plays the same notes every time
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };

function impulse(sec, decay) {
  const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
const pan = v => { if (!ac.createStereoPanner) return null; const p = ac.createStereoPanner(); p.pan.value = v; return p; };
// send a voice to a bus, to the reverb and (optionally) the echo, panned
function route(node, bus, p, verb, echo) {
  const pn = p ? pan(p) : null, out = pn || node; if (pn) node.connect(pn);
  out.connect(bus);
  if (verb) { const g = ac.createGain(); g.gain.value = verb; out.connect(g); g.connect(verbIn); }
  if (echo) { const g = ac.createGain(); g.gain.value = echo; out.connect(g); g.connect(echoIn); }
}

export function audioInit() {
  if (ac) return true;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
  master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
  musicBus = ac.createGain(); musicBus.gain.value = 0;
  // a limiter on the music, so no station ever distorts
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.25;
  musicBus.connect(lim); lim.connect(master);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0; sfxBus.connect(master);
  // a large, dark hall of a reverb
  const verb = ac.createConvolver(); verb.buffer = impulse(5.5, 3);
  verbIn = ac.createGain(); verbIn.gain.value = 0.55;
  const verbOut = ac.createGain(); verbOut.gain.value = 0.9;
  verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(musicBus);
  // an echo, darker on every repeat (its time follows the station's tempo)
  echo = ac.createDelay(2); echo.delayTime.value = 1.5;
  const fb = ac.createGain(); fb.gain.value = 0.42;
  const dlf = ac.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2200;
  echoIn = ac.createGain(); echoIn.gain.value = 0.5;
  echoIn.connect(echo); echo.connect(dlf); dlf.connect(fb); fb.connect(echo); dlf.connect(verbIn); dlf.connect(musicBus);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1;
  timer = setInterval(tick, 200);
  return true;
}
let echo = null;

// ===================================================================== 01 · Drift (ambient)
// Seven pieces composed live by the code. The first, Drift, follows your distance from the Sun;
// the others are fixed pieces, seeded so they play the same notes every time.
// Three moods for Drift: warm near the Sun, darker among the giants, sparse in the deep
const MOODS = {
  home: {
    name: 'Sunlit', cut: 1500, bellP: 0.32, chords: [
      { b: 38, n: [57, 61, 64, 66] }, { b: 35, n: [54, 57, 62, 64] },
      { b: 43, n: [55, 59, 61, 66] }, { b: 45, n: [57, 59, 64, 69] }],
    bells: [69, 71, 73, 74, 76, 78, 81, 83, 85]
  },
  outer: {
    name: 'Among the giants', cut: 950, bellP: 0.24, chords: [
      { b: 33, n: [52, 55, 59, 60] }, { b: 41, n: [53, 57, 60, 64] },
      { b: 38, n: [50, 53, 57, 64] }, { b: 40, n: [52, 55, 59, 62] }],
    bells: [64, 67, 69, 71, 72, 74, 76, 79, 81]
  },
  deep: {
    name: 'The deep', cut: 650, bellP: 0.12, chords: [
      { b: 28, n: [52, 54, 59, 66] }, { b: 36, n: [48, 55, 62, 67] }, { b: 35, n: [54, 59, 64, 66] }],
    bells: [71, 76, 78, 83, 88]
  }
};
let mood = 'home', want = 'home', moving = false, au = 1;
const BEAT = 2, BAR = 8; // Drift: seconds per beat, beats per chord

// the station's pieces: chords as a bass note (b) and four voices (n), in MIDI numbers
const AMB = [
  { name: 'Drift', live: true, dur: 352, by: 'Follows your distance from the Sun' },
  { name: 'Terminator Line', by: 'Warm chords at the edge of day', seed: 11, beat: 2.4, bar: 8, dur: 307,
    pad: 'warm', cut: 1700, pv: 0.024, bass: 0.1,
    chords: [{ b: 38, n: [54, 57, 61, 64] }, { b: 43, n: [55, 59, 62, 66] }, { b: 47, n: [54, 57, 62, 66] }, { b: 45, n: [52, 57, 61, 64] }],
    bells: { k: 'ep', n: [66, 69, 71, 73, 74, 76, 78, 81], p: 0.3, v: 0.05 },
    fact: 'The terminator is the line between day and night on a world. On the Moon it creeps across the equator at about 15 km/h.' },
  { name: 'Cassini Division', by: 'Ice glinting in the rings', seed: 23, g: 1.45, beat: 1.6, bar: 8, dur: 294,
    pad: 'glass', cut: 3200, pv: 0.03, bass: 0.07,
    chords: [{ b: 40, n: [56, 59, 63, 70] }, { b: 42, n: [54, 58, 61, 66] }, { b: 37, n: [56, 61, 64, 68] }, { b: 44, n: [56, 59, 63, 66] }],
    arp: { k: 'glint', every: 0.25, pat: [0, 2, 1, 3, 2, 0, 3, 1], oct: 24, v: 0.016, grow: 40, p: 0.85 },
    fact: 'A 4,800 km gap between two of Saturn\'s rings, seen by Giovanni Cassini in 1675. Its inner edge is held in place by the moon Mimas.' },
  { name: 'Night Side', by: 'A low drone and the wind', seed: 37, g: 1.9, beat: 2.5, bar: 8, dur: 300,
    pad: 'warm', cut: 700, pv: 0.022, drone: [36, 43], dv: 0.05,
    chords: [{ b: 36, n: [48, 55, 60, 63] }, { b: 37, n: [49, 56, 61, 65] }, { b: 36, n: [48, 55, 58, 63] }, { b: 34, n: [46, 53, 58, 62] }],
    bells: { k: 'bell', n: [60, 63, 67, 68, 70, 72], p: 0.1, v: 0.05 }, wind: { p: 0.7, v: 0.05 },
    fact: 'On Venus the night side is as hot as the day side, about 460 °C: the thick air carries the heat all the way round.' },
  { name: 'Under Europa', by: 'Muffled, beneath the ice', seed: 53, beat: 1.8, bar: 8, dur: 288,
    pad: 'warm', cut: 480, pv: 0.034, bass: 0.12,
    chords: [{ b: 33, n: [45, 52, 57, 60] }, { b: 29, n: [45, 48, 53, 57] }, { b: 31, n: [47, 50, 55, 59] }, { b: 28, n: [47, 52, 55, 59] }],
    bells: { k: 'drip', n: [79, 81, 84, 86, 88, 91], p: 0.45, v: 0.04 }, pulse: { every: 2, v: 0.16 },
    fact: 'Under an ice shell some 15 to 25 km thick, Europa hides a salty ocean that may hold twice the water of all Earth\'s oceans.' },
  { name: 'Deep Field', by: 'A slow chorale', seed: 71, g: 1.35, beat: 3, bar: 6, dur: 306,
    pad: 'choir', cut: 2400, pv: 0.03, bass: 0.08,
    chords: [{ b: 39, n: [55, 58, 63, 67] }, { b: 44, n: [56, 60, 63, 68] }, { b: 36, n: [55, 60, 63, 67] }, { b: 41, n: [56, 60, 65, 68] }, { b: 46, n: [56, 58, 62, 65] }],
    bells: { k: 'bell', n: [75, 77, 79, 82, 84, 87], p: 0.12, v: 0.045 },
    fact: 'In 1995 Hubble stared at one tiny patch of empty sky for ten days. It found some 3,000 galaxies there.' },
  { name: 'Gravity Assist', by: 'A pulse that builds', seed: 89, beat: 1, bar: 8, dur: 280,
    pad: 'warm', cut: 1400, pv: 0.02, bass: 0.1,
    chords: [{ b: 43, n: [55, 59, 62, 67] }, { b: 40, n: [55, 59, 64, 67] }, { b: 36, n: [55, 60, 64, 67] }, { b: 38, n: [54, 57, 62, 66] }],
    arp: { k: 'pluck', every: 0.5, pat: [0, 1, 2, 3, 2, 1, 3, 2], oct: 12, v: 0.05, grow: 48, p: 1 },
    bells: { k: 'bell', n: [79, 81, 83, 86], p: 0.08, v: 0.035 },
    fact: 'Voyager 2 swung past Jupiter, Saturn and Uranus on its way to Neptune, a line-up of the giants that comes round about every 175 years.' }
];

// ----- the voices
function padVoice(bus, m, t, dur, v, cut, p) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 4.5);
  g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 7);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
  lp.frequency.setValueAtTime(cut * 0.55, t); lp.frequency.linearRampToValueAtTime(cut, t + dur * 0.6); lp.frequency.linearRampToValueAtTime(cut * 0.6, t + dur + 7);
  [['sawtooth', -7], ['triangle', 5], ['sawtooth', 9]].forEach(([type, det]) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = mtof(m); o.detune.value = det + (rnd() - 0.5) * 4;
    o.connect(lp); o.start(t); o.stop(t + dur + 7.5);
  });
  lp.connect(g); route(g, bus, p, 1);
}
// glass: pure tones with a slow shimmer in their loudness
function glassVoice(bus, m, t, dur, v, cut, p) {
  const g = ac.createGain(), tr = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 3); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 6);
  tr.gain.value = 0.75; lfo.frequency.value = 0.18 + rnd() * 0.25; lg.gain.value = 0.25; lfo.connect(lg); lg.connect(tr.gain); lfo.start(t); lfo.stop(t + dur + 6.5);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut;
  [['sine', 0, 1], ['triangle', 1200, 0.25], ['sine', 1902, 0.08]].forEach(([type, c, a]) => {
    const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.value = mtof(m); o.detune.value = c + (rnd() - 0.5) * 6;
    og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 6.5);
  });
  lp.connect(tr); tr.connect(g); route(g, bus, p, 1, 0.3);
}
// choir: two detuned voices through the formants of an open "ah"
function choirVoice(bus, m, t, dur, v, cut, p) {
  const g = ac.createGain(), mix = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 3.5); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 6);
  const bp = (f, q, a) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const ga = ac.createGain(); ga.gain.value = a; b.connect(ga); ga.connect(mix); return b; };
  const f1 = bp(760, 5, 1.6), f2 = bp(1150, 6, 1.1);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; const la = ac.createGain(); la.gain.value = 0.35; lp.connect(la); la.connect(mix);
  const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 4.6 + rnd() * 0.8; vg.gain.value = 9; vib.connect(vg); vib.start(t); vib.stop(t + dur + 6.5);
  [-8, 7].forEach(d => {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; vg.connect(o.detune);
    o.connect(f1); o.connect(f2); o.connect(lp); o.start(t); o.stop(t + dur + 6.5);
  });
  mix.connect(g); route(g, bus, p, 1.2);
}
const PADS = { warm: padVoice, glass: glassVoice, choir: choirVoice };
function ambBass(bus, m, t, dur, v = 0.11) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 5); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 6);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
  [['sine', 0], ['triangle', 12]].forEach(([type, oct]) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = mtof(m + oct); o.connect(lp); o.start(t); o.stop(t + dur + 6.5); });
  lp.connect(g); g.connect(bus);
}
// a drone on a root and its fifth, its filter opening and closing very slowly
function droneVoice(bus, ms, t, dur, v) {
  const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 8); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 8);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 3;
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 160; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t); lfo.stop(t + dur + 8.5);
  ms.forEach(m => [-5, 5].forEach(d => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 8.5); }));
  lp.connect(g); route(g, bus, 0, 0.8);
}
function bell(bus, m, t, v) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
  [[1, 1], [2.005, 0.18], [3.01, 0.06]].forEach(([k, a]) => {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m) * k;
    const og = ac.createGain(); og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + 4);
  });
  route(g, bus, (rnd() - 0.5) * 1.4, 1, 1);
}
// a soft electric piano, with a gentle tremolo
function epNote(bus, m, t, v) {
  const g = ac.createGain(), trm = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(v * 0.3, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
  trm.gain.value = 0.8; l.frequency.value = 4.2; lg.gain.value = 0.2; l.connect(lg); lg.connect(trm.gain); l.start(t); l.stop(t + 3.3);
  [[1, 1], [2, 0.25], [4.01, 0.05]].forEach(([k, a]) => { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine'; o.frequency.value = mtof(m) * k; og.gain.value = a; o.connect(og); og.connect(trm); o.start(t); o.stop(t + 3.3); });
  trm.connect(g); route(g, bus, (rnd() - 0.5), 0.8, 0.5);
}
// a drop of water: a short tone that rises as it rings
function drip(bus, m, t, v) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(mtof(m - 5), t); o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.05);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  o.connect(g); o.start(t); o.stop(t + 0.5); route(g, bus, (rnd() - 0.5) * 1.6, 1.2, 0.8);
}
// a glint: a tiny, high, glassy note
function glint(bus, m, t, v, p) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
  [[1, 1], [3, 0.12]].forEach(([k, a]) => { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine'; o.frequency.value = mtof(m) * k; og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.35); });
  route(g, bus, p, 0.9, 0.7);
}
// a plucked string, its brightness dying away
function pluck(bus, m, t, v, p) {
  const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(mtof(m) * 6, t); lp.frequency.exponentialRampToValueAtTime(mtof(m) * 1.2, t + 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m); o.connect(lp); lp.connect(g); o.start(t); o.stop(t + 1.5);
  route(g, bus, p, 0.6, 0.6);
}
const NOTES = { bell, ep: epNote, drip, glint: (b, m, t, v) => glint(b, m, t, v, (rnd() - 0.5) * 1.2), pluck: (b, m, t, v) => pluck(b, m, t, v, (rnd() - 0.5) * 0.8) };
// wind: filtered noise that swells and fades over a chord
function wind(bus, t, dur, v) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(300, t); bp.frequency.linearRampToValueAtTime(900 + rnd() * 500, t + dur * 0.5); bp.frequency.linearRampToValueAtTime(250, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
  s.connect(bp); bp.connect(g); route(g, bus, (rnd() - 0.5) * 1.2, 0.9); s.start(t, rnd() * 1.5); s.stop(t + dur + 0.1);
}
// a slow, deep heartbeat
function thump(bus, t, v) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.65);
}

// Drift: the live piece, its mood following the distance from the Sun
function driftPlayer(pos) {
  const chord0 = Math.floor((pos || 0) / (BEAT * BAR)), dur = AMB[0].dur;
  let beat = chord0 * BAR, chordI = chord0, chord = null;
  const t0 = ac.currentTime + 0.3 - beat * BEAT;
  echo.delayTime.setTargetAtTime(BEAT * 0.75, ac.currentTime, 0.1);
  return {
    dur, t0,
    schedule(bus, now) {
      while (t0 + beat * BEAT < now + 0.8) {
        const t = t0 + beat * BEAT, tt = beat * BEAT, M = MOODS[mood];
        if (tt >= dur - 7) return;
        if (beat % BAR === 0) {
          // a new chord; the mood changes on chord boundaries so it never jumps
          if (want !== mood) { mood = want; chordI = 0; }
          const C = MOODS[mood].chords;
          chord = C[chordI % C.length]; chordI += rnd() < 0.8 ? 1 : 2;
          const d = Math.min(BEAT * BAR, dur - 7 - tt);
          chord.n.forEach((m, i) => padVoice(bus, m, t, d, 0.026, MOODS[mood].cut, (i / (chord.n.length - 1) - 0.5) * 0.9));
          ambBass(bus, chord.b, t, d);
        }
        // stars: sparse bell notes; a little more motion while travelling
        if (rnd() < M.bellP * (moving ? 1.5 : 1)) bell(bus, M.bells[Math.floor(rnd() * M.bells.length)], t + rnd() * 0.6, 0.045 + rnd() * 0.03);
        if (moving && chord && rnd() < 0.35) bell(bus, chord.n[Math.floor(rnd() * chord.n.length)] + 12, t + BEAT / 2, 0.02);
        beat++;
      }
    }
  };
}
// the fixed pieces. Resuming mid-piece starts again at the chord it was on; the beats before it
// are run silently so the seeded notes stay the same.
function ambPlayer(k, pos) {
  const A = AMB[k], r = seeded(A.seed), BT = A.beat, BR = A.bar, CL = BT * BR, end = A.dur - 7;
  const start = Math.floor((pos || 0) / CL) * BR;
  const t0 = ac.currentTime + 0.3 - start * BT, pad = PADS[A.pad] || padVoice;
  echo.delayTime.setTargetAtTime(Math.min(1.9, BT * 0.75), ac.currentTime, 0.1);
  let beat = 0, ci = 0, chord = null;
  return {
    dur: A.dur, t0,
    schedule(bus, now) {
      while (t0 + beat * BT < now + 0.8) {
        const tt = beat * BT, t = t0 + tt, on = beat >= start;
        if (tt >= end) return;
        if (beat % BR === 0) {
          chord = A.chords[ci % A.chords.length]; ci++;
          const d = Math.min(CL, end - tt);
          if (on) {
            chord.n.forEach((m, i) => pad(bus, m, t, d, A.pv, A.cut, (i / (chord.n.length - 1) - 0.5) * 0.9));
            if (A.bass) ambBass(bus, chord.b, t, d, A.bass);
            if (A.drone) droneVoice(bus, A.drone, t, d, A.dv);
          }
          const w = A.wind && r() < A.wind.p;
          if (on && w) wind(bus, t + 1, CL * 1.1, A.wind.v);
        }
        // a slow swell in and out over the piece, for the moving parts
        const sw = Math.min(1, tt / 12, (end - tt) / 16);
        if (A.arp) {
          const a = A.arp, n = Math.round(1 / a.every), grow = Math.min(1, tt / a.grow) * sw;
          for (let s = 0; s < n; s++) {
            const ix = (beat * n + s) % a.pat.length, play = r() < a.p;
            if (on && play && grow > 0.05) NOTES[a.k](bus, chord.n[a.pat[ix] % chord.n.length] + a.oct, t + s * a.every * BT, a.v * grow);
          }
        }
        if (A.bells) {
          const b = A.bells, hit = r() < b.p, m = b.n[Math.floor(r() * b.n.length)], dt = r() * 0.6, vv = b.v * (0.7 + r() * 0.6);
          if (on && hit && sw > 0.1) NOTES[b.k](bus, m, t + dt, vv * sw);
        }
        if (A.pulse && beat % A.pulse.every === 0 && on && sw > 0.1) { thump(bus, t, A.pulse.v * sw); thump(bus, t + 0.32, A.pulse.v * 0.6 * sw); }
        beat++;
      }
    }
  };
}

// ===================================================================== 02 · Lagrange Nights (synthwave)
// chords as semitones above the key's root, natural minor
const CH = { i: [0, 3, 7], III: [3, 7, 10], iv: [5, 8, 12], v: [7, 10, 14], V: [7, 11, 14], VI: [-4, 0, 3], VII: [-2, 2, 5] };
const TRACKS = [
  { name: 'Escape Velocity', bpm: 112, key: 57, prog: ['i', 'VI', 'III', 'VII'], arp: [0, 1, 2, 3, 2, 1, 2, 3], seed: 11, cut: 1700, hats: 16 },
  { name: 'Night Side of Io', bpm: 90, key: 50, prog: ['i', 'VI', 'iv', 'V'], arp: [0, 2, 1, 3, 0, 2, 1, 3], seed: 23, cut: 1100, hats: 8 },
  { name: 'Ion Trail', bpm: 104, key: 52, prog: ['i', 'VI', 'VII', 'v'], arp: [0, 1, 2, 3, 4, 3, 2, 1], seed: 37, cut: 1450, hats: 16 },
  { name: 'Perihelion', bpm: 98, key: 54, prog: ['VI', 'VII', 'i', 'i'], arp: [0, 2, 3, 1, 2, 4, 3, 1], seed: 53, cut: 1900, hats: 8 }
];
// sections, in bars: which instruments play
const FORM = [
  [8, { pad: 1, arp: 0.4, hat: 0 }], [16, { pad: 1, arp: 1, kick: 1, snare: 1, hat: 1, bass: 1 }],
  [16, { pad: 1, arp: 1, kick: 1, snare: 1, hat: 1, bass: 1, lead: 1 }], [8, { pad: 1, arp: 0.6, lead: 0.6 }],
  [16, { pad: 1, arp: 1, kick: 1, snare: 1, hat: 1, bass: 1, lead: 1 }], [8, { pad: 1, arp: 0.5, kick: 0.5, hat: 0.5 }]
];
const FORM_BARS = FORM.reduce((a, f) => a + f[0], 0);
const sectionAt = bar => { let b = bar; for (const f of FORM) { if (b < f[0]) return [f[1], b, f[0]]; b -= f[0]; } return [null]; };
// a lead melody: a two-bar motif, answered by a variation, on chord tones and the notes of the scale
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const RHY = [[0, 2, 3, 4, 6, 8, 11, 12], [0, 3, 6, 8, 10, 12, 14], [0, 2, 4, 7, 8, 10, 12], [0, 1.5, 3, 4, 6, 8, 9.5, 12]];
function leadPhrase(tr) {
  const r = seeded(tr.seed * 7 + 1), out = [];
  for (let half = 0; half < 2; half++) {
    const rhy = RHY[Math.floor(r() * RHY.length)];
    for (let b = 0; b < 2; b++) {
      const ch = CH[tr.prog[(half * 2 + b) % 4]];
      rhy.forEach((s, i) => {
        if (s >= 16) return;
        const tone = i === 0 || r() < 0.55 ? ch[Math.floor(r() * 3)] : SCALE[Math.floor(r() * SCALE.length)];
        const len = (rhy[i + 1] != null ? rhy[i + 1] : 16) - s;
        out.push({ bar: half * 2 + b, step: s, len: Math.min(len, 4), m: 12 + ((tone % 12) + 12) % 12 + (r() < 0.2 ? 12 : 0) });
      });
    }
  }
  return out;
}
function kick(bus, t, duck) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
  g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.45);
  // the pads and the bass dip on every kick: the "pumping" of the genre
  duck.gain.setValueAtTime(0.4, t); duck.gain.setTargetAtTime(1, t + 0.03, 0.09);
}
function noiseHit(bus, t, type, f, q, v, dec, verb) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
  s.connect(fl); fl.connect(g); route(g, bus, 0, verb); s.start(t, rnd() * 1.5); s.stop(t + dec + 0.02);
}
function snare(bus, t) {
  noiseHit(bus, t, 'bandpass', 1900, 0.7, 0.42, 0.24, 0.9);
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.1);
  g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.15);
}
function synthNote(bus, m, t, len, { type = 'sawtooth', v = 0.06, cut = 1500, env = 0, a = 0.005, r = 0.12, det = 0, vib = 0, p = 0, verb = 0, echo = 0, q = 1 }) {
  const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = q;
  lp.frequency.setValueAtTime(cut + env, t); lp.frequency.setTargetAtTime(cut, t + a, Math.max(0.03, len * 0.3));
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0, t + len + r);
  const os = det ? [-det, det] : [0];
  for (const d of os) {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = mtof(m); o.detune.value = d;
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + 0.25); l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + len + r + 0.05); }
    o.connect(lp); o.start(t); o.stop(t + len + r + 0.05);
  }
  lp.connect(g); route(g, bus, p, verb, echo);
}
function lagrangePlayer(k, pos) {
  const tr = TRACKS[k], spb = 60 / tr.bpm, st = spb / 4, steps = FORM_BARS * 16;
  const lead = leadPhrase(tr);
  echo.delayTime.setTargetAtTime(spb * 0.75, ac.currentTime, 0.1);
  let step = Math.max(0, Math.floor(pos / st)), t0 = ac.currentTime + 0.15 - step * st, duck = null, mix = null;
  return {
    dur: steps * st, t0,
    schedule(bus, now) {
      if (!duck) {
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
        comp.connect(bus); mix = ac.createGain(); mix.connect(comp); duck = ac.createGain(); duck.connect(mix);
      }
      while (step < steps && t0 + step * st < now + 0.8) {
        const t = t0 + step * st, bar = Math.floor(step / 16), s = step % 16;
        const [sec, inBar, secLen] = sectionAt(bar);
        const fadeOut = bar >= FORM_BARS - 4 ? (FORM_BARS - bar) / 4 : 1;
        const ch = CH[tr.prog[bar % 4]].map(x => x + tr.key);
        if (sec) {
          if (s === 0 && sec.pad) ch.forEach((m, i) => synthNote(duck, m, t, spb * 4 - 0.1, { v: 0.022 * fadeOut, cut: tr.cut * 0.7, a: 0.5, r: 1.2, det: 9, p: (i - 1) * 0.5, verb: 0.8 }));
          if (sec.arp && s % 2 === 0 || sec.arp === 1 && tr.hats === 16) {
            const pat = tr.arp, ix = pat[(s >> (tr.hats === 16 ? 0 : 1)) % pat.length], oct = Math.floor(ix / 3);
            const sweep = tr.cut * (0.5 + 0.5 * Math.sin((bar * 16 + s) / 64 * Math.PI));
            synthNote(mix, ch[ix % 3] + 12 * (oct + 1), t, st * 0.8, { type: 'square', v: 0.035 * sec.arp * fadeOut, cut: sweep, env: 900, r: 0.08, p: s % 4 < 2 ? -0.35 : 0.35, echo: 0.6, verb: 0.3 });
          }
          if (sec.bass && s % 2 === 0) synthNote(duck, ch[0] - 24 + (s % 4 === 2 && tr.hats === 8 ? 12 : 0), t, st * 1.6, { v: 0.13, cut: 280, env: 700, r: 0.06 });
          if (sec.kick && s % 4 === 0 && (sec.kick === 1 || s === 0)) kick(mix, t, duck);
          if (sec.snare && (s === 4 || s === 12)) snare(mix, t);
          if (sec.hat && (tr.hats === 16 || s % 2 === 0)) noiseHit(mix, t, 'highpass', 7500, 0.5, (s % 4 === 2 ? 0.09 : 0.05) * sec.hat, s % 8 === 6 ? 0.16 : 0.04, 0);
          if (sec.lead) for (const n of lead) if (n.bar === bar % 4 && n.step === s)
            synthNote(mix, tr.key + n.m, t, n.len * st, { type: 'sawtooth', v: 0.05 * sec.lead * fadeOut, cut: 2300, env: 600, a: 0.02, r: 0.25, det: 6, vib: 14, echo: 0.45, verb: 0.5, p: 0.1 });
          if (s === 0 && inBar === secLen - 1 && sec.snare) for (let f = 0; f < 4; f++) noiseHit(mix, t + (12 + f) * st, 'bandpass', 1500 + f * 300, 0.8, 0.12 + f * 0.05, 0.12, 0.6);
        }
        step++;
      }
    }
  };
}

// ===================================================================== the radio
export const STATIONS = [
  { name: 'Drift', gen: 'Ambient · composed live by the ship', about: 'Slow pads and starlight, in seven pieces. The first, Drift, follows your distance from the Sun: warm near Earth, darker past the belt, almost silent beyond Neptune.', tracks: AMB.map(a => ({ t: a.name, by: a.by, dur: a.dur, fact: a.fact })) },
  { name: 'Lagrange Nights', gen: 'Synthwave · original tracks', about: 'Four tracks composed for the ship, with drum machine, arpeggios and a lead synthesiser.', tracks: TRACKS.map(t => ({ t: t.name, by: 'Lagrange Nights', dur: FORM_BARS * 16 * 15 / t.bpm })) },
];
const TRIM = [1, 1.25]; // the stations, brought to about the same loudness
const radio = { st: 0, tr: [0, 0], player: null, bus: null, pos: 0, listeners: [] };
function stopPlayer() {
  if (!radio.player) return;
  const b = radio.bus, t = ac.currentTime;
  b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + 0.5);
  setTimeout(() => b.disconnect(), 9000);
  radio.player = null; radio.bus = null;
}
function startPlayer(pos) {
  stopPlayer();
  radio.bus = ac.createGain(); radio.bus.gain.value = 0; radio.bus.connect(musicBus);
  const k = radio.tr[radio.st];
  // each ambient piece has its own small trim, so none is much quieter than the rest
  radio.bus.gain.setTargetAtTime(TRIM[radio.st] * (radio.st === 0 ? AMB[k].g || 1 : 1), ac.currentTime + 0.1, 0.2);
  radio.player = radio.st === 1 ? lagrangePlayer(k, pos || 0) : k === 0 ? driftPlayer(pos || 0) : ambPlayer(k, pos || 0);
  emit();
}
function emit() { for (const f of radio.listeners) f(); }
function tick() {
  if (!ac || ac.state !== 'running' || !musicOn) return;
  if (!radio.player) startPlayer(radio.pos);
  const now = ac.currentTime, p = radio.player;
  p.schedule(radio.bus, now);
  // at the end of a track, the next one
  if (p.dur !== Infinity && now > p.t0 + p.dur + 2.5) { radio.tr[radio.st] = (radio.tr[radio.st] + 1) % STATIONS[radio.st].tracks.length; radio.pos = 0; startPlayer(0); }
}
export function radioInfo() {
  const st = radio.st, k = radio.tr[st], p = radio.player;
  const pos = p && p.t0 != null ? Math.max(0, ac.currentTime - p.t0) : radio.pos;
  const tr = STATIONS[st].tracks[k], dur = tr.dur;
  const by = st === 0 && k === 0 ? MOODS[mood].name + ' · ' + (au < 10 ? au.toFixed(1) : Math.round(au)) + ' AU from the Sun' : tr.by;
  return { st, k, t: tr.t, by, fact: tr.fact, pos: Math.min(pos, dur), dur, playing: musicOn };
}
export function onRadio(f) { radio.listeners.push(f); }
export function radioState() { return { st: radio.st, tr: radio.tr.slice(), vol }; }
// older saves had a third station (classical): they come back to the first
export function radioLoad(o) {
  if (!o) return;
  if (o.st != null) radio.st = o.st < STATIONS.length ? o.st : 0;
  if (o.tr) radio.tr = STATIONS.map((x, i) => Math.min(o.tr[i] || 0, x.tracks.length - 1));
  if (o.vol != null) vol = o.vol;
}
export function radioTune(st, k) {
  radio.st = st; if (k != null) radio.tr[st] = k; radio.pos = 0;
  if (ac && musicOn) startPlayer(0); else emit();
}
export function radioSkip(d) {
  const st = radio.st, n = STATIONS[st].tracks.length; if (!n) return;
  // back: to the start of this track, or to the one before if it has only just begun
  const info = radioInfo();
  if (d < 0 && info.pos > 4) { radioTune(st, radio.tr[st]); return; }
  radioTune(st, (radio.tr[st] + d + n) % n);
}
export function setVolume(v) { vol = Math.max(0, Math.min(1, v)); if (ac && musicOn) ramp(musicBus, 0.75 * vol); }

function ramp(node, v) { if (!ac) return; node.gain.cancelScheduledValues(ac.currentTime); node.gain.setTargetAtTime(v, ac.currentTime, 0.4); }
function wake() { if (ac && (musicOn || sfxOn) && ac.state === 'suspended') ac.resume(); }
export function setMusic(v) {
  if (!ac) { musicOn = v; return; }
  if (!v && musicOn) { const info = radioInfo(); radio.pos = info.dur === Infinity ? 0 : info.pos; stopPlayer(); }
  musicOn = v;
  if (v && !radio.player) startPlayer(radio.pos);
  emit();
  ramp(musicBus, v ? 0.75 * vol : 0); wake();
}
// for tests: the output node, to measure levels
export const _audio = () => ({ ac, master });
export function setSfx(v) { sfxOn = v; if (!ac) return; ramp(sfxBus, v ? 1 : 0); wake(); }
export function setMood(m, travelling, dist) { if (MOODS[m]) want = m; moving = !!travelling; if (dist) au = dist; }
// Hidden tab: stop the audio clock to save battery
export function setPaused(p) { if (!ac) return; if (p) ac.suspend(); else wake(); }

function blip(freq, dur, type, vol, slide) {
  if (!ac || !sfxOn) return;
  const t = ac.currentTime;
  const o = ac.createOscillator(); o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq) {
  if (!ac || !sfxOn) return;
  const t = ac.currentTime, n = Math.floor(ac.sampleRate * dur);
  const b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(); s.buffer = b;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
  const g = ac.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t);
}

export const sfx = {
  shoot: () => { blip(1400, 0.12, 'sine', 0.05, 0.5); noise(0.08, 0.05, 3000); },
  grab: () => { blip(660, 0.5, 'sine', 0.07, 1); blip(990, 0.7, 'sine', 0.035, 1); noise(0.2, 0.05, 700); },
  upgrade: () => { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.9, 'sine', 0.05), i * 90)); },
  depart: () => { noise(2.2, 0.12, 120); blip(110, 2, 'triangle', 0.06, 0.7); },
  arrive: () => { [392, 494, 587, 740].forEach((f, i) => setTimeout(() => blip(f, 2.4, 'sine', 0.04), i * 140)); },
  tap: () => blip(880, 0.08, 'sine', 0.03),
  open: () => { blip(220, 0.35, 'triangle', 0.05, 2.5); noise(0.25, 0.03, 1800); },
  msg: () => { [1046, 1318, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.18, 'sine', 0.04), i * 120)); },
  stream: () => { noise(1.8, 0.05, 2600); [1568, 1976, 2349].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'sine', 0.022), 300 + i * 110)); },
  alarm: () => { [660, 440].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.05), i * 260)); },
  // the training metronome, a footfall, a grain of ice on the hull
  tick: acc => blip(acc ? 1320 : 990, 0.05, 'sine', acc ? 0.03 : 0.016),
  step: () => { noise(0.07, 0.05, 380); blip(150, 0.09, 'sine', 0.04, 0.6); },
  grain: () => blip(2200 + Math.random() * 1400, 0.03, 'sine', 0.008),
  // a streak climbs a semitone with every catch; a stone striking something
  streak: n => { const f = 523 * Math.pow(2, Math.min(n, 14) / 12); blip(f, 0.22, 'sine', 0.045); setTimeout(() => blip(f * 1.5, 0.3, 'sine', 0.03), 70); },
  thud: () => { noise(0.35, 0.14, 160); blip(70, 0.4, 'sine', 0.09, 0.5); }
};
