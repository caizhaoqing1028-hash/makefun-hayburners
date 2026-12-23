// Cinder Moor's heath fire: one line of flame across the whole map, walking from the sunset side to
// the last straight as fast as the race goes. It eats what grows and leaves bare ash behind,
// and whoever drives through it has every bale on the rack lit at once.
import { CELL, CELLS } from '../growth/mow-field.js';
import { RACK_SIZE } from '../growth/hay-rack.js';
import { FIELD } from './track-shape.js';

const PACE = [0.7, 5]; // metres a second, slowest and quickest
const ROWS = 80; // rows of the field eaten in one tick; the whole line is done four times a second
const AGAIN = 1.5; // seconds before the same kart can be lit again
const REACH = 0.5; // metres either side of the line that count as in the flames
const COMING_UP = [30, 60, 90, 120]; // metres ahead at which a driver looks for the fire

/** The line is not straight: how far it bends, how often and where. The shaders read the same list. */
export const WAVES = [[5.2, 0.043, 0.6], [2.6, 0.117, 2.1], [1.1, 0.29, 4]];
const bulge = (z) => WAVES.reduce((sum, [far, often, shift]) => sum + far * Math.sin(z * often + shift), 0);

export class MoorFire {
  constructor(track, plan) {
    this.kind = 'moorfire';
    this.blocks = [];
    this.track = track;
    this.from = plan.from;
    // When the first kart comes round the last bend the fire stands across the road in front of it.
    const last = track.place(-plan.home);
    this.to = last.x - bulge(last.z);
    this.wholeWay = track.length * track.plan.laps - plan.home;
    this.front = this.from;
    this.row = 0;
    this.eaten = new Int16Array(CELLS); // first cell of each row that may still stand
    this.sides = new Map(); // which side of the line each kart was on, and when it was last lit
  }

  /** Where the line crosses this z. Everything west of it is ash. */
  lineAt(z) {
    return this.front + bulge(z);
  }

  isAsh(x, z) {
    return x < this.lineAt(z);
  }

  /** How much more than usual hay is worth here: the last chance to fill the rack before the fire lights it. */
  worth(along) {
    const ash = (far) => {
      const p = this.track.place(along + far);
      return this.isAsh(p.x, p.z);
    };
    return !ash(4) && COMING_UP.some(ash) ? 2.4 : 1;
  }

  step(race, dt) {
    const lead = Math.max(0, ...race.karts.map((kart) => kart.laps.total));
    const want = this.from + (this.to - this.from) * (lead / this.wholeWay);
    this.front += Math.min(PACE[1] * dt, Math.max(PACE[0] * dt, want - this.front));
    this.#eat(race.field);
    for (const kart of race.karts) this.#meet(kart, race);
  }

  /** Burns the next few rows of the field up to the line. */
  #eat(field) {
    const top = this.row;
    const end = Math.min(CELLS, top + ROWS);
    this.row = end === CELLS ? 0 : end;
    let first = CELLS;
    let last = 0;
    for (let j = top; j < end; j++) {
      const z = (j + 0.5) * CELL - FIELD / 2;
      const upTo = Math.min(CELLS, Math.max(0, Math.floor((this.lineAt(z) + FIELD / 2) / CELL)));
      if (upTo <= this.eaten[j]) continue;
      first = Math.min(first, this.eaten[j]);
      last = Math.max(last, upTo);
      field.grown.fill(0, j * CELLS + this.eaten[j], j * CELLS + upTo);
      field.strewn.fill(0, j * CELLS + this.eaten[j], j * CELLS + upTo);
      this.eaten[j] = upTo;
    }
    if (last > first) field.dirty.push({ i0: first, j0: top, w: last - first, h: end - top });
  }

  #meet(kart, race) {
    const ahead = kart.x - this.lineAt(kart.z);
    if (Math.abs(ahead) < REACH) return;
    const seen = this.sides.get(kart.id);
    const heather = ahead > 0;
    if (!seen) {
      this.sides.set(kart.id, { heather, at: -9 });
      return;
    }
    if (seen.heather === heather) return;
    seen.heather = heather;
    if (race.clock - seen.at < AGAIN || kart.spin.busy) return;
    seen.at = race.clock;
    const bales = kart.rack.burn(RACK_SIZE);
    kart.events.push(bales > 0 ? { kind: 'burn', bales, fire: true } : { kind: 'singe' });
  }
}
