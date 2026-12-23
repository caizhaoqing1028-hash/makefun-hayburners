// The rack on the back of a kart: cut growth packs into bales, a drift let go burns them as boost.
export const RACK_SIZE = 3;
export const BALE = 21; // cubic metres of growth in one bale
const STEP_SECONDS = [0.65, 1.45, 2.4]; // time held in a drift for one, two and three bales
const BURN_SECONDS = [0, 0.95, 1.7, 2.5];

export class HayRack {
  bales = 1;
  loose = 0; // 0..1 of the next bale
  burning = 0;
  heat = 0; // how many bales went into the present burn

  load(hay) {
    if (this.bales >= RACK_SIZE) return false;
    this.loose += hay / BALE;
    if (this.loose < 1) return false;
    this.loose = this.bales + 1 >= RACK_SIZE ? 0 : this.loose - 1;
    this.bales += 1;
    return true;
  }

  /** Burns up to `wanted` bales; returns how many caught. */
  burn(wanted) {
    const used = Math.min(wanted, this.bales);
    if (used === 0) return 0;
    this.bales -= used;
    this.burning = Math.max(this.burning, BURN_SECONDS[used]);
    this.heat = used;
    return used;
  }

  step(dt) {
    this.burning = Math.max(0, this.burning - dt);
    if (this.burning === 0) this.heat = 0;
  }
}

/** Which of the three drift steps a drift held this long has reached. */
export function driftStep(seconds) {
  return STEP_SECONDS.filter((s) => seconds >= s).length;
}
