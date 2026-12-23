// The heath fire as it looks: tongues of flame along the whole line, smoke that drifts off before the
// wind, sparks, and a warm light for whoever comes near. It burns low where the heather was mown.
import * as THREE from '../../vendor/three.min.js';
import { FIELD } from '../track/track-shape.js';
import { MAP_WORDS } from './growth-maps.js';
import { makeDice } from '../race/dice.js';

const TONGUES = 1500;
const PLUMES = 260;
const SPARKS = 520;

const TONGUE_VERTEX = /* glsl */ `
  ${MAP_WORDS}
  attribute vec3 seat; // z along the line, metres off it, seed
  varying vec2 vUv; varying float vSeed;
  void main() {
    vUv = vec2(uv.x * 2.0 - 1.0, uv.y);
    vSeed = seat.z;
    vec2 at = vec2(fireLine(seat.x) + seat.y, seat.x);
    vec2 fresh = mapSpot(at + vec2(1.2, 0.0));
    float fuel = texture2D(growthMap, fresh).r * texture2D(placeMap, fresh).r * 1.6;
    float leap = 0.6 + 0.8 * noise21(vec2(seat.z * 57.0, clock * 2.6 + seat.z * 9.0));
    float tall = (0.55 + 2.3 * fuel) * leap;
    vec2 eye = normalize(cameraPosition.xz - at);
    vec3 p = vec3(at.x, groundAt(at) - 0.1, at.y);
    p.xz += vec2(eye.y, -eye.x) * vUv.x * (0.5 + 0.62 * fuel);
    p.y += uv.y * tall;
    p.x += uv.y * uv.y * tall * 0.38;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;
const TONGUE_FRAGMENT = /* glsl */ `
  ${MAP_WORDS}
  varying vec2 vUv; varying float vSeed;
  void main() {
    float up = vUv.y;
    float t = clock + vSeed * 7.0;
    float x = vUv.x + (noise21(vec2(up * 2.4 - t * 3.0, vSeed * 31.0)) - 0.5) * 1.1 * up;
    float wide = mix(0.92, 0.1, pow(up, 0.75));
    float tear = noise21(vec2(x * 2.4 + vSeed * 9.0, up * 2.6 - t * 3.4)) * 0.6 + noise21(vec2(x * 6.0, up * 6.0 - t * 6.5)) * 0.4;
    float heat = (1.0 - abs(x) / wide) * 1.05 + (tear - 0.62) * (0.5 + 1.3 * up) - up * 0.3;
    float a = smoothstep(0.03, 0.24, heat) * smoothstep(0.0, 0.06, up);
    if (a < 0.01) discard;
    vec3 c = mix(vec3(0.78, 0.07, 0.01), vec3(1.0, 0.27, 0.02), smoothstep(0.06, 0.42, heat));
    c = mix(c, vec3(1.0, 0.62, 0.12) * 1.35, smoothstep(0.46, 0.95, heat));
    gl_FragColor = vec4(c * a * 1.35, a * 0.72);
  }`;

const PLUME_VERTEX = /* glsl */ `
  ${MAP_WORDS}
  attribute vec3 seat; // z along the line, phase, seed
  varying vec2 vUv; varying float vAge; varying float vSeed; varying float vNear;
  void main() {
    vUv = uv; vSeed = seat.z;
    float age = fract(clock * 0.13 + seat.y);
    vAge = age;
    float z = seat.x + sin(age * 5.0 + seat.z * 20.0) * 1.4;
    vec2 at = vec2(fireLine(seat.x) + 0.6 + age * 9.0, z);
    vec4 eye = viewMatrix * vec4(at.x, groundAt(at) + 1.0 + age * 10.0, at.y, 1.0);
    vNear = -eye.z;
    float size = 1.6 + age * 7.5;
    eye.xy += (uv - 0.5) * size;
    gl_Position = projectionMatrix * eye;
  }`;
const PLUME_FRAGMENT = /* glsl */ `
  ${MAP_WORDS}
  varying vec2 vUv; varying float vAge; varying float vSeed; varying float vNear;
  uniform vec3 smoke;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float cloud = noise21(vUv * 3.4 + vSeed * 40.0 + vec2(0.0, -vAge * 2.0)) * 0.65 + noise21(vUv * 8.0 + vSeed * 13.0) * 0.35;
    float a = smoothstep(1.0, 0.25, r + (0.5 - cloud) * 0.9) * smoothstep(0.0, 0.16, vAge) * pow(1.0 - vAge, 1.3) * 0.36;
    a *= smoothstep(4.0, 15.0, vNear);
    vec3 c = mix(vec3(1.0, 0.36, 0.1) * 0.85, smoke * (0.75 + 0.5 * cloud), smoothstep(0.02, 0.34, vAge));
    gl_FragColor = vec4(c * a, a);
  }`;

const SPARK_VERTEX = /* glsl */ `
  ${MAP_WORDS}
  attribute vec3 seat; // z along the line, phase, seed
  varying vec2 vUv; varying float vFade;
  void main() {
    vUv = uv;
    float age = fract(clock * (0.32 + seat.z * 0.25) + seat.y);
    vFade = (1.0 - age) * (0.6 + 0.4 * sin(clock * 20.0 + seat.z * 90.0));
    float z = seat.x + sin(age * 7.0 + seat.z * 40.0) * 0.9;
    vec2 at = vec2(fireLine(seat.x) + age * (3.0 + seat.z * 5.0), z);
    vec4 eye = viewMatrix * vec4(at.x, groundAt(at) + 0.5 + age * (3.0 + seat.z * 4.0), at.y, 1.0);
    eye.xy += (uv - 0.5) * (0.07 + 0.06 * seat.z) * smoothstep(0.6, 3.0, -eye.z);
    gl_Position = projectionMatrix * eye;
  }`;
const SPARK_FRAGMENT = 'varying vec2 vUv; varying float vFade; void main() { float a = smoothstep(1.0, 0.2, length(vUv - 0.5) * 2.0) * max(0.0, vFade); gl_FragColor = vec4(vec3(1.0, 0.42, 0.08) * a * 2.6, 0.0); }';

export class FireLine {
  constructor(fire, maps, look) {
    this.fire = fire;
    this.shared = maps.shared;
    this.group = new THREE.Group();
    const dice = makeDice(61);
    const along = (i, count) => ((i + dice()) / count - 0.5) * (FIELD - 2);
    this.#cards(TONGUES, (i) => [along(i, TONGUES), (dice() - 0.5) * 0.9, dice()], TONGUE_VERTEX, TONGUE_FRAGMENT, {}, 6);
    this.#cards(PLUMES, (i) => [along(i, PLUMES), dice(), dice()], PLUME_VERTEX, PLUME_FRAGMENT, { smoke: { value: new THREE.Color(look.smoke) } }, 7);
    this.#cards(SPARKS, (i) => [along(i, SPARKS), dice(), dice()], SPARK_VERTEX, SPARK_FRAGMENT, {}, 8);
    this.light = new THREE.PointLight('#ff7a2c', 0, 26, 1.5);
    this.group.add(this.light);
  }

  #cards(count, seat, vertexShader, fragmentShader, uniforms, order) {
    const card = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = card.index;
    geometry.setAttribute('position', card.attributes.position);
    geometry.setAttribute('uv', card.attributes.uv);
    geometry.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => seat(i)).flat()), 3));
    geometry.instanceCount = count;
    const material = new THREE.ShaderMaterial({ uniforms: { ...this.shared, ...uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    this.group.add(mesh);
  }

  /** `watched` is where the camera's kart is: the light goes to the piece of the line nearest to it. */
  step(watched, clock) {
    this.shared.fireX.value = this.fire.front;
    const x = this.fire.lineAt(watched.z);
    this.light.position.set(x, this.fire.track.heightAt(x, watched.z) + 1.5, watched.z);
    this.light.intensity = 26 * (0.86 + 0.14 * Math.sin(clock * 13) * Math.sin(clock * 7.3));
  }
}
