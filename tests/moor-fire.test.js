// The heath fire on Cinder Moor: it lights every bale at once, leaves nothing to mow behind it,
// and is waiting on the last straight when the first kart comes home.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KartRace, TICK } from '../game/src/race/kart-race.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { CELL, CELLS } from '../game/src/growth/mow-field.js';
import { FIELD } from '../game/src/track/track-shape.js';
import { TRACKS } from './tracks.js';

const moor = TRACKS.find((track) => track.plan.helper?.kind === 'moorfire');
const newRace = (seed) => new KartRace({ track: moor, drivers: SCARECROWS, seed });

/** Puts one kart on this side of the line (+ is the heather) and tells what the fire made of it. */
function stand(race, side, clock) {
  const [kart] = race.karts;
  Object.assign(kart, { x: race.helper.lineAt(0) + side, z: 0 });
  race.clock = clock;
  kart.events.length = 0;
  race.helper.step(race, TICK);
  return kart.events.map(({ kind, bales, fire }) => (fire ? `lit ${bales}` : kind));
}

test('driving through the fire lights the whole rack at once, and an empty rack gets nothing', () => {
  const race = newRace(1);
  const [kart] = race.karts;
  kart.rack.bales = 3;
  assert.deepEqual(stand(race, 4, 10), []);
  assert.deepEqual(stand(race, -4, 10.2), ['lit 3']);
  assert.equal(kart.rack.bales, 0);
  assert.ok(kart.rack.burning > 2.4, `${kart.rack.burning} s of fire`);
  assert.deepEqual(stand(race, -4, 10.4), [], 'still on the ash and lit again');
  assert.deepEqual(stand(race, 4, 12.5), ['singe']);
});

test('rocking to and fro across the line does not light the rack twice', () => {
  const race = newRace(1);
  const [kart] = race.karts;
  kart.rack.bales = 1;
  stand(race, 4, 10);
  assert.deepEqual(stand(race, -4, 10.1), ['lit 1']);
  kart.rack.bales = 3;
  assert.deepEqual(stand(race, 4, 10.6), []);
  assert.equal(kart.rack.bales, 3);
});

test('nothing is left to mow behind the fire, and there is plenty in front of it', () => {
  const race = newRace(5);
  for (let t = 0; t < 40; t += TICK) race.helper.step(race, TICK);
  let behind = 0;
  let ahead = 0;
  for (let j = 0; j < CELLS; j++) {
    const line = race.helper.lineAt((j + 0.5) * CELL - FIELD / 2);
    for (let i = 0; i < CELLS; i++) {
      const x = (i + 0.5) * CELL - FIELD / 2;
      if (x < line - 2) behind += race.field.grown[j * CELLS + i];
      else if (x > line) ahead += race.field.grown[j * CELLS + i];
    }
  }
  assert.equal(behind, 0);
  assert.ok(ahead > 1000, `${ahead} left to mow`);
});

test('the fire only ever walks forwards, and the first kart home drives through it on the last straight', (t) => {
  const found = [];
  for (const seed of [2, 9, 14]) {
    const race = newRace(seed);
    let front = race.helper.front;
    let left = null;
    do {
      race.step();
      assert.ok(race.helper.front >= front, 'the line walked back');
      front = race.helper.front;
      const [first] = race.order;
      const toGo = moor.length * moor.plan.laps - first.laps.total;
      if (left === null && toGo < 200 && race.helper.isAsh(first.x, first.z)) left = toGo;
    } while (race.order[0].laps.finished === 0 && race.clock < 240);
    assert.ok(left > 30 && left < 120, `met the fire ${left} m before the finish`);
    found.push(left.toFixed(0));
  }
  t.diagnostic(`the winner met the fire ${found.join(', ')} m before the finish`);
});
