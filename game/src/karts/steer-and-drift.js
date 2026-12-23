// How a kart moves: grip, drift, boost, the drag of standing growth, crests and landings.
import { driftStep } from '../growth/hay-rack.js';
import { ROAD_GROWTH, WILD_GROWTH } from '../growth/mow-field.js';
import { EXIT_SPEED } from './spin-once.js';

export const TOP_SPEED = 27.5; // metres a second on cut ground
const BOOST_SPEED = 1.33;
const SIDE_GRIP = 23; // metres a second squared
const GRAVITY = 24;
const DRIFT_FLOOR = 11; // a drift needs this much speed
export const DRIFT_TURN = { middle: 0.92, reach: 0.6 }; // radians a second, and how far the stick opens or closes it

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const toward = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

/** Speed kept while pushing through growth this thick: 1 on stubble, 0.84 on the road, 0.44 in the wild. */
export function speedThrough(thick) {
  if (thick <= ROAD_GROWTH) return 1 - 0.16 * clamp((thick - 0.03) / (ROAD_GROWTH - 0.03), 0, 1);
  return 0.84 - 0.4 * clamp((thick - ROAD_GROWTH) / (WILD_GROWTH - ROAD_GROWTH), 0, 1);
}

export function gripTurn(speed, grip = 1) {
  const slow = 0.17 * Math.max(0, speed);
  return Math.min(slow, 2.3, (SIDE_GRIP * grip) / Math.max(6, speed));
}

export function steerAndDrift(kart, stick, track, field, dt) {
  const { rack, spin, build } = kart;
  rack.step(dt);
  if (spin.busy) {
    goRound(kart, stick, track, dt);
    return;
  }
  spin.step(dt);
  const loose = kart.caught > 0;
  const gas = loose ? 0 : stick.gas;
  const brake = loose ? 0 : stick.brake;
  kart.wheel = toward(kart.wheel, loose ? 0 : clamp(stick.steer, -1, 1), 11, dt);

  pressDrift(kart, stick, loose);
  const boosting = rack.burning > 0 && !loose;
  const wide = kart.wideDeck > 0;

  // What stands in front of the reel holds the kart back; fire and the wide deck push through it.
  // The reel cut as far as 1.6 metres ahead a moment ago, so the next growth starts beyond that.
  kart.thick = kart.air ? 0 : field.aheadOf(kart.x, kart.z, kart.heading, 1.85 + Math.abs(kart.speed) * dt * 0.5, kart.reelWidth);
  let through = speedThrough(kart.thick);
  if (wide) through = 1;
  else if (boosting) through = 1 - (1 - through) * 0.4;
  const drifting = kart.drift !== 0;
  let top = TOP_SPEED * build.top * through * (boosting ? BOOST_SPEED : 1) * (drifting && !boosting ? 0.95 : 1);
  top *= 1 - 0.05 * Math.abs(kart.wheel) * (drifting ? 0 : 1);
  if (kart.wet > 0) top *= 0.9;

  // Kerb stones rattle under the wheels; the camera and the ears are told.
  kart.kerb = !kart.air && Math.abs(track.roadEdgeAt(kart.x, kart.z) + 0.1) < 0.62 && kart.gap < 0 ? 1 : 0;

  const slope = kart.air ? 0 : (track.heightAt(kart.x + Math.sin(kart.heading), kart.z + Math.cos(kart.heading)) - track.heightAt(kart.x, kart.z));
  if (!kart.air) {
    if (loose) kart.speed = toward(kart.speed, 6, 1.7, dt);
    else if (brake > 0) kart.speed = Math.max(-8, kart.speed - (kart.speed > 0 ? 34 : 12) * brake * dt);
    else if (gas > 0) {
      if (kart.speed < top) kart.speed += Math.min(top - kart.speed, (boosting ? 34 : 17 * build.pull * Math.max(0.12, 1 - kart.speed / (top * 1.04))) * dt);
      else kart.speed = toward(kart.speed, top, 1.9, dt);
    } else kart.speed = toward(kart.speed, 0, 0.8, dt);
    kart.speed -= clamp(slope, -0.3, 0.3) * 7 * dt;
  }

  let turn;
  if (drifting) {
    const into = kart.wheel * kart.drift; // + is into the bend
    turn = kart.drift * (DRIFT_TURN.middle + DRIFT_TURN.reach * into) * clamp(kart.speed / 18, 0.4, 1);
    kart.lean = toward(kart.lean, kart.drift * (0.46 + 0.2 * into), 7, dt);
    if (!kart.air) kart.driftTime += dt * (0.82 + 0.36 * Math.max(0, into));
  } else {
    turn = kart.wheel * gripTurn(Math.abs(kart.speed), build.grip) * Math.sign(kart.speed || 1);
    kart.lean = toward(kart.lean, kart.wheel * 0.1 * clamp(kart.speed / 20, 0, 1), 9, dt);
  }
  if (kart.air) turn *= 0.35;
  // A right turn lowers the heading: headings run from +z towards +x and the road's right is -x there.
  kart.heading -= turn * dt;
  kart.x += Math.sin(kart.heading) * kart.speed * dt + kart.pushX * dt;
  kart.z += Math.cos(kart.heading) * kart.speed * dt + kart.pushZ * dt;
  kart.pushX = toward(kart.pushX, 0, 5, dt);
  kart.pushZ = toward(kart.pushZ, 0, 5, dt);
  rideGround(kart, track, dt);
}

/** The one loop of a hit: whatever the driver does, the kart comes out where it went in. */
function goRound(kart, stick, track, dt) {
  const { spin, heading } = kart;
  const was = spin.loop(heading);
  spin.step(dt);
  const is = spin.loop(heading);
  const dx = is.x - was.x;
  const dz = is.z - was.z;
  kart.x += dx + kart.pushX * dt;
  kart.z += dz + kart.pushZ * dt;
  kart.speed = spin.busy ? Math.hypot(dx, dz) / dt : EXIT_SPEED;
  kart.wheel = toward(kart.wheel, 0, 11, dt);
  kart.lean = toward(kart.lean, 0, 7, dt);
  kart.pushX = toward(kart.pushX, 0, 5, dt);
  kart.pushZ = toward(kart.pushZ, 0, 5, dt);
  kart.driftHeld = stick.drift;
  kart.kerb = 0;
  rideGround(kart, track, dt);
}

/** Press to hop and lock a side, hold to load the drift, let go to burn hay. */
function pressDrift(kart, stick, loose) {
  if (loose || kart.speed < DRIFT_FLOOR * 0.8) {
    kart.drift = 0;
    kart.driftTime = 0;
    kart.driftHeld = stick.drift;
    return;
  }
  const pressed = stick.drift && !kart.driftHeld;
  if (pressed && !kart.air) {
    kart.lift = Math.max(kart.lift, 2.6);
    kart.air = true;
    kart.events.push({ kind: 'hop' });
  }
  if (stick.drift && kart.drift === 0 && Math.abs(kart.wheel) > 0.22 && kart.speed > DRIFT_FLOOR) {
    kart.drift = Math.sign(kart.wheel);
    kart.driftTime = 0;
  }
  if (!stick.drift && kart.drift !== 0) {
    const step = driftStep(kart.driftTime);
    const used = step > 0 ? kart.rack.burn(step) : 0;
    if (used > 0) kart.events.push({ kind: 'burn', bales: used });
    else if (step > 0) kart.events.push({ kind: 'cough' });
    kart.drift = 0;
    kart.driftTime = 0;
  }
  kart.driftHeld = stick.drift;
}

function rideGround(kart, track, dt) {
  const ground = track.heightAt(kart.x, kart.z);
  if (kart.air) {
    kart.lift -= GRAVITY * dt;
    kart.y += kart.lift * dt;
    kart.airTime += dt;
    if (kart.y <= ground) {
      kart.events.push({ kind: 'land', hard: Math.min(1, -kart.lift / 12), air: kart.airTime });
      kart.y = ground;
      kart.lift = 0;
      kart.air = false;
      kart.airTime = 0;
    }
    return;
  }
  const rise = (ground - kart.y) / dt;
  if (rise < kart.lift - GRAVITY * dt - 1.6) {
    kart.air = true; // the road fell away faster than the kart can
    kart.y += kart.lift * dt;
    return;
  }
  kart.lift = clamp(rise, -14, 9);
  kart.y = ground;
}
