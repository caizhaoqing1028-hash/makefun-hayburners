// Long Meadow, late sun: a sweeping farm road, a humpbacked bridge to fly off, straight through
// the old barn, and a flock that grazes across it.
const rolling = (x, z) => 2.6 + 3.4 * Math.sin(x * 0.021 + 1.2) * Math.cos(z * 0.024) + 2.2 * Math.sin((x + z) * 0.04);

export const longMeadow = {
  id: 'long-meadow',
  name: 'Long Meadow',
  time: 'late sun',
  hint: 'mind the sheep',
  look: 'meadow',
  laps: 3,
  helper: { kind: 'sheep', from: 0.725, to: 0.785, count: 6 },
  // x, z, height, width
  road: [
    [-70, -112, 1.0, 16], [-20, -116, 1.0, 16], [36, -114, 1.4, 16], [88, -100, 2.8, 15], [122, -66, 4.8, 15],
    [120, -24, 6.0, 14], [88, 0, 5.2, 14], [50, 6, 3.4, 13], [30, 34, 2.2, 13], [52, 64, 1.8, 14],
    [92, 78, 3.0, 14], [104, 108, 4.8, 14], [70, 130, 5.4, 14], [20, 122, 4.2, 14], [-24, 104, 3.0, 14],
    [-40, 68, 1.8, 14], [-34, 24, 1.4, 14], [-50, -10, 1.6, 13], [-82, -16, 2.6, 13], [-108, 4, 3.4, 14],
    [-132, 2, 3.4, 14], [-146, -32, 2.8, 14], [-128, -84, 1.6, 15],
  ],
  humps: [{ at: 0.604, high: 1.5, long: 17 }],
  gaps: [
    { name: 'Rabbit Run', saves: 1.6, width: 6.5, path: [[36, 22], [29, 56], [40, 84], [56, 104], [58, 120], [42, 127]] },
    { name: 'Old Gate', saves: 1.3, width: 6, path: [[-40, 58], [-72, 40], [-100, 6]] },
  ],
  // Rows of hoops: share of the lap, and metres right of the centre line.
  pickups: [
    { along: 0.11, sides: [-4.5, 0, 4.5] },
    { along: 0.29, sides: [-3.5, 3.5] },
    { along: 0.46, sides: [-4, 0, 4] },
    { along: 0.725, sides: [-3.5, 3.5] },
    { along: 0.88, sides: [-4.5, 0, 4.5] },
  ],
  over: [{ what: 'bigbarn', at: 0.694, long: 23 }],
  ponds: [{ x: -6, z: 74, radius: 14, level: 0.9 }],
  brooks: [{ level: 0.9, width: 4.5, path: [[-6, 80], [-1, 98], [-6, 118], [-22, 134], [-26, 160]] }],
  hedges: [{ hand: 1, from: 0.33, to: 0.43 }, { hand: 1, from: 0.51, to: 0.575 }, { hand: -1, from: 0.635, to: 0.69 }, { hand: -1, from: 0.75, to: 0.85 }],
  bunting: [{ from: 0.0, to: 0.13 }, { from: 0.93, to: 1.0 }],
  crops: [
    { what: 'lavender', x: 46, z: -72, wide: 64, deep: 34, turn: 0.1, row: 1.7, gap: 0.8 },
    { what: 'sunflower', x: 84, z: 38, wide: 46, deep: 24, turn: -0.3, row: 1.7, gap: 1.0 },
    { what: 'patchpumpkin', x: -98, z: -62, wide: 40, deep: 26, turn: 0.3, row: 2.6, gap: 2.0 },
    { what: 'lavender', x: -86, z: 74, wide: 44, deep: 50, turn: 0.4, row: 1.7, gap: 0.8 },
  ],
  scenery: [
    { what: 'strawhare', x: -185, z: -56, turn: 0.75, size: 0.85 },
    { what: 'windmill', x: 76, z: -62, turn: -2.4, size: 1.7 }, { what: 'grandstand', x: -36, z: -98, turn: Math.PI }, { what: 'grandstand', x: -52, z: -97, turn: Math.PI },
    { what: 'silo', x: -14, z: 46, size: 1.1 }, { what: 'silo', x: -9, z: 41, size: 1.1 }, { what: 'cottage', x: 66, z: 42, turn: 2.4 }, { what: 'willow', x: 12, z: 82, turn: 1 }, { what: 'willow', x: -22, z: 86, size: 0.9 },
    { what: 'rowboat', x: -8, z: 72, turn: 0.8, afloat: 0.9 }, { what: 'hayrick', x: 10, z: -84 }, { what: 'hayrick', x: 2, z: -88 }, { what: 'hayrick', x: 146, z: -80 },
    { what: 'hayrick', x: 138, z: 92 }, { what: 'windmill', x: -104, z: 54, turn: 0.9, size: 1.5 }, { what: 'cottage', x: 130, z: 40, turn: -1.8 },
    { what: 'barn', x: -84, z: -66, turn: 0.7 }, { what: 'tractor', x: -70, z: -30, turn: 1.9 }, { what: 'scarepost', x: 46, z: -72, turn: 2.6, size: 1.3 }, { what: 'scarepost', x: 84, z: 38, turn: 2, size: 1.3 },
  ],
  ducks: [{ x: -2, z: 78 }, { x: -11, z: 69 }, { x: 2, z: 70 }],
  hills: rolling,
};
