// Karts lean on each other and slide along walls. Nothing here spins anybody.
const BODY = 0.95;
const WALL_GAP = 0.85;

export function bumpKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d > BODY * 2 || d < 1e-4 || Math.abs(a.y - b.y) > 1.4) continue;
      const share = a.build.weight / (a.build.weight + b.build.weight);
      const nx = dx / d;
      const nz = dz / d;
      const over = BODY * 2 - d;
      a.x -= nx * over * (1 - share);
      a.z -= nz * over * (1 - share);
      b.x += nx * over * share;
      b.z += nz * over * share;
      const closing = (Math.sin(a.heading) * a.speed - Math.sin(b.heading) * b.speed) * nx + (Math.cos(a.heading) * a.speed - Math.cos(b.heading) * b.speed) * nz;
      const shove = Math.min(7, 1.5 + Math.max(0, closing) * 0.45) * (a.wideDeck > 0 || b.wideDeck > 0 ? 1.8 : 1);
      a.pushX -= nx * shove * (1 - share);
      a.pushZ -= nz * shove * (1 - share);
      b.pushX += nx * shove * share;
      b.pushZ += nz * shove * share;
      if (closing > 2.5) a.events.push({ kind: 'knock', with: b.id, hard: Math.min(1, closing / 12) });
    }
  }
}

/** Slides a kart along the wall, taking speed for how squarely it was met. */
export function slideOnWall(kart, track, dt) {
  const deep = track.wallAt(kart.x, kart.z) + WALL_GAP;
  if (deep <= 0) {
    kart.scrape = 0;
    return;
  }
  const n = track.wallNormal(kart.x, kart.z);
  kart.x += n.x * deep;
  kart.z += n.z * deep;
  if (kart.spin.busy) return;
  const fx = Math.sin(kart.heading) * Math.sign(kart.speed || 1);
  const fz = Math.cos(kart.heading) * Math.sign(kart.speed || 1);
  const square = Math.max(0, -(fx * n.x + fz * n.z));
  if (square > 0.02) {
    const along = Math.atan2(fx + n.x * square * 1.15, fz + n.z * square * 1.15);
    const here = Math.atan2(fx, fz);
    const swing = Math.atan2(Math.sin(along - here), Math.cos(along - here));
    kart.heading += swing * Math.min(1, 12 * dt);
    if (kart.scrape === 0 && square > 0.3) kart.events.push({ kind: 'wall', hard: square });
    kart.speed *= kart.scrape === 0 ? 1 - 0.55 * square * square : 1 - 1.1 * square * dt;
  }
  if (square > 0.5) {
    kart.drift = 0;
    kart.driftTime = 0;
  }
  kart.scrape += dt;
}
