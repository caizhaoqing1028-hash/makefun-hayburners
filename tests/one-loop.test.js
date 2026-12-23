// A hit throws a kart round exactly once, puts it back where it was, and leaves a crop circle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kart } from '../game/src/karts/kart.js';
import { MowField } from '../game/src/growth/mow-field.js';
import { LOOP } from '../game/src/karts/spin-once.js';
import { SCARECROWS } from '../game/src/rivals/scarecrows.js';
import { TRACKS } from './tracks.js';
import { TICK } from './pilot.js';

const GAS = { steer: 0, gas: 1, brake: 0, drift: false };

function struckKart() {
  const track = TRACKS[0];
  const field = new MowField(track);
  const kart = new Kart(0, SCARECROWS[0], track.place(60, 0));
  for (let i = 0; i < 60; i++) kart.step(GAS, track, field, TICK);
  return { track, field, kart };
}

test('one hit is one full turn, and the kart comes out where it went in', () => {
  const { track, field, kart } = struckKart();
  const from = { x: kart.x, z: kart.z, heading: kart.heading };
  assert.equal(kart.hit(1, 'roller'), true);
  let turned = 0;
  let facing = kart.facing;
  let far = 0;
  while (kart.spin.busy) {
    assert.equal(kart.hit(1, 'bees'), false, 'hit again in the middle of the turn');
    kart.step(GAS, track, field, TICK);
    const step = Math.atan2(Math.sin(kart.facing - facing), Math.cos(kart.facing - facing));
    turned += Math.abs(step);
    facing = kart.facing;
    far = Math.max(far, Math.hypot(kart.x - from.x, kart.z - from.z));
  }
  assert.ok(Math.abs(turned - Math.PI * 2) < 0.25, `turned ${((turned * 180) / Math.PI).toFixed(0)} degrees`);
  assert.ok(Math.hypot(kart.x - from.x, kart.z - from.z) < 0.05, 'came out somewhere else');
  assert.ok(Math.abs(kart.heading - from.heading) < 1e-9, 'came out pointing somewhere else');
  assert.ok(Math.abs(far - LOOP * 2) < 0.1, 'the loop is not a full ring');
  assert.equal(kart.spin.count, 1);
});

test('nothing can hit it again until the shield is down', () => {
  const { track, field, kart } = struckKart();
  kart.hit(1, 'roller');
  while (kart.spin.busy) kart.step(GAS, track, field, TICK);
  let shielded = 0;
  while (!kart.hit(1, 'bramble')) {
    kart.step(GAS, track, field, TICK);
    shielded += TICK;
  }
  assert.ok(shielded > 1.5 && shielded < 2, `shield held ${shielded.toFixed(2)} s`);
  assert.equal(kart.spin.count, 2);
});

test('the loop mows a ring, leaves the middle standing and pays the victim in hay', () => {
  const { track, field, kart } = struckKart();
  const { x, z, heading } = kart;
  const middle = { x: x - Math.cos(heading) * LOOP, z: z + Math.sin(heading) * LOOP };
  field.regrow(middle.x, middle.z, 8, 1);
  field.regrow(middle.x, middle.z, 8, 1);
  let hay = 0;
  const load = kart.rack.load.bind(kart.rack);
  kart.rack.load = (more) => {
    hay += more;
    return load(more);
  };
  kart.hit(1, 'roller');
  while (kart.spin.busy) kart.step(GAS, track, field, TICK);
  let cut = 0;
  for (let k = 0; k < 24; k++) if (field.isCut(middle.x + Math.sin((k * Math.PI) / 12) * LOOP, middle.z + Math.cos((k * Math.PI) / 12) * LOOP)) cut += 1;
  assert.equal(cut, 24, 'the ring has a hole in it');
  assert.equal(field.isCut(middle.x, middle.z), false, 'the tuft in the middle is gone');
  assert.ok(hay > 4, `only ${hay.toFixed(1)} of hay`);
});
