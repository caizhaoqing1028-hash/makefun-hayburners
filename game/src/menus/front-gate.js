// The first screen: name, field, scarecrow, go. A race of eight runs behind it, and the camera
// walks round whichever scarecrow is picked.
import { drawHead } from './head-badges.js';
import { clockText } from '../hud/race-hud.js';
import { hangSign } from '../hud/land-signs.js';

const RIVALS = [['Sunday drivers', 1], ['Race day', 0.35], ['Harvest rush', 0], ['Time trial', 0.35]];
const ALONE = 3; // the last of them: nobody but your own ghost

/** The shape of a field's road, small, for its button. */
function drawRoad(canvas, { road }) {
  const g = canvas.getContext('2d');
  const xs = road.map((p) => p[0]);
  const zs = road.map((p) => p[1]);
  const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
  const scale = (canvas.width - 26) / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
  const at = (i) => {
    const [x, z] = road[(i + road.length) % road.length];
    return [canvas.width / 2 + (x - mid[0]) * scale, canvas.height / 2 + (z - mid[1]) * scale];
  };
  const half = (i) => at(i).map((v, k) => (v + at(i + 1)[k]) / 2);
  g.beginPath();
  g.moveTo(...half(-1));
  road.forEach((_, i) => g.quadraticCurveTo(...at(i), ...half(i)));
  g.closePath();
  g.lineJoin = 'round';
  for (const [colour, wide] of [['#2b1d10', 17], ['#fff6e0', 9]]) {
    g.strokeStyle = colour;
    g.lineWidth = wide;
    g.stroke();
  }
}

const bar = (label, share) => `<span class="stat">${label}<i><b style="width:${Math.round(share * 100)}%"></b></i></span>`;

export class FrontGate {
  constructor(root, { tracks, drivers, records, choice, onPick, onRace, onCup, onMute }) {
    this.root = root;
    Object.assign(this, { tracks, drivers, records, choice, onPick, onRace, onCup, onMute });
  }

  open() {
    const { root, tracks, drivers, records, choice } = this;
    root.innerHTML = `
      <section class="gate">
        <header><h1>Hayburners</h1><p>Mow your own racing line. Burn the hay.</p></header>
        <div class="fields">${tracks.map((t) => {
          const best = records.of(t.id);
          return `<button data-track="${t.id}" class="field" data-land="${t.look}"><canvas class="road" width="120" height="120"></canvas><b>${t.name}</b><em>${best.lap ? `best lap ${clockText(best.lap)}` : `${t.time}, ${t.hint}`}</em></button>`;
        }).join('')}</div>
        <div class="crows">${drivers.map((d) => `<button data-crow="${d.id}" title="${d.name}" style="--paint:${d.paint}"><canvas width="128" height="128"></canvas></button>`).join('')}</div>
        <div class="about"></div>
        <div class="rivals">${RIVALS.map(([name], i) => `<button data-rivals="${i}">${name}</button>`).join('')}</div>
        <div class="go"><button class="race">Race</button><button class="cup">Four Field Cup</button></div>
      </section>`;
    root.querySelectorAll('.road').forEach((canvas, i) => drawRoad(canvas, tracks[i]));
    root.querySelectorAll('.field').forEach((field, i) => hangSign(field, tracks[i].look, i));
    root.querySelectorAll('.crows canvas').forEach((canvas, i) => drawHead(canvas, drivers[i]));
    root.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const { track, crow, rivals } = button.dataset;
      if (track) choice.track = track;
      if (crow) choice.crow = crow;
      if (rivals) choice.rivals = Number(rivals);
      if (track || crow) this.onPick(Boolean(track));
      if (button.classList.contains('race')) this.onRace();
      else if (button.classList.contains('cup')) this.onCup();
      else this.#mark();
    };
    this.#mark();
  }

  /** How much the rivals hold back, 0 for not at all. */
  calm() {
    return RIVALS[this.choice.rivals][1];
  }

  alone() {
    return this.choice.rivals === ALONE;
  }

  tap(code) {
    const move = (list, key, by) => {
      const at = list.findIndex((x) => x.id === this.choice[key]);
      this.choice[key] = list[(at + by + list.length) % list.length].id;
      this.onPick(key === 'track');
      this.#mark();
    };
    if (code === 'ArrowLeft' || code === 'KeyA') move(this.drivers, 'crow', -1);
    if (code === 'ArrowRight' || code === 'KeyD') move(this.drivers, 'crow', 1);
    if (code === 'ArrowUp' || code === 'KeyW') move(this.tracks, 'track', -1);
    if (code === 'ArrowDown' || code === 'KeyS') move(this.tracks, 'track', 1);
    if (code === 'Enter' || code === 'Space') this.onRace();
  }

  #mark() {
    const { root, choice, drivers } = this;
    for (const b of root.querySelectorAll('button')) {
      const { track, crow, rivals } = b.dataset;
      b.classList.toggle('on', track === choice.track || crow === choice.crow || rivals === String(choice.rivals));
    }
    const d = drivers.find((x) => x.id === choice.crow);
    const { build } = d;
    const about = root.querySelector('.about');
    about.innerHTML = `<b style="--paint:${d.paint}">${d.name}</b><p>${d.line}</p>${bar('speed', (build.top - 0.95) / 0.075)}${bar('grip', (build.grip - 0.86) / 0.22)}${bar('reel', (build.reel - 1.2) / 0.8)}${bar('weight', (build.weight - 0.5) / 1.1)}`;
    about.dataset.land = this.tracks.find((t) => t.id === choice.track).look;
    hangSign(about, about.dataset.land);
  }

  close() {
    this.root.onclick = null;
    this.root.innerHTML = '';
  }
}
