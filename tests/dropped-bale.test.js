// Every bale is one choice: burn it for speed, or drop it in somebody's way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KartRace, TICK } from '../game/src/race/kart-race.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { dropBale, stepBale } from '../game/src/items/dropped-bale.js';
import { TRACKS } from './tracks.js';

const track = TRACKS[0];
const DRIVE = { steer: 0, gas: 1, brake: 0, drift: false };

/** Two karts on a mown straight, the second one so many metres behind, and nobody else near. */
function follow(apart, { bales = 2 } = {}) {
  const race = new KartRace({ track, drivers: SCARECROWS, seed: 3 });
  for (const kart of race.karts) Object.assign(kart, track.place(500 + kart.id * 12));
  const [front, back] = race.karts;
  Object.assign(front, track.place(60 + apart), { speed: 26 });
  Object.assign(back, track.place(60), { speed: 26 });
  front.rack.bales = bales;
  for (let s = 40; s < 260; s += 1) {
    const p = track.place(s);
    race.field.cut(p.x, p.z, p.heading, 6, 2);
  }
  return { race, front, back };
}

/** Drives the second kart at whatever lies on the road until it has met it or gone by. */
function runInto(race, back, seconds = 2) {
  let slowest = Infinity;
  let met = null;
  for (let t = 0; t < seconds; t += TICK) {
    race.events.length = 0;
    const bale = race.things[0];
    if (bale) back.heading = Math.atan2(bale.x - back.x, bale.z - back.z);
    back.step(DRIVE, track, race.field, TICK);
    race.things = race.things.filter((thing) => stepBale(thing, race, TICK));
    met ??= race.events.find((event) => event.kart === back.id)?.kind ?? null;
    slowest = Math.min(slowest, back.speed);
    if (met) break;
  }
  return { met, slowest };
}

test('a dropped bale leaves the rack and lies behind the kart, and an empty rack drops nothing', () => {
  const { race, front } = follow(14, { bales: 1 });
  assert.equal(dropBale(front, race), true);
  assert.equal(front.rack.bales, 0);
  const [bale] = race.things;
  const ahead = (bale.x - front.x) * Math.sin(front.heading) + (bale.z - front.z) * Math.cos(front.heading);
  assert.ok(ahead < -2, `the bale is ${ahead.toFixed(1)} m ahead of the kart`);
  assert.equal(dropBale(front, race), false);
  assert.equal(race.things.length, 1);
});

test('whoever runs into a bale stumbles, but does not spin', () => {
  const { race, front, back } = follow(16);
  dropBale(front, race);
  const { met, slowest } = runInto(race, back);
  assert.equal(met, 'stumble');
  assert.ok(slowest < 13 && slowest > 8, `slowed to ${slowest.toFixed(1)} m/s`);
  assert.equal(back.spin.count, 0);
  assert.equal(race.things.length, 0, 'the bale is still lying there');
});

test('a kart on fire goes straight through a bale and burns for longer', () => {
  const { race, front, back } = follow(16);
  dropBale(front, race);
  back.rack.bales = 2;
  back.rack.burn(2);
  const { met, slowest } = runInto(race, back);
  assert.equal(met, 'fed');
  assert.ok(slowest > 25, `slowed to ${slowest.toFixed(1)} m/s`);
  assert.ok(back.rack.burning > 1.4, `${back.rack.burning.toFixed(2)} s of fire left`);
});

test('a kart right on the tail gets under the bale while it is still in the air', () => {
  const { race, front, back } = follow(4);
  dropBale(front, race);
  const bale = race.things[0];
  Object.assign(back, { x: bale.x, z: bale.z });
  for (let t = 0; t < 0.25; t += TICK) stepBale(bale, race, TICK);
  assert.equal(back.speed, 26);
});

test('rivals drop bales now and then, and some of them catch somebody', () => {
  let dropped = 0;
  let met = 0;
  for (const seed of [3, 8]) {
    const race = new KartRace({ track, drivers: SCARECROWS, seed });
    while (!race.over && race.clock < 200) {
      race.step();
      for (const event of race.events) {
        if (event.kind === 'drop') dropped += 1;
        if (event.kind === 'stumble' || event.kind === 'fed') met += 1;
      }
    }
  }
  assert.ok(dropped >= 6 && dropped <= 60, `${dropped} bales dropped in two races`);
  assert.ok(met >= 1 && met < dropped, `${met} of ${dropped} caught somebody`);
});
