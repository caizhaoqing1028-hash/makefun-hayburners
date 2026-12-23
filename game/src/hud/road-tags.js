// Words that hang on the thing they are about: the lane that is cut (how much faster it is), the
// growth that still stands (hay), the kart that leads, and one that was hit and goes round its loop.
// The first two show while there is a choice.
import * as THREE from '../../vendor/three.min.js';
import { TOP_SPEED, speedThrough } from '../karts/steer-and-drift.js';
import { ROAD_GROWTH } from '../growth/mow-field.js';
import { mapColours } from './mown-map.js';

export const GAIN = Math.round(TOP_SPEED * (1 - speedThrough(ROAD_GROWTH)) * 3.6);
const AHEAD = 2.2; // metres before the kart, low enough on the screen to leave the hoops in view
const CLEAR = 2.8; // metres to the side of it, so that no word covers the driver
const ROOM = 1.8; // less than this of either is no choice
const APART = 0.175; // of the screen's width, from the middle of one board to the middle of the other
const STAGE = { left: 0.17, right: 0.77, top: 0.2, bottom: 0.72 }; // clear of the signs round the edge
const BOARD = { wide: 0.085, high: 0.14 }; // half its width, and its height with the pointer
const EDGE = { left: 0.22, right: 0.91, bottom: 0.68 }; // a board about the road may point a little further out than it hangs

export class RoadTags {
  constructor(root, race) {
    this.race = race;
    const colours = mapColours(race.track.plan.look);
    const hang = (kind, big, small) => {
      const tag = document.createElement('div');
      tag.className = `tag ${kind}`;
      tag.innerHTML = `<b>${big}</b>${small}`;
      root.append(tag);
      return { tag, side: 0, shift: 0, on: false };
    };
    this.cut = hang('cut', `+${GAIN} km/h`, 'cut lane');
    this.stand = hang('stand', '+ hay', 'not cut yet');
    this.lead = hang('lead', '1st', '');
    this.hit = hang('hit', 'one loop', '');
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
    const at = this.#project(x, y, z, camera);
    const right = at?.top > 0.49 ? 0.95 : STAGE.right; // below the map there is room as far as the edge
    return at && at.left > STAGE.left && at.left < right && at.top > STAGE.top && at.top < STAGE.bottom ? at : null;
  }

  #project(x, y, z, camera) {
    const p = this.spot.set(x, y, z).project(camera);
    return p.z < 1 ? { left: (p.x + 1) / 2, top: (1 - p.y) / 2 } : null;
  }

  /** How far to slide a board so that it hides no kart: the shortest way, outward first. */
  #slide(at, me, camera) {
    const tall = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const karts = [];
    for (const kart of this.race.karts) {
      if (kart === me) continue;
      const far = camera.position.distanceTo(this.spot.set(kart.x, kart.y, kart.z));
      const p = far < 24 ? this.#project(kart.x, kart.y + 0.7, kart.z, camera) : null;
      if (p) karts.push({ ...p, wide: 1.2 / (far * tall * camera.aspect), high: 0.8 / (far * tall) });
    }
    const hides = (left) => karts.some((k) => Math.abs(k.left - left) < k.wide + BOARD.wide && k.top + k.high > at.top - BOARD.high && k.top - k.high < at.top);
    const out = at.left < 0.5 ? -1 : 1;
    for (let d = 0; d < 0.3; d += 0.02) {
      for (const way of [out, -out]) {
        const left = at.left + d * way;
        if (left >= EDGE.left && left <= EDGE.right && Math.abs(left - 0.5) > 0.14 && !hides(left)) return d * way;
      }
    }
    return 0;
  }

  /** The same for a strip of the road, which often runs out under the signs at the sides. */
  #onRoad(side, me, camera) {
    const p = this.race.track.place(me.laps.along + AHEAD, side);
    const at = this.#project(p.x, p.y + 0.15, p.z, camera);
    if (!at || at.left < 0.06 || at.left > 0.94 || at.top < STAGE.top || at.top > 0.86) return null;
    return { left: Math.min(EDGE.right, Math.max(EDGE.left, at.left)), top: Math.min(EDGE.bottom, at.top) };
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
      const soft = one.on ? 1 - Math.exp(-7 * dt) : 1;
      one.side += (strips[kind].side - one.side) * soft;
      const at = this.#onRoad(one.side, me, camera);
      if (!at) return null;
      one.shift += (this.#slide(at, me, camera) - one.shift) * soft;
      at.left += one.shift;
      return at;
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
    const over = (kart, near) => {
      const far = kart && kart !== me ? Math.hypot(kart.x - me.x, kart.z - me.z) : Infinity;
      return far > near && far < 45 ? this.#seen(kart.x, kart.y + 1.9, kart.z, camera) : null;
    };
    const looping = race.karts.filter((kart) => kart.spin.busy).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    this.#hang(this.hit, over(looping, 2.5));
    const first = race.karts.find((kart) => kart.laps.place === 1);
    this.#hang(this.lead, first === looping ? null : over(first, 4));
  }
}
