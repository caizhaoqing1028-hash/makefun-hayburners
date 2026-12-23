// When a rival spends a bale on the kart behind: hay to spare, a clear head,
// and somebody closing in along the same lane.
const CLOSE = { from: 14, to: 30 }; // metres behind
const SAME_LANE = 1.8;

export function whenToDrop(mind, dt) {
  const { kart, race, stick, temper, dice } = mind;
  stick.drop = false;
  mind.patience = Math.max(0, (mind.patience ?? 5) - dt);
  if (mind.patience > 0 || kart.rack.bales < 2 || kart.drift !== 0 || kart.rack.burning > 0) return;
  const chased = race.karts.some((other) => {
    const behind = kart.laps.total - other.laps.total;
    return other !== kart && other.laps.finished === 0 && behind > CLOSE.from && behind < CLOSE.to && Math.abs(other.side - kart.side) < SAME_LANE;
  });
  if (!chased || dice() > (0.25 + temper.spite) * dt) return;
  stick.drop = true;
  mind.patience = 9 + dice() * 9;
}
