// Keys or a gamepad to stick, gas, drift and item. Arrows or WASD; space or shift slides;
// E, X or a click lets the item go; Q drops a bale; C looks behind.
// On a pad: stick, A gas, B brake, shoulders slide, X item, down on the cross drops a bale.
const STEER_LEFT = ['ArrowLeft', 'KeyA'];
const STEER_RIGHT = ['ArrowRight', 'KeyD'];
const GAS = ['ArrowUp', 'KeyW'];
const BRAKE = ['ArrowDown', 'KeyS'];
const DRIFT = ['Space', 'ShiftLeft', 'ShiftRight'];
const ITEM = ['KeyE', 'KeyX', 'Enter'];
const DROP = ['KeyQ'];
const LOOK = ['KeyC'];
const OURS = new Set([...STEER_LEFT, ...STEER_RIGHT, ...GAS, ...BRAKE, ...DRIFT, ...ITEM, ...DROP]);

export class Hands {
  constructor(target = window) {
    this.down = new Set();
    this.tapped = new Set(); // since the race last asked, so the quickest tap still counts
    this.click = false;
    this.pressed = [];
    target.addEventListener('keydown', (e) => {
      if (OURS.has(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.push(e.code);
        this.tapped.add(e.code);
      }
      this.down.add(e.code);
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.release());
    target.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'CANVAS') this.click = true;
    });
    target.addEventListener('mouseup', () => {
      this.click = false;
    });
  }

  release() {
    this.down.clear();
    this.tapped.clear();
    this.click = false;
  }

  #any(keys) {
    return keys.some((k) => this.down.has(k));
  }

  /** The first gamepad anybody has touched, in the same terms as the keys. */
  #pad() {
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (!pad) return null;
    const on = (i) => pad.buttons[i]?.pressed === true;
    const tilt = Math.abs(pad.axes[0] ?? 0) > 0.14 ? pad.axes[0] : 0;
    return { steer: on(14) ? -1 : on(15) ? 1 : tilt, gas: on(0) || on(7), brake: on(1) || on(6), drift: on(4) || on(5), use: on(2), drop: on(13), look: on(3), start: on(9) };
  }

  get lookingBack() {
    return this.#any(LOOK) || this.#pad()?.look === true;
  }

  /** What the player is asking the kart to do right now. */
  stick() {
    const pad = this.#pad();
    if (pad && (pad.steer || pad.gas || pad.brake || pad.drift || pad.use || pad.drop)) {
      return { steer: pad.steer, gas: pad.gas ? 1 : 0, brake: pad.brake ? 1 : 0, drift: pad.drift, use: pad.use, back: pad.brake, drop: pad.drop };
    }
    const brake = this.#any(BRAKE);
    const now = (keys) => keys.some((k) => this.down.has(k) || this.tapped.has(k));
    const stick = {
      steer: (this.#any(STEER_RIGHT) ? 1 : 0) - (this.#any(STEER_LEFT) ? 1 : 0),
      gas: this.#any(GAS) ? 1 : 0,
      brake: brake ? 1 : 0,
      drift: this.#any(DRIFT),
      use: now(ITEM) || this.click,
      back: brake,
      drop: now(DROP),
    };
    this.tapped.clear();
    return stick;
  }

  /** Keys tapped since the last call, for menus and pause. */
  taps() {
    const pad = this.#pad();
    const now = { Escape: pad?.start, Enter: pad?.gas, ArrowLeft: pad?.steer < -0.6, ArrowRight: pad?.steer > 0.6 };
    for (const [code, on] of Object.entries(now)) if (on && !this.padWas?.[code]) this.pressed.push(code);
    this.padWas = now;
    return this.pressed.splice(0);
  }
}
