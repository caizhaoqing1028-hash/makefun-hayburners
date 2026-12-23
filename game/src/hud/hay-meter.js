// Three bales beside the item plate: how many are on the rack, how much of the next one has been mown,
// and a glow while they burn. It is the same pile the kart carries, for when the kart hides its own.
import { RACK_SIZE } from '../growth/hay-rack.js';

const BALE = { wide: 104, high: 62 };
const SPOTS = [[8, 88], [118, 88], [63, 20]]; // two below, one on top, as on the rack
const INK = '#2b1d10';

export class HayMeter {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.shown = '';
  }

  /** `lit` is how many of the bales would burn if the drift were let go now. */
  draw({ bales, loose, burning }, clock = 0, lit = 0) {
    const part = bales < RACK_SIZE ? Math.floor(loose * 14) / 14 : 0;
    const now = `${bales} ${part} ${lit} ${burning > 0 ? Math.floor(clock * 20) : ''}`;
    if (now === this.shown) return;
    this.shown = now;
    this.canvas.classList.toggle('burning', burning > 0);
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    SPOTS.forEach((spot, i) => this.#bale(spot, i < bales ? 1 : i === bales ? part : 0, i < bales && i >= bales - lit));
    if (burning > 0) this.#blaze(clock);
  }

  /** Tongues of fire over the whole pile, a new shape twenty times a second. */
  #blaze(clock) {
    const { g } = this;
    for (const [size, colour] of [[1, '#ff5a12'], [0.68, '#ffa52a'], [0.36, '#fff2a8']]) {
      g.fillStyle = colour;
      for (let k = 0; k < 7; k++) {
        const x = 24 + k * 30;
        const high = (74 + 46 * Math.sin(k * 2.3 + Math.floor(clock * 20) * 1.9)) * size * (k % 6 ? 1.2 : 0.75);
        const wide = 25 * size;
        const lean = 12 * Math.sin(k + clock * 17);
        g.beginPath();
        g.moveTo(x, 156);
        g.bezierCurveTo(x - wide * 1.5, 156 - high * 0.3, x - wide * 0.4, 156 - high * 0.55, x + lean, 156 - high);
        g.bezierCurveTo(x + wide * 0.4, 156 - high * 0.6, x + wide * 1.5, 156 - high * 0.3, x, 156);
        g.fill();
      }
    }
  }

  #bale([x, y], full, hot) {
    const { g } = this;
    const { wide, high } = BALE;
    const box = () => {
      g.beginPath();
      g.roundRect(x, y, wide, high, 13);
    };
    g.save();
    box();
    g.fillStyle = 'rgba(43, 29, 16, 0.34)';
    g.fill();
    g.clip();
    if (full > 0) {
      g.fillStyle = hot ? '#ff8420' : full === 1 ? '#ffc93c' : '#d9b45c';
      g.fillRect(x, y + high * (1 - full), wide, high * full);
      g.strokeStyle = 'rgba(148, 92, 18, 0.55)';
      g.lineWidth = 4;
      for (let k = 0; k < 4; k++) {
        const line = y + 10 + k * 14;
        if (line < y + high * (1 - full)) continue;
        g.beginPath();
        g.moveTo(x + 6 + (k % 2) * 14, line);
        g.lineTo(x + wide - 10 - (k % 2) * 8, line + 3);
        g.stroke();
      }
    }
    if (full === 1) {
      g.fillStyle = '#c8321d';
      g.fillRect(x + wide * 0.24, y, 9, high);
      g.fillRect(x + wide * 0.68, y, 9, high);
    }
    g.restore();
    box();
    g.lineWidth = full === 1 ? 9 : 6;
    g.strokeStyle = full === 1 ? INK : 'rgba(255, 246, 224, 0.75)';
    g.stroke();
    if (!hot) return;
    g.lineWidth = 4;
    g.strokeStyle = '#fff2a8';
    g.stroke();
  }
}
