// The country beyond the map: hills that rise to the horizon under a quilt of fields and hedgerows.
import * as THREE from '../../vendor/three.min.js';
import { FIELD } from '../track/track-shape.js';
import { NOISE_WORDS } from './growth-maps.js';

const EDGE = FIELD / 2;

/** Height of the land outside the map; it meets the map's own edge without a step. */
export function farHeight(track, x, z) {
  const r = Math.max(Math.abs(x), Math.abs(z));
  if (r < EDGE) return track.heightAt(x, z);
  const out = r - EDGE;
  const rise = Math.min(1, out / 520);
  const swell = 24 * Math.sin(x * 0.0061 + 1.3) * Math.cos(z * 0.0057) + 13 * Math.sin((x + z) * 0.0113 + 0.4) + 7 * Math.sin(x * 0.021) * Math.sin(z * 0.018 + 2);
  const scale = track.plan.farHills ?? 1;
  return track.heightAt(x, z) * (1 - Math.min(1, out / 120)) + rise * rise * (3 - 2 * rise) * (34 + swell) * scale * (0.6 + out / 700);
}

export function farHills(track, look) {
  const turns = 220;
  const rings = 46;
  const geometry = new THREE.BufferGeometry();
  const spots = [];
  const index = [];
  for (let r = 0; r <= rings; r++) {
    const d = 150 * (1080 / 150) ** (r / rings);
    for (let a = 0; a < turns; a++) {
      const w = (a / turns) * Math.PI * 2;
      const x = Math.cos(w) * d;
      const z = Math.sin(w) * d;
      const inside = Math.max(Math.abs(x), Math.abs(z)) < EDGE - 1;
      spots.push(x, inside ? -14 : farHeight(track, x, z) - 0.35, z);
      if (r === rings) continue;
      const n = (a + 1) % turns;
      index.push(r * turns + a, r * turns + n, (r + 1) * turns + a, r * turns + n, (r + 1) * turns + n, (r + 1) * turns + a);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ roughness: 1 });
  const uniforms = { quilt: { value: look.quilt.map((c) => new THREE.Color(c)) }, hedge: { value: new THREE.Color(look.hedge) } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE_WORDS}\nvarying vec3 vLand; uniform vec3 quilt[6]; uniform vec3 hedge;`)
      .replace('#include <color_fragment>', /* glsl */ `
        // Fields: a net of straight-sided cells, each with its own crop and its own ploughing.
        vec2 w = vLand.xz + (vec2(noise21(vLand.xz * 0.011), noise21(vLand.zx * 0.011 + 7.0)) - 0.5) * 60.0;
        vec2 g = w / 62.0;
        vec2 cell = floor(g);
        vec2 f = fract(g);
        float d1 = 9.0; float d2 = 9.0; vec2 id = cell;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 o = vec2(float(i), float(j));
          vec2 r = o + 0.5 + 0.8 * (vec2(hash21(cell + o), hash21(cell + o + 31.7)) - 0.5) - f;
          float d = max(abs(r.x) * 0.9, abs(r.y));
          if (d < d1) { d2 = d1; d1 = d; id = cell + o; } else if (d < d2) d2 = d;
        }
        float pick = hash21(id + 3.3) * 5.99;
        vec3 crop = quilt[int(pick)];
        float way = hash21(id + 9.1) * 3.14;
        float reach = distance(vLand, cameraPosition);
        float rows = sin(dot(w, vec2(cos(way), sin(way))) * 1.5) * (1.0 - smoothstep(120.0, 420.0, reach));
        crop *= 0.94 + 0.12 * rows + 0.24 * (noise21(vLand.xz * 0.05) - 0.5);
        float line = (d2 - d1) * 62.0 + (noise21(vLand.xz * 0.35) - 0.5) * 3.4;
        crop = mix(hedge * (0.75 + 0.5 * noise21(vLand.xz * 0.6)), crop, smoothstep(2.2, 3.8, line));
        float copse = smoothstep(0.7, 0.74, noise21(vLand.xz * 0.016 + 40.0) * 0.8 + noise21(vLand.xz * 0.12) * 0.24);
        crop = mix(crop, hedge * (0.6 + 0.8 * noise21(vLand.xz * 0.45)), copse);
        diffuseColor.rgb = crop;`);
  };
  const hills = new THREE.Mesh(geometry, material);
  hills.frustumCulled = false;
  return hills;
}
