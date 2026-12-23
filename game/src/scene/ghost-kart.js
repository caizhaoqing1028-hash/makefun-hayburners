// Shows the ghost of a time trial: a pale kart that mows nothing and stops nobody.
import { KartModel } from './kart-model.js';

const TOO_CLOSE = 2.6; // it steps out of sight when it would sit inside the player's own kart
const AT_EASE = { id: 0, air: false, kerb: false, lean: 0, drift: 0, wheel: 0, wideDeck: 0, spin: { busy: false }, rack: { bales: 0 } };

export class GhostKart {
  constructor(parts, materials, driver, ghost) {
    this.ghost = ghost;
    this.model = new KartModel(parts, materials, driver);
    this.model.solid = -1;
    this.root = this.model.root;
    this.root.traverse((node) => {
      node.castShadow = false;
    });
  }

  step(clock, me, track, dt, time) {
    const p = this.ghost.at(clock);
    const was = this.ghost.at(clock - 0.1);
    const speed = Math.hypot(p.x - was.x, p.z - was.z) * 10;
    this.root.visible = Math.hypot(p.x - me.x, p.z - me.z) > TOO_CLOSE;
    this.model.pose({ ...p, y: track.heightAt(p.x, p.z) }, { ...AT_EASE, speed }, track, dt, time);
  }
}
