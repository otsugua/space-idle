// Prospecting sites on every world: real places at their real latitude and longitude (east positive),
// each with what an orbiter, a lander or a flyby actually found there.
// r: what it yields (ice, metal, rare metals, or propellant) · k: how rich a load is · m: how slow a load is, from 1.5 (a 5 s dig) to 4 (a 30 s dig)
// how: what goes down. 'drone' lands and digs; 'probe' is a short-lived lander or a balloon (Venus);
// 'scoop' dips into the top of a giant planet's atmosphere; 'launch' is a supply rocket from Earth.
export const MINE_HOW = {
  drone: { unit: 'drone', units: 'drones', send: 'Send a drone', busy: 'Digging', kick: 'Prospecting from orbit' },
  probe: { unit: 'probe', units: 'probes', send: 'Drop a probe', busy: 'Working', kick: 'Prospecting from orbit',
    note: 'On the ground it is 460 °C at 92 times Earth\u2019s air pressure: Venera 13 lasted 127 minutes. Loads here are quick.' },
  scoop: { unit: 'scoop', units: 'scoops', send: 'Send a scoop', busy: 'Skimming', kick: 'Skimming the atmosphere',
    note: 'A proposal, never tried: a probe skims the upper air for hydrogen and climbs back out. The Daedalus starship study of the 1970s planned to mine fuel from Jupiter\u2019s atmosphere.' },
  launch: { unit: 'rocket', units: 'rockets', send: 'Request a launch', busy: 'On its way', kick: 'Supply launches',
    note: 'This is how the International Space Station is supplied: cargo rockets from the ground.' }
};
export const MINES = {
  terra: { how: 'launch', sites: [
    { n: 'Guiana Space Centre', la: 5.2, lo: -52.8, r: 'ice', k: 4, m: 2, f: 'Europe\u2019s spaceport, 5° from the equator, where Earth\u2019s spin gives a rocket a free 460 m/s. This one carries water.' },
    { n: 'Cape Canaveral', la: 28.5, lo: -80.6, r: 'metal', k: 4, m: 2.5, f: 'Apollo 11 left for the Moon from here on 16 July 1969. This one carries spare parts and plating.' },
    { n: 'Baikonur', la: 45.9, lo: 63.3, r: 'prop', k: 4, m: 3, f: 'The first spaceport: Sputnik in 1957 and Yuri Gagarin in 1961 both started here. This one is a tanker.' },
    { n: 'Tanegashima', la: 30.4, lo: 131.0, r: 'rare', k: 3, m: 3, f: 'Japan\u2019s main launch site, on an island south of Kyushu. This one carries electronics.' }
  ] },
  lua: { how: 'drone', sites: [
    { n: 'Cabeus crater', la: -85.3, lo: -42.1, r: 'ice', k: 6, m: 3, f: 'In 2009 NASA crashed a spent rocket stage into this permanently shadowed crater. The plume it threw up held water ice.' },
    { n: 'Mare Tranquillitatis', la: 8.5, lo: 31.4, r: 'metal', k: 5, m: 2.5, f: 'The basalt Apollo 11 brought back from here is rich in ilmenite, an oxide of iron and titanium.' },
    { n: 'Aristarchus plateau', la: 23.7, lo: -47.4, r: 'rare', k: 4, m: 4, f: 'Lunar Prospector mapped thorium here, the mark of KREEP: rock rich in potassium, rare-earth elements and phosphorus.' },
    { n: 'South Pole\u2013Aitken basin', la: -53, lo: -169, r: 'metal', k: 6, m: 4, f: 'The Moon\u2019s largest and oldest basin, 2,500 km across. In 2024 Chang\u2019e 6 brought back the first samples from the far side, from here.' }
  ] },
  venus: { how: 'probe', sites: [
    { n: 'Maxwell Montes', la: 65.2, lo: 3.3, r: 'rare', k: 5, m: 1.5, f: 'The highest mountains on Venus, 11 km. Their tops shine on radar: perhaps a frost of heavy-metal compounds that settles in the cooler air.' },
    { n: 'Maat Mons', la: 0.5, lo: -165.4, r: 'metal', k: 5, m: 1.5, f: 'An 8 km volcano. Magellan radar images from 1991 show a vent beside it that changed shape: a sign that Venus still erupts.' },
    { n: 'Cloud deck over Aphrodite', la: -5.8, lo: 104.8, r: 'ice', k: 4, m: 2, f: 'A balloon at 55 km, where the air is as mild as on Earth. The Soviet Vega balloons flew at this height for two days in 1985. The clouds are sulphuric acid, which holds water.' }
  ] },
  marte: { how: 'drone', sites: [
    { n: 'Korolev crater', la: 72.8, lo: 164.5, r: 'ice', k: 6, m: 3, f: 'A crater 82 km wide, filled all year round with water ice 1.8 km thick.' },
    { n: 'Utopia Planitia', la: 46.7, lo: 117.5, r: 'ice', k: 5, m: 3, f: 'Radar on Mars Reconnaissance Orbiter found ice buried here that holds about as much water as Lake Superior.' },
    { n: 'Meridiani Planum', la: -2.0, lo: -5.5, r: 'metal', k: 5, m: 3, f: 'The Opportunity rover found the ground strewn with \u201Cblueberries\u201D: small spheres of hematite, an iron oxide.' },
    { n: 'Olympus Mons', la: 18.65, lo: -133.8, r: 'metal', k: 4, m: 4, f: 'The tallest volcano known: 22 km high and 600 km wide, built of iron-rich basalt lava.' }
  ] },
  mercurio: { how: 'drone', sites: [
    { n: 'Prokofiev crater', la: 85.8, lo: 62.9, r: 'ice', k: 6, m: 3, f: 'Even on the planet nearest the Sun, craters at the poles never see sunlight. MESSENGER found water ice in them.' },
    { n: 'Caloris Planitia', la: 30.5, lo: -170.8, r: 'metal', k: 5, m: 3, f: 'One of the largest impact basins in the Solar System, 1,550 km across, flooded with lava.' },
    { n: 'Raditladi hollows', la: 27.3, lo: 119.1, r: 'metal', k: 4, m: 3.5, f: 'MESSENGER found \u201Chollows\u201D here: bright, shallow pits where sulphur-rich rock seems to be boiling away into space.' }
  ] },
  ceres: { how: 'drone', sites: [
    { n: 'Occator crater', la: 19.8, lo: -120.7, r: 'ice', k: 6, m: 3, f: 'Its bright spots are sodium carbonate, a salt left behind by brine that seeped up from below.' },
    { n: 'Ahuna Mons', la: -10.5, lo: -43.8, r: 'ice', k: 5, m: 3, f: 'A lone mountain 4 km high: an ice volcano, built of salty, muddy ice.' },
    { n: 'Kerwan basin', la: -10.8, lo: 124.0, r: 'metal', k: 3, m: 4, f: 'The largest crater on Ceres, 280 km across. Its rim has gone soft as the icy crust slowly flowed.' }
  ] },
  jupiter: { how: 'scoop', sites: [
    { n: 'Great Red Spot', la: -22, lo: -60, r: 'prop', k: 5, m: 4, f: 'A storm wider than Earth that has blown for at least 190 years. Jupiter\u2019s air is about 90% hydrogen.' },
    { n: 'Equatorial hot spot', la: 6.5, lo: 40, r: 'prop', k: 4, m: 3, f: 'In 1995 the Galileo probe fell into a hot spot at this latitude: a dry, clear gap in the clouds. It sent data for 58 minutes.' },
    { n: 'South polar cyclones', la: -86, lo: 150, r: 'prop', k: 4, m: 3.5, f: 'Juno found a ring of five cyclones around a sixth at the south pole, each thousands of kilometres across.' }
  ] },
  io: { how: 'drone', sites: [
    { n: 'Loki Patera', la: 13, lo: 51.2, r: 'metal', k: 7, m: 3, f: 'A lava lake 200 km across: the most powerful volcano on Io, and so in the Solar System.' },
    { n: 'Pele', la: -18.7, lo: 104.7, r: 'metal', k: 5, m: 3, f: 'Its plume rises 300 km and falls back as a red ring of sulphur more than 1,000 km wide.' },
    { n: 'Prometheus', la: -1.5, lo: -153.9, r: 'metal', k: 4, m: 2.5, f: 'Its plume was erupting when Voyager 1 passed in 1979, and was still there for Galileo and New Horizons.' }
  ] },
  europa: { how: 'drone', sites: [
    { n: 'Conamara Chaos', la: 9.7, lo: 87.3, r: 'ice', k: 6, m: 3, f: 'Blocks of the ice crust broke up here, drifted and froze again, like pack ice on a sea.' },
    { n: 'Thera Macula', la: -46.7, lo: 178.8, r: 'ice', k: 5, m: 3, f: 'The jumbled ice here may sit above a lake of liquid water inside the ice shell, as large as the Great Lakes.' },
    { n: 'Pwyll crater', la: -25.2, lo: 88.6, r: 'ice', k: 4, m: 2.5, f: 'A young crater whose bright rays of fresh ice reach more than 1,000 km.' }
  ] },
  ganimedes: { how: 'drone', sites: [
    { n: 'Galileo Regio', la: 47, lo: -129, r: 'metal', k: 4, m: 3.5, f: 'Dark, ancient ground about 3,200 km across and some 4 billion years old: ice mixed with rock and dust.' },
    { n: 'Tros crater', la: 11.1, lo: -27.3, r: 'ice', k: 5, m: 3, f: 'A bright crater 94 km wide: the impact threw clean ice from below over the older, darker surface.' },
    { n: 'Uruk Sulcus', la: 0.8, lo: -160.3, r: 'ice', k: 5, m: 3, f: 'Bright, grooved ground, where the ice crust was pulled apart and fresh ice welled up.' }
  ] },
  calisto: { how: 'drone', sites: [
    { n: 'Valhalla', la: 14.7, lo: -56, r: 'ice', k: 5, m: 3, f: 'The largest ringed basin in the Solar System: rings of ridges out to 1,900 km from a bright centre.' },
    { n: 'Asgard', la: 32.2, lo: -139.9, r: 'ice', k: 4, m: 3, f: 'The second great ringed basin, about 1,600 km across.' },
    { n: 'Lofn crater', la: -56, lo: -22.5, r: 'ice', k: 4, m: 3.5, f: 'A young impact that threw bright, clean ice over the dark dust that coats Callisto.' }
  ] },
  saturno: { how: 'scoop', sites: [
    { n: 'North polar hexagon', la: 78, lo: 0, r: 'prop', k: 5, m: 4, f: 'A six-sided jet stream. Each side is longer than Earth is wide.' },
    { n: 'Storm alley', la: 35, lo: 120, r: 'prop', k: 4, m: 3, f: 'About once every 30 years a giant storm breaks out in the north. The one in 2010 wrapped right round the planet.' },
    { n: 'Equatorial jet', la: 0, lo: -110, r: 'prop', k: 4, m: 3, f: 'The wind at the equator blows at up to 1,800 km/h.' }
  ] },
  tita: { how: 'drone', sites: [
    { n: 'Kraken Mare', la: 68, lo: 50, r: 'prop', k: 6, m: 3, f: 'A sea of liquid methane and ethane, larger than the Caspian Sea. Methane is rocket fuel.' },
    { n: 'Ligeia Mare', la: 79, lo: 112, r: 'prop', k: 5, m: 3, f: 'Cassini\u2019s radar saw the bottom, 160 m down: the sea is almost pure liquid methane.' },
    { n: 'Huygens landing site', la: -10.6, lo: 167.7, r: 'ice', k: 4, m: 3, f: 'In 2005 Huygens made the first landing in the outer Solar System here, on damp ground strewn with pebbles of water ice.' }
  ] },
  encelado: { how: 'drone', sites: [
    { n: 'Tiger stripes', la: -84, lo: 0, r: 'ice', k: 8, m: 3, f: 'Jets of water vapour and ice shoot from four cracks at the south pole. Cassini flew through them and found salt and organic molecules.' },
    { n: 'Ali Baba crater', la: 55, lo: -22, r: 'ice', k: 3, m: 3, f: 'One of the largest craters on Enceladus, 39 km wide, its floor domed up as the warm ice slowly flowed.' },
    { n: 'Samarkand Sulci', la: 30, lo: 33, r: 'ice', k: 4, m: 3, f: 'Grooved plains where the ice crust was stretched and renewed.' }
  ] },
  urano: { how: 'scoop', sites: [
    { n: 'South polar region', la: -82, lo: 0, r: 'prop', k: 4, m: 3.5, f: 'Uranus lies on its side: each pole gets 42 years of sunlight, then 42 years of darkness.' },
    { n: 'Northern dark spot', la: 27, lo: 80, r: 'prop', k: 4, m: 3, f: 'In 2006 Hubble found a dark storm at this latitude: the first dark spot seen for certain on Uranus.' },
    { n: 'Equator', la: 0, lo: -100, r: 'prop', k: 4, m: 3, f: 'At the equator the wind blows backwards, against the planet\u2019s spin.' }
  ] },
  miranda: { how: 'drone', sites: [
    { n: 'Verona Rupes', la: -18, lo: -10, r: 'ice', k: 5, m: 3, f: 'A cliff as much as 20 km high, the tallest known. In Miranda\u2019s weak gravity a dropped stone would fall for about 12 minutes.' },
    { n: 'Inverness Corona', la: -66, lo: -35, r: 'ice', k: 4, m: 3, f: 'A bright chevron of ridges, as if the moon had been broken apart and put back together.' },
    { n: 'Arden Corona', la: -25, lo: 95, r: 'ice', k: 4, m: 3, f: 'A banded oval about 300 km across, ringed by ridges and troughs.' }
  ] },
  neptuno: { how: 'scoop', sites: [
    { n: 'Great Dark Spot latitude', la: -20, lo: 30, r: 'prop', k: 5, m: 4, f: 'Voyager 2 saw a storm the size of Earth here in 1989. When Hubble looked in 1994 it had gone.' },
    { n: 'Scooter latitude', la: -42, lo: -90, r: 'prop', k: 4, m: 3, f: 'A bright cloud that raced round the planet every 16 hours. Voyager\u2019s team named it Scooter.' },
    { n: 'South pole', la: -86, lo: 160, r: 'prop', k: 4, m: 3.5, f: 'The south pole is about 10 °C warmer than the rest of the planet, after decades of summer sunlight.' }
  ] },
  tritao: { how: 'drone', sites: [
    { n: 'South polar geysers', la: -50, lo: 0, r: 'ice', k: 6, m: 3, f: 'Voyager 2 saw plumes of nitrogen and dark dust rising 8 km and drifting downwind.' },
    { n: 'Cantaloupe terrain', la: 20, lo: 10, r: 'ice', k: 4, m: 3, f: 'Dimpled ground like the skin of a melon, seen nowhere else in the Solar System.' },
    { n: 'Mazomba crater', la: -18.5, lo: 63.5, r: 'ice', k: 3, m: 3.5, f: 'The largest crater known on Triton is only 27 km wide: the surface is young.' }
  ] },
  plutao: { how: 'drone', sites: [
    { n: 'Sputnik Planitia', la: 24, lo: 177, r: 'ice', k: 7, m: 3, f: 'A glacier of nitrogen ice 1,000 km wide that slowly churns. Its surface is less than 10 million years old.' },
    { n: 'Wright Mons', la: -21.4, lo: 173.2, r: 'ice', k: 4, m: 3.5, f: 'Probably an ice volcano: 4 km high and 150 km wide.' },
    { n: 'Cthulhu', la: -3, lo: 95, r: 'ice', k: 3, m: 3, f: 'A dark belt of tholins: reddish tar made when sunlight breaks up methane. New Horizons\u2019 team called it Cthulhu; its official name is Belton Regio.' }
  ] }
};
