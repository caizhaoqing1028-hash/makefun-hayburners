// Lanterns along the road at night: a post every few strides, a halo round each flame, and real
// light from the nearest few, handed on from post to post as the race goes by.
import * as THREE from '../../vendor/three.min.js';
import { plantMany } from './valley-props.js';
import { makeDice } from '../race/dice.js';

const LIT = 9;
const FLIES = 420;

const HALO_VERTEX = /* glsl */ `
  attribute vec4 lamp; varying vec2 vUv; varying float vFar; uniform float clock;
  void main() {
    vUv = uv - 0.5;
    vec4 eye = viewMatrix * vec4(lamp.xyz, 1.0);
    vFar = -eye.z;
    float flicker = 1.0 + 0.06 * sin(clock * 9.0 + lamp.x) * sin(clock * 5.3 + lamp.z);
    eye.xy += vUv * lamp.w * flicker;
    gl_Position = projectionMatrix * eye;
  }`;
const HALO_FRAGMENT = /* glsl */ `
  varying vec2 vUv; varying float vFar; uniform vec3 colour;
  void main() {
    float r = length(vUv) * 2.0;
    float glow = pow(max(0.0, 1.0 - r), 2.6) * 0.62 + pow(max(0.0, 1.0 - r * 3.4), 2.0) * 0.8;
    gl_FragColor = vec4(colour * glow * 0.8 * smoothstep(0.6, 3.0, vFar) * mix(1.0, 0.16, smoothstep(20.0, 110.0, vFar)), 1.0);
  }`;
const FLY_VERTEX = /* glsl */ `
  attribute vec4 home; varying float vLit; uniform float clock, high;
  void main() {
    float t = clock * 0.35 + home.w * 40.0;
    vec3 at = home.xyz + vec3(sin(t) + sin(t * 2.3), 0.6 * sin(t * 1.7) + 0.5, cos(t * 0.8) + cos(t * 1.9)) * 1.3;
    vLit = pow(max(0.0, sin(clock * (0.9 + home.w) + home.w * 60.0)), 3.0);
    vec4 eye = viewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * eye;
    gl_PointSize = clamp(high * 0.075 / -eye.z, 1.5, 26.0);
  }`;
const FLY_FRAGMENT = 'varying float vLit; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.85, 1.0, 0.45) * pow(max(0.0, 1.0 - r), 2.0) * vLit * 2.2, 1.0); }';

export class LanternLights {
  constructor(track, look, parts, materials) {
    this.group = new THREE.Group();
    this.flames = [];
    this.clock = { value: 0 };
    if (!look.lanterns) return;
    const posts = [];
    let hand = 1;
    for (let s = 4; s < track.length; s += look.lanterns.every * 0.5) {
      hand = -hand;
      const mid = track.place(s);
      const p = track.place(s, hand * (mid.half + 2.65));
      if (track.wallAt(p.x, p.z) < 0.2) continue;
      const y = track.heightAt(p.x, p.z);
      const dx = mid.x - p.x;
      const dz = mid.z - p.z;
      const d = Math.hypot(dx, dz);
      posts.push({ x: p.x, y, z: p.z, heading: Math.atan2(-dz, dx) });
      this.flames.push({ x: p.x + (dx / d) * 0.95, y: y + 2.6, z: p.z + (dz / d) * 0.95 });
    }
    this.group.add(plantMany(parts.lanternpost, materials, posts));
    for (const thing of track.plan.scenery) {
      if (thing.what === 'stilthouse' || thing.what === 'watermill') this.flames.push({ x: thing.x, y: track.heightAt(thing.x, thing.z) + 5 * (thing.size ?? 1), z: thing.z, big: 1 });
    }
    this.#halos(look);
    this.#fireflies(track);
    this.lights = Array.from({ length: LIT }, () => {
      const light = new THREE.PointLight(look.lanterns.colour, 0, 19, 1.35);
      this.group.add(light);
      return light;
    });
  }

  #halos(look) {
    const card = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = card.index;
    geometry.setAttribute('position', card.attributes.position);
    geometry.setAttribute('uv', card.attributes.uv);
    geometry.setAttribute('lamp', new THREE.InstancedBufferAttribute(new Float32Array(this.flames.flatMap((f) => [f.x, f.y, f.z, f.big ? 9 : 3.6])), 4));
    const halo = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: HALO_VERTEX, fragmentShader: HALO_FRAGMENT, uniforms: { colour: { value: new THREE.Color(look.lanterns.colour) }, clock: this.clock }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.frustumCulled = false;
    halo.renderOrder = 4;
    this.group.add(halo);
  }

  #fireflies(track) {
    const dice = makeDice(71);
    const home = [];
    while (home.length < FLIES * 4) {
      const p = track.place(dice() * track.length, (dice() - 0.5) * 46);
      home.push(p.x, Math.max(0.2, track.heightAt(p.x, p.z)) + 0.7 + dice() * 1.6, p.z, dice());
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(FLIES * 3), 3));
    geometry.setAttribute('home', new THREE.Float32BufferAttribute(home, 4));
    const flies = new THREE.Points(geometry, new THREE.ShaderMaterial({ vertexShader: FLY_VERTEX, fragmentShader: FLY_FRAGMENT, uniforms: { clock: this.clock, high: { value: window.innerHeight } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    flies.frustumCulled = false;
    this.group.add(flies);
  }

  /** `spot` is a little ahead of the kart the camera follows. */
  step(spot, clock) {
    this.clock.value = clock;
    if (!this.lights) return;
    const near = this.flames.map((f) => ({ f, d: Math.hypot(f.x - spot.x, f.z - spot.z) })).sort((a, b) => a.d - b.d);
    const edge = near[Math.min(LIT, near.length - 1)].d;
    this.lights.forEach((light, i) => {
      const { f, d } = near[i];
      light.position.set(f.x, f.y - 0.1, f.z);
      light.intensity = 34 * Math.min(1, (edge - d) / 7) * (1 + 0.05 * Math.sin(clock * 8 + f.x));
    });
  }
}
