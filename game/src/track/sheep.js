// Long Meadow's flock wanders over one stretch of road and grazes a lane as it goes.
// The lane is good; the sheep on it are in the way.
const PACE = 1.9;

export class Sheep {
  constructor(track, plan, dice) {
    this.kind = 'sheep';
    this.track = track;
    this.plan = plan;
    this.trail = plan.from * track.length;
    this.way = 1;
    this.blocks = Array.from({ length: plan.count ?? 6 }, (_, i) => ({ radius: 0.75, lag: i * 2.3 + dice(), sway: dice() * 6, shove: 0, x: 0, z: 0, y: 0, heading: 0 }));
    for (const one of this.blocks) this.#walk(one);
  }

  #walk(one) {
    const along = this.trail - one.lag * this.way;
    const p0 = this.track.place(along);
    const side = Math.sin(along * 0.085 + one.sway * 0.04) * (p0.half - 1.6) + Math.sin(one.sway) * 0.9;
    const p = this.track.place(along, side);
    const move = Math.hypot(p.x - one.x, p.z - one.z);
    if (move > 0.002 && move < 1) one.heading = Math.atan2(p.x - one.x, p.z - one.z);
    Object.assign(one, { x: p.x, y: p.y, z: p.z });
  }

  step(race, dt) {
    const { length } = this.track;
    this.trail += PACE * this.way * dt;
    if (this.trail > this.plan.to * length) this.way = -1;
    if (this.trail < this.plan.from * length) this.way = 1;
    for (const one of this.blocks) {
      one.shove = Math.max(0, one.shove - dt);
      this.#walk(one);
      race.field.cut(one.x, one.z, one.heading, 1.1, 0.8);
      for (const kart of race.karts) {
        const d = Math.hypot(kart.x - one.x, kart.z - one.z);
        if (one.shove > 0 || d > one.radius + 0.9 || kart.y - one.y > 1.3) continue;
        one.shove = 1.6;
        kart.speed *= 0.55;
        kart.pushX += ((kart.x - one.x) / (d || 1)) * 5;
        kart.pushZ += ((kart.z - one.z) / (d || 1)) * 5;
        race.tell({ kind: 'baa', kart: kart.id, x: one.x, y: one.y, z: one.z });
      }
    }
  }
}
