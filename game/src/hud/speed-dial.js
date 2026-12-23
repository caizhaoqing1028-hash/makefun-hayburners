// How fast the kart goes. The scale wears the colours of the land: as far as standing growth lets it
// run, as far as a cut lane does, and past both the red that only burning hay reaches.
import { TOP_SPEED, speedThrough } from '../karts/steer-and-drift.js';
import { ROAD_GROWTH } from '../growth/mow-field.js';

const KMH = 3.6;
const FULL = 140;
const [LOW, HIGH] = [Math.PI * 0.9, Math.PI * 2.1];
const angle = (kmh) => LOW + (HIGH - LOW) * Math.min(1, Math.max(0, kmh / FULL));

export class SpeedDial {
  /** `paint` holds the map's colours for growth that stands and growth that is cut, and where need be a hotter one for fire. */
  constructor(root, paint) {
    this.root = root;
    this.g = root.querySelector('.scale').getContext('2d');
    this.number = root.querySelector('b');
    const slow = TOP_SPEED * speedThrough(ROAD_GROWTH) * KMH;
    this.zones = [[0, slow, paint.stand], [slow, TOP_SPEED * KMH, paint.cut], [TOP_SPEED * KMH, FULL, paint.burn ?? '#ff7a1c']];
    this.kmh = 0;
  }

  draw(kart, dt) {
    this.kmh += (Math.abs(kart.speed) * KMH - this.kmh) * Math.min(1, dt * 12);
    const now = Math.round(this.kmh);
    if (now !== this.shown) this.#needle(now);
    this.shown = now;
    const hot = kart.rack.burning > 0;
    if (hot !== this.hot) this.root.classList.toggle('hot', hot);
    this.hot = hot;
  }

  #needle(kmh) {
    const { g } = this;
    const [w, h] = [g.canvas.width, g.canvas.height];
    const [x, y, r] = [w / 2, h * 0.86, w * 0.4];
    g.clearRect(0, 0, w, h);
    const arc = (from, to, colour, wide) => {
      g.beginPath();
      g.arc(x, y, r, angle(from), angle(to));
      g.strokeStyle = colour;
      g.lineWidth = wide;
      g.stroke();
    };
    g.lineCap = 'round';
    arc(0, FULL, '#2b1d10', 46);
    g.lineCap = 'butt';
    for (const [from, to, colour] of this.zones) arc(from + 1, to - 1, colour, 28);
    const a = angle(kmh);
    g.lineCap = 'round';
    for (const [colour, wide] of [['#2b1d10', 26], ['#fff6e0', 12]]) {
      g.beginPath();
      g.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
      g.lineTo(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12);
      g.strokeStyle = colour;
      g.lineWidth = wide;
      g.stroke();
    }
    this.number.textContent = kmh;
  }
}
