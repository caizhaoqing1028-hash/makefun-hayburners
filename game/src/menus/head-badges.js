// The eight heads, drawn flat for buttons and result tables.
const TAU = Math.PI * 2;

function shape(g, points, fill) {
  g.fillStyle = fill;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

function oval(g, x, y, rx, ry, fill, turn = 0) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fill();
}

function face(g, y, light = false) {
  const ink = light ? '#fff6e0' : '#24180e';
  oval(g, -11, y, 5.4, 6, ink);
  oval(g, 11, y, 5.4, 6, ink);
  g.strokeStyle = ink;
  g.lineWidth = 3.4;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, y + 5, 11, 0.45, Math.PI - 0.45);
  g.stroke();
}

const HEADS = {
  sack(g) {
    oval(g, 0, 10, 27, 27, '#cfa873');
    shape(g, [[-9, 32], [9, 32], [13, 42], [-13, 42]], '#b98f58');
    oval(g, 0, -10, 44, 10, '#e8c25a');
    shape(g, [[-23, -12], [-17, -36], [17, -36], [23, -12]], '#f2d275');
    shape(g, [[-23, -13], [-21, -21], [21, -21], [23, -13]], '#e2261c');
    face(g, 9);
  },
  flowerpot(g) {
    for (const [x, y] of [[-20, -24], [0, -33], [20, -24]]) {
      for (let k = 0; k < 6; k++) oval(g, x + Math.cos((k * TAU) / 6) * 9, y + Math.sin((k * TAU) / 6) * 9, 6, 6, '#fff');
      oval(g, x, y, 5, 5, '#ffc51f');
    }
    shape(g, [[-26, -6], [26, -6], [19, 40], [-19, 40]], '#cf6a3c');
    shape(g, [[-31, -14], [31, -14], [31, -1], [-31, -1]], '#e07f4c');
    face(g, 14);
  },
  pumpkin(g) {
    for (const [x, r] of [[-20, 17], [20, 17], [-9, 21], [9, 21], [0, 19]]) oval(g, x, 9, r, 27, x === 0 ? '#ff9a30' : '#f07c12');
    shape(g, [[-5, -16], [-2, -34], [9, -37], [6, -16]], '#5a8f2e');
    face(g, 6);
  },
  bucket(g) {
    g.strokeStyle = '#7f8b98';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, -8, 30, Math.PI, 0);
    g.stroke();
    shape(g, [[-22, -24], [22, -24], [31, 38], [-31, 38]], '#c9d4df');
    shape(g, [[-31, 30], [31, 30], [32, 40], [-32, 40]], '#8b98a6');
    shape(g, [[-24, -14], [24, -14], [25, -6], [-25, -6]], '#2b6fb3');
    face(g, 10);
  },
  turnip(g) {
    for (const t of [-0.6, 0, 0.6]) oval(g, Math.sin(t) * 24, -30, 7, 17, '#5cb531', t);
    oval(g, 0, 8, 31, 26, '#fbf1ea');
    g.fillStyle = '#c04cb0';
    g.beginPath();
    g.ellipse(0, 8, 31, 26, 0, Math.PI + 0.12, -0.12);
    g.fill();
    shape(g, [[-7, 30], [7, 30], [0, 46]], '#fbf1ea');
    face(g, 13);
  },
  beehive(g) {
    [[0, 32, 30], [0, 21, 31], [0, 10, 29], [0, -1, 25], [0, -12, 19], [0, -23, 11]].forEach(([x, y, r], i) => oval(g, x, y, r, 8.5, i % 2 ? '#e8bb4e' : '#cf9c33'));
    oval(g, 0, 31, 7, 6, '#24180e');
    face(g, 6);
  },
  wateringcan(g) {
    g.strokeStyle = '#12b8a0';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(26, 8, 15, -1.5, 1.5);
    g.stroke();
    shape(g, [[-26, 18], [-46, -20], [-38, -23], [-20, 6]], '#0f9a86');
    shape(g, [[-52, -20], [-34, -28], [-31, -21], [-49, -13]], '#e8b04a');
    shape(g, [[-25, -16], [25, -16], [27, 38], [-27, 38]], '#27c4a8');
    oval(g, 0, -16, 25, 8, '#0f9a86');
    face(g, 10);
  },
  corncob(g) {
    oval(g, 0, 2, 22, 38, '#ffd233');
    for (let y = -28; y < 34; y += 9) for (let x = -14; x <= 14; x += 9) oval(g, x, y, 3.6, 3.6, '#f2ac14');
    shape(g, [[-34, 0], [-6, 42], [-26, 40]], '#4f9a35');
    shape(g, [[34, 0], [6, 42], [26, 40]], '#4f9a35');
    face(g, -4);
  },
};

export function drawHead(canvas, driver) {
  const g = canvas.getContext('2d');
  const s = canvas.width;
  g.clearRect(0, 0, s, s);
  g.save();
  g.translate(s / 2, s / 2);
  g.scale(s / 128, s / 128);
  oval(g, 0, 0, 60, 60, driver.paint);
  g.beginPath();
  g.arc(0, 0, 60, 0, TAU);
  g.clip();
  g.scale(1.06, 1.06);
  HEADS[driver.head](g);
  g.restore();
}
