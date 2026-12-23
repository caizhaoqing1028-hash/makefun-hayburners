// Crops in rows beside the road, reeds and lilies along the water, ducks on it.
import * as THREE from '../../vendor/three.min.js';
import { plantMany } from './valley-props.js';
import { makeDice } from '../race/dice.js';

export class CropFields {
  constructor(track, look, parts, materials) {
    this.group = new THREE.Group();
    const dice = makeDice(57);
    const { plan } = track;
    const sun = THREE.MathUtils.degToRad(look.sun.bearing);
    const rows = new Map();
    const clearOfScenery = (x, z) => !plan.scenery.some((s) => s.what !== 'scarepost' && Math.hypot(s.x - x, s.z - z) < 7);
    for (const crop of plan.crops ?? []) {
      const c = Math.cos(crop.turn ?? 0);
      const s = Math.sin(crop.turn ?? 0);
      const spots = rows.get(crop.what) ?? [];
      rows.set(crop.what, spots);
      for (let u = -crop.wide / 2; u <= crop.wide / 2; u += crop.row) {
        for (let v = -crop.deep / 2; v <= crop.deep / 2; v += crop.gap) {
          const a = u + (dice() - 0.5) * 0.25;
          const b = v + (dice() - 0.5) * crop.gap * 0.5;
          const x = crop.x + a * c + b * s;
          const z = crop.z - a * s + b * c;
          if (track.wallAt(x, z) < 1.5 || !clearOfScenery(x, z)) continue;
          // Sunflowers all look at the sun.
          const heading = crop.what === 'sunflower' ? sun + (dice() - 0.5) * 0.5 : dice() * 6;
          spots.push({ x, y: track.heightAt(x, z) - 0.03, z, heading, size: (crop.what === 'sunflower' ? 1.12 : 1) * (0.85 + dice() * 0.32) });
        }
      }
    }
    this.#reeds(track, dice, rows);
    for (const [what, spots] of rows) if (spots.length) this.group.add(this.#plant(parts[what], materials, spots));
    this.ducks = (plan.ducks ?? []).map((d, i) => {
      const duck = materials.dress(parts.duck.clone(true));
      this.group.add(duck);
      return { ...d, node: duck, level: track.waterAt(d.x, d.z), beat: i * 2.1 };
    });
  }

  /** Near rows cast shadows; a field of thousands does not need to. */
  #plant(part, materials, spots) {
    const field = plantMany(part, materials, spots);
    for (const mesh of field.children) mesh.castShadow = spots.length < 500;
    return field;
  }

  /** Cattails wherever the water is shallow, lilies where it is a little deeper. */
  #reeds(track, dice, rows) {
    if (!track.wet) return;
    const reeds = [];
    const lilies = [];
    const wanted = track.plan.reeds ?? 120;
    const pads = track.plan.lilies ?? 40;
    for (let n = 0; n < 60000 && (reeds.length < wanted || lilies.length < pads); n++) {
      const x = (dice() - 0.5) * 312;
      const z = (dice() - 0.5) * 312;
      const level = track.waterAt(x, z);
      const deep = level - track.heightAt(x, z);
      if (deep < -0.1 || deep > 1.4 || track.wallAt(x, z) < 1) continue;
      if (deep < 0.45 && reeds.length < wanted) for (let k = 0; k < 3; k++) reeds.push({ x: x + (dice() - 0.5) * 1.6, y: level - deep - 0.05, z: z + (dice() - 0.5) * 1.6, heading: dice() * 6, size: 0.95 + dice() * 0.5 });
      else if (deep >= 0.45 && lilies.length < pads) lilies.push({ x, y: level + 0.01, z, heading: dice() * 6, size: 0.8 + dice() * 0.9 });
    }
    rows.set('cattails', reeds);
    rows.set('lily', lilies);
  }

  step(clock) {
    for (const d of this.ducks) {
      const a = clock * 0.22 + d.beat;
      d.node.position.set(d.x + Math.cos(a) * 2.2, d.level + Math.sin(clock * 2 + d.beat) * 0.015, d.z + Math.sin(a) * 2.2);
      d.node.rotation.set(0, -a, Math.sin(clock * 2.6 + d.beat) * 0.05);
      d.node.scale.setScalar(1.5);
    }
  }
}
