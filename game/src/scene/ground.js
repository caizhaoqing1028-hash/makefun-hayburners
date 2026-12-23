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
    reaped: { value: look.reaped ? 1 : 0 },
    reapedLight: { value: new THREE.Color(look.reaped?.light ?? '#ffffff') },
    reapedDark: { value: new THREE.Color(look.reaped?.dark ?? '#ffffff') },
    rows: { value: look.reaped?.wild ? 0 : 1 }, // hay is taken in rows, a moor is not
    ashLight: { value: new THREE.Color(look.ash?.light ?? '#5a525a') },
    ashDark: { value: new THREE.Color(look.ash?.dark ?? '#1b171a') },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, maps.shared, paint);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${MAP_WORDS}\nvarying vec3 vLand; uniform vec3 root, tip, dry, cutLight, cutDark, soil, hayTint, reapedLight, reapedDark, ashLight, ashDark; uniform float reaped, rows;`)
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
        // Beyond the fences the harvest is in and the grass comes up in long stripes: the road is the crop still standing.
        float beyond = smoothstep(0.1, 0.9, (place.b * 255.0 - 128.0) / 12.0) * reaped * (1.0 - place.a);
        float row = smoothstep(-0.35, 0.35, sin((vLand.x * 0.42 + vLand.z * 0.91 + 2.5 * noise21(vLand.xz * 0.02)) * 0.85));
        vec3 aftermath = mix(reapedDark, reapedLight, clamp(mix(broad, row, rows) * 0.55 + broad * 0.42 + (fine - 0.5) * 0.4 * near, 0.0, 1.0));
        land = mix(land, aftermath, beyond);
        land = mix(land, soil * (0.75 + 0.45 * fine), smoothstep(0.75, 0.1, abs(kerb)) * 0.85 * (1.0 - place.a));
        // Behind the heath fire: ash, grey on the road and black beyond it, with embers that die down.
        float behind = fireLine(vLand.z) - vLand.x + (noise21(vLand.xz * 0.9) - 0.5) * 1.7 + (fine - 0.5) * 0.8;
        float ash = smoothstep(-0.2, 0.5, behind);
        float offRoad = smoothstep(-0.2, 1.4, kerb) * (1.0 - place.a);
        vec3 cinder = mix(ashLight, ashDark, clamp(offRoad * 0.75 + (broad - 0.35) * 0.55 + (fine - 0.5) * 0.7 * near, 0.0, 1.0));
        land = mix(land, cinder, ash * (1.0 - 0.9 * stand * step(3.0, behind)));
        float coal = noise21(vLand.xz * 3.1) * 0.55 + noise21(vLand.xz * 8.3 + 5.0) * 0.45;
        // Embers glow in the cracks near the line; far away and long after they are only a dull red.
        float ember = ash * smoothstep(0.62 + 0.2 * smoothstep(0.0, 14.0, behind), 0.95, coal) * (0.75 + 0.25 * sin(clock * 2.3 + coal * 40.0)) * exp(-max(0.0, behind) / 11.0) * (0.25 + 0.75 * near);
        float warmth = exp(-abs(behind) / 1.7);
        diffuseColor.rgb = land;`)
      // Ash is soot: no sheen on it, not even against the sun.
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 *= 1.0 - 0.94 * ash; material.specularColorBlended *= 1.0 - 0.94 * ash;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += (vec3(1.0, 0.2, 0.02) * ember * 2.6 + vec3(1.0, 0.3, 0.05) * warmth * 0.5) * step(-9000.0, fireX);');
  };
  const land = new THREE.Mesh(geometry, material);
  land.receiveShadow = true;

  return land;
}
