// What stays on screen while driving: lap and place in big letters, and round the edge the signs of
// the land you race through: who runs where, how fast, the hay to burn or drop, the map.
import { MownMap, mapColours } from './mown-map.js';
import { drawItemIcon } from './item-icons.js';
import { HayMeter } from './hay-meter.js';
import { RunningOrder } from './running-order.js';
import { SpeedDial } from './speed-dial.js';
import { driftStep } from '../growth/hay-rack.js';
import { RoadTags, GAIN } from './road-tags.js';
import { hangSigns } from './land-signs.js';

const STRUCK_BY = { roller: 'Rolled over by', bees: 'Stung by', bramble: 'Tangled by' };
const ENDINGS = ['th', 'st', 'nd', 'rd'];
const RULE = 'What you cut\nstays cut!';
const placesWon = (from, to) => `Shortcut: ${from}${ordinal(from)} to ${to}${ordinal(to)}!`;
const HINTS = [-1.05, 6]; // the keys are shown from the moment the camera is behind the kart
export const ordinal = (n) => ENDINGS[n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th';
export const clockText = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

export class RaceHud {
  /** `ghost` is the time trial to beat, or null; `known` are the shortcuts found on another day. */
  constructor(root, race, ghost = null, known = []) {
    this.race = race;
    this.ghost = ghost;
    this.alone = race.karts.length === 1;
    this.root = root;
    const { plan } = race.track;
    document.body.dataset.land = plan.look; // every land paints its signs its own way
    root.innerHTML = `
      <div class="lap"><small>LAP</small><b></b><i></i></div>
      <div class="watch sign"><b></b></div>
      <ol class="order"></ol>
      <div class="chart-board sign"><b>${plan.name}</b><canvas class="map" width="440" height="400"></canvas><p>${plan.gaps.map(() => '<i>?</i>').join('')}<span>shortcuts</span></p></div>
      <div class="place"><b></b><i></i></div>
      <div class="dial sign"><canvas class="scale" width="260" height="190"></canvas><b></b><span>km/h</span></div>
      <div class="rack sign"><canvas class="hay" width="230" height="158"></canvas><p class="burn"></p><p><kbd>Q</kbd>drop it</p></div>
      <div class="hand"><canvas width="220" height="220"></canvas><kbd>E</kbd></div>
      <div class="call"></div>
      <div class="keys sign"><span><kbd>W</kbd> drive</span><span>hold <kbd>Space</kbd> in a bend: drift and mow wide</span><span><kbd>A</kbd><kbd>D</kbd> steer</span><span>let go: burn hay for a boost</span></div>`;
    this.lap = root.querySelector('.lap b');
    this.laps = root.querySelector('.lap i');
    this.place = root.querySelector('.place');
    this.placeNumber = this.place.querySelector('b');
    this.placeEnding = this.place.querySelector('i');
    this.hand = root.querySelector('.hand');
    this.icon = this.hand.querySelector('canvas');
    this.call = root.querySelector('.call');
    this.board = root.querySelector('.chart-board');
    this.keys = root.querySelector('.keys');
    this.hay = new HayMeter(root.querySelector('.hay'));
    this.dial = new SpeedDial(root.querySelector('.dial'), mapColours(plan.look));
    this.order = this.alone ? null : new RunningOrder(root.querySelector('.order'), race);
    this.tags = this.alone ? null : new RoadTags(root, race);
    this.burn = root.querySelector('.burn');
    this.watch = root.querySelector('.watch b');
    this.watch.parentNode.hidden = this.alone; // a time trial wears its clock in big letters
    this.ways = [...root.querySelectorAll('.chart-board i')];
    known.forEach((on, i) => on && this.#open(i));
    hangSigns(root, plan.look);
    this.map = new MownMap(root.querySelector('.map'), race, ghost);
    this.place.classList.toggle('clock', this.alone);
    this.shown = {};
    this.calling = 0;
  }

  #set(key, value, apply) {
    if (this.shown[key] === value) return;
    this.shown[key] = value;
    apply(value);
  }

  /** A shortcut that has been found: its question mark turns into an open gate. */
  #open(gap) {
    this.ways[gap].textContent = '';
    this.ways[gap].className = 'open';
  }

  say(text, seconds = 1.6, tone = '', more = '') {
    this.call.textContent = text;
    if (more) this.call.append(Object.assign(document.createElement('small'), { textContent: more }));
    this.call.className = `call show ${tone}`;
    this.#fit();
    this.call.classList.add('pop');
    this.calling = seconds;
  }

  /** A long line shrinks until it sits between the lap counter and the map. */
  #fit() {
    const { call, board } = this;
    call.style.fontSize = '';
    const line = document.createRange();
    line.selectNode(call.firstChild);
    const { left, width } = call.getBoundingClientRect();
    const room = 1.88 * (board.getBoundingClientRect().left - left - width / 2);
    const wide = line.getBoundingClientRect().width;
    if (room > 0 && wide > room) call.style.fontSize = `${(parseFloat(getComputedStyle(call).fontSize) * room) / wide}px`;
  }

  hear(event) {
    const { race } = this;
    if (event.kind === 'struck' && event.from === race.hero && event.kart !== race.hero) this.say(`Got ${race.karts[event.kart].driver.name}!`, 1.6, 'got rule', 'one hit, one loop, no more');
    if (event.kind === 'stumble' && event.from === race.hero && event.kart !== race.hero) this.say(`${race.karts[event.kart].driver.name} hit your bale!`, 1.3, 'got');
    if (event.kart !== race.hero) return;
    if (event.kind === 'stumble') this.say(event.from === race.hero ? 'Your own bale!' : `${race.karts[event.from].driver.name}'s bale!`, 1.3, 'ouch');
    if (event.kind === 'fed' && !(this.calling > 0 && this.call.classList.contains('law'))) this.say('Burnt a bale!', 1.1, 'got'); // small news waits for the rule
    if (event.kind === 'burn' && event.fire) this.say('Through the fire!', 1.8, 'fire', event.bales === 1 ? 'your bale is lit' : `all ${event.bales} bales lit at once`);
    if (event.kind === 'singe' && !this.singed) {
      this.singed = true;
      this.say('Through the fire!', 1.8, 'fire', 'but no bale on the rack to light');
    }
    if (event.kind === 'struck') {
      const thrower = race.karts[event.from];
      this.say(thrower && thrower.id !== race.hero ? `${STRUCK_BY[event.by] ?? 'Hit by'} ${thrower.driver.name}!` : `Your own ${event.by}!`, 1.6, 'ouch rule', this.#afterAHit(race.karts[race.hero]));
    }
    if (event.kind === 'cough' && event.early) this.say('Too early!', 1.1, 'ouch');
    else if (event.kind === 'cough' && !this.empty) {
      this.empty = true;
      this.say('No hay left: mow some', 2, 'tip');
    }
    if (event.kind === 'lap') this.#lap(event.lap);
    if (event.kind === 'found') {
      this.#open(event.gap);
      this.#found(race.track.gaps[event.gap]);
    }
  }

  /** Said once a race: a hit is one loop, no more, and growth that stood in the way is hay on your rack. */
  #afterAHit(kart) {
    if (this.looped) return '';
    this.looped = true;
    const ring = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [kart.x + 2.6 * Math.sin(i * 0.785), kart.z + 2.6 * Math.cos(i * 0.785)]);
    const standing = ring.filter(([x, z]) => !this.race.field.isCut(x, z)).length;
    return standing > 4 ? 'one loop, and the hay is yours' : 'one loop, then nothing can touch you';
  }

  #lap(lap) {
    const name = lap === this.race.lapsToRun ? 'Last lap' : `Lap ${lap}`;
    if (!this.ghost) {
      this.say(name);
      return;
    }
    const lead = this.ghost.lead(lap - 1, this.race.clock);
    this.say(name, 2.4, lead > 0 ? 'got' : 'ouch', `${Math.abs(lead).toFixed(2)} s ${lead > 0 ? 'ahead of' : 'behind'} your ghost`);
  }

  /** How much of a shortcut has been cut already, 0 to 1. */
  #mown(gap) {
    return gap.samples.filter((p) => this.race.field.isCut(p[0], p[1])).length / gap.samples.length;
  }

  /** Whoever comes first pays for the shortcut and opens it to all the others. */
  #found(gap) {
    const news = this.alone ? 'cut it once and it stays open' : this.#mown(gap) < 0.5 ? 'first through mows it open for everybody' : 'somebody has mown it open';
    this.say('Shortcut found!', 2.4, 'find', `${gap.name}: ${news}`);
  }

  /** Out of a shortcut and back on the road: the places it won, if it won any. */
  #wayOut(kart) {
    if (this.alone) return;
    if (kart.gap >= 0) {
      const gap = this.race.track.gaps[kart.gap];
      this.way ??= { gap, place: kart.laps.place, cut: this.#mown(gap) < 0.5 };
      return;
    }
    if (!this.way || kart.spin.busy) return;
    const { gap, place, cut } = this.way;
    this.way = null;
    const now = kart.laps.place;
    const worth = `${gap.name}${cut ? ' is open: it' : ''} saves ${gap.saves.toFixed(1)} s`;
    if (now < place) this.say(placesWon(place, now), 2.4, 'find rule', worth);
    else if (cut) this.say('Shortcut open!', 2.4, 'find rule', worth);
    this.wayFrom = now < place ? place : 0;
  }

  /** The field sorts itself out in the moment after a shortcut, and the headline counts along with it. */
  #countAlong(kart) {
    if (!this.wayFrom || !this.call.matches('.find.rule')) return;
    const news = placesWon(this.wayFrom, kart.laps.place);
    if (kart.laps.place < this.wayFrom && this.call.firstChild.data !== news) this.call.firstChild.data = news;
  }

  /** The one rule of the game. Said on the first lap while you cut a line of your own, three times at the most;
   *  and on the last lap, twice at the most, with cut ground under you or right beside: best of all your own. */
  #ownLine(kart, dt) {
    if (this.alone) return;
    const { race } = this;
    const { done, along } = kart.laps;
    const last = done === race.lapsToRun - 1;
    this.mine ??= new Map(); // every metre of road you have cut, and on which lap
    const spot = (side) => [kart.x - Math.cos(kart.heading) * side, kart.z + Math.sin(kart.heading) * side];
    const metre = ([x, z]) => `${Math.round(x)} ${Math.round(z)}`;
    if (kart.mowing > 0.3 && kart.gap < 0 && !last) this.mine.set(metre(spot(0)), done + 1);
    const cut = last ? [0, 1, -1, 2, -2, 3, -3].map(spot).filter((at) => race.field.isCut(...at)) : [];
    const lane = cut.map((at) => this.mine.get(metre(at))).find((lap) => lap);
    const now = last ? cut.length : done === 0 && kart.drift && kart.mowing > 0.3;
    this.earned = now ? (this.earned ?? 0) + dt : Math.max(0, (this.earned ?? 0) - dt);
    const turns = last ? 1 + (along > race.track.length * 0.6) : 3;
    this.told = this.told?.lap === done ? this.told : { lap: done, times: 0, at: -9 };
    if (!now || this.earned < (last ? 0.35 : 0.6) || this.calling > 0 || this.told.times >= turns || race.clock - this.told.at < 7) return;
    this.told.times += 1;
    this.told.at = race.clock;
    const water = race.track.plan.helper.kind === 'sprinklers';
    this.say(RULE, 3, 'law', lane ? `your lane from lap ${lane}: +${GAIN} km/h` : last ? `every cut lane is ${GAIN} km/h faster` : water ? 'until water brings it back' : `next lap this lane is ${GAIN} km/h faster`);
  }

  /** When the moor's fire first stands across the road ahead, and when it waits before the line on the last lap: what it is good for. */
  #fireAhead(kart) {
    const { helper, track, lapsToRun } = this.race;
    const { along, done } = kart.laps;
    if (this.calling > 0 || helper?.kind !== 'moorfire' || helper.worth(along) === 1) return;
    if (along > track.length * 0.95) return; // the lap call is about to speak
    const last = done === lapsToRun - 1 && along > track.length * 0.87;
    if (last ? this.lastFire : this.firstFire) return;
    this.firstFire = true;
    this.lastFire = last;
    this.say(last ? 'One last fire!' : 'Fire ahead!', 2.4, 'fire rule', 'all the hay you mowed, one big boost');
  }

  draw(dt) {
    const { race } = this;
    const kart = race.karts[race.hero];
    if (race.clock < 0) {
      const n = Math.ceil(-race.clock);
      if (n <= 3) this.#set('count', n, () => this.say(String(n), 0.9, 'count', [, '', 'hold Space, let go on Mow!', 'mow your own line, burn the hay'][n]));
    } else if (race.clock < 1) this.#set('count', 0, () => this.say('Mow!', 1, 'count'));
    this.#set('keys', race.clock > HINTS[0] && race.clock < HINTS[1] && this.scene?.chase.stand !== 'behind', (on) => this.keys.classList.toggle('show', on));
    this.#set('watch', clockText(kart.laps.finished || Math.max(0, race.clock)).slice(0, -1), (v) => { this.watch.textContent = v; });
    this.#set('lap', Math.min(kart.laps.done + 1, race.lapsToRun), (v) => {
      this.lap.textContent = v;
      this.laps.textContent = `/${race.lapsToRun}`;
    });
    if (this.alone) this.#set('clock', clockText(kart.laps.finished || Math.max(0, race.clock)).slice(0, -1), (v) => { this.placeNumber.textContent = v; });
    else this.#set('place', kart.laps.place, (v) => {
      this.placeNumber.textContent = v;
      this.placeEnding.textContent = ordinal(v);
      this.place.classList.remove('bump');
      void this.place.offsetWidth;
      this.place.classList.add('bump');
      this.place.classList.toggle('first', v === 1);
    });
    this.#set('item', kart.item, (v) => {
      this.hand.classList.toggle('full', v !== null);
      drawItemIcon(this.icon, v);
    });
    // In a drift the bales light up one by one: that many burn when the key is let go.
    const lit = kart.drift ? Math.min(driftStep(kart.driftTime), kart.rack.bales) : 0;
    this.hay.draw(kart.rack, race.clock, lit);
    this.#set('lit', lit, (n) => {
      this.burn.innerHTML = n ? `<b>let go: burn ${n}!</b>` : '<kbd>Space</kbd>burn it';
    });
    this.dial.draw(kart, dt);
    this.order?.draw();
    // Facing back along the road for more than a moment.
    const way = race.track.place(kart.laps.along).heading - kart.heading;
    this.backwards = Math.cos(way) < -0.35 && kart.speed > 3 && !kart.spin.busy ? (this.backwards ?? 0) + dt : 0;
    if (this.backwards > 1 && this.calling <= 0) this.say('Turn round', 0.8);
    this.#wayOut(kart);
    this.#ownLine(kart, dt);
    this.#fireAhead(kart);
    this.map.draw(dt);
    // Shown all through the first lap, and again when it counts most: on the way home. Never while a
    // headline says the same in its own words.
    const { done, along } = kart.laps;
    const choosing = done === 0 ? race.clock > 4 : done === race.lapsToRun - 1 && along > race.track.length * 0.6;
    if (this.scene) this.tags?.draw(this.scene.camera, dt, choosing && !this.call.matches('.rule, .law'));
    this.#set('waiting', race.clock < 0, (on) => this.root.classList.toggle('waiting', on));
    this.#countAlong(kart);
    if (this.calling > 0) {
      this.calling -= dt;
      if (this.calling <= 0) this.call.className = 'call';
    }
  }

  close() {
    this.root.innerHTML = '';
  }
}
