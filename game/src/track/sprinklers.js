// Lantern Fen's sprinklers swing a jet over the road, and wherever it lands the reeds come back.
// The jet keeps time, so a good lap goes through while it points the other way.
const REACH = [3, 17];
const SWEEP_SECONDS = 9;

export class Sprinklers {
  constructor(track, plan) {
    this.kind = 'sprinklers';
    this.blocks = [];
    this.heads = plan.at.map((share, i) => {
      const along = share * track.length;
      const p = track.place(along);
      const side = (i % 2 === 0 ? 1 : -1) * (p.half + 1.4);
      const q = track.place(along, side);
      return { x: q.x, y: q.y, z: q.z, home: Math.atan2(p.x - q.x, p.z - q.z), aim: 0, phase: i * 2.1, wetX: q.x, wetZ: q.z };
    });
  }

  step(race, dt) {
    for (const head of this.heads) {
      const t = ((race.clock + head.phase) / SWEEP_SECONDS) * Math.PI * 2;
      head.aim = head.home + Math.sin(t) * 1.45;
      const fx = Math.sin(head.aim);
      const fz = Math.cos(head.aim);
      head.wetX = head.x + fx * REACH[1];
      head.wetZ = head.z + fz * REACH[1];
      for (let r = REACH[0]; r <= REACH[1]; r += 2.8) race.field.regrow(head.x + fx * r, head.z + fz * r, 1.9, 1.5 * dt);
      for (const kart of race.karts) {
        const dx = kart.x - head.x;
        const dz = kart.z - head.z;
        const along = dx * fx + dz * fz;
        if (along > 0 && along < REACH[1] + 1 && Math.abs(dx * -fz + dz * fx) < 1.3) kart.wet = 0.8;
      }
    }
  }
}
