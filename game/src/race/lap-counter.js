// Laps, places and the finish. Progress only counts if it was driven: going backwards over the
// line takes the lap away again, and nobody gets one for turning round on it.
export function startLaps(kart, track) {
  const here = track.locate(kart.x, kart.z);
  const behind = here.along > track.length / 2 ? here.along - track.length : here.along;
  Object.assign(kart.laps, { along: here.along, total: behind, high: behind });
}

export function countLaps(kart, track, clock, lapsToRun) {
  const { laps } = kart;
  const here = track.locate(kart.x, kart.z);
  let moved = here.along - laps.along;
  if (moved > track.length / 2) moved -= track.length;
  if (moved < -track.length / 2) moved += track.length;
  laps.along = here.along;
  laps.total += moved;
  kart.gap = here.gap;
  kart.side = here.side;
  if (laps.finished > 0) return;
  const done = Math.floor(laps.total / track.length);
  if (done > laps.done && laps.total > laps.high) {
    laps.done = done;
    const time = clock - laps.started;
    laps.started = clock;
    laps.times.push(time);
    laps.best = laps.best === 0 ? time : Math.min(laps.best, time);
    if (done >= lapsToRun) {
      laps.finished = clock;
      kart.events.push({ kind: 'finish', time: clock });
    } else kart.events.push({ kind: 'lap', lap: done + 1, time });
  }
  laps.high = Math.max(laps.high, laps.total);
}

const POST = 12; // metres between the posts where everybody's time is taken

/** How many seconds each kart is behind the leader. It is taken at the last post passed, and grows
 *  while the kart is overdue at the next one. `order` runs from first to last, `posts` keeps the times. */
export function timeBehind(order, clock, posts) {
  let most = 0;
  for (const [i, { laps }] of order.entries()) {
    const post = Math.floor(laps.high / POST);
    if (post > laps.post) {
      laps.post = post;
      posts[post] ??= clock;
      laps.late = clock - posts[post];
    }
    const overdue = clock - (posts[laps.post + 1] ?? clock);
    if (i > 0) most = Math.max(most, laps.finished > 0 ? laps.finished - order[0].laps.finished : Math.max(laps.late, overdue));
    laps.behind = most;
  }
}

/** First over the line is first; the rest stand by how far they have come. */
export function placeKarts(karts) {
  const order = [...karts].sort((a, b) => {
    if (a.laps.finished > 0 || b.laps.finished > 0) return (a.laps.finished || Infinity) - (b.laps.finished || Infinity);
    return b.laps.total - a.laps.total;
  });
  order.forEach((kart, i) => {
    const place = i + 1;
    if (kart.laps.place !== place) {
      if (kart.laps.finished === 0) kart.events.push({ kind: place < kart.laps.place ? 'overtook' : 'overtaken', place });
      kart.laps.place = place;
    }
  });
  return order;
}
