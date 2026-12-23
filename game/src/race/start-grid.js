// Eight karts in pairs behind the line.
const ROW = 5.2;
const SIDE = 2.9;

export function gridSpot(track, slot) {
  const row = Math.floor(slot / 2);
  const left = slot % 2 === 0;
  const p = track.place(-4 - row * ROW - (left ? 0 : 2.1), left ? -SIDE : SIDE);
  return { x: p.x, y: p.y, z: p.z, heading: p.heading };
}
