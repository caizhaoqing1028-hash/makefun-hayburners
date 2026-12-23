// Cameras standing in the grass beside the road: used behind the menus and after the finish.
// Each one waits for the kart it watches, follows it past, then hands over to the next.
import * as THREE from '../../vendor/three.min.js';

export class RoadsideCamera {
  constructor(track) {
    this.track = track;
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.12, 1400);
    this.spot = null;
    this.look = new THREE.Vector3();
    this.turn = 0;
    this.hand = 1;
    this.shift = { x: 0, y: 0 }; // moves the picture aside to make room for a menu, in shares of the screen
    this.shifted = { x: 0, y: 0 };
  }

  cut() {
    this.spot = null;
  }

  #plant(kart) {
    this.hand = -this.hand;
    const ahead = this.track.place(kart.laps.along + 34, 0);
    const p = this.track.place(kart.laps.along + 34, this.hand * (ahead.half + 1.4));
    this.spot = new THREE.Vector3(p.x, p.y + 1.5 + (this.hand > 0 ? 0 : 1.6), p.z);
    this.age = 0;
  }

  /** Watches a kart go by. */
  pass(kart, dt) {
    if (this.spot) this.age += dt;
    const far = this.spot ? Math.hypot(kart.x - this.spot.x, kart.z - this.spot.z) : Infinity;
    if (!this.spot || far > 62 || (far > 24 && this.age > 2.6)) {
      this.#plant(kart);
      this.look.set(kart.x, kart.y + 0.8, kart.z);
    }
    const lead = 0.12;
    const goal = new THREE.Vector3(kart.x + Math.sin(kart.heading) * kart.speed * lead, kart.y + 0.8, kart.z + Math.cos(kart.heading) * kart.speed * lead);
    this.look.lerp(goal, 1 - Math.exp(-14 * dt));
    this.camera.position.copy(this.spot);
    const near = Math.max(4, Math.hypot(kart.x - this.spot.x, kart.z - this.spot.z));
    this.camera.fov += (Math.max(20, Math.min(62, 640 / near)) - this.camera.fov) * (1 - Math.exp(-5 * dt));
    this.#aim();
  }

  /** Before the lights: from the standing growth past the line, a long lens rises over it until all eight karts show. */
  grid(clock) {
    const t = Math.min(1, Math.max(0, (clock + 3.6) / 2.2));
    const p = this.track.place(11.5 + t * 3, 8.4 - t * 1.4);
    const q = this.track.place(-7.4 - t * 1.6, 1.4 - t * 1.2);
    this.camera.position.set(p.x, p.y + 2.2 + t * 2, p.z);
    this.look.set(q.x, q.y + 0.9 - t * 0.1, q.z);
    this.camera.fov = 25 - t * 3.4;
    this.#aim();
  }

  /** Stands on the road just past the line and watches a kart come through the gantry. True while it does. */
  home(kart, dt) {
    if (!this.spot) {
      const p = this.track.place(kart.laps.along + 11.5, kart.side + (kart.side > 0 ? -3.3 : 3.3));
      this.spot = new THREE.Vector3(p.x, p.y + 1.15, p.z);
      this.look.set(kart.x, kart.y + 1.5, kart.z);
      this.camera.fov = 56;
      this.shifted = { ...this.shift };
      this.age = 0;
    }
    this.age += dt;
    this.look.lerp(new THREE.Vector3(kart.x, kart.y + 1.5, kart.z), 1 - Math.exp(-15 * dt));
    this.camera.position.copy(this.spot);
    this.#aim();
    return this.age < 1.5 && Math.hypot(kart.x - this.spot.x, kart.z - this.spot.z) > 3.7;
  }

  /** Walks slowly round a kart, face first: the one picked at the gate, or one that has finished. */
  circle(kart, track, dt) {
    this.turn += dt * 0.42;
    const a = kart.heading + 0.55 + Math.sin(this.turn) * 0.75;
    const x = kart.x + Math.sin(a) * 5.4;
    const z = kart.z + Math.cos(a) * 5.4;
    this.camera.position.set(x, Math.max(track.heightAt(x, z) + 0.7, kart.y + 1.7), z);
    this.look.set(kart.x, kart.y + 0.85, kart.z);
    this.camera.fov = 46;
    for (const axis of ['x', 'y']) this.shifted[axis] += (this.shift[axis] - this.shifted[axis]) * (1 - Math.exp(-3 * dt));
    this.#aim();
  }

  #aim() {
    this.camera.lookAt(this.look);
    const { innerWidth: w, innerHeight: h } = window;
    this.camera.setViewOffset(w, h, -this.shifted.x * w, -this.shifted.y * h, w, h);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
}
