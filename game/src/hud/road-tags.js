// Words that hang on the thing they are about: the lane that is cut (how much faster it is), the
// growth that still stands (hay), and the kart that leads. The first two show while there is a choice.
import * as THREE from '../../vendor/three.min.js';
import { TOP_SPEED, speedThrough } from '../karts/steer-and-drift.js';
import { ROAD_GROWTH } from '../growth/mow-field.js';
import { mapColours } from './mown-map.js';

const GAIN = Math.round(TOP_SPEED * (1 - speedThrough(ROAD_GROWTH)) * 3.6);
const AHEAD = 3; // metres before the kart, low enough on the screen to leave the hoops in view
const CLEAR = 2.8; // metres to the side of it, so that no word covers the driver
const ROOM = 1.8; // less than this of either is no choice
const APART = 0.175; // of the screen's width, from the middle of one board to the middle of the other
const STAGE = { left: 0.17, right: 0.77, top: 0.2, bottom: 0.72 }; // clear of the signs round the edge

export class RoadTags {
  constructor(root, race) {
    this.race = race;
    const colours = mapColours(race.track.plan.look);
    const hang = (kind, big, small) => {
      const tag = document.createElement('div');
      tag.className = `tag ${kind}`;
      tag.innerHTML = `<b>${big}</b>${small}`;
      root.append(tag);
      return { tag, side: 0, on: false };
    };
    this.cut = hang('cut', `+${GAIN} km/h`, 'cut lane');
    this.stand = hang('stand', '+ hay', 'not cut yet');
    this.lead = hang('lead', '1st', '');
    this.cut.tag.style.setProperty('--land', colours.cut);
    this.stand.tag.style.setProperty('--land', colours.stand);
    this.spot = new THREE.Vector3();
  }

  /** The widest strip of cut and of standing road a little way ahead: where its middle is, or null. */
  #strips(me) {
    const { track, field } = this.race;
    const at = me.laps.along + AHEAD;
    const half = track.place(at).half ?? 6;
    const best = { cut: null, stand: null };
    let run = null;
    const close = (to) => {
      if (!run) return;
      const wide = to - run.from;
      const kind = run.cut ? 'cut' : 'stand';
      if (wide < ROOM || wide <= (best[kind]?.wide ?? 0)) return;
      // The middle of the strip, or as near to it as leaves the kart in view.
      let side = (to + run.from) / 2;
      if (Math.abs(side - me.side) < CLEAR) side = me.side + CLEAR * (to - me.side > me.side - run.from ? 1 : -1);
      best[kind] = { wide, side };
    };
    for (let side = -half + 0.6; side <= half - 0.6; side += 0.5) {
      const p = track.place(at, side);
      const cut = field.isCut(p.x, p.z);
      if (run?.cut === cut) continue;
      close(side);
      run = { cut, from: side };
    }
    close(half - 0.6);
    return best;
  }

  /** Where on the screen this point of the world is, as parts of its width and height, or null out of the clear middle. */
  #seen(x, y, z, camera) {
    const p = this.spot.set(x, y, z).project(camera);
    const [left, top] = [(p.x + 1) / 2, (1 - p.y) / 2];
    return p.z < 1 && left > STAGE.left && left < STAGE.right && top > STAGE.top && top < STAGE.bottom ? { left, top } : null;
  }

  #hang(one, at) {
    if (at) Object.assign(one.tag.style, { left: `${at.left * 100}%`, top: `${at.top * 100}%` });
    this.#show(one, at !== null);
  }

  #show(one, on) {
    if (one.on !== on) one.tag.classList.toggle('on', on);
    one.on = on;
  }

  /** `choosing` is whether the two words about the road are wanted now. */
  draw(camera, dt, choosing) {
    const { race } = this;
    const me = race.karts[race.hero];
    const strips = choosing && !me.spin.busy && !me.air && me.gap < 0 ? this.#strips(me) : null;
    const both = strips?.cut && strips?.stand;
    const [cut, stand] = ['cut', 'stand'].map((kind) => {
      if (!both) return null;
      const one = this[kind];
      one.side = one.on ? one.side + (strips[kind].side - one.side) * (1 - Math.exp(-7 * dt)) : strips[kind].side;
      const p = race.track.place(me.laps.along + AHEAD, one.side);
      return this.#seen(p.x, p.y + 0.35, p.z, camera);
    });
    if (cut && stand) {
      // Two boards side by side, never one over the other.
      const push = Math.max(0, APART - Math.abs(cut.left - stand.left)) / 2;
      const way = cut.left < stand.left ? -1 : 1;
      cut.left += push * way;
      stand.left -= push * way;
    }
    this.#hang(this.cut, cut);
    this.#hang(this.stand, stand);
    const first = race.karts.find((kart) => kart.laps.place === 1);
    const far = Math.hypot(first.x - me.x, first.z - me.z);
    this.#hang(this.lead, first !== me && far < 45 && far > 4 ? this.#seen(first.x, first.y + 1.9, first.z, camera) : null);
  }
}
