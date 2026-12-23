// Every gap in the hedges: the first one through pays for it, and once it is mown it is the quicker way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { secondLap, roadPoints, gapPoints, follow } from './pilot.js';
import { TRACKS } from './tracks.js';

for (const track of TRACKS) {
  for (const gap of track.gaps) {
    test(`${gap.name} costs time closed and saves time open`, (t) => {
      const [from, to] = [gap.from - 40, gap.to + 50];
      const road = follow(track, secondLap(track), roadPoints(track, from, to)).seconds;
      const field = secondLap(track);
      const way = gapPoints(track, gap, from, to);
      const closed = follow(track, field, way).seconds;
      const open = follow(track, field, way).seconds;
      t.diagnostic(`road ${road.toFixed(2)} s, first through ${closed.toFixed(2)} s, once open ${open.toFixed(2)} s`);
      assert.ok(closed > road + 0.25, 'the first through should lose time');
      assert.ok(open < road - 0.5, 'an open gap should be worth finding');
      assert.ok(open > road - 3, 'a gap must not make the road pointless');
      assert.ok(Math.abs(road - open - gap.saves) < 0.1, `the seconds the game promises are the seconds measured, ${(road - open).toFixed(2)}`);
    });
  }
}
