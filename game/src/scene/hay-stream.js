// What the reel cuts does not vanish: it flies back past the scarecrow's shoulders and lands
// on the rack, turning from growth into hay on the way. Once the rack is full, nothing more goes up.
import * as THREE from '../../vendor/three.min.js';
import { RACK_SIZE } from '../growth/hay-rack.js';

const STRAWS = 110; // for each kart

export class HayStream {
  constructor(models, look) {
    this.models = models;
    const karts = models.map(() => new THREE.Matrix4());
    this.flow = models.map(() => 0);
    this.uniforms = {
      karts: { value: karts },
      flow: { value: this.flow },
      clock: { value: 0 },
      fresh: { value: new THREE.Color(look.growth.tip) },
      hay: { value: new THREE.Color(look.hay) },
    };
    const straw = new THREE.InstancedBufferGeometry();
    straw.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0, -0.5, 0.5, 0, 0, 0, 0, 0.5], 3));
    straw.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    straw.setIndex([0, 1, 2, 0, 2, 3]);
    const seats = models.flatMap((_, k) => Array.from({ length: STRAWS }, (__, i) => [k, Math.random(), Math.random() * 2 - 1, (i + 0.5) / STRAWS]));
    straw.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array(seats.flat()), 4)); // whose, when, how far out, how readily
    straw.instanceCount = seats.length;
    this.mesh = new THREE.Mesh(straw, this.#material(models.length));
    this.mesh.frustumCulled = false;
  }

  #material(many) {
    const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    material.defines = { KARTS: many };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', /* glsl */ `#include <common>
          attribute vec4 seat;
          uniform mat4 karts[KARTS]; uniform float flow[KARTS]; uniform float clock; uniform vec3 fresh, hay;
          varying vec3 vStraw;`)
        .replace('#include <begin_vertex>', /* glsl */ `
          int whose = int(seat.x + 0.5);
          float way = fract(seat.y + clock * 1.45);
          float luck = fract(seat.w * 37.7);
          // From the reel, past both shoulders, onto the rack.
          float hand = sign(seat.z) * (0.42 + 0.3 * abs(seat.z));
          float middle = 4.0 * way * (1.0 - way);
          vec3 at = vec3(hand * (mix(1.0, 0.55, way) + 0.85 * middle), mix(0.42, 0.98, way) + 0.5 * middle, mix(1.14, -0.9, way));
          at += 0.09 * sin(vec3(1.0, 1.7, 2.3) * (seat.w * 90.0 + clock * 4.0));
          float a = luck * 6.28 + way * 11.0;
          float b = seat.y * 6.28 + way * 7.0;
          vec3 blade = position * vec3(0.15 + 0.15 * luck, 1.0, 0.075) * smoothstep(0.0, 0.08, way) * smoothstep(1.0, 0.9, way);
          blade.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * blade.xy;
          blade.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * blade.xz;
          vec3 transformed = (karts[whose] * vec4(at + blade, 1.0)).xyz;
          if (seat.w > flow[whose]) transformed.y = -99.0;
          vStraw = mix(fresh, hay, smoothstep(0.05, 0.45, way)) * (0.78 + 0.32 * luck);`)
        .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);\ngl_Position = projectionMatrix * mvPosition;')
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(transformed, 1.0);')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vStraw;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vStraw;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    return material;
  }

  step(karts, dt, clock) {
    this.uniforms.clock.value = clock;
    this.models.forEach(({ root, body }, i) => {
      const kart = karts[i];
      const flying = kart.mowing > 0.12 && !kart.air && !kart.spin.busy && kart.rack.bales < RACK_SIZE;
      this.flow[i] += ((flying ? Math.min(1, kart.mowing * 1.25) : 0) - this.flow[i]) * Math.min(1, dt * (flying ? 9 : 5));
      root.updateMatrix();
      body.updateMatrix();
      this.uniforms.karts.value[i].multiplyMatrices(root.matrix, body.matrix);
    });
  }
}
