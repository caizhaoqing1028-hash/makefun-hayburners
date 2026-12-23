// Bramble seed: lands on the lane ahead (or just behind), shows its ring for a second,
// then a thicket stands there and the lane round it is grown back.
const THROW = 40;
const SPROUT_SECONDS = 1.0;
const STAND_SECONDS = 9;
export const BRAMBLE_RADIUS = 2.3;

export function throwBramble(kart, back, race) {
  const { track, field } = race;
  const here = track.locate(kart.x, kart.z);
  let spot;
  if (back) spot = { x: kart.x - Math.sin(kart.heading) * 4.5, z: kart.z - Math.cos(kart.heading) * 4.5 };
  else {
    // Aims for the most-used cut lane at that distance.
    let best = Infinity;
    for (let side = -4.5; side <= 4.5; side += 1.5) {
      const p = track.place(here.along + THROW, side);
      const score = field.thicknessAt(p.x, p.z) + Math.abs(side - here.side) * 0.01;
      if (score < best) {
        best = score;
        spot = p;
      }
    }
  }
  return { type: 'bramble', owner: kart.id, x: spot.x, z: spot.z, y: track.heightAt(spot.x, spot.z), fromX: kart.x, fromY: kart.y + 1, fromZ: kart.z, sprout: back ? SPROUT_SECONDS * 0.45 : SPROUT_SECONDS, wait: back ? SPROUT_SECONDS * 0.45 : SPROUT_SECONDS, left: STAND_SECONDS, size: 0 };
}

export function stepBramble(bramble, race, dt) {
  if (bramble.sprout > 0) {
    bramble.sprout -= dt;
    if (bramble.sprout <= 0) {
      race.field.regrow(bramble.x, bramble.z, 5.5, 1);
      race.tell({ kind: 'sprout', x: bramble.x, y: bramble.y, z: bramble.z });
    }
    return true;
  }
  bramble.left -= dt;
  bramble.size = Math.min(1, bramble.size + dt * 5, bramble.left * 2);
  for (const kart of race.karts) {
    if (Math.hypot(kart.x - bramble.x, kart.z - bramble.z) > BRAMBLE_RADIUS * 0.8 + 0.6 || kart.y - bramble.y > 1.9) continue;
    if (kart.wideDeck > 0) bramble.left = 0; // the wide deck mows it
    else if (!race.strike(kart, 'bramble', bramble.owner)) continue;
    race.tell({ kind: 'snap', x: bramble.x, y: bramble.y, z: bramble.z });
    return false;
  }
  return bramble.left > 0;
}
