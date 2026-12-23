// Roller: a big round bale let loose. It runs down the cut lane, because growth stops it,
// so a kart that hears it can dive into the uncut and let it pass.
const SPEED = 37;
const LIFE = 6.5;
export const ROLLER_RADIUS = 1.05;

export function throwRoller(kart, back) {
  const turn = back ? Math.PI : 0;
  const heading = kart.heading + turn;
  const reach = back ? 3 : 3.4;
  return {
    type: 'roller',
    owner: kart.id,
    x: kart.x + Math.sin(heading) * reach,
    y: kart.y,
    z: kart.z + Math.cos(heading) * reach,
    heading,
    way: back ? -1 : 1,
    speed: back ? 16 : Math.max(SPEED, kart.speed + 7),
    left: LIFE,
    rolled: 0,
  };
}

export function stepRoller(roller, race, dt) {
  const { track, field } = race;
  roller.left -= dt;
  const here = track.locate(roller.x, roller.z);
  const ahead = track.place(here.along + 9 * roller.way, here.side);
  let wanted = Math.atan2(ahead.x - roller.x, ahead.z - roller.z);
  // Feels left and right for the lower growth.
  let best = Infinity;
  let lane = 0;
  for (let k = -2; k <= 2; k++) {
    const a = wanted + k * 0.13;
    const thick = field.thicknessAt(roller.x + Math.sin(a) * 5, roller.z + Math.cos(a) * 5) + field.thicknessAt(roller.x + Math.sin(a) * 9, roller.z + Math.cos(a) * 9);
    const cost = thick + Math.abs(k) * 0.04;
    if (cost < best) {
      best = cost;
      lane = k;
    }
  }
  wanted += lane * 0.13;
  const swing = Math.atan2(Math.sin(wanted - roller.heading), Math.cos(wanted - roller.heading));
  roller.heading += Math.max(-2.6 * dt, Math.min(2.6 * dt, swing));
  const thick = field.thicknessAt(roller.x, roller.z);
  roller.speed -= (thick > 0.2 ? 15 : 0.8) * dt;
  roller.x += Math.sin(roller.heading) * roller.speed * dt;
  roller.z += Math.cos(roller.heading) * roller.speed * dt;
  roller.rolled += (roller.speed * dt) / ROLLER_RADIUS;
  roller.y = track.heightAt(roller.x, roller.z);
  const deep = track.wallAt(roller.x, roller.z) + ROLLER_RADIUS;
  if (deep > 0) {
    const n = track.wallNormal(roller.x, roller.z);
    roller.x += n.x * deep;
    roller.z += n.z * deep;
  }
  for (const kart of race.karts) {
    if (kart.id === roller.owner && roller.left > LIFE - 0.6) continue;
    if (Math.hypot(kart.x - roller.x, kart.z - roller.z) > ROLLER_RADIUS + 0.75 || kart.y - roller.y > 1.6) continue;
    const landed = race.strike(kart, 'roller', roller.owner);
    race.tell({ kind: 'burst', x: roller.x, y: roller.y, z: roller.z, landed });
    return false;
  }
  if (roller.left <= 0 || roller.speed < 3) {
    race.tell({ kind: 'burst', x: roller.x, y: roller.y, z: roller.z, landed: false });
    return false;
  }
  return true;
}
