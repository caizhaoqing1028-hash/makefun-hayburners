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

  /** Before the start: runs back along the grid, from all eight karts to the player's own, face first. */
  grid(clock, kart) {
    const run = Math.min(1, Math.max(0, (clock + 3.5) / 2.1));
    const t = run * run * (3 - 2 * run);
    const hand = kart.side < 0 ? -1 : 1;
    const box = kart.laps.total;
    // It starts far off, high and with a long lens, so that the last row stands as tall as the first.
    const from = this.track.place(19 + (box + 5.6 - 19) * t, hand * 9.5 + (kart.side + hand * 3.1 - hand * 9.5) * t);
    const to = this.track.place(-9.5 + (box - 8 + 9.5) * t, hand * (0.4 - 1.6 * t));
    this.camera.position.set(from.x, from.y + 5.5 - 3.2 * t + Math.sin(t * Math.PI) * 0.6, from.z);
    this.look.set(to.x, to.y + 1.5 - t, to.z);
    this.camera.fov = 16.5 + t ** 1.65 * 31.5;
    this.#aim();
  }

  /** Stands on the road just past the line and watches a kart come through the gantry. True while it does.
   *  With a `rival` beaten by a nose it looks the winner in the face from his far side: so his fire, the
   *  chequers and the kart that came second all stand close together in one picture. */
  home(kart, dt, rival = null) {
    if (!this.spot) {
      this.rival = rival;
      const hand = Math.sign((rival ? rival.side : 0) - kart.side) || 1;
      const p = this.track.place(kart.laps.along + (rival ? 9.6 : 10), kart.side + hand * (rival ? -0.8 : 2.8));
      this.spot = new THREE.Vector3(p.x, p.y + (rival ? 3 : 2.4), p.z); // high enough to see the chequers under the wheels
      this.look.copy(this.#winner(kart));
      this.camera.fov = rival ? 41 : 49;
      this.shifted = { x: this.shift.x, y: this.shift.y - (rival ? 0.04 : 0) };
      this.age = 0;
      this.far = Infinity;
    }
    this.age += dt;
    this.look.lerp(this.#winner(kart), 1 - Math.exp(-15 * dt));
    this.camera.position.copy(this.spot);
    this.#aim();
    const far = Math.hypot(kart.x - this.spot.x, kart.z - this.spot.z);
    const gone = far > this.far;
    this.far = far;
    return this.age < 1.5 && far > 3.7 && !gone;
  }

  /** Where to look at the line: at the winner, or between him and the kart on his tail. */
  #winner(kart) {
    const at = new THREE.Vector3(kart.x, kart.y + 1.2, kart.z);
    if (this.rival) at.lerp(new THREE.Vector3(this.rival.x, this.rival.y + 1.2, this.rival.z), 0.26);
    return at;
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
