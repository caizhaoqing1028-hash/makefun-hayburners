// Pictures of the five items for the hand plate, drawn flat to be told apart in a blink.
export const ITEM_NAMES = { roller: 'Roller', bramble: 'Bramble', bees: 'Bees', rain: 'Rain cloud', deck: 'Wide deck' };
const PLATE = { roller: '#ffb01f', bramble: '#ff3d9a', bees: '#ffe11a', rain: '#3aa0ff', deck: '#ff4a26' };

const DRAW = {
  roller(g) {
    g.fillStyle = '#e9bd55';
    disc(g, 0, 4, 56);
    g.strokeStyle = '#7c4f16';
    g.lineWidth = 6;
    g.beginPath();
    for (let a = 0; a < 17; a += 0.2) g.lineTo(Math.cos(a) * (4 + a * 2.7), 4 + Math.sin(a) * (4 + a * 2.7));
    g.stroke();
    g.lineWidth = 7;
    g.beginPath();
    g.arc(0, 4, 56, 0, 7);
    g.stroke();
  },
  bramble(g) {
    g.strokeStyle = '#6a1e55';
    g.lineWidth = 11;
    g.lineCap = 'round';
    for (const [a, b, c, d] of [[-58, 54, -20, -78], [58, 54, 18, -78], [-30, 56, 52, -46], [30, 56, -52, -40]]) {
      g.beginPath();
      g.moveTo(a, b);
      g.quadraticCurveTo(c, d, -a * 0.6, b * 0.2);
      g.stroke();
    }
    g.fillStyle = '#fff';
    for (const [x, y, r] of [[-38, -14, 0.4], [36, -20, 2.6], [0, -40, 1.5], [-14, 14, 3], [22, 20, 0]]) {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.beginPath();
      g.moveTo(-9, 0);
      g.lineTo(0, -26);
      g.lineTo(9, 0);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#c2187a';
    disc(g, -26, 32, 13);
    disc(g, 32, -4, 13);
    disc(g, 6, 44, 13);
  },
  bees(g) {
    for (const [x, y, s] of [[-24, 18, 1], [28, 28, 0.8], [12, -28, 1.05]]) {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.fillStyle = 'rgba(255,255,255,0.95)';
      g.beginPath();
      g.ellipse(-8, -25, 12, 21, -0.4, 0, 7);
      g.ellipse(14, -25, 12, 21, 0.4, 0, 7);
      g.fill();
      g.fillStyle = '#2a1c08';
      g.beginPath();
      g.ellipse(0, 0, 34, 23, 0, 0, 7);
      g.fill();
      g.fillStyle = '#ffc400';
      for (const bx of [-17, 2, 20]) g.fillRect(bx - 5, -19 + Math.abs(bx) * 0.25, 9, 38 - Math.abs(bx) * 0.5);
      g.restore();
    }
  },
  rain(g) {
    g.fillStyle = '#ffffff';
    disc(g, -28, -12, 27);
    disc(g, 8, -26, 35);
    disc(g, 40, -8, 24);
    g.fillRect(-32, -14, 76, 30);
    g.fillStyle = '#0b4f9e';
    for (const [x, y] of [[-32, 34], [-6, 44], [20, 34], [44, 44]]) {
      g.beginPath();
      g.moveTo(x, y - 14);
      g.quadraticCurveTo(x + 13, y + 10, x, y + 14);
      g.quadraticCurveTo(x - 13, y + 10, x, y - 14);
      g.fill();
    }
  },
  deck(g) {
    g.fillStyle = '#fff4d6';
    g.fillRect(-74, -8, 148, 16);
    g.strokeStyle = '#3c4148';
    g.lineWidth = 9;
    for (let x = -62; x <= 62; x += 20.6) {
      g.beginPath();
      g.moveTo(x - 9, -34);
      g.quadraticCurveTo(x + 14, 0, x - 5, 34);
      g.stroke();
    }
    g.fillStyle = '#ffc400';
    disc(g, -76, 0, 17);
    disc(g, 76, 0, 17);
  },
};

function disc(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

export function drawItemIcon(canvas, kind) {
  const g = canvas.getContext('2d');
  const s = canvas.width;
  g.clearRect(0, 0, s, s);
  g.save();
  g.translate(s / 2, s / 2);
  g.scale(s / 220, s / 220);
  if (kind) {
    g.fillStyle = PLATE[kind];
    disc(g, 0, 0, 100);
    g.lineWidth = 9;
    g.strokeStyle = '#fff8e4';
    g.beginPath();
    g.arc(0, 0, 100, 0, 7);
    g.stroke();
    DRAW[kind](g);
  } else emptyHoop(g);
  g.restore();
}

/** Nothing in hand: a bare hoop like those over the road, waiting for what hangs in the next one. */
function emptyHoop(g) {
  g.fillStyle = 'rgba(43,29,16,0.3)';
  disc(g, 0, 0, 84);
  g.lineWidth = 20;
  for (let i = 0; i < 16; i++) {
    g.strokeStyle = i % 2 ? '#fff8e4' : '#e8b84a';
    g.beginPath();
    g.arc(0, 0, 88, (i * Math.PI) / 8, ((i + 1.04) * Math.PI) / 8);
    g.stroke();
  }
}
