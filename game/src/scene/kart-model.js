// Puts one scarecrow on one kart and moves the parts: wheels, reel, steering, bales on the rack,
// the arms of the wide deck, and the body's lean, hop and squash.
import * as THREE from '../../vendor/three.min.js';
import { TOP_SPEED } from '../karts/steer-and-drift.js';

const WHEELS = [
  { part: 'wheel_front', x: 0.62, z: 0.5, r: 0.27, steers: true },
  { part: 'wheel_front', x: -0.62, z: 0.5, r: 0.27, steers: true },
  { part: 'wheel_rear', x: 0.68, z: -0.54, r: 0.345 },
  { part: 'wheel_rear', x: -0.68, z: -0.54, r: 0.345 },
];
const [ARM_ROOT, ARM] = [0.78, 1.73]; // where an end of the reel slides out, and how long it is
const BALE_SPOTS = [[-0.235, 0.715, -0.84], [0.235, 0.715, -0.84], [0, 0.975, -0.84]];
const ease = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

export class KartModel {
  constructor(parts, materials, driver) {
    const paint = materials.enamel(driver.paint);
    const trim = materials.enamel(driver.trim);
    const special = { paint, trim, cloth: materials.fabric(driver.paint), scarf: materials.fabric(driver.trim) };
    const take = (name) => materials.dress(parts[name].clone(true), special);
    this.root = new THREE.Group();
    this.body = new THREE.Group(); // leans and squashes; the wheels stay down
    this.root.add(this.body);
    this.body.add(take('body'), take(`shell_${driver.head}`));
    this.crow = new THREE.Group();
    this.crow.position.set(0, 0.48, -0.16);
    const torso = take('torso');
    torso.position.set(0, -0.48, 0.16);
    this.head = take(`head_${driver.head}`);
    this.head.position.set(0, 0.5, 0);
    this.head.rotation.order = 'YXZ';
    this.chin = 0;
    this.watcher = null; // the place of the camera that watches this kart, if one does
    this.crow.add(torso, this.head);
    this.body.add(this.crow);
    this.steering = new THREE.Group();
    this.steering.position.set(0, 0.79, 0.24);
    this.steering.rotation.x = 0.95;
    const rim = take('steering');
    this.steeringRim = rim;
    this.steering.add(rim);
    this.body.add(this.steering);
    this.reel = take('reel');
    this.reel.position.set(0, 0.29, 1.06);
    this.body.add(this.reel);
    this.bales = BALE_SPOTS.map(([x, y, z], i) => {
      const bale = take('bale');
      bale.position.set(x, y, z);
      bale.rotation.y = i === 2 ? 0.12 : (i - 0.5) * 0.08;
      this.body.add(bale);
      return bale;
    });
    this.arms = [-1, 1].map((hand) => {
      const hinge = new THREE.Group();
      hinge.position.set(hand * ARM_ROOT, 0.31, 1.06);
      const arm = take('deckarm');
      if (hand < 0) arm.rotation.z = Math.PI;
      hinge.add(arm);
      this.body.add(hinge);
      return { hinge, hand };
    });
    this.wheels = WHEELS.map((spec) => {
      const steer = new THREE.Group();
      steer.position.set(spec.x, spec.r, spec.z);
      const roll = take(spec.part);
      steer.add(roll);
      this.root.add(steer);
      return { ...spec, steer, roll };
    });
    this.solid = false; // or true for the player's own kart, or -1 for a ghost
    this.root.traverse((node) => {
      if (!node.isMesh) return;
      node.onBeforeRender = (renderer, scene, camera, geometry, material) => {
        material.userData.solid.value = Number(this.solid);
        material.uniformsNeedUpdate = true;
      };
    });
    this.squash = 0;
    this.squashSpeed = 0;
    this.slide = 0;
    this.reach = 0; // how far the reel's ends are out
    this.nod = 0;
    this.lastSpeed = 0;
    this.tilt = new THREE.Quaternion();
    this.up = new THREE.Vector3(0, 1, 0);
  }

  bounce(amount) {
    this.squashSpeed -= amount;
  }

  /** A scarecrow looks back at whoever films it from close in front. */
  #meetEyes(pose) {
    if (!this.watcher) return null;
    const dx = this.watcher.x - pose.x;
    const dz = this.watcher.z - pose.z;
    const off = Math.atan2(dx, dz) - pose.facing;
    const turn = Math.atan2(Math.sin(off), Math.cos(off));
    const away = Math.hypot(dx, dz);
    if (away > 12 || Math.abs(turn) > 1.3) return null;
    return { turn: Math.max(-0.9, Math.min(0.9, turn)), up: Math.min(0.4, Math.atan2(this.watcher.y - pose.y - 1.4, away) * 0.8) };
  }

  /** `pose` is the kart's place blended between two ticks; `kart` is its live state. */
  pose(pose, kart, track, dt, clock) {
    const { root, body } = this;
    root.position.set(pose.x, pose.y, pose.z);
    const e = 0.7;
    const slopeX = (track.heightAt(pose.x + e, pose.z) - track.heightAt(pose.x - e, pose.z)) / (2 * e);
    const slopeZ = (track.heightAt(pose.x, pose.z + e) - track.heightAt(pose.x, pose.z - e)) / (2 * e);
    const goal = new THREE.Vector3(-slopeX, 1, -slopeZ).normalize();
    if (kart.air) goal.set(0, 1, 0);
    this.up.lerp(goal, 1 - Math.exp(-(kart.air ? 2 : 12) * dt)).normalize();
    this.tilt.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.up);
    this.slide = ease(this.slide, kart.drift ? kart.lean * 0.3 : 0, 9, dt); // a drift is drawn a little bolder than it is
    root.quaternion.copy(this.tilt).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), pose.facing - this.slide));

    // Springs: landing squashes, throttle lifts the nose, bends roll the body outwards.
    this.squashSpeed += (-this.squash * 210 - this.squashSpeed * 13) * dt;
    this.squash += this.squashSpeed * dt;
    const push = Math.max(-1, Math.min(1, (kart.speed - this.lastSpeed) / Math.max(dt, 0.001) / 26));
    this.lastSpeed = kart.speed;
    this.nod = ease(this.nod, push, 6, dt);
    const buzz = Math.min(1, Math.abs(kart.speed) / TOP_SPEED);
    body.position.y = Math.max(-0.1, this.squash * 0.7) + Math.sin(clock * 61 + kart.id) * 0.006 * (0.5 + buzz) + (kart.kerb ? Math.sin(clock * 88) * 0.022 : 0);
    body.rotation.set(-this.nod * 0.07 - (kart.air ? 0.07 : 0), 0, kart.lean * 0.17 + (kart.drift ? 0.05 * kart.drift : 0));
    this.crow.rotation.z = ease(this.crow.rotation.z, -kart.wheel * 0.2 - kart.lean * 0.25, 7, dt);
    this.crow.rotation.x = ease(this.crow.rotation.x, this.nod * -0.16, 6, dt);
    const eyes = kart.spin.busy ? null : this.#meetEyes(pose);
    this.head.rotation.y = ease(this.head.rotation.y, eyes ? eyes.turn : -kart.wheel * 0.4 + (kart.spin.busy ? Math.sin(clock * 30) * 0.5 : 0), 8, dt);
    this.chin = ease(this.chin, eyes ? eyes.up : 0, 8, dt);
    this.head.rotation.x = Math.sin(clock * 17 + kart.id * 2) * 0.03 * buzz - this.chin;
    this.steeringRim.rotation.y = kart.wheel * 1.5;
    this.reel.rotation.x += (4 + Math.abs(kart.speed) * 1.3) * dt;
    this.bales.forEach((bale, i) => {
      const there = i < kart.rack.bales;
      const size = ease(bale.visible ? bale.scale.x : 0.01, there ? 1 : 0.01, there ? 14 : 22, dt);
      bale.visible = there || size > 0.05;
      bale.scale.setScalar(size);
    });
    // As wide as the reel mows: a drift slides its two ends out, the wide deck runs them right out.
    this.reach = ease(this.reach, kart.drift || kart.wideDeck > 0.25 ? kart.reelWidth / 2 - ARM_ROOT : 0, 11, dt);
    const thick = Math.min(1, 0.4 + this.reach * 1.5);
    for (const { hinge, hand } of this.arms) {
      hinge.visible = this.reach > 0.05;
      hinge.scale.set(Math.max(0.01, this.reach / ARM), thick, thick);
      hinge.children[0].rotation.x += 22 * dt * hand;
    }
    for (const w of this.wheels) {
      w.roll.rotation.x += (kart.speed * dt) / w.r;
      if (w.steers) w.steer.rotation.y = -kart.wheel * 0.42 + (kart.drift ? kart.lean * 0.9 : 0);
    }
  }
}

/** Pulls the named parts out of a loaded file, each standing at its own origin. */
export function partsOf(gltf) {
  const parts = {};
  for (const node of [...gltf.scene.children]) {
    node.position.set(0, 0, 0);
    parts[node.name] = node;
  }
  return parts;
}
