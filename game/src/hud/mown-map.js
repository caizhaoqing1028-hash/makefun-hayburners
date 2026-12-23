// The small map is the mow field itself: lanes show as they are cut, by anyone. A gap nobody has
// opened looks like the hedge it hides in.
import { CELL, CELLS } from '../growth/mow-field.js';
import { FIELD } from '../track/track-shape.js';
import { LOOKS } from '../scene/looks.js';

const EVERY = 0.2; // seconds between redraws of the land
const GREEN = { stand: '#22601e', cut: '#faf28a' };
/** The colours of a land seen from above: growth that stands, growth that is cut. */
export const mapColours = (look) => LOOKS[look].map ?? GREEN;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export class MownMap {
  constructor(canvas, race, ghost = null) {
    this.canvas = canvas;
    this.race = race;
    this.ghost = ghost;
    this.g = canvas.getContext('2d');
    this.land = document.createElement('canvas');
    this.land.width = this.land.height = FIELD;
    this.pen = this.land.getContext('2d');
    this.image = this.pen.createImageData(FIELD, FIELD);
    this.wait = 0;
    this.rim = race.track.plan.look === 'moor' ? '#fffae6' : '#2b1d10';
    const { track } = race;
    this.paint = Object.fromEntries(Object.entries(mapColours(track.plan.look)).map(([key, hex]) => [key, rgb(hex)]));
    let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < track.count; i++) {
      x0 = Math.min(x0, track.x[i]);
      x1 = Math.max(x1, track.x[i]);
      z0 = Math.min(z0, track.z[i]);
      z1 = Math.max(z1, track.z[i]);
    }
    const pad = 14;
    this.view = { x: x0 - pad, z: z0 - pad, w: x1 - x0 + pad * 2, h: z1 - z0 + pad * 2 };
    this.kinds = new Uint8Array(FIELD * FIELD); // 0 land, 1 road, 2 gap
    for (let j = 0; j < FIELD; j++) {
      for (let i = 0; i < FIELD; i++) {
        const x = i + 0.5 - FIELD / 2;
        const z = j + 0.5 - FIELD / 2;
        this.kinds[j * FIELD + i] = track.roadEdgeAt(x, z) < 0.6 ? 1 : track.gapAt(x, z) >= 0 ? 2 : 0;
      }
    }
  }

  #paintLand() {
    const { field, helper } = this.race;
    const { stand, cut: mown, ash } = this.paint;
    const px = this.image.data;
    const step = 1 / CELL;
    for (let j = 0; j < FIELD; j++) {
      for (let i = 0; i < FIELD; i++) {
        const o = (j * FIELD + i) * 4;
        const kind = this.kinds[j * FIELD + i];
        if (kind === 0) {
          px[o + 3] = 0;
          continue;
        }
        let cut = 0;
        for (const a of [1, 3]) for (const b of [1, 3]) if (field.grown[(j * step + a) * CELLS + i * step + b] < 40) cut += 0.25;
        if (kind === 2 && cut < 0.3) {
          px[o + 3] = 0;
          continue;
        }
        const burnt = ash && cut > 0.5 && helper.isAsh(i + 0.5 - FIELD / 2, j + 0.5 - FIELD / 2);
        for (let k = 0; k < 3; k++) px[o + k] = burnt ? ash[k] : stand[k] + (mown[k] - stand[k]) * cut;
        px[o + 3] = 255;
      }
    }
    this.pen.putImageData(this.image, 0, 0);
  }

  /** The heath fire, a bright line across the whole map. */
  #drawFire(at) {
    const { g, view, race } = this;
    g.beginPath();
    for (let z = view.z; z <= view.z + view.h; z += 4) g.lineTo(...at(Math.min(view.x + view.w, Math.max(view.x, race.helper.lineAt(z))), z));
    g.lineJoin = 'round';
    for (const [colour, wide] of [['rgba(60,20,10,0.85)', 11], [`rgb(${this.paint.fire})`, 6]]) {
      g.strokeStyle = colour;
      g.lineWidth = wide;
      g.stroke();
    }
  }

  draw(dt) {
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = EVERY;
      this.#paintLand();
    }
    const { g, canvas, view, race } = this;
    const scale = Math.min(canvas.width / view.w, canvas.height / view.h);
    const left = (canvas.width - view.w * scale) / 2;
    const top = (canvas.height - view.h * scale) / 2;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingEnabled = true;
    const land = [this.land, view.x + FIELD / 2, view.z + FIELD / 2, view.w, view.h, left, top, view.w * scale, view.h * scale];
    g.save();
    g.shadowColor = this.rim; // a line round the road that shows on this land's board
    g.shadowBlur = 5;
    g.drawImage(...land);
    g.drawImage(...land);
    g.restore();
    g.drawImage(...land);
    const at = (x, z) => [left + (x - view.x) * scale, top + (z - view.z) * scale];
    const line = race.track.place(0, -race.track.half[0]);
    const end = race.track.place(0, race.track.half[0]);
    g.strokeStyle = '#fff';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(...at(line.x, line.z));
    g.lineTo(...at(end.x, end.z));
    g.stroke();
    if (this.paint.fire) this.#drawFire(at);
    if (this.ghost) {
      const p = this.ghost.at(race.clock);
      g.beginPath();
      g.arc(...at(p.x, p.z), 9, 0, Math.PI * 2);
      g.lineWidth = 5;
      g.strokeStyle = '#cdeeff';
      g.stroke();
    }
    const order = [...race.karts].sort((a, b) => (a.id === race.hero ? 1 : 0) - (b.id === race.hero ? 1 : 0));
    for (const kart of order) {
      const mine = kart.id === race.hero;
      const [x, y] = at(kart.x, kart.z);
      g.beginPath();
      g.arc(x, y, mine ? 11 : 7, 0, Math.PI * 2);
      g.fillStyle = kart.driver.paint;
      g.fill();
      g.lineWidth = mine ? 4 : 2.5;
      g.strokeStyle = mine ? '#fff' : 'rgba(20,24,14,0.85)';
      g.stroke();
    }
  }
}
