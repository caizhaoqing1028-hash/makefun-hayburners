// The first choice of a race. Hold the drift key while the lamps count and the bale on your rack
// smoulders; let go as they say "Mow!" and it burns at once. Too early and it has smoked away for
// nothing, too late and it simply stays on the rack for the first bend.
const EARLY = 0.12; // seconds before the lights go out that still count
const LATE = 0.28; // and after
const SMOULDER = 0.4; // how long it takes to catch
const BURNS = 0.7; // half used up in smoke, it burns shorter than a bale on the road

export class FlameStart {
  constructor(karts) {
    this.held = karts.map(() => 0);
  }

  /** `holds` is true while this kart's driver keeps the drift key down. */
  step(kart, holds, clock, dt) {
    if (clock > LATE + dt) {
      kart.smoulder = 0;
      return;
    }
    const held = this.held[kart.id];
    this.held[kart.id] = holds ? held + dt : 0;
    kart.smoulder = holds && kart.rack.bales > 0 ? Math.min(1, held / SMOULDER) : 0;
    if (holds || held < SMOULDER) return;
    if (clock < -EARLY) {
      if (kart.rack.bales === 0) return;
      kart.rack.bales -= 1;
      kart.events.push({ kind: 'cough', early: true });
    } else if (kart.rack.burn(1)) {
      kart.rack.burning = BURNS;
      kart.events.push({ kind: 'burn', bales: 1, start: true });
    }
  }
}
