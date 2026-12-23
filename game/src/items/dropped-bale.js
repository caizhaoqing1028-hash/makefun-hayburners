// A bale kicked off the rack instead of burnt. It bounces to a stop in the lane, ringed in its owner's colour,
// and whoever runs into it stumbles. A kart on fire goes straight through, and the hay feeds its fire.
const LIE_SECONDS = 14;
const BOUNCE_SECONDS = 0.3; // until then it is still in the air, and flies over anybody right behind
const LEAVE_SECONDS = 1.2; // the kart that dropped it gets away first
const KEPT_SPEED = 0.42;
const FED_SECONDS = 0.6;
const REACH = 1.45;

export function dropBale(kart, race) {
  if (kart.rack.bales === 0 || kart.spin.busy || kart.air) return false;
  kart.rack.bales -= 1;
  const x = kart.x - Math.sin(kart.heading) * 2.2;
  const z = kart.z - Math.cos(kart.heading) * 2.2;
  race.things.push({ type: 'bale', id: race.nextThing++, owner: kart.id, x, z, y: race.track.heightAt(x, z), heading: kart.heading, speed: kart.speed * 0.45, age: 0 });
  kart.events.push({ kind: 'drop' });
  return true;
}

export function stepBale(bale, race, dt) {
  bale.age += dt;
  bale.speed *= Math.exp(-4.5 * dt);
  const x = bale.x + Math.sin(bale.heading) * bale.speed * dt;
  const z = bale.z + Math.cos(bale.heading) * bale.speed * dt;
  if (race.track.wallAt(x, z) < -0.7) Object.assign(bale, { x, z, y: race.track.heightAt(x, z) });
  if (bale.age < BOUNCE_SECONDS) return true;
  for (const kart of race.karts) {
    if (kart.laps.finished > 0 || kart.spin.busy || (kart.id === bale.owner && bale.age < LEAVE_SECONDS)) continue;
    if (Math.hypot(kart.x - bale.x, kart.z - bale.z) > REACH || kart.y - bale.y > 1.2) continue;
    const { rack } = kart;
    const fed = rack.burning > 0;
    if (fed) rack.burning += FED_SECONDS;
    else if (kart.spin.shield === 0 && kart.wideDeck === 0) {
      kart.speed *= KEPT_SPEED;
      kart.drift = 0;
      kart.driftTime = 0;
    }
    race.tell({ kind: fed ? 'fed' : 'stumble', kart: kart.id, from: bale.owner, x: bale.x, y: bale.y, z: bale.z });
    return false;
  }
  return bale.age < LIE_SECONDS;
}
