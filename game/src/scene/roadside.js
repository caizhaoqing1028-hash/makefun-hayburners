// What marks the edge of the road: painted kerb stones, then a fence or a hedge on the wall line.
// Where a hedge is missing a gap may be hiding.
import * as THREE from '../../vendor/three.min.js';
import { makeDice } from '../race/dice.js';

const KERB = 1.5;
const EDGES = {
  rails: { post: [0.17, 1.4], rails: [0.5, 0.95], thick: [0.07, 0.17], sag: 0 },
  bales: { post: [0.2, 1.5], rails: [0.62, 1.12], thick: [0.05, 0.09], sag: 0.05 },
  rope: { post: [0.15, 1.15], rails: [0.42, 0.82], thick: [0.06, 0.06], sag: 0.13 },
  stones: { courses: 3 }, // a dry wall of loose slabs
};
const SLAB = { long: 0.6, high: 0.27 };

function bevelBox(w, h, d, cut) {
  const shape = new THREE.Shape();
  const x = w / 2;
  shape.moveTo(-x, 0);
  shape.lineTo(-x, h - cut);
  shape.lineTo(-x + cut, h);
  shape.lineTo(x - cut, h);
  shape.lineTo(x, h - cut);
  shape.lineTo(x, 0);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: d - cut * 2, bevelEnabled: true, bevelSize: cut * 0.6, bevelThickness: cut, bevelSegments: 1 });
  geometry.translate(0, 0, -(d - cut * 2) / 2);
  return geometry;
}

/** A field stone: a box with every corner knocked about. */
function slab() {
  const geometry = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const spots = geometry.attributes.position;
  const dice = makeDice(12);
  const corners = Array.from({ length: 8 }, () => [dice() - 0.5, dice() - 0.5, dice() - 0.5]);
  for (let i = 0; i < spots.count; i++) {
    const at = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const off = corners[(at[0] > 0 ? 1 : 0) + (at[1] > 0 ? 2 : 0) + (at[2] > 0 ? 4 : 0)];
    spots.setXYZ(i, ...at.map((v, k) => v + off[k] * 0.3));
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function instanced(geometry, material, spots) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const at = new THREE.Object3D();
  at.rotation.order = 'YXZ';
  const c = new THREE.Color();
  spots.forEach((s, i) => {
    at.position.set(s.x, s.y, s.z);
    at.rotation.set(s.pitch ?? 0, s.heading ?? 0, s.roll ?? 0);
    at.scale.set(s.sx ?? 1, s.sy ?? 1, s.sz ?? 1);
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
    if (s.colour) mesh.setColorAt(i, c.set(s.colour));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

export function buildRoadside(track, look, puffs, materials) {
  const group = new THREE.Group();
  const edge = EDGES[look.edge];
  const bales = [];
  const dice = makeDice(5);
  const stones = [];
  const posts = [];
  const rails = [];
  const slabs = [];
  const perches = []; // where a crow can sit when there are no posts
  const count = Math.round(track.length / KERB);
  for (const hand of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) * (track.length / count);
      const mid = track.place(along);
      const p = track.place(along, hand * (mid.half + 0.12));
      const q = track.place(along + 0.7, hand * (mid.half + 0.12));
      const o = track.place(along - 0.7, hand * (mid.half + 0.12));
      if (track.gapAt(p.x, p.z) >= 0 && track.wallAt(p.x, p.z) < -2.6) continue;
      const run = Math.hypot(q.x - o.x, q.z - o.z) / 1.4;
      stones.push({ x: p.x, y: p.y - 0.06, z: p.z, heading: Math.atan2(q.x - o.x, q.z - o.z), pitch: -Math.atan2(q.y - o.y, 1.4 * run), sz: run, colour: look.kerb[Math.floor(i / 2) % look.kerb.length] });
    }
  }
  const stone = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  if (look.kerbGlow) {
    // At night the paint gives a little light back.
    stone.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${look.kerbGlow.toFixed(2)};`);
    };
  }
  group.add(instanced(bevelBox(0.62, 0.24, KERB - 0.06, 0.06), stone, stones));

  // The wall line: fence outside, hedge inside, unless the plan says otherwise.
  const wood = new THREE.MeshStandardMaterial({ roughness: 0.85, color: look.fence ?? '#e9dcc0' });
  const wallSide = (edge, hand, hedge) => {
    const p = track.place(edge.along, hand * (edge.half + 2.35));
    if (track.wallAt(p.x, p.z) < -0.7) return null;
    return { ...p, hedge };
  };
  const step = 2.4;
  for (const hand of [-1, 1]) {
    let last = null;
    for (let s = 0; s < track.length; s += step) {
      const mid = track.place(s);
      const hedge = (track.plan.hedges ?? []).some((h) => h.hand === hand && s / track.length >= h.from && s / track.length < h.to);
      const roofed = track.bare[mid.index ?? Math.floor(s / track.step) % track.count] === 1;
      const here = roofed ? null : wallSide({ along: s, half: mid.half }, hand, hedge);
      if (here && hedge) {
        for (let k = 0; k < 2; k++) {
          const q = track.place(s + k * step * 0.5, hand * (mid.half + 2.75));
          if (track.wallAt(q.x, q.z) < -0.4) continue;
          puffs.add(q.x, q.y + 0.75, q.z, 1.05 + dice() * 0.2, 1.05 + dice() * 0.25, 1.05 + dice() * 0.2, 0.15 + dice() * 0.6);
        }
      } else if (here && look.edge === 'bales' && -mid.bend * hand > 0.012) {
        // Straw bales catch whoever runs wide.
        for (let k = 0; k < 2; k++) {
          const q = track.place(s + k * step * 0.5, hand * (mid.half + 2.75));
          if (track.wallAt(q.x, q.z) < 0.1) continue;
          for (let up = 0; up < 2; up++) bales.push({ x: q.x, y: q.y + 0.3 + up * 0.61, z: q.z, heading: q.heading + (dice() - 0.5) * 0.16, sz: 1 });
        }
        last = { ...here, hedge: true };
        continue;
      } else if (here && edge.courses) {
        for (let c = 0; c < edge.courses; c++) {
          for (let k = 0; k < step / SLAB.long; k++) {
            const q = track.place(s + (k + (c % 2) * 0.5) * SLAB.long, hand * (mid.half + 2.6 + (dice() - 0.5) * 0.1));
            if (track.wallAt(q.x, q.z) < 0.1) continue;
            const shade = new THREE.Color(look.wall[Math.floor(dice() * look.wall.length)]).multiplyScalar((0.62 + 0.19 * c) * (0.85 + dice() * 0.3));
            slabs.push({ x: q.x, y: q.y + 0.12 + c * SLAB.high * 0.94, z: q.z, heading: q.heading + (dice() - 0.5) * 0.3, roll: (dice() - 0.5) * 0.14, sx: 0.42 + dice() * 0.16 - c * 0.04, sy: SLAB.high * (0.95 + dice() * 0.35), sz: SLAB.long * (0.95 + dice() * 0.35), colour: shade });
          }
        }
        perches.push({ x: here.x, y: here.y - 0.62, z: here.z, heading: here.heading });
      } else if (here) {
        posts.push({ x: here.x, y: here.y - 0.2, z: here.z, heading: here.heading, sy: 0.95 + dice() * 0.12 });
        if (last && !last.hedge) {
          for (const h of edge.rails) {
            const dx = here.x - last.x;
            const dz = here.z - last.z;
            const len = Math.hypot(dx, dz);
            if (len > step * 1.9) continue;
            const parts = edge.sag ? 4 : 1;
            for (let k = 0; k < parts; k++) {
              const t0 = k / parts;
              const t1 = (k + 1) / parts;
              const dip = (t) => edge.sag * 4 * t * (1 - t);
              const y0 = last.y + (here.y - last.y) * t0 - dip(t0);
              const y1 = last.y + (here.y - last.y) * t1 - dip(t1);
              const tm = (t0 + t1) / 2;
              rails.push({ x: last.x + dx * tm, y: (y0 + y1) / 2 + h - 0.05, z: last.z + dz * tm, heading: Math.atan2(dx, dz), pitch: -Math.atan2(y1 - y0, len / parts), sz: len / parts / 2 + 0.02 });
            }
          }
        }
      }
      last = here;
    }
  }
  for (const gap of track.gaps) {
    for (const hand of [-1, 1]) {
      for (let i = 1; i < gap.samples.length - 1; i += 1.4) {
        const k = Math.floor(i);
        const a = gap.samples[k - 1] ?? gap.samples[k];
        const b = gap.samples[k + 1] ?? gap.samples[k];
        const h = Math.atan2(b[0] - a[0], b[1] - a[1]);
        const out = gap.samples[k][3] / 2 + 0.55;
        const x = gap.samples[k][0] - Math.cos(h) * out * hand;
        const z = gap.samples[k][1] + Math.sin(h) * out * hand;
        if (track.wallAt(x, z) < 0.1) continue;
        puffs.add(x, track.heightAt(x, z) + 0.95, z, 1.15 + dice() * 0.3, 1.3 + dice() * 0.5, 1.15 + dice() * 0.3, dice() * 0.5);
      }
    }
  }
  if (posts.length) group.add(instanced(bevelBox(edge.post[0], edge.post[1], edge.post[0], 0.03), wood, posts));
  if (posts.length && look.postCap) {
    // A painted head on every post, to be seen over standing wheat.
    const cap = bevelBox(edge.post[0] * 1.16, edge.post[1] * 0.3, edge.post[0] * 1.16, 0.03).translate(0, edge.post[1] * 0.72, 0);
    group.add(instanced(cap, new THREE.MeshStandardMaterial({ roughness: 0.6, color: look.postCap }), posts));
  }
  if (slabs.length) group.add(instanced(slab(), new THREE.MeshStandardMaterial({ roughness: 0.95 }), slabs));
  if (rails.length) group.add(instanced(bevelBox(edge.thick[0], edge.thick[1], 2, 0.015), wood, rails));
  if (bales.length) {
    const block = bevelBox(0.72, 0.6, 1.16, 0.05);
    // The straw's colour wants a corner shade: darker towards the ground.
    const shade = new Float32Array(block.attributes.position.count * 3);
    for (let i = 0; i < shade.length / 3; i++) shade.fill(0.78 + 0.22 * (block.attributes.position.getY(i) / 0.6 + 0.5), i * 3, i * 3 + 3);
    block.setAttribute('color', new THREE.BufferAttribute(shade, 3));
    group.add(instanced(block, materials.get('straw'), bales));
  }
  return { group, posts: [...posts, ...perches] };
}
