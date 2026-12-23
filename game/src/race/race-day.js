// What follows what: the front gate, a race or a cup of all four, the finish board, and back.
import { TrackShape } from '../track/track-shape.js';
import { FieldCup } from './field-cup.js';
import { Records } from './records.js';
import { GhostShelf } from './ghost.js';
import { FrontGate } from '../menus/front-gate.js';
import { FinishBoard } from '../menus/finish-board.js';
import { PauseSheet } from '../menus/pause-sheet.js';

const HOME = 7; // the player starts from the back of the grid
const SAME_FIELD = 1; // every time trial meets the same sheep at the same second

export class RaceDay {
  constructor({ loop, tracks, drivers, menuRoot, ears }) {
    Object.assign(this, { loop, tracks, drivers, ears });
    this.shapes = new Map();
    this.records = new Records();
    this.ghosts = new GhostShelf();
    this.choice = { track: tracks[0].id, crow: drivers[0].id, rivals: 1 };
    this.gate = new FrontGate(menuRoot, { tracks, drivers, records: this.records, choice: this.choice, onPick: (moved) => this.#preview(moved), onRace: () => this.race(), onCup: () => this.startCup() });
    this.board = new FinishBoard(menuRoot);
    this.sheet = new PauseSheet(menuRoot);
    this.cup = null;
    this.where = 'gate';
    this.seed = 1;
  }

  shapeOf(id) {
    if (!this.shapes.has(id)) this.shapes.set(id, new TrackShape(this.tracks.find((t) => t.id === id)));
    return this.shapes.get(id);
  }

  openGate() {
    this.where = 'gate';
    this.cup = null;
    this.board.close();
    this.sheet.close();
    this.loop.hudRoot.classList.remove('over');
    this.#preview(true);
    this.gate.open();
  }

  /** The race behind the gate: all eight drive, and the camera walks round the one that is picked. */
  #preview(moved) {
    const watch = this.drivers.findIndex((d) => d.id === this.choice.crow);
    if (moved) {
      this.loop.open({ track: this.shapeOf(this.choice.track), drivers: this.drivers, watch, seed: 3, laps: 99 });
      while (this.loop.race.clock < 4) this.loop.race.step();
      const { roadside } = this.loop.scene;
      this.loop.scene.view = 'circle';
      Object.assign(roadside.shift, { x: -0.01, y: -0.05 });
      Object.assign(roadside.shifted, roadside.shift);
    }
    this.loop.scene.focus = watch;
  }

  #lineUp() {
    const me = this.drivers.find((d) => d.id === this.choice.crow);
    const others = this.drivers.filter((d) => d !== me);
    const turn = this.seed % others.length;
    const grid = [...others.slice(turn), ...others.slice(0, turn)];
    grid.splice(HOME, 0, me);
    return grid;
  }

  race() {
    this.ears.wake();
    if (this.gate.alone()) {
      this.seed = SAME_FIELD;
      this.#go(this.choice.track, [this.drivers.find((d) => d.id === this.choice.crow)]);
      return;
    }
    this.seed = 1 + Math.floor(Math.random() * 1e6);
    this.#go(this.choice.track, this.#lineUp());
  }

  startCup() {
    this.ears.wake();
    this.seed = 1 + Math.floor(Math.random() * 1e6);
    this.cup = new FieldCup(this.tracks, this.#lineUp());
    this.#go(this.cup.track.id, this.cup.grid);
  }

  /** A race on a chosen grid from a chosen seed: the same one every time. */
  raceFrom(trackId, grid, seed) {
    this.seed = seed;
    this.#go(trackId, grid);
  }

  #go(trackId, grid) {
    this.gate.close();
    this.board.close();
    this.sheet.close();
    this.loop.hudRoot.classList.remove('over');
    this.where = 'race';
    this.grid = grid;
    this.onTrack = trackId;
    const hero = grid.findIndex((d) => d.id === this.choice.crow);
    this.ghost = grid.length === 1 ? this.ghosts.of(trackId) : null;
    if (this.ghost) this.ghost.driver = this.drivers.find((d) => d.id === this.ghost.crow);
    this.loop.open({ track: this.shapeOf(trackId), drivers: grid, hero, seed: this.seed, calm: this.gate.calm(), ghost: this.ghost, known: this.records.of(trackId).found, onFinish: (race) => this.#finish(race) });
    this.loop.scene.chase.stepTo(this.loop.stand);
  }

  #finish(race) {
    this.where = 'board';
    const me = race.karts[race.hero];
    const alone = race.karts.length === 1;
    const news = this.records.keep(this.onTrack, { lap: me.laps.best, race: me.laps.finished, place: alone ? 0 : me.laps.place, found: race.shortcuts.seen });
    if (alone) this.ghosts.keep(this.onTrack, this.loop.pen.done());
    this.board.open(race, {
      news,
      ghost: this.ghost,
      found: this.records.of(this.onTrack).found,
      cup: this.cup,
      onAgain: () => {
        if (!alone) this.seed += 1;
        this.#go(this.onTrack, this.grid);
      },
      onNext: () => this.#nextField(race),
      onLeave: () => this.openGate(),
    });
  }

  #nextField(race) {
    const { cup } = this;
    cup.score(race.order.map((kart) => kart.driver));
    if (cup.last) {
      this.board.crown(cup, this.drivers, this.choice.crow, () => this.openGate());
      return;
    }
    cup.next();
    this.seed += 1;
    this.#go(cup.track.id, cup.grid);
  }

  #pause(on) {
    this.loop.pause(on);
    if (!on) {
      this.sheet.close();
      return;
    }
    this.sheet.open({
      land: this.loop.race.track.plan.look,
      muted: this.ears.muted,
      onBack: () => this.#pause(false),
      onAgain: () => this.#go(this.onTrack, this.grid),
      onLeave: () => this.openGate(),
      onMute: () => {
        this.ears.mute(!this.ears.muted);
        return this.ears.muted;
      },
    });
  }

  /** Called every frame with the keys tapped since the last one. */
  step(taps, dt) {
    for (const code of taps) {
      if (code === 'KeyM') this.ears.mute(!this.ears.muted);
      if (code === 'KeyV') this.loop.changeView();
      if (this.where === 'gate') this.gate.tap(code);
      else if (this.where === 'race' && (code === 'Escape' || code === 'KeyP')) this.#pause(!this.sheet.up);
      else if (this.where === 'race' && code === 'KeyR' && this.sheet.up) this.#go(this.onTrack, this.grid);
      else if (this.where === 'board' && code === 'Enter') this.board.enter();
    }
    if (this.where === 'board') this.board.update(dt);
  }
}
