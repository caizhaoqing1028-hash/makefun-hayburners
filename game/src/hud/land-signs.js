// The boards the signs are painted on. Every land makes them of what it has: fence pickets among
// daisies, tied feed sacks with wheat, lit paper lanterns, slabs of slate with fire in the cracks.
// All measures are hundredths of the screen's width. Drawn once, when the race opens.
import { makeDice } from '../race/dice.js';

const ROOM = 3; // how far flowers, tassels and flames may reach past the board
const INK = '#2b1d10';
const TAU = Math.PI * 2;

function trace(g, points, open = false) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  if (!open) g.closePath();
}

function paint(g, fill, wide = 0.2, line = INK) {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = wide;
  g.lineJoin = 'round';
  g.strokeStyle = line;
  g.stroke();
}

function shade(g, y0, y1, ...colours) {
  const s = g.createLinearGradient(0, y0, 0, y1);
  colours.forEach((colour, i) => s.addColorStop(i / (colours.length - 1), colour));
  return s;
}

function dot(g, x, y, r, fill, wide = 0) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = fill;
  g.fill();
  if (!wide) return;
  g.lineWidth = wide;
  g.strokeStyle = INK;
  g.stroke();
}

function thread(g, points, colour, wide, dash = []) {
  trace(g, points, true);
  g.setLineDash(dash);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = wide;
  g.strokeStyle = colour;
  g.stroke();
  g.setLineDash([]);
}

function rope(g, points, wide = 0.42) {
  thread(g, points, INK, wide + 0.22);
  thread(g, points, '#c08d4a', wide);
  thread(g, points, '#f0cf94', wide * 0.45, [0.22, 0.42]);
}

function glowing(g, colour, blur, draw) {
  g.save();
  g.shadowColor = colour;
  g.shadowBlur = blur * g.dots;
  draw();
  g.restore();
}

function daisy(g, x, y, r) {
  g.save();
  g.translate(x, y);
  for (const [fill, more] of [[INK, 0.11], ['#ffffff', 0]]) {
    for (let k = 0; k < 9; k++) {
      g.rotate(TAU / 9);
      g.beginPath();
      g.ellipse(0, -r * 0.64, r * 0.25 + more, r * 0.42 + more, 0, 0, TAU);
      g.fillStyle = fill;
      g.fill();
    }
  }
  dot(g, 0, 0, r * 0.34, '#ffc32b', 0.09);
  g.restore();
}

function blade(g, x, y, long, lean, colour) {
  g.beginPath();
  g.moveTo(x - 0.22, y);
  g.quadraticCurveTo(x - 0.12 + lean * 0.3, y - long * 0.6, x + lean, y - long);
  g.quadraticCurveTo(x + 0.24 + lean * 0.3, y - long * 0.5, x + 0.24, y);
  paint(g, colour, 0.1);
}

/** Grass with daisies in it, growing up over the foot of a fence. */
function tuft(g, x, y, wide, flowers, dice) {
  for (let k = 0; k < wide * 3.4; k++) blade(g, x + dice() * wide, y + 0.25, 1.1 + dice() * 1.7, (dice() - 0.5) * 1.1, k % 2 ? '#5fae33' : '#3f8a24');
  for (let k = 0; k < flowers; k++) daisy(g, x + ((k + 0.5) / flowers) * wide, y - 1.05 - (k % 2) * 0.85, 0.92);
}

function wheat(g, x, y, long, lean) {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  thread(g, [[0, 0], [0.12, -long * 0.5], [0, -long]], INK, 0.34);
  thread(g, [[0, 0], [0.12, -long * 0.5], [0, -long]], '#c99a34', 0.18);
  for (let k = 4; k >= -1; k--) {
    for (const s of k < 0 ? [0] : [-1, 1]) {
      thread(g, [[s * 0.3, -long + k * 0.5], [s * 0.95, -long + k * 0.5 - 1]], '#a87820', 0.07);
      g.beginPath();
      g.ellipse(s * 0.3, -long + k * 0.5, 0.24, 0.42, s * 0.5, 0, TAU);
      paint(g, k % 2 ? '#ffd763' : '#f4bb3a', 0.09);
    }
  }
  g.restore();
}

function tassel(g, x, y, long, colour) {
  thread(g, [[x, y], [x, y + 0.5]], INK, 0.2);
  for (let k = -3; k <= 3; k++) thread(g, [[x + k * 0.07, y + 0.75], [x + k * 0.17, y + long]], INK, 0.26);
  for (let k = -3; k <= 3; k++) thread(g, [[x + k * 0.07, y + 0.75], [x + k * 0.17, y + long]], k % 2 ? colour : '#ffd76a', 0.14);
  dot(g, x, y + 0.7, 0.34, colour, 0.1);
}

function heather(g, x, y, long, lean, dice) {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  thread(g, [[0, 0], [0.1, -long]], '#4b5a2a', 0.2);
  for (let k = 0; k < 11; k++) {
    const up = long * (0.3 + 0.07 * k);
    dot(g, (k % 2 ? 1 : -1) * (0.42 - 0.03 * k) + dice() * 0.1, -up, 0.27 - 0.012 * k, k % 3 ? '#d85fd6' : '#ffa8ee', 0.07);
  }
  g.restore();
}

function flame(g, x, y, high, lean = 0) {
  for (const [size, colour] of [[1.16, INK], [1, '#ff5f14'], [0.7, '#ffa62b'], [0.38, '#fff0a0']]) {
    const [h, w] = [high * size, high * 0.34 * size];
    g.beginPath();
    g.moveTo(x, y + 0.1);
    g.bezierCurveTo(x - w * 1.5, y - h * 0.2, x - w * 0.5, y - h * 0.55, x + lean * size, y - h);
    g.bezierCurveTo(x + w * 0.4, y - h * 0.62, x + w * 1.6, y - h * 0.25, x, y + 0.1);
    g.fillStyle = colour;
    g.fill();
  }
}

function crack(g, points) {
  for (const [colour, wide, blur] of [['#ff5312', 0.46, 0.9], ['#ff9a30', 0.25, 0.3], ['#ffe794', 0.1, 0]]) glowing(g, '#ff6a1c', blur, () => thread(g, points, colour, wide));
}

/** Long faint lines, as on sawn wood. */
function grain(g, w, h, colour, count, dice, upright) {
  for (let k = 0; k < count; k++) {
    const [a, b] = [dice(), (dice() - 0.5) * 0.35];
    thread(g, upright ? [[a * w, -1.4], [a * w + b, h / 2], [a * w, h + 0.4]] : [[0, a * h], [w / 2, a * h + b], [w, a * h]], colour, 0.07);
  }
}

/** Does something at even steps round a wreath, turned so that up points away from its middle. */
function round(g, w, r, count, draw, start = 0) {
  for (let k = 0; k < count; k++) {
    g.save();
    g.translate(w / 2, w / 2);
    g.rotate(start + (k / count) * TAU);
    g.translate(0, -r);
    draw(k);
    g.restore();
  }
}

const circle = (w, r) => Array.from({ length: 41 }, (_, k) => [w / 2 + r * Math.sin((k / 40) * TAU), w / 2 - r * Math.cos((k / 40) * TAU)]);

/** What fills a wreath while the hand is empty: a plate of the land's own stuff with the ring of a hoop on it. */
function plate(g, w, fill, ring, draw) {
  trace(g, circle(w, 5.1));
  paint(g, fill);
  inside(g, draw);
  thread(g, circle(w, 3.5), ring, 0.26, [0.72, 0.66]);
}

function leaf(g, long, lean, colour) {
  g.save();
  g.rotate(lean);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(-0.55, -long * 0.55, 0, -long);
  g.quadraticCurveTo(0.55, -long * 0.55, 0, 0);
  paint(g, colour, 0.1);
  g.restore();
}

function poppy(g, r, petal, heart) {
  for (const [fill, more] of [[INK, 0.12], [petal, 0]]) for (let k = 0; k < 4; k++) dot(g, Math.sin(k * 1.571) * r * 0.45, Math.cos(k * 1.571) * r * 0.45, r * 0.52 + more, fill);
  dot(g, 0, 0, r * 0.27, heart);
}

const inside = (g, draw) => {
  g.save();
  g.clip();
  draw();
  g.restore();
};

const meadow = {
  row(g, w, h, { dice, mine }) {
    const shape = [[0, 0.12], [w - 1.35, 0], [w + 0.1, h / 2], [w - 1.35, h], [0, h - 0.12]];
    trace(g, shape);
    paint(g, mine ? shade(g, 0, h, '#ff6a4e', '#c52514') : shade(g, 0, h, '#fffef8', '#e4d5b0'));
    inside(g, () => {
      grain(g, w, h, mine ? 'rgba(90,10,0,0.35)' : 'rgba(130,95,40,0.36)', 7, dice);
      trace(g, [[w - 1.55, -1], [w + 1, -1], [w + 1, h + 1], [w - 1.55, h + 1]]);
      g.fillStyle = mine ? '#fff6e0' : '#5cab35';
      g.fill();
    });
    trace(g, shape);
    paint(g, 'rgba(0,0,0,0)', 0.22);
  },
  rowLife(g, w, h, { mine }) {
    if (mine) daisy(g, w - 0.1, 0.1, 1.05);
  },
  wreath(g, w, h, { dice }) {
    plate(g, w, shade(g, 0, h, '#ffffff', '#e9dcba'), '#4c9a2a', () => {
      for (const x of [0.31, 0.5, 0.69]) thread(g, [[w * x, 0], [w * x, h]], 'rgba(43,29,16,0.6)', 0.14);
      grain(g, w, h, 'rgba(130,95,40,0.22)', 16, dice, true);
    });
    thread(g, circle(w, 5.5), INK, 0.62);
    thread(g, circle(w, 5.5), '#4c9a2a', 0.36);
    round(g, w, 5.5, 22, (k) => leaf(g, 1.5 + dice() * 0.5, (k % 2 ? 0.8 : -0.8) + dice() * 0.4, k % 3 ? '#5fae33' : '#3f8a24'));
    round(g, w, 5.7, 9, () => daisy(g, 0, 0, 1.15), 0.2);
  },
  sign(g, w, h, { dice, kind }) {
    if (kind === 'watch') {
      for (const x of [1.2, w - 1.2]) rope(g, [[x, -1.4], [x, 0.4]], 0.24);
      trace(g, [[0, 0.1], [w, 0], [w - 0.35, h / 2], [w, h], [0, h - 0.1], [0.35, h / 2]]);
      paint(g, shade(g, 0, h, '#fffef8', '#e4d5b0'));
      inside(g, () => grain(g, w, h, 'rgba(130,95,40,0.36)', 6, dice));
      return;
    }
    // A stretch of fence: pointed pickets side by side, nailed top and bottom.
    const count = Math.max(4, Math.round(w / 2.7));
    const wide = (w + 0.6) / count;
    for (let i = 0; i < count; i++) {
      const x = i * wide - 0.3;
      const top = -0.35 - dice() * 0.5;
      const foot = h + 0.1 + dice() * 0.5;
      const shape = [[x + 0.06, top + 0.2], [x + wide / 2, top - 1.15], [x + wide - 0.06, top + 0.2], [x + wide - 0.06, foot], [x + 0.06, foot]];
      trace(g, shape);
      paint(g, shade(g, -1, h, '#ffffff', '#fbf4e0', '#e9dcba'));
      inside(g, () => {
        g.translate(x, 0);
        grain(g, wide, h, 'rgba(130,95,40,0.22)', 4, dice, true);
      });
      dot(g, x + wide / 2, top + 0.45, 0.17, '#6b6b72', 0.07);
      dot(g, x + wide / 2, foot - 0.7, 0.17, '#6b6b72', 0.07);
    }
    // Rails across, where something is written.
    for (const [y, high] of { map: [[0.42, 2.35], [h - 2.5, 2.05]], dial: [[h - 2.75, 2.1]], rack: [[h - 4.55, 4.15]], board: [[0.9, h - 2]], field: [[0.55, h - 1.1]] }[kind] ?? []) {
      trace(g, [[-0.75, y + 0.1], [w + 0.7, y - 0.1], [w + 0.75, y + high], [-0.7, y + high + 0.1]]);
      paint(g, shade(g, y, y + high, '#fffef8', '#efe3c4'));
      inside(g, () => {
        g.translate(0, y);
        grain(g, w, high, 'rgba(130,95,40,0.3)', 5, dice);
      });
      for (const x of [-0.25, w + 0.25]) dot(g, x, y + high / 2, 0.19, '#6b6b72', 0.07);
    }
  },
  signLife(g, w, h, { dice, kind }) {
    if (kind === 'map' || kind === 'board' || kind === 'field') {
      tuft(g, -1.8, h + 1, 4.6, 2, dice);
      tuft(g, w - 2.6, h + 1, 4.4, 2, dice);
    } else if (kind === 'dial') tuft(g, w - 1.5, h + 0.9, 3.6, 2, dice);
    else if (kind === 'rack') tuft(g, -1.8, h + 0.9, 3.8, 2, dice);
  },
};

const SACK = ['#f0cd8d', '#d3a058', '#b87f3a'];
function sackcloth(g, w, h, fill) {
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(w / 2, -0.75, w, 0);
  g.quadraticCurveTo(w + 0.7, h / 2, w, h);
  g.quadraticCurveTo(w / 2, h + 0.75, 0, h);
  g.quadraticCurveTo(-0.7, h / 2, 0, 0);
  paint(g, fill);
}
function weave(g, w, h) {
  for (let x = -1; x < w + 1; x += 0.3) thread(g, [[x, -1], [x, h + 1]], 'rgba(92,52,12,0.17)', 0.07);
  for (let y = -1; y < h + 1; y += 0.3) thread(g, [[-1, y], [w + 1, y]], 'rgba(92,52,12,0.17)', 0.07);
}
const harvest = {
  row(g, w, h, { dice, mine }) {
    const end = w - 0.7;
    for (let y = 0.25; y < h; y += 0.32) thread(g, [[end - 0.3, y], [end + 0.35 + dice() * 0.75, y + (dice() - 0.5) * 0.3]], mine ? '#e8543c' : '#c08a45', 0.15);
    trace(g, [[0, 0.1], [end, 0], [end + 0.12, h / 2], [end, h], [0, h - 0.1]]);
    paint(g, mine ? shade(g, 0, h, '#f2604a', '#b92614') : shade(g, 0, h, SACK[0], SACK[1]));
    inside(g, () => weave(g, w, h));
    for (const y of [0.42, h - 0.42]) thread(g, [[0.4, y], [end - 0.3, y]], mine ? '#ffe0a8' : '#fff6dd', 0.17, [0.5, 0.42]);
  },
  rowLife(g, w, h, { mine }) {
    if (!mine) return;
    wheat(g, w - 1, h * 0.7, 2.1, 0.95);
    wheat(g, w - 1, h * 0.7, 2.1, 1.7);
  },
  wreath(g, w, h, { dice }) {
    const worn = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, 5.4);
    ['#fbeac2', '#f0d49b', '#c68f49'].forEach((colour, k) => worn.addColorStop(k / 2, colour));
    plate(g, w, worn, '#c33a22', () => weave(g, w, h));
    rope(g, circle(w, 5.35), 0.62);
    round(g, w, 5.35, 16, () => {
      g.rotate(1.12 + dice() * 0.3);
      wheat(g, 0, 0, 2.3, 0);
    });
    round(g, w, 5.75, 3, () => poppy(g, 1.25, '#e8301c', '#2b1d10'), 0.5);
    round(g, w, 5.75, 3, () => poppy(g, 0.85, '#3f7cf0', '#ffe9a0'), 1.35);
  },
  sign(g, w, h, { kind }) {
    const small = kind === 'watch';
    const wear = kind === 'board' ? 0.92 : 0.62;
    // Tied corners stick out like ears.
    const ears = small ? [[0, h / 2, -TAU / 4], [w, h / 2, TAU / 4]] : [[0.3, 0.3, -TAU / 8], [w - 0.3, 0.3, TAU / 8], [w - 0.3, h - 0.3, TAU * 0.375], [0.3, h - 0.3, -TAU * 0.375]];
    for (const [x, y, turn] of ears) {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      trace(g, [[-0.4, 0.2], [-0.42, -0.5], [-1.15, -1.75], [-0.45, -1.5], [0.05, -2], [0.55, -1.5], [1.15, -1.7], [0.42, -0.5], [0.4, 0.2]]);
      paint(g, SACK[1]);
      rope(g, [[-0.62, -0.5], [0.62, -0.5]], 0.36);
      g.restore();
    }
    sackcloth(g, w, h, shade(g, 0, h, ...SACK));
    inside(g, () => {
      weave(g, w, h);
      // A lighter middle, worn by many hands, so what is printed there can be read.
      const worn = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, Math.max(w, h) * 0.62);
      worn.addColorStop(0, `rgba(255,240,206,${wear})`);
      worn.addColorStop(0.6, `rgba(255,240,206,${wear * 0.8})`);
      worn.addColorStop(1, 'rgba(255,238,200,0)');
      g.fillStyle = worn;
      g.fillRect(0, 0, w, h);
    });
    if (small) return;
    const m = 0.62;
    thread(g, [[m, m], [w - m, m], [w - m, h - m], [m, h - m], [m, m]], '#c33a22', 0.17, [0.62, 0.46]);
    if (kind !== 'dial') return;
    g.save();
    g.translate(w - 0.9, 1.1);
    g.rotate(0.16);
    g.beginPath();
    g.rect(-1.5, -1.4, 3, 2.8);
    paint(g, '#5b83bd', 0.16);
    g.setLineDash([0.36, 0.3]);
    g.strokeStyle = '#fff6dd';
    g.lineWidth = 0.13;
    g.strokeRect(-1.2, -1.1, 2.4, 2.2);
    g.setLineDash([]);
    g.restore();
  },
  signLife(g, w, h, { kind }) {
    if (kind === 'watch') return;
    const [left, right] = [[0.6, h + 0.6, -1], [w - 0.6, h + 0.6, 1]];
    for (const [x, y, way] of { dial: [right], field: [right], board: [left, right] }[kind] ?? [left]) {
      for (const lean of [0.95, 0.5, 0.1]) wheat(g, x, y, { map: 4.1, board: 5 }[kind] ?? 3.3, way * lean);
      rope(g, [[x - 0.45, y - 0.9], [x + 0.45, y - 0.75]], 0.3);
    }
  },
};

const PAPERS = [['#ffd9cf', '#f08a72'], ['#fff0c4', '#f3b445'], ['#d8f8e2', '#62c79a'], ['#d8ecff', '#6fb0ee'], ['#efdcff', '#b387e6'], ['#fff6cf', '#e8c93e'], ['#ffdcec', '#ef86b6'], ['#e6f9d2', '#94ce57']];
const fen = {
  row(g, w, h, { i, mine }) {
    const [light, deep] = mine ? ['#fffdf0', '#ffb52e'] : PAPERS[i % 8];
    g.beginPath();
    g.moveTo(0.6, 0.1);
    g.quadraticCurveTo(w / 2, -0.42, w - 1.1, 0.35);
    g.quadraticCurveTo(w - 0.1, h / 2, w - 1.1, h - 0.35);
    g.quadraticCurveTo(w / 2, h + 0.42, 0.6, h - 0.1);
    g.quadraticCurveTo(-0.5, h / 2, 0.6, 0.1);
    const lit = g.createRadialGradient(w * 0.55, h / 2, 0.2, w * 0.55, h / 2, w * 0.6);
    lit.addColorStop(0, light);
    lit.addColorStop(1, deep);
    glowing(g, mine ? '#ffb52e' : deep, mine ? 1.6 : 0.8, () => {
      g.fillStyle = lit;
      g.fill();
    });
    paint(g, lit);
    inside(g, () => {
      for (let x = 0.9; x < w; x += 0.95) {
        g.beginPath();
        g.ellipse(w / 2, h / 2, Math.abs(x - w / 2), h * 0.62, 0, x < w / 2 ? TAU / 4 : -TAU / 4, x < w / 2 ? TAU * 0.75 : TAU / 4);
        g.lineWidth = 0.1;
        g.strokeStyle = 'rgba(110,50,10,0.3)';
        g.stroke();
      }
    });
    trace(g, [[w - 1.15, 0.2], [w - 0.35, 0.55], [w - 0.35, h - 0.55], [w - 1.15, h - 0.2]]);
    paint(g, '#47201f', 0.18);
  },
  rowLife(g, w, h, { mine }) {
    if (mine) tassel(g, w - 0.7, h - 0.7, 2.6, '#d8301f');
  },
  wreath(g, w, h) {
    const lit = g.createRadialGradient(w / 2, h / 2, 0.5, w / 2, h / 2, 5.4);
    ['#fffbe6', '#ffe7a6', '#f08c2a'].forEach((colour, k) => lit.addColorStop(k / 2, colour));
    plate(g, w, lit, '#b3321d', () => {
      for (let y = 1.2; y < h; y += 1.3) thread(g, [[0, y - 0.2], [w / 2, y + 0.3], [w, y - 0.2]], 'rgba(150,72,10,0.34)', 0.11);
    });
    rope(g, circle(w, 5.45), 0.72);
    round(g, w, 5.75, 7, (k) => {
      const [light, deep] = PAPERS[(k * 3 + 1) % 8];
      glowing(g, deep, 0.9, () => {
        g.beginPath();
        g.ellipse(0, 0, 1.12, 0.86, 0, 0, TAU);
        paint(g, shade(g, -0.9, 0.9, light, deep));
      });
      for (const x of [-0.45, 0, 0.45]) thread(g, [[x, -0.8 + Math.abs(x) * 0.2], [x * 1.5, 0], [x, 0.8 - Math.abs(x) * 0.2]], 'rgba(90,50,20,0.5)', 0.07);
      for (const x of [-1.1, 1.1]) dot(g, x, 0, 0.26, '#5b3a22', 0.08);
    }, 0.52);
  },
  sign(g, w, h, { kind }) {
    const small = kind === 'watch';
    const cap = small ? 0.55 : 0.95;
    const deep = small ? 1 : 2.4;
    if (kind === 'map' || small) thread(g, [[w / 2, -ROOM], [w / 2, 0]], INK, 0.26);
    g.beginPath();
    g.moveTo(deep, 0);
    g.lineTo(w - deep, 0);
    g.bezierCurveTo(w + 1.15, h * 0.08, w + 1.15, h * 0.92, w - deep, h);
    g.lineTo(deep, h);
    g.bezierCurveTo(-1.15, h * 0.92, -1.15, h * 0.08, deep, 0);
    const lit = g.createRadialGradient(w / 2, h * 0.52, 0.5, w / 2, h * 0.52, Math.max(w, h) * 0.66);
    lit.addColorStop(0, '#fffbe6');
    lit.addColorStop(0.5, '#ffe7a6');
    lit.addColorStop(1, '#f08c2a');
    glowing(g, '#ffae38', 2, () => {
      g.fillStyle = lit;
      g.fill();
    });
    paint(g, lit);
    inside(g, () => {
      for (let y = small ? 0.9 : 1.5; y < h; y += small ? 0.95 : 1.6) {
        g.beginPath();
        g.moveTo(-1.2, y - 0.25);
        g.quadraticCurveTo(w / 2, y + 0.55, w + 1.2, y - 0.25);
        g.lineWidth = 0.11;
        g.strokeStyle = 'rgba(150,72,10,0.34)';
        g.stroke();
      }
    });
    for (const y of [-cap * 0.8, h - cap * 0.2]) {
      g.beginPath();
      g.roundRect(deep - 0.35, y, w - deep * 2 + 0.7, cap, 0.3);
      paint(g, '#47201f', 0.18);
      thread(g, [[deep + 0.2, y + cap / 2], [w - deep - 0.2, y + cap / 2]], '#ffc95c', 0.14);
    }
  },
  signLife(g, w, h, { kind }) {
    if (kind === 'watch') return;
    const cords = { map: [0.2, 0.5, 0.8], board: [0.1, 0.5, 0.9] }[kind] ?? [0.24, 0.76];
    for (const x of cords.map((t) => t * w)) tassel(g, x, h + 0.7, 2.2, x === w * 0.5 ? '#2f9f8c' : '#d8301f');
  },
};

/** A slab as it came out of the ground: chipped all round, higher on one side. */
function slab(w, h, dice, rise = 0) {
  const points = [];
  const chips = (n, at) => {
    for (let k = 0; k < n; k++) points.push(at((k + 0.15 + dice() * 0.5) / n, dice() - 0.5));
  };
  chips(Math.max(4, Math.round(w / 2.4)), (t, r) => [t * w, -rise * Math.max(0, Math.sin(t * 5.2 + 0.4)) + r * 0.5]);
  chips(Math.max(2, Math.round(h / 2.6)), (t, r) => [w + r * 0.55, t * h]);
  chips(Math.max(4, Math.round(w / 2.6)), (t, r) => [w - t * w, h + r * 0.45]);
  chips(Math.max(2, Math.round(h / 2.8)), (t, r) => [r * 0.5, h - t * h]);
  return points;
}
const moor = {
  row(g, w, h, { dice, mine }) {
    const shape = slab(w, h, dice);
    trace(g, shape);
    paint(g, mine ? shade(g, 0, h, '#ffe08e', '#ff9a37', '#e85a1a') : shade(g, 0, h, '#85718d', '#54435d', '#3d2f46'));
    inside(g, () => {
      for (let k = 0; k < 26; k++) dot(g, dice() * w, dice() * h, 0.05 + dice() * 0.13, dice() < 0.5 ? 'rgba(255,240,230,0.2)' : 'rgba(20,8,24,0.28)');
      thread(g, [[0, 0.28], [w, 0.28]], 'rgba(255,240,230,0.35)', 0.16);
    });
  },
  rowLife(g, w, h, { dice, mine, i }) {
    if (mine) for (const [x, high, lean] of [[w - 0.4, 1.9, 0.3], [w - 1.5, 1.4, -0.2], [w - 2.4, 0.95, 0.15]]) flame(g, x, 0.25, high, lean);
    else if (i % 3 !== 1) crack(g, [[w - 0.1, h * (0.3 + dice() * 0.3)], [w - 0.75, h * 0.5], [w - 1.2, h * (0.3 + dice() * 0.5)]]);
  },
  wreath(g, w, h, { dice }) {
    plate(g, w, shade(g, 0, h, '#8d7896', '#5d4b67', '#372a40'), '#ffb06a', () => {
      for (let k = 0; k < 60; k++) dot(g, dice() * w, dice() * h, 0.05 + dice() * 0.16, dice() < 0.5 ? 'rgba(255,240,230,0.16)' : 'rgba(20,8,24,0.22)');
    });
    thread(g, circle(w, 5.45), INK, 1.1);
    thread(g, circle(w, 5.45), '#5d4b66', 0.78);
    thread(g, circle(w, 5.32), 'rgba(255,240,230,0.35)', 0.14);
    for (const at of [0.5, 2.3, 4.1, 5.5]) crack(g, [0, 0.1, 0.2, 0.32].map((t, k) => [w / 2 + (5.45 + (k % 2 ? 0.26 : -0.22)) * Math.sin(at + t), w / 2 - (5.45 + (k % 2 ? 0.26 : -0.22)) * Math.cos(at + t)]));
    round(g, w, 5.5, 5, () => {
      for (const lean of [-0.85, 0.85, -0.3, 0.35]) heather(g, lean * 0.7, 0.25, 2.1 + dice() * 0.4, lean, dice);
    }, 1.35);
    for (const [at, high] of [[-0.42, 1.5], [-0.14, 2.3], [0.16, 1.8], [0.42, 1.25]]) flame(g, w / 2 + 5.6 * Math.sin(at), w / 2 - 5.6 * Math.cos(at) + 0.4, high, at * 0.8);
  },
  sign(g, w, h, { dice, kind }) {
    const shape = slab(w, h, dice, kind === 'watch' ? 0 : 1.5);
    trace(g, shape);
    paint(g, kind === 'board' ? shade(g, -1, h, '#fdf1e6', '#f1ddd0', '#d9beb8') : shade(g, -1, h, '#8d7896', '#5d4b67', '#372a40'));
    inside(g, () => {
      for (let k = 0; k < w * h * 0.45; k++) dot(g, dice() * w, dice() * h, 0.05 + dice() * 0.16, dice() < 0.5 ? 'rgba(255,240,230,0.13)' : 'rgba(20,8,24,0.22)');
      trace(g, [[-1, -3], [w * 0.4, -3], [w * 0.16, h * 0.5], [-1, h * 0.72]]);
      g.fillStyle = 'rgba(255,236,226,0.09)';
      g.fill();
      trace(g, [[w + 1, h * 0.3], [w * 0.72, h * 0.75], [w * 0.8, h + 1], [w + 1, h + 1]]);
      g.fillStyle = 'rgba(16,6,22,0.2)';
      g.fill();
    });
  },
  signLife(g, w, h, { dice, kind }) {
    if (kind === 'watch') return;
    crack(g, [[w * 0.98, h * 0.42], [w - 1.1, h * 0.5], [w - 0.7, h * 0.62], [w - 1.5, h * 0.74], [w - 0.9, h * 0.86]]);
    crack(g, [[w - 1.1, h * 0.5], [w - 1.9, h * 0.46]]);
    crack(g, [[w * 0.62, h + 0.1], [w * 0.55, h - 0.7], [w * 0.4, h - 0.45], [w * 0.3, h - 0.85]]);
    for (const [x, high, lean] of [[w - 0.7, 2.3, 0.35], [w - 1.9, 1.7, -0.25], [w - 2.9, 1.15, 0.2]]) flame(g, x, 0.35, high, lean);
    for (let k = 0; k < 6; k++) heather(g, 0.2 + k * 0.42, h + 0.8, 2.5 + dice() * 0.9, -0.55 + k * 0.2, dice);
  },
};

const LANDS = { meadow, harvest, fen, moor };
const KINDS = { watch: 'watch', dial: 'dial', rack: 'rack', 'chart-board': 'map', board: 'board', sheet: 'board', hand: 'hand', field: 'field', about: 'field', keys: 'field' };

/** Puts a board of the land's own stuff behind one sign, and over it whatever moves: flowers, wheat, tassels, embers. */
export function hangSign(sign, land, i = 0) {
  const stuff = LANDS[land] ?? meadow;
  const unit = Math.min(window.innerWidth * 0.01, window.innerHeight * 0.0178);
  const dots = Math.max(16, unit * 1.3 * Math.min(2, window.devicePixelRatio));
  const [w, h] = [sign.offsetWidth / unit, sign.offsetHeight / unit];
  if (!w) return;
  const row = sign.tagName === 'LI';
  const more = { i, kind: KINDS[sign.classList[0]], mine: sign.classList.contains('mine') };
  const sheets = row ? [['backing', stuff.row], ['alive', stuff.rowLife]] : more.kind === 'hand' ? [['backing', stuff.wreath]] : [['backing', stuff.sign], ['alive', stuff.signLife]];
  const layers = sheets.map(([name, draw]) => {
    const canvas = document.createElement('canvas');
    canvas.className = name;
    canvas.width = Math.ceil((w + ROOM * 2) * dots);
    canvas.height = Math.ceil((h + ROOM * 2) * dots);
    const g = canvas.getContext('2d');
    g.dots = dots;
    g.scale(dots, dots);
    g.translate(ROOM, ROOM);
    draw(g, w, h, { ...more, dice: makeDice(i * 7 + 3) });
    return canvas;
  });
  sign.prepend(...layers);
}

export function hangSigns(root, land) {
  root.querySelectorAll('.sign, .order li, .board, .hand').forEach((sign, i) => hangSign(sign, land, i));
}
