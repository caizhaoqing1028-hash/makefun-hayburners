// The big bends have two good answers: the cut lane is quicker, the standing growth outside pays in hay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { secondLap, bendsOf, drive } from './pilot.js';
import { BALE } from '../game/src/growth/hay-rack.js';
import { TRACKS } from './tracks.js';

for (const track of TRACKS) {
  const wrap = (s) => ((s % track.length) + track.length) % track.length;
  const lane = (s) => track.racingLine[Math.floor(wrap(s) / track.step) % track.count];
  const bends = bendsOf(track).filter((bend) => bend.to - bend.from > 24).sort((a, b) => b.tightest - a.tightest).slice(0, 4);
  test(`${track.plan.name}: lane or hay in its four tightest long bends`, (t) => {
    let gained = 0;
    for (const bend of bends) {
      const span = { from: bend.from - 34, to: bend.to + 60 };
      const room = track.place(bend.middle).half - 1.5;
      const drift = drive(track, secondLap(track), { ...span, sideAt: lane });
      const grip = drive(track, secondLap(track), { ...span, sideAt: lane, slide: false });
      const wide = drive(track, secondLap(track), { ...span, sideAt: () => -bend.hand * room });
      t.diagnostic(`at ${bend.middle.toFixed(0)} m: lane drifting ${drift.seconds.toFixed(2)} s, lane gripping ${grip.seconds.toFixed(2)} s, wide through the growth ${wide.seconds.toFixed(2)} s for ${(wide.hay / BALE).toFixed(1)} bales`);
      gained += grip.seconds - drift.seconds;
      assert.ok(wide.seconds > drift.seconds + 0.3, 'growth should cost time');
      assert.ok(wide.hay > BALE * 1.5, 'growth should fill the rack');
    }
    assert.ok(gained > 0.8, 'drifting on hay should beat plain grip over a lap');
  });
}
