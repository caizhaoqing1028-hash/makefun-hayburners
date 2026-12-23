// One race from the grid to the last kart home, stepped sixty times a second.
// It draws nothing and hears nothing, so the tests run the very same race the player does.
import { gridSpot } from './start-grid.js';
import { FlameStart } from './flame-start.js';
import { startLaps, countLaps, placeKarts, timeBehind } from './lap-counter.js';
import { ShortcutsFound } from './shortcuts-found.js';
import { Pickups } from '../items/pickups.js';
import { Kart } from '../karts/kart.js';
import { useItem, stepItems } from '../items/use-item.js';
import { dropBale } from '../items/dropped-bale.js';
import { RivalMind } from '../rivals/rival-mind.js';
import { MowField } from '../growth/mow-field.js';
import { makeHelper } from '../track/helpers.js';
import { bumpKarts } from '../karts/bump.js';
import { makeDice } from './dice.js';

export const TICK = 1 / 60;
export const COUNTDOWN = 3.6;
const IDLE = { steer: 0, gas: 0, brake: 0, drift: false, use: false, back: false, drop: false };

export class KartRace {
  constructor({ track, drivers, hero = -1, laps, seed = 1, calm = 0 }) {
    this.track = track;
    this.hero = hero; // index of the player's kart, -1 when all eight drive themselves
    this.selfDriven = hero < 0; // true when nobody holds the wheel of the hero's kart
    this.calm = calm; // 0 to 1, how much the rivals hold back
    this.lapsToRun = laps ?? track.plan.laps;
    this.dice = makeDice(seed);
    this.field = new MowField(track);
    this.field.openStart(-44, 1.5);
    this.karts = drivers.map((driver, slot) => new Kart(slot, driver, gridSpot(track, slot)));
    this.flameStart = new FlameStart(this.karts);
    this.minds = this.karts.map((kart) => new RivalMind(kart, this, makeDice(seed * 97 + kart.id * 13 + 5)));
    this.pickups = new Pickups(track, this.dice, drivers.length > 1);
    this.helper = makeHelper(track, makeDice(seed + 41));
    this.shortcuts = new ShortcutsFound(track);
    this.posts = []; // when the first kart came by each of them
    this.things = [];
    this.nextThing = 1;
    this.events = [];
    this.clock = -COUNTDOWN; // the lights go out at zero
    this.ticks = 0;
    for (const kart of this.karts) startLaps(kart, track);
    placeKarts(this.karts);
    for (const kart of this.karts) kart.events.length = 0;
  }

  get over() {
    return this.karts.every((kart) => kart.laps.finished > 0);
  }

  tell(event) {
    this.events.push(event);
  }

  /** An item lands on a kart. It loops once, towards the middle of the road; a shielded kart, or one that is home, shrugs it off. */
  strike(kart, by, from) {
    if (kart.laps.finished > 0) return false;
    const landed = kart.hit(kart.side > 0 ? -1 : 1, by);
    if (landed) {
      kart.hitBy = { item: by, from, at: this.clock };
      this.tell({ kind: 'struck', kart: kart.id, by, from });
    }
    return landed;
  }

  step(stick = IDLE) {
    this.ticks += 1;
    this.clock += TICK;
    this.events.length = 0;
    const racing = this.clock >= 0;
    for (const kart of this.karts) {
      kart.events.length = 0;
      let hands = IDLE;
      const played = kart.id === this.hero && !this.selfDriven && kart.laps.finished === 0;
      if (racing) hands = played ? stick : this.minds[kart.id].decide(TICK);
      this.flameStart.step(kart, played ? stick.drift : this.minds[kart.id].stokes(this.clock), this.clock, TICK);
      if (hands.use && !kart.usedHeld && kart.laps.finished === 0) useItem(kart, hands.back, this);
      kart.usedHeld = hands.use;
      if (hands.drop && !kart.dropHeld && kart.laps.finished === 0) dropBale(kart, this);
      kart.dropHeld = hands.drop;
      kart.step(hands, this.track, this.field, TICK);
    }
    bumpKarts(this.karts);
    if (racing) {
      this.helper?.step(this, TICK);
      this.pickups.step(this.karts, TICK);
      stepItems(this, TICK);
    }
    for (const kart of this.karts) {
      countLaps(kart, this.track, this.clock, this.lapsToRun);
      if (kart.id === this.hero) this.shortcuts.look(kart);
    }
    this.order = placeKarts(this.karts);
    timeBehind(this.order, this.clock, this.posts);
    for (const kart of this.karts) for (const event of kart.events) this.events.push({ ...event, kart: event.kart ?? kart.id });
  }
}
