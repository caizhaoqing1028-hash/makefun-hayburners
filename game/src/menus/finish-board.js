// After the line: from which place to which and by how much, then times, shortcuts found and what everyone else did.
import { clockText, ordinal } from '../hud/race-hud.js';
import { drawHead } from './head-badges.js';
import { hangSigns } from '../hud/land-signs.js';
import { drawLapChart } from './lap-chart.js';
import { POINTS } from '../race/field-cup.js';

/** Names the shortcuts already found and gives the clue to the rest: what grows in the gaps and nowhere else. */
function waysFound(gaps, found, clue = 'violet flowers') {
  const names = gaps.filter((_, i) => found[i]).map((gap) => gap.name);
  const left = gaps.length - names.length;
  if (!names.length) return `No shortcut found yet: look by the ${clue}`;
  return `<b>${names.length} shortcut${names.length > 1 ? 's' : ''} found</b><span>${names.join(' and ')}${left ? `<i>${left} more by the ${clue}</i>` : ''}</span>`;
}

const TO = '<svg viewBox="0 0 24 28"><path d="M4 4l16 10-16 10z"/></svg>';
const big = (place) => `${place}<i>${ordinal(place)}</i>`;

export class FinishBoard {
  constructor(root) {
    this.root = root;
  }

  /** `cup` is the running cup, or null for a single race; `ghost` is the time trial that was there to beat, or null. */
  open(race, { news, found, cup, ghost, onAgain, onNext, onLeave }) {
    this.race = race;
    this.cup = cup;
    const alone = race.karts.length === 1;
    const me = race.karts[race.hero];
    const { place, finished, times, best } = me.laps;
    const from = race.hero + 1;
    const lead = ghost ? ghost.time - finished : 0;
    const won = alone ? !ghost || lead > 0 : place === 1;
    const trial = `<b>${clockText(finished)}</b><span>${!ghost ? 'A ghost to beat' : won ? 'Faster than your ghost' : 'Your ghost was faster'}</span>`;
    this.root.innerHTML = `
      <header class="result ${won ? 'won' : ''} ${alone ? 'trial' : ''}">${alone ? trial : `<p>${from === place ? '' : `<b class="from">${big(from)}</b>${TO}`}<b>${big(place)}</b></p><span>${won ? 'first over the line' : place <= 3 ? 'on the hay' : 'home in one piece'}</span>`}</header>
      <section class="board">
        <dl>
          ${alone ? '' : `<div><dt>Race</dt><dd>${clockText(finished)}${news.race ? '<em>best yet</em>' : ''}</dd></div>`}
          <div><dt>Best lap</dt><dd>${clockText(best)}${news.lap ? '<em>best yet</em>' : ''}</dd></div>
          ${ghost ? `<div><dt>${won ? 'Ahead by' : 'Behind by'}</dt><dd>${Math.abs(lead).toFixed(2)} s</dd></div>` : ''}
        </dl>
        ${alone ? '' : '<div class="course"><div></div><ol class="table"></ol></div>'}
        <ul class="laps ${alone ? '' : 'under'}">${alone ? '' : '<li>Grid</li>'}${times.map((t, i) => `<li class="${t === best ? 'best' : ''}">${alone ? `Lap ${i + 1}` : ''}<b>${clockText(t)}</b></li>`).join('')}</ul>
        <p class="ways">${waysFound(race.track.gaps, found, race.track.plan.clue)}</p>
        <div class="go">${cup ? `<button class="next">${cup.last ? 'See the cup' : 'Next field'}</button>` : '<button class="again">Race again</button>'}<button class="leave">Leave</button></div>
      </section>`;
    this.land = race.track.plan.look;
    hangSigns(this.root, this.land);
    this.root.onclick = (e) => {
      const button = e.target.closest('button');
      if (button?.classList.contains('again')) onAgain();
      if (button?.classList.contains('next')) onNext();
      if (button?.classList.contains('leave')) onLeave();
    };
    this.enter = cup ? onNext : onAgain;
    this.wait = 0;
    this.update(1);
  }

  /** The rest of the field is still coming home; keep the table current. */
  update(dt) {
    this.wait -= dt;
    if (!this.race || this.wait > 0) return;
    this.wait = 0.4;
    const { race, cup } = this;
    const table = this.root.querySelector('.table');
    if (!table || race.karts.length === 1) return;
    this.root.querySelector('.course div').innerHTML = drawLapChart(race);
    table.innerHTML = race.order.map((kart, i) => `<li class="${kart.id === race.hero ? 'me' : ''} ${kart.laps.finished ? '' : 'out'}"><i>${i + 1}</i><canvas width="64" height="64"></canvas><span>${kart.driver.name}</span><b>${kart.laps.finished ? clockText(kart.laps.finished) : ''}</b>${cup ? `<em>+${POINTS[i]}</em>` : ''}</li>`).join('');
    table.querySelectorAll('canvas').forEach((canvas, i) => drawHead(canvas, race.order[i].driver));
    const me = race.karts[race.hero].laps;
    const other = race.order[me.place === 1 ? 1 : 0].laps.finished;
    const cents = (t) => Math.round(t * 100); // the gap between the two times as they are shown
    if (!other) return;
    const gap = `${(Math.abs(cents(other) - cents(me.finished)) / 100).toFixed(2)} s`;
    this.root.querySelector('.result span').textContent = me.place === 1 ? `won by ${gap}` : `${gap} behind the winner`;
  }

  /** The end of a cup: the points, and who stands on the hay. */
  crown(cup, drivers, heroId, onLeave) {
    this.race = null;
    const table = cup.table();
    const place = table.findIndex((row) => row.id === heroId) + 1;
    this.root.innerHTML = `
      <section class="board cup ${place === 1 ? 'won' : ''}">
        <div class="headline"><b>${place}<i>${ordinal(place)}</i></b><span>${place === 1 ? 'The Four Field Cup is yours' : 'in the Four Field Cup'}</span></div>
        <ol class="table">${table.map((row, i) => `<li class="${row.id === heroId ? 'me' : ''}"><i>${i + 1}</i><canvas width="64" height="64"></canvas><span>${drivers.find((d) => d.id === row.id).name}</span><b>${row.points}</b></li>`).join('')}</ol>
        <div class="go"><button class="leave">Leave</button></div>
      </section>`;
    this.root.querySelectorAll('canvas').forEach((canvas, i) => drawHead(canvas, drivers.find((d) => d.id === table[i].id)));
    hangSigns(this.root, this.land); // the cup ends where its last race did
    this.root.onclick = (e) => {
      if (e.target.closest('button')) onLeave();
    };
    this.enter = onLeave;
  }

  close() {
    this.race = null;
    this.root.onclick = null;
    this.root.innerHTML = '';
  }
}
