// Runs a race on screen: sixty ticks a second whatever the monitor does, with pause, finish and
// a look back at the player's kart when it is over.
import { KartRace, TICK } from './kart-race.js';
import { RaceScene } from './race-scene.js';
import { RaceHud } from '../hud/race-hud.js';
import { GhostPen } from './ghost.js';

const LONGEST_FRAME = 0.1;

export class RaceLoop {
  constructor({ stage, models, hands, sounds, music, hudRoot }) {
    Object.assign(this, { stage, models, hands, sounds, music, hudRoot });
    this.race = null;
    this.paused = false;
    this.spare = 0;
    this.last = 0;
    this.stand = 'low'; // where the camera likes to be: low, or high enough to read the lanes
    window.addEventListener('resize', () => this.stage.fit());
  }

  /** Builds the field and lines the karts up. With hero -1 all eight drive themselves; a time trial is one kart and its ghost. */
  open({ track, drivers, hero = -1, watch = 0, seed = 1, laps, calm = 0, ghost = null, known = [], onFinish = null }) {
    this.close();
    this.race = new KartRace({ track, drivers, hero, seed, laps, calm });
    this.scene = new RaceScene(this.stage, this.models, this.race, ghost);
    this.pen = drivers.length === 1 ? new GhostPen(this.race.karts[0]) : null;
    this.scene.focus = hero >= 0 ? hero : watch;
    this.scene.view = hero >= 0 ? 'chase' : 'pass';
    this.hud = hero >= 0 ? new RaceHud(this.hudRoot, this.race, ghost, known) : null;
    if (this.hud) this.hud.camera = this.scene.chase; // no key hints over whoever is seen looking back
    this.onFinish = onFinish;
    this.finished = false;
    this.paused = false;
    this.spare = 0;
    this.counted = 4;
    this.slow = 0;
    if (hero >= 0) {
      this.sounds.start();
      this.music.play(track.plan.look);
    }
  }

  close() {
    this.hud?.close();
    this.scene?.close();
    this.sounds.stop();
    this.music.hush();
    this.hud = this.scene = this.race = null;
  }

  changeView() {
    this.stand = this.stand === 'low' ? 'high' : 'low';
  }

  pause(on) {
    this.paused = on;
    this.hands.release();
    if (on) this.sounds.quiet();
  }

  tick(stick) {
    const { race, scene } = this;
    scene.remember();
    race.step(stick);
    if (race.clock >= 0) this.pen?.note();
    scene.react();
    if (race.hero < 0) return;
    const me = race.karts[race.hero];
    for (const event of race.events) {
      this.hud?.hear(event);
      this.sounds.hear(event, race, race.hero, me.heading);
      if (event.kind === 'struck' && event.kart === race.hero) this.freeze = 0.075;
      if (event.kind === 'lap' && event.kart === race.hero && event.lap === race.lapsToRun) this.music.pace = 1.16;
    }
    const left = race.clock < 0 ? Math.ceil(-race.clock) : 0;
    if (left !== this.counted && left <= 3) {
      this.counted = left;
      this.sounds.countdown(left);
    }
    if (!this.finished && me.laps.finished > 0) {
      this.finished = true;
      this.scene.view = 'home';
      this.scene.roadside.cut();
      this.scene.roadside.shift = { x: -0.2, y: 0.02 };
      this.slow = 2.3; // seconds of a photo finish: the line itself goes by very slowly
      this.hudRoot.classList.add('over');
      this.onFinish?.(race);
    }
  }

  frame(now) {
    let dt = Math.min(LONGEST_FRAME, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (!this.race) return;
    if (this.paused) {
      this.scene.draw(0, 1);
      return;
    }
    // A hit on the player stops the world for a blink, so it lands.
    this.freeze = Math.max(0, (this.freeze ?? 0) - dt);
    this.slow = Math.max(0, (this.slow ?? 0) - dt);
    if (this.slow > 0) dt *= 0.13;
    if (this.freeze === 0) this.spare += dt;
    while (this.spare >= TICK) {
      this.spare -= TICK;
      this.tick(this.hands.stick());
    }
    this.scene.chase.stepTo(this.hands.lookingBack ? 'behind' : this.stand);
    this.scene.draw(dt, this.spare / TICK);
    this.hud?.draw(dt);
    if (this.race.hero >= 0) {
      const me = this.race.karts[this.race.hero];
      this.sounds.follow(me, this.race.clock >= 0 && !this.finished);
      this.sounds.warn(this.race, this.race.hero, dt);
    }
    this.music.keepUp();
  }
}
