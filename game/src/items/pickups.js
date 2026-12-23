// What lies on the road to be picked up. Each hoop shows the thing itself, and after a take
// the next thing in the line hangs there, so a hoop can be read and planned for.
export const KINDS = ['roller', 'bramble', 'bees', 'rain', 'deck'];
const REACH = 1.7;
const EMPTY_SECONDS = 3.2;

export class Pickups {
  /** A time trial has no rows of hoops, only what hangs in the short cuts. */
  constructor(track, dice, rows = true) {
    this.hoops = [];
    for (const row of rows ? track.plan.pickups : []) {
      row.sides.forEach((side, i) => {
        const p = track.place(row.along * track.length, side);
        this.hoops.push(this.#hang(p.x, p.y, p.z, p.heading, row.first ?? Math.floor(dice() * KINDS.length) + i * 2));
      });
    }
    for (const gap of track.gaps) {
      const p = gap.samples[Math.floor(gap.samples.length * 0.55)];
      this.hoops.push(this.#hang(p[0], track.heightAt(p[0], p[1]), p[1], 0, KINDS.indexOf(gap.prize ?? 'deck'), true));
    }
  }

  #hang(x, y, z, heading, next, fixed = false) {
    return { x, y, z, heading, next: next % KINDS.length, fixed, empty: 0 };
  }

  kindOf(hoop) {
    return KINDS[hoop.next];
  }

  step(karts, dt) {
    for (const hoop of this.hoops) {
      if (hoop.empty > 0) {
        hoop.empty = Math.max(0, hoop.empty - dt);
        continue;
      }
      for (const kart of karts) {
        if (Math.hypot(kart.x - hoop.x, kart.z - hoop.z) > REACH || Math.abs(kart.y - hoop.y) > 2.2) continue;
        const kind = this.kindOf(hoop);
        kart.events.push({ kind: 'pickup', item: kind, kept: kart.item === null });
        if (kart.item === null) kart.item = kind;
        hoop.empty = EMPTY_SECONDS;
        if (!hoop.fixed) hoop.next = (hoop.next + 1) % KINDS.length;
        break;
      }
    }
  }
}
