// Every blade, ear and reed standing on the map. The land is split in squares; the near ones are
// planted thickly, the far ones thinly, and each blade looks up its own height in the mow map.
import * as THREE from '../../vendor/three.min.js';
import { FIELD } from '../track/track-shape.js';
import { MAP_WORDS } from './growth-maps.js';
import { makeDice } from '../race/dice.js';

const SQUARE = 8;
const RINGS = [
  { upTo: 20, tufts: 2100, blades: 3, joints: 3, wide: 0.05 },
  { upTo: 44, tufts: 980, blades: 3, joints: 2, wide: 0.085 },
  { upTo: 104, tufts: 380, blades: 3, joints: 1, wide: 0.17 },
];

/** Five petals and a yellow heart; from far away one leaning square does. `shape` is distance, lift, angle, part. */
function flowerHead(x, high, z, tilt, roll, turn, petals, root, shape, lean, index) {
  const put = (far, lift, angle, part) => {
    root.push(x, high, z);
    shape.push(far, lift, turn + angle, part);
    lean.push(tilt, roll);
    return root.length / 3 - 1;
  };
  for (let k = 0; k < petals; k++) {
    const a = (k / petals) * Math.PI * 2;
    const at = [put(0.12, 0, a, 1), put(0.62, 0.15, a - 0.56, 1), put(0.98, 0.3, a - 0.38, 1), put(1.12, 0.32, a, 1), put(0.98, 0.3, a + 0.38, 1), put(0.62, 0.15, a + 0.56, 1)];
    for (let j = 1; j < 5; j++) index.push(at[0], at[j], at[j + 1]);
  }
  const out = petals ? 0.3 : 1;
  const at = [0, 1, 2, 3].map((k) => put(out, petals ? 0.14 : 0, k * 1.5708, petals ? 2 : 1));
  index.push(at[0], at[1], at[2], at[0], at[2], at[3]);
}

// Where a blade is jointed and how wide it is there. Corn is a thin stalk with a fat ear on it.
const LEAF = (joints) => Array.from({ length: joints }, (_, j) => [j / joints, 1 - (j / joints) * 0.45]);
const CORN = [[0, 0.62], [0.36, 0.46], [0.6, 0.5], [0.79, 1.65]];

/** One square's worth of blades: position holds the root spot and the place along the blade. */
function plantSquare({ tufts, blades, joints, wide }, dice, flowersEvery, eared) {
  const cuts = eared && joints > 1 ? CORN.filter((_, j) => joints > 2 || j !== 1) : LEAF(joints);
  const root = [];
  const shape = [];
  const lean = [];
  const index = [];
  for (let t = 0; t < tufts; t++) {
    const x = dice() * SQUARE;
    const z = dice() * SQUARE;
    const bloom = flowersEvery > 0 && t % flowersEvery === 0 ? 1 + Math.floor(dice() * 4) : 0;
    const count = bloom ? 1 : blades;
    for (let b = 0; b < count; b++) {
      const turn = dice() * Math.PI * 2;
      const tilt = bloom ? 0.08 : 0.12 + dice() * 0.34;
      const high = bloom ? 1.02 + dice() * 0.2 : 0.68 + dice() * 0.42;
      const bx = x + (dice() - 0.5) * 0.12;
      const bz = z + (dice() - 0.5) * 0.12;
      const start = root.length / 3;
      const put = (side, up, kind) => {
        root.push(bx, high, bz);
        shape.push(side * wide * (bloom ? 0.4 : 1), up, turn, kind);
        lean.push(tilt, dice());
      };
      for (const [up, taper] of cuts) {
        put(-taper, up, 0);
        put(taper, up, 0);
      }
      put(0, 1, 0);
      for (let j = 0; j < cuts.length - 1; j++) index.push(start + j * 2, start + j * 2 + 1, start + j * 2 + 2, start + j * 2 + 1, start + j * 2 + 3, start + j * 2 + 2);
      const last = start + (cuts.length - 1) * 2;
      index.push(last, last + 1, last + 2);
      if (bloom) {
        flowerHead(bx, high, bz, tilt, dice(), dice() * 6.28, joints > 1 ? 5 : 0, root, shape, lean, index);
      }
    }
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(root, 3));
  geometry.setAttribute('shape', new THREE.Float32BufferAttribute(shape, 4));
  geometry.setAttribute('lean', new THREE.Float32BufferAttribute(lean, 2));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(root.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setIndex(index);
  return geometry;
}

export class GrowthBlades {
  constructor(maps, look, start, thick = 1) {
    this.group = new THREE.Group();
    this.uniforms = {
      ...maps.shared,
      root: { value: new THREE.Color(look.growth.root) },
      tip: { value: new THREE.Color(look.growth.tip) },
      dry: { value: new THREE.Color(look.growth.dry) },
      gapRoot: { value: new THREE.Color(look.growth.gapRoot) },
      gapTip: { value: new THREE.Color(look.growth.gapTip) },
      flowers: { value: look.flowers.map((c) => new THREE.Color(c)) },
      gapFlower: { value: new THREE.Color(look.gapFlower) },
      glow: { value: look.growth.glow ?? 0 },
      heart: { value: new THREE.Color(look.flowerHeart ?? '#ffcc22') },
      grain: { value: new THREE.Color(look.growth.grain ?? look.growth.dry) },
      chaff: { value: new THREE.Color(look.growth.chaff ?? look.growth.root) },
      ears: { value: look.growth.ears ?? 0 },
      tall: { value: look.growth.tall ?? 1 },
      stubble: { value: look.cut.stubble ?? 0.07 }, // metres the reel leaves standing
      startLine: { value: new THREE.Vector4(start.x, start.z, Math.sin(start.heading), Math.cos(start.heading)) },
      cutLight: { value: new THREE.Color(look.cut.light) },
      cutDark: { value: new THREE.Color(look.cut.dark) },
      reaped: { value: look.reaped?.short ?? 0 }, // how much of the growth beyond the fences is already in
      reapedTip: { value: new THREE.Color(look.reaped?.light ?? '#ffffff') },
      through: { value: new THREE.Vector3(0, 1, 0) }, // where the sun is, for light shining through blades
    };
    const dice = makeDice(77);
    this.rings = RINGS.map((ring, r) => {
      const geometry = plantSquare({ ...ring, tufts: Math.round(ring.tufts * thick) }, dice, look.flowersEvery?.[r] ?? [42, 60, 84][r], look.growth.ears > 0);
      const spots = new THREE.InstancedBufferAttribute(new Float32Array(1200 * 2), 2);
      spots.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('square', spots);
      const mesh = new THREE.Mesh(geometry, this.#material(r));
      mesh.frustumCulled = false;
      mesh.receiveShadow = r < 2;
      this.group.add(mesh);
      return { ...ring, mesh, spots, geometry };
    });
    this.view = new THREE.Frustum();
    this.box = new THREE.Box3();
  }

  #material(ring) {
    const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    material.defines = { RING: ring };
    material.customProgramCacheKey = () => `growth-${ring}`;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', /* glsl */ `#include <common>
          ${MAP_WORDS}
          attribute vec4 shape; attribute vec2 lean; attribute vec2 square;
          uniform vec3 root, tip, dry, gapRoot, gapTip, gapFlower; uniform vec3 flowers[4]; uniform vec4 crowd[8]; uniform float ears, tall, reaped, stubble; uniform vec3 heart, reapedTip, cutLight, cutDark; uniform vec4 startLine;
          varying vec3 vBlade; varying float vUp; varying float vHeat; varying vec2 vEar;`)
        .replace('#include <begin_vertex>', /* glsl */ `
          vec2 at = square + position.xz;
          vec2 spot = mapSpot(at);
          vec4 place = texture2D(placeMap, spot);
          vec4 mow = texture2D(growthMap, spot);
          float grown = mow.r;
          float wild = place.a;
          float kerb = (place.g * 255.0 - 128.0) / 12.0;
          float beyond = smoothstep(0.1, 0.9, (place.b * 255.0 - 128.0) / 12.0) * step(0.001, reaped) * (1.0 - wild);
          float full = place.r * 1.6 * mix(tall, 1.2, wild) * (1.0 - beyond * reaped); // what grows wild in the gaps is tall as it is
          float high = full * position.y * smoothstep(0.08, 0.95, grown + (hash21(at * 7.3) - 0.5) * 0.12);
          high = mix(max(high, 0.0), 0.0, step(-0.32, kerb) * step(kerb, 0.42) * (1.0 - wild));
          // The heath fire: nothing stands behind it, and what is about to burn glows.
          float toFire = at.x - fireLine(at.y);
          high *= 1.0 - step(toFire, 0.0) * step(-1.6, toFire);
          vHeat = exp(-max(0.0, toFire) * 0.42) * step(0.0, toFire);
          // What the reel leaves behind: short stalks, thick near the eye and gone further off.
          float shorn = 0.0;
          #if RING == 0
            float stub = stubble * (0.55 + 0.9 * lean.y) * (1.0 - smoothstep(11.0, 19.0, distance(vec3(at.x, groundAt(at), at.y), cameraPosition)));
            // The grid is rolled short, so that its chalk can be seen.
            vec2 past = at - startLine.xy;
            stub *= 1.0 - 0.82 * step(-47.0, dot(past, startLine.zw)) * step(dot(past, startLine.zw), 3.0) * step(length(past), 60.0);
            shorn = step(high, stub) * step(0.05, place.r) * step(0.0, toFire) * (1.0 - step(-0.36, kerb) * step(kerb, 0.42) * (1.0 - wild)) * (1.0 - step(0.5, shape.w)) * (1.0 - step(0.3, beyond));
            high = mix(high, stub, shorn);
          #endif
          float up = shape.y;
          float turn = shape.z;
          vec2 face = vec2(cos(turn), sin(turn));
          float gust = sin(at.x * 0.23 + clock * 1.7) * cos(at.y * 0.19 - clock * 1.2) * 0.5 + 0.5;
          vec2 bow = vec2(-face.y, face.x) * lean.x + vec2(0.7, 0.45) * (0.10 + 0.24 * gust) + vec2(sin(clock * 3.1 + lean.y * 40.0), cos(clock * 2.7 + lean.y * 31.0)) * 0.03;
          for (int k = 0; k < 8; k++) {
            vec2 off = at - crowd[k].xy;
            float near = 1.0 - smoothstep(0.55, 1.9, length(off));
            bow += normalize(off + 0.001) * near * 1.5 * crowd[k].z;
            high *= 1.0 - 0.45 * near * crowd[k].z;
          }
          float curve = up * up;
          vec3 transformed = vec3(at.x, 0.0, at.y);
          transformed.xz += bow * curve * high;
          transformed.y = groundAt(at) - 0.02 + high * up * (1.0 - 0.22 * dot(bow, bow) * up);
          float thin = mix(smoothstep(0.02, 0.12, high), 1.0, shorn);
          float bloom = shape.w;
          if (bloom > 0.5) {
            // The head leans to whoever looks at it, so it reads as a flower and not as an edge.
            float size = 0.1 + 0.045 * wild + 0.035 * float(RING);
            vec2 eyeWay = normalize(cameraPosition.xz - at);
            transformed.xz = at + bow * high + face * shape.x * size;
            transformed.y = groundAt(at) + high * (1.0 - 0.22 * dot(bow, bow)) + (up - dot(face, eyeWay) * shape.x * 0.95) * size;
            // Flowers stand in drifts of one colour, not scattered like confetti.
            float drift = noise21(at * 0.07 + 31.0) * 0.7 + noise21(at * 0.33) * 0.3;
            if (high < 0.2 || (drift < 0.5 && wild < 0.5)) transformed.y = -50.0;
          } else {
            transformed.xz += face * shape.x * (0.45 + 0.55 * min(1.0, high * 1.6)) * (1.0 + 0.5 * wild) * (1.0 - 0.62 * shorn * step(0.001, ears));
            if (high < 0.03) transformed.y = -50.0;
          }
          float patchy = noise21(at * 0.12) * 0.65 + noise21(at * 0.6) * 0.35;
          vec3 low = mix(root, gapRoot, wild);
          vec3 top = mix(mix(tip, dry, smoothstep(0.35, 0.85, patchy) * 0.75), mix(gapTip, dry, lean.y * 0.5), wild);
          low = mix(low, reapedTip * 0.72, beyond);
          top = mix(top, reapedTip, beyond);
          vBlade = mix(low, top * (0.86 + 0.28 * lean.y), pow(up, mix(1.15, 0.75, ears)) * thin);
          vec2 comb = mow.gb * 2.0 - 1.0;
          float lay = clamp(dot(comb, normalize(at - cameraPosition.xz)) * 1.6, -1.0, 1.0);
          vec3 stalk = mix(cutDark, cutLight, 0.5 + 0.5 * lay);
          vBlade = mix(vBlade, mix(stalk * 0.74, mix(stalk * (1.0 + 0.42 * lean.y), tip, step(0.9, lean.y) * 0.6), up), shorn);
          if (bloom > 0.5) vBlade = mix(flowers[int(mod(floor(noise21(at * 0.045 + 7.0) * 9.0) + step(0.86, lean.y), 4.0))], gapFlower, step(0.5, wild)) * (0.62 + 0.42 * min(1.0, shape.x));
          if (bloom > 1.5) vBlade = heart;
          vUp = up;
          vEar = vec2(sign(shape.x), ears * (1.0 - shorn) * (1.0 - 0.8 * wild) * (1.0 - 0.6 * beyond) * step(bloom, 0.5));`)
        .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);\ngl_Position = projectionMatrix * mvPosition;')
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(transformed, 1.0);')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBlade; varying float vUp; varying float vHeat; varying vec2 vEar; uniform vec3 through, grain, chaff; uniform float glow;')
        .replace('#include <color_fragment>', /* glsl */ `
          diffuseColor.rgb = vBlade;
          #if RING < 2
            // Grains in two rows up the ear, left and right out of step.
            float along = (vUp - 0.6) / 0.4;
            float seat = fract(along * 6.0 - abs(vEar.x) * 0.8 + 0.5 * step(0.0, vEar.x));
            float plump = smoothstep(0.0, 0.32, seat) * (1.0 - 0.45 * smoothstep(0.62, 1.0, seat)) * smoothstep(0.02, 0.3, abs(vEar.x));
            plump = mix(plump, 0.74, smoothstep(6.0, 22.0, length(vViewPosition)) * 0.85); // too fine to see from far off
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(chaff, grain, plump), vEar.y * smoothstep(-0.06, 0.04, along));
          #endif`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <opaque_fragment>', /* glsl */ `
          vec3 toEye = normalize(vViewPosition);
          float against = pow(max(0.0, dot(-toEye, normalize((viewMatrix * vec4(through, 0.0)).xyz))), 3.0);
          outgoingLight += vBlade * against * vUp * 0.9;
          outgoingLight += vBlade * glow * vUp * vUp;
          outgoingLight += vec3(1.0, 0.3, 0.05) * vHeat * (0.25 + 0.5 * vUp);
          #include <opaque_fragment>`);
    };
    return material;
  }

  /** Picks the squares the camera can see and how thickly each is planted. */
  settle(camera, focus) {
    this.view.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const eye = camera.position;
    const reach = RINGS.at(-1).upTo;
    const counts = this.rings.map(() => 0);
    const half = FIELD / 2;
    const from = (v) => Math.max(0, Math.floor((v - reach + half) / SQUARE));
    const to = (v) => Math.min(FIELD / SQUARE - 1, Math.floor((v + reach + half) / SQUARE));
    for (let j = from(eye.z); j <= to(eye.z); j++) {
      for (let i = from(eye.x); i <= to(eye.x); i++) {
        const x = i * SQUARE - half;
        const z = j * SQUARE - half;
        const d = Math.hypot(Math.max(0, Math.abs(eye.x - x - SQUARE / 2) - SQUARE / 2), Math.max(0, Math.abs(eye.z - z - SQUARE / 2) - SQUARE / 2));
        const r = this.rings.findIndex((ring) => d < ring.upTo);
        if (r < 0) continue;
        this.box.min.set(x - 1, eye.y - 24, z - 1);
        this.box.max.set(x + SQUARE + 1, eye.y + 14, z + SQUARE + 1);
        if (!this.view.intersectsBox(this.box)) continue;
        const { spots } = this.rings[r];
        if (counts[r] >= spots.count) continue;
        spots.setXY(counts[r], x, z);
        counts[r] += 1;
      }
    }
    this.rings.forEach(({ geometry, spots }, r) => {
      geometry.instanceCount = counts[r];
      spots.needsUpdate = true;
    });
  }
}
