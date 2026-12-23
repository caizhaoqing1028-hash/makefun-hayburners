// The first bale of a race: burnt on the word, wasted before it, kept after it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KartRace } from '../game/src/race/kart-race.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { TRACKS } from './tracks.js';

/** Drives one kart straight off the line and lets go of the drift key at `letGo`. */
function start(letGo) {
  const race = new KartRace({ track: TRACKS[0], drivers: [SCARECROWS[0]], hero: 0 });
  const heard = [];
  while (race.clock < 1.5) {
    race.step({ steer: 0, gas: 1, brake: 0, drift: race.clock > -1 && race.clock < letGo, use: false, back: false, drop: false });
    heard.push(...race.events.map((e) => e.kind));
  }
  const [kart] = race.karts;
  return { heard, bales: kart.rack.bales, way: kart.laps.total };
}

test('let go on the word and the bale burns; too early wastes it, too late keeps it', () => {
  const plain = start(-9);
  const sharp = start(0.05);
  const early = start(-0.4);
  const late = start(0.6);
  assert.ok(sharp.heard.includes('burn') && sharp.bales === 0);
  assert.ok(sharp.way > plain.way + 5, `only ${(sharp.way - plain.way).toFixed(1)} m ahead`);
  assert.ok(early.heard.includes('cough') && early.bales === 0);
  assert.ok(Math.abs(early.way - plain.way) < 0.5);
  assert.equal(late.bales, 1);
  assert.ok(!late.heard.includes('burn'));
});

test('the others try it too, and not all of them get it right', () => {
  let burnt = 0;
  let wasted = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const race = new KartRace({ track: TRACKS[0], drivers: SCARECROWS, seed });
    while (race.clock < 0.5) {
      race.step();
      burnt += race.events.filter((e) => e.kind === 'burn').length;
      wasted += race.events.filter((e) => e.kind === 'cough').length;
    }
  }
  assert.ok(burnt > 24 && burnt < 72, `${burnt} of 96 starts caught fire`);
  assert.ok(wasted > 2 && wasted < 30, `${wasted} of 96 smoked away`);
});
