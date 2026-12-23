// Which part of the road to be on next: the known good line, the lane somebody already cut,
// or the fresh growth beside it that fills the rack. Every driver weighs them differently.
const LANES = 11;
const APPETITE = [1.7, 1.25, 0.7, 0]; // with this many bales on the rack

export class LineChoice {
  constructor(kart, race, dice) {
    this.kart = kart;
    this.race = race;
    this.dice = dice;
    this.side = kart.side ?? 0;
    this.think = dice() * 0.1;
    this.goal = 0;
    this.gap = null;
    this.asked = -1;
    this.settled = false;
    this.swerve = false; // a bale lies right ahead: steer for a nearer point, and sooner
  }

  choose(dt, wobble) {
    const { kart, race } = this;
    const { track } = race;
    const here = track.locate(kart.x, kart.z);
    if (!this.settled) {
      this.side = here.side;
      this.goal = here.side;
      this.settled = true;
    }
    if (this.#throughGap(here)) return this.#aimInGap();
    this.think -= dt;
    if (this.think <= 0) {
      this.think = 0.12;
      this.swerve = false;
      this.goal = this.#weigh(here);
    }
    const step = (this.swerve ? 14 : 7) * dt;
    this.side += Math.max(-step, Math.min(step, this.goal - this.side));
    const reach = (7 + kart.speed * 0.42) * (this.swerve ? 0.6 : 1);
    const p = track.place(here.along + reach, 0);
    const room = p.half - 1.1;
    const q = track.place(here.along + reach, Math.max(-room, Math.min(room, this.side + wobble)));
    let bend = 0;
    for (let d = 6; d < 10 + kart.speed * 0.9; d += 4) bend = Math.max(bend, Math.abs(track.place(here.along + d).bend));
    return { x: q.x, z: q.z, bend: bend * 0.82 };
  }

  #weigh(here) {
    const { kart, race } = this;
    const { track, field } = race;
    const { temper } = kart.driver;
    const reach = 9 + kart.speed * 0.6;
    const there = track.place(here.along + reach);
    const best = track.racingLine[Math.floor((here.along + reach) / track.step) % track.count];
    const straight = Math.max(0, 1 - Math.abs(there.bend) * 45);
    const wantsHay = temper.hunger * APPETITE[kart.rack.bales] * (race.helper?.worth?.(here.along) ?? 1);
    let pick = this.goal;
    let low = Infinity;
    for (let i = 0; i < LANES; i++) {
      const side = ((i / (LANES - 1)) * 2 - 1) * (there.half - 1.4);
      let growth = 0;
      for (const f of [0.45, 0.75, 1]) {
        const p = track.place(here.along + reach * f, here.side + (side - here.side) * f);
        growth += field.thicknessAt(p.x, p.z) / 0.5 / 3;
      }
      let cost = Math.abs(side - best) * (0.34 - 0.16 * straight);
      cost += growth * (0.5 + 1.5 * temper.lane) - growth * wantsHay * (1.1 + straight);
      cost += Math.abs(side - here.side) * 0.12 + Math.abs(side - this.goal) * 0.06;
      cost += this.#inTheWay(here, side, reach);
      if (cost < low) {
        low = cost;
        pick = side;
      }
    }
    return pick;
  }

  /** Karts, thickets, bales, sheep and rollers to steer round, and hoops worth steering for. */
  #inTheWay(here, side, reach) {
    const { kart, race } = this;
    const { track } = race;
    let cost = 0;
    const ahead = (x, z, from = 1) => {
      if (Math.abs(x - kart.x) > 34 || Math.abs(z - kart.z) > 34) return null;
      const p = track.locate(x, z);
      let d = p.along - here.along;
      if (d < -track.length / 2) d += track.length;
      return d > from && d < reach + 12 ? { d, side: p.side } : null;
    };
    for (const other of race.karts) {
      if (other === kart || other.speed > kart.speed + 1) continue;
      const p = ahead(other.x, other.z);
      if (p && p.d < 14) cost += Math.max(0, 1 - Math.abs(p.side - side) / 2.4) * 1.6;
    }
    for (const thing of race.things) {
      if (thing.type === 'bale') {
        // On fire it is fuel, otherwise it is in the way.
        const p = ahead(thing.x, thing.z);
        if (!p) continue;
        const fuel = kart.rack.burning > 0.4;
        cost += Math.max(0, 1 - Math.abs(p.side - side) / 2.6) * (fuel ? -1 : 5);
        if (!fuel && p.d < 26 && Math.abs(p.side - here.side) < 2) this.swerve = true;
        continue;
      }
      if (thing.type !== 'bramble' && !(thing.type === 'roller' && thing.way < 0)) continue;
      const p = ahead(thing.x, thing.z);
      if (p) cost += Math.max(0, 1 - Math.abs(p.side - side) / 4) * 5;
    }
    for (const block of race.helper?.blocks ?? []) {
      const p = ahead(block.x, block.z, block.flank ? -block.flank : 1);
      if (!p) continue;
      cost += Math.max(0, 1 - Math.abs(p.side - side) / (block.radius + 2)) * 5;
      // Something long: once beside it, stay on this side of it until it is behind.
      if (p.d < block.flank && (side - p.side) * (here.side - p.side) < 0) cost += 6;
    }
    if (!kart.item) {
      for (const hoop of race.pickups.hoops) {
        if (hoop.empty > 0.8) continue;
        const p = ahead(hoop.x, hoop.z);
        if (p) cost -= Math.max(0, 1 - Math.abs(p.side - side) / 1.8) * 1.1;
      }
    }
    return cost;
  }

  /** A gap somebody has opened is worth taking. A closed one takes nerve, or a wide deck. */
  #throughGap(here) {
    const { kart, race } = this;
    const { track } = race;
    if (this.gap) {
      const last = this.gap.samples.at(-1);
      if (Math.hypot(last[0] - kart.x, last[1] - kart.z) < 7 || this.gapTime > 14) this.gap = null;
      this.gapTime += 1 / 60;
      return this.gap !== null;
    }
    for (const gap of track.gaps) {
      const d = gap.from - here.along;
      if (d < 0 || d > 16 || this.asked === gap.from + kart.laps.done * 1000) continue;
      this.asked = gap.from + kart.laps.done * 1000;
      const open = this.#cutShare(gap);
      const eager = open > 0.8 ? 0.55 + 0.4 * kart.driver.temper.nerve : kart.wideDeck > 2 ? 0.9 : kart.driver.temper.gate * 0.35;
      if (this.dice() < eager) {
        this.gap = gap;
        this.gapTime = 0;
      }
    }
    return this.gap !== null;
  }

  #cutShare(gap) {
    let cut = 0;
    const field = this.race.field;
    for (const p of gap.samples) if (field.isCut(p[0], p[1])) cut += 1;
    return cut / gap.samples.length;
  }

  #aimInGap() {
    const { kart } = this;
    const { samples } = this.gap;
    let near = 0;
    let low = Infinity;
    samples.forEach((p, i) => {
      const d = (p[0] - kart.x) ** 2 + (p[1] - kart.z) ** 2;
      if (d < low) {
        low = d;
        near = i;
      }
    });
    const p = samples[Math.min(samples.length - 1, near + 6 + Math.floor(kart.speed * 0.3))];
    this.side = kart.side ?? 0;
    this.goal = this.side;
    return { x: p[0], z: p[1], bend: 0.045 };
  }
}
