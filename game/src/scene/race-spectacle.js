// Turns what happens in a race into things to see: clippings off the reel, coloured smoke while a
// drift loads, flame when hay burns, a ring of tyre marks round a hit.
import * as THREE from '../../vendor/three.min.js';
import { driftStep } from '../growth/hay-rack.js';
import { BoostFlames, HEAT } from './boost-flames.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const MOUTHS = [-1, 1].map((hand) => new THREE.Vector3(hand * 0.41, 0.63, -1.1));
const JET = new THREE.Vector3(0, 0.34, -1).normalize();

export class RaceSpectacle {
  constructor(race, look, fly, marks) {
    Object.assign(this, { race, look, fly, marks });
    this.group = new THREE.Group();
    this.flames = new BoostFlames(race.karts.length);
    this.group.add(this.flames.group);
    this.long = race.karts.map(() => 0);
    this.mouths = MOUTHS.map((m) => m.clone());
    this.way = new THREE.Vector3();
    // The shield after a hit: a thin bright bubble.
    this.shields = race.karts.map(() => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }));
      mesh.visible = false;
      this.group.add(mesh);
      return mesh;
    });
  }

  attach(models) {
    this.models = models;
  }

  step(dt, clock, watched) {
    this.race.karts.forEach((kart, i) => {
      this.#mowing(kart, dt, watched);
      this.#sliding(kart, dt);
      this.#burning(kart, i, dt);
      if (kart.smoulder > 0) this.#smouldering(kart, i, dt);
      const shield = this.shields[i];
      shield.visible = kart.spin.shield > 0;
      shield.position.set(kart.x, kart.y + 0.7, kart.z);
      shield.material.opacity = 0.1 + 0.12 * Math.abs(Math.sin(clock * 12));
    });
    this.flames.send(clock);
  }

  #mowing(kart, dt, watched) {
    if (kart.air || kart.mowing < 0.04) return;
    const { growth, hay } = this.look;
    const nose = kart.facing;
    const fx = Math.sin(nose);
    const fz = Math.cos(nose);
    const wide = kart.reelWidth * 0.5;
    const colours = [growth.tip, growth.dry, this.look.cut.light, hay];
    // Clippings part to both sides of the reel like a bow wave; far karts get by with a few.
    const me = this.race.karts[watched];
    const near = Math.max(0.15, 1 - Math.hypot(kart.x - me.x, kart.z - me.z) / 60);
    const count = (kart.spin.busy ? 0.35 : 1) * kart.mowing * dt * near * (kart.wideDeck > 0 ? 1350 : kart === me ? 760 : 560);
    for (let n = Math.floor(count + Math.random()); n > 0; n--) {
      const side = (Math.random() * 2 - 1) * wide;
      const out = Math.sign(side) * (1.8 + Math.random() * (kart === me ? 7 : 4.2));
      const up = Math.random();
      const straw = Math.random() < 0.7;
      this.fly.flake({
        x: kart.x + fx * 1.05 - fz * side,
        y: kart.y + 0.35 + Math.random() * 0.3,
        z: kart.z + fz * 1.05 + fx * side,
        vx: Math.sin(kart.heading) * kart.speed * (0.5 + up * 0.3) - fz * out,
        vy: 1.4 + up * (kart === me ? 2.7 : 4.2), // low round your own kart, so that it stays clear to see
        vz: Math.cos(kart.heading) * kart.speed * (0.5 + up * 0.3) + fx * out,
        colour: pick(colours),
        size: straw ? 0.18 + Math.random() * 0.26 : 0.09 + Math.random() * Math.random() * 0.24,
        slim: straw ? 0.24 : 1,
        life: 0.5 + Math.random() * 0.5,
        drag: 1.1,
        fall: 11,
      });
    }
  }

  #sliding(kart, dt) {
    const spinning = kart.spin.busy;
    const sliding = kart.drift !== 0 && !kart.air;
    const nose = kart.facing;
    const fx = Math.sin(nose);
    const fz = Math.cos(nose);
    for (const hand of [-1, 1]) {
      const key = kart.id * 2 + (hand > 0 ? 1 : 0);
      const x = kart.x - fx * 0.55 - fz * hand * 0.68;
      const z = kart.z - fz * 0.55 + fx * hand * 0.68;
      if (spinning || sliding) this.marks.press(key, x, z, spinning ? 0.8 : 0.55, spinning ? 0.17 : 0.14);
      else this.marks.lift(key);
      if (!sliding) continue;
      const step = driftStep(kart.driftTime);
      if (Math.random() < dt * 46) this.fly.puff({ x, y: kart.y + 0.2, z, vx: Math.sin(kart.heading) * kart.speed * 0.25 - fz * hand * 1.2, vy: 1 + Math.random(), vz: Math.cos(kart.heading) * kart.speed * 0.25 + fx * hand * 1.2, colour: step ? HEAT[step] : this.look.dust, a: step ? 0.2 : 0.26, size: 0.42, grow: 1.9, life: 0.5, fall: -0.7, glow: step ? 0.4 : 0 });
      if (step > 0) {
        for (let n = 0; n < 4; n++) {
          if (Math.random() > dt * 62) continue;
          this.fly.puff({ x, y: kart.y + 0.12, z, vx: Math.sin(kart.heading) * kart.speed * 0.45 + (Math.random() - 0.5) * 6 - fz * hand * 3, vy: 2 + Math.random() * 4, vz: Math.cos(kart.heading) * kart.speed * 0.45 + (Math.random() - 0.5) * 6 + fx * hand * 3, colour: HEAT[step], a: 1, size: 0.04 + step * 0.01, streak: 0.055, life: 0.45, fall: 12, glow: 1 });
        }
      }
    }
    if (this.race.clock > 0 && this.race.clock < 0.9 && kart.speed > 0.5 && !kart.air && Math.random() < dt * 70) this.fly.puff({ x: kart.x - fx * 0.9, y: kart.y + 0.2, z: kart.z - fz * 0.9, vx: -fx * 5 + (Math.random() - 0.5) * 4, vy: 1.6, vz: -fz * 5 + (Math.random() - 0.5) * 4, colour: this.look.dust, a: 0.4, size: 0.6, grow: 2.6, life: 0.7, fall: -0.4 });
    if (spinning) {
      // Cut growth sprays outwards all the way round.
      const out = kart.spin.way > 0 ? -1 : 1;
      if (Math.random() < dt * 60) this.fly.flake({ x: kart.x + fx, y: kart.y + 0.3 + Math.random() * 0.5, z: kart.z + fz, vx: -fz * out * (3 + Math.random() * 6) + fx * 3, vy: 3.5 + Math.random() * 4.5, vz: fx * out * (3 + Math.random() * 6) + fz * 3, colour: pick([this.look.hay, this.look.growth.dry, this.look.growth.tip, '#fff0b8']), size: 0.14 + Math.random() * 0.2, life: 0.8 + Math.random() * 0.7, drag: 1.4 });
    }
    if (spinning && Math.random() < dt * 16) this.fly.puff({ x: kart.x, y: kart.y + 0.3, z: kart.z, vx: (Math.random() - 0.5) * 5, vy: 1.5, vz: (Math.random() - 0.5) * 5, colour: this.look.dust, a: 0.34, size: 0.8, grow: 2.6, life: 0.8, fall: -0.4 });
  }

  /** On the grid: the bale smokes out of both chimneys, thicker the longer it is stoked. */
  #smouldering(kart, i, dt) {
    const { body } = this.models[i];
    for (const mouth of MOUTHS) {
      if (Math.random() > dt * (14 + 30 * kart.smoulder)) continue;
      const p = body.localToWorld(this.way.copy(mouth));
      const glow = Math.random() < 0.3 * kart.smoulder;
      this.fly.puff({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 0.8, vy: 1.6 + Math.random() * 1.4, vz: (Math.random() - 0.5) * 0.8, colour: glow ? '#ffb62e' : '#fbf6ea', a: glow ? 0.95 : 0.36, size: glow ? 0.1 : 0.24, grow: glow ? 0 : 1.1, life: 0.8, fall: -0.9, glow: glow ? 1 : 0 });
    }
  }

  #burning(kart, i, dt) {
    const lit = kart.rack.burning > 0;
    const step = kart.drift ? driftStep(kart.driftTime) : 0;
    const goal = lit ? (1.85 + kart.rack.heat * 0.5) * Math.min(1, 0.35 + kart.rack.burning * 1.6) : step ? 0.42 + step * 0.1 : 0;
    this.long[i] += (goal - this.long[i]) * Math.min(1, dt * (lit ? 18 : 9));
    const { body } = this.models[i];
    this.mouths.forEach((m, k) => body.localToWorld(m.copy(MOUTHS[k])));
    this.way.copy(JET).transformDirection(body.matrixWorld);
    this.flames.set(i, this.mouths, this.way, this.long[i], lit ? kart.rack.heat : step, lit ? 1 : 0.85, kart.y);
    if (!lit) return;
    const back = kart.facing + Math.PI;
    for (let n = 0; n < 2; n++) {
      if (Math.random() > dt * 60) continue;
      const hand = Math.random() < 0.5 ? -1 : 1;
      const x = kart.x + Math.sin(back) * 1.6 + Math.cos(back) * hand * 0.41;
      const z = kart.z + Math.cos(back) * 1.6 - Math.sin(back) * hand * 0.41;
      this.fly.puff({ x, y: kart.y + 0.75, z, vx: Math.sin(kart.heading) * kart.speed * 0.5 + (Math.random() - 0.5) * 3, vy: 1 + Math.random() * 3, vz: Math.cos(kart.heading) * kart.speed * 0.5 + (Math.random() - 0.5) * 3, colour: pick([HEAT[kart.rack.heat], '#ffb62e']), a: 1, size: 0.045, streak: 0.045, life: 0.6, fall: 3, glow: 1 });
      this.fly.puff({ x, y: kart.y + 0.8, z, vx: 0, vy: 1.2, vz: 0, colour: '#6d6258', a: 0.3, size: 0.5, grow: 2, life: 0.7, fall: -0.8 });
    }
  }

  /** `straws` is how many of the pieces are long and thin; the rest are chips. */
  #burst(x, y, z, colours, count, force, straws = 0.75) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.28;
      const v = force * (0.3 + Math.random());
      const straw = Math.random() < straws;
      this.fly.flake({ x, y: y + 0.6 + Math.random() * 0.6, z, vx: Math.cos(a) * v, vy: 3 + Math.random() * force, vz: Math.sin(a) * v, colour: pick(colours), size: straw ? 0.3 + Math.random() * 0.3 : 0.14 + Math.random() * 0.24, slim: straw ? 0.2 : 1, life: 0.9 + Math.random() * 0.8 });
    }
  }

  /** One event from the race. */
  show(event, camera, watched) {
    const { race } = this;
    const kart = event.kart === undefined ? null : race.karts[event.kart];
    const mine = event.kart === watched;
    const { hay, growth } = this.look;
    switch (event.kind) {
      case 'land':
        this.models[kart.id].bounce(1 + event.hard * 3.4);
        if (event.air > 0.35) this.#burst(kart.x, kart.y - 0.4, kart.z, [hay, growth.dry, '#e8dcb8'], 16, 3.5);
        if (mine && event.air > 0.35) camera.jolt(0.35);
        break;
      case 'burn':
        this.models[kart.id].bounce(1.6);
        this.#burst(kart.x - Math.sin(kart.facing) * 1.1, kart.y + 0.2, kart.z - Math.cos(kart.facing) * 1.1, [hay, '#fff0b8', '#ffb62e'], 14 + event.bales * 8, 4);
        if (mine) camera.jolt(0.25);
        break;
      case 'singe':
        for (let k = 0; k < 26; k++) this.fly.puff({ x: kart.x + (Math.random() - 0.5) * 1.6, y: kart.y + 0.3 + Math.random() * 0.8, z: kart.z + (Math.random() - 0.5) * 1.6, vx: Math.sin(kart.heading) * kart.speed * 0.6 + (Math.random() - 0.5) * 5, vy: 1.5 + Math.random() * 4, vz: Math.cos(kart.heading) * kart.speed * 0.6 + (Math.random() - 0.5) * 5, colour: pick(['#ff7a1c', '#ffb62e', '#ffd98a']), a: 1, size: 0.04 + Math.random() * 0.03, streak: 0.045, life: 0.7 + Math.random() * 0.5, fall: 4, glow: 1 });
        break;
      case 'cough':
        for (let k = 0; k < 7; k++) this.fly.puff({ x: kart.x - Math.sin(kart.facing) * 1.2, y: kart.y + 0.75, z: kart.z - Math.cos(kart.facing) * 1.2, vx: Math.sin(kart.heading) * kart.speed * 0.6 + (Math.random() - 0.5) * 2, vy: 1.4 + Math.random(), vz: Math.cos(kart.heading) * kart.speed * 0.6 + (Math.random() - 0.5) * 2, colour: '#3a3430', a: 0.55, size: 0.35, grow: 1.8, life: 0.7, fall: -1 });
        break;
      case 'bale':
        this.#burst(kart.x - Math.sin(kart.facing), kart.y + 0.4, kart.z - Math.cos(kart.facing), [hay, '#fff0b8'], 5, 2);
        break;
      case 'struck':
        this.#burst(kart.x, kart.y, kart.z, [hay, '#ffe9a0'], 48, 6);
        this.#burst(kart.x, kart.y, kart.z, [kart.driver.paint], 10, 6, 0);
        if (mine) camera.jolt(0.9);
        break;
      case 'burst':
        this.#burst(event.x, event.y, event.z, [hay, '#ffe9a0', '#c99b3c'], 90, 7);
        break;
      case 'stumble':
        this.models[kart.id].bounce(3);
        this.#burst(event.x, event.y, event.z, [hay, '#ffe9a0', '#c99b3c'], 80, 6);
        if (mine) camera.jolt(0.6);
        break;
      case 'fed':
        this.#burst(event.x, event.y, event.z, [hay, '#ffd23a', '#ff7a12'], 80, 8);
        if (mine) camera.jolt(0.25);
        break;
      case 'snap':
      case 'sprout':
        this.#burst(event.x, event.y, event.z, ['#c2187a', '#7a2f5c', '#5b7f2c', '#ff9ecb'], 40, 5, 0);
        break;
      case 'baa':
        this.#burst(event.x, event.y, event.z, ['#fff8ea', '#ffffff'], 24, 4, 0);
        if (mine) camera.jolt(0.5);
        break;
      case 'finish':
        // Straw and paper out of both towers of the gantry for whoever comes home; the winner gets the whole beam.
        for (const hand of [-1, 1]) {
          const p = race.track.place(0, hand * 8.6);
          const inward = { x: Math.cos(p.heading) * hand, z: -Math.sin(p.heading) * hand };
          for (let i = 0; i < (kart.laps.place === 1 ? 520 : 40); i++) {
            const v = 2 + Math.random() * 17;
            const along = (Math.random() - 0.35) * 15;
            this.fly.flake({ x: p.x, y: p.y + 6.4 + Math.random(), z: p.z, vx: inward.x * v + Math.sin(p.heading) * along, vy: 1 + Math.random() * 10, vz: inward.z * v + Math.cos(p.heading) * along, colour: pick([hay, '#ffe9a0', '#e2261c', '#ffffff', '#3a8fe8', kart.driver.paint]), size: 0.24 + Math.random() * 0.26, life: 3 + Math.random() * 2.4, fall: 3.6, drag: 1.1 });
          }
        }
        if (kart.laps.place === 1) {
          for (let i = 0; i < 620; i++) {
            const p = race.track.place(-0.6 + Math.random() * 1.6, (Math.random() * 2 - 1) * 8);
            this.fly.flake({ x: p.x, y: p.y + 3 + Math.random() * 4.4, z: p.z, vx: Math.sin(p.heading) * Math.random() * 12 + (Math.random() - 0.5) * 5, vy: (Math.random() - 0.45) * 6, vz: Math.cos(p.heading) * Math.random() * 12 + (Math.random() - 0.5) * 5, colour: pick([hay, '#ffe9a0', '#e2261c', '#ffffff', '#3a8fe8', kart.driver.paint]), size: 0.24 + Math.random() * 0.24, life: 3 + Math.random() * 2, fall: 3.2, drag: 1 });
          }
        }
        break;
      case 'wall':
      case 'knock':
        if (mine) camera.jolt(event.hard * 0.4);
        break;
      default:
    }
  }
}
