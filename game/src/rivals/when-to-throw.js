// When a rival lets its item go: each kind waits for the moment it is good for.
export function whenToThrow(mind, dt) {
  const { kart, race, stick, temper, dice } = mind;
  stick.use = false;
  stick.back = false;
  if (!kart.item) {
    mind.held = 0;
    return;
  }
  mind.held = (mind.held ?? 0) + dt;
  if (mind.held < 1.2 + (1 - temper.spite) * 2.5) return;
  const near = (ahead) => {
    let best = Infinity;
    for (const other of race.karts) {
      const d = other.laps.total - kart.laps.total;
      if (other !== kart && other.laps.finished === 0 && (ahead ? d > 4 : d < -4)) best = Math.min(best, Math.abs(d));
    }
    return best;
  };
  const front = near(true);
  const behind = near(false);
  const late = mind.held > 9;
  let go = false;
  if (kart.item === 'roller') {
    if (front < 34 && Math.abs(kart.wheel) < 0.35) go = true;
    else if (behind < 14 && kart.laps.place <= 2) go = stick.back = true;
  } else if (kart.item === 'bramble') {
    if (behind < 16 && kart.laps.place <= 3) go = stick.back = true;
    else if (front > 24 && front < 60) go = true;
  } else if (kart.item === 'bees') go = kart.laps.place > 1 && front < 90;
  else if (kart.item === 'rain') go = kart.laps.place > 2 || behind < 25;
  else if (kart.item === 'deck') go = kart.thick > 0.2 || late;
  if ((go || late) && dice() < 4 * dt) stick.use = true;
}
