// Everybody in the race from first to last: whose head it is, how many seconds back, and what is in
// the hand. What a rival holds is no secret, so you know what may come before it comes.
import { drawHead } from '../menus/head-badges.js';
import { drawItemIcon } from './item-icons.js';

export class RunningOrder {
  constructor(list, race) {
    this.race = race;
    this.lines = race.karts.map((kart) => {
      const row = document.createElement('li');
      row.className = kart.id === race.hero ? 'mine' : '';
      row.innerHTML = '<canvas width="72" height="72"></canvas><b></b><canvas class="held" width="60" height="60"></canvas>';
      drawHead(row.firstChild, kart.driver);
      list.append(row);
      return { row, gap: row.querySelector('b'), held: row.lastChild, shown: {} };
    });
  }

  draw() {
    for (const kart of this.race.karts) {
      const line = this.lines[kart.id];
      const { shown } = line;
      if (shown.place !== kart.laps.place) line.row.style.setProperty('--at', kart.laps.place - 1);
      shown.place = kart.laps.place;
      const gap = this.#gap(kart.laps);
      if (shown.gap !== gap) line.gap.textContent = gap;
      shown.gap = gap;
      if (shown.item !== kart.item) {
        line.held.classList.toggle('full', kart.item !== null);
        if (kart.item) drawItemIcon(line.held, kart.item);
      }
      shown.item = kart.item;
    }
  }

  /** Seconds behind the leader, taken where the kart is now. */
  #gap({ place, behind, post }) {
    if (post < 1) return '';
    return place === 1 ? 'leads' : `+${behind.toFixed(1)}`;
  }
}
