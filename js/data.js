// Real Solar System data (NASA Planetary Fact Sheets, JPL).
// mu: gravitational parameter (km^3/s^2) · R: radius (km)
// a: heliocentric semi-major axis (AU) · r: orbital radius around the planet (km)
// park: parking orbit — 'low' circular at h km, or 'ell' elliptical capture orbit (giants)
// rad: shield level required (radiation belts, dust), out of 20

export const AU = 1.495978707e8; // km
export const MU_SUN = 1.32712440018e11;
export const G0 = 9.80665;
export const C_KMS = 299792.458;

export const BODIES = {
  terra: {
    name: 'Earth', sub: 'Our planet', kind: 'planet', a: 1.0, mu: 398600.4, R: 6371,
    park: { type: 'low', h: 400 }, rad: 1, by: null, local: 'leo', tilt: 23.4, spin: 1,
    facts: [
      'In low orbit you circle Earth every 90 minutes, at 28,000 km/h.',
      'There are more than 10,000 active satellites and over a million pieces of debris larger than 1 cm.',
      'All the other planets of the Solar System would fit side by side in the gap between Earth and the Moon.'
    ]
  },
  lua: {
    name: 'Moon', the: 1, sub: "Earth's moon", kind: 'moon', parent: 'terra', r: 384400, mu: 4902.8, R: 1737.4,
    park: { type: 'low', h: 100 }, rad: 1, by: 'terra', local: 'cislunar', tilt: 6.7, spin: 0.25,
    facts: [
      'It always shows the same face to Earth: it spins once in the time it takes to complete an orbit (27.3 days).',
      'Deep in polar craters that sunlight never reaches, there is water ice colder than −230 °C.',
      'The 12 astronauts who walked on it did so between 1969 and 1972.'
    ]
  },
  venus: {
    name: 'Venus', sub: 'Rocky planet', kind: 'planet', a: 0.723, mu: 324858.6, R: 6051.8,
    park: { type: 'low', h: 300 }, rad: 1, by: 'lua', local: 'inner', tilt: 177, spin: -0.15,
    facts: [
      'The surface is at 465 °C — hotter than Mercury, because of the CO₂ greenhouse effect.',
      "Surface pressure is 92 times Earth's, like being 900 m deep in the ocean.",
      'It spins backwards, and so slowly that one day (243 Earth days) lasts longer than its year (225).'
    ]
  },
  marte: {
    name: 'Mars', sub: 'Rocky planet', kind: 'planet', a: 1.524, mu: 42828.4, R: 3389.5,
    park: { type: 'low', h: 300 }, rad: 1, by: 'lua', local: 'mars', tilt: 25.2, spin: 1,
    facts: [
      'Olympus Mons is about 22 km high: nearly 2.5 times the height of Everest.',
      'Valles Marineris is more than 4,000 km long — about the distance from Lisbon to Moscow.',
      'A radio signal takes between 3 and 22 minutes to reach Earth.'
    ]
  },
  mercurio: {
    name: 'Mercury', sub: 'Rocky planet', kind: 'planet', a: 0.387, mu: 22031.8, R: 2439.7,
    park: { type: 'low', h: 200 }, rad: 3, by: 'venus', local: 'inner', tilt: 0.03, spin: 0.2,
    facts: [
      'With no atmosphere to hold the heat: 430 °C by day, −180 °C at night.',
      'Even this close to the Sun, there is water ice at the bottom of polar craters (MESSENGER probe, 2012).',
      'It is the hardest planet to reach: you have to shed a lot of speed so you do not fall towards the Sun.'
    ]
  },
  ceres: {
    name: 'Ceres', sub: 'Dwarf planet · asteroid belt', kind: 'dwarf', a: 2.767, mu: 62.63, R: 469.7,
    park: { type: 'low', h: 200 }, rad: 1, by: 'marte', local: 'belt', tilt: 4, spin: 1.5,
    facts: [
      'At 940 km across, it is the largest object in the asteroid belt and the only dwarf planet in the inner Solar System.',
      'The bright spots in Occator crater are salts (sodium carbonate) left behind by brine rising from the interior.',
      'The belt is almost empty: large asteroids are, on average, hundreds of thousands of kilometres apart.'
    ]
  },
  jupiter: {
    name: 'Jupiter', sub: 'Gas giant', kind: 'planet', a: 5.204, mu: 1.26686534e8, R: 69911,
    park: { type: 'ell', rp: 1.3, ra: 100 }, rad: 5, by: 'ceres', local: 'jovian', tilt: 3.1, spin: 2.2,
    facts: [
      'It has 2.5 times the mass of all the other planets combined.',
      'The Great Red Spot is a storm larger than Earth, observed since at least 1830.',
      'Its radiation belts are among the most intense in the Solar System. It has more than 90 known moons.'
    ]
  },
  io: {
    name: 'Io', sub: 'Moon of Jupiter', kind: 'moon', parent: 'jupiter', r: 421700, mu: 5959.9, R: 1821.6,
    park: { type: 'low', h: 200 }, rad: 13, by: 'jupiter', local: 'jovian', tilt: 0, spin: 0.4,
    radTxt: '≈ 36 Sv per day',
    facts: [
      'The most volcanically active world in the Solar System: more than 400 active volcanoes.',
      "Jupiter's tides constantly stretch and squeeze Io, heating its interior.",
      'Radiation in orbit: about 36 Sv per day. A dose of 5 Sv is often fatal.'
    ]
  },
  europa: {
    name: 'Europa', sub: 'Moon of Jupiter', kind: 'moon', parent: 'jupiter', r: 671034, mu: 3202.7, R: 1560.8,
    park: { type: 'low', h: 200 }, rad: 9, by: 'jupiter', local: 'jovian', tilt: 0, spin: 0.35,
    radTxt: '≈ 5.4 Sv per day',
    facts: [
      "Beneath an ice shell 15 to 25 km thick lies a salty ocean holding about twice the water of all Earth's oceans.",
      'The brown lines are cracks in the ice, perhaps stained by salts from the ocean.',
      'One of the best places in the Solar System to look for life.'
    ]
  },
  ganimedes: {
    name: 'Ganymede', sub: 'Moon of Jupiter', kind: 'moon', parent: 'jupiter', r: 1070412, mu: 9887.8, R: 2634.1,
    park: { type: 'low', h: 300 }, rad: 5, by: 'jupiter', local: 'jovian', tilt: 0, spin: 0.3,
    radTxt: '≈ 0.08 Sv per day',
    facts: [
      'The largest moon in the Solar System: 5,268 km across, bigger than Mercury.',
      'It is the only moon with its own magnetic field.',
      'It also hides a saltwater ocean beneath its ice.'
    ]
  },
  calisto: {
    name: 'Callisto', sub: 'Moon of Jupiter', kind: 'moon', parent: 'jupiter', r: 1882709, mu: 7179.3, R: 2410.3,
    park: { type: 'low', h: 300 }, rad: 1, by: 'jupiter', local: 'jovian', tilt: 0, spin: 0.25,
    radTxt: 'very low',
    facts: [
      'One of the most heavily cratered surfaces in the Solar System: almost unchanged for 4 billion years.',
      'It lies outside the most intense radiation belts — NASA studied it for a crewed base (HOPE study, 2003).',
      'The Valhalla basin has concentric rings up to 3,800 km across.'
    ]
  },
  saturno: {
    name: 'Saturn', sub: 'Gas giant', kind: 'planet', a: 9.583, mu: 3.7931187e7, R: 58232,
    park: { type: 'ell', rp: 1.35, ra: 100 }, rad: 3, by: 'jupiter', local: 'rings', tilt: 26.7, spin: 2.1,
    facts: [
      'Its density is so low (0.69 g/cm³) that it would float in water.',
      'The rings are 280,000 km across but in many places only about 10 m thick. They are more than 99% water ice.',
      'At the north pole there is a six-sided storm, the hexagon, larger than Earth. It has more than 270 known moons.'
    ]
  },
  tita: {
    name: 'Titan', sub: 'Moon of Saturn', kind: 'moon', parent: 'saturno', r: 1221870, mu: 8978.1, R: 2574.7,
    park: { type: 'low', h: 1500 }, rad: 1, by: 'saturno', local: 'rings', tilt: 0, spin: 0.2,
    facts: [
      "The only moon with a thick atmosphere: surface pressure is 1.5 times Earth's.",
      'It has rivers, lakes and seas of liquid methane and ethane, at −179 °C.',
      "The Huygens probe landed there in 2005. NASA's Dragonfly is due to arrive in 2034."
    ]
  },
  encelado: {
    name: 'Enceladus', sub: 'Moon of Saturn', kind: 'moon', parent: 'saturno', r: 237948, mu: 7.21, R: 252.1,
    park: { type: 'low', h: 50 }, rad: 3, by: 'saturno', local: 'rings', tilt: 0, spin: 0.5,
    facts: [
      'Geysers at the south pole blast water vapour and ice into space from a hidden ocean.',
      'It reflects almost all the light it receives: one of the whitest objects in the Solar System.',
      "Ice from the geysers feeds Saturn's E ring."
    ]
  },
  urano: {
    name: 'Uranus', sub: 'Ice giant', kind: 'planet', a: 19.191, mu: 5.793939e6, R: 25362,
    park: { type: 'ell', rp: 1.5, ra: 100 }, rad: 3, by: 'saturno', local: 'icegiant', tilt: 97.8, spin: -1.4,
    facts: [
      'It spins on its side, with its axis tilted 98°. Each pole gets about 42 years of daylight and then 42 of darkness.',
      'Methane in the atmosphere absorbs red light, giving it this blue-green colour.',
      'Only one probe has visited it: Voyager 2, in 1986.'
    ]
  },
  miranda: {
    name: 'Miranda', sub: 'Moon of Uranus', kind: 'moon', parent: 'urano', r: 129390, mu: 4.3, R: 235.8,
    park: { type: 'low', h: 50 }, rad: 3, by: 'urano', local: 'icegiant', tilt: 0, spin: 0.6,
    facts: [
      'Verona Rupes is a cliff about 20 km high, perhaps the tallest in the Solar System.',
      "In Miranda's weak gravity, a fall from the top would take about 12 minutes.",
      'The surface looks like a patchwork quilt, with very different terrains side by side.'
    ]
  },
  neptuno: {
    name: 'Neptune', sub: 'Ice giant', kind: 'planet', a: 30.07, mu: 6.836529e6, R: 24622,
    park: { type: 'ell', rp: 1.5, ra: 100 }, rad: 1, by: 'urano', local: 'icegiant', tilt: 28.3, spin: 1.5,
    facts: [
      'It has the fastest winds in the Solar System: over 2,000 km/h.',
      'It was discovered in 1846 thanks to mathematics: its position was predicted before anyone saw it.',
      "Its true colour is a pale blue, much like Uranus: Voyager's images were contrast-enhanced (2024 study)."
    ]
  },
  tritao: {
    name: 'Triton', sub: 'Moon of Neptune', kind: 'moon', parent: 'neptuno', r: 354759, mu: 1427.6, R: 1353.4,
    park: { type: 'low', h: 300 }, rad: 1, by: 'neptuno', local: 'kuiper', tilt: 0, spin: -0.3,
    facts: [
      'It orbits Neptune backwards: probably a Kuiper Belt object that was captured.',
      'One of the coldest places ever measured: −235 °C.',
      'Voyager 2 saw nitrogen geysers rising 8 km high.'
    ]
  },
  plutao: {
    name: 'Pluto', sub: 'Dwarf planet · Kuiper Belt', kind: 'dwarf', a: 39.48, mu: 869.6, R: 1188.3,
    park: { type: 'low', h: 200 }, rad: 1, by: 'neptuno', local: 'kuiper', tilt: 120, spin: -0.4,
    facts: [
      'The “heart” (Tombaugh Regio) is a vast plain of nitrogen ice.',
      'It has water-ice mountains more than 3 km high and a hazy blue atmosphere.',
      'Sunlight takes about five and a half hours to get here.'
    ]
  },
  // The Sun: not a landing, an orbit like NASA's Parker Solar Probe, which dips to 9.86 solar radii from the centre
  // (6.9 million km; 6.1 million km above the surface) and swings back out to about Venus. a is that closest distance.
  sol: {
    name: 'Sun', the: 1, sub: 'Our star · 6.1 million km above its surface', kind: 'star', a: 0.046, mu: 1.32712440018e11, R: 695700,
    park: { type: 'sun', rp: 0.046, ra: 0.73 }, rad: 11, by: 'mercurio', local: 'corona', tilt: 7.25, spin: 0.15,
    radTxt: 'heat on the shield, about 1,400 °C',
    facts: [
      'The Sun holds 99.86% of all the mass in the Solar System.',
      'Here the front of the heat shield reaches about 1,400 °C, while the instruments behind it stay near 30 °C. Parker Solar Probe, the closest a spacecraft has come, does just this.',
      'The corona, the Sun\'s thin outer air, is over a million degrees: hundreds of times hotter than the surface below it. Why is still not fully understood.'
    ]
  },
  heliopausa: {
    name: 'Heliopause', the: 1, sub: 'Where the Sun\'s wind ends', kind: 'edge', a: 121, mu: 0, R: 0,
    rad: 7, by: 'plutao', local: 'interstellar',
    facts: [
      'Here the solar wind can no longer push back the interstellar medium. Voyager 1 crossed this boundary in 2012, 121 AU from the Sun.',
      'Sunlight takes almost 17 hours to get here.',
      'The nearest star, Proxima Centauri, is still more than 2,000 times farther away than the distance you have travelled.'
    ]
  }
};

// ---------- Volume II: the journey to the stars ----------
// Real positions (right ascension h m s, declination ° ′ ″, distance in light-years); star: temperature (K), radius (Suns),
// and the planet's distance from it (AU). Nobody has seen these planets' surfaces: their looks are artist's impressions.
Object.assign(BODIES, {
  proxb: {
    name: 'Proxima b', sub: 'Planet of the nearest star', kind: 'exo', v2: 1, ly: 4.2465, ra: [14, 29, 42.95], dec: [-62, 40, 46.1],
    star: { name: 'Proxima Centauri', teff: 3042, rs: 0.154, a: 0.0485 }, R: 6800, est: 1, by: 'heliopausa', local: 'proxima', tilt: 0, spin: 0.0001,
    facts: [
      'Found in 2016 by the Pale Red Dot campaign. It has at least 1.07 times the mass of Earth and circles its star in 11.2 days.',
      'It lies in its star\u2019s habitable zone, where liquid water could exist, but nobody knows if it has air or water. Every picture of its surface is an artist\u2019s impression.',
      'Proxima is a flare star: in 2019 a single flare made it about 14,000 times brighter in ultraviolet light for a few seconds.'
    ]
  },
  barnb: {
    name: 'Barnard b', sub: 'Planet of Barnard\u2019s Star', kind: 'exo', v2: 1, ly: 5.963, ra: [17, 57, 48.5], dec: [4, 41, 36.1],
    star: { name: 'Barnard\u2019s Star', teff: 3195, rs: 0.187, a: 0.0229 }, R: 4800, est: 1, by: 'proxb', local: 'barnard', tilt: 0, spin: 0.0001,
    facts: [
      'The closest single star to the Sun, and the fastest across our sky: it moves the width of the full Moon in about 180 years.',
      'Project Daedalus was designed in the 1970s to fly here, chasing planets claimed in the 1960s that turned out not to exist. Real ones were found in 2024 and 2025: four, each lighter than Earth.',
      'Barnard b circles its star in 3.15 days. So close in, it is far too hot for liquid water: about 125 \u00b0C.'
    ]
  },
  epserib: {
    name: 'Epsilon Eridani b', sub: 'A gas giant around a young star', kind: 'exo', v2: 1, ly: 10.475, ra: [3, 32, 55.84], dec: [-9, 27, 29.7],
    star: { name: 'Epsilon Eridani', teff: 5084, rs: 0.735, a: 3.48 }, R: 70000, est: 1, by: 'proxb', local: 'eridani', tilt: 0, spin: 1,
    facts: [
      'Its star is young, less than a billion years old. The planet is a gas giant a little lighter than Jupiter, with a year of about 7.4 Earth years.',
      'The Spitzer telescope saw signs of two asteroid belts and a wide outer ring of icy dust, much like a young Solar System.',
      'In 1960 Project Ozma, the first search for radio signals from other civilisations, listened to this star and to Tau Ceti.'
    ]
  },
  tauf: {
    name: 'Tau Ceti f', sub: 'Candidate planet \u00b7 not yet confirmed', kind: 'exo', v2: 1, ly: 11.912, ra: [1, 44, 4.08], dec: [-15, 56, 14.9],
    star: { name: 'Tau Ceti', teff: 5344, rs: 0.793, a: 1.334 }, R: 9500, est: 1, by: ['epserib', 'barnb'], local: 'ceti', tilt: 20, spin: 0.6,
    facts: [
      'Tau Ceti is a Sun-like star, a little smaller and cooler than the Sun. Its planet f is only a candidate: hinted at in 2017, not yet confirmed.',
      'If it is real, it has at least four times the mass of Earth and a year of 636 days, at the cold outer edge of its star\u2019s habitable zone.',
      'The star is wrapped in a disc of comets and dust at least ten times as massive as our Kuiper Belt.'
    ]
  },
  trap1e: {
    name: 'TRAPPIST-1e', sub: 'One of seven Earth-sized worlds', kind: 'exo', v2: 1, ly: 40.66, ra: [23, 6, 29.37], dec: [-5, 2, 29.0],
    star: { name: 'TRAPPIST-1', teff: 2566, rs: 0.119, a: 0.02925 }, R: 5862, by: ['barnb', 'tauf', 'epserib'], local: 'trappist', tilt: 0, spin: 0.0001,
    facts: [
      'A red dwarf barely bigger than Jupiter, with seven Earth-sized planets, announced in 2017. All seven would fit inside the orbit of Mercury.',
      'TRAPPIST-1e is a little smaller than Earth and gets about two thirds as much light from its star as Earth gets from the Sun. Its year lasts 6.1 days.',
      'The James Webb Space Telescope found that the two innermost planets, b and c, have no thick atmosphere. Whether e has air is still being studied.'
    ]
  },
  sgra: {
    name: 'The Galactic centre', sub: 'Sagittarius A* \u00b7 the heart of the Milky Way', kind: 'deep', v2: 1, deep: 1, ly: 26670, ra: [17, 45, 40.04], dec: [-29, 0, 28.2],
    R: 0, by: 'trap1e', local: 'galcen',
    // the hole as drawn (hole.js). Lengths in Schwarzschild radii (Rs = 12.7 million km, light crosses one in 42 s):
    // d = how far the ship parks, dv = how far the viewer's camera stands; disc = inner edge, outer edge, thickness, brightness;
    // light = peak temperature (K), opacity, beaming, exposure. The gas is far brighter here than in life, and time runs 120 times faster.
    hole: { d: 20, dv: 14, incl: 0.2, rs: 42, lapse: 120, disc: [3, 10, 0.05, 0.9], light: [4800, 0.6, 3, 1.1], spot: [4, 2.5, 0.22], zoom: [0.6, 4, 1], pitch: -0.16,
      note: 'Gas brightened to be seen \u00b7 time \u00d7120' },
    facts: [
      'At the centre of the Milky Way sits Sagittarius A*, a black hole of about four million Suns. The Event Horizon Telescope photographed its shadow in 2022.',
      'The star S2 circles it every 16 years, passing within 120 times the Earth\u2013Sun distance at about 2.5% of the speed of light. Following such stars won the 2020 Nobel Prize in Physics.',
      'Its event horizon is about 25 million km across, small enough to fit inside the orbit of Mercury. Around it, gas glows in three arms: the \u201cminispiral\u201d.'
    ]
  },
  gaiabh1: {
    name: 'Gaia BH1', sub: 'The nearest known black hole', kind: 'deep', v2: 1, deep: 3, ly: 1560, ra: [17, 28, 41.1], dec: [-0, 34, 52],
    star: { name: 'its Sun-like companion', teff: 5850, rs: 0.99, a: 1.4 }, R: 0, by: 'trap1e', local: 'gaiabh',
    // Rs = 28 km. The ship parks 14,000 km out (496 Rs), where the hole's tide across a 10 m ship is about one Earth gravity
    hole: { d: 496, dv: 496, incl: 0, rs: 9.5e-5, lapse: 1, zoom: [1, 12, 5], pitch: 0.1, comp: 0.0033,
      note: 'No disc: this hole is not feeding. You see it by the light it bends' },
    facts: [
      'Found in 2022 in data from the Gaia spacecraft: a star like the Sun circling something dark of about ten Suns every 186 days. Nothing but a black hole fits.',
      'It is a dormant black hole: no gas falls in, so it gives off no X-rays at all. It was found only by the wobble of its companion star.',
      'Its event horizon is about 57 km across. From 14,000 km, where this ship keeps its distance, one orbit takes nine seconds, at 3% of the speed of light.'
    ]
  },
  andromeda: {
    name: 'Andromeda', sub: 'The nearest large galaxy', kind: 'deep', v2: 1, deep: 2, ly: 2.537e6, ra: [0, 42, 44.3], dec: [41, 16, 9],
    R: 0, by: ['trap1e', 'sgra'], local: 'intergal',
    facts: [
      'The Andromeda Galaxy holds about a trillion stars, perhaps twice as many as the Milky Way. From Earth it is one of the farthest things you can see with your own eyes.',
      'It is coming towards the Milky Way at about 110 km/s. The two may merge in several billion years; a 2025 study put the odds at about even.',
      'In 1923 Edwin Hubble found a pulsating star in it and showed that it lies far outside the Milky Way: the first proof that other galaxies exist.'
    ]
  }
});
export const VOL2 = ['proxb', 'barnb', 'epserib', 'tauf', 'trap1e', 'gaiabh1', 'sgra', 'andromeda'];

export const ORDER = ['terra','lua','venus','marte','mercurio','sol','ceres','jupiter','io','europa','ganimedes','calisto',
  'saturno','tita','encelado','urano','miranda','neptuno','tritao','plutao','heliopausa'];

// Regions: encounter rate (per second of play) and object types
export const REGIONS = {
  leo:      { name: 'Low Earth orbit', rate: 0.42, mix: { debris: 0.85, S: 0.08, C: 0.05, Q: 0.02 } },
  cislunar: { name: 'Cislunar space', rate: 0.36, mix: { debris: 0.38, S: 0.26, C: 0.16, M: 0.05, Q: 0.03, V: 0.03, E: 0.02, rubble: 0.07 } },
  // near the Sun only what is falling in survives long: fragments of sungrazing comets (SOHO has found more than 5,000) and some rock
  corona:   { name: 'Near the Sun', rate: 0.2, like: 'inner', mix: { comet: 0.55, S: 0.16, rubble: 0.15, M: 0.06, Q: 0.08 } },
  inner:    { name: 'Inner Solar System', rate: 0.32, mix: { S: 0.35, C: 0.24, M: 0.08, comet: 0.12, Q: 0.03, V: 0.05, E: 0.03, A: 0.01, rubble: 0.09 } },
  mars:     { name: 'Mars orbit', rate: 0.36, mix: { S: 0.28, C: 0.35, M: 0.07, comet: 0.1, D: 0.03, V: 0.03, A: 0.02, Q: 0.02, rubble: 0.1 } },
  belt:     { name: 'Asteroid belt', rate: 0.8, mix: { C: 0.415, B: 0.05, S: 0.14, M: 0.08, V: 0.04, P: 0.04, D: 0.02, K: 0.03, L: 0.015, A: 0.01, R: 0.005, O: 0.005, E: 0.01, comet: 0.02, rubble: 0.12 } },
  jovian:   { name: 'Jupiter system', rate: 0.42, mix: { C: 0.3, D: 0.12, P: 0.06, S: 0.09, ice: 0.28, M: 0.05, comet: 0.05, rubble: 0.05 } },
  outer:    { name: 'Outer Solar System', rate: 0.28, mix: { comet: 0.32, C: 0.28, D: 0.08, ice: 0.2, M: 0.05, P: 0.05, rubble: 0.02 } },
  rings:    { name: "Saturn's rings", rate: 0.9, mix: { ice: 0.86, C: 0.1, M: 0.04 } },
  icegiant: { name: 'Ice giants', rate: 0.42, mix: { ice: 0.5, C: 0.27, kbo: 0.1, M: 0.03, D: 0.04, comet: 0.06 } },
  kuiper:   { name: 'Kuiper Belt', rate: 0.48, mix: { kbo: 0.58, ice: 0.17, C: 0.14, M: 0.03, comet: 0.08 } },
  interstellar: { name: 'Beyond Pluto', rate: 0.22, mix: { kbo: 0.7, ice: 0.3 } },
  // Volume II. Nobody has seen the small bodies around other stars: these mixes are guesses from their dust discs
  cruise:   { name: 'Interstellar space', rate: 0.05, calm: 1, like: 'interstellar', mix: { kbo: 0.55, ice: 0.3, comet: 0.15 } },
  proxima:  { name: 'Proxima Centauri', rate: 0.42, like: 'inner', mix: { S: 0.3, C: 0.3, M: 0.1, rubble: 0.12, comet: 0.06, ice: 0.07, Q: 0.05 } },
  barnard:  { name: 'Barnard\u2019s Star', rate: 0.42, like: 'inner', mix: { S: 0.3, C: 0.28, M: 0.12, rubble: 0.12, E: 0.06, ice: 0.07, V: 0.05 } },
  eridani:  { name: 'Epsilon Eridani belts', rate: 0.85, like: 'belt', mix: { C: 0.36, S: 0.16, M: 0.1, ice: 0.12, comet: 0.08, rubble: 0.12, D: 0.06 } },
  ceti:     { name: 'Tau Ceti\u2019s comet disc', rate: 0.9, like: 'kuiper', mix: { comet: 0.3, ice: 0.25, kbo: 0.2, C: 0.15, M: 0.05, rubble: 0.05 } },
  trappist: { name: 'TRAPPIST-1 system', rate: 0.48, like: 'outer', mix: { S: 0.22, C: 0.28, ice: 0.18, M: 0.08, rubble: 0.12, D: 0.12 } },
  gaiabh:   { name: 'Gaia BH1', rate: 0.3, like: 'outer', mix: { C: 0.3, S: 0.22, ice: 0.2, M: 0.1, rubble: 0.1, comet: 0.08 } },
  galcen:   { name: 'Galactic centre', rate: 0.36, like: 'belt', mix: { M: 0.22, S: 0.22, C: 0.18, ice: 0.16, rubble: 0.12, E: 0.1 } },
  intergal: { name: 'Intergalactic space', rate: 0.08, calm: 1, like: 'interstellar', mix: { kbo: 0.5, ice: 0.3, C: 0.2 } }
};

// Objects: the real asteroid classes (Tholen and Bus–DeMeo), plus comets, Kuiper Belt objects, ice and debris.
// d: density (g/cm³); ice and metal: mass fractions; rare: platinum-group metals in g/t (approximate).
export const ROCKS = {
  C: { code: 'C', name: 'Carbonaceous', short: 'C-type · carbonaceous', d: 1.4, ice: 0.1, metal: 0.04, rare: 0.5, ab: 'About 3 in 4', ex: 'Ryugu · 10 Hygiea', where: 'Everywhere, most in the outer belt',
    desc: 'Dark rock rich in carbon and clay, with water locked inside its minerals. The most common kind: about three in four known asteroids.' },
  B: { code: 'B', name: 'Blue carbon', short: 'B-type · blue carbon', d: 1.2, ice: 0.1, metal: 0.03, rare: 0.5, ab: 'Rare', ex: 'Bennu · 2 Pallas', where: 'Main belt and near Earth',
    desc: 'A carbonaceous asteroid with a slightly bluish colour, perhaps from heating or the solar wind.' },
  S: { code: 'S', name: 'Stony', short: 'S-type · stony', d: 2.7, ice: 0, metal: 0.15, rare: 5, ab: 'About 1 in 6', ex: 'Eros · Itokawa', where: 'Inner belt and near Earth',
    desc: 'Silicate rock with grains of iron-nickel metal, like the ordinary chondrites, the most common meteorites to fall on Earth.' },
  Q: { code: 'Q', name: 'Fresh stony', short: 'Q-type · fresh stony', d: 2.7, ice: 0, metal: 0.18, rare: 6, ab: 'Very rare', ex: '1862 Apollo', where: 'Near Earth',
    desc: 'A stony asteroid whose surface has not been darkened by space weathering, often shaken clean by a close pass to a planet.' },
  M: { code: 'M', name: 'Metallic', short: 'M-type · metallic', d: 5.3, ice: 0, metal: 0.85, rare: 30, ab: 'Rare', ex: '16 Psyche', where: 'Main belt',
    desc: 'Iron and nickel: probably the exposed core of a small planet shattered by collisions. Radar sees M-types as shiny and dense.' },
  V: { code: 'V', name: 'Vestoid', short: 'V-type · vestoid', d: 3.0, ice: 0, metal: 0.03, rare: 1, ab: 'Rare', ex: '4 Vesta', where: 'Inner belt, near Vesta',
    desc: 'Basalt from the crust of Vesta, blasted off by giant impacts. About one in twenty meteorites found on Earth comes from Vesta.' },
  E: { code: 'E', name: 'Enstatite', short: 'E-type · enstatite', d: 2.9, ice: 0, metal: 0.05, rare: 2, ab: 'Very rare', ex: '44 Nysa · 2867 Šteins', where: 'Inner edge of the belt',
    desc: 'Pale and very bright, made of enstatite, a mineral that forms where there is very little oxygen.' },
  D: { code: 'D', name: 'Dark red', short: 'D-type · dark red', d: 1.3, ice: 0.2, metal: 0.02, rare: 0.3, ab: 'Outer belt', ex: '624 Hektor', where: "Outer belt and Jupiter's orbit",
    desc: "Very dark and red, rich in organic matter and perhaps ice. Common among Jupiter's Trojans." },
  P: { code: 'P', name: 'Primitive', short: 'P-type · primitive', d: 1.4, ice: 0.15, metal: 0.03, rare: 0.4, ab: 'Rare', ex: '87 Sylvia', where: 'Outer belt',
    desc: 'Very dark and slightly red, little changed since the Solar System formed.' },
  A: { code: 'A', name: 'Olivine', short: 'A-type · olivine', d: 3.3, ice: 0, metal: 0.05, rare: 1, ab: 'Very rare', ex: '446 Aeternitas', where: 'Main belt',
    desc: 'Almost pure olivine: green mantle rock from a small planet that was torn apart.' },
  K: { code: 'K', name: 'K-type', short: 'K-type · stony', d: 2.9, ice: 0.02, metal: 0.1, rare: 3, ab: 'Rare', ex: '221 Eos', where: 'Outer belt, Eos family',
    desc: 'Between the stony and the carbonaceous kinds, like the CV and CO meteorites.' },
  L: { code: 'L', name: 'L-type', short: 'L-type · ancient', d: 2.8, ice: 0, metal: 0.08, rare: 4, ab: 'Very rare', ex: '234 Barbara', where: 'Main belt',
    desc: 'Rich in calcium-aluminium inclusions, the oldest solids in the Solar System.' },
  R: { code: 'R', name: 'R-type', short: 'R-type · red stony', d: 3.2, ice: 0, metal: 0.06, rare: 2, ab: 'Very rare', ex: '349 Dembowska', where: 'Main belt',
    desc: 'Rich in olivine and pyroxene, with a strongly red spectrum. Only a handful are known.' },
  O: { code: 'O', name: 'O-type', short: 'O-type · odd', d: 2.7, ice: 0, metal: 0.12, rare: 4, ab: 'Very rare', ex: '3628 Božněmcová', where: 'Main belt',
    desc: 'An unusual spectrum that only a few asteroids share, closest to some ordinary chondrites.' },
  comet: { code: '☄', name: 'Comet nucleus', short: 'Comet fragment', d: 0.6, ice: 0.45, metal: 0.02, rare: 0, ab: 'Rare', ex: '67P · Halley', where: 'From the Kuiper Belt and the Oort Cloud',
    desc: 'Ice and dust, darker than coal. Near the Sun the ice turns to gas and blows out a tail.' },
  kbo: { code: 'KB', name: 'Kuiper Belt', short: 'Trans-Neptunian object', d: 1.0, ice: 0.5, metal: 0.03, rare: 0.2, ab: 'Beyond Neptune', ex: 'Arrokoth', where: 'Beyond Neptune',
    desc: 'Ice, rock and red organic matter, untouched for four and a half billion years.' },
  ice: { code: 'I', name: 'Ice block', short: 'Ice block', d: 0.92, ice: 0.92, metal: 0.01, rare: 0, ab: 'In rings', ex: "Saturn's rings", where: 'Rings and the outer moons',
    desc: "Almost pure water ice. Saturn's rings are made of pieces like this, from specks of dust to blocks the size of a house." },
  debris: { code: 'X', name: 'Orbital debris', short: 'Orbital debris', d: 2.7, ice: 0, metal: 0.7, rare: 2, ab: 'Near Earth', ex: 'Spent rocket stages', where: 'Around the Earth',
    desc: 'Dead satellites, spent rocket stages and fragments. More than a million pieces larger than 1 cm circle the Earth.' },
  rubble: { code: 'RP', name: 'Rubble pile', short: 'Rubble pile', d: 1.2, ice: 0.08, metal: 0.04, rare: 0.5, ab: 'Common', ex: 'Bennu · Ryugu · Itokawa', where: 'Belt and near Earth',
    desc: 'Loose rocks held together only by their own weak gravity. One hit scatters them.' }
};
export const TYPE_ORDER = ['C', 'B', 'S', 'Q', 'M', 'V', 'E', 'D', 'P', 'A', 'K', 'L', 'R', 'O', 'comet', 'kbo', 'ice', 'debris'];

// Worlds: data for the catalogue (day = sunrise to sunrise; orbit = around the Sun, or around the planet for moons)
export const WORLD_GROUPS = [
  ['The Sun', ['sol']], ['Inner worlds', ['terra', 'lua', 'mercurio', 'venus', 'marte']], ['Asteroid belt', ['ceres']],
  ['Jupiter', ['jupiter', 'io', 'europa', 'ganimedes', 'calisto']], ['Saturn', ['saturno', 'tita', 'encelado']],
  ['Ice giants', ['urano', 'miranda', 'neptuno', 'tritao']], ['Beyond', ['plutao']]
];
export const WORLD_GROUPS2 = [['Other stars', ['proxb', 'barnb', 'epserib', 'tauf', 'trap1e']], ['Black holes', ['gaiabh1', 'sgra']], ['The galaxies', ['andromeda']]];
export const WORLD = {
  sol: { day: '25 days at the equator, 34 at the poles', orbit: 'round the galaxy in about 230 million years', g: '274 m/s²', moons: '8 planets', temp: '5,500 °C surface · 15 million °C core', atm: 'Corona, over 1 million °C', ink: '#e0a040' },
  terra: { day: '24 h', orbit: '365.25 days', g: '9.8 m/s²', moons: '1', temp: '15 °C', atm: 'N₂ · O₂', ink: '#33507a' },
  lua: { day: '29.5 days', orbit: '27.3 days', g: '1.6 m/s²', moons: '0', temp: '−173 to 127 °C', atm: 'None', ink: '#b8b2a6' },
  mercurio: { day: '176 days', orbit: '88 days', g: '3.7 m/s²', moons: '0', temp: '−180 to 430 °C', atm: 'None', ink: '#8a8078' },
  venus: { day: '117 days', orbit: '225 days', g: '8.9 m/s²', moons: '0', temp: '465 °C', atm: 'CO₂ · 92 bar', ink: '#d8b878' },
  marte: { day: '24 h 40 min', orbit: '687 days', g: '3.7 m/s²', moons: '2', temp: '−63 °C', atm: 'CO₂, very thin', ink: '#c0603a' },
  ceres: { day: '9 h', orbit: '4.6 years', g: '0.28 m/s²', moons: '0', temp: '−105 °C', atm: 'None', ink: '#6a6660' },
  jupiter: { day: '9 h 56 min', orbit: '11.9 years', g: '24.8 m/s²', moons: '95+', temp: '−110 °C', atm: 'H₂ · He', ink: '#c9a24a' },
  io: { day: '42 h', orbit: '42 h', g: '1.8 m/s²', moons: '0', temp: '−143 °C', atm: 'SO₂, very thin', ink: '#d8c060' },
  europa: { day: '3.6 days', orbit: '3.6 days', g: '1.3 m/s²', moons: '0', temp: 'Below −160 °C', atm: 'O₂, very thin', ink: '#d8ccb8' },
  ganimedes: { day: '7.2 days', orbit: '7.2 days', g: '1.4 m/s²', moons: '0', temp: '−163 °C', atm: 'O₂, very thin', ink: '#8a8278' },
  calisto: { day: '16.7 days', orbit: '16.7 days', g: '1.2 m/s²', moons: '0', temp: '−139 °C', atm: 'CO₂, very thin', ink: '#5a5248' },
  saturno: { day: '10 h 33 min', orbit: '29.4 years', g: '10.4 m/s²', moons: '270+', temp: '−140 °C', atm: 'H₂ · He', ink: '#d8c088' },
  tita: { day: '15.9 days', orbit: '15.9 days', g: '1.35 m/s²', moons: '0', temp: '−179 °C', atm: 'N₂ · CH₄ · 1.5 bar', ink: '#c89040' },
  encelado: { day: '33 h', orbit: '33 h', g: '0.11 m/s²', moons: '0', temp: '−198 °C', atm: 'Water vapour jets', ink: '#e8e8e8' },
  urano: { day: '17 h 14 min', orbit: '84 years', g: '8.7 m/s²', moons: '28+', temp: '−195 °C', atm: 'H₂ · He · CH₄', ink: '#8fc8d0' },
  miranda: { day: '34 h', orbit: '34 h', g: '0.08 m/s²', moons: '0', temp: '−187 °C', atm: 'None', ink: '#9a9a9a' },
  neptuno: { day: '16 h 6 min', orbit: '165 years', g: '11.2 m/s²', moons: '16', temp: '−200 °C', atm: 'H₂ · He · CH₄', ink: '#3f6ab8' },
  tritao: { day: '5.9 days', orbit: '5.9 days', g: '0.78 m/s²', moons: '0', temp: '−235 °C', atm: 'N₂, very thin', ink: '#c8b8b0' },
  plutao: { day: '6.4 days', orbit: '248 years', g: '0.62 m/s²', moons: '5', temp: '−230 °C', atm: 'N₂ · CH₄, thin', ink: '#c8a890' },
  // Volume II: est. = estimated (most of these planets have never been seen directly)
  proxb: { day: 'Likely locked', orbit: '11.2 days', g: 'Unknown', moons: 'None known', temp: '≈ −40 °C (est.)', atm: 'Unknown', ink: '#9a5a3a' },
  barnb: { day: 'Likely locked', orbit: '3.15 days', g: 'Unknown', moons: 'None known', temp: '≈ 125 °C (est.)', atm: 'Unknown', ink: '#6e5a4c' },
  epserib: { day: 'Unknown', orbit: '7.4 years', g: 'Unknown', moons: 'Unknown', temp: '≈ −160 °C (est.)', atm: 'H₂ · He (est.)', ink: '#b08a5e' },
  tauf: { day: 'Unknown', orbit: '636 days', g: 'Unknown', moons: 'Unknown', temp: '≈ −70 °C (est.)', atm: 'Unknown', ink: '#8aa0b0' },
  trap1e: { day: 'Likely locked', orbit: '6.1 days', g: '8.0 m/s²', moons: 'None known', temp: '≈ −25 °C (est.)', atm: 'Unknown', ink: '#4a6a7a' },
  gaiabh1: { rows: [['Mass', '\u2248 9.6 Suns'], ['Event horizon', '\u2248 57 km across'], ['Companion', 'Sun-like star \u00b7 186-day orbit'], ['Found', '2022 \u00b7 Gaia']], ink: '#8f9bb5' },
  sgra: { rows: [['Mass', '4 million Suns'], ['Event horizon', '≈ 25 million km'], ['Shadow imaged', 'May 2022'], ['Nearest star', 'S2 · 16-year orbit']], ink: '#d9a050' },
  andromeda: { rows: [['Stars', '≈ 1 trillion'], ['Diameter', '≈ 220,000 ly'], ['Approaching at', '110 km/s'], ['Proved a galaxy', '1923 · Hubble']], ink: '#c8b8d8' }
};

// ---------- Ship systems: 4 systems, 20 levels each, grouped in eras ----------
// Costs are worked out below from a smooth curve, so every level asks a little more than the last.
// lock: 'vol2' marks levels that open with the journey to the stars (not in this volume).
export const UPG = {
  eng: {
    name: 'Engines', short: 'ENGINES',
    eras: [[1, 'Chemical'], [5, 'Nuclear thermal'], [8, 'Solar electric'], [11, 'Nuclear electric'], [16, 'Fusion'], [19, 'Antimatter']],
    lv: [
      { n: 'RL10 hydrogen–oxygen', isp: 450, f: 0.8, kind: 'chem', mass: 1.5, d: 'Hydrogen and oxygen, made by splitting ice. Like the RL10 engine, flying since 1963.' },
      { n: 'Extendable nozzle', isp: 465, f: 0.75, kind: 'chem', mass: 1.7, d: 'A longer nozzle slides out in space and expands the exhaust better, as on the RL10B-2.' },
      { n: 'Twin engines', isp: 465, f: 0.69, kind: 'chem', mass: 1.7, d: 'Two engines side by side, like the dual-engine Centaur stage. More thrust makes the fast routes faster.' },
      { n: '3D-printed engines', isp: 465, f: 0.64, kind: 'chem', mass: 1.6, d: 'Injectors and chambers printed in one piece, as on the RL10C-X: lighter, so every tonne of propellant goes further.' },
      { n: 'NERVA nuclear rocket', isp: 850, f: 0.58, kind: 'ntr', mass: 8, d: 'A fission reactor heats hydrogen to over 2,000 °C and blows it out of the nozzle. NERVA engines were tested on the ground in the 1960s.' },
      { n: 'Small nuclear engine', isp: 875, f: 0.54, kind: 'ntr', mass: 6.5, d: 'A smaller, lighter reactor, based on the 1972 "Small Nuclear Rocket Engine" design.' },
      { n: 'Ceramic-metal fuel', isp: 930, f: 0.5, kind: 'ntr', mass: 6.5, d: 'Fuel elements of ceramic and metal survive hotter hydrogen. NASA studied them for crewed Mars missions.' },
      { n: 'Hall thrusters', isp: 1800, f: 0.62, kind: 'sep', mass: 4, d: 'Solar panels power plasma thrusters, as on the Psyche probe. They use a fraction of the propellant, but sunlight is too weak for them past about 3 AU.' },
      { n: 'High-power Hall thrusters', isp: 2600, f: 0.56, kind: 'sep', mass: 4.5, d: '12 kW thrusters like the ones built for the Gateway station around the Moon.' },
      { n: 'Ion engines', isp: 3100, f: 0.5, kind: 'sep', mass: 4.5, d: 'Gridded ion engines, like those that took Dawn to Vesta and Ceres.' },
      { n: 'Nuclear electric', isp: 4000, f: 0.44, kind: 'nep', mass: 9, d: 'A small fission reactor powers ion engines anywhere in the Solar System. NASA tested the Kilopower reactor in 2018.' },
      { n: 'Nuclear electric, 1 MW', isp: 4750, f: 0.39, kind: 'nep', mass: 11, d: 'A bigger reactor, more electric power, more thrust.' },
      { n: 'Magnetoplasma, 2 MW', isp: 5500, f: 0.34, kind: 'nep', mass: 13, d: 'Radio waves heat the propellant into plasma and magnets push it out, as in the VASIMR engine.' },
      { n: 'Nuclear electric, 3 MW', isp: 6250, f: 0.3, kind: 'nep', mass: 14.5, d: "Larger radiators shed the reactor's waste heat." },
      { n: 'Nuclear electric, 5 MW', isp: 7000, f: 0.26, kind: 'nep', mass: 16, d: 'About the limit of what nuclear fission can do.' },
      { n: 'Fusion drive', isp: 1e5, f: 0.22, kind: 'fusion', mass: 22, lock: 'vol2', d: 'Fusing deuterium and helium-3. Helium-3 is rare on Earth, but Jupiter\u2019s and Saturn\u2019s air hold plenty.' },
      { n: 'Daedalus pulse engine', isp: 5e5, f: 0.19, kind: 'fusion', mass: 30, lock: 'vol2', d: 'Designed in the 1970s by the British Interplanetary Society: 250 fusion pellets a second, set off behind the ship.' },
      { n: 'Daedalus, full power', isp: 1e6, f: 0.17, kind: 'fusion', mass: 34, lock: 'vol2', d: 'Exhaust at about a thirtieth of the speed of light. The nearest stars come within a lifetime.' },
      { n: 'Antimatter engine', isp: 1e7, f: 0.15, kind: 'anti', mass: 26, lock: 'vol2', d: 'Matter and antimatter turn completely into energy. Nobody knows how to make or store enough antimatter: this is speculation.' },
      { n: 'Photon rocket', isp: 3.06e7, f: 0.13, kind: 'anti', mass: 26, lock: 'vol2', d: 'The exhaust is light itself, the fastest any rocket can be. Speculation, but it obeys physics.' }
    ]
  },
  tank: {
    name: 'Tank', short: 'TANK',
    eras: [[1, 'Metal tanks'], [4, 'Composite tanks'], [7, 'Zero boil-off'], [9, 'Ice refinery'], [16, 'Fuel depot']],
    lv: [
      { n: '30 t tank', cap: 30, ref: 1, d: 'Insulated aluminium-lithium tanks, the alloy of the Space Shuttle\u2019s lightweight external tank.' },
      { n: '38 t tank', cap: 38, ref: 1, d: 'One more ring of tanks.' },
      { n: '45 t tank', cap: 45, ref: 1, d: 'Thinner walls, stiffened from the inside.' },
      { n: '55 t composite tank', cap: 55, ref: 1, d: 'Carbon-fibre tanks are lighter than metal. NASA tested a 5.5 m composite cryogenic tank in 2014.' },
      { n: '65 t tank', cap: 65, ref: 1, d: 'Layers of reflective insulation, like a space blanket, slow the boil-off.' },
      { n: '78 t tank', cap: 78, ref: 1, d: 'Longer tanks along the spine.' },
      { n: '90 t, zero boil-off', cap: 90, ref: 1.25, d: 'Cryocoolers keep the hydrogen liquid, so none boils away on long trips.' },
      { n: '105 t tank', cap: 105, ref: 1.25, d: 'Sunshades keep the tanks in permanent shadow.' },
      { n: '125 t, ice refinery', cap: 125, ref: 2, d: 'A bigger electrolyser splits ice into hydrogen and oxygen twice as fast.' },
      { n: '145 t tank', cap: 145, ref: 2, d: 'Another ring of composite tanks.' },
      { n: '170 t, modular tanks', cap: 170, ref: 2, d: 'Tanks that dock and undock like building blocks.' },
      { n: '200 t tank', cap: 200, ref: 2.5, d: 'A second electrolyser stack.' },
      { n: '230 t tank', cap: 230, ref: 2.5, d: 'Lighter liners, thinner walls.' },
      { n: '265 t, fast refinery', cap: 265, ref: 3, d: 'High-temperature electrolysis splits water with less power.' },
      { n: '300 t tank', cap: 300, ref: 3, d: 'The most the old spine can carry.' },
      { n: '340 t, depot', cap: 340, ref: 3.5, d: 'A new truss carries a small fuel depot.' },
      { n: '390 t tank', cap: 390, ref: 3.5, d: 'More depot modules.' },
      { n: '440 t tank', cap: 440, ref: 4, d: 'A third electrolyser stack.' },
      { n: '500 t tank', cap: 500, ref: 4, d: 'Half a thousand tonnes of propellant.' },
      { n: '560 t, flying depot', cap: 560, ref: 5, d: 'A whole fuel depot on the move.' }
    ]
  },
  shield: {
    name: 'Shields', short: 'SHIELDS',
    eras: [[1, 'Bumpers'], [4, 'Water walls'], [6, 'Shelters'], [10, 'Heavy shielding'], [15, 'Magnetic'], [18, 'Dust shield']],
    lv: [
      { n: 'Whipple shield', gcm: 5, d: 'An aluminium sheet set off from the hull shatters micrometeoroids before they hit. Invented by Fred Whipple in the 1940s.' },
      { n: 'Stuffed Whipple', gcm: 8, d: 'Layers of aluminium, Nextel and Kevlar, as on the International Space Station.' },
      { n: 'Multi-shock shield', gcm: 12, d: 'Several thin bumpers break up a particle more than one thick wall.' },
      { n: 'Water walls', gcm: 16, d: 'Water between the hull layers: its hydrogen is good at stopping radiation particles.' },
      { n: 'Thick water walls', gcm: 20, d: 'Enough to cross the edges of Jupiter\u2019s radiation belts.' },
      { n: 'Polyethylene panels', gcm: 25, d: 'Plastic rich in hydrogen, like the shielding in the ISS crew quarters.' },
      { n: 'Storm shelter', gcm: 30, d: 'A small, heavily shielded refuge in the middle of the ship for solar storms.' },
      { n: 'Titanium vault', gcm: 36, d: 'Titanium walls protect the electronics, like the radiation vault of the Juno probe.' },
      { n: 'Thick titanium vault', gcm: 45, d: 'Enough for Europa, inside Jupiter\u2019s radiation belts.' },
      { n: 'Layered shielding', gcm: 52, d: 'Water, polyethylene and tantalum, each stopping a different kind of particle.' },
      { n: 'Heavy shielding', gcm: 65, d: 'More layers around the cabin and the computers.' },
      { n: 'Heavier shielding', gcm: 75, d: 'Tanks of water wrapped around the cabin.' },
      { n: 'Full shielding', gcm: 90, d: 'Enough to get close to Io, deep inside Jupiter\u2019s radiation belts.' },
      { n: 'Full shielding, hardened', gcm: 100, d: 'Radiation-hardened computers, like those on deep-space probes.' },
      { n: 'Magnetic shield', gcm: 120, d: 'Superconducting coils bend charged particles away from the ship. Still under research.' },
      { n: 'Stronger magnetic shield', gcm: 140, d: 'Bigger coils, colder magnets.' },
      { n: 'Plasma magnetic shield', gcm: 160, d: 'A bubble of plasma held by the magnets widens the shield.' },
      { n: 'Dust shield', gcm: 180, lock: 'vol2', d: 'At a tenth of the speed of light, a grain of dust hits like a bomb. Daedalus carried a 50-tonne beryllium shield at the front.' },
      { n: 'Dust shield and laser', gcm: 200, lock: 'vol2', d: 'A laser ahead of the ship vaporises the larger grains.' },
      { n: 'Interstellar shield', gcm: 220, lock: 'vol2', d: 'Layered beryllium and a cloud of dust thrown ahead as a sacrificial screen.' }
    ]
  },
  grab: {
    name: 'Capture', short: 'CAPTURE',
    eras: [[1, 'Beams'], [5, 'Focused beams'], [11, 'Hot beams'], [18, 'Field nets']],
    lv: [
      { n: 'Electron beam', cables: 1, eff: 0.25, d: 'An electron beam charges a small asteroid one way and the ship the other, and the pull draws it in.' },
      { n: 'Twin beams', cables: 2, eff: 0.28, d: 'A second emitter in the other pod: two catches at once.' },
      { n: 'Pulsed beam', cables: 2, eff: 0.32, d: 'Pulsing the beam gives a stronger pull, an idea studied at the University of Colorado.' },
      { n: 'Automatic capture', cables: 2, eff: 0.36, auto: 10, d: "The ship catches asteroids on its own, even when you're not playing." },
      { n: 'Focusing coils', cables: 2, eff: 0.4, auto: 9, d: 'Copper coils focus the beam, so it reaches further.' },
      { n: 'Onboard refinery', cables: 2, eff: 0.45, auto: 8, d: 'Solar furnaces separate metal, water and rock.' },
      { n: 'Three beams', cables: 3, eff: 0.48, auto: 7.5, d: 'An emitter splits its beam: three catches at once.' },
      { n: 'Heavy emitters', cables: 3, eff: 0.51, auto: 7, d: 'Bigger emitters with cooling fins hold heavier rocks.' },
      { n: 'Magnetic separation', cables: 3, eff: 0.55, auto: 6.5, d: 'Magnets pull the iron-nickel out of the rock dust.' },
      { n: 'Four beams', cables: 4, eff: 0.57, auto: 6, d: 'Four beams, four catches.' },
      { n: 'Beam furnace', cables: 4, eff: 0.6, auto: 5, d: 'The beam also heats the rock: the ice boils off first, and is caught.' },
      { n: 'Cold traps', cables: 4, eff: 0.63, auto: 4.6, d: 'Chilled plates catch the water that boils off the rock.' },
      { n: 'Five beams', cables: 5, eff: 0.65, auto: 4.3, d: 'Another beam from the far pod.' },
      { n: 'Optical mining', cables: 5, eff: 0.68, auto: 4, d: 'Mirrors focus sunlight onto the rock and boil out the water inside: a NASA-funded idea.' },
      { n: 'Plasma beam', cables: 5, eff: 0.7, auto: 3.5, d: 'A hotter beam breaks rubble piles apart, so the pieces can be caught.' },
      { n: 'Six beams', cables: 6, eff: 0.72, auto: 3.3, d: 'Three beams from each pod.' },
      { n: 'Plasma refinery', cables: 6, eff: 0.75, auto: 3, d: 'Vaporises the rock and recovers almost everything.' },
      { n: 'Field net', cables: 6, eff: 0.8, auto: 2.8, d: 'A ring of small emitters round each pod holds a whole cluster at once.' },
      { n: 'Twin field nets', cables: 7, eff: 0.83, auto: 2.5, d: 'Both pods hold a net: one fills while the other unloads.' },
      { n: 'Asteroid processing', cables: 7, eff: 0.87, auto: 2.2, d: 'Whole asteroids, taken apart and sorted on the fly.' }
    ]
  }
};
export const SYSTEMS = ['eng', 'tank', 'shield', 'grab'];

// Costs: metal grows steeply with each level (the modules make more and more of it); ice and rare metals,
// which only come from catching asteroids, grow gently. metal and ice in t, rare metals in kg.
(function costs() {
  const C = {
    eng: { metal: [45, 2.6], rare: [0.5, 1.52, 2] },
    tank: { metal: [25, 2.6], rare: [0.5, 1.45, 4] },
    shield: { metal: [35, 2.6], ice: [12, 1.27], rare: [0.8, 1.4, 4] },
    grab: { metal: [20, 2.6], rare: [0.5, 1.45, 3] }
  };
  for (const k of SYSTEMS) UPG[k].lv.forEach((l, i) => {
    if (i === 0) return;
    const c = {};
    for (const [r, [a, g, from]] of Object.entries(C[k])) if (i + 1 >= (from || 2)) c[r] = +(a * Math.pow(g, i + 1 - (from || 2))).toPrecision(2);
    l.cost = c;
  });
})();

// ---------- Modules: the machines that turn the rock and dust around the ship into metal ----------
// Each one costs a little more than the last of its kind (x1.14), and doubles its output at 10, 25, 50, 100, 150 and 200.
// When you leave a world they stay behind as an outpost: a heavy ship needs much more propellant.
export const MOD_GROW = 1.14, MILES = [10, 25, 50, 100, 150, 200];
export const MODULES = [
  { id: 'rake', name: 'Magnetic rake', cost: 12, rate: 0.1, d: 'Magnets comb free grains of iron-nickel out of the dust around the ship. Asteroid dust holds them: Hayabusa brought some home from Itokawa in 2010.' },
  { id: 'drone', name: 'Scoop drones', cost: 110, rate: 0.9, d: 'Small drones touch a boulder, grab a scoop of gravel and fly back, as OSIRIS-REx did on Bennu in 2020.' },
  { id: 'furnace', name: 'Solar furnace', cost: 1250, rate: 8, d: 'A curved mirror focuses sunlight until rock melts and the heavy metal sinks out. The solar furnace at Odeillo, in France, reaches 3,500 °C.' },
  { id: 'mond', name: 'Carbonyl refinery', cost: 14000, rate: 55, d: 'Carbon monoxide gas pulls nickel and iron out of metal ore, and gives them back pure when heated. Ludwig Mond found the trick in 1890; refineries still use it.' },
  { id: 'moe', name: 'Oxide electrolysis', cost: 1.6e5, rate: 330, d: 'A current through molten rock splits it into metal and oxygen. NASA and MIT have run it on imitation Moon soil.' },
  { id: 'driver', name: 'Mass driver', cost: 1.9e6, rate: 2000, d: "An electromagnetic catapult flings ore up from a moon's surface. Gerard O'Neill's students built a working model in 1977." },
  { id: 'optic', name: 'Optical miner', cost: 2.4e7, rate: 12000, d: 'Mirrors focus sunlight on an asteroid and boil the rock off layer by layer. The company TransAstra has tested it for NASA on asteroid-like rock.' },
  { id: 'tug', name: 'Asteroid tug', cost: 3.1e8, rate: 75000, d: "Brings a whole small asteroid alongside to be taken apart. NASA designed it as the Asteroid Redirect Mission, cancelled in 2017." },
  { id: 'plasma', name: 'Plasma separator', cost: 4.2e9, rate: 4.8e5, d: 'Rock turned into plasma spins in a magnetic field, and the elements part by their weight. A prototype was built in the 2000s to sort nuclear waste.' },
  { id: 'seed', name: 'Seed factory', cost: 6e10, rate: 3.2e6, spec: true, d: 'Machines that build more machines from local rock. A NASA study in 1980 sketched a self-copying factory for the Moon. Speculation: nobody has built one.' }
];

// ---------- Messages from home ----------
// They travel at the speed of light: the delay is real, in real time.
export const MESSAGES = [
  { id: 'm0', on: 'start', from: 'Mission Control', t: 'Good morning from the ground. All systems nominal. The Moon is waiting — open the map when you are ready.' },
  { id: 'm1', on: 'start', from: 'Sofia, your sister', t: 'I watched the launch from the beach with Leo. He clapped until his hands hurt. Eat properly up there, OK?' },
  { id: 'm2', on: 'lua', from: 'Leo, your nephew (7)', t: 'Did you see footprints?? Mum says they are still there because there is no wind. Bring me a Moon rock.' },
  { id: 'm3', on: 'lua', from: 'Mission Control', t: 'Nice capture burn. From here on, every metre per second counts. Keep an eye on the propellant: the next stops are months away.' },
  { id: 'm4', on: 'venus', from: 'Mission Control', t: 'Venus confirmed. Fun fact from the science team: down there it is 465 °C and it rains sulphuric acid. Please do not land.' },
  { id: 'm5', on: 'marte', from: 'Sofia, your sister', t: 'Mars! Mum printed your photo and stuck it on the fridge. Every message takes minutes to arrive now. It feels strange to wait for your voice.' },
  { id: 'm6', on: 'mercurio', from: 'Mission Control', t: 'Mercury reached. That was one of the hardest trajectories in the Solar System. The flight dynamics team owes you a coffee.' },
  { id: 'm7', on: 'ceres', from: 'Leo, your nephew (7)', t: 'I learned that Ceres is a dwarf planet. Are you a dwarf astronaut now? Haha. Mum says you are far. How far is far?' },
  { id: 'm8', on: 'jupiter', from: 'Mission Control', t: 'Jupiter. Your messages now take about forty minutes to reach us. Watch the radiation, and the power: sunlight out there is weak.' },
  { id: 'm9', on: 'europa', from: 'Science team', t: 'Your Europa data is beautiful. Under that ice there is more water than in all of Earth\u2019s oceans. Thank you.' },
  { id: 'm10', on: 'saturno', from: 'Sofia, your sister', t: 'Leo built a model of your ship for his school science fair, with your ship\u2019s name painted on the side. He won.' },
  { id: 'm11', on: 'tita', from: 'Science team', t: 'Titan: methane rain, ethane seas, and a thick orange sky. The only other world we know with liquid on its surface.' },
  { id: 'm12', on: 'urano', from: 'Mission Control', t: 'Uranus. You are the second visitor in history, after Voyager 2 in 1986. Messages now take over two and a half hours each way.' },
  { id: 'm13', on: 'neptuno', from: 'Leo, now grown up', t: 'I work at Mission Control now. I asked to be on your shift. Four hours for this to reach you. Hi, from the kid with the Moon rock.' },
  { id: 'm14', on: 'plutao', from: 'Sofia, your sister', t: 'We saw your photo of the heart. Mum would have loved it. We are all proud of you. Keep going.' },
  { id: 'm15', on: 'heliopausa', from: 'Mission Control', t: 'Confirmed: you have crossed the heliopause. Your signal takes almost seventeen hours to arrive. Welcome to interstellar space.' },
  { id: 'v1', on: 'proxb', from: 'Leo, Mission Control', t: 'If you are reading this, you made it to another star. The whole control room stayed late to send this. When it reaches you, I will be older than you were when you left.' },
  { id: 'v2', on: 'barnb', from: 'Science team', t: 'The Daedalus engineers dreamed of this star in the 1970s. You are the first to see it up close. Photograph everything, please.' },
  { id: 'v3', on: 'epserib', from: 'Ana, Sofia\u2019s granddaughter', t: 'Grandma Sofia told us stories about you all our lives. She left you a letter in the archive, and I am sending it with this one. She was proud of you to the end.' },
  { id: 'v4', on: 'tauf', from: 'Mission Control', t: 'Project Ozma listened to Tau Ceti in 1960 and heard nothing. Now one of us is there. Is anybody home?' },
  { id: 'v5', on: 'trap1e', from: 'Mission Control', t: 'Seven worlds in one sky. At their closest, your neighbouring planets look about as big as the full Moon does from Earth.' },
  { id: 'v6', on: 'sgra', from: 'A beacon on Earth', t: 'This signal has been repeating since the year you left the stars near home. It says: wherever you are, we remember you.' },
  { id: 'v7', on: 'andromeda', from: 'The Milky Way', t: 'Sent the year you left: safe travels. Whatever becomes of us, you carry us with you.' },
  { id: 't1', on: 'trip', from: 'Mission Control', t: 'Reminder from the flight surgeon: two hours of exercise a day. Bones do not like zero gravity.' },
  { id: 't2', on: 'trip', minDays: 120, from: 'Sofia, your sister', t: 'Nothing special today. Rain, traffic, Leo lost a tooth. I just wanted you to have something ordinary to read.' },
  { id: 't3', on: 'trip', minDays: 400, from: 'Mission Control', t: 'Solar storm watch: if one comes, shelter in the most shielded part of the ship. The water around the cabin helps.' },
  { id: 't4', on: 'trip', minDays: 1900, from: 'Leo, your nephew', t: 'I counted: you have been away for more of my birthdays than I have fingers on one hand. Do you have cake in space?' }
];

// Meteoroid streams: the trail of grit and stones that a comet or a broken asteroid leaves along its orbit.
// All of them are real. Near Earth they are the yearly meteor showers; further out, the debris of collisions,
// dust from small moons and the outbursts of distant comets.
// comet dust is rock and carbon: the ice is long gone by the time it spreads along the orbit
const SHOWER = { C: 0.7, D: 0.3 };
export const STREAMS = {
  near: [
    { name: 'Perseids', from: 'Debris of comet 109P/Swift–Tuttle', note: 'Earth crosses it every August, at 59 km/s', mix: SHOWER },
    { name: 'Leonids', from: 'Debris of comet 55P/Tempel–Tuttle', note: 'Earth crosses it every November, at 71 km/s: the fastest of the major showers', mix: SHOWER },
    { name: 'Geminids', from: 'Debris of asteroid 3200 Phaethon', note: 'Earth crosses it every December, at 35 km/s', mix: { B: 0.7, C: 0.3 } },
    { name: 'Orionids', from: "Debris of Halley's Comet", note: 'Earth crosses it every October, at 66 km/s', mix: SHOWER },
    { name: 'Eta Aquariids', from: "Debris of Halley's Comet", note: 'Earth crosses it every May, at 66 km/s', mix: SHOWER },
    { name: 'Quadrantids', from: 'Debris of asteroid 2003 EH1, probably a dead comet', note: 'Earth crosses it every January, at 41 km/s', mix: SHOWER },
    { name: 'Lyrids', from: 'Debris of comet C/1861 G1 Thatcher', note: 'Earth crosses it every April, at 49 km/s. People have watched it for 2,700 years', mix: SHOWER },
    { name: 'Taurids', from: 'Debris of comet 2P/Encke', note: 'Earth crosses it from September to November, at 27 km/s', mix: SHOWER },
    { name: 'Draconids', from: 'Debris of comet 21P/Giacobini–Zinner', note: 'Earth crosses it every October, at only 20 km/s', mix: SHOWER },
    { name: 'Ursids', from: 'Debris of comet 8P/Tuttle', note: 'Earth crosses it every December, at 33 km/s', mix: SHOWER }
  ],
  mars: [
    { name: 'Siding Spring', from: 'Debris of comet C/2013 A1 Siding Spring', note: 'It passed Mars on 19 October 2014, and MAVEN detected its dust burning up in the Martian air', mix: SHOWER }
  ],
  belt: [
    { name: 'P/2010 A2', from: 'Debris of a collision between two asteroids', note: 'Hubble photographed its X-shaped trail in 2010, about a year after the crash', mix: { S: 0.65, Q: 0.2, C: 0.15 } },
    { name: 'Karin family', from: 'Debris of an asteroid that broke apart 5.8 million years ago', note: 'One of the youngest asteroid families. Its dust is one of the bands in the zodiacal light', mix: { S: 0.75, Q: 0.25 } },
    { name: 'Veritas band', from: 'Dust of the Veritas family, from a break-up 8.3 million years ago', note: 'Its dust makes one of the bands in the zodiacal light that the IRAS telescope found in 1983', mix: { C: 0.8, B: 0.2 } },
    { name: 'Gault', from: 'Debris of asteroid 6478 Gault, spinning itself apart', note: 'In 2019 it grew two tails like a comet, as sunlight slowly sped up its spin', mix: { S: 0.7, Q: 0.3 } }
  ],
  jovian: [
    { name: 'Gossamer rings', from: 'Dust knocked off the small moons Amalthea and Thebe', note: "Galileo showed that this dust makes Jupiter's faint outer rings", mix: { D: 0.6, C: 0.4 } },
    { name: 'Himalia group', from: 'Pieces of one body, captured by Jupiter and shattered', note: 'Himalia and the small moons that share its orbit are thought to be its fragments', mix: { C: 0.8, D: 0.2 } }
  ],
  outer: [
    { name: '29P outburst', from: 'Debris of comet 29P/Schwassmann–Wachmann 1', note: 'It orbits beyond Jupiter and bursts out several times a year, one of the most active comets known', mix: { comet: 0.6, ice: 0.4 } },
    { name: 'Chiron', from: 'Debris of 2060 Chiron, between Saturn and Uranus', note: 'Found in 1977 as an asteroid; in 1989 it grew a coma like a comet', mix: { comet: 0.4, ice: 0.3, D: 0.3 } }
  ],
  rings: [
    { name: 'Phoebe ring', from: "Dust from Saturn's dark moon Phoebe", note: 'The largest ring in the Solar System, found by the Spitzer telescope in 2009', mix: { C: 0.7, D: 0.3 } },
    { name: 'E ring', from: 'Ice from the geysers of Enceladus', note: "The jets at its south pole feed Saturn's whole E ring, as Cassini found", mix: { ice: 1 } }
  ],
  icegiant: [
    { name: 'Mu ring', from: "Dust from Uranus's small moon Mab", note: 'Hubble found this faint blue ring in 2003; Mab orbits in its brightest part', mix: { ice: 0.8, C: 0.2 } },
    { name: 'Adams ring arcs', from: "Dust in Neptune's outermost ring", note: 'Voyager 2 photographed its bright arcs in 1989; the moon Galatea probably holds them together', mix: { ice: 0.5, C: 0.5 } }
  ],
  kuiper: [
    { name: 'Haumea family', from: 'Icy fragments of an ancient collision with the dwarf planet Haumea', note: 'They share its orbit. Haumea itself still turns once every 3.9 hours', mix: { ice: 0.7, kbo: 0.3 } },
    { name: 'Kuiper Belt dust', from: 'Dust from collisions between Kuiper Belt objects', note: "New Horizons' student-built dust counter found more of it than expected, beyond 50 AU", mix: { kbo: 0.6, ice: 0.4 } }
  ],
  interstellar: [
    { name: 'Interstellar dust', from: 'Dust from between the stars', note: 'Ulysses detected it in 1993, flowing into the Solar System at about 26 km/s', mix: { C: 0.6, S: 0.4 } }
  ]
};
export const STREAM_OF = { leo: 'near', cislunar: 'near', inner: 'near', mars: 'mars', belt: 'belt', jovian: 'jovian', outer: 'outer', rings: 'rings', icegiant: 'icegiant', kuiper: 'kuiper', interstellar: 'interstellar' };
