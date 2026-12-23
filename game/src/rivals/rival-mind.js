// A rival at the wheel. It gets the same stick, gas and drift button the player has,
// looks at the same growth, and makes its own mistakes.
import { LineChoice } from './line-choice.js';
import { gripTurn, DRIFT_TURN } from '../karts/steer-and-drift.js';
import { whenToThrow } from './when-to-throw.js';
import { whenToDrop } from './when-to-drop.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class RivalMind {
  constructor(kart, race, dice) {
    this.kart = kart;
    this.race = race;
    this.dice = dice;
    this.temper = kart.driver.temper;
    this.line = new LineChoice(kart, race, dice);
    this.stick = { steer: 0, gas: 1, brake: 0, drift: false, use: false, back: false, drop: false };
    this.start = 0.05 + dice() * 0.3; // how long the lights take to register
    // Most of them stoke the first bale. The steady ones let go on the word, the careless ones do not.
    this.stoking = dice() < 0.7 - 0.45 * race.calm ? -1 - dice() : 9;
    this.letGo = 0.06 + (dice() + dice() - 1) * (0.16 + 0.5 * this.temper.slips);
    this.wobble = 0;
    this.sloppy = 0;
    this.hold = 0;
    this.stuck = 0;
  }

  /** Does this driver hold the drift key at this moment of the countdown? */
  stokes(clock) {
    return clock > this.stoking && clock < this.letGo;
  }

  decide(dt) {
    const { kart, race, stick, temper } = this;
    if (race.clock < this.start && kart.rack.burning === 0) {
      Object.assign(stick, { gas: 0, steer: 0, drift: false, use: false });
      return stick;
    }
    // Now and then a driver loses concentration: late on the brake, wide out of the bend.
    if (this.sloppy > 0) this.sloppy -= dt;
    else if (this.dice() < temper.slips * (0.1 + 0.25 * race.calm) * dt) {
      this.sloppy = 0.7 + this.dice() * 0.9;
      this.wobble = (this.dice() - 0.5) * 3.2;
    } else this.wobble *= 1 - dt;

    const aim = this.line.choose(dt, this.wobble);
    const dx = aim.x - kart.x;
    const dz = aim.z - kart.z;
    const reach = Math.hypot(dx, dz) || 1;
    const off = Math.atan2(dx, dz) - kart.heading;
    const angle = -Math.atan2(Math.sin(off), Math.cos(off)); // + is to the right
    const turn = clamp((2 * Math.sin(clamp(angle, -1.5, 1.5)) * Math.max(8, kart.speed)) / reach, -3, 3);
    this.#steer(turn, dt);
    this.#pace(turn, aim, dt);
    this.#unstick(angle, dt);
    whenToThrow(this, dt);
    whenToDrop(this, dt);
    return stick;
  }

  /** Grips while it can; slides when the bend asks for more, and lets go when the road straightens. */
  #steer(turn, dt) {
    const { kart, stick } = this;
    const grip = gripTurn(kart.speed, kart.build.grip);
    const into = turn * kart.drift;
    this.hold = Math.max(0, this.hold - dt);
    if (kart.drift === 0) {
      stick.steer = clamp(turn / grip, -1, 1);
      stick.drift = this.hold === 0 && !kart.air && kart.speed > 14 && Math.abs(turn) > grip * 0.86 && Math.abs(turn) > 0.5 && this.sloppy <= 0;
      if (stick.drift) this.hold = 0.25;
      return;
    }
    stick.steer = clamp((into - DRIFT_TURN.middle) / DRIFT_TURN.reach, -1, 1) * kart.drift;
    const done = into < 0.3 + 0.12 * Math.min(2, kart.driftTime);
    stick.drift = !(done && this.hold === 0);
    if (!stick.drift) this.hold = 0.35;
  }

  /** Brakes for a bend that neither grip nor a drift can take at this speed. */
  #pace(turn, aim, dt) {
    const { kart, stick, temper } = this;
    const most = DRIFT_TURN.middle + DRIFT_TURN.reach * (0.75 + 0.3 * temper.nerve);
    const need = Math.max(Math.abs(turn), aim.bend * kart.speed);
    // Calm drivers lift off before they are flat out.
    stick.gas = kart.speed > 27.5 * (1 - 0.1 * this.race.calm) && kart.rack.burning === 0 && this.race.calm > 0 ? 0 : 1;
    stick.brake = 0;
    if (kart.speed > 12 && need > most * (this.sloppy > 0 ? 1.2 : 1)) {
      stick.gas = 0;
      stick.brake = clamp((need - most) * 2, 0.2, 1);
    }
  }

  #unstick(angle, dt) {
    const { kart, stick } = this;
    this.stuck = Math.abs(kart.speed) < 2.5 && !kart.spin.busy ? this.stuck + dt : Math.max(0, this.stuck - dt * 1.5);
    if (this.stuck > 1.1) {
      stick.gas = 0;
      stick.brake = 1;
      stick.drift = false;
      stick.steer = angle > 0 ? -1 : 1;
      if (this.stuck > 2.2) this.stuck = 0;
    }
  }
}
