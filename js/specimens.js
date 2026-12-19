// 100 collectible rare asteroids. Names are game names; each one rests on a real mineral, meteorite or object.
// tier: R rare, V very rare, L legendary. how: C capture with the harpoon, P photograph during a flyby. ink: main colour.
import { rng, hex } from './kit.js';
const C = { cream: '#f2e8d3', slate: '#7c8a9c', ochre: '#c9a24a', verm: '#d9532b', navy: '#33507a', dred: '#8e2a1a' };
export const FAMILIES = [
  ['GEMS', 'Crystals found in meteorites', 'gem'],
  ['METALS', 'Iron and nickel from broken cores', 'metal'],
  ['ANCIENT', 'Older than the Earth', 'ancient'],
  ['WATER & LIFE', 'Water and the ingredients of life', 'water'],
  ['ACTIVE', 'Ice, jets and tails', 'active'],
  ['SYSTEMS', 'Moons, rings and strange shapes', 'systems'],
  ['IMPACTS', 'Scars of collisions', 'impact'],
  ['DARK & RED', 'The cold outer Solar System', 'dark'],
  ['PIECES OF WORLDS', 'Crust, mantle and core of other bodies', 'worlds'],
  ['VISITORS', 'Close passes and other stars', 'visitor']
];
export const SPECIMENS = [
  ['Peridot Pallasite', 'R', 'C', 'green', 'Green olivine crystals set in iron-nickel. Pallasites are among the rarest meteorites.'],
  ['Hibonite Blue', 'R', 'C', 'blue', 'Tiny blue crystals found inside the oldest grains of meteorites.'],
  ['Spinel Rose', 'R', 'C', 'pink', 'Pink spinel, one of the first minerals to form around the young Sun.'],
  ['Troilite Gold', 'R', 'C', 'ochre', 'Iron sulfide: rare on Earth, common in meteorites.'],
  ['Moissanite Shard', 'R', 'C', 'blue', 'Silicon carbide, first found in 1893 in the Canyon Diablo meteorite.'],
  ['Enstatite Mirror', 'R', 'C', 'cream', 'E-type asteroids reflect about half the light that hits them.'],
  ['Ringwoodite Violet', 'V', 'C', 'violet', 'A blue-violet form of olivine made by shock, first found in a meteorite in 1969.'],
  ['Fossil Chromite', 'V', 'C', 'slate', 'Chromite from meteorites that fell 470 million years ago, found in Swedish limestone.'],
  ['Star Sapphire', 'V', 'C', 'blue', 'Corundum stardust, made in another star before the Sun existed.'],
  ['Diamond Ureilite', 'L', 'C', 'cream', 'Ureilites carry diamonds. One fell in Sudan in 2008 from 2008 TC3, the first asteroid seen before it hit Earth.'],

  ['Widmanstätten Iron', 'R', 'C', 'slate', 'A crossed crystal pattern that only grows by cooling over millions of years.'],
  ['Plessite Lace', 'R', 'C', 'slate', 'A fine weave of two iron-nickel alloys between the larger crystals.'],
  ['Hoba Ataxite', 'R', 'C', 'cream', 'Nickel-rich iron. The largest meteorite on Earth, Hoba in Namibia, is one: about 60 tonnes.'],
  ['Schreibersite Spark', 'R', 'C', 'ochre', 'Iron-nickel phosphide: possibly a source of phosphorus for the first life.'],
  ['Kamacite Bar', 'R', 'C', 'slate', 'Nickel-poor iron, the bars of the Widmanstätten pattern.'],
  ['Iridium Dust', 'R', 'C', 'ochre', 'Iridium-rich, like the layer left worldwide by the asteroid that ended the dinosaurs.'],
  ['Tetrataenite', 'V', 'C', 'blue', 'Iron-nickel ordered atom by atom over millions of years. Studied for magnets without rare earths.'],
  ['Dagger Iron', 'V', 'C', 'ochre', 'Meteoric iron: the metal of Tutankhamun\'s dagger.'],
  ['Dynamo Iron', 'V', 'C', 'verm', 'Iron that still holds the magnetic field of an ancient asteroid core.'],
  ['Psyche Shard', 'L', 'C', 'cream', 'Like 16 Psyche, a metal-rich world about 220 km wide. NASA\'s Psyche probe arrives in 2029.'],

  ['Chondrule Cluster', 'R', 'C', 'ochre', 'Droplets of melted rock that froze in the first few million years.'],
  ['CAI Snowflake', 'R', 'C', 'cream', 'Calcium-aluminium inclusions: the oldest solids, 4,567 million years old.'],
  ['Allende Stone', 'R', 'C', 'slate', 'Like the meteorite that fell in Mexico in 1969, one of the most studied rocks in the world.'],
  ['Aluminium-26 Heart', 'R', 'C', 'verm', 'Radioactive aluminium-26 heated the first asteroids from inside.'],
  ['Amoeboid Olivine', 'R', 'C', 'green', 'Fluffy olivine clumps from the hot inner disc around the young Sun.'],
  ['Nebula Glass', 'R', 'C', 'blue', 'Glass in chondrules that cooled within hours.'],
  ['Presolar Graphite', 'V', 'C', 'slate', 'Carbon grains made in stars that died before the Sun was born.'],
  ['Supernova Diamond', 'V', 'C', 'violet', 'Nanodiamonds carrying xenon made in an exploding star.'],
  ['Oldest Stardust', 'V', 'C', 'pink', 'Silicon carbide grains in the Murchison meteorite, up to about 7 billion years old.'],
  ['Wild 2 Grain', 'L', 'C', 'cream', 'NASA\'s Stardust brought comet dust home in 2006. It held crystals born close to the Sun.'],

  ['Serpentine Clay', 'R', 'C', 'green', 'Water locked inside clay minerals.'],
  ['Carbonate Vein', 'R', 'C', 'cream', 'Veins left by water that once flowed through the parent asteroid.'],
  ['Magnetite Framboid', 'R', 'C', 'slate', 'Raspberry-shaped magnetite crystals, like those in samples from Ryugu.'],
  ['Organic Globule', 'R', 'C', 'ochre', 'Hollow carbon spheres, like those in the Tagish Lake meteorite.'],
  ['Phosphate Crust', 'R', 'C', 'cream', 'Sodium phosphate, found in the samples from Bennu.'],
  ['Tagish Lake Stone', 'R', 'C', 'blue', 'Like the meteorite that fell on a frozen lake in Canada in 2000 and was collected still frozen.'],
  ['Murchison Amino', 'V', 'C', 'ochre', 'Like the meteorite that fell in Australia in 1969, carrying dozens of amino acids.'],
  ['Zag Salt', 'V', 'C', 'blue', 'Salt crystals holding liquid water from the early Solar System, as in the Zag meteorite.'],
  ['Ryugu Grain', 'V', 'C', 'slate', 'Hayabusa2 brought 5.4 g of Ryugu to Earth in 2020.'],
  ['Bennu Pebble', 'L', 'C', 'blue', 'OSIRIS-REx brought 121.6 g of Bennu in 2023, with all five bases of DNA and RNA.'],

  ['Frost Crust', 'R', 'C', 'cream', 'Water frost on the surface of 24 Themis, found in 2010.'],
  ['Ice Jet', 'R', 'C', 'blue', 'Water vapour escaping from Ceres was detected in 2014.'],
  ['Main-Belt Comet', 'R', 'P', 'cream', 'An asteroid that grows a tail near the Sun, like 133P/Elst-Pizarro.'],
  ['Comet Nucleus', 'R', 'P', 'slate', 'Ice and dust shaped like a rubber duck, like 67P.'],
  ['Dark Comet', 'R', 'P', 'violet', 'Moves like a comet, pushed by escaping gas, but shows no tail. First found in 2023.'],
  ['Centaur Outburst', 'R', 'P', 'ochre', 'Like 29P, a frozen world between Jupiter and Neptune that flares up several times a year.'],
  ['Sungrazer', 'V', 'P', 'verm', 'Kreutz comets dive through the Sun\'s outer atmosphere.'],
  ['Six Tails', 'V', 'P', 'cream', 'P/2013 P5 spun so fast it shed six tails.'],
  ['Geminid Parent', 'V', 'P', 'verm', '3200 Phaethon sheds the dust of the Geminid meteor shower.'],
  ['Ceres Brine', 'L', 'P', 'cream', 'The bright spots in Occator crater on Ceres are salts left by brine from below.'],

  ['Peanut', 'R', 'P', 'ochre', 'Two lobes joined at a neck, like Itokawa.'],
  ['Spinning Top', 'R', 'P', 'slate', 'A ridge round the equator from fast spin, like Ryugu and Bennu.'],
  ['Tumbler', 'R', 'P', 'ochre', 'Rolls chaotically instead of spinning on one axis, like 4179 Toutatis.'],
  ['Snowman', 'R', 'P', 'verm', 'Two bodies that touched gently and stuck, like Arrokoth.'],
  ['Dog Bone', 'R', 'P', 'slate', 'Shaped like a bone, with two moons, like 216 Kleopatra.'],
  ['Twin Pair', 'R', 'P', 'cream', 'Two equal bodies orbiting each other, like 90 Antiope.'],
  ['Ida & Dactyl', 'V', 'P', 'ochre', 'The first asteroid moon ever found, by the Galileo probe in 1993.'],
  ['Triple', 'V', 'P', 'slate', '87 Sylvia has two moons, Romulus and Remus.'],
  ['Dimorphos', 'V', 'P', 'cream', 'Hit by NASA\'s DART in 2022: its orbit became about half an hour shorter.'],
  ['Ringed Centaur', 'L', 'P', 'ochre', '10199 Chariklo, a small world with two rings, found in 2014.'],

  ['Shock Vein', 'R', 'C', 'verm', 'Black veins of melted rock left by collisions.'],
  ['Breccia Mosaic', 'R', 'C', 'ochre', 'Broken pieces glued together by later impacts.'],
  ['Impact Melt', 'R', 'C', 'verm', 'Rock melted by a collision and frozen again.'],
  ['Black Chondrite', 'R', 'C', 'slate', 'A stony rock darkened by shock.'],
  ['Fusion Crust', 'R', 'C', 'ochre', 'Glassy skin from skimming Earth\u2019s upper air and escaping back to space, like the 1972 Great Daylight Fireball.'],
  ['Regolith Breccia', 'R', 'C', 'slate', 'Asteroid soil pressed into stone, full of gas from the solar wind.'],
  ['Lonsdaleite', 'V', 'C', 'cream', 'Hexagonal diamond, made in an instant by an impact.'],
  ['Chelyabinsk Fragment', 'V', 'C', 'verm', 'Like the 20 m rock that exploded over Russia in 2013.'],
  ['Fresh Face', 'V', 'C', 'ochre', 'Q-type: a surface shaken clean by a close pass to a planet.'],
  ['Chicxulub Kin', 'L', 'C', 'verm', 'A rock like the 10 km asteroid that ended the dinosaurs 66 million years ago.'],

  ['Carbon Black', 'R', 'C', 'slate', 'Darker than charcoal: reflects only about 3% of the light.'],
  ['Hilda', 'R', 'P', 'ochre', 'Locked in step with Jupiter: 3 orbits for every 2 of Jupiter\'s.'],
  ['Trojan', 'R', 'P', 'verm', 'Leads or follows Jupiter round the Sun. NASA\'s Lucy visits them from 2027.'],
  ['Tholin Red', 'R', 'C', 'verm', 'Red organic matter made by radiation on ice.'],
  ['Cold Classical', 'R', 'P', 'verm', 'Beyond Neptune, untouched since the Solar System formed.'],
  ['Phobos Kin', 'R', 'C', 'slate', 'A dark D-type, like the asteroid that Phobos may once have been.'],
  ['Methane Frost', 'V', 'C', 'pink', 'Pinkish methane ice, as on Makemake.'],
  ['Ultra-Red', 'V', 'C', 'verm', 'Among the reddest objects in the Solar System.'],
  ['Sedna', 'V', 'P', 'verm', 'One of the most distant known worlds: one orbit takes about 11,000 years.'],
  ['FarFarOut', 'L', 'P', 'dred', 'The most distant object seen in the Solar System, about 132 times farther than Earth from the Sun.'],

  ['Eucrite', 'R', 'C', 'navy', 'Basalt from the crust of Vesta. About 1 in 20 meteorites comes from Vesta.'],
  ['Diogenite', 'R', 'C', 'green', 'From deeper inside Vesta.'],
  ['Howardite', 'R', 'C', 'navy', 'A mix of Vesta\'s crust and deep rock.'],
  ['Mesosiderite', 'R', 'C', 'slate', 'Half metal, half basalt.'],
  ['Aubrite', 'R', 'C', 'cream', 'Pale enstatite rock from a small planet that formed with very little oxygen.'],
  ['Olivine Mantle', 'R', 'C', 'green', 'A-type: green mantle rock from a shattered small planet.'],
  ['Angrite', 'V', 'C', 'navy', 'The oldest volcanic rocks known, 4,564 million years old.'],
  ['Core Shard', 'V', 'C', 'slate', 'The iron core of a small planet, broken open.'],
  ['Moon Rock', 'V', 'C', 'cream', 'Blasted off the Moon by an impact.'],
  ['Mars Rock', 'L', 'C', 'verm', 'Blasted off Mars, like ALH84001, found in Antarctica in 1984.'],

  ['Earth Trojan', 'V', 'P', 'blue', 'Shares Earth\'s orbit round the Sun, like 2010 TK7.'],
  ['Minimoon', 'V', 'P', 'cream', 'Held by Earth for about two months, like 2024 PT5.'],
  ['Quasi-Moon', 'V', 'P', 'slate', 'Kamoʻoalewa, perhaps a piece of the Moon. China\'s Tianwen-2 mission, launched in 2025, will bring back a sample.'],
  ['Fast Rotator', 'V', 'P', 'ochre', 'Spins once every 16 seconds, like 2014 RC.'],
  ['Apophis', 'V', 'P', 'verm', 'On 13 April 2029 it passes closer to Earth than many satellites.'],
  ['Dinkinesh & Selam', 'L', 'P', 'ochre', 'Lucy found in 2023 that its moon is two bodies stuck together.'],
  ['YR4', 'L', 'P', 'verm', 'In 2025 it briefly had a 3% chance of hitting Earth in 2032.'],
  ['ʻOumuamua', 'L', 'P', 'violet', 'The first object seen from another star, in 2017.'],
  ['Borisov', 'L', 'P', 'blue', 'The first comet from another star, in 2019.'],
  ['3I/ATLAS', 'L', 'P', 'violet', 'The third visitor from another star, found in 2025.']
].map(([name, tier, how, ink, fact], i) => ({ n: i + 1, name, tier, how, ink, fact, fam: Math.floor(i / 10) }));

// where each family turns up (region keys from data.js), with overrides for single specimens
const FAM_REG = [
  ['belt', 'inner'], ['belt', 'inner'], ['belt', 'jovian', 'outer'], ['belt', 'jovian'], ['belt', 'jovian', 'outer', 'rings', 'kuiper'],
  ['belt', 'inner'], ['inner', 'mars', 'belt', 'cislunar'], ['jovian', 'outer', 'icegiant', 'kuiper', 'interstellar'], ['inner', 'belt', 'mars', 'cislunar'], ['leo', 'cislunar', 'inner']
];
const OVR = {
  'Hilda': ['jovian'], 'Trojan': ['jovian'], 'Sedna': ['kuiper', 'interstellar'], 'FarFarOut': ['kuiper', 'interstellar'], 'Cold Classical': ['kuiper', 'interstellar'],
  'Methane Frost': ['kuiper', 'interstellar', 'icegiant'], 'Phobos Kin': ['mars', 'belt'], 'Moon Rock': ['cislunar', 'leo'], 'Mars Rock': ['mars'],
  'Snowman': ['kuiper'], 'Ringed Centaur': ['outer', 'icegiant'], 'Centaur Outburst': ['outer', 'icegiant'], 'Comet Nucleus': ['inner', 'jovian', 'outer'],
  'Sungrazer': ['inner'], 'Geminid Parent': ['inner'], 'Ice Jet': ['belt'], 'Ceres Brine': ['belt'], 'Main-Belt Comet': ['belt'], 'Frost Crust': ['belt'],
  'Dimorphos': ['inner', 'cislunar'], 'Peanut': ['inner', 'cislunar'], 'Triple': ['belt'], 'Dinkinesh & Selam': ['belt'],
  'Wild 2 Grain': ['jovian', 'outer'], 'ʻOumuamua': ['*'], 'Borisov': ['*'], '3I/ATLAS': ['*']
};
SPECIMENS.forEach(p => { p.reg = OVR[p.name] || FAM_REG[p.fam]; });
export const TIERS = { R: { name: 'Rare', odds: 150, col: '#c9a24a' }, V: { name: 'Very rare', odds: 1000, col: '#e8789a' }, L: { name: 'Legendary', odds: 8000, col: '#d9532b' } };
// set bonuses for completing a family (applied in main.js)
export const BONUS = ['Harpoons fly 20% faster', '+10% metal from every catch', '+10% rare metals from every catch', '+10% water ice from every catch', '+1 tether', 'Chains last 1 s longer',
  'Tension builds 25% slower', 'Auto-capture 10% faster', 'Refinery 20% faster', 'A gold star on the hull'];
export const REG_NAMES = { leo: 'Earth orbit', cislunar: 'Near the Moon', inner: 'Inner Solar System', mars: 'Mars', belt: 'Asteroid belt', jovian: 'Jupiter', outer: 'Outer Solar System', rings: "Saturn's rings", icegiant: 'Ice giants', kuiper: 'Kuiper Belt', interstellar: 'Beyond Pluto', '*': 'Anywhere' };
export const inRegion = (p, reg) => p.reg[0] === '*' || p.reg.includes(reg);


// ---------- extra inks for the rare specimens (70s spot colours) ----------
export const SPEC_INK = { green: '#4f9a5c', blue: '#3f86c8', pink: '#e8789a', violet: '#7d55a8', ochre: C.ochre, cream: C.cream, slate: C.slate, verm: C.verm, navy: C.navy, dred: C.dred };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

function blob(x, y, r, seed, sq = 0.82, n = 13, wob = 0.38) {
  const R = rng(seed), pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R() * 0.25; const rr = r * (1 - wob * 0.6 + R() * wob); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * sq]); }
  return c => { c.beginPath(); for (let i = 0; i < n; i++) { const p = pts[i], nx = pts[(i + 1) % n]; const m = [(p[0] + nx[0]) / 2, (p[1] + nx[1]) / 2]; if (i === 0) c.moveTo((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2); c.quadraticCurveTo(p[0], p[1], m[0], m[1]); } c.closePath(); };
}
function hatchHi(c, path, x, y, r, a = 0.85) {
  const lx = -0.7, ly = -0.7;
  c.save(); path(c); c.clip();
  c.beginPath(); c.arc(x, y, r * 1.6, 0, 7); c.moveTo(x - lx * r * 0.62 + r * 0.98, y - ly * r * 0.62); c.arc(x - lx * r * 0.62, y - ly * r * 0.62, r * 0.98, 0, Math.PI * 2); c.clip('evenodd');
  c.strokeStyle = C.cream; c.globalAlpha = a;
  const ang = Math.atan2(ly, lx) + Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang), sp = Math.max(2.2, Math.min(3.4, r * 0.1));
  for (let d = -r * 1.3; d < r * 1.3; d += sp) { c.lineWidth = 0.5 + 0.9 * Math.max(0, -(d / r) * 0.5 + 0.5); const cx0 = x - sa * d, cy0 = y + ca * d; c.beginPath(); c.moveTo(cx0 - ca * r * 2, cy0 - sa * r * 2); c.lineTo(cx0 + ca * r * 2, cy0 + sa * r * 2); c.stroke(); }
  c.restore();
}
function sparkle(c, x, y, s, col = C.cream) {
  c.fillStyle = col; c.beginPath();
  c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill();
}
function glow(c, x, y, r, col, a) {
  const [R0, G0, B0] = hex(col); const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${R0},${G0},${B0},${a})`); g.addColorStop(0.45, `rgba(${R0},${G0},${B0},${a * 0.45})`); g.addColorStop(1, `rgba(${R0},${G0},${B0},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}
function rockBody(c, x, y, r, seed, fill, sq, extra) {
  const path = blob(x, y, r, seed, sq);
  path(c); c.fillStyle = fill; c.fill();
  if (extra) { c.save(); path(c); c.clip(); extra(); c.restore(); }
  hatchHi(c, path, x, y, r);
  return path;
}
function moon(c, x, y, r, seed, fill = '#6a6058') { rockBody(c, x, y, r, seed, fill, 0.9); }
function orbit(c, x, y, rx, ry, rot = -0.2) { c.save(); c.strokeStyle = C.cream; c.globalAlpha = 0.6; c.lineWidth = 1; c.setLineDash([1.5, 3.5]); c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.stroke(); c.restore(); }

// draws one rare specimen; r is the body radius in CSS px
export function drawSpec(c, p, x, y, r, got = true) {
  const S = p.n * 7 + 3, ink = SPEC_INK[p.ink], R = rng(S), fam = FAMILIES[p.fam][2];
  if (!got) {
    const path = blob(x, y, r * 0.92, S, 0.82); path(c); c.fillStyle = '#232a35'; c.fill();
    c.save(); c.setLineDash([2, 3]); c.strokeStyle = C.slate; c.globalAlpha = 0.7; c.lineWidth = 1; path(c); c.stroke(); c.restore();
    return;
  }
  if (fam === 'gem') {
    glow(c, x, y, r * 1.7, ink, 0.4);
    rockBody(c, x, y, r, S, '#3b322c', 0.84, () => {
      for (let k = 0; k < 9; k++) {
        const a = R() * 6.28, d = Math.sqrt(R()) * r * 0.62, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * 0.8, cr = r * (0.13 + R() * 0.15);
        const v = []; for (let j = 0; j < 6; j++) { const b = j / 6 * 6.28 + R() * 0.4; v.push([cx + Math.cos(b) * cr * (0.75 + R() * 0.4), cy + Math.sin(b) * cr * (0.75 + R() * 0.4)]); }
        c.fillStyle = ink; c.beginPath(); v.forEach((q, j) => j ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.fill();
        c.fillStyle = mix(p.ink === 'cream' ? '#bfb8a8' : ink, '#f2e8d3', 0.55); c.beginPath(); c.moveTo(cx, cy); c.lineTo(...v[3]); c.lineTo(...v[4]); c.lineTo(...v[5]); c.closePath(); c.fill();
        c.strokeStyle = '#15110e'; c.lineWidth = Math.max(0.8, r * 0.025); c.beginPath(); v.forEach((q, j) => j ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.stroke();
      }
    });
    for (let k = 0; k < 4; k++) { const a = -2.4 + k * 0.9 + R() * 0.3; sparkle(c, x + Math.cos(a) * r * (0.75 + R() * 0.5), y + Math.sin(a) * r * (0.7 + R() * 0.4), r * (0.12 + R() * 0.12)); }
  } else if (fam === 'metal') {
    const base = p.ink === 'ochre' ? '#a8905a' : p.ink === 'cream' ? '#c4c0b4' : p.ink === 'blue' ? '#7f94b0' : '#8f9bab';
    rockBody(c, x, y, r, S, base, 0.8, () => {
      for (const ang of [0.2, 0.2 + Math.PI / 3, 0.2 + 2 * Math.PI / 3]) {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        for (let d = -r * 1.2; d < r * 1.2; d += r * 0.2) { c.strokeStyle = '#2c3340'; c.lineWidth = Math.max(0.8, r * 0.03); c.beginPath(); c.moveTo(x - sa * d - ca * r * 2, y + ca * d - sa * r * 2); c.lineTo(x - sa * d + ca * r * 2, y + ca * d + sa * r * 2); c.stroke(); }
      }
      c.globalAlpha = 0.55; c.fillStyle = C.cream; c.beginPath(); c.moveTo(x - r, y - r * 0.2); c.lineTo(x - r * 0.2, y - r); c.lineTo(x + r * 0.05, y - r); c.lineTo(x - r, y + r * 0.05); c.fill(); c.globalAlpha = 1;
    });
    if (p.ink === 'verm') { c.strokeStyle = C.verm; c.lineWidth = 1.3; for (const k of [1.25, 1.5]) { c.beginPath(); c.ellipse(x - r * k * 0.5, y, r * k * 0.5, r * k * 0.7, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(x + r * k * 0.5, y, r * k * 0.5, r * k * 0.7, 0, 0, 7); c.stroke(); } }
    sparkle(c, x - r * 0.5, y - r * 0.55, r * 0.2);
  } else if (fam === 'ancient') {
    glow(c, x, y, r * 1.6, ink === C.slate ? C.ochre : ink, 0.3);
    rockBody(c, x, y, r, S, '#4a4038', 0.84, () => {
      for (let k = 0; k < 14; k++) { const a = R() * 6.28, d = Math.sqrt(R()) * r * 0.85, cr = r * (0.06 + R() * 0.11); c.fillStyle = k % 3 ? C.ochre : '#d9c9a0'; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.82, cr, 0, 7); c.fill(); c.strokeStyle = '#15110e'; c.lineWidth = Math.max(0.7, r * 0.02); c.stroke(); }
      for (let k = 0; k < 2; k++) { const bp = blob(x + (R() - 0.5) * r, y + (R() - 0.5) * r * 0.7, r * 0.22, S + k, 0.8, 9, 0.7); bp(c); c.fillStyle = p.ink === 'pink' || p.ink === 'violet' || p.ink === 'blue' || p.ink === 'green' ? ink : C.cream; c.fill(); }
    });
  } else if (fam === 'water') {
    rockBody(c, x, y, r, S, '#2f2b2d', 0.84, () => {
      c.strokeStyle = ink === C.slate ? '#9fb5c8' : ink; c.lineWidth = Math.max(1, r * 0.05); c.lineCap = 'round';
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x - r + R() * r * 0.4, y - r * 0.6 + k * r * 0.4); c.bezierCurveTo(x - r * 0.3, y - r * 0.8 + R() * r * 1.4, x + r * 0.3, y - r * 0.6 + R() * r * 1.4, x + r, y - r * 0.5 + k * r * 0.35); c.stroke(); }
      for (let k = 0; k < 4; k++) { const sx = x + (R() - 0.5) * r * 1.2, sy = y + (R() - 0.5) * r; c.fillStyle = C.cream; c.fillRect(sx, sy, r * 0.16, r * 0.16); c.fillStyle = SPEC_INK.blue; c.beginPath(); c.arc(sx + r * 0.08, sy + r * 0.08, r * 0.04, 0, 7); c.fill(); }
    });
    for (let k = 0; k < 3; k++) sparkle(c, x + (R() - 0.3) * r * 1.4, y - r * (0.5 + R() * 0.5), r * 0.1, '#9fb5c8');
  } else if (fam === 'active') {
    const six = p.name === 'Six Tails';
    for (let t = 0; t < (six ? 6 : 1); t++) {
      const a = Math.PI + (six ? (t - 2.5) * 0.18 : 0.15), L = r * (six ? 2.6 : 3.2);
      const g = c.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L); g.addColorStop(0, 'rgba(242,232,211,0.7)'); g.addColorStop(1, 'rgba(242,232,211,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x + Math.cos(a + 1.57) * r * (six ? 0.12 : 0.5), y + Math.sin(a + 1.57) * r * (six ? 0.12 : 0.5)); c.lineTo(x + Math.cos(a) * L + Math.cos(a + 1.57) * r * (six ? 0.3 : 1), y + Math.sin(a) * L + Math.sin(a + 1.57) * r * (six ? 0.3 : 1)); c.lineTo(x + Math.cos(a) * L - Math.cos(a + 1.57) * r * (six ? 0.3 : 1), y + Math.sin(a) * L - Math.sin(a + 1.57) * r * (six ? 0.3 : 1)); c.lineTo(x - Math.cos(a + 1.57) * r * (six ? 0.12 : 0.5), y - Math.sin(a + 1.57) * r * (six ? 0.12 : 0.5)); c.fill();
    }
    if (p.ink === 'verm') glow(c, x + r * 0.3, y, r * 1.6, C.verm, 0.4);
    for (let j = 0; j < 3; j++) { const a = -1.9 + j * 0.45; for (let k = 0; k < 18; k++) { const d = r * (0.9 + k * 0.09), s = 0.4 + R() * 0.6; c.globalAlpha = 1 - k / 18; c.fillStyle = C.cream; c.fillRect(x + Math.cos(a + (R() - 0.5) * 0.25) * d, y + Math.sin(a + (R() - 0.5) * 0.25) * d, s * r * 0.06, s * r * 0.06); } }
    c.globalAlpha = 1;
    rockBody(c, x, y, r, S, p.ink === 'violet' ? '#2c2834' : '#3a3a42', 0.8, () => { c.globalAlpha = 0.85; c.fillStyle = C.cream; c.beginPath(); c.ellipse(x - r * 0.4, y - r * 0.5, r * 0.6, r * 0.35, -0.5, 0, 7); c.fill(); c.globalAlpha = 1; if (p.name === 'Ceres Brine') { glow(c, x + r * 0.15, y + r * 0.1, r * 0.4, C.cream, 0.95); } });
  } else if (fam === 'systems') {
    const f = mix(ink, '#3a332c', 0.55), n = p.name;
    if (n === 'Ringed Centaur') { c.strokeStyle = C.ochre; c.lineWidth = r * 0.09; c.beginPath(); c.ellipse(x, y, r * 1.6, r * 0.42, -0.15, Math.PI, 2 * Math.PI); c.stroke(); }
    if (n === 'Twin Pair') { orbit(c, x, y, r * 0.85, r * 0.3); rockBody(c, x - r * 0.6, y + r * 0.1, r * 0.48, S, f, 0.85); rockBody(c, x + r * 0.62, y - r * 0.12, r * 0.46, S + 1, f, 0.85); }
    else if (n === 'Snowman') { rockBody(c, x - r * 0.42, y + r * 0.12, r * 0.6, S, f, 0.9); rockBody(c, x + r * 0.5, y - r * 0.12, r * 0.44, S + 1, f, 0.9); }
    else if (n === 'Peanut') { rockBody(c, x - r * 0.4, y, r * 0.58, S, f, 0.78); rockBody(c, x + r * 0.42, y - r * 0.05, r * 0.5, S + 1, f, 0.78); }
    else if (n === 'Spinning Top') { const path = cc => { cc.beginPath(); cc.moveTo(x - r, y); cc.quadraticCurveTo(x - r * 0.5, y - r * 0.75, x, y - r * 0.85); cc.quadraticCurveTo(x + r * 0.5, y - r * 0.75, x + r, y); cc.quadraticCurveTo(x + r * 0.5, y + r * 0.75, x, y + r * 0.85); cc.quadraticCurveTo(x - r * 0.5, y + r * 0.75, x - r, y); cc.closePath(); }; path(c); c.fillStyle = f; c.fill(); hatchHi(c, path, x, y, r); c.strokeStyle = C.cream; c.lineWidth = 1; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke(); }
    else if (n === 'Dog Bone') { rockBody(c, x - r * 0.62, y, r * 0.42, S, f, 0.9); rockBody(c, x + r * 0.62, y, r * 0.42, S + 1, f, 0.9); c.fillStyle = f; c.fillRect(x - r * 0.5, y - r * 0.16, r, r * 0.32); orbit(c, x, y, r * 1.3, r * 0.45); moon(c, x - r * 1.2, y - r * 0.3, r * 0.1, S + 2); moon(c, x + r * 1.1, y + r * 0.35, r * 0.08, S + 3); }
    else if (n === 'Tumbler') { rockBody(c, x, y, r * 0.85, S, f, 0.6); c.strokeStyle = C.cream; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r * 1.1, -2.6, -1.6); c.stroke(); c.beginPath(); c.arc(x, y, r * 1.1, 0.5, 1.5); c.stroke(); }
    else {
      rockBody(c, x, y, r * 0.8, S, f, n === 'Ida & Dactyl' ? 0.5 : 0.85);
      if (n === 'Ida & Dactyl') { orbit(c, x, y, r * 1.25, r * 0.5); moon(c, x + r * 1.15, y - r * 0.3, r * 0.14, S + 2); }
      if (n === 'Triple') { orbit(c, x, y, r * 1.2, r * 0.45); orbit(c, x, y, r * 1.55, r * 0.6); moon(c, x - r * 1.1, y + r * 0.25, r * 0.12, S + 2); moon(c, x + r * 1.45, y - r * 0.3, r * 0.1, S + 3); }
      if (n === 'Dimorphos') { orbit(c, x, y, r * 1.3, r * 0.45); moon(c, x + r * 1.2, y + r * 0.2, r * 0.2, S + 2); sparkle(c, x + r * 1.2, y + r * 0.2, r * 0.35, C.verm); }
    }
    if (n === 'Ringed Centaur') { rockBody(c, x, y, r * 0.75, S, f, 0.85); c.strokeStyle = C.ochre; c.lineWidth = r * 0.09; c.beginPath(); c.ellipse(x, y, r * 1.6, r * 0.42, -0.15, 0, Math.PI); c.stroke(); c.strokeStyle = C.cream; c.lineWidth = r * 0.03; c.beginPath(); c.ellipse(x, y, r * 1.75, r * 0.47, -0.15, 0, Math.PI); c.stroke(); }
  } else if (fam === 'impact') {
    glow(c, x, y, r * 1.6, C.verm, p.tier === 'L' ? 0.55 : 0.32);
    rockBody(c, x, y, r, S, '#3a2e2a', 0.84, () => {
      for (let k = 0; k < 5; k++) {
        let px = x + (R() - 0.5) * r * 1.6, py = y + (R() - 0.5) * r * 1.2; const pts = [[px, py]];
        for (let j = 0; j < 5; j++) { px += (R() - 0.3) * r * 0.35; py += (R() - 0.5) * r * 0.35; pts.push([px, py]); }
        c.strokeStyle = k % 2 ? C.ochre : C.verm; c.lineWidth = Math.max(1.2, r * 0.06); c.beginPath(); pts.forEach((q, j) => j ? c.lineTo(...q) : c.moveTo(...q)); c.stroke();
        c.strokeStyle = C.cream; c.lineWidth = Math.max(0.5, r * 0.015); c.stroke();
      }
    });
    if (p.name === 'Lonsdaleite') for (let k = 0; k < 3; k++) sparkle(c, x + (R() - 0.5) * r * 1.6, y - r * (0.4 + R() * 0.6), r * 0.16);
  } else if (fam === 'dark') {
    glow(c, x, y, r * 1.5, C.dred, 0.35);
    rockBody(c, x, y, r, S, '#3e1a14', 0.84, () => {
      for (let k = 0; k < 6; k++) { const bp = blob(x + (R() - 0.5) * r * 1.4, y + (R() - 0.5) * r, r * (0.15 + R() * 0.2), S + k * 3, 0.7, 9, 0.6); bp(c); c.fillStyle = p.ink === 'pink' ? SPEC_INK.pink : p.ink === 'slate' ? '#2a2a30' : C.verm; c.globalAlpha = 0.85; c.fill(); }
      c.globalAlpha = 1;
    });
    for (let k = 0; k < 2; k++) sparkle(c, x + (R() - 0.5) * r, y - r * 0.6, r * 0.08);
  } else if (fam === 'worlds') {
    const path = rockBody(c, x, y, r, S, '#3e4654', 0.86, () => {
      c.save(); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 1.5, -0.35, 1.25); c.closePath(); c.clip();
      const L = [[1.5, p.ink === 'green' ? SPEC_INK.green : C.navy], [0.72, p.ink === 'slate' || p.name === 'Mesosiderite' ? '#8f9bab' : SPEC_INK.green], [0.4, '#8f9bab']];
      for (const [k, col] of L) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r * k, 0, 7); c.fill(); }
      if (p.name === 'Mars Rock') { c.fillStyle = C.verm; c.beginPath(); c.arc(x, y, r * 1.5, 0, 7); c.fill(); }
      if (p.name === 'Moon Rock') { c.fillStyle = '#b8b2a6'; c.beginPath(); c.arc(x, y, r * 1.5, 0, 7); c.fill(); }
      c.strokeStyle = C.cream; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + Math.cos(-0.35) * r * 1.5, y + Math.sin(-0.35) * r * 1.5); c.lineTo(x, y); c.lineTo(x + Math.cos(1.25) * r * 1.5, y + Math.sin(1.25) * r * 1.5); c.stroke();
      c.restore();
    });
  } else if (fam === 'visitor') {
    glow(c, x, y, r * 2, ink, p.tier === 'L' ? 0.55 : 0.35);
    c.strokeStyle = C.cream; c.lineWidth = 1; c.setLineDash([2, 4]); c.globalAlpha = 0.7;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x - r * 1.1, y + k * r * 0.18); c.lineTo(x - r * 2.6, y + k * r * 0.22); c.stroke(); }
    c.setLineDash([]); c.globalAlpha = 1;
    if (p.name === 'Borisov') { const g = c.createLinearGradient(x, y, x - r * 3, y); g.addColorStop(0, 'rgba(242,232,211,.7)'); g.addColorStop(1, 'rgba(242,232,211,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - r * 0.4); c.lineTo(x - r * 3, y - r); c.lineTo(x - r * 3, y + r); c.lineTo(x, y + r * 0.4); c.fill(); }
    const cig = p.name === 'ʻOumuamua';
    const path = blob(x, y, r * (cig ? 1.15 : 0.85), S, cig ? 0.26 : 0.8, 13, cig ? 0.15 : 0.38);
    path(c); c.fillStyle = cig ? '#6a3a2c' : '#3a3440'; c.fill(); hatchHi(c, path, x, y, r);
    if (p.tier === 'L') sparkle(c, x + r * 0.9, y - r * 0.6, r * 0.25);
  }
}

// cached sprites for flight: one canvas per specimen and size
const SPR = new Map();
export function specSprite(p, r, dpr) {
  const rr = Math.max(4, Math.round(r)), key = p.n + ':' + rr + ':' + dpr;
  let s = SPR.get(key);
  if (!s) {
    const half = Math.ceil(rr * 3.4), cv = document.createElement('canvas');
    cv.width = cv.height = Math.ceil(half * 2 * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSpec(c, p, half, half, rr, true);
    s = { cv, half };
    if (SPR.size > 40) SPR.delete(SPR.keys().next().value);
    SPR.set(key, s);
  }
  return s;
}
