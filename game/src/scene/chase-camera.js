// The camera rides low behind the player, swings wide in a drift and stretches when the hay burns.
// V lifts it up to read the lanes; holding C turns it round to see who is coming.
import * as THREE from '../../vendor/three.min.js';

const ease = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

// back and high in metres from the kart, look in metres along the road, turn in radians round the kart
const STANDS = {
  low: { back: 4.3, high: 2.15, look: 4.2, up: 1.05, turn: 0 },
  high: { back: 7.4, high: 4.7, look: 4.8, up: 0.4, turn: 0 },
  ring: { back: 4.6, high: 5.4, look: 0.4, up: 0.2, turn: 0 }, // over the crop circle of a hit
  behind: { back: 4.4, high: 2.6, look: -9, up: 0.3, turn: Math.PI - 0.2 },
};

export class ChaseCamera {
  constructor(aspect) {
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.12, 1400);
    this.heading = null;
    this.stand = 'low';
    this.at = { ...STANDS.low };
    this.burst = 0;
    this.ring = 0;
    this.shake = 0;
    this.sway = 0;
    this.look = new THREE.Vector3();
  }

  jolt(amount) {
    this.shake = Math.min(1, this.shake + amount);
  }

  snap() {
    this.heading = null;
    this.ring = 0;
    this.at = { ...STANDS[this.stand] };
  }

  /** Low or high glides over; looking behind is a cut, and so is looking ahead again. */
  stepTo(stand) {
    if (stand === this.stand) return;
    if (stand === 'behind' || this.stand === 'behind') this.at = { ...STANDS[stand] };
    this.stand = stand;
  }

  follow(kart, track, dt, clock) {
    // During the loop of a hit the camera lifts, stays over the ring and watches the kart come round.
    this.ring = ease(this.ring, kart.looping * 1.5, 7, dt);
    const at = { x: kart.x - kart.loopX * 0.92 - Math.cos(kart.heading) * this.ring, z: kart.z - kart.loopZ * 0.92 + Math.sin(kart.heading) * this.ring };
    const stand = STANDS[kart.looping !== 0 && this.stand !== 'behind' ? 'ring' : this.stand];
    if (this.heading === null) {
      this.heading = kart.heading;
      this.y = kart.y;
    }
    const swing = Math.atan2(Math.sin(kart.heading - this.heading), Math.cos(kart.heading - this.heading));
    this.heading += swing * (1 - Math.exp(-(kart.drift ? 5.2 : 8.5) * dt));
    this.sway = ease(this.sway, kart.lean * -1.25, 4, dt);
    const fire = kart.rack.burning > 0 ? 1 : 0;
    for (const part of Object.keys(this.at)) this.at[part] = ease(this.at[part], stand[part], kart.looping ? 7 : 5, dt);
    this.burst = ease(this.burst, kart.speed * 0.012 + fire * 0.9, fire ? 7 : 3, dt);
    const back = this.at.back + this.burst;
    this.y = ease(this.y, kart.y, kart.air ? 9 : 14, dt);
    this.camera.fov = ease(this.camera.fov, 58 + kart.speed * 0.25 + fire * 12, 5, dt);
    this.shake = Math.max(0, this.shake - dt * 2.6);
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    const round = this.heading + Math.PI + this.at.turn;
    const x = at.x + Math.sin(round) * back - fz * this.sway;
    const z = at.z + Math.cos(round) * back + fx * this.sway;
    const floor = track.heightAt(x, z) + 1.1;
    const tremble = this.shake * this.shake * 0.35 + (kart.kerb ? 0.014 : 0) + fire * 0.006;
    this.camera.position.set(x + Math.sin(clock * 71) * tremble, Math.max(floor, this.y + this.at.high) + Math.sin(clock * 83) * tremble, z + Math.cos(clock * 67) * tremble);
    this.look.set(at.x + fx * this.at.look, this.y + this.at.up, at.z + fz * this.at.look);
    this.camera.lookAt(this.look);
    this.camera.rotateZ(kart.lean * 0.1); // the land tips with the drift
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
}
