// Everything that flies: cut growth, straw, dust, sparks, flame and water. Two pools drawn in two calls:
// flat flakes that tumble, and soft puffs that face the eye. A spark is a puff drawn out along the way it flies.
import * as THREE from '../../vendor/three.min.js';

const FLAKES = 4200;
const PUFFS = 1100;

const PUFF_VERTEX = /* glsl */ `
  attribute vec3 spot; attribute vec4 tint; attribute vec2 look; // look: size, how much it glows
  attribute vec4 way; // speed, and how many seconds of its flight are seen at once
  uniform vec3 eyeWay;
  varying vec2 vUv; varying vec4 vTint; varying float vGlow; varying float vFar;
  void main() {
    vUv = uv; vTint = tint; vGlow = look.y;
    vec4 eye = viewMatrix * vec4(spot, 1.0);
    vec2 run = (mat3(viewMatrix) * (way.xyz - eyeWay)).xy * way.w;
    float far = length(run);
    vec2 along = far > 0.001 ? run / far : vec2(1.0, 0.0);
    eye.xy += along * (uv.x - 0.5) * (look.x + far) + vec2(-along.y, along.x) * (uv.y - 0.5) * look.x;
    vFar = -eye.z;
    gl_Position = projectionMatrix * eye;
  }`;
const PUFF_FRAGMENT = /* glsl */ `
  varying vec2 vUv; varying vec4 vTint; varying float vGlow; varying float vFar;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float body = pow(max(0.0, 1.0 - r), 1.35);
    float a = body * vTint.a * smoothstep(0.4, 1.6, vFar);
    gl_FragColor = vec4(vTint.rgb * a * (1.0 + vGlow * 1.6), a * (1.0 - vGlow));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Flakes are lit from above whichever way they tumble, and vanish before they can cover the lens. */
function flakeMaterial() {
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);')
      .replace('#include <begin_vertex>', 'vec3 stands = (viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;\nvec3 transformed = position * smoothstep(1.6, 4.2, -stands.z);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  return material;
}

export class ChaffAndFire {
  constructor(track) {
    this.track = track;
    this.group = new THREE.Group();
    this.flakes = this.#pool(FLAKES);
    this.puffs = this.#pool(PUFFS);
    const flake = new THREE.BufferGeometry();
    flake.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0, -0.22, 0.5, 0, 0, 0, 0, 0.22], 3));
    flake.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    flake.setIndex([0, 1, 2, 0, 2, 3]);
    this.flakeMesh = new THREE.InstancedMesh(flake, flakeMaterial(), FLAKES);
    this.flakeMesh.setColorAt(0, new THREE.Color());
    this.flakeMesh.frustumCulled = false;
    const card = new THREE.PlaneGeometry(1, 1);
    const soft = new THREE.InstancedBufferGeometry();
    soft.index = card.index;
    soft.setAttribute('position', card.attributes.position);
    soft.setAttribute('uv', card.attributes.uv);
    this.spot = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4);
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 2), 2);
    this.flight = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4);
    this.eyeWay = new THREE.Vector3(); // how fast the camera itself is moving
    this.eyeWas = null;
    soft.setAttribute('spot', this.spot);
    soft.setAttribute('tint', this.tint);
    soft.setAttribute('look', this.size);
    soft.setAttribute('way', this.flight);
    this.puffMesh = new THREE.Mesh(soft, new THREE.ShaderMaterial({ uniforms: { eyeWay: { value: this.eyeWay } }, vertexShader: PUFF_VERTEX, fragmentShader: PUFF_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.puffMesh.frustumCulled = false;
    this.puffMesh.renderOrder = 5;
    this.group.add(this.flakeMesh, this.puffMesh);
    this.at = new THREE.Object3D();
    this.colour = new THREE.Color();
  }

  #pool(size) {
    return { next: 0, list: Array.from({ length: size }, () => ({ life: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, a: 1, size: 0.1, grow: 0, age: 0, full: 1, drag: 1, fall: 9, turn: 0, tumble: 0, glow: 0, streak: 0, slim: 1 })) };
  }

  #throw(pool, more) {
    const p = pool.list[pool.next];
    pool.next = (pool.next + 1) % pool.list.length;
    this.colour.set(more.colour ?? '#ffffff');
    Object.assign(p, { grow: 0, drag: 1.5, fall: 9, glow: 0, streak: 0, slim: 1, a: 1, age: 0, turn: Math.random() * 6, tumble: (Math.random() - 0.5) * 22 }, more, { r: this.colour.r, g: this.colour.g, b: this.colour.b });
    p.full = p.life;
  }

  flake(more) {
    this.#throw(this.flakes, more);
  }

  puff(more) {
    this.#throw(this.puffs, more);
  }

  step(dt, eye) {
    const { at, colour } = this;
    if (this.eyeWas) this.eyeWay.subVectors(eye, this.eyeWas).divideScalar(Math.max(dt, 0.001)).clampLength(0, 45);
    this.eyeWas = (this.eyeWas ?? new THREE.Vector3()).copy(eye);
    this.flakes.list.forEach((p, i) => {
      if (p.life > 0) {
        this.#move(p, dt);
        const floor = this.track.heightAt(p.x, p.z) + 0.03;
        if (p.y < floor) {
          p.y = floor;
          p.vx *= 0.2;
          p.vz *= 0.2;
          p.vy = 0;
          p.tumble = 0;
        }
        at.position.set(p.x, p.y, p.z);
        at.rotation.set(p.turn, p.turn * 0.7, p.turn * 1.3);
        const size = p.size * Math.min(1, p.life * 3);
        at.scale.set(size, size, size * p.slim); // a slim flake is a straw
        this.flakeMesh.setColorAt(i, colour.setRGB(p.r, p.g, p.b));
      } else {
        at.position.set(0, -99, 0);
        at.scale.setScalar(0);
      }
      at.updateMatrix();
      this.flakeMesh.setMatrixAt(i, at.matrix);
    });
    this.flakeMesh.instanceMatrix.needsUpdate = true;
    this.flakeMesh.instanceColor.needsUpdate = true;
    this.puffs.list.forEach((p, i) => {
      if (p.life > 0) this.#move(p, dt);
      const alive = p.life > 0;
      const t = alive ? p.age / p.full : 1;
      this.spot.setXYZ(i, p.x, alive ? p.y : -99, p.z);
      this.tint.setXYZW(i, p.r, p.g, p.b, alive ? p.a * Math.min(1, t * 9) * (1 - t) : 0);
      this.size.setXY(i, alive ? p.size + p.grow * p.age : 0, p.glow);
      this.flight.setXYZW(i, p.vx, p.vy, p.vz, p.streak);
    });
    this.spot.needsUpdate = this.tint.needsUpdate = this.size.needsUpdate = this.flight.needsUpdate = true;
  }

  #move(p, dt) {
    p.life -= dt;
    p.age += dt;
    const keep = Math.exp(-p.drag * dt);
    p.vx *= keep;
    p.vz *= keep;
    p.vy = p.vy * keep - p.fall * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.turn += p.tumble * dt;
  }
}
