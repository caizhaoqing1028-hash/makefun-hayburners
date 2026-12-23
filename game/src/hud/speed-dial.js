// How fast the kart goes, and why: standing growth holds it back but fills the rack, a cut lane lets
// it run, and burning hay takes it past both. The scale wears the colours of the land.
import { TOP_SPEED, speedThrough } from '../karts/steer-and-drift.js';
import { ROAD_GROWTH } from '../growth/mow-field.js';
import { RACK_SIZE } from '../growth/hay-rack.js';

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
    this.why = root.querySelector('span');
    const slow = TOP_SPEED * speedThrough(ROAD_GROWTH) * KMH;
    this.zones = [[0, slow, paint.stand], [slow, TOP_SPEED * KMH, paint.cut], [TOP_SPEED * KMH, FULL, paint.burn ?? '#ff7a1c']];
    this.kmh = 0;
  }

  draw(kart, dt) {
    this.kmh += (Math.abs(kart.speed) * KMH - this.kmh) * Math.min(1, dt * 12);
    const now = Math.round(this.kmh);
    if (now !== this.shown) this.#needle(now);
    this.shown = now;
    const why = this.#reason(kart);
    if (why !== this.told) {
      this.why.textContent = why;
      this.root.classList.toggle('hot', kart.rack.burning > 0);
    }
    this.told = why;
  }

  #reason(kart) {
    if (kart.spin.busy) return 'one loop';
    if (Math.abs(kart.speed) < 1) return 'standing still';
    if (kart.rack.burning > 0) return 'burning hay';
    if (kart.air) return 'in the air';
    if (kart.thick > ROAD_GROWTH * 1.3) return 'wild growth';
    if (kart.mowing > 0.3) return kart.rack.bales < RACK_SIZE ? 'mowing: + hay' : 'rack full: burn it';
    return 'cut lane: fast';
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
