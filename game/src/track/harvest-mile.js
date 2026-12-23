// Harvest Mile, noon: long and fast through the wheat. A combine works its way round the road
// and leaves a clean lane behind it, for whoever can get past.
const downs = (x, z) => 3 + 4.2 * Math.sin(x * 0.017 + 0.4) * Math.sin(z * 0.019 + 1.1) + 2.4 * Math.sin((x - z) * 0.031);

export const harvestMile = {
  id: 'harvest-mile',
  name: 'Harvest Mile',
  time: 'noon',
  hint: 'mind the combine',
  look: 'harvest',
  laps: 3,
  helper: { kind: 'combine', at: 0.3 },
  road: [
    [112, 118, 2.0, 17], [60, 124, 2.0, 17], [0, 124, 2.4, 17], [-60, 120, 3.6, 17], [-110, 108, 5.4, 16],
    [-140, 72, 7.0, 15], [-130, 28, 6.4, 15], [-96, 6, 4.8, 15], [-56, 14, 3.6, 14], [-24, 40, 3.0, 14],
    [12, 52, 3.0, 14], [44, 32, 3.2, 14], [44, -6, 3.8, 14], [14, -34, 4.6, 15], [-34, -44, 5.8, 15],
    [-86, -48, 6.6, 15], [-126, -72, 6.0, 15], [-128, -112, 4.4, 15], [-88, -134, 3.4, 16], [-30, -130, 2.8, 16],
    [24, -116, 2.6, 16], [78, -116, 3.2, 16], [128, -108, 4.4, 15], [146, -70, 5.0, 15], [126, -32, 4.6, 15],
    [102, 4, 3.6, 15], [108, 44, 2.8, 15], [136, 74, 2.2, 15], [140, 104, 2.0, 16],
  ],
  humps: [{ at: 0.485, high: 1.6, long: 18 }],
  gaps: [
    { name: 'Miller\'s Cut', saves: 0.9, width: 6, path: [[-72, 6], [-28, -6], [10, -8], [32, -20]] },
    { name: 'Goldfinch Row', saves: 1.0, width: 6.5, path: [[-90, -49], [-102, -62], [-99, -88], [-84, -110], [-56, -126], [-40, -130]] },
  ],
  pickups: [
    { along: 0.1, sides: [-5, 0, 5] },
    { along: 0.2955, sides: [-4.5, 0, 4.5] },
    { along: 0.44, sides: [-4, 0, 4] },
    { along: 0.545, sides: [-5, -2.5, 0, 2.5, 5] }, // right beside the hole in the hedge: a full hand, or the shortcut
    { along: 0.76, sides: [-4, 0, 4] },
    { along: 0.91, sides: [-4, 4] },
  ],
  over: [{ what: 'elevator', at: 0.66 }],
  hedges: [],
  bunting: [{ from: 0.0, to: 0.08 }, { from: 0.95, to: 1.0 }],
  trees: { count: 34, poplars: 0.7, clear: 6 },
  crops: [
    { what: 'sunflower', x: 20, z: 88, wide: 120, deep: 40, turn: 0, row: 1.9, gap: 1.15 },
    { what: 'sunflower', x: -84, z: -92, wide: 44, deep: 44, turn: 0.2, row: 1.9, gap: 1.15 },
    { what: 'sunflower', x: 74, z: -66, wide: 34, deep: 60, turn: 0.1, row: 1.9, gap: 1.15 },
  ],
  scenery: [
    { what: 'harvestcock', x: 72, z: -19, turn: 0.25, size: 1.5 },
    { what: 'grandstand', x: 84, z: 105, turn: 0 }, { what: 'grandstand', x: 68, z: 107, turn: 0 }, { what: 'watertower', x: -96, z: 66, size: 1.25 }, { what: 'balepile', x: -112, z: 44, turn: 0.6 },
    { what: 'balepile', x: -4, z: 26, turn: -0.4, size: 1.2 }, { what: 'balepile', x: 20, z: 18, turn: 0.5 }, { what: 'balepile', x: -60, z: -26, turn: 0.2, size: 1.2 }, { what: 'balepile', x: 80, z: 18, turn: 1.4 },
    { what: 'tractor', x: 118, z: 20, turn: 2.6 }, { what: 'windmill', x: 78, z: 62, turn: 2.9, size: 1.5 }, { what: 'silo', x: -20, z: -92, size: 1.3 }, { what: 'silo', x: -26, z: -96, size: 1.3 }, { what: 'barn', x: -36, z: -88, turn: 1.7 },
    { what: 'scarepost', x: 20, z: 100, turn: 0, size: 1.4 }, { what: 'scarepost', x: 76, z: -60, turn: 1.6, size: 1.4 }, { what: 'balepile', x: 148, z: -128, turn: 0.8, size: 1.3 }, { what: 'cottage', x: 6, z: -70, turn: 0.4 },
  ],
  hills: downs,
};
