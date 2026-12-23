// The eight scarecrows: what is on their shoulders, their enamel, how their kart is built
// and what sort of driver each one is. Nobody has a hidden top speed; the numbers here are all there is.
// build: top speed, grip, pull off the line, weight, reel width in metres
// temper: lane = likes riding cut ground, hunger = goes after hay, nerve = how late they brake,
//         slips = how often they get a bend wrong, gate = will open a closed gap, spite = how soon they throw
const crow = (id, name, head, paint, trim, build, temper, line) => ({ id, name, head, paint, trim, line, build: { top: 1, grip: 1, pull: 1, weight: 1, reel: 1.7, ...build }, temper: { lane: 0.5, hunger: 0.5, nerve: 0.5, slips: 0.3, gate: 0.2, spite: 0.5, ...temper } });

export const SCARECROWS = [
  crow('burl', 'Burl', 'sack', '#e2261c', '#ffe7b0', {}, { lane: 0.5, hunger: 0.6, nerve: 0.75, slips: 0.12, gate: 0.5 }, 'Good at everything, proud of nothing.'),
  crow('potts', 'Potts', 'flowerpot', '#1f9bf0', '#ffffff', { grip: 1.07, top: 1.006 }, { lane: 0.8, nerve: 0.7, slips: 0.15 }, 'Grips like clay. Rides other people\'s lanes.'),
  crow('gourdon', 'Gourdon', 'pumpkin', '#7a35d6', '#ffb340', { weight: 1.5, pull: 0.9, top: 1.008 }, { lane: 0.3, hunger: 0.7, nerve: 0.6, spite: 0.8 }, 'Heavy. Slow away, hard to move.'),
  crow('pail', 'Pail', 'bucket', '#f3f0e6', '#2b6fb3', { pull: 1.12, weight: 0.85 }, { lane: 0.65, nerve: 0.55, slips: 0.35 }, 'First to the first bend, most days.'),
  crow('nip', 'Nip', 'turnip', '#ff4f9e', '#5cb531', { grip: 1.04, weight: 0.8, reel: 1.6 }, { lane: 0.45, nerve: 0.85, slips: 0.45, gate: 0.7 }, 'Small, quick hands, goes through hedges.'),
  crow('skep', 'Skep', 'beehive', '#ffcb14', '#4a2f12', { reel: 1.95, top: 1.004 }, { lane: 0.15, hunger: 0.95, nerve: 0.6, slips: 0.2, spite: 0.3 }, 'Widest reel in the valley. Always has hay.'),
  crow('rosie', 'Rosie', 'wateringcan', '#12b8a0', '#ffd9c2', { grip: 1.02 }, { lane: 0.6, hunger: 0.4, nerve: 0.8, slips: 0.18 }, 'Neat lines, never in a hurry, never last.'),
  crow('cobb', 'Cobb', 'corncob', '#ff7d12', '#2e7d32', { top: 1.006, grip: 0.92 }, { lane: 0.4, hunger: 0.5, nerve: 0.95, slips: 0.55, spite: 0.9 }, 'Fastest on the straight. Bends are a rumour.'),
];
