// How the items look: hanging in their hoops, in flight, and on the ground before they strike.
import * as THREE from '../../vendor/three.min.js';

export const ITEM_COLOURS = { roller: '#ffb01f', bramble: '#ff3d9a', bees: '#ffe11a', rain: '#3aa0ff', deck: '#ff4a26' };
const SCATTER_SECONDS = 1.4;
const BALE_ON_ROAD = 2.15; // times its size on the rack, so it reads from three lanes away
const SHOWN = { roller: ['roller', 0.42], bramble: ['seed', 1.15], bees: ['bee', 2.7], rain: ['cloud', 0.3], deck: ['deckarm', 0.5] };

const HOOP = 1.45; // how much larger than its model a hoop hangs over the road

/** Paint for the rings that warn: seen through the growth, but never over a kart that stands in front. */
function groundSign(colour, more) {
  const material = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.92, depthWrite: false, ...more });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, 1.5, 0.0));
      gl_Position.z = nearer.z / nearer.w * gl_Position.w;`);
  };
  return material;
}

export class ItemModels {
  constructor(race, parts, kartParts, materials) {
    this.race = race;
    this.parts = { ...parts, deckarm: kartParts.deckarm, bale: kartParts.bale };
    this.materials = materials;
    this.group = new THREE.Group();
    this.loose = new Map();
    // An inked rim round every hoop, so that it stands out against sky, wheat and heather alike.
    this.bold = new THREE.TorusGeometry(0.78, 0.1, 8, 40).translate(0, 1.25, 0);
    this.ink = new THREE.MeshBasicMaterial({ color: '#2b1d10', side: THREE.BackSide });
    this.hoops = race.pickups.hoops.map((hoop) => this.#hang(hoop));
    const ring = (from, to) => new THREE.RingGeometry(from, to, 40).rotateX(-Math.PI / 2);
    this.ring = ring(0.86, 1);
    this.rim = ring(0.8, 1.06);
    // A low fence of light on the ring: seen from a driver's seat a flat ring is only a line.
    this.glow = new THREE.CylinderGeometry(0.93, 0.93, 0.34, 40, 1, true).translate(0, 0.17, 0);
    const fade = [];
    for (let i = 0; i < this.glow.attributes.position.count; i++) fade.push(1, 1, 1, this.glow.attributes.position.getY(i) > 0.1 ? 0 : 0.75);
    this.glow.setAttribute('color', new THREE.Float32BufferAttribute(fade, 4));
  }

  make(name, special) {
    return this.materials.dress(this.parts[name].clone(true), special);
  }

  shown(kind) {
    const [name, size] = SHOWN[kind];
    const holder = new THREE.Group();
    const model = this.make(name);
    holder.add(model);
    if (kind === 'deck') {
      // Both arms, folded out: a fat reel right across the hoop.
      const other = this.make(name);
      other.rotation.y = Math.PI;
      holder.add(other);
      for (const arm of [model, other]) arm.scale.set(1, 2.1, 2.1);
    }
    holder.scale.setScalar(size);
    return holder;
  }

  #hang(hoop) {
    const root = new THREE.Group();
    root.position.set(hoop.x, hoop.y, hoop.z);
    root.rotation.y = hoop.heading;
    const ribbon = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 0.5, roughness: 0.5, vertexColors: true });
    const ring = this.make('hoop', { ribbon });
    root.add(ring, new THREE.Mesh(this.bold, this.ink));
    const things = {};
    for (const kind of Object.keys(SHOWN)) {
      const thing = this.shown(kind);
      thing.position.y = 1.25;
      thing.visible = false;
      root.add(thing);
      things[kind] = thing;
    }
    root.scale.setScalar(HOOP);
    this.group.add(root);
    return { hoop, root, ribbon, things, size: 1 };
  }

  #sync(thing) {
    let model = this.loose.get(thing.id);
    if (model) return model;
    model = new THREE.Group();
    const mark = (colour = ITEM_COLOURS[thing.type]) => {
      const sign = new THREE.Mesh(this.ring, groundSign(colour));
      const rim = new THREE.Mesh(this.rim, groundSign('#2b1d10', { opacity: 0.75 }));
      const glow = new THREE.Mesh(this.glow, groundSign(colour, { vertexColors: true, side: THREE.DoubleSide }));
      [rim.renderOrder, sign.renderOrder, glow.renderOrder] = [3, 4, 5];
      if (thing.type !== 'rain') sign.add(rim, glow);
      this.group.add(sign);
      return sign;
    };
    if (thing.type === 'roller') {
      model.userData.roll = this.make('roller');
      model.userData.roll.scale.setScalar(1.08);
      model.add(model.userData.roll);
    } else if (thing.type === 'bramble') {
      model.userData.seed = this.make('seed');
      model.userData.bush = this.make('bramble');
      this.group.add(model.userData.seed);
      model.add(model.userData.bush);
      model.userData.sign = mark();
    } else if (thing.type === 'bees') {
      model.userData.bees = Array.from({ length: 9 }, () => {
        const bee = this.make('bee');
        bee.scale.setScalar(1.35);
        model.add(bee);
        return bee;
      });
      model.userData.sign = mark();
    } else if (thing.type === 'rain') {
      const cloud = this.make('cloud', { raincloud: this.materials.own('raincloud') });
      cloud.scale.setScalar(1.7);
      model.add(cloud);
      model.userData.sign = mark();
    } else if (thing.type === 'bale') {
      model.userData.bale = this.make('bale');
      model.userData.bale.scale.setScalar(BALE_ON_ROAD);
      model.add(model.userData.bale);
      model.userData.sign = mark(this.race.karts[thing.owner].driver.paint);
    }
    this.group.add(model);
    this.loose.set(thing.id, model);
    return model;
  }

  /** Bees that have stung somebody, or lost sight of him, fly apart. True while any are left. */
  #scatter(model, dt, clock) {
    const swarm = model.userData;
    const { x, y, z, spin } = this.race.karts[swarm.prey];
    if (spin.busy) model.position.set(x, y + 1.3, z);
    swarm.gone = (swarm.gone ?? 0) + dt;
    swarm.bees.forEach((bee, i) => {
      const a = i * 2.4 + swarm.gone * 2.2;
      const r = 1 + swarm.gone * (3.7 + (i % 3) * 0.7);
      bee.visible = i < 5; // a few are enough to say who did it, and the ring stays in sight
      bee.position.set(Math.cos(a) * r, Math.sin(clock * 9 + i) * 0.2 + swarm.gone * 1.1, Math.sin(a) * r);
      bee.rotation.y = -a;
      bee.scale.setScalar(1.35 * Math.max(0.01, Math.min(1, (SCATTER_SECONDS - swarm.gone) * 3)));
    });
    return swarm.gone < SCATTER_SECONDS;
  }

  step(dt, clock, fly) {
    const { race } = this;
    for (const h of this.hoops) {
      const kind = race.pickups.kindOf(h.hoop);
      const goal = h.hoop.empty > 0 ? 0.001 : 1;
      h.size += (goal - h.size) * Math.min(1, dt * 9);
      for (const [name, thing] of Object.entries(h.things)) {
        thing.visible = name === kind;
        thing.rotation.y = name === 'deck' ? 0.5 * Math.sin(clock * 1.7) : clock * 1.7; // a bar must never be seen end on
        thing.scale.setScalar(SHOWN[name][1] * h.size);
      }
      h.ribbon.color.set(ITEM_COLOURS[kind]);
      h.ribbon.emissive.set(ITEM_COLOURS[kind]);
      h.root.visible = h.size > 0.02;
      h.root.scale.setScalar(HOOP * (0.4 + 0.6 * h.size));
    }
    const seen = new Set();
    for (const thing of race.things) {
      seen.add(thing.id);
      const model = this.#sync(thing);
      const { track } = race;
      const { sign } = model.userData;
      model.position.set(thing.x, thing.y, thing.z);
      if (thing.type === 'roller') {
        model.position.y += 1.05;
        model.rotation.y = thing.heading;
        model.userData.roll.rotation.x = thing.rolled;
        if (Math.random() < dt * 40) fly.puff({ x: thing.x, y: thing.y + 0.3, z: thing.z, vx: 0, vy: 1, vz: 0, colour: '#d8c48a', a: 0.4, size: 0.7, grow: 2, life: 0.7, fall: -0.4 });
      } else if (thing.type === 'bramble') {
        const { seed, bush } = model.userData;
        const up = thing.sprout > 0;
        seed.visible = up;
        bush.visible = !up;
        const t = 1 - Math.max(0, thing.sprout) / thing.wait;
        seed.position.set(thing.fromX + (thing.x - thing.fromX) * t, thing.fromY + (thing.y - thing.fromY) * t + Math.sin(t * Math.PI) * 5, thing.fromZ + (thing.z - thing.fromZ) * t);
        seed.rotation.set(clock * 9, clock * 7, 0);
        bush.scale.setScalar(Math.max(0.01, thing.size));
        sign.position.set(thing.x, thing.y + 0.25, thing.z);
        sign.scale.setScalar(up ? 2.6 + Math.sin(clock * 18) * 0.25 : 0.001);
      } else if (thing.type === 'bees') {
        model.userData.bees.forEach((bee, i) => {
          const a = clock * (4 + i * 0.35) + i * 2.1;
          const r = 0.45 + 0.35 * Math.sin(clock * 3 + i);
          bee.position.set(Math.cos(a) * r, Math.sin(clock * 7 + i * 1.7) * 0.4, Math.sin(a) * r);
          bee.rotation.y = -a;
        });
        const prey = race.karts[thing.prey];
        model.userData.prey = Math.max(0, thing.prey);
        sign.visible = prey && Math.hypot(prey.x - thing.x, prey.z - thing.z) < 26;
        if (prey) sign.position.set(prey.x, prey.y + 0.3, prey.z);
        sign.scale.setScalar(1.7 + Math.sin(clock * 14) * 0.2);
      } else if (thing.type === 'bale') {
        const down = Math.min(1, thing.age / 0.5);
        const { bale } = model.userData;
        bale.position.y = (1 - down) * 0.8 + Math.abs(Math.sin(down * 7)) * 0.3 * (1 - down);
        bale.rotation.set((1 - down) * 6, thing.heading + 0.5 + thing.id, 0);
        sign.position.set(thing.x, thing.y + 0.25, thing.z);
        sign.scale.setScalar(1.45 + Math.sin(clock * 10) * 0.08);
      } else if (thing.type === 'rain') {
        const ground = track.heightAt(thing.x, thing.z);
        sign.visible = thing.there;
        sign.position.set(thing.x, ground + 0.4, thing.z);
        sign.scale.setScalar(5);
        sign.material.opacity = 0.4;
        if (thing.there) {
          for (let k = 0; k < 9; k++) {
            const a = Math.random() * 6.28;
            const r = Math.sqrt(Math.random()) * 4.6;
            fly.flake({ x: thing.x + Math.cos(a) * r, y: thing.y - 1 - Math.random() * 3, z: thing.z + Math.sin(a) * r, vx: 0, vy: -16, vz: 0, colour: '#bfe4ff', size: 0.3, life: 0.4, fall: 12, drag: 0, tumble: 0, turn: 0 });
          }
        }
      }
    }
    for (const [id, model] of this.loose) {
      if (seen.has(id)) continue;
      model.userData.sign?.removeFromParent();
      model.userData.seed?.removeFromParent();
      if (model.userData.bees && this.#scatter(model, dt, clock)) continue;
      model.removeFromParent();
      this.loose.delete(id);
    }
  }
}
