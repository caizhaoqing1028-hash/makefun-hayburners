// The land: soil and sward shaded from the live mow maps, so a lane shows the moment it is cut.
import * as THREE from '../../vendor/three.min.js';
import { FIELD } from '../track/track-shape.js';
import { MAP_WORDS } from './growth-maps.js';

export function layGround(track, maps, look) {
  const geometry = new THREE.PlaneGeometry(FIELD, FIELD, FIELD, FIELD);
  geometry.rotateX(-Math.PI / 2);
  const spots = geometry.attributes.position;
  for (let i = 0; i < spots.count; i++) spots.setY(i, track.heightAt(spots.getX(i), spots.getZ(i)));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const paint = {
    root: { value: new THREE.Color(look.growth.root) },
    tip: { value: new THREE.Color(look.growth.tip) },
    dry: { value: new THREE.Color(look.growth.dry) },
    cutLight: { value: new THREE.Color(look.cut.light) },
    cutDark: { value: new THREE.Color(look.cut.dark) },
    soil: { value: new THREE.Color(look.soil) },
    hayTint: { value: new THREE.Color(look.hay) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, maps.shared, paint);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${MAP_WORDS}\nvarying vec3 vLand; uniform vec3 root, tip, dry, cutLight, cutDark, soil, hayTint;`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec2 spot = mapSpot(vLand.xz);
        float ragged = (noise21(vLand.xz * 5.0) - 0.5) * 0.28;
        vec4 mow = texture2D(growthMap, spot);
        vec4 place = texture2D(placeMap, spot);
        float kerb = (place.g * 255.0 - 128.0) / 12.0;
        float stand = smoothstep(0.22, 0.5, mow.r + ragged);
        // Mown stripes: a lane combed away from the eye is light, one combed towards it is dark.
        vec2 comb = mow.gb * 2.0 - 1.0;
        vec2 eye = normalize(vLand.xz - cameraPosition.xz);
        float lay = clamp(dot(comb, eye) * 1.6, -1.0, 1.0);
        float reach = distance(vLand, cameraPosition);
        float near = 1.0 - smoothstep(10.0, 46.0, reach);
        // Stubble: short streaks lying along the comb.
        vec2 along = vec2(dot(vLand.xz, comb), dot(vLand.xz, vec2(-comb.y, comb.x)));
        float streak = noise21(along * vec2(2.6, 21.0)) * 0.6 + noise21(along * vec2(6.0, 47.0)) * 0.4;
        float fine = noise21(vLand.xz * 9.0) * 0.5 + noise21(vLand.xz * 23.0) * 0.5;
        float broad = noise21(vLand.xz * 0.09) * 0.6 + noise21(vLand.xz * 0.31) * 0.4;
        vec3 mown = mix(cutDark, cutLight, 0.5 + 0.5 * lay);
        mown *= (0.86 + 0.26 * broad) * (1.0 + (streak - 0.5) * 0.62 * near);
        mown = mix(mown, soil, 0.42 * smoothstep(0.66, 0.9, noise21(vLand.xz * 2.7) * 0.6 + fine * 0.4) * (0.35 + 0.65 * near));
        float hay = smoothstep(0.16, 0.6, mow.a * (0.45 + 0.95 * streak));
        mown = mix(mown, hayTint * (0.7 + 0.5 * streak), hay * 0.85);
        float away = smoothstep(18.0, 80.0, reach);
        vec3 sward = mix(mix(root, tip, 0.18 + 0.2 * fine), mix(root, mix(tip, dry, broad * 0.6), 0.62 + 0.25 * fine), away);
        vec3 land = mix(mown, sward, stand);
        land = mix(land, soil * (0.75 + 0.45 * fine), smoothstep(0.75, 0.1, abs(kerb)) * 0.85 * (1.0 - place.a));
        diffuseColor.rgb = land;`);
  };
  const land = new THREE.Mesh(geometry, material);
  land.receiveShadow = true;

  return land;
}
