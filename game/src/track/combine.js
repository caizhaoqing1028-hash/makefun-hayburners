// Harvest Mile's combine never leaves the road: it trundles round the lap the same way as the race
// and leaves a clean road the width of its header behind it. Follow it, then get past it.
const PACE = 8.5;
const HEADER = 6;

export class Combine {
  constructor(track, plan) {
    this.kind = 'combine';
    this.track = track;
    this.along = plan.at * track.length;
    this.rang = new Map(); // when each kart last ran into the tin, so it rings once a bump
    this.blocks = [{ radius: 2.5, flank: 6, x: 0, z: 0, y: 0, heading: 0, reel: 0 }];
    this.#roll(0);
  }

  #roll(dt) {
    const one = this.blocks[0];
    this.along = (this.along + PACE * dt) % this.track.length;
    const side = Math.sin((this.along / this.track.length) * Math.PI * 6) * 2.6;
    const p = this.track.place(this.along, side);
    const q = this.track.place(this.along + 3, side);
    Object.assign(one, { x: p.x, y: p.y, z: p.z, heading: Math.atan2(q.x - p.x, q.z - p.z), reel: one.reel + dt * 5 });
  }

  step(race, dt) {
    this.#roll(dt);
    const one = this.blocks[0];
    const fx = Math.sin(one.heading);
    const fz = Math.cos(one.heading);
    race.field.cut(one.x + fx * 3.6, one.z + fz * 3.6, one.heading, HEADER, 1);
    for (const kart of race.karts) {
      if (kart.y - one.y > 3) continue;
      // A long body: two circles, front and back.
      for (const reach of [2, -1.6]) {
        const cx = one.x + fx * reach;
        const cz = one.z + fz * reach;
        const dx = kart.x - cx;
        const dz = kart.z - cz;
        const d = Math.hypot(dx, dz) || 1;
        const over = one.radius + 0.8 - d;
        if (over <= 0) continue;
        kart.x += (dx / d) * over;
        kart.z += (dz / d) * over;
        const square = -(Math.sin(kart.heading) * dx + Math.cos(kart.heading) * dz) / d;
        if (square > 0.3 && kart.speed > PACE) {
          kart.speed = Math.max(PACE * 0.8, kart.speed * (1 - 0.6 * square));
          if (race.clock - (this.rang.get(kart.id) ?? -9) > 0.8) race.tell({ kind: 'clang', kart: kart.id, x: kart.x, y: kart.y, z: kart.z });
          this.rang.set(kart.id, race.clock);
        }
      }
    }
  }
}
