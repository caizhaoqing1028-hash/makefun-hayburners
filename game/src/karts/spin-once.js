// A hit throws a kart round one small loop, exactly once, and its reel mows a ring into the growth:
// a crop circle for everybody to see, and some hay for whoever was hit. Then nothing can touch it for a moment.
const TURN_SECONDS = 0.85;
const SHIELD_SECONDS = 1.7;
export const FULL_TURN = Math.PI * 2;
export const LOOP = 1.75; // metres from the middle of the ring to the kart
export const EXIT_SPEED = 12; // what is left when the kart comes out straight again

export class SpinOnce {
  left = 0; // seconds of the turn still to go
  shield = 0;
  turned = 0; // radians, from 0 to one full turn
  way = 1; // 1 loops to the right, -1 to the left
  count = 0;

  get busy() {
    return this.left > 0;
  }

  /** The nose bites into the ring a little; at both ends of the turn it points straight ahead. */
  get bite() {
    return this.busy ? 0.55 * Math.sin(this.turned / 2) : 0;
  }

  /** Starts the turn unless one is running or the shield is up. */
  hit(way = 1) {
    if (this.left > 0 || this.shield > 0) return false;
    this.left = TURN_SECONDS;
    this.turned = 0;
    this.way = way < 0 ? -1 : 1;
    this.count += 1;
    return true;
  }

  /** How far the loop has carried a kart that was heading this way. Nothing at the start and at the end. */
  loop(heading) {
    const ahead = LOOP * Math.sin(this.turned);
    const inward = LOOP * (1 - Math.cos(this.turned)) * this.way;
    return { x: Math.sin(heading) * ahead - Math.cos(heading) * inward, z: Math.cos(heading) * ahead + Math.sin(heading) * inward };
  }

  step(dt) {
    if (this.left > 0) {
      this.left = Math.max(0, this.left - dt);
      this.turned = FULL_TURN * (1 - this.left / TURN_SECONDS);
      if (this.left === 0) {
        this.turned = 0;
        this.shield = SHIELD_SECONDS;
      }
    } else {
      this.shield = Math.max(0, this.shield - dt);
    }
  }
}
