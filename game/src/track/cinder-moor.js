// Cinder Moor, sundown: over the hill through the heather while a heath fire walks across the whole
// map, from the sunset to the last straight. The hay is in front of it, bare ash is behind it.
const fells = (x, z) => 6.2 + 5.2 * Math.sin(x * 0.0145 + 2.2) * Math.cos(z * 0.0165 + 0.5) - x * 0.022 + 2.1 * Math.sin((x + z) * 0.036 + 1);

export const cinderMoor = {
  id: 'cinder-moor',
  name: 'Cinder Moor',
  time: 'sundown',
  hint: 'cross the fire',
  look: 'moor',
  laps: 3,
  helper: { kind: 'moorfire', from: -164, home: 60 },
  road: [
    [28, 114, 2.6, 16], [-24, 116, 2.6, 16], [-76, 112, 3.4, 16], [-120, 94, 5.6, 15], [-143, 56, 8.4, 15],
    [-139, 12, 10.8, 14], [-120, -22, 11.6, 14], [-88, -30, 11.2, 14], [-62, -6, 9.8, 14], [-44, 28, 7.8, 14],
    [-10, 44, 6.0, 14], [22, 28, 5.2, 14], [26, -8, 5.2, 14], [2, -38, 6.0, 14], [-34, -56, 6.8, 14],
    [-58, -88, 6.2, 14], [-36, -120, 4.6, 15], [12, -128, 3.6, 15], [62, -120, 3.4, 15], [102, -96, 4.4, 15],
    [106, -58, 5.8, 14], [80, -32, 6.4, 14], [76, 4, 5.8, 14], [102, 28, 4.6, 14], [136, 44, 3.4, 15],
    [144, 80, 2.8, 15], [118, 106, 2.6, 16], [74, 112, 2.6, 16],
  ],
  humps: [{ at: 0.62, high: 1.5, long: 17 }],
  gaps: [
    { name: 'Adder Gill', saves: 1.3, width: 6, path: [[-140, 41], [-109, 18], [-83, 2], [-54, 10]] },
    { name: 'The Peat Cut', saves: 1.6, width: 6, path: [[12, -28], [8, -52], [-5, -74], [4, -98], [10, -126]] },
  ],
  pickups: [
    { along: 0.08, sides: [-4.5, 0, 4.5] },
    { along: 0.24, sides: [-4, 0, 4] },
    { along: 0.4, sides: [-3.8, 0, 3.8] },
    { along: 0.56, sides: [-4, 4] },
    { along: 0.7, sides: [-4, 0, 4] },
    { along: 0.86, sides: [-4, 0, 4] },
  ],
  clue: 'yellow gorse', // what grows in the gaps and nowhere else
  over: [{ what: 'viaduct', at: 0.097 }],
  hedges: [],
  bunting: [{ from: 0.0, to: 0.06 }, { from: 0.95, to: 1.0 }],
  trees: { count: 26, clear: 7, kinds: ['pine', 'pine_bent'], far: 70 },
  crops: [],
  scenery: [
    { what: 'giant', x: 44, z: -76, turn: -0.22, size: 1.3 }, { what: 'giant', x: 81, z: 50, turn: -0.5, size: 0.85 },
    { what: 'grandstand', x: 16, z: 98, turn: 0 }, { what: 'grandstand', x: 0, z: 99, turn: 0 }, { what: 'broch', x: -98, z: -80, turn: 1.9, size: 1.15 },
    { what: 'menhir_tall', x: -92, z: 72, turn: 0.2 }, { what: 'menhir_broad', x: -88, z: 62, turn: 1.4 }, { what: 'menhir_low', x: -91, z: 52, turn: 2.2, size: 1.2 }, { what: 'menhir_tall', x: -100, z: 47, turn: 3.0, size: 0.9 },
    { what: 'menhir_low', x: -109, z: 50, turn: 3.8, size: 1.3 }, { what: 'menhir_tall', x: -113, z: 60, turn: 4.6, size: 1.05 }, { what: 'menhir_broad', x: -110, z: 70, turn: 5.4 }, { what: 'menhir_low', x: -101, z: 75, turn: 6.0, size: 1.25 },
    { what: 'menhir_tall', x: -20, z: 70, turn: 0.6, size: 1.2 }, { what: 'menhir_tall', x: 46, z: 6, turn: 2.6, size: 1.25 }, { what: 'menhir_broad', x: 50, z: 1, turn: 0.4, size: 1.1 },
    { what: 'menhir_tall', x: 66, z: -78, turn: 1.0, size: 1.3 }, { what: 'menhir_low', x: 61, z: -74, turn: 2.8, size: 1.2 }, { what: 'menhir_broad', x: 118, z: 72, turn: 0.9, size: 1.2 },
    { what: 'crag', x: -34, z: -86, turn: 0.4, size: 1.1 }, { what: 'crag', x: 128, z: 4, turn: 2.0, size: 1.4 }, { what: 'crag', x: 60, z: 62, turn: 1.1, size: 1.3 }, { what: 'crag', x: -152, z: -38, turn: 0.2, size: 1.5 }, { what: 'crag', x: 134, z: -128, turn: 0.9, size: 1.6 },
    { what: 'crag', x: -20, z: 4, turn: 2.6 }, { what: 'crag', x: -66, z: -122, turn: 2.2, size: 1.2 }, { what: 'crag', x: 34, z: -66, turn: 1.7, size: 1.2 },
  ],
  hills: fells,
};
