// Lantern Fen, blue hour: a causeway through the reeds. The sprinklers keep the fen growing,
// so a lane here never stays open for long.
const islands = (x, z) => -1.5 + 1.5 * Math.sin(x * 0.045 + 0.8) * Math.cos(z * 0.05 - 0.4) + 1.1 * Math.sin((x - z) * 0.07 + 2);

export const lanternFen = {
  id: 'lantern-fen',
  name: 'Lantern Fen',
  time: 'blue hour',
  hint: 'it all grows back',
  look: 'fen',
  laps: 3,
  helper: { kind: 'sprinklers', at: [0.14, 0.27, 0.41, 0.56, 0.7, 0.86] },
  road: [
    [-60, -132, 1.4, 15], [-14, -132, 1.4, 15], [40, -130, 1.4, 15], [92, -114, 1.6, 14], [126, -76, 2.0, 14],
    [114, -34, 2.2, 13], [74, -20, 1.8, 13], [42, -44, 1.4, 13], [6, -64, 1.2, 13], [-30, -46, 1.3, 13],
    [-30, -6, 1.7, 13], [8, 16, 2.2, 13], [58, 18, 2.2, 13], [106, 32, 1.8, 13], [128, 70, 1.5, 14],
    [106, 114, 1.4, 14], [58, 126, 1.6, 14], [14, 106, 1.9, 13], [-16, 72, 1.7, 13], [-56, 58, 1.4, 13],
    [-90, 82, 1.4, 13], [-126, 78, 1.7, 13], [-142, 38, 2.0, 13], [-116, -2, 1.7, 13], [-92, -42, 1.4, 13],
    [-118, -82, 1.4, 14], [-102, -120, 1.4, 15],
  ],
  humps: [{ at: 0.462, high: 1.3, long: 16 }],
  gaps: [
    { name: 'The Eel Path', saves: 1.3, width: 6, path: [[30, -52], [12, -52], [-5, -42], [-13, -26], [-12, -8], [2, 13]] },
    { name: 'Heron Steps', saves: 0.8, width: 6, path: [[-70, 63], [-92, 57], [-112, 44], [-124, 26], [-131, 14]] },
  ],
  pickups: [
    { along: 0.09, sides: [-4.5, 0, 4.5] },
    { along: 0.25, sides: [-3.5, 3.5] },
    { along: 0.365, sides: [-3.6, 0, 3.6] },
    { along: 0.53, sides: [-4, 4] },
    { along: 0.68, sides: [-3.5, 3.5] },
    { along: 0.8, sides: [-3.6, 0, 3.6] },
  ],
  flood: 0,
  bank: 9,
  hedges: [],
  trees: { count: 26, poplars: 0.2, clear: 4 },
  reeds: 520,
  lilies: 240,
  scenery: [
    { what: 'strawheron', x: -146, z: -99, turn: 3.05, size: 1.45 },
    { what: 'watermill', x: 64, z: -52, turn: 0.5, size: 1.25 }, { what: 'stilthouse', x: 12, z: -12, turn: 2.2 }, { what: 'stilthouse', x: 92, z: 76, turn: -1.9, size: 1.2 }, { what: 'stilthouse', x: -62, z: 14, turn: 1.2, size: 1.15 },
    { what: 'willow', x: -8, z: -88, size: 1.2 }, { what: 'willow', x: 88, z: -58, size: 1.15 }, { what: 'willow', x: -56, z: -66, size: 1.25 }, { what: 'willow', x: 34, z: 62, size: 1.3 }, { what: 'willow', x: -112, z: 52, size: 1.0 }, { what: 'willow', x: 80, z: 4, size: 1.05 }, { what: 'willow', x: -44, z: 84, size: 1.1 }, { what: 'willow', x: -66, z: -108, size: 1.2 },
    { what: 'rowboat', x: 24, z: -100, turn: 0.4, afloat: 0 }, { what: 'rowboat', x: 80, z: 60, turn: 2.0, afloat: 0 }, { what: 'rowboat', x: -84, z: 24, turn: 1.1, afloat: 0 }, { what: 'grandstand', x: -30, z: -119, turn: Math.PI, afloat: 0 },
  ],
  ducks: [{ x: 20, z: -96 }, { x: 28, z: -92 }, { x: 74, z: 66 }, { x: -78, z: 30 }, { x: -40, z: -84 }],
  hills: islands,
};
