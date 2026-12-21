// Sound: the on-board radio (two stations) and synthesised effects (Web Audio). Starts only after a tap.
//  01 Drift: ambient, fourteen pieces composed live by the code; the first darkens as you leave the Sun behind,
//  the others are seeded so they play the same notes every time
//  02 Deep Orbit: ambient deep techno, six pieces, also composed by the code (the same notes every time)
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
    fact: 'Voyager 2 swung past Jupiter, Saturn and Uranus on its way to Neptune, a line-up of the giants that comes round about every 175 years.' },
  { name: 'Earthshine', by: 'Soft light on the Moon\'s dark side', seed: 101, beat: 2.2, bar: 8, dur: 301,
    pad: 'warm', cut: 1600, pv: 0.024, bass: 0.1,
    chords: [{ b: 38, n: [57, 62, 64, 66] }, { b: 35, n: [57, 59, 62, 66] }, { b: 43, n: [54, 59, 62, 67] }, { b: 45, n: [57, 59, 62, 64] }],
    bells: { k: 'ep', n: [69, 71, 74, 76, 78, 81], p: 0.28, v: 0.05 },
    fact: 'The faint glow on the dark part of a crescent Moon is sunlight bounced off Earth. Leonardo da Vinci worked this out around 1510.' },
  { name: 'Kirkwood Gaps', by: 'Plucked notes, with gaps', seed: 113, g: 1.1, beat: 1.2, bar: 8, dur: 290,
    pad: 'warm', cut: 1200, pv: 0.02, bass: 0.09,
    chords: [{ b: 40, n: [55, 59, 62, 66] }, { b: 36, n: [55, 59, 64, 67] }, { b: 45, n: [55, 59, 60, 64] }, { b: 47, n: [54, 59, 62, 64] }],
    arp: { k: 'pluck', every: 0.5, pat: [0, 2, 1, 3, 0, 3, 2, 1], oct: 12, v: 0.045, grow: 30, p: 0.72 },
    fact: 'Lanes in the asteroid belt kept nearly empty by Jupiter. Daniel Kirkwood explained them in 1866: a rock there would be nudged by Jupiter at the same point of its orbit, again and again.' },
  { name: 'Solar Wind', by: 'A long breath from the Sun', seed: 127, g: 1.7, beat: 2.6, bar: 8, dur: 312,
    pad: 'warm', cut: 800, pv: 0.02, drone: [38, 45], dv: 0.045,
    chords: [{ b: 38, n: [50, 57, 62, 64] }, { b: 36, n: [48, 55, 62, 64] }, { b: 34, n: [50, 53, 58, 62] }, { b: 38, n: [50, 57, 60, 65] }],
    bells: { k: 'bell', n: [62, 64, 69, 72, 74], p: 0.08, v: 0.04 }, wind: { p: 0.85, v: 0.06 },
    fact: 'The Sun blows a thin wind of charged particles out into space at about 400 km/s. It reaches Earth in about four days.' },
  { name: 'L2', by: 'Holding still where the pulls balance', seed: 131, g: 1.4, beat: 1.8, bar: 8, dur: 298,
    pad: 'glass', cut: 2800, pv: 0.028, bass: 0.07,
    chords: [{ b: 41, n: [57, 60, 64, 71] }, { b: 41, n: [55, 59, 62, 67] }, { b: 45, n: [55, 60, 64, 67] }, { b: 38, n: [57, 60, 64, 65] }],
    arp: { k: 'glint', every: 0.25, pat: [0, 1, 2, 3, 3, 2, 1, 0], oct: 24, v: 0.014, grow: 50, p: 0.6 },
    fact: '1.5 million km beyond Earth, the pulls of the Sun and Earth balance, so a spacecraft there keeps pace with Earth. The James Webb Space Telescope works from there.' },
  { name: 'Aurora', by: 'Shimmering curtains', seed: 149, g: 1.4, beat: 2, bar: 8, dur: 304,
    pad: 'choir', cut: 2200, pv: 0.026, bass: 0.08,
    chords: [{ b: 45, n: [56, 61, 64, 71] }, { b: 42, n: [57, 61, 64, 69] }, { b: 38, n: [57, 61, 66, 69] }, { b: 40, n: [57, 59, 61, 64] }],
    arp: { k: 'glint', every: 0.5, pat: [3, 1, 2, 0, 2, 3, 1, 2], oct: 12, v: 0.012, grow: 60, p: 0.5 },
    bells: { k: 'bell', n: [73, 76, 78, 80, 83], p: 0.1, v: 0.035 },
    fact: 'The green of the aurora comes from oxygen atoms about 100 to 250 km up, struck by particles from the Sun.' },
  { name: 'Pale Blue Dot', by: 'A slow chorale for a speck of light', seed: 163, g: 1.35, beat: 3.2, bar: 6, dur: 309,
    pad: 'choir', cut: 2000, pv: 0.03, bass: 0.08,
    chords: [{ b: 34, n: [53, 58, 62, 65] }, { b: 39, n: [55, 58, 63, 67] }, { b: 43, n: [55, 58, 62, 67] }, { b: 41, n: [53, 57, 60, 65] }, { b: 38, n: [53, 57, 62, 65] }],
    bells: { k: 'bell', n: [74, 77, 79, 82, 86], p: 0.1, v: 0.04 },
    fact: 'On 14 February 1990, Voyager 1 looked back from 6 billion km away. In its picture, Earth is a dot smaller than a single pixel.' },
  { name: 'Oort Cloud', by: 'Almost nothing, very far away', seed: 179, g: 2, beat: 3, bar: 8, dur: 318,
    pad: 'warm', cut: 520, pv: 0.02, drone: [31, 38], dv: 0.04,
    chords: [{ b: 31, n: [43, 50, 55, 57] }, { b: 32, n: [44, 51, 55, 58] }, { b: 31, n: [43, 50, 53, 58] }],
    bells: { k: 'bell', n: [74, 79, 81, 86], p: 0.06, v: 0.04 }, wind: { p: 0.4, v: 0.035 },
    fact: 'A vast shell of icy bodies thought to surround the Sun, out to perhaps 100,000 times Earth\'s distance from it. No one has seen it directly: long-period comets are its only messengers.' }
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

// ===================================================================== 02 · Deep Orbit (ambient deep techno)
// A steady four-on-the-floor pulse with dub chords: short minor chords sent into a long echo, under a filter
// that opens and closes like a tide over half a minute. Original pieces: the genre, not anyone's song.
const DEEP = [
  { name: 'Night Pass', by: 'Sixteen sunrises a day', bpm: 122, key: 48, ch: [0, 3, 7, 10, 14], prog: [0, 0, -2, 0, 3, 0, -2, -4], stab: [3, 10], cut: [380, 1500], hat: 0.14, perc: [6, 14], seed: 7,
    fact: 'The International Space Station circles Earth about every 92 minutes, so its crew sees some 16 sunrises and 16 sunsets every day.' },
  { name: 'Van Allen', by: 'Two belts of trapped particles', bpm: 120, key: 50, ch: [0, 3, 7, 10], prog: [0, 0, 0, -5, 0, 0, -2, -2], stab: [2, 7, 13], cut: [320, 1200], hat: 0.1, perc: [11], seed: 19,
    fact: 'Earth is wrapped in two belts of trapped radiation. Explorer 1, the first American satellite, found them in 1958; they are named after James Van Allen.' },
  { name: 'Bow Shock', by: 'Where the solar wind slows', bpm: 124, key: 45, ch: [0, 3, 7, 10, 14], prog: [0, 0, 5, 3, 0, 0, -2, 0], stab: [3, 6, 11], cut: [420, 1800], hat: 0.16, perc: [4, 12], seed: 31,
    fact: 'About 90,000 km out on the Sun\'s side, the solar wind runs into Earth\'s magnetic field and slows suddenly, like water piling up ahead of a ship\'s bow.' },
  { name: 'Geostationary', by: 'Hanging still above the equator', bpm: 118, key: 53, ch: [0, 5, 7, 10, 14], prog: [0, 0, 0, 0, -2, -2, 3, 3], stab: [4, 10, 14], cut: [300, 1100], hat: 0.09, perc: [], seed: 43,
    fact: 'At 35,786 km above the equator a satellite goes round once a day, exactly as fast as Earth turns, so from the ground it seems to hang still.' },
  { name: 'Kessler', by: 'One collision makes the next', bpm: 123, key: 47, ch: [0, 3, 7, 10], prog: [0, 0, -2, -2, 0, 0, 3, 1], stab: [3, 9, 12], cut: [400, 1650], hat: 0.15, perc: [6, 10, 14], seed: 59,
    fact: 'In 1978 Donald Kessler warned that in a crowded orbit one collision makes debris that causes more collisions: a cascade that could go on for decades.' },
  { name: 'Station Keeping', by: 'A small burn every few weeks', bpm: 121, key: 52, ch: [0, 3, 7, 10, 14], prog: [0, 0, 0, 0, 5, 5, 3, -2], stab: [3, 10], cut: [350, 1400], hat: 0.12, perc: [14], seed: 67,
    fact: 'About 400 km up, the ISS still brushes the faintest wisps of air. They slowly drag it down, so its engines push it back up every few weeks to months.' }
];
// sections, in bars: which parts play (pad, chords, hats, shaker, kick, bass, percussion)
const DFORM = [
  [16, { pad: 1, chord: 0.5, hat: 0.5, shk: 0 }], [32, { pad: 1, chord: 1, hat: 1, shk: 1, kick: 1, bass: 1 }],
  [16, { pad: 1, chord: 1, hat: 1, shk: 1, kick: 1, bass: 1, perc: 1 }], [16, { pad: 1, chord: 1.1, hat: 0.4, shk: 0.5 }],
  [48, { pad: 1, chord: 1, hat: 1, shk: 1, kick: 1, bass: 1, perc: 1 }], [16, { pad: 1, chord: 0.7, hat: 0.7, shk: 0.6, kick: 0.6 }]
];
const DBARS = DFORM.reduce((a, f) => a + f[0], 0);
const dSection = bar => { let b = bar; for (const f of DFORM) { if (b < f[0]) return f[1]; b -= f[0]; } return null; };
// the kick: a soft, deep thump; the pad, chords and bass dip under it (the gentle "pumping" of the genre)
function deepKick(bus, t, duck, v) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.62 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.5);
  duck.gain.setValueAtTime(0.45, t); duck.gain.setTargetAtTime(1, t + 0.04, 0.11);
}
function deepNoise(bus, t, type, f, q, v, dec, verb, echo, p) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
  s.connect(fl); fl.connect(g); route(g, bus, p || 0, verb, echo); s.start(t, rnd() * 1.5); s.stop(t + dec + 0.02);
}
// a dub chord: a short stab of detuned saws through a resonant low-pass, mostly heard in its echoes
function dubChord(bus, ns, t, len, cut, v, p) {
  const g = ac.createGain(), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 2.2; lp.frequency.setValueAtTime(cut * 1.6, t); lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.7), t + len);
  hp.type = 'highpass'; hp.frequency.value = 170;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.setTargetAtTime(0.0001, t + len * 0.5, len * 0.35);
  for (const m of ns) for (const d of [-8, 7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + len + 0.6); }
  lp.connect(hp); hp.connect(g); route(g, bus, p, 0.7, 1.1);
}
function deepBass(bus, m, t, len, v) {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = 'sine'; o.frequency.value = mtof(m); o2.type = 'triangle'; o2.frequency.value = mtof(m + 12);
  const g2 = ac.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(lp); o.connect(lp);
  lp.type = 'lowpass'; lp.frequency.value = 180;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + len - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.08);
  lp.connect(g); g.connect(bus); o.start(t); o2.start(t); o.stop(t + len + 0.1); o2.stop(t + len + 0.1);
}
function deepPlayer(k, pos) {
  const tr = DEEP[k], spb = 60 / tr.bpm, st = spb / 4, steps = DBARS * 16, r = seeded(tr.seed);
  echo.delayTime.setTargetAtTime(spb * 0.75, ac.currentTime, 0.1);   // the echo falls on the dotted eighth
  // a few stabs move by one step now and then, and a few ghost stabs, so the groove breathes
  const ghost = Array.from({ length: 64 }, () => r() < 0.22 ? Math.floor(r() * 16) : -1);
  const shift = Array.from({ length: 64 }, () => r() < 0.18 ? (r() < 0.5 ? -1 : 1) : 0);
  let step = Math.max(0, Math.floor(pos / st)), t0 = ac.currentTime + 0.15 - step * st, duck = null, mix = null;
  return {
    dur: steps * st, t0,
    schedule(bus, now) {
      if (!duck) {
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.25;
        comp.connect(bus); mix = ac.createGain(); mix.connect(comp); duck = ac.createGain(); duck.connect(mix);
      }
      while (step < steps && t0 + step * st < now + 0.8) {
        const t = t0 + step * st, bar = Math.floor(step / 16), s = step % 16, sec = dSection(bar);
        const fade = Math.min(1, (bar + s / 16 + 1) / 6, (DBARS - bar - s / 16) / 6);
        const root = tr.key + tr.prog[Math.floor(bar / 8) % tr.prog.length];
        const ns = tr.ch.map(x => root + 12 + x);
        // the filter tide: one slow swell every 32 bars
        const tide = 0.5 - 0.5 * Math.cos((bar * 16 + s) / (32 * 16) * Math.PI * 2);
        const cut = tr.cut[0] + (tr.cut[1] - tr.cut[0]) * tide;
        if (sec) {
          if (s === 0 && bar % 8 === 0 && sec.pad) ns.slice(0, 4).forEach((m, i) => padVoice(duck, m, t, spb * 4 * 8 - 1, 0.012 * fade, 700 + cut * 0.3, (i / 3 - 0.5) * 0.8));
          if (s === 0 && bar % 8 === 4 && sec.pad && r() < 0.6) wind(duck, t, spb * 4 * 6, 0.03 * fade);
          if (sec.chord) {
            const pat = tr.stab, b8 = bar % 64;
            for (const x of pat) if (((x + shift[b8] + 16) % 16) === s) dubChord(duck, ns, t, st * 1.6, cut, 0.034 * sec.chord * fade, (x % 2 ? 0.3 : -0.3));
            if (ghost[b8] === s && !pat.includes(s)) dubChord(duck, ns, t, st, cut * 0.8, 0.016 * sec.chord * fade, 0.5);
          }
          if (sec.kick && s % 4 === 0) deepKick(mix, t, duck, sec.kick * Math.min(1, fade * 1.2));
          if (sec.bass && s === 2) deepBass(duck, root - 12, t, st * 9, 0.2 * fade);
          if (sec.hat && s % 4 === 2) deepNoise(mix, t, 'highpass', 7800, 0.6, 0.075 * sec.hat * fade, tr.hat, 0.15, 0, 0.2);
          if (sec.shk && s % 2 === 1) deepNoise(mix, t, 'highpass', 9500, 0.5, (s % 4 === 3 ? 0.022 : 0.014) * sec.shk * fade, 0.035, 0, 0, -0.25);
          if (sec.perc && tr.perc.includes(s)) deepNoise(mix, t, 'bandpass', 2600, 6, 0.1 * fade, 0.06, 0.5, 0.6, s % 8 < 4 ? -0.45 : 0.45);
          // a soft clap on two and four, only in the full sections
          if (sec.perc && (s === 4 || s === 12)) deepNoise(mix, t, 'bandpass', 1500, 0.9, 0.06 * fade, 0.16, 1.1, 0);
        }
        step++;
      }
    }
  };
}

// ===================================================================== the radio
export const STATIONS = [
  { name: 'Drift', gen: 'Ambient · composed live by the ship', about: 'Slow pads and starlight, in ' + AMB.length + ' pieces. The first, Drift, follows your distance from the Sun: warm near Earth, darker past the belt, almost silent beyond Neptune.', tracks: AMB.map(a => ({ t: a.name, by: a.by, dur: a.dur, fact: a.fact })) },
  { name: 'Deep Orbit', gen: 'Ambient deep techno · composed by the ship', about: 'A steady pulse for long burns: a deep kick, dub chords echoing into the dark and a filter that rises and falls like a tide. Six pieces composed for the ship.', tracks: DEEP.map(d => ({ t: d.name, by: d.by, dur: DBARS * 16 * 15 / d.bpm, fact: d.fact })) },
];
const TRIM = [1, 0.7]; // each station's loudness, so they all sound about as loud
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
  radio.player = radio.st === 1 ? deepPlayer(k, pos || 0) : k === 0 ? driftPlayer(pos || 0) : ambPlayer(k, pos || 0);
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
// older saves had other stations (a third, classical one comes back to Drift; the second is now Deep Orbit)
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
  shoot: () => { blip(330, 0.3, 'sawtooth', 0.018, 2.4); blip(660, 0.26, 'sine', 0.035, 1.8); noise(0.12, 0.015, 5000); },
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

// ===================================================================== What a place sounds like
// Space carries no sound. What you hear is the ship: its engine through the hull, and its radio receiver, which turns
// the radio waves and plasma waves of a place into sound, as NASA does with its spacecraft's recordings
// ("sonification"). One scene plays at a time, under the radio, and fades into the next. The effects switch turns
// them off.
//  tunnel  · a star trip: the drive's rumble through the hull and the rush of the light tunnel, both growing with speed
//  sun     · the Sun rings like a bell: sound waves inside it, every 5 minutes or so, heard sped up (SOHO, helioseismology),
//            with the crackle of its radio noise and the falling whistles of type III radio bursts from its flares
//  hole    · Sagittarius A* and Gaia BH1: a deep B flat, after the sound waves Chandra found in the gas round the black
//            hole of the Perseus cluster, 57 octaves below middle C, raised to be heard; at Sgr A* the hot gas of its
//            disc swirls round and slides down into it
//  helio   · the heliopause: the rising tones of the plasma Voyager 1 heard ringing beyond it (2012-2013, 2-3 kHz)
//  earth   · "chorus", the chirps of the radiation belts, like birds at dawn (the Van Allen Probes)
//  jupiter · Jupiter's radio storms, the sound of surf on a beach, with sharp pops (decametric L and S bursts)
//  saturn  · Saturn's kilometric radio, whistles that swoop up and down (Cassini)
const scene = { id: null, cur: null, k: -1 };
function loopNoise(list) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(ac.currentTime, rnd() * 1.9); list.push(s); return s; }
function osc(list, type, f) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.start(); list.push(o); return o; }
function filt(type, f, q) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
function gainN(v) { const g = ac.createGain(); g.gain.value = v; return g; }
// a slow wobble of a parameter: f Hz, by depth either side
function wobble(list, param, f, depth) { const o = osc(list, 'sine', f), g = gainN(depth); o.connect(g); g.connect(param); return o; }
// a tone that glides from f0 to f1 and swells in and out, sent to the scene
function glide(out, f0, f1, dur, v, type, p) {
  const t = ac.currentTime, o = ac.createOscillator(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const pn = p ? pan(p) : null; o.connect(g); if (pn) { g.connect(pn); pn.connect(out); } else g.connect(out);
  o.start(t); o.stop(t + dur + 0.05);
}
// a puff of filtered noise whose pitch slides from f0 to f1 (something rushing by drops in pitch as it passes)
function puff(out, f0, f1, dur, v, q, p, at) {
  const t = ac.currentTime, s = ac.createBufferSource(); s.buffer = noiseBuf;
  const b = filt('bandpass', f0, q || 1.4); b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * (at || 0.45)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const pn = p ? pan(p) : null; s.connect(b); b.connect(g); if (pn) { g.connect(pn); pn.connect(out); } else g.connect(out);
  s.start(t, rnd() * 1.5); s.stop(t + dur + 0.05);
}
// crackle: a noise whose loudness jumps at random, a little ahead each frame
function crackler(list, out, hp, v, dens) {
  const src = loopNoise(list), f = filt('highpass', hp, 0.7), g = gainN(0); src.connect(f); f.connect(g); g.connect(out);
  let until = 0;
  return now => {
    if (now < until - 0.25) return;
    const t0 = Math.max(now, until);
    for (let i = 0; i < 12; i++) { const r = rnd(); g.gain.setValueAtTime(r < dens ? v * Math.pow(rnd(), 2) : 0, t0 + i * 0.04); }
    until = t0 + 0.48;
  };
}
const every = (a, b) => { let next = 0; return (now, k = 1) => { if (!next) next = now + a * 0.5 + rnd() * a; if (now < next) return false; next = now + (a + rnd() * (b - a)) / Math.max(0.25, k); return true; }; };

const SCENES = {
  tunnel(out, list) {
    const rum = loopNoise(list), rlp = filt('lowpass', 85, 0.9), rg = gainN(0); rum.connect(rlp); rlp.connect(rg); rg.connect(out);
    const rush = loopNoise(list), rbp = filt('bandpass', 600, 0.55), sg = gainN(0); rush.connect(rbp); rbp.connect(sg); sg.connect(out);
    wobble(list, rbp.frequency, 0.07, 160);
    const h1 = osc(list, 'sawtooth', 41.2), h2 = osc(list, 'sawtooth', 41.55), hlp = filt('lowpass', 190, 0.8), hg = gainN(0);
    h1.connect(hlp); h2.connect(hlp); hlp.connect(hg); hg.connect(out);
    const wh = osc(list, 'sine', 1400), wg = gainN(0); wh.connect(wg); wg.connect(out);
    const by = every(2.2, 4.5);
    let k = 0;
    return {
      set(v) {
        k = v; const t = ac.currentTime, T = 0.6;
        rg.gain.setTargetAtTime(0.07 + 0.11 * k, t, T); sg.gain.setTargetAtTime(0.018 + 0.06 * k, t, T);
        rbp.frequency.setTargetAtTime(380 + 2100 * k, t, T);
        hg.gain.setTargetAtTime(0.028 + 0.02 * k, t, T); h1.frequency.setTargetAtTime(38 + 16 * k, t, T); h2.frequency.setTargetAtTime(38.35 + 16 * k, t, T);
        wg.gain.setTargetAtTime(0.0045 * k, t, T); wh.frequency.setTargetAtTime(900 + 2600 * k, t, T);
      },
      // specks of the tunnel rushing by, more of them the faster you go
      step(now) { if (by(now, 0.4 + k)) { const f = 1400 + 2200 * k * rnd(); puff(out, f, f * 0.45, 0.7 + rnd() * 0.6, 0.012 + 0.03 * k, 1.6, (rnd() - 0.5) * 1.6); } }
    };
  },
  sun(out, list) {
    // five of its ringing modes, beating slowly against each other
    for (const [f, v, w] of [[110, 0.02, 1 / 7], [123.4, 0.016, 1 / 11], [138.7, 0.013, 1 / 13], [164.6, 0.01, 1 / 17], [220.6, 0.006, 1 / 19]]) {
      const o = osc(list, 'sine', f), g = gainN(v * 0.6); o.connect(g); g.connect(out); wobble(list, g.gain, w, v * 0.55);
    }
    const roar = loopNoise(list), lp = filt('lowpass', 260, 0.7), rg = gainN(0.03); roar.connect(lp); lp.connect(rg); rg.connect(out);
    wobble(list, lp.frequency, 0.05, 90);
    const crk = crackler(list, out, 2600, 0.05, 0.22), burst = every(5, 12);
    return {
      set() {},
      step(now) {
        crk(now);
        // a type III burst: electrons from a flare racing out through thinner and thinner gas, so the radio falls in pitch
        if (burst(now)) { const f = 2600 + rnd() * 1400; glide(out, f, 180 + rnd() * 120, 1.4 + rnd() * 0.8, 0.016, 'sine', (rnd() - 0.5) * 1.2); puff(out, f * 0.6, 200, 1.6, 0.012, 2.5); }
      }
    };
  },
  hole(out, list, disc) {
    // B flat, with its octave and fifth, swelling slowly like a long breath
    const base = gainN(0.6); base.connect(out); wobble(list, base.gain, 0.045, 0.35);
    for (const [f, v] of [[58.27, 0.06], [116.54, 0.03], [87.31, 0.012], [29.14, 0.05], [233.08, 0.008]]) { const o = osc(list, 'sine', f), g = gainN(v); o.connect(g); g.connect(base); }
    const pr = loopNoise(list), plp = filt('lowpass', 140, 1.2), pg = gainN(0.035); pr.connect(plp); plp.connect(pg); pg.connect(out);
    wobble(list, plp.frequency, 0.03, 90);
    let swirl = null;
    if (disc) {
      // the gas going round: a band of noise whose pitch rises as it comes towards you and falls as it goes, left to right
      const s = loopNoise(list), bp = filt('bandpass', 560, 3.5), g = gainN(0.024); s.connect(bp); bp.connect(g);
      const pn = pan(0); if (pn) { g.connect(pn); pn.connect(out); wobble(list, pn.pan, 0.22, 0.8); } else g.connect(out);
      wobble(list, bp.frequency, 0.22, 260); swirl = true;
    }
    const fall = every(disc ? 6 : 14, disc ? 13 : 26);
    return {
      set() {},
      // gas sliding in: its light, and here its sound, reddening (falling) as it goes
      step(now) { if (fall(now)) glide(out, disc ? 520 + rnd() * 300 : 300, 45, disc ? 4 : 6, disc ? 0.022 : 0.012, 'sine', (rnd() - 0.5) * (swirl ? 1.4 : 0.4)); }
    };
  },
  helio(out, list) {
    const s = loopNoise(list), hp = filt('highpass', 1600, 0.7), g = gainN(0.006); s.connect(hp); hp.connect(g); g.connect(out);
    const tone = every(7, 15);
    return { set() {}, step(now) { if (tone(now)) { const f = 1850 + rnd() * 300; glide(out, f, f * (1.45 + rnd() * 0.25), 4.5 + rnd() * 2, 0.012, 'sine', (rnd() - 0.5) * 0.8); } } };
  },
  earth(out, list) {
    const s = loopNoise(list), bp = filt('bandpass', 2400, 0.6), g = gainN(0.0035); s.connect(bp); bp.connect(g); g.connect(out);
    const flock = every(6, 14);
    return {
      set() {},
      step(now) {
        if (!flock(now)) return;
        const n = 2 + Math.floor(rnd() * 5), p = (rnd() - 0.5) * 1.2;
        for (let i = 0; i < n; i++) setTimeout(() => { if (scene.id !== 'earth' || !ac) return; const f = 700 + rnd() * 700; glide(out, f, f * (2.2 + rnd()), 0.22 + rnd() * 0.3, 0.008, 'sine', p + (rnd() - 0.5) * 0.4); }, i * (120 + rnd() * 260));
      }
    };
  },
  jupiter(out, list) {
    // surf: noise rising and falling like waves on a beach
    const s = loopNoise(list), bp = filt('bandpass', 1300, 0.8), g = gainN(0.012); s.connect(bp); bp.connect(g); g.connect(out);
    wobble(list, g.gain, 0.11, 0.009); wobble(list, bp.frequency, 0.08, 400);
    const crk = crackler(list, out, 3200, 0.04, 0.08), wave = every(4, 9);
    return { set() {}, step(now) { crk(now); if (wave(now)) puff(out, 900 + rnd() * 600, 1800 + rnd() * 800, 2.2 + rnd() * 1.5, 0.02, 0.9, (rnd() - 0.5) * 1.4, 0.6); } };
  },
  saturn(out, list) {
    const s = loopNoise(list), bp = filt('bandpass', 700, 0.7), g = gainN(0.004); s.connect(bp); bp.connect(g); g.connect(out);
    const sw = every(4, 10);
    return { set() {}, step(now) { if (sw(now)) { const f = 350 + rnd() * 500, up = rnd() < 0.5; glide(out, f, up ? f * 2.1 : f * 0.5, 1.6 + rnd() * 1.4, 0.011, 'sine', (rnd() - 0.5) * 1.2); } } };
  }
};
// each scene's loudness, so all sit about 10-15 dB under the radio (measured)
const SC_TRIM = { tunnel: 0.75, sun: 1, hole: 0.7, helio: 2.4, earth: 3, jupiter: 1.8, saturn: 2.8 };
function buildScene(id) {
  const [name, arg] = id.split(':'), out = ac.createGain(), list = [];
  out.gain.value = 0; out.connect(sfxBus); out.gain.setTargetAtTime(SC_TRIM[name] || 1, ac.currentTime, 0.9);
  const s = SCENES[name](out, list, arg === 'disc');
  return Object.assign(s, { out, list });
}
function dropScene(s) {
  const t = ac.currentTime; s.out.gain.cancelScheduledValues(t); s.out.gain.setTargetAtTime(0, t, 0.6);
  setTimeout(() => { for (const n of s.list) { try { n.stop(); } catch (e) { /* already stopped */ } } s.out.disconnect(); }, 4000);
}
// called every frame with the place's scene ('tunnel', 'sun', 'hole' or 'hole:disc', ...) or null, and for the tunnel
// how fast the ship goes (0..1)
export function setScene(id, k = 1) {
  if (!ac) return;
  if (!sfxOn || ac.state !== 'running') id = null;
  if (id && !SCENES[id.split(':')[0]]) id = null;
  if (id !== scene.id) { if (scene.cur) dropScene(scene.cur); scene.cur = id ? buildScene(id) : null; scene.id = id; scene.k = -1; }
  const s = scene.cur; if (!s) return;
  if (Math.abs(k - scene.k) > 0.01) { s.set(k); scene.k = k; }
  s.step(ac.currentTime);
}
export const sceneNow = () => scene.id;
