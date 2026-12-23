// Still water: the sky upside down, broken by ripples, with every lantern drawn out towards the eye.
import * as THREE from '../../vendor/three.min.js';
import { FIELD } from '../track/track-shape.js';
import { MAP_WORDS } from './growth-maps.js';

const LAMPS = 24;

const VERTEX = 'varying vec3 vLand; void main() { vLand = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vLand, 1.0); }';
const FRAGMENT = /* glsl */ `
  ${MAP_WORDS}
  varying vec3 vLand;
  uniform vec3 top, middle, low, sun, sunWay, deep, shallow, shore, lampColour, hazeColour;
  uniform vec2 haze; uniform float day, moon;
  uniform vec4 lamps[${LAMPS}];
  void main() {
    vec2 p = vLand.xz;
    float reach = distance(vLand, cameraPosition);
    float calm = 1.0 / (1.0 + reach * 0.035);
    vec2 slow = vec2(noise21(p * 0.9 + clock * 0.35), noise21(p * 0.9 + 19.0 - clock * 0.3)) - 0.5;
    vec2 quick = vec2(noise21(p * 3.7 - clock * 0.8), noise21(p * 3.7 + 40.0 + clock * 0.7)) - 0.5;
    vec2 tilt = (slow * 0.12 + quick * 0.07) * calm;
    vec3 n = normalize(vec3(tilt.x, 1.0, tilt.y));
    vec3 eye = normalize(vLand - cameraPosition);
    vec3 back = reflect(eye, n);
    back.y = abs(back.y);
    vec3 sky = mix(low, middle, smoothstep(0.0, 0.22, back.y));
    sky = mix(sky, top, smoothstep(0.16, 0.75, back.y));
    float facing = max(0.0, dot(back, sunWay));
    sky += sun * (pow(facing, 24.0) * 0.25 + smoothstep(0.996, 0.9995, facing) * (moon > 0.0 ? 2.6 : 6.0));
    // The far bank stands in the water too.
    sky = mix(deep * 0.6 * day, sky, smoothstep(0.02, 0.12, back.y + (noise21(p * vec2(0.4, 0.1)) - 0.5) * 0.05));
    float glance = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(-eye, n)), 3.0);
    bool onMap = max(abs(p.x), abs(p.y)) < fieldSize * 0.5;
    float depth = onMap ? vLand.y - groundAt(p) : 2.0;
    vec3 body = mix(shallow, deep, smoothstep(0.05, 1.3, depth)) * day;
    vec3 c = mix(body, sky, glance);
    float foam = smoothstep(0.2, 0.02, depth + (noise21(p * 2.6 + clock * 0.35) - 0.5) * 0.22);
    c = mix(c, shore * day, foam * 0.55);
    for (int i = 0; i < ${LAMPS}; i++) {
      if (lamps[i].w <= 0.0) continue;
      vec3 to = lamps[i].xyz - vLand;
      float far = length(to);
      vec3 way = to / far;
      // Ripples stretch a light up and down far more than sideways.
      vec2 miss = vec2(dot(back - way, normalize(vec3(-eye.z, 0.0, eye.x))), back.y - way.y);
      float glint = exp(-miss.x * miss.x * 2600.0) * exp(-miss.y * miss.y * 26.0);
      c += lampColour * glint * lamps[i].w * (0.3 + 0.9 * noise21(p * vec2(5.0) + clock)) * 0.62;
    }
    c = mix(c, hazeColour, smoothstep(haze.x, haze.y, reach));
    gl_FragColor = vec4(c, 1.0);
  }`;

export class Water {
  constructor(track, look, maps, sunWay, lamps) {
    this.group = new THREE.Group();
    this.lamps = lamps;
    const { plan } = track;
    const colour = (c) => ({ value: new THREE.Color(c) });
    this.slots = Array.from({ length: LAMPS }, () => new THREE.Vector4());
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        ...maps.shared,
        top: colour(look.sky.top), middle: colour(look.sky.middle), low: colour(look.sky.low), sun: colour(look.sky.sun), sunWay: { value: sunWay },
        deep: colour(look.water.deep), shallow: colour(look.water.shallow), shore: colour(look.sky.moon ? '#9fc4e8' : '#f4f8ea'), lampColour: colour(look.lanterns?.colour ?? '#ffb052'),
        hazeColour: colour(look.haze.colour), haze: { value: new THREE.Vector2(look.haze.near, look.haze.far) },
        day: { value: look.sky.moon ? 0.8 : 1 }, moon: { value: look.sky.moon ?? 0 }, lamps: { value: this.slots },
      },
    });
    const lay = (geometry, level) => {
      geometry.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.position.y = level;
      this.group.add(mesh);
      return mesh;
    };
    if (plan.flood !== undefined) lay(new THREE.PlaneGeometry(FIELD * 1.9, FIELD * 1.9, 1, 1), plan.flood);
    for (const pond of plan.ponds ?? []) lay(new THREE.CircleGeometry(pond.radius + 3, 48), pond.level).position.set(pond.x, pond.level, pond.z);
    for (const brook of track.brooks) {
      const strip = [];
      const index = [];
      brook.samples.forEach((p, i) => {
        const a = brook.samples[Math.max(0, i - 1)];
        const b = brook.samples[Math.min(brook.samples.length - 1, i + 1)];
        const h = Math.atan2(b[0] - a[0], b[1] - a[1]);
        for (const side of [-1, 1]) strip.push(p[0] - Math.cos(h) * side * (brook.width / 2 + 2), brook.level - 0.02, p[1] + Math.sin(h) * side * (brook.width / 2 + 2));
        if (i > 0) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
      geometry.setIndex(index);
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.material.side = THREE.DoubleSide;
      this.group.add(mesh);
    }
  }

  /** Only the lanterns nearest the eye are drawn in the water. */
  step(camera) {
    if (!this.lamps?.length || !this.group.children.length) return;
    const { x, z } = camera.position;
    const near = this.lamps.map((l) => ({ l, d: Math.hypot(l.x - x, l.z - z) })).sort((a, b) => a.d - b.d).slice(0, LAMPS);
    this.slots.forEach((slot, i) => {
      if (near[i]) slot.set(near[i].l.x, near[i].l.y, near[i].l.z, Math.max(0, 1 - near[i].d / 150));
      else slot.w = 0;
    });
  }
}
