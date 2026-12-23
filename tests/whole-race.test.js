// Eight scarecrows race each other home on every track, with nobody at the keyboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KartRace } from '../game/src/race/kart-race.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { TRACKS } from './tracks.js';

function run(track, seed) {
  const race = new KartRace({ track, drivers: SCARECROWS, seed });
  const struck = new Array(8).fill(0);
  let muddle = 0;
  while (!race.over && race.clock < 240) {
    race.step();
    for (const event of race.events) if (event.kind === 'struck') struck[event.kart] += 1;
    if (new Set(race.karts.map((kart) => kart.laps.place)).size !== 8) muddle += 1;
  }
  return { race, struck, muddle };
}

for (const track of TRACKS) {
  test(`${track.plan.name}: everybody gets home and the board is right`, (t) => {
    const { race, struck, muddle } = run(track, 11);
    assert.ok(race.over, 'a kart never finished');
    assert.equal(muddle, 0, 'two karts shared a place');
    const home = race.order.map((kart) => kart.laps.finished);
    assert.deepEqual(home, [...home].sort((a, b) => a - b), 'places do not follow the clock');
    for (const kart of race.karts) {
      assert.equal(kart.laps.times.length, track.plan.laps);
      assert.ok(Math.abs(kart.laps.times.reduce((a, b) => a + b, 0) - kart.laps.finished) < 1e-6, 'laps do not add up to the race');
      assert.equal(kart.laps.best, Math.min(...kart.laps.times));
      assert.equal(kart.spin.count, struck[kart.id], 'a hit turned a kart more or less than once');
    }
    const mean = (lap) => race.karts.reduce((sum, kart) => sum + kart.laps.times[lap], 0) / 8;
    assert.ok(mean(1) < mean(0) - 1, 'the mown second lap should be quicker than the first');
    t.diagnostic(`won in ${home[0].toFixed(1)} s, last home ${(home[7] - home[0]).toFixed(1)} s later, mean laps ${[0, 1, 2].map((lap) => mean(lap).toFixed(1)).join(' / ')}`);
  });
}

test('the same seed is the same race', () => {
  const times = () => run(TRACKS[0], 4).race.karts.map((kart) => kart.laps.finished);
  assert.deepEqual(times(), times());
});
