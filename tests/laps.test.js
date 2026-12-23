// Laps and places: only road that was driven counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startLaps, countLaps, placeKarts } from '../game/src/race/lap-counter.js';
import { KartRace } from '../game/src/race/kart-race.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { placesByLap } from '../game/src/menus/lap-chart.js';
import { TRACKS } from './tracks.js';

const kartAt = (track, along, id = 0) => {
  const kart = { id, events: [], laps: { done: 0, along: 0, total: 0, times: [], started: 0, place: id + 1, finished: 0, best: 0 } };
  Object.assign(kart, track.place(along));
  startLaps(kart, track);
  return kart;
};

/** Moves a kart along the road in short hops, as if driven. */
function go(kart, track, from, to, clock = 0) {
  const step = from < to ? 4 : -4;
  for (let s = from; step > 0 ? s <= to : s >= to; s += step) {
    clock += 0.15;
    Object.assign(kart, track.place(s));
    countLaps(kart, track, clock, 3);
  }
  return clock;
}

for (const track of TRACKS) {
  const long = track.length;
  test(`${track.plan.name}: three times round is three laps and a finish`, () => {
    const kart = kartAt(track, long - 20);
    go(kart, track, -20, long * 3 + 10);
    assert.equal(kart.laps.times.length, 3);
    assert.ok(kart.laps.finished > 0);
    assert.equal(kart.events.filter((event) => event.kind === 'finish').length, 1);
  });

  test(`${track.plan.name}: rocking over the line or driving backwards earns nothing`, () => {
    const kart = kartAt(track, long - 20);
    let clock = go(kart, track, -20, 12);
    for (let i = 0; i < 4; i++) {
      clock = go(kart, track, 12, -16, clock);
      clock = go(kart, track, -16, 12, clock);
    }
    assert.equal(kart.laps.done, 0);
    clock = go(kart, track, 12, -long - 30, clock);
    assert.equal(kart.laps.done, 0);
    clock = go(kart, track, -long - 30, long - 10, clock);
    assert.equal(kart.laps.done, 0, 'the lap taken back has to be driven again');
    go(kart, track, long - 10, long + 10, clock);
    assert.equal(kart.laps.done, 1);
  });
}

test('first over the line stays first, whatever happens behind', () => {
  const track = TRACKS[0];
  const [a, b, c] = [0, 1, 2].map((id) => kartAt(track, 40 + id * 10, id));
  a.laps.finished = 90;
  c.laps.finished = 91;
  assert.deepEqual(placeKarts([a, b, c]).map((kart) => kart.id), [0, 2, 1]);
  b.laps.total = 99999;
  assert.deepEqual(placeKarts([a, b, c]).map((kart) => kart.id), [0, 2, 1]);
});

test('the chart after a race shows the places that were driven', () => {
  const race = new KartRace({ track: TRACKS[0], drivers: SCARECROWS, seed: 5 });
  const crossed = [new Map(), new Map(), new Map()]; // lap by lap, when each kart came over the line
  while (!race.over && race.clock < 200) {
    race.step();
    for (const kart of race.karts) if (kart.events.some((e) => e.kind === 'lap' || e.kind === 'finish')) crossed[kart.laps.done - 1].set(kart.id, race.clock);
  }
  const [grid, ...laps] = placesByLap(race);
  assert.deepEqual(grid, [0, 1, 2, 3, 4, 5, 6, 7], 'the grid comes first');
  laps.forEach((ids, lap) => {
    assert.equal(new Set(ids).size, 8);
    const clocks = ids.map((id) => crossed[lap].get(id));
    assert.deepEqual(clocks, [...clocks].sort((a, b) => a - b), `lap ${lap + 1} is out of order`);
  });
});

test('the seconds on the running order grow from the leader to the last, and end as the gaps at the line', () => {
  const race = new KartRace({ track: TRACKS[1], drivers: SCARECROWS, seed: 9 });
  while (!race.over && race.clock < 240) {
    race.step();
    if (race.clock < 6 || race.ticks % 30) continue;
    const gaps = race.order.map((kart) => kart.laps.behind);
    assert.equal(gaps[0], 0, 'nobody is ahead of the leader');
    assert.deepEqual(gaps, [...gaps].sort((a, b) => a - b), `out of order at ${race.clock.toFixed(1)} s`);
  }
  const [first] = race.order;
  for (const kart of race.order) assert.ok(Math.abs(kart.laps.behind - (kart.laps.finished - first.laps.finished)) < 1e-6);
});
