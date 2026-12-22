// An optional pack of extra worlds: one galaxy, from the Star Wars films. main.js looks for this file and does without it when it isn't there.
// Sizes and places come from the official galaxy map and the films; every surface here is painted from scratch.

import CHART from './pack_chart.js';
import { skyOfGal, uvOf } from './catalog.js';

const film = (title, year) => ({ title, year });
const ANH = film('A New Hope', 1977), ESB = film('The Empire Strikes Back', 1980), RJ = film('Return of the Jedi', 1983), TPM = film('The Phantom Menace', 1999),
  AOC = film('Attack of the Clones', 2002), ROS = film('Revenge of the Sith', 2005), RO = film('Rogue One', 2016), TLJ = film('The Last Jedi', 2017);
// map: where it stands on the official map (a picture 4,000 across; a grid square, 145.6, is 5,000 light-years)
const BODIES = {
  tatooine: { name: 'Tatooine', film: ANH, map: [2854, 3051], grid: 'R-16', region: 'Outer Rim', R: 5232.5, day: 23, climate: 'Hot and dry',
    star: { name: 'Tatoo I', teff: 5700, rs: 1.05, a: 1.1 }, star2: { teff: 4500, rs: 0.8, a: 1.12, sep: 13 }, tilt: 9, spin: 0.9, settle: 152, zeta: 58 },
  alderaan: { name: 'Alderaan', film: ANH, map: [2118, 2076], grid: 'M-10', region: 'Core Worlds', R: 6250, day: 24, climate: 'Temperate',
    star: { name: 'Alderaan', teff: 5800, rs: 1, a: 1 }, tilt: 14, spin: 0.8, side: 98, settle: 46 },
  yavin4: { name: 'Yavin 4', film: ANH, map: [2596, 1489], grid: 'P-6', region: 'Outer Rim', R: 5100, day: 24, climate: 'Temperate to tropical',
    star: { name: 'Yavin', teff: 6100, rs: 1.1, a: 1.3 }, parent: 'yavin', r: 420000, tilt: 10, spin: 0.8, side: 104, settle: 52, rise: -48 },
  hoth: { name: 'Hoth', film: ESB, map: [1786, 3328], grid: 'K-18', region: 'Outer Rim', R: 3600, day: 23, climate: 'Frozen',
    star: { name: 'Hoth', teff: 6400, rs: 1.2, a: 3.4 }, tilt: 20, spin: 0.9, side: 70, settle: 44 },
  dagobah: { name: 'Dagobah', film: ESB, map: [2166, 3459], grid: 'M-19', region: 'Outer Rim', R: 7205, day: 23, climate: 'Hot and humid',
    star: { name: 'Darlo', teff: 5600, rs: 1, a: 1 }, tilt: 12, spin: 0.7, side: 82, settle: 56, moonIds: ['dagmoon'] },
  bespin: { name: 'Bespin', film: ESB, map: [1786, 3310], grid: 'K-18', region: 'Outer Rim', R: 59000, day: 12, climate: 'Mild, high in the clouds',
    star: { name: 'Bespin', teff: 5400, rs: 0.95, a: 1.4 }, tilt: 8, spin: 1.6, side: 60, settle: 70, moonIds: ['besmoon1', 'besmoon2'] },
  endor: { name: 'Endor', film: RJ, map: [1422, 3062], grid: 'H-16', region: 'Outer Rim', R: 2450, day: 18, climate: 'Temperate',
    star: { name: 'Endor I', teff: 5560, rs: 1.2, a: 1.1 }, parent: 'endorgiant', r: 520000, tilt: 16, spin: 0.9, side: 100, settle: 34, rise: -48 },
  naboo: { name: 'Naboo', film: TPM, map: [2415, 3098], grid: 'O-17', region: 'Mid Rim', R: 6060, day: 26, climate: 'Temperate',
    star: { name: 'Naboo', teff: 5900, rs: 1, a: 1.05 }, tilt: 15, spin: 0.8, side: 92, settle: 62, moonIds: ['nabmoon'] },
  coruscant: { name: 'Coruscant', film: TPM, map: [1927, 2064], grid: 'L-9', region: 'Core Worlds', R: 6120, day: 24, climate: 'Temperate, controlled',
    star: { name: 'Coruscant Prime', teff: 5783, rs: 1, a: 1.2 }, tilt: 14, spin: 0.8, settle: 108 },
  kamino: { name: 'Kamino', film: AOC, map: [3577, 3265], grid: '\u2014', region: 'Beyond the Outer Rim', off: 1, R: 9635, day: 27, climate: 'Storms and rain',
    star: { name: 'Kamino', teff: 6000, rs: 1, a: 1.3 }, tilt: 8, spin: 0.9, side: 88, settle: 78, moonIds: ['kammoon'] },
  geonosis: { name: 'Geonosis', film: AOC, map: [2864, 3057], grid: 'R-16', region: 'Outer Rim', R: 5685, day: 30, climate: 'Hot and dry',
    star: { name: 'Ea', teff: 4900, rs: 0.9, a: 0.8 }, tilt: 24, spin: 0.7, side: 70, settle: 56 },
  kashyyyk: { name: 'Kashyyyk', film: ROS, map: [2619, 2055], grid: 'P-9', region: 'Mid Rim', R: 6382.5, day: 26, climate: 'Temperate',
    star: { name: 'Kashyyyk', teff: 5900, rs: 1, a: 1.02 }, tilt: 8, spin: 0.8, side: 96, settle: 48, moonIds: ['kasmoon1', 'kasmoon2'] },
  mustafar: { name: 'Mustafar', film: ROS, map: [1953, 3508], grid: 'L-19', region: 'Outer Rim', R: 2100, day: 36, climate: 'Hot, with ash storms',
    star: { name: 'Priate', teff: 5172, rs: 0.94, a: 1.2 }, tilt: 6, spin: 0.9, settle: 86 },
  jedha: { name: 'Jedha', film: RO, map: [1385, 2132], grid: 'H-10', region: 'Mid Rim', R: 5631.5, day: 0, climate: 'Cold desert',
    star: { name: 'Jedha', teff: 6000, rs: 0.95, a: 1.5 }, parent: 'najedha', r: 460000, tilt: 10, spin: 0.8, side: 80, settle: 50, rise: -50 },
  scarif: { name: 'Scarif', film: RO, map: [3008, 2858], grid: 'S-15', region: 'Outer Rim', R: 4556, day: 0, climate: 'Warm, tropical',
    star: { name: 'Scarif', teff: 6100, rs: 1, a: 1 }, tilt: 12, spin: 0.8, side: 84, settle: 40 },
  crait: { name: 'Crait', film: TLJ, map: [2292, 3156], grid: 'N-17', region: 'Outer Rim', R: 3700, day: 27, climate: 'Temperate',
    star: { name: 'Crait', teff: 6300, rs: 1.05, a: 0.95 }, tilt: 9, spin: 0.8, side: 74, settle: 66 },
  // seen in the sky, never visited
  yavin: { name: 'Yavin', kind: 'sky', R: 99000, tilt: 14, spin: 2 },
  endorgiant: { name: 'Endor\u2019s giant', kind: 'sky', R: 69000, tilt: 12, spin: 2 },
  najedha: { name: 'NaJedha', kind: 'sky', R: 52000, tilt: 18, spin: 1 },
  nabmoon: { name: 'Onoam', kind: 'sky', parent: 'naboo', R: 900, r: 40000, psi: -48, lift: 10, tilt: 0, spin: 0.2 },
  dagmoon: { name: 'Dagobah\u2019s moon', kind: 'sky', parent: 'dagobah', R: 700, r: 42000, psi: -52, lift: 8, tilt: 0, spin: 0.2 },
  besmoon1: { name: 'Bespin\u2019s large moon', kind: 'sky', parent: 'bespin', R: 2400, r: 150000, psi: -40, lift: 12, tilt: 0, spin: 0.2 },
  besmoon2: { name: 'Bespin\u2019s small moon', kind: 'sky', parent: 'bespin', R: 1100, r: 110000, psi: -60, lift: 3, tilt: 0, spin: 0.2 },
  kammoon: { name: 'Kamino\u2019s moon', kind: 'sky', parent: 'kamino', R: 1300, r: 60000, psi: -46, lift: 11, tilt: 0, spin: 0.2 },
  kasmoon1: { name: 'Kashyyyk\u2019s orange moon', kind: 'sky', parent: 'kashyyyk', R: 1100, r: 36000, psi: -45, lift: 12, tilt: 0, spin: 0.2 },
  kasmoon2: { name: 'Kashyyyk\u2019s small moon', kind: 'sky', parent: 'kashyyyk', R: 480, r: 26000, psi: -62, lift: 2, tilt: 0, spin: 0.2 }
};
const IDS = Object.keys(BODIES).filter(id => BODIES[id].film);
const FACTS = {
  tatooine: ['A desert under two suns, Tatoo I and Tatoo II.', 'Moisture farmers draw their water out of the dry air.', 'It lies far from the centre of the galaxy, and smugglers like it that way.'],
  alderaan: ['Forests, plains and mountains under white cloud, as it was before its end.', 'The first Death Star destroyed it in A New Hope. Here it is still whole.', 'Its people chose peace, and kept no weapons.'],
  yavin4: ['A jungle moon of a giant red planet.', 'The rebels hid their base in its ancient stone temples.', 'The attack on the first Death Star set out from here.'],
  hoth: ['Ice from pole to pole.', 'The rebels cut Echo Base out of the ice.', 'The nights are so cold that even the local tauntauns freeze.'],
  dagobah: ['Cloud hides its swamps almost all the time.', 'Yoda spent his exile here.', 'It has no cities and no machines, only a great deal of life.'],
  bespin: ['A giant planet with one thin layer of air a person can breathe.', 'Cloud City floats in that layer.', 'Its mines draw tibanna gas out of the clouds.'],
  endor: ['A forest moon: the trees cover almost all of it.', 'The Ewoks build their villages high in the trees.', 'A generator on its surface held up the shield of the second Death Star.'],
  naboo: ['Green swamps, open plains and wide lakes.', 'The Gungans live in cities under the water, the Naboo on the land.', 'Its inside is full of water: a submarine can cross it through the core.'],
  coruscant: ['One city covers the whole planet.', 'It was the capital of the Republic, and then of the Empire.', 'The city is thousands of levels deep, and daylight never reaches the lowest.'],
  kamino: ['One ocean, no land and storms without end.', 'The clone army of the Republic was grown here, in cities on stilts.', 'It was missing from the Jedi archives: someone had erased it.'],
  geonosis: ['Red rock inside a wide ring of dust, next door to Tatooine.', 'The Clone Wars began here.', 'Its winged people built droid factories deep in the rock.'],
  kashyyyk: ['Forests of giant trees between warm shallow seas.', 'It is the home of the Wookiees, who build in the trees.', 'In Revenge of the Sith they defend it on the beaches, beside the clones.'],
  mustafar: ['Rivers of lava between black plates of crust.', 'Obi-Wan and Anakin fought their duel here.', 'Darth Vader later had his castle built beside the lava.'],
  jedha: ['A cold desert moon with violet-brown highlands.', 'Pilgrims of many faiths came to its holy city.', 'Its kyber crystals went into the first Death Star, which then destroyed the city.'],
  scarif: ['Island chains in a shallow sea, behind a shield that wraps the planet.', 'There is one way in: a gate in the shield, guarded from orbit.', 'The plans of the first Death Star were stolen from its archive.'],
  crait: ['A white crust of salt; where it breaks, the ground is red.', 'The Resistance held out here in an old rebel base.', 'Crystal foxes, the vulptices, live in its caves.']
};
const LYP = 5000 / 145.6, MID = [1926, 2272];              // light-years to a pixel of the map, and the galaxy's centre on it
for (const id of IDS) {
  const b = BODIES[id], x = (b.map[0] - MID[0]) * LYP, z = (b.map[1] - MID[1]) * LYP;
  b.core = Math.round(Math.hypot(x, z) / 1000) * 1000;
  Object.assign(b, { sub: b.film.title + ', ' + b.film.year, kind: 'exo', v2: 1, local: 'swField', facts: FACTS[id] });
  b.rows = [['Region', b.region], b.off ? null : ['Square', b.grid], ['From the core', '\u2248 ' + b.core.toLocaleString('en-GB') + ' light-years'], ['Diameter', Math.round(b.R * 2).toLocaleString('en-GB') + ' km'],
    b.day ? ['Day', b.day + ' hours'] : null, ['Climate', b.climate], ['First seen in', b.sub]].filter(Boolean);
}
const REGIONS = { swField: { name: 'Orbit', rate: 0.5, like: 'inner', mix: { S: 0.28, C: 0.28, M: 0.12, rubble: 0.14, comet: 0.06, ice: 0.12 } } };

const VIEW = {
  tatooine: { tx: 0.12, a0: 2.2 }, alderaan: { tx: 0.25, a0: 0.7 }, yavin4: { tx: 0.2, a0: 1.4 }, hoth: { tx: 0.3, a0: 0.6 }, dagobah: { tx: 0.2, a0: 0.4 }, bespin: { tx: 0.16, a0: 1.1 },
  endor: { tx: 0.25, a0: 1.7 }, naboo: { tx: 0.22, a0: 0.9 }, coruscant: { tx: 0.24, a0: 0.5 }, kamino: { tx: 0.2, a0: 0.2 }, geonosis: { tx: 0.62, a0: 0.8 }, kashyyyk: { tx: 0.18, a0: 2.1 },
  mustafar: { tx: 0.15, a0: 1.1 }, jedha: { tx: 0.2, a0: 0.5 }, scarif: { tx: 0.24, a0: 1.2 }, crait: { tx: 0.26, a0: 0.4 },
  yavin: { tx: 0.14, a0: 0.8 }, endorgiant: { tx: 0.12, a0: 0.5 }, najedha: { tx: 0.2, a0: 0.3 }
};
for (const id in BODIES) if (!VIEW[id]) VIEW[id] = { tx: 0, a0: 1.57 };
const moon = seed => ({ mode: 1, bump: 2.2, seed });
const LOOK = {
  alderaan:  { atm: [0.36, 0.62, 1.0], atmStr: 1.0, atmTh: 0.03, mode: 0, bump: 0.9, aux: 1, seed: [2.3, 7.7, 4.1] },
  yavin4:    { atm: [0.46, 0.62, 1.0], atmStr: 1.1, atmTh: 0.036, mode: 0, bump: 0.7, aux: 1, cloud: [0.94, 0.94, 1.0], seed: [6.4, 3.8, 1.5] },
  dagobah:   { atm: [0.5, 0.7, 0.86], atmStr: 0.9, atmTh: 0.042, mode: 0, bump: 0.8, aux: 1, cloud: [0.84, 0.89, 0.92], seed: [8.7, 1.3, 3.9] },
  bespin:    { atm: [1.0, 0.76, 0.52], atmStr: 0.6, atmTh: 0.034, mode: 2, limb: 0.5, bump: 0.35, seed: [3.4, 6.1, 2.7] },
  naboo:     { atm: [0.26, 0.7, 0.76], atmStr: 1.0, atmTh: 0.034, mode: 0, bump: 0.75, aux: 1, cloud: [0.95, 1.0, 0.99], seed: [5.2, 9.4, 7.3] },
  kamino:    { atm: [0.3, 0.52, 1.0], atmStr: 0.85, atmTh: 0.04, mode: 0, bump: 0.3, aux: 1, night: [0.55, 0.68, 1.0, 0.0], seed: [1.9, 4.6, 8.2] },
  geonosis:  { atm: [1.0, 0.36, 0.16], atmStr: 0.6, atmTh: 0.03, mode: 0, bump: 1.1, aux: 1, cloud: [0.9, 0.5, 0.3], ring: [1.36, 2.3, 3], seed: [7.6, 2.2, 5.9] },
  kashyyyk:  { atm: [0.36, 0.64, 1.0], atmStr: 0.9, atmTh: 0.03, mode: 0, bump: 1.0, aux: 1, seed: [4.8, 8.8, 2.4] },
  jedha:     { atm: [0.62, 0.66, 1.0], atmStr: 0.8, atmTh: 0.03, mode: 0, bump: 0.8, aux: 1, seed: [9.1, 5.5, 1.2] },
  scarif:    { atm: [0.28, 0.72, 1.0], atmStr: 0.95, atmTh: 0.03, mode: 0, bump: 0.8, aux: 1, ring: [1, 1.045, 9], seed: [3.7, 1.8, 6.5] },
  crait:     { atm: [0.6, 0.74, 1.0], atmStr: 0.85, atmTh: 0.034, mode: 0, bump: 0.95, aux: 1, seed: [6.6, 7.2, 3.3] },
  yavin:     { atm: [1.0, 0.5, 0.28], atmStr: 0.4, atmTh: 0.02, mode: 2, limb: 0.6, seed: [2.6, 8.4, 4.4] },
  najedha:   { atm: [0.8, 0.7, 0.75], atmStr: 0.5, atmTh: 0.022, mode: 0, bump: 1.2, seed: [5.3, 6.7, 9.6] },
  tatooine:  { atm: [0.95, 0.86, 0.76], atmStr: 0.5, atmTh: 0.03, mode: 0, bump: 1.25, aux: 1, cloud: [1.0, 0.97, 0.94], seed: [2.5, 6.6, 3.2] },
  hoth:      { atm: [0.42, 0.8, 1.0], atmStr: 0.95, atmTh: 0.034, mode: 0, bump: 1.3, aux: 1, cloud: [0.86, 0.96, 1.0], seed: [1.2, 2.9, 7.5] },
  endor:     { atm: [0.36, 0.66, 1.0], atmStr: 1.25, atmTh: 0.03, mode: 0, bump: 0.8, aux: 1, seed: [9.2, 8.1, 3.6] },
  coruscant: { atm: [0.55, 0.6, 1.0], atmStr: 0.85, atmTh: 0.03, mode: 0, bump: 0.7, aux: 1, night: [1.0, 0.5, 0.2, 0.03], cloud: [0.86, 0.87, 1.0], seed: [5.5, 4.2, 9.3] },
  mustafar:  { atm: [1.0, 0.3, 0.14], atmStr: 0.8, atmTh: 0.045, mode: 0, bump: 1.3, aux: 1, cloud: [0.5, 0.27, 0.22], night: [1.0, 0.11, 0.015, 0.45], seed: [4.4, 9.1, 2.6] },
  endorgiant:{ atm: [0.85, 0.8, 0.72], atmStr: 0.35, atmTh: 0.02, mode: 2, limb: 0.6, seed: [6.9, 1.4, 5.1] },
  nabmoon: moon([3.6, 8.7, 1.1]), dagmoon: moon([7.1, 2.4, 6.6]), besmoon1: moon([1.4, 5.8, 9.2]), besmoon2: moon([8.2, 3.1, 4.7]), kammoon: moon([5.9, 7.3, 2.8]), kasmoon1: moon([2.2, 9.6, 6.3]), kasmoon2: moon([9.4, 1.7, 3.5])
};
const BODY_COLOR = {
  tatooine: [0.82, 0.7, 0.56], alderaan: [0.4, 0.55, 0.7], yavin4: [0.35, 0.5, 0.55], hoth: [0.7, 0.88, 0.94], dagobah: [0.45, 0.52, 0.45], bespin: [0.86, 0.68, 0.42], endor: [0.2, 0.36, 0.3], naboo: [0.3, 0.6, 0.55],
  coruscant: [0.6, 0.42, 0.3], kamino: [0.3, 0.45, 0.7], geonosis: [0.75, 0.3, 0.14], kashyyyk: [0.25, 0.45, 0.42], mustafar: [0.75, 0.18, 0.07], jedha: [0.75, 0.45, 0.28], scarif: [0.15, 0.55, 0.75], crait: [0.85, 0.84, 0.84]
};
const INK = { tatooine: '#d2a870', alderaan: '#6f9ac0', yavin4: '#5c8f86', hoth: '#a8d4e0', dagobah: '#7f947a', bespin: '#d8a860', endor: '#3f7a56', naboo: '#4fa89a', coruscant: '#d08850', kamino: '#5078b8', geonosis: '#c05a2c', kashyyyk: '#3f8070', mustafar: '#c0341a', jedha: '#c8804a', scarif: '#2ea0c4', crait: '#d8d4d0' };

// ---------- the surfaces ----------
const LIB = `
vec3 wrp(vec3 p,float f,float a){ return p+a*vec3(snoise(p*f+uSeed),snoise(p*f+uSeed.yzx+7.3),snoise(p*f+uSeed.zxy+13.1)); }
vec3 turn(vec3 p,vec3 c,float a){ float s=sin(a),k=cos(a); return p*k+cross(c,p)*s+c*dot(c,p)*(1.-k); }
// weather: cloud bands wound up round a few storms. cover: how much sky shows; more negative is cloudier
float clouds(vec3 p,float cover,float wind){
  vec3 q=p;
  for(int i=0;i<8;i++){
    vec3 h=hash3(vec3(float(i)*3.7+1.,uSeed.x,1.3)); float sg=h.x<0.5?1.:-1.;
    vec3 c=LL(sg*(14.+h.y*42.),h.z*360.+float(i)*45.); float d=acos(clamp(dot(q,c),-1.,1.)), r=0.13+0.15*h.y;
    q=turn(q,c,sg*wind*exp(-d*d/(r*r)));
  }
  vec3 w=wrp(vec3(q.x,q.y*1.8,q.z),2.1,0.24);
  float n=fbm(w*2.2+uSeed*2.)+0.5*fbm3(w*8.+3.)+0.16*fbm3(w*30.);
  return smoothstep(cover,cover+0.5,n);
}
// a giant planet: belts and zones, with eddies where the winds rub against each other
vec3 gas(vec3 p,float la,float k,vec3 A,vec3 B,vec3 C,vec3 D){
  float s=uSeed.x;
  float w=fbm3(vec3(p.x*2.2,p.y*6.,p.z*2.2)+s);
  vec3 q=vec3(p.x*4.6,p.y*20.,p.z*4.6)+vec3(w*1.8); q+=0.45*vec3(snoise(q*0.8),snoise(q*0.8+4.),snoise(q*0.8+9.));
  float e=fbm(q+s), e2=fbm3(vec3(p.x*13.,p.y*64.,p.z*13.)+e*2.2+s);
  float l=la+w*3.4+e*2.6;
  float b=0.5+0.5*sin(l*0.21*k+s), b2=0.5+0.5*sin(l*0.57*k+s*3.), b3=0.5+0.5*sin(l*1.35*k+s*5.);
  vec3 c=mix(A,B,smoothstep(0.12,0.88,b)); c=mix(c,C,smoothstep(0.5,0.95,b2)*0.6); c=mix(c,D,smoothstep(0.6,1.,b3)*0.28);
  c=mix(c,D,smoothstep(0.1,0.7,e2+e*0.5)*0.35);
  return c*(0.9+0.22*e2);
}
// distances to the two nearest points of a scatter, and a number for the nearest: districts and the streets between them
vec3 vor(vec3 p,float f){
  vec3 q=p*f; vec3 i=floor(q); vec3 r=fract(q); float a=9.,b=9.,id=0.;
  for(int iz=-1;iz<=1;iz++) for(int iy=-1;iy<=1;iy++) for(int ix=-1;ix<=1;ix++){
    vec3 g=vec3(float(ix),float(iy),float(iz)); vec3 o=hash3(i+g+uSeed); float d=length(g+o-r);
    if(d<a){ b=a; a=d; id=o.x; } else if(d<b) b=d;
  }
  return vec3(a,b,id);
}
`;
const GLSL = {
alderaan: LIB + `
float ht(vec3 p){ vec3 q=wrp(p,1.7,0.3); return fbm(q*1.9+uSeed)+0.09; }
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float h=ht(p), n2=fbm3(p*7.+2.), n3=fbm3(p*30.+5.), n4=snoise(p*95.), rg=ridge(p*3.8+uSeed);
  float land=smoothstep(-0.01,0.012,h+n3*0.04), shelf=smoothstep(-0.17,0.,h);
  vec3 sea=mix(vec3(0.012,0.055,0.17),vec3(0.04,0.22,0.33),shelf*shelf);
  vec3 grass=mix(vec3(0.07,0.16,0.075),vec3(0.27,0.36,0.2),smoothstep(-0.45,0.5,n2+n3*0.5)); grass*=0.93+0.1*n4;
  grass=mix(grass,vec3(0.45,0.4,0.25),smoothstep(0.02,0.4,fbm3(p*2.7+8.)+n3*0.2)*0.75);             // dry plains
  grass=mix(grass,vec3(0.045,0.12,0.06),smoothstep(0.1,0.45,fbm3(p*4.3+3.))*0.7);                   // woods
  float mt=smoothstep(0.62,0.86,rg)*smoothstep(0.04,0.2,h);
  vec3 col=mix(grass,mix(vec3(0.33,0.29,0.24),vec3(0.62,0.6,0.58),smoothstep(-0.3,0.4,n3+rg-0.8)),mt*0.8);
  col=mix(sea,col,land);
  float sn=smoothstep(60.,74.,abs(la)+n2*14.+mt*12.); col=mix(col,vec3(0.86,0.91,0.95),sn*(0.35+0.65*land));
  return vec4(col,land*(0.2+mt*0.55+n3*0.09+n4*0.02));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ return vec4(min(clouds(p,-0.02,1.9)*0.93+smoothstep(0.2,0.7,fbm3(p*17.+uSeed))*0.25*clouds(p.yzx,0.,1.),0.96),0.,(1.-smoothstep(-0.01,0.012,ht(p)))*0.9,1.); }`,
yavin4: LIB + `
float lake(vec3 p){ vec3 q=wrp(p,4.,0.07); float a=fbm(q*3.9+uSeed.zxy)+0.75*fbm3(p*1.5+uSeed); return a-0.33; }
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm3(p*2.2+uSeed), n2=fbm3(p*8.+2.), n3=fbm3(p*32.+5.), n4=snoise(p*120.), rg=ridge(p*4.6+uSeed);
  vec3 wood=mix(vec3(0.045,0.16,0.12),vec3(0.16,0.33,0.2),smoothstep(-0.5,0.5,n2+n*0.6+n3*0.4));
  wood=mix(wood,vec3(0.1,0.25,0.27),smoothstep(0.,0.5,-n)*0.55);                                     // jungle under a blue haze
  wood=mix(wood,vec3(0.3,0.36,0.24),smoothstep(0.25,0.55,fbm3(p*5.+4.))*0.45); wood*=0.92+0.13*n4;
  wood=mix(wood,vec3(0.2,0.24,0.23),smoothstep(0.7,0.92,rg)*0.5);
  float w=smoothstep(0.,0.02,lake(p)+n3*0.025);
  float rv=(1.-smoothstep(0.,0.012,abs(snoise(wrp(p,5.,0.05)*2.6+uSeed))))*(1.-smoothstep(0.1,0.5,rg-0.4)); w=max(w,rv*0.6);
  vec3 sea=mix(vec3(0.09,0.1,0.34),vec3(0.045,0.05,0.22),smoothstep(0.,0.14,lake(p)));
  vec3 col=mix(wood,sea,w);
  float sn=smoothstep(66.,80.,abs(la)+n2*12.); col=mix(col,vec3(0.86,0.9,0.96),sn*0.8);
  return vec4(col,(1.-w)*(0.2+rg*0.22+n3*0.09+n4*0.03));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  float c=clouds(p,0.12,2.2)*0.85+smoothstep(30.,68.,abs(la)+fbm3(p*4.)*20.)*0.85*clouds(p.zxy,-0.2,2.);
  return vec4(min(c,0.97),0.,smoothstep(0.,0.02,lake(p))*0.8,1.);
}`,
dagobah: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=wrp(p,2.4,0.18); float n=fbm(q*2.2+uSeed), n2=fbm3(p*9.+2.), n3=fbm3(p*36.+5.), n4=snoise(p*130.), rg=ridge(p*5.+uSeed);
  vec3 bog=mix(vec3(0.02,0.065,0.025),vec3(0.11,0.17,0.055),smoothstep(-0.5,0.5,n2+n3*0.6));
  bog=mix(bog,vec3(0.17,0.115,0.055),smoothstep(0.02,0.4,n)*0.75);                                    // peat and roots
  bog=mix(bog,vec3(0.06,0.17,0.1),smoothstep(0.1,0.5,-n)*0.6); bog*=0.9+0.16*n4;
  float w=smoothstep(0.26,0.31,fbm(wrp(p,5.,0.08)*5.2+uSeed.yzx)+n3*0.03), ch=1.-smoothstep(0.,0.02,abs(snoise(q*4.2+uSeed.zxy)));
  float wet=max(w,ch*0.7); vec3 col=mix(bog,vec3(0.015,0.05,0.055),wet);
  return vec4(col,(1.-wet)*(0.24+rg*0.14+n3*0.1+n4*0.04));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  vec3 q=wrp(vec3(p.x,p.y*2.2,p.z),1.8,0.3); float veil=smoothstep(-0.25,0.7,fbm(q*2.6+uSeed)+0.35*fbm3(p*14.));
  float pole=smoothstep(34.,66.,abs(la)+fbm3(p*3.+1.)*22.);
  float w=smoothstep(0.26,0.31,fbm(wrp(p,5.,0.08)*5.2+uSeed.yzx));
  return vec4(clamp(clouds(p,-0.02,1.7)*0.92+smoothstep(0.35,0.9,veil)*0.3+pole*(0.25+0.65*veil),0.,0.97),0.,w*0.6,1.);
}`,
bespin: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float s=uSeed.x, w=fbm3(vec3(p.x*1.6,p.y*3.4,p.z*1.6)+s);
  vec3 q=vec3(p.x*3.,p.y*8.,p.z*3.)+w*1.3; float e=fbm(q+s), e2=fbm3(vec3(p.x*11.,p.y*30.,p.z*11.)+e*2.+s), b=0.5+0.5*sin((la+w*9.+e*5.)*0.17+s);
  vec3 c=mix(vec3(0.5,0.32,0.12),vec3(0.68,0.47,0.19),smoothstep(0.1,0.9,b*0.55+0.25+e*0.7));
  c=mix(c,vec3(0.78,0.59,0.29),smoothstep(0.1,0.65,e2+e*0.5)*0.5);
  c=mix(c,vec3(0.62,0.34,0.19),smoothstep(0.1,0.55,-e+w*0.6)*0.42);                                    // rosy haze
  vec3 f=vec3(p.x*9.+p.y*5.,p.y*16.,p.z*9.); float fl=smoothstep(0.2,0.55,fbm(f+s*2.)+0.16*e2); c=mix(c,vec3(0.3,0.155,0.06),fl*0.5);   // dark holes in the deck
  c=mix(c,vec3(0.4,0.24,0.19),smoothstep(44.,84.,abs(la)+e*12.)*0.6);
  return vec4(c*(0.95+0.12*e2),0.5+e*0.25+e2*0.12-fl*0.12);
}`,
naboo: LIB + `
float ht(vec3 p){ vec3 q=wrp(p,1.3,0.34); return fbm(q*1.5+uSeed)+0.11; }
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float h=ht(p), n2=fbm3(p*7.+2.), n3=fbm3(p*30.+5.), n4=snoise(p*100.), rg=ridge(p*4.+uSeed);
  float land=smoothstep(-0.012,0.014,h+n3*0.04), shelf=smoothstep(-0.24,0.,h);
  vec3 sea=mix(vec3(0.006,0.085,0.105),vec3(0.03,0.26,0.25),shelf*shelf);
  vec3 g=mix(vec3(0.016,0.07,0.05),vec3(0.075,0.18,0.085),smoothstep(-0.45,0.5,n2+n3*0.5)); g*=0.92+0.12*n4;
  g=mix(g,vec3(0.24,0.33,0.16),smoothstep(0.15,0.5,fbm3(p*3.6+4.))*0.6);                             // the great grass plains
  float bog=smoothstep(0.3,0.36,fbm3(p*13.+uSeed)); g=mix(g,vec3(0.03,0.2,0.2),bog*0.75);            // swamps
  float mt=smoothstep(0.72,0.92,rg)*smoothstep(0.08,0.24,h); g=mix(g,vec3(0.33,0.36,0.34),mt*0.6);
  vec3 col=mix(sea,g,land);
  float sn=smoothstep(66.,78.,abs(la)+n2*12.); col=mix(col,vec3(0.8,0.93,0.93),sn*0.85);
  return vec4(col,land*(0.16+mt*0.45+n3*0.08-bog*0.08));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  // long combed wisps rather than heaps
  vec3 q=p; for(int i=0;i<5;i++){ vec3 h=hash3(vec3(float(i)*5.1+2.,uSeed.y,4.4)); vec3 c=LL((h.x<0.5?-1.:1.)*(10.+h.y*48.),h.z*360.); float d=acos(clamp(dot(q,c),-1.,1.)),r=0.24+0.2*h.x; q=turn(q,c,(h.x<0.5?-1.:1.)*3.2*exp(-d*d/(r*r))); }
  float comb=fbm(vec3(q.x*2.,q.y*13.,q.z*2.)+fbm3(q*3.)*1.6+uSeed), mass=fbm3(q*2.4+uSeed.zxy);
  float c=smoothstep(0.05,0.6,comb+mass*0.8)*0.78+clouds(p,0.34,3.)*0.5;
  return vec4(min(c,0.95),0.,(1.-smoothstep(-0.012,0.014,ht(p)))*0.9,1.);
}`,
kamino: LIB + `
// great storms: arms wound tightly round a clear eye. x: cloud, y: how deep inside a storm
vec2 storm(vec3 p){
  float c=0., k=0.;
  for(int i=0;i<7;i++){
    vec3 h=hash3(vec3(float(i)*3.3+0.7,uSeed.x,9.1)); float sg=h.x<0.5?1.:-1.;
    vec3 a=LL(sg*(16.+h.y*36.),float(i)*51.4+h.z*30.); float R=0.24+0.2*h.y, d=acos(clamp(dot(p,a),-1.,1.)); if(d>R*1.8) continue;
    vec3 e=normalize(cross(vec3(0.02,1.,0.03),a)), u=cross(a,e); float an=atan(dot(p,u),dot(p,e)), x=d/R;
    float tw=an*sg+log(x+0.03)*3.1, n=fbm(vec3(cos(tw)*1.2,sin(tw)*1.2,x*4.)*2.2+h*9.);
    float arm=0.5+0.5*sin(tw*2.+n*2.6), v=smoothstep(0.1,0.75,arm*0.9+n*0.7+0.34*exp(-x*3.));
    v*=(1.-smoothstep(0.75,1.75,x+n*0.3)); v=max(v,exp(-x*x*26.)*0.95); v*=smoothstep(0.02,0.055,x);
    c=max(c,v); k=max(k,1.-smoothstep(0.2,1.5,x));
  }
  return vec2(c,k);
}
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm3(p*3.+uSeed), n2=fbm3(p*13.), sw=snoise(vec3(p.x*60.+n*8.,p.y*160.,p.z*60.));
  vec3 col=mix(vec3(0.003,0.012,0.04),vec3(0.008,0.035,0.085),smoothstep(-0.5,0.6,n+n2*0.4)); col*=0.93+0.1*sw;
  return vec4(col,0.3+sw*0.02);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  vec2 s=storm(p); float b=clouds(p,0.05,2.4), f=fbm3(p*16.+3.);
  float c=clamp(max(s.x*(0.86+0.3*f),b*(0.9-0.5*s.y)),0.,0.98);
  // lightning lights the towers from inside
  float l=0.; for(int i=0;i<34;i++){ vec3 h=hash3(vec3(float(i)*2.7,uSeed.y,3.8)); vec3 a=normalize(hash3(vec3(float(i)*5.9,uSeed.z,1.4))*2.-1.); float d=acos(clamp(dot(p,a),-1.,1.)); l+=exp(-d*d/(0.00008+0.0004*h.x*h.x))*(0.3+0.7*h.y); }
  return vec4(c,clamp(l*smoothstep(0.15,0.6,c)*(0.35+1.4*max(f+0.3,0.)),0.,1.)*1.7,0.95,1.);
}`,
geonosis: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=wrp(p,2.6,0.11); float n=fbm(q*2.1+uSeed), n2=fbm3(p*7.+2.), n3=fbm3(p*30.+5.), rg=ridge(q*3.2+uSeed), r2=ridge(p*11.+n);
  vec3 dust=mix(vec3(0.33,0.07,0.022),vec3(0.6,0.19,0.055),smoothstep(-0.45,0.45,n2+n*0.5+n3*0.3));
  vec3 rock=mix(vec3(0.07,0.018,0.014),vec3(0.23,0.05,0.028),smoothstep(-0.4,0.5,n3+n2*0.4));
  float rk=smoothstep(-0.12,0.3,n+(rg-0.6)*0.5+n3*0.16+n2*0.16); vec3 col=mix(dust,rock,rk*0.9);
  col=mix(col,vec3(0.82,0.36,0.11),smoothstep(0.1,0.5,-n+n2*0.3)*0.7);                                 // pale basins
  float st=0.5+0.5*sin((rg+n2*0.12)*60.); col*=0.92+0.13*st*rk;
  float cn=1.-smoothstep(0.,0.018,abs(snoise(q*3.6+uSeed.zxy))); col=mix(col,vec3(0.07,0.015,0.012),cn*0.5);
  vec2 c1=craters(p,4.5,0.4), c2=craters(p,12.,0.35); col*=1.+clamp(c1.y,0.,1.)*0.18;
  return vec4(col,rk*(0.3+rg*0.3)+r2*0.07-cn*0.25+c1.x*0.6+c2.x*0.25+n3*0.04);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ return vec4(clouds(p,0.5,2.)*0.4,0.,0.,1.); }`,
kashyyyk: LIB + `
float ht(vec3 p){ vec3 q=wrp(p,2.3,0.22); return fbm(q*2.4+uSeed)+0.1-0.14*exp(-p.y*p.y*16.); }
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float h=ht(p), n2=fbm3(p*8.+2.), n3=fbm3(p*36.+5.), n4=snoise(p*120.), rg=ridge(p*4.4+uSeed);
  float land=smoothstep(-0.008,0.01,h+n3*0.05), shelf=smoothstep(-0.13,0.,h+n3*0.03);
  vec3 sea=mix(vec3(0.008,0.04,0.1),vec3(0.04,0.23,0.29),shelf*shelf*shelf);
  vec3 wood=mix(vec3(0.018,0.07,0.018),vec3(0.1,0.2,0.045),smoothstep(-0.45,0.5,n2+n3*0.7)); wood*=0.86+0.24*n4;
  wood=mix(wood,vec3(0.05,0.17,0.09),smoothstep(0.05,0.4,fbm3(p*3.+7.))*0.6);
  float mt=smoothstep(0.7,0.92,rg)*smoothstep(0.08,0.26,h); wood=mix(wood,vec3(0.36,0.34,0.28),mt*0.6);
  float beach=smoothstep(-0.005,0.008,h+n3*0.05)*(1.-smoothstep(0.012,0.035,h+n3*0.05)); wood=mix(wood,vec3(0.6,0.54,0.38),beach*0.45);
  vec3 col=mix(sea,wood,land);
  float sn=smoothstep(66.,77.,abs(la)+n2*12.); col=mix(col,vec3(0.86,0.9,0.92),sn*(0.4+0.6*land));
  return vec4(col,land*(0.26+mt*0.45+n3*0.1+n4*0.05));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ return vec4(clouds(p,0.03,3.1)*0.95,0.,(1.-smoothstep(-0.008,0.01,ht(p)))*0.95,1.); }`,
jedha: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=wrp(p,3.4,0.07); float n=fbm(q*2.3+uSeed), n2=fbm3(p*9.+2.), n3=fbm3(p*36.+5.), rg=ridge(q*3.4+uSeed), r2=ridge(p*13.+n);
  float hi=smoothstep(-0.04,0.16,n+n2*0.42+n3*0.34+(rg-0.6)*0.12);
  vec3 sand=mix(vec3(0.47,0.2,0.08),vec3(0.68,0.34,0.145),smoothstep(-0.45,0.5,n2+n3*0.4));
  sand=mix(sand,vec3(0.66,0.42,0.25),smoothstep(0.2,0.5,-n+n2*0.2)*0.5);
  vec3 rock=mix(vec3(0.115,0.07,0.09),vec3(0.27,0.17,0.175),smoothstep(-0.4,0.5,n3+n2*0.4));          // violet-brown highlands
  float st=0.5+0.5*sin((n+n2*0.2)*80.); rock*=0.92+0.12*st;
  vec3 col=mix(sand,rock,hi*0.94);
  float sn=smoothstep(56.,76.,abs(la)+n2*16.+hi*6.); col=mix(col,vec3(0.82,0.85,0.92),sn*0.85);
  float fr=smoothstep(0.3,0.5,fbm3(p*11.+3.)+n3*0.3)*smoothstep(20.,60.,abs(la)); col=mix(col,vec3(0.78,0.8,0.86),fr*0.4);           // frost
  vec2 c1=craters(p,6.,0.2);
  return vec4(col,hi*(0.34+rg*0.3)+r2*0.08*hi+c1.x*0.3+n3*0.04);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ float c=clouds(p,0.24,1.8), f=fbm3(p*22.+uSeed); return vec4(c*smoothstep(-0.2,0.35,f)*0.95,0.,0.,1.); }`,
scarif: LIB + `
// chains of islands along the seams of the sea floor, each on its own shallow bank
float chain(vec3 p){ vec3 q=wrp(p,1.6,0.26); float a=1.-abs(snoise(q*1.25+uSeed)); return smoothstep(0.52,1.,a)*smoothstep(-0.45,0.3,fbm3(p*2.7+uSeed.yzx)); }
float ht(vec3 p){ float c=chain(p); return c*0.44+fbm(wrp(p,7.,0.05)*6.5+uSeed)*(0.34+0.5*c)-0.42; }
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float h=ht(p), n2=fbm3(p*8.+2.), n3=fbm3(p*36.+5.), n4=snoise(p*120.);
  vec3 sea=mix(vec3(0.004,0.04,0.17),vec3(0.01,0.13,0.33),smoothstep(-0.75,-0.25,h+n2*0.12));
  sea=mix(sea,vec3(0.03,0.34,0.47),smoothstep(-0.3,-0.07,h+n3*0.09)); sea=mix(sea,vec3(0.2,0.62,0.6),smoothstep(-0.13,0.,h+n3*0.09)*0.85);
  sea=mix(sea,vec3(0.62,0.4,0.42),smoothstep(0.2,0.5,fbm3(p*24.+uSeed))*smoothstep(-0.14,-0.04,h)*0.6);     // reefs
  float land=smoothstep(-0.006,0.008,h+n3*0.03);
  vec3 g=mix(vec3(0.06,0.16,0.05),vec3(0.17,0.28,0.1),smoothstep(-0.4,0.5,n3+n2*0.4)); g*=0.9+0.16*n4;
  g=mix(vec3(0.82,0.7,0.54),g,smoothstep(0.012,0.05,h+n3*0.03)); g=mix(g,vec3(0.34,0.24,0.22),smoothstep(0.14,0.26,h)*0.8);         // beaches, palms, old volcanoes
  return vec4(mix(sea,g,land),land*(0.24+h*1.2+n3*0.08));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  float f=fbm3(p*26.+uSeed), puff=smoothstep(0.12,0.5,fbm(p*5.+uSeed.yzx)+f*0.45)*0.85;
  return vec4(min(clouds(p,0.42,2.6)*0.7+puff*0.8,0.95),0.,(1.-smoothstep(-0.006,0.008,ht(p)))*0.95,1.);
}`,
crait: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  // a skin of white salt, combed by the wind, over red mineral
  vec3 q=p; for(int i=0;i<5;i++){ vec3 h=hash3(vec3(float(i)*4.3+1.,uSeed.z,2.6)); vec3 c=LL((h.x-0.5)*110.,h.z*360.); float d=acos(clamp(dot(q,c),-1.,1.)),r=0.25+0.25*h.y; q=turn(q,c,(h.x<0.5?-1.:1.)*2.4*exp(-d*d/(r*r))); }
  float n=fbm(wrp(q,1.8,0.22)*1.8+uSeed), n2=fbm3(p*8.+2.), n3=fbm3(p*32.+5.), rg=ridge(q*3.+uSeed);
  float wind=fbm3(vec3(q.x*4.,q.y*22.,q.z*4.)+n*2.);
  vec3 col=mix(vec3(0.34,0.35,0.37),vec3(0.68,0.67,0.65),smoothstep(-0.55,0.5,wind*0.6+n2*0.35+n*1.1));
  col=mix(col,vec3(0.4,0.34,0.29),smoothstep(0.05,0.45,n+wind*0.3)*0.6);
  float mt=smoothstep(0.7,0.92,rg)*smoothstep(-0.05,0.25,n); col=mix(col,vec3(0.09,0.075,0.08),mt*0.8);          // dark peaks
  vec3 v=vor(wrp(p,7.,0.05),13.); float cr=(1.-smoothstep(0.,0.05,v.y-v.x))*smoothstep(0.12,0.4,fbm3(p*1.8+uSeed.zxy)+n3*0.12);
  col=mix(col,vec3(0.36,0.02,0.018),cr*0.75);                                                                 // the red under the salt
  float bare=smoothstep(0.34,0.58,fbm(wrp(p,5.,0.06)*4.4+uSeed.yzx)+n3*0.12+0.35*fbm3(p*1.8+uSeed.zxy)); col=mix(col,vec3(0.33,0.035,0.03),bare*0.7);
  return vec4(col,0.2+wind*0.07+mt*0.5+rg*0.12-cr*0.16-bare*0.06+n3*0.03);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ return vec4(clouds(p,0.16,3.)*0.66,0.,0.,1.); }`,
yavin: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 c=gas(p,la,0.9,vec3(0.36,0.085,0.035),vec3(0.6,0.21,0.085),vec3(0.24,0.05,0.03),vec3(0.74,0.4,0.21));
  float dx=wdeg(lo-150.)*cos(la*D2R)/9., dy=(la+16.)/4.6, d=length(vec2(dx,dy))+fbm3(p*12.)*0.16;
  c=mix(c,vec3(0.92,0.66,0.46),(1.-smoothstep(0.7,1.05,d))*0.75); c=mix(c,vec3(0.4,0.12,0.08),(1.-smoothstep(0.2,0.6,d))*0.7);
  return vec4(c,0.5);
}`,
najedha: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=wrp(p,1.6,0.26); float n=fbm(q*1.5+uSeed), n2=fbm3(p*7.), n3=fbm3(p*28.), rg=ridge(q*2.8+uSeed);
  vec3 c=mix(vec3(0.34,0.26,0.25),vec3(0.6,0.47,0.4),smoothstep(-0.4,0.45,n+n2*0.4)); c=mix(c,vec3(0.2,0.16,0.18),smoothstep(0.66,0.9,rg)*0.7); c=mix(c,vec3(0.78,0.74,0.72),smoothstep(58.,74.,abs(la)+n2*12.)*0.8);
  vec2 k=craters(p,5.,0.35); return vec4(c*(0.95+0.1*n3),rg*0.25+k.x*0.5+n3*0.05);
}`,
tatooine: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=wrp(p,1.7,0.2); float n=fbm(q*1.5+uSeed), n2=fbm3(p*7.+4.), n3=fbm3(p*28.+1.), rg=ridge(q*3.+uSeed);
  float rk=smoothstep(0.05,0.17,n+n2*0.24+(rg-0.55)*0.22+n3*0.14), salt=smoothstep(0.22,0.46,-n+n2*0.12);
  float dn=snoise(vec3(p.x*22.,p.y*120.,p.z*22.)+vec3(n*7.,n2*3.,0.)), dn2=snoise(vec3(p.x*60.,p.y*210.,p.z*60.)+n2*6.);
  vec3 sand=mix(vec3(0.42,0.285,0.18),vec3(0.62,0.47,0.33),smoothstep(-0.5,0.5,n2+n3*0.4)); sand*=0.95+(0.09*dn+0.05*dn2)*(1.-rk);
  vec3 rock=mix(vec3(0.15,0.095,0.1),vec3(0.31,0.2,0.185),smoothstep(-0.4,0.5,n3+rg*0.3));
  float st=0.5+0.5*sin((n+n2*0.2)*70.); rock*=0.93+0.11*st;
  vec3 col=mix(sand,rock,rk*0.93); col=mix(col,vec3(0.7,0.62,0.54),salt*0.7);
  float cn=(1.-smoothstep(0.,0.02,abs(snoise(q*3.3+uSeed.zxy))))*rk; col=mix(col,vec3(0.14,0.085,0.08),cn*0.6);
  vec2 c1=craters(p,5.,0.18); col*=1.+clamp(c1.y,0.,1.)*0.12;
  return vec4(col,rk*(0.1+rg*0.26)-cn*0.2+(dn*0.05+dn2*0.025)*(1.-rk)*(1.-salt)+c1.x*0.3+n3*0.03);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ return vec4(clouds(p,0.4,2.)*0.62,0.,0.,1.); }`,
mustafar: LIB + `
float heat(vec3 p){
  float n=fbm(p*2.+uSeed), n2=fbm3(p*8.+3.);
  vec3 q=wrp(p,3.,0.1); vec3 v=vor(q,5.5), v2=vor(wrp(p,9.,0.03),17.);
  float a=1.-smoothstep(0.,0.07+0.05*n2,v.y-v.x), b=1.-smoothstep(0.,0.05,v2.y-v2.x);       // rivers between plates of crust
  float melt=smoothstep(0.26,0.42,n+n2*0.14);                                              // seas of lava
  float act=smoothstep(-0.35,0.25,fbm3(p*2.3+7.)+0.12);
  return clamp(max(max(a,b*0.6)*act,melt),0.,1.);
}
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float hot=heat(p), n2=fbm3(p*8.), n3=fbm3(p*30.+1.), rg=ridge(p*5.+uSeed);
  vec3 crust=mix(vec3(0.05,0.04,0.04),vec3(0.17,0.125,0.11),smoothstep(-0.4,0.6,n3+n2*0.4));
  crust=mix(crust,vec3(0.25,0.15,0.1),smoothstep(0.7,0.95,rg)*0.4);
  crust=mix(crust,vec3(0.2,0.035,0.02),smoothstep(-0.2,0.4,fbm3(p*2.6+uSeed.zxy))*0.75);                       // red ground between the rivers
  float skin=fbm3(wrp(p,14.,0.03)*36.);                                                    // dark skin floating on the lava
  vec3 lava=mix(vec3(0.3,0.022,0.005),vec3(0.85,0.16,0.02),smoothstep(0.3,1.15,hot+skin*0.7));
  return vec4(mix(crust,lava,smoothstep(0.2,0.75,hot)),(1.-hot)*0.35+rg*0.28*(1.-hot)+n3*0.06);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  float hot=heat(p), skin=fbm3(wrp(p,14.,0.03)*36.);
  float halo=smoothstep(0.02,0.6,hot);
  return vec4(clouds(p,0.12,3.)*0.86,clamp(hot*(0.72+0.7*skin)+halo*0.1,0.,1.),0.,1.);
}`,
coruscant: LIB + `
// the city: districts within districts, great round hubs with ring roads and avenues. x: ground, y: light, z: height
vec3 city(vec3 p,float la){
  vec3 a=vor(p,7.), b=vor(p,21.), c=vor(p,62.);
  float ea=1.-smoothstep(0.,0.05,a.y-a.x), eb=1.-smoothstep(0.,0.06,b.y-b.x), ec=1.-smoothstep(0.,0.09,c.y-c.x);
  float lamp=0., gr=0.35+0.3*a.z*0.6+0.25*b.z+0.12*c.z, z=b.z*0.5+c.z*0.3;
  float busy=0.35+0.65*smoothstep(-0.35,0.4,fbm3(p*2.4+uSeed)+0.1);
  lamp=ea*0.6+eb*0.5*busy+ec*0.34*busy;
  for(int i=0;i<26;i++){
    vec3 h=hash3(vec3(float(i)*4.9,uSeed.z,2.2)); vec3 q=normalize(hash3(vec3(float(i)*7.7,uSeed.x,6.1))*2.-1.);
    float d=acos(clamp(dot(p,q),-1.,1.)), r=0.06+0.2*h.x*h.x; if(d>r) continue;
    vec3 e=normalize(cross(vec3(0.02,1.,0.03),q)), u=cross(q,e); float an=atan(dot(p,u),dot(p,e));
    float n=4.+floor(h.y*5.), x=d/r*n, ring=1.-smoothstep(0.05,0.13,abs(fract(x)-0.5));
    float sp=6.+floor(h.z*3.)*4., ray=1.-smoothstep(0.,0.006+0.02*r,abs(sin(an*sp*0.5))*d/ (sp*0.5));
    float k=1.-smoothstep(0.82,1.,d/r);
    lamp=mix(lamp,max(ring*0.85,ray*0.75)+ec*0.3+0.12,k*0.92); gr=mix(gr,0.42+0.25*step(0.5,fract(x*0.5))+0.1*c.z,k*0.7);
    lamp=max(lamp,(1.-smoothstep(0.,0.13,d/r))*1.); z=mix(z,0.4+0.5*(1.-d/r),k);
  }
  float gl=hash3(floor(p*260.)).x; lamp+=step(0.8,gl)*0.4*busy+step(0.96,gl)*0.4;
  return vec3(gr,lamp*(0.55+0.6*busy),z);
}
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 c=city(p,la); float n=fbm3(p*3.+2.), n3=fbm3(p*34.);
  vec3 col=mix(vec3(0.17,0.165,0.18),vec3(0.55,0.49,0.42),smoothstep(0.3,0.95,c.x));
  col=mix(col,vec3(0.36,0.23,0.16),smoothstep(0.05,0.45,n)*0.6);                           // the old industrial quarters
  col=mix(col,vec3(0.24,0.29,0.34),smoothstep(0.05,0.45,-n)*0.5); col*=0.88+0.3*n3;
  col=mix(col,vec3(0.72,0.62,0.48),smoothstep(0.35,1.1,c.y)*0.5);                          // the great avenues
  float ice=smoothstep(72.,80.,abs(la)+n*9.); col=mix(col,vec3(0.8,0.84,0.88),ice*0.9);
  return vec4(col,c.z*0.12*(1.-ice));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  vec3 c=city(p,la); float ice=smoothstep(72.,80.,abs(la)+fbm3(p*3.+2.)*9.);
  return vec4(clouds(p,0.18,2.2)*0.85,clamp(c.y*0.9,0.,1.)*(1.-ice*0.9),0.12,1.);
}`,
endor: LIB + `
float ht(vec3 p){ vec3 q=wrp(p,1.9,0.2); return fbm(q*2.1+uSeed)+0.17; }
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float h=ht(p), n2=fbm3(p*8.+2.), n3=fbm3(p*34.+5.), n4=snoise(p*110.), rg=ridge(p*3.6+uSeed);
  float land=smoothstep(-0.01,0.012,h+n3*0.03), shelf=smoothstep(-0.14,0.,h);
  vec3 sea=mix(vec3(0.015,0.06,0.12),vec3(0.04,0.2,0.24),shelf*shelf);
  vec3 wood=mix(vec3(0.022,0.085,0.03),vec3(0.1,0.21,0.07),smoothstep(-0.5,0.55,n2+n3*0.7));
  wood*=0.88+0.2*n4;                                                                        // the crowns of the trees
  wood=mix(wood,vec3(0.26,0.3,0.13),smoothstep(0.3,0.6,fbm3(p*4.+9.))*0.5);                 // clearings
  float mt=smoothstep(0.68,0.9,rg)*smoothstep(0.1,0.3,h);
  vec3 col=mix(wood,mix(vec3(0.26,0.23,0.2),vec3(0.52,0.5,0.47),smoothstep(-0.2,0.6,n3)),mt*0.7);
  col=mix(sea,col,land);
  float sn=smoothstep(64.,76.,abs(la)+n2*12.+mt*8.); col=mix(col,vec3(0.88,0.92,0.95),sn*(0.4+0.6*land));
  return vec4(col,land*(0.22+mt*0.5+n3*0.1+n4*0.03));
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ return vec4(clouds(p,0.12,3.2)*0.96,0.,(1.-smoothstep(-0.01,0.012,ht(p)))*0.9,1.); }`,
endorgiant: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 c=gas(p,la,1.2,vec3(0.6,0.5,0.4),vec3(0.86,0.8,0.7),vec3(0.66,0.44,0.32),vec3(0.94,0.92,0.88));
  float dx=wdeg(lo-20.)*cos(la*D2R)/10., dy=(la-19.)/5.5, d=length(vec2(dx,dy))+fbm3(p*12.)*0.15;
  c=mix(c,vec3(0.93,0.9,0.86),(1.-smoothstep(0.7,1.05,d))*0.8); c=mix(c,vec3(0.72,0.55,0.44),(1.-smoothstep(0.2,0.6,d))*0.6);
  return vec4(c,0.5);
}`,
hoth: LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=wrp(p,2.,0.18); float n=fbm(q*1.8+uSeed), n2=fbm3(p*7.+2.), n3=fbm3(p*30.+3.), rg=ridge(q*3.1+uSeed), r2=ridge(p*11.+n);
  vec3 col=mix(vec3(0.44,0.55,0.66),vec3(0.72,0.77,0.82),smoothstep(-0.45,0.4,n2+n*0.6));
  float sea=smoothstep(0.04,0.18,-n+n2*0.1);                                                // frozen seas: blue ice in broken plates
  vec3 v=vor(wrp(p,5.,0.05),11.); float cr=1.-smoothstep(0.,0.05,v.y-v.x);
  vec3 blue=mix(vec3(0.16,0.34,0.5),vec3(0.42,0.6,0.72),v.z*0.7+0.2+n3*0.2);
  col=mix(col,blue,sea*0.8); col=mix(col,vec3(0.72,0.8,0.86),cr*sea*0.7);
  float mt=smoothstep(0.66,0.9,rg)*(1.-sea);
  col=mix(col,mix(vec3(0.24,0.26,0.3),vec3(0.48,0.5,0.54),smoothstep(-0.2,0.5,n3)),mt*smoothstep(0.1,0.55,r2+n3*0.3)*0.72);     // bare rock on the ridges
  float cv=(1.-smoothstep(0.,0.016,abs(snoise(q*5.+uSeed.zxy))))*(1.-sea); col=mix(col,vec3(0.16,0.34,0.48),cv*0.6);           // crevasses
  vec2 c1=craters(p,5.,0.28);
  return vec4(col,mt*0.55+r2*0.16-cv*0.2-cr*sea*0.18+c1.x*0.5+n3*0.05);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){ return vec4(clouds(p,0.3,2.8)*0.85,0.,0.08,1.); }`,
};
// small moons: old cratered ground in two tints
const MOON = (a, b) => LIB + `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*1.7+uSeed), n3=fbm3(p*24.); vec2 a=craters(p,3.2,0.5), b=craters(p,8.,0.45), c=craters(p,19.,0.4);
  vec3 k=mix(vec3(${a}),vec3(${b}),smoothstep(-0.35,0.4,n+n3*0.2)); k*=1.+clamp(a.y+b.y,0.,1.)*0.4;
  return vec4(k,a.x*0.9+b.x*0.5+c.x*0.25+n3*0.05);
}`;
Object.assign(GLSL, { nabmoon: MOON('0.3,0.34,0.32', '0.55,0.6,0.55'), dagmoon: MOON('0.34,0.33,0.3', '0.62,0.6,0.55'), besmoon1: MOON('0.4,0.33,0.27', '0.7,0.6,0.5'), besmoon2: MOON('0.33,0.3,0.3', '0.55,0.52,0.5'),
  kammoon: MOON('0.36,0.38,0.42', '0.68,0.7,0.74'), kasmoon1: MOON('0.5,0.24,0.1', '0.8,0.46,0.22'), kasmoon2: MOON('0.5,0.5,0.48', '0.8,0.8,0.78') });

// ---------- the sky of this galaxy ----------
// l: degrees round the disc from the way to the galaxy's centre, b: degrees above it (the same frame as the real sky's, catalog.js)
const at2 = (l, b) => uvOf(skyOfGal(l, b)).map(x => x.toFixed(4)).join(',');
const V3 = a => 'vec3(' + a.map(x => x.toFixed(2)).join(',') + ')';
const NEB = [   // l, b, size, colours, seed, strength
  [62, 13, 0.075, [0.62, 0.36, 1.0], [0.24, 0.5, 1.0], 71, 0.5], [71, 6, 0.03, [1.0, 0.4, 0.66], [0.6, 0.5, 1.0], 73, 0.5], [-74, -11, 0.07, [0.2, 0.86, 0.8], [1.0, 0.62, 0.3], 79, 0.46],
  [-62, -4, 0.022, [1.0, 0.74, 0.4], [0.3, 0.8, 0.8], 83, 0.5], [128, 7, 0.05, [1.0, 0.3, 0.24], [1.0, 0.62, 0.36], 89, 0.5], [-128, 16, 0.045, [0.3, 0.56, 1.0], [0.7, 0.8, 1.0], 97, 0.42],
  [176, -13, 0.09, [0.95, 0.4, 0.55], [0.3, 0.7, 0.9], 101, 0.36], [28, -15, 0.034, [1.0, 0.44, 0.34], [0.95, 0.7, 0.45], 103, 0.46], [-32, 12, 0.03, [0.36, 0.7, 1.0], [0.9, 0.5, 0.7], 107, 0.46],
  [100, -30, 0.05, [0.3, 0.8, 0.62], [0.4, 0.5, 1.0], 109, 0.28], [-160, -6, 0.02, [1.0, 0.36, 0.5], [1.0, 0.7, 0.5], 113, 0.5]
];
const SKY = {
  fs: `
vec3 disc(){
  vec3 g=D*G2S; float l=atan(g.y,g.x), b=asin(clamp(g.z,-1.,1.)), d=b/PI;
  float mid=exp(-l*l/0.42), w=0.046+0.012*cos(l*3.+1.3)+0.085*mid;
  float band=exp(-d*d/(w*w)), halo=exp(-d*d/(w*w*8.)), heart=exp(-(l*l+b*b*3.2)/0.055);
  vec3 P=D+3.7; float n1=fbm(P*1.9), nw=fbm3(P*1.7+9.), fg=fbm(P*21.), n2=fbm3(P*4.6+vec3(nw*1.3))+fg*0.14;
  float arm=0.8+0.34*exp(-pow((l-1.05)/0.3,2.))+0.3*exp(-pow((l+1.35)/0.34,2.))+0.22*exp(-pow((abs(l)-2.6)/0.3,2.));
  float lum=band*(0.42+0.58*(n2*0.5+0.5))*(0.5+0.85*mid)*arm+halo*0.13*(0.6+0.4*n1)+heart*0.9;
  // two lanes of dust that part round the bright middle and meet again
  float off=0.05*sin(l*2.4+0.7)+n1*0.035, open=0.075*exp(-l*l/0.2);
  float lane=exp(-pow((b-off-open)/0.034,2.))+exp(-pow((b-off+open*0.8)/0.026,2.))*0.8;
  float dust=smoothstep(0.02,0.6,fbm3(P*3.4+vec3(2.,7.,nw))+fg*0.16)*exp(-d*d/(w*w*0.4));
  lum*=(1.-0.84*dust)*(1.-0.62*clamp(lane,0.,1.)*(0.55+0.45*n2));
  vec3 c=mix(vec3(0.42,0.6,0.92),vec3(1.,0.76,0.46),clamp(mid*1.05+n1*0.22,0.,1.));
  vec3 col=c*lum*0.44+vec3(1.,0.86,0.62)*heart*0.18;
  col+=vec3(1.,0.9,0.8)*pow(snoise(P*70.)*0.5+0.5,7.)*band*0.75*(1.-dust)*uGrain;
  col+=vec3(0.95,0.3,0.45)*smoothstep(0.32,0.7,fbm3(P*7.3+11.))*band*(1.-mid)*(1.-dust)*0.17;
  return col+vec3(0.2,0.45,0.6)*smoothstep(0.3,0.75,fbm3(P*6.1+31.))*band*(1.-mid)*0.1;
}
void main(){
  D=dirOf(gl_FragCoord.xy/uRes);
  vec3 col=vec3(0.004,0.006,0.013)+disc();
${NEB.map(([l, b, r, a, c, s, k]) => `  col+=neb(vec2(${at2(l, b)}),${r.toFixed(4)},${V3(a)},${V3(c)},${s}.,${k.toFixed(2)});`).join('\n')}
  // two small galaxies that keep this one company, and a few far ones
  col+=mcloud(vec2(${at2(-138, -31)}),0.042,0.7,131.,0.62)+mcloud(vec2(${at2(-131, -37)}),0.016,-0.4,137.,0.4);
  col+=galaxy(vec2(${at2(148, 42)}),0.026,0.9,0.42,0.8)+galaxy(vec2(${at2(40, 58)}),0.012,2.4,0.7,0.45)+galaxy(vec2(${at2(-96, 47)}),0.009,0.3,0.3,0.4)+galaxy(vec2(${at2(75, -52)}),0.01,1.7,0.55,0.4);
  gl_FragColor=vec4(col,1.);
}`,
  // its stars, made up: as many of each brightness as our own sky has, crowded towards the disc
  stars(rgb) {
    let sd = 4711; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const gs = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.2832 * r());
    const T = () => { let q = r(); for (const [t, w] of [[3400, 0.24], [4500, 0.24], [5700, 0.18], [6700, 0.12], [9000, 0.12]]) { if (q < w) return t; q -= w; } return 15000; };
    const dir = near => { const l = r() * 360 - 180; return skyOfGal(l, near ? gs() * (9 + 10 * Math.exp(-l * l / 1400)) : Math.asin(2 * r() - 1) * 57.2958); };
    const bright = [], faint = [];
    for (let i = 0; i < 4600; i++) { const v = dir(r() < 0.5), m = Math.max(-1.3, 6 + Math.log10(r() || 1e-9) / 0.51); bright.push([v[0] * 1000, v[1] * 1000, v[2] * 1000, 1000, 0, m, rgb(T())]); }
    for (let i = 0; i < 16000; i++) { const v = dir(r() < 0.82), m = Math.pow(r(), 3); faint.push([v[0], v[1], v[2], 0, 1.2 + m * 1.2, 0, rgb(T()).map(x => x * (0.16 + m * 0.7))]); }
    return { bright, faint };
  },
  // the stretch of sky behind each world when you first go there: l, b, and how far it is rolled (degrees)
  at: { tatooine: [0, 6, -30], alderaan: [64, 8, 24], yavin4: [-36, 6, 36], hoth: [-128, 6, -28], dagobah: [-76, -4, 22], bespin: [30, -8, -40], endor: [-20, -4, 30], naboo: [58, 2, -34], coruscant: [6, -6, 40],
    kamino: [-136, -22, 20], geonosis: [126, 2, 32], kashyyyk: [-66, 4, -24], mustafar: [20, 4, 56], jedha: [140, 26, -30], scarif: [76, 16, 26], crait: [176, -6, -36] },
  // the way from one world to another, on the sky of the one it leads to: that sky is turned so that the centre lies at l = 0
  way(from, to) {
    const a = BODIES[from].map, b = BODIES[to].map, dx = b[0] - a[0], dy = b[1] - a[1], cx = MID[0] - b[0], cy = MID[1] - b[1];
    if (Math.hypot(dx, dy) < 1) return skyOfGal(90, 4);
    return skyOfGal((Math.atan2(dy, dx) - Math.atan2(cy, cx)) * 57.2958, 4);
  }
};

const lyApart = (a, b) => Math.hypot(BODIES[a].map[0] - BODIES[b].map[0], BODIES[a].map[1] - BODIES[b].map[1]) * LYP;
export default {
  key: 'sw',                         // how a saved game calls it
  ids: IDS,                          // the worlds you can go to
  start: 'tatooine',                 // where you come in the first time
  name: 'Star Wars',                 // the pack's name, and the catalogue's heading
  about: 'A galaxy of its own: sixteen worlds from the films, in their places on the official map.',
  faces: [['tatooine', 0.13, 0.27, 10], ['bespin', 0.86, 0.7, 14], ['hoth', 0.74, 0.2, 6], ['mustafar', 0.27, 0.8, 5]],   // on the pack's little picture: which world, where, how big
  tab: 'The galaxy',                 // the chart's button
  code: 'SW',                        // their catalogue numbers: SW-01, SW-02...
  tag: 'fiction',
  note: 'From the Star Wars films: this world is fiction. Painted for this game.',
  mapNote: 'The places, regions and routes follow the official galaxy map. The drawing and the planets were made for this game.',
  // from world to world: how the trip is called, how long it takes to play (seconds) and in the story (days)
  trip: { name: 'Hyperspace jump', hud: 'Hyperspace', why: 'Fiction: no known engine can do this', secs: 60, days: (a, b) => 0.2 + lyApart(a, b) / 30000, ly: lyApart },
  install(to) {
    Object.assign(to.BODIES, BODIES); Object.assign(to.REGIONS, REGIONS); Object.assign(to.LOOK, LOOK);
    Object.assign(to.BODY_COLOR, BODY_COLOR); Object.assign(to.BODY_GLSL, GLSL);
    for (const id of IDS) to.WORLD[id] = { rows: BODIES[id].rows, ink: INK[id] };
  },
  view: VIEW,
  chart: CHART,                      // its own galaxy, drawn by map3d.js
  sky: SKY                           // and its own sky, painted by gl.js
};
