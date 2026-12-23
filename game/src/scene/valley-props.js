// Everything that stands in the valley and does not race: the start gantry, buildings, trees,
// bunting, arrow boards at the hard bends, and the crows who come to watch.
import * as THREE from '../../vendor/three.min.js';
import { makeDice } from '../race/dice.js';
import { instanced } from './roadside.js';
import { farHeight } from './far-hills.js';

/** Draws one model many times: one instanced mesh for each of its materials. */
export function plantMany(part, materials, spots, special) {
  const group = new THREE.Group();
  const at = new THREE.Object3D();
  at.rotation.order = 'YXZ';
  part.updateMatrixWorld(true);
  part.traverse((node) => {
    if (!node.isMesh) return;
    const mesh = new THREE.InstancedMesh(node.geometry, special?.[node.material.name] ?? materials.get(node.material.name), spots.length);
    spots.forEach((s, i) => {
      at.position.set(s.x, s.y, s.z);
      at.rotation.set(s.pitch ?? 0, s.heading ?? 0, 0);
      at.scale.setScalar(s.size ?? 1);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  });
  return group;
}

export class ValleyProps {
  constructor(track, look, parts, materials, puffs, posts) {
    this.group = new THREE.Group();
    this.track = track;
    this.parts = parts;
    this.materials = materials;
    this.turning = [];
    this.perches = [];
    const dice = makeDice(23);
    this.#gantry();
    for (const big of track.plan.over ?? []) this.#span(big, look);
    for (const thing of track.plan.scenery ?? []) this.#stand(thing);
    this.#trees(look, puffs, dice);
    this.#boards();
    this.#bunting(look);
    this.crows = this.#crows(posts, dice);
  }

  #take(name) {
    return this.materials.dress(this.parts[name].clone(true));
  }

  #gantry() {
    const p = this.track.place(0);
    const gate = this.#take('gantry');
    gate.position.set(p.x, p.y, p.z);
    gate.rotation.y = p.heading;
    gate.scale.setScalar(p.half / 8);
    this.group.add(gate);
    this.lamps = [-1, 0, 1].map((k) => {
      const lamp = this.#take('startlamp');
      const glow = this.materials.own('startglow');
      lamp.traverse((n) => {
        if (n.isMesh && n.material.name === '' && n.material.emissiveIntensity > 2) n.material = glow;
      });
      const q = this.track.place(0, k * 1.5);
      lamp.position.set(q.x, p.y + 4.1, q.z);
      this.group.add(lamp);
      return glow;
    });
  }

  /** Lanterns fill one by one during the countdown and turn green when the race is on. */
  lights(clock) {
    this.lamps.forEach((glow, k) => {
      const lit = clock > -3 + k;
      const go = clock >= 0;
      glow.emissive.set(go ? '#3dff6a' : '#ff3a1c');
      glow.emissiveIntensity = go ? 2 : lit ? 3.4 : 0.12;
    });
  }

  /** Something so big that the road goes through it or under it. */
  #span({ what, at }, look) {
    const p = this.track.place(at * this.track.length);
    const node = this.#take(what);
    node.position.set(p.x, p.y - 0.05, p.z);
    node.rotation.y = p.heading;
    this.group.add(node);
    if (what === 'bigbarn') node.add(this.#shafts(look, p.heading));
  }

  /** Sun through the missing roof boards: slanting blades of lit dust. */
  #shafts(look, heading) {
    const dice = makeDice(8);
    const high = THREE.MathUtils.degToRad(look.sun.height);
    const bearing = THREE.MathUtils.degToRad(look.sun.bearing) - heading;
    const down = new THREE.Vector3(-Math.sin(bearing) * Math.cos(high), -Math.sin(high), -Math.cos(bearing) * Math.cos(high));
    const spots = [];
    const fade = [];
    const index = [];
    for (let k = 0; k < 26; k++) {
      const top = new THREE.Vector3(Math.sign(-down.x || 1) * (4 + dice() * 5.6), 5.4 + dice() * 4, (dice() - 0.5) * 20);
      const reach = top.y / -down.y;
      const wide = 0.16 + dice() * 0.34;
      const start = spots.length / 3;
      for (const [end, side] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
        const q = top.clone().addScaledVector(down, end * Math.min(reach, 15));
        spots.push(q.x, q.y, q.z + side * wide);
        fade.push(end, side);
      }
      index.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(fade, 2));
    geometry.setIndex(index);
    const material = new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(look.sun.colour) } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vUv; uniform vec3 tint; void main() { gl_FragColor = vec4(tint * 0.34 * (1.0 - abs(vUv.y)) * (1.0 - vUv.x * 0.75), 1.0); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = 4;
    return mesh;
  }

  #stand({ what, x, z, turn = 0, size = 1, afloat }) {
    const node = this.#take(what);
    const y = afloat ?? farHeight(this.track, x, z) - 0.05;
    node.position.set(x, y, z);
    node.rotation.y = turn;
    node.scale.setScalar(size);
    this.group.add(node);
    if (what === 'windmill') {
      const sails = this.#take('windmill_sails');
      sails.position.set(0, 8.6, 2.7);
      node.add(sails);
      this.turning.push({ node: sails, axis: 'z', pace: -0.55 });
    }
    if (what === 'watermill') {
      const wheel = this.#take('watermill_wheel');
      wheel.position.set(4.95, 1.4, 0);
      node.add(wheel);
      this.turning.push({ node: wheel, axis: 'x', pace: 0.5 });
    }
    // Crows fill the benches of a grandstand.
    if (what === 'grandstand') {
      node.updateMatrixWorld(true);
      for (let row = 0; row < 4; row++) for (let seat = -7; seat <= 7; seat++) this.perches.push({ ...node.localToWorld(new THREE.Vector3(seat * 0.86 + ((seat * 7 + row * 3) % 5) * 0.05, 0.76 + row * 0.72, -row)), heading: turn });
    }
  }

  #trees(look, puffs, dice) {
    const { track } = this;
    const trunks = [];
    const wood = track.plan.trees ?? { count: 90 };
    let tries = 0;
    while (trunks.length < wood.count && tries++ < 4000) {
      const x = (dice() - 0.5) * 310;
      const z = (dice() - 0.5) * 310;
      const clear = track.wallAt(x, z);
      if (track.wet && track.waterAt(x, z) > track.heightAt(x, z) - 0.15) continue;
      if ((track.plan.over ?? []).some((o) => { const p = track.place(o.at * track.length); return Math.hypot(p.x - x, p.z - z) < 21; })) continue;
      if ((track.plan.crops ?? []).some((f) => Math.hypot(f.x - x, f.z - z) < Math.min(f.wide, f.deep) * 0.62)) continue;
      if (clear < (wood.clear ?? 5) || (track.plan.scenery ?? []).some((s) => Math.hypot(s.x - x, s.z - z) < 9)) continue;
      const y = track.heightAt(x, z);
      const size = 0.8 + dice() * 0.6;
      const turn = dice() * 6;
      trunks.push({ x, y, z, heading: wood.kinds ? turn * 0.12 : turn, size });
      const poplar = dice() < (wood.poplars ?? 0.3);
      const tint = dice() * 0.5;
      const colour = wood.colours?.[Math.floor(dice() * wood.colours.length)];
      if (wood.kinds) continue; // these have a model of their own
      if (poplar) {
        for (let k = 0; k < 5; k++) puffs.add(x, y + (2.2 + k * 1.5) * size, z, (1.25 - k * 0.17) * size, 1.35 * size, (1.25 - k * 0.17) * size, tint + k * 0.09, colour);
      } else {
        for (let k = 0; k < 8; k++) {
          const a = k * 2.4;
          const r = k === 0 ? 0 : 1.45;
          puffs.add(x + Math.cos(a) * r * size, y + (3.5 + (k % 3) * 0.85 + (k === 0 ? 1.7 : 0)) * size, z + Math.sin(a) * r * size, 1.65 * size, 1.35 * size, 1.65 * size, tint + (k % 3) * 0.16, colour);
        }
      }
    }
    // The far treeline, on the hills beyond the map.
    for (let i = 0; i < (wood.far ?? 260); i++) {
      const a = dice() * Math.PI * 2;
      const r = 195 + dice() ** 1.5 * 330;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const size = 4.5 + dice() * 5;
      if (Math.max(Math.abs(x), Math.abs(z)) < 164) continue;
      puffs.add(x, farHeight(track, x, z) + size * 0.45, z, size, size * (0.6 + dice() * 0.3), size, dice() * 0.5);
    }
    const kinds = wood.kinds ?? ['trunk'];
    kinds.forEach((kind, k) => {
      const spots = trunks.filter((_, i) => i % kinds.length === k);
      if (spots.length) this.group.add(plantMany(this.parts[kind], this.materials, spots));
    });
  }

  /** Arrow boards on the outside of every bend that needs lifting for. */
  #boards() {
    const { track } = this;
    const spots = [];
    let last = -99;
    for (let i = 0; i < track.count; i += 2) {
      const bend = track.bend[i];
      if (Math.abs(bend) < 0.036 || i - last < 9) continue;
      last = i;
      const hand = Math.sign(bend);
      const p = track.place(i * track.step, -hand * (track.half[i] + 3.3));
      if (track.wallAt(p.x, p.z) < 0.4) continue;
      const inner = track.place(i * track.step - 8, 0);
      spots.push({ x: p.x, y: p.y, z: p.z, heading: Math.atan2(inner.x - p.x, inner.z - p.z), hand });
    }
    for (const hand of [-1, 1]) {
      const side = spots.filter((s) => s.hand === hand);
      if (!side.length) continue;
      const part = this.parts.arrowboard.clone(true);
      const group = new THREE.Group();
      part.scale.x = hand > 0 ? 1 : -1;
      group.add(part);
      for (const s of side) {
        const board = this.materials.dress(group.clone(true));
        board.position.set(s.x, s.y, s.z);
        board.rotation.y = s.heading;
        this.group.add(board);
      }
    }
  }

  #bunting(look) {
    const { track } = this;
    const poles = [];
    const flags = [];
    const colours = look.bunting ?? ['#ff3b2f', '#ffffff', '#1f9bf0', '#ffcb14', '#ff4f9e'];
    for (const run of track.plan.bunting ?? []) {
      for (const hand of [-1, 1]) {
        let last = null;
        for (let s = run.from * track.length; s <= run.to * track.length; s += 11) {
          const mid = track.place(s);
          const p = track.place(s, hand * (mid.half + 2.9));
          if (track.wallAt(p.x, p.z) < 0) {
            last = null;
            continue;
          }
          poles.push({ x: p.x, y: p.y - 0.2, z: p.z, heading: p.heading });
          if (last) {
            for (let k = 1; k < 12; k++) {
              const t = k / 12;
              const sag = 4 * t * (1 - t) * 0.9;
              flags.push({ x: last.x + (p.x - last.x) * t, y: last.y + (p.y - last.y) * t + 4.3 - sag, z: last.z + (p.z - last.z) * t, heading: Math.atan2(p.x - last.x, p.z - last.z) + Math.PI / 2, colour: colours[(k + poles.length) % colours.length] });
            }
          }
          last = p;
        }
      }
    }
    if (!poles.length) return;
    const pole = new THREE.CylinderGeometry(0.06, 0.08, 4.8, 8);
    pole.translate(0, 2.4, 0);
    this.group.add(instanced(pole, this.materials.own('cream'), poles));
    const flag = new THREE.BufferGeometry();
    flag.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, 0, 0, 0.3, 0, 0, 0, -0.62, 0.06], 3));
    flag.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.5, 1, 0, 0.5, 1, 0, 0.5, 1], 3));
    this.group.add(instanced(flag, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), flags));
  }

  #crows(posts, dice) {
    const spots = [];
    posts.forEach((p) => {
      if (dice() < (this.track.plan.crows ?? 0.16)) spots.push({ x: p.x, y: p.y + 1.52, z: p.z, heading: p.heading + (dice() < 0.5 ? 1 : -1) * (1.2 + dice() * 0.7), size: 0.8 + dice() * 0.2, beat: dice() * 6 });
    });
    for (const p of this.perches) if (dice() < 0.72) spots.push({ x: p.x, y: p.y, z: p.z, heading: p.heading + (dice() - 0.5) * 0.7, size: 0.98 + dice() * 0.3, beat: dice() * 6 });
    if (!spots.length) return null;
    const group = plantMany(this.parts.crowbird, this.materials, spots);
    this.group.add(group);
    return { group, spots, at: new THREE.Object3D() };
  }

  step(dt, clock, karts) {
    for (const { node, axis, pace } of this.turning) node.rotation[axis] += dt * pace;
    if (!this.crows) return;
    // Crows hop and turn when a kart comes by.
    const { group, spots, at } = this.crows;
    spots.forEach((s, i) => {
      let near = 0;
      for (const kart of karts) near = Math.max(near, 1 - Math.hypot(kart.x - s.x, kart.z - s.z) / 16);
      s.wake = Math.max(0, (s.wake ?? 0) + (near - (s.wake ?? 0)) * Math.min(1, dt * 5));
      at.position.set(s.x, s.y + Math.abs(Math.sin(clock * 9 + s.beat)) * 0.35 * s.wake, s.z);
      at.rotation.set(0, s.heading + Math.sin(clock * 1.3 + s.beat) * 0.4, Math.sin(clock * 9 + s.beat) * 0.2 * s.wake);
      at.scale.setScalar(s.size);
      at.updateMatrix();
      for (const mesh of group.children) mesh.setMatrixAt(i, at.matrix);
    });
    for (const mesh of group.children) mesh.instanceMatrix.needsUpdate = true;
  }
}
