// One kart in the race: where it is, what it carries, and the reel that mows in front of it.
import { steerAndDrift } from './steer-and-drift.js';
import { LOOP, SpinOnce } from './spin-once.js';
import { HayRack } from '../growth/hay-rack.js';
import { slideOnWall } from './bump.js';

export const WIDE_DECK = 5.4;

export class Kart {
  constructor(id, driver, spot) {
    this.id = id;
    this.driver = driver;
    this.build = driver.build;
    Object.assign(this, { x: spot.x, y: spot.y, z: spot.z, heading: spot.heading });
    Object.assign(this, { speed: 0, wheel: 0, lean: 0, lift: 0, air: false, airTime: 0, pushX: 0, pushZ: 0, scrape: 0 });
    Object.assign(this, { drift: 0, driftTime: 0, driftHeld: false, thick: 0, kerb: 0, gap: -1, wideDeck: 0, wet: 0, caught: 0, mowing: 0, smoulder: 0 });
    this.rack = new HayRack();
    this.spin = new SpinOnce();
    this.item = null;
    this.events = [];
    this.laps = { done: 0, along: 0, total: 0, times: [], started: 0, place: id + 1, finished: 0, best: 0, post: -1, late: 0, behind: 0 };
  }

  get reelWidth() {
    if (this.wideDeck > 0) return WIDE_DECK;
    return this.build.reel * (this.drift !== 0 ? 1.65 : 1);
  }

  /** Where the body points: the heading, plus the slide of a drift, plus the turn of a hit. */
  get facing() {
    return this.heading - this.lean - (this.spin.turned + this.spin.bite) * this.spin.way;
  }

  step(stick, track, field, dt) {
    if (this.caught > 0) this.caught = Math.max(0, this.caught - dt);
    this.wideDeck = Math.max(0, this.wideDeck - dt);
    this.wet = Math.max(0, this.wet - dt);
    steerAndDrift(this, stick, track, field, dt);
    slideOnWall(this, track, dt);
    this.#mow(field, dt);
  }

  #mow(field, dt) {
    if (this.spin.busy) {
      this.#mowRing(field, dt);
      return;
    }
    if (this.air || Math.abs(this.speed) < 1) {
      this.mowing *= 0.9;
      return;
    }
    const nose = this.heading - this.lean * 0.7;
    const length = 0.7 + Math.abs(this.speed) * dt;
    // Neighbours comb opposite ways, so lanes lie side by side in light and dark stripes.
    const hay = field.cut(this.x + Math.sin(nose) * 1.0, this.z + Math.cos(nose) * 1.0, nose, this.reelWidth, length, this.heading + (this.id % 2) * Math.PI);
    this.mowing = this.mowing * 0.8 + Math.min(1, hay / 0.35) * 0.2; // 0..1, how much is flying out of the reel
    if (this.rack.load(hay)) this.events.push({ kind: 'bale', bales: this.rack.bales });
  }

  /** While the kart loops, the reel swings a little ahead of it and cuts a clean ring. */
  #mowRing(field, dt) {
    const { spin, heading } = this;
    const from = spin.loop(heading);
    const middle = { x: this.x - from.x - Math.cos(heading) * spin.way * LOOP, z: this.z - from.z + Math.sin(heading) * spin.way * LOOP };
    const nose = heading - spin.way * (spin.turned + 0.45);
    // Standing to the outer side of the nose, seen from the middle of the ring.
    const x = middle.x + Math.cos(nose) * spin.way * LOOP;
    const z = middle.z - Math.sin(nose) * spin.way * LOOP;
    const hay = field.cut(x, z, nose, this.reelWidth * 1.15, 0.7 + this.speed * dt, nose);
    this.mowing = this.mowing * 0.6 + Math.min(1, hay / 0.3) * 0.4;
    if (this.rack.load(hay)) this.events.push({ kind: 'bale', bales: this.rack.bales });
  }

  hit(way, by) {
    if (!this.spin.hit(way)) return false;
    this.drift = 0;
    this.driftTime = 0;
    this.rack.burning = 0;
    this.events.push({ kind: 'spin', by });
    return true;
  }
}
