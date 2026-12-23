// Rain cloud: finds the leader, hangs just ahead and brings the growth back under the rain,
// so the kart in front has to mow its lane all over again.
const LIFE = 6;
export const RAIN_RADIUS = 5;

export function sendRain(kart, back, race) {
  const leader = race.karts.find((k) => k.laps.place === 1);
  const under = leader.id === kart.id ? race.karts.find((k) => k.laps.place === 2) ?? leader : leader;
  return { type: 'rain', owner: kart.id, prey: under.id, x: kart.x, y: kart.y + 9, z: kart.z, left: LIFE, there: false };
}

export function stepRain(cloud, race, dt) {
  const prey = race.karts[cloud.prey];
  if (prey.laps.finished > 0) return false;
  const here = race.track.locate(prey.x, prey.z);
  const over = race.track.place(here.along + 11 + prey.speed * 0.25, here.side * 0.8);
  const d = Math.hypot(over.x - cloud.x, over.z - cloud.z);
  const go = Math.min(d, (cloud.there ? 46 : 95) * dt);
  cloud.x += ((over.x - cloud.x) / (d || 1)) * go;
  cloud.z += ((over.z - cloud.z) / (d || 1)) * go;
  cloud.y += (over.y + 7.5 - cloud.y) * Math.min(1, dt * 3);
  if (d < 6) cloud.there = true;
  if (!cloud.there) return true;
  cloud.left -= dt;
  race.field.regrow(cloud.x, cloud.z, RAIN_RADIUS, 3.4 * dt);
  for (const kart of race.karts) if (Math.hypot(kart.x - cloud.x, kart.z - cloud.z) < RAIN_RADIUS) kart.wet = 0.5;
  return cloud.left > 0;
}
