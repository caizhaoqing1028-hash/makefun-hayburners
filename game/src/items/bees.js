// Bees: they go for the kart ahead along the cut road. Standing growth hides a kart from them,
// so two seconds of mowing something fresh shakes them off.
const SPEED = 34;
const LIFE = 10;
const HOVER_SECONDS = 0.9;
export const SHAKE_SECONDS = 1.5;

export function sendBees(kart, back, race) {
  const prey = race.karts.find((k) => k.laps.place === kart.laps.place - 1 && k.laps.finished === 0) ?? race.karts.find((k) => k.laps.place === kart.laps.place + 1);
  return { type: 'bees', owner: kart.id, prey: prey ? prey.id : -1, x: kart.x, y: kart.y + 1.6, z: kart.z, left: LIFE, hover: 0, lost: 0 };
}

export function stepBees(bees, race, dt) {
  const { track } = race;
  const prey = race.karts[bees.prey];
  bees.left -= dt;
  if (!prey || bees.left <= 0 || prey.laps.finished > 0) return false;
  const gap = Math.hypot(prey.x - bees.x, prey.z - bees.z);
  let aim = { x: prey.x, z: prey.z };
  if (gap > 24) {
    const here = track.locate(bees.x, bees.z);
    aim = track.place(here.along + 10, here.side * 0.7);
  }
  const d = Math.hypot(aim.x - bees.x, aim.z - bees.z) || 1;
  const near = gap < 5.5;
  const pace = near ? Math.max(2, prey.speed) : Math.max(SPEED, prey.speed * 1.08);
  const go = Math.min(d, pace * dt);
  bees.x += ((aim.x - bees.x) / d) * go;
  bees.z += ((aim.z - bees.z) / d) * go;
  bees.y += (track.heightAt(bees.x, bees.z) + 1.7 - bees.y) * Math.min(1, dt * 6);
  if (gap < 26) {
    const hidden = prey.thick > 0.24;
    bees.lost = hidden ? bees.lost + dt : Math.max(0, bees.lost - dt * 0.5);
    if (bees.lost > SHAKE_SECONDS) {
      race.tell({ kind: 'shaken', kart: prey.id, x: bees.x, y: bees.y, z: bees.z });
      return false;
    }
  }
  bees.hover = near ? bees.hover + dt : 0;
  if (bees.hover > HOVER_SECONDS) {
    race.strike(prey, 'bees', bees.owner);
    return false;
  }
  return true;
}
