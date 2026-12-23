// Every item can be seen or heard coming, and the growth is the way out of most of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KartRace, TICK } from '../game/src/race/kart-race.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { stepBramble, throwBramble } from '../game/src/items/bramble.js';
import { sendBees, stepBees, SHAKE_SECONDS } from '../game/src/items/bees.js';
import { throwRoller, stepRoller } from '../game/src/items/roller.js';
import { sendRain, stepRain } from '../game/src/items/rain-cloud.js';
import { TRACKS } from './tracks.js';

const track = TRACKS[0];

/** A race with the first two karts alone on a straight, one behind the other. */
function pair(apart) {
  const race = new KartRace({ track, drivers: SCARECROWS, seed: 3 });
  const [front, back] = race.karts;
  for (const kart of race.karts) Object.assign(kart, track.place(500 + kart.id * 12));
  Object.assign(front, track.place(70 + apart), { speed: 25 });
  Object.assign(back, track.place(70), { speed: 25 });
  race.karts.forEach((kart, i) => {
    kart.laps.place = i + 1;
  });
  for (let s = 40; s < 260; s += 1) {
    const p = track.place(s);
    race.field.cut(p.x, p.z, p.heading, 4, 2);
  }
  return { race, front, back };
}

test('a bramble shows its ring for a second before it can catch anybody', () => {
  const { race, back } = pair(60);
  const bramble = throwBramble(back, false, race);
  Object.assign(race.karts[2], { x: bramble.x, y: bramble.y, z: bramble.z });
  let seen = 0;
  while (race.karts[2].spin.count === 0 && seen < 5) {
    stepBramble(bramble, race, TICK);
    seen += TICK;
  }
  assert.ok(seen > 0.95 && seen < 1.3, `caught after ${seen.toFixed(2)} s`);
});

test('bees hang round a kart before they sting, and standing growth hides it from them', () => {
  const sting = pair(5);
  const bees = sendBees(sting.back, false, sting.race);
  let hover = 0;
  while (sting.front.spin.count === 0 && hover < 5) {
    stepBees(bees, sting.race, TICK);
    hover += TICK;
  }
  assert.ok(hover > 0.85 && hover < 1.6, `stung after ${hover.toFixed(2)} s`);

  const hide = pair(20);
  const lost = sendBees(hide.back, false, hide.race);
  hide.front.thick = 0.5;
  let seconds = 0;
  while (stepBees(lost, hide.race, TICK) && seconds < 8) {
    seconds += TICK;
    const p = track.locate(hide.front.x, hide.front.z);
    Object.assign(hide.front, track.place(p.along + 24 * TICK));
  }
  assert.equal(hide.front.spin.count, 0, 'stung in the growth');
  assert.ok(seconds < SHAKE_SECONDS + 1.5);
});

test('a roller runs on down a mown lane and gives up in standing growth', () => {
  const metres = (mown) => {
    const { race, back } = pair(150);
    if (!mown) for (let s = 40; s < 260; s += 3) race.field.regrow(track.place(s).x, track.place(s).z, 9, 1);
    const roller = throwRoller(back, false);
    let going = 0;
    while (stepRoller(roller, race, TICK) && going < 6) going += TICK;
    return Math.hypot(roller.x - back.x, roller.z - back.z);
  };
  assert.ok(metres(true) > 100, 'stopped on the lane');
  assert.ok(metres(false) < 60, 'rolled straight through the growth');
});

test('rain finds the leader and brings the lane back', () => {
  const { race, front, back } = pair(30);
  const cloud = sendRain(back, false, race);
  assert.equal(cloud.prey, front.id);
  const ahead = track.place(track.locate(front.x, front.z).along + 16);
  assert.ok(race.field.isCut(ahead.x, ahead.z));
  for (let t = 0; t < 2; t += TICK) stepRain(cloud, race, TICK);
  assert.equal(race.field.isCut(ahead.x, ahead.z), false, 'the lane is still mown');
});
