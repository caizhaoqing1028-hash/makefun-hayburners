// A test pilot: drives one kart along a chosen line with the same stick a player holds,
// and reports the seconds and the hay it cost.
import { Kart } from '../game/src/karts/kart.js';
import { MowField } from '../game/src/growth/mow-field.js';
import { gripTurn, DRIFT_TURN } from '../game/src/karts/steer-and-drift.js';

export const TICK = 1 / 60;
const PLAIN = { id: 'pilot', build: { top: 1, pull: 1, grip: 1, reel: 1.6, weight: 1 }, temper: {} };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const cutOnce = new Map();

/** A field with the racing line already cut, as it stands on the second lap. Asked again, it is put back as it was. */
export function secondLap(track) {
  let kept = cutOnce.get(track);
  if (!kept) {
    const field = new MowField(track);
    for (let i = 0; i < track.count; i += 1) {
      const p = track.place(i * track.step, track.racingLine[i]);
      field.cut(p.x, p.z, p.heading, 3, track.step * 1.5, 0);
    }
    kept = { field, was: ['grown', 'combed', 'strewn'].map((layer) => [layer, field[layer].slice()]) };
    cutOnce.set(track, kept);
  }
  for (const [layer, cells] of kept.was) kept.field[layer].set(cells);
  kept.field.dirty.length = 0;
  return kept.field;
}

/** Every bend worth the name: where it starts, its middle and its end, and which way it goes. */
export function bendsOf(track, least = 0.02) {
  const bends = [];
  let open = null;
  for (let i = 0; i < track.count + 40; i++) {
    const bend = track.bend[i % track.count];
    const hand = Math.abs(bend) > least ? Math.sign(bend) : 0;
    if (open && hand !== open.hand) {
      open.to = i * track.step;
      if (open.to - open.from > 8) bends.push(open);
      open = null;
    }
    if (hand && !open && i < track.count) open = { hand, from: i * track.step, tightest: 0 };
    if (open && Math.abs(bend) > open.tightest) {
      open.tightest = Math.abs(bend);
      open.middle = i * track.step;
    }
  }
  return bends;
}

/** The stick that takes this kart to a point ahead, drifting where the tyres alone would not get it round. */
function steerTo(kart, aim, slide) {
  const off = Math.atan2(aim.x - kart.x, aim.z - kart.z) - kart.heading;
  const angle = -Math.atan2(Math.sin(off), Math.cos(off));
  const turn = (2 * Math.sin(clamp(angle, -1.5, 1.5)) * Math.max(8, kart.speed)) / Math.hypot(aim.x - kart.x, aim.z - kart.z);
  const grip = gripTurn(kart.speed);
  const stick = { steer: clamp(turn / grip, -1, 1), gas: 1, brake: 0, drift: false };
  if (kart.drift !== 0) {
    const into = turn * kart.drift;
    stick.steer = clamp((into - DRIFT_TURN.middle) / DRIFT_TURN.reach, -1, 1) * kart.drift;
    stick.drift = into > 0.34;
  } else if (slide) stick.drift = Math.abs(turn) > grip * 0.86 && Math.abs(turn) > 0.45 && !kart.air;
  return { stick, turn };
}

/** The fastest a kart can go round a curve this tight. */
function paceRound(curve) {
  let v = 40;
  while (v > 6 && v * curve > 0.86 * Math.max(gripTurn(v), v > 11 ? (DRIFT_TURN.middle + DRIFT_TURN.reach) * Math.min(1, v / 18) : 0)) v -= 0.5;
  return v;
}

/** A point every metre, corners rounded the way a driver would, each with the speed it allows. */
function plan(points) {
  let line = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z)));
    for (let k = 0; k < n; k++) line.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n });
  }
  for (let round = 0; round < 3; round++) {
    line = line.map((p, i) => {
      const reach = Math.min(5, i, line.length - 1 - i);
      const part = line.slice(i - reach, i + reach + 1);
      return { x: part.reduce((sum, q) => sum + q.x, 0) / part.length, z: part.reduce((sum, q) => sum + q.z, 0) / part.length };
    });
  }
  const way = (i) => Math.atan2(line[i + 1].x - line[i].x, line[i + 1].z - line[i].z);
  line.forEach((p, i) => {
    const [a, b] = [Math.max(0, i - 3), Math.min(line.length - 2, i + 3)];
    const turn = way(b) - way(a);
    p.pace = paceRound(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / Math.max(1, b - a));
  });
  for (let i = line.length - 2; i >= 0; i--) line[i].pace = Math.min(line[i].pace, Math.sqrt(line[i + 1].pace ** 2 + 2 * 20));
  return line;
}

/** The road between two places on it, as points on the racing line. */
export function roadPoints(track, from, to) {
  const points = [];
  for (let s = from; s <= to; s += 2) points.push(track.place(s, track.racingLine[Math.floor((((s % track.length) + track.length) % track.length) / track.step) % track.count]));
  return points;
}

/** The same two places by way of a gap in the hedge. */
export function gapPoints(track, gap, from, to) {
  const inside = gap.samples.map(([x, z]) => ({ x, z }));
  return [...roadPoints(track, from, gap.from - 9), ...inside, ...roadPoints(track, gap.to + 9, to)];
}

/** Drives a kart along a string of points and returns the seconds it took. */
export function follow(track, field, points, { speed = 26, bales = 0, watch } = {}) {
  const line = plan(points);
  const kart = new Kart(0, PLAIN, { ...line[0], y: track.heightAt(line[0].x, line[0].z), heading: Math.atan2(line[3].x - line[0].x, line[3].z - line[0].z) });
  kart.speed = speed;
  kart.rack.bales = bales;
  let at = 0;
  let walls = 0;
  const far = (i) => Math.hypot(line[i].x - kart.x, line[i].z - kart.z);
  for (let t = 0; t < 60; t += TICK) {
    for (let i = at + 1; i < Math.min(line.length, at + 9); i++) if (far(i) <= far(at)) at = i;
    if (at >= line.length - 3) return { seconds: t, walls, bales: kart.rack.bales, speed: kart.speed };
    const aim = line[Math.min(line.length - 1, at + 4 + Math.round(kart.speed * 0.28))];
    const { stick } = steerTo(kart, aim, true);
    if (kart.speed > line[at].pace + 0.5) {
      stick.gas = 0;
      stick.brake = 0.8;
    }
    kart.events.length = 0;
    kart.step(stick, track, field, TICK);
    walls += kart.events.filter((e) => e.kind === 'wall').length;
    watch?.(t, kart, at, line[at].pace);
  }
  return { seconds: Infinity, walls, bales: 0, speed: 0 };
}

/**
 * Drives from `from` to `to` metres along the road. `sideAt(along)` says where on the road to be,
 * `slide` whether drifting is allowed. Returns seconds, hay cut and how fast it came out.
 */
export function drive(track, field, { from, to, sideAt, slide = true, speed = 26, bales = 1, build = {} }) {
  const p = track.place(from, sideAt(from));
  const kart = new Kart(0, { ...PLAIN, build: { ...PLAIN.build, ...build } }, p);
  kart.speed = speed;
  kart.rack.bales = bales;
  let hay = 0;
  const load = kart.rack.load.bind(kart.rack);
  kart.rack.load = (more) => {
    hay += more;
    return load(more);
  };
  let along = from;
  let walls = 0;
  let burns = 0;
  for (let t = 0; t < 40; t += TICK) {
    const here = track.locate(kart.x, kart.z);
    let step = here.along - (((along % track.length) + track.length) % track.length);
    if (step < -track.length / 2) step += track.length;
    if (step > track.length / 2) step -= track.length;
    along += step;
    if (along >= to) return { seconds: t, hay, speed: kart.speed, walls, burns, bales: kart.rack.bales };
    const reach = 5 + kart.speed * 0.36;
    const aim = track.place(along + reach, sideAt(along + reach));
    let bend = 0;
    for (let d = 4; d < 4 + kart.speed * 0.8; d += 3) bend = Math.max(bend, Math.abs(track.place(along + d).bend));
    const { stick, turn } = steerTo(kart, aim, slide);
    const most = slide ? DRIFT_TURN.middle + DRIFT_TURN.reach * 0.95 : gripTurn(kart.speed) * 1.02;
    if (Math.max(Math.abs(turn), bend * kart.speed * 0.86) > most) {
      stick.gas = 0;
      stick.brake = 0.8;
    }
    kart.events.length = 0;
    kart.step(stick, track, field, TICK);
    for (const event of kart.events) {
      if (event.kind === 'wall') walls += 1;
      if (event.kind === 'burn') burns += 1;
    }
  }
  return { seconds: Infinity, hay, speed: 0, walls, burns, bales: 0 };
}
