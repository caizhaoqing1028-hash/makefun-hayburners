// A time trial: one kart, its own lanes, and the ghost of its best race.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KartRace } from '../game/src/race/kart-race.js';
import { Ghost, GhostPen, GhostShelf } from '../game/src/race/ghost.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { TRACKS } from './tracks.js';

function driveAlone(track, driver = SCARECROWS[0]) {
  const race = new KartRace({ track, drivers: [driver], hero: 0, seed: 1 });
  race.selfDriven = true;
  const [kart] = race.karts;
  const pen = new GhostPen(kart);
  const spots = [];
  while (!race.over && race.clock < 240) {
    race.step();
    if (race.clock >= 0) pen.note();
    if (race.ticks % 50 === 0 && race.clock > 0) spots.push({ clock: race.clock, x: kart.x, z: kart.z });
  }
  return { race, kart, spots, written: pen.done() };
}

for (const track of TRACKS) {
  test(`${track.plan.name}: a kart alone gets round, gets faster on its own lane, and its ghost drives the same race`, () => {
    const { race, kart, spots, written } = driveAlone(track);
    assert.ok(race.over, 'never came home');
    const [first, ...later] = kart.laps.times;
    assert.ok(Math.min(...later) < first - 1, `laps ${kart.laps.times.map((t) => t.toFixed(1)).join(', ')}`);
    const ghost = new Ghost(JSON.parse(JSON.stringify(written)));
    assert.ok(Math.abs(ghost.time - kart.laps.finished) < 0.001);
    const worst = Math.max(...spots.map((s) => Math.hypot(ghost.at(s.clock).x - s.x, ghost.at(s.clock).z - s.z)));
    assert.ok(worst < 1.2, `the ghost strays ${worst.toFixed(2)} m`);
  });
}

test('there is nothing to pick up in a time trial but what hangs in the short cuts', () => {
  const race = new KartRace({ track: TRACKS[0], drivers: [SCARECROWS[0]], hero: 0 });
  assert.equal(race.pickups.hoops.length, TRACKS[0].gaps.length);
});

test('only a faster race takes the ghost\'s place', () => {
  const shelf = new GhostShelf();
  const race = (time) => ({ crow: 'burl', laps: [time / 3, (time / 3) * 2, time], notes: [0, 0, 0, 100, 0, 0] });
  assert.equal(shelf.keep('here', race(100)), true);
  assert.equal(shelf.keep('here', race(101)), false);
  assert.equal(shelf.of('here').time, 100);
  assert.equal(shelf.keep('here', race(99)), true);
  assert.equal(shelf.of('here').time, 99);
  assert.equal(shelf.of('elsewhere'), null);
});
