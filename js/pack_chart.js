// The pack's own chart: where its worlds stand in their galaxy. Positions, regions and routes are read off the official map
// (4,000 across, 145.6 to a square of 5,000 light-years); the drawing is this game's own.
const PX2 = 3300 / 1400, OX = 500, C0 = [1926, 2272];
const g = a => a.map(([x, y]) => [OX + x * PX2, OX + y * PX2]);
export default {
  title: 'Another galaxy', sub: 'one square is 5,000 light-years',
  centre: C0, unit: 76, square: 145.6, grid0: [1345.4, 2069.8], cols: ['H', 0],     // column H starts at x 1345, row 10 at y 2070
  // the edge of each region: [direction in degrees from east, clockwise; distance from the centre in light-years]
  regions: [
    { name: 'Deep Core', at: 0, edge: [[0, 74], [90, 74], [180, 74], [270, 74]] },
    { name: 'Core', at: 90, edge: [[0, 129], [90, 128], [180, 127], [270, 127]] },
    { name: 'Colonies', at: 90, edge: [[0, 170], [60, 162], [120, 170], [180, 168], [240, 165], [300, 168]] },
    { name: 'Inner Rim', at: 90, edge: [[0, 207], [30, 198], [60, 230], [90, 244], [120, 230], [150, 213], [180, 193], [210, 200], [240, 199], [270, 197], [300, 222], [330, 268]] },
    { name: 'Expansion Region', at: 90, edge: [[0, 310], [30, 300], [60, 332], [90, 330], [120, 287], [150, 232], [180, 217], [210, 240], [240, 268], [270, 212], [300, 262], [330, 290]] },
    { name: 'Mid Rim', at: 90, edge: [[0, 440], [30, 508], [45, 480], [60, 430], [90, 418], [120, 372], [150, 282], [180, 243], [210, 275], [240, 338], [270, 307], [300, 302], [330, 488]] },
    { name: 'Outer Rim', at: 342, edge: [[0, 600], [30, 596], [45, 622], [60, 648], [90, 612], [105, 530], [120, 442], [135, 372], [150, 292], [180, 250], [210, 284], [240, 356], [255, 446], [270, 585], [285, 605], [300, 566], [315, 640], [330, 632], [345, 620]] }
  ].map(r => ({ ...r, edge: r.edge.map(([a, d]) => [a, d * PX2]) })),
  routes: [
    ['Perlemian Trade Route', g([[606, 663], [650, 637], [700, 611], [760, 592], [830, 595], [880, 580], [960, 540], [1000, 500], [1045, 430], [1086, 368]])],
    ['Hydian Way', g([[1062, 292], [1010, 283], [945, 290], [885, 345], [855, 388], [830, 445], [780, 490], [715, 520], [650, 585], [640, 640], [690, 720], [745, 870], [750, 960], [736, 1080], [706, 1160], [700, 1250]])],
    ['Corellian Run', g([[606, 663], [690, 692], [706, 780], [755, 870], [815, 930], [880, 990], [950, 1060], [985, 1103], [1025, 1135], [1085, 1176]])],
    ['Corellian Trade Spine', g([[706, 780], [688, 850], [656, 965], [625, 1020], [565, 1095], [555, 1165], [546, 1190], [555, 1250], [565, 1345]])],
    ['Rimma Trade Route', g([[668, 985], [690, 1060], [703, 1145], [705, 1230], [708, 1345]])]
  ],
  // worlds almost on top of each other are drawn apart: [across, up, along] in chart units
  apart: { tatooine: [-0.5, 2.5, -0.9], geonosis: [1.15, 0.9, 0.55], hoth: [-0.95, 0.8, 0.75], bespin: [-0.4, 2.6, -0.8], naboo: [0.35, 1.9, -0.3], crait: [-0.2, 0.75, 0.55], dagobah: [0.3, 1.5, 0.2], mustafar: [0.1, 0.8, 0.5],
    coruscant: [-0.35, 1.7, 0], alderaan: [0.45, 1.1, 0.35], kashyyyk: [0, 1.4, 0], yavin4: [0, 1.3, 0], jedha: [0, 1.3, 0], endor: [0, 1.2, 0], scarif: [0.1, 1.5, 0], kamino: [0, 1.2, 0] }
};
