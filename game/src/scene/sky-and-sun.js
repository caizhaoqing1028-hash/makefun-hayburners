// Sky dome, clouds, the sun and the light that comes back off the land.
import * as THREE from '../../vendor/three.min.js';

const SKY_VERTEX = 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }';
const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  uniform vec3 top, middle, low, sun, cloud, crest, sunWay;
  uniform float clock, stars, moon, heaps;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
  // A heap of round puffs on a flat foot, x from -1 to 1 along it, y up from the foot: how much light falls on it here, and how solid it is.
  vec2 heap(vec2 q, float seed, vec3 light) {
    if (abs(q.x) > 1.2 || q.y < -0.1 || q.y > 1.1) return vec2(0.0);
    q += (vec2(n(q * 6.0 + seed), n(q * 6.0 + seed + 31.0)) - 0.5) * 0.1 + (vec2(n(q * 17.0 + seed), n(q * 17.0 - seed)) - 0.5) * 0.045;
    float front = 0.0, solid = 0.0;
    vec3 face = vec3(0.0, 0.0, 1.0);
    for (int i = 0; i < 9; i++) {
      float k = float(i), t = (k - 4.0) / 4.4;
      float r = (0.37 - 0.2 * t * t) * (0.7 + 0.5 * h(vec2(seed, k + 1.0)));
      vec2 p = (q - vec2(t * 0.86, r * 0.45 + (1.0 - t * t) * 0.42 * h(vec2(k + 3.0, seed)))) / r;
      float s = 1.0 - dot(p, p);
      solid = max(solid, s);
      if (s > 0.0 && sqrt(s) * r > front) { front = sqrt(s) * r; face = vec3(p, sqrt(s)); }
    }
    float lit = mix(dot(face, light) * 0.5 + 0.5, smoothstep(-0.1, 0.8, q.y), 0.42);
    return vec2(lit, smoothstep(0.0, 0.2, solid) * smoothstep(-0.02, 0.07, q.y));
  }
  void main() {
    vec3 way = normalize(vWay);
    float up = max(way.y, 0.0);
    vec3 sky = mix(low, middle, smoothstep(0.0, 0.22, up));
    sky = mix(sky, top, smoothstep(0.16, 0.75, up));
    float facing = max(0.0, dot(way, sunWay));
    sky += sun * (pow(facing, 6.0) * 0.16 + pow(facing, 40.0) * 0.35);
    if (moon > 0.0) {
      // A big low moon with its seas, and a ring of lit haze.
      vec3 side = normalize(cross(sunWay, vec3(0.0, 1.0, 0.0)));
      vec2 face = vec2(dot(way, side), dot(way, cross(side, sunWay))) / 0.085;
      float disc = smoothstep(1.0, 0.95, length(face)) * step(0.0, dot(way, sunWay));
      float seas = smoothstep(0.42, 0.7, fbm(face * 1.7 + 5.0)) * 0.34;
      sky = mix(sky, vec3(1.0, 0.98, 0.9) * (1.9 - seas * 1.5), disc);
      sky += sun * (pow(facing, 90.0) * 0.55 + pow(facing, 14.0) * 0.22) * (1.0 - disc);
    } else sky += sun * smoothstep(0.9988, 0.9994, facing) * 8.0;
    vec2 plane = way.xz / (up + 0.16);
    float puff = fbm(plane * 1.15 + clock * 0.006);
    float body = smoothstep(0.52, 0.74, puff) * smoothstep(0.02, 0.16, up);
    float lit = smoothstep(0.42, 0.8, fbm(plane * 1.15 + sunWay.xz * 0.16 + clock * 0.006));
    sky = mix(sky, mix(cloud * 1.12, cloud * mix(vec3(0.62, 0.68, 0.82), vec3(0.8), 0.3), lit), body * 0.28);
    // Fair-weather heaps: a row of small ones far off over the hills, and a few big ones nearer.
    vec2 flat2 = normalize(way.xz);
    vec3 light = normalize(vec3(dot(sunWay.xz, vec2(flat2.y, -flat2.x)), sunWay.y + 0.4, 0.45 - dot(sunWay.xz, flat2)));
    for (int row = 0; row < 2; row++) {
      bool away = row == 0;
      float cells = away ? 15.0 : 8.0, wide = 6.2831853 / cells;
      float turn = atan(way.x, way.z) + clock * (away ? 0.0005 : 0.0011) + (away ? 0.0 : 1.3);
      float cell = floor(turn / wide);
      for (int k = -1; k <= 1; k++) {
        float id = mod(cell + float(k) + cells * 8.0, cells) + (away ? 40.0 : 80.0);
        if (h(vec2(id, 9.0)) < (away ? 0.12 : 0.4)) continue;
        float size = wide * (away ? 0.5 : 0.42) * (0.65 + 0.6 * h(vec2(id, 2.0)));
        float middle0 = (cell + float(k) + 0.5 + (h(vec2(id, 5.0)) - 0.5) * 0.6) * wide;
        float foot = away ? 0.04 + 0.05 * h(vec2(id, 7.0)) : 0.21 + 0.12 * h(vec2(id, 7.0));
        vec2 seen = heap(vec2(turn - middle0, (up - foot) * 1.3) / size, id, light);
        vec3 dark = mix(cloud * vec3(0.6, 0.69, 0.88), middle, 0.4);
        vec3 paint = mix(dark, crest * 1.1, smoothstep(0.34, 0.8, seen.x)) + sun * pow(facing, 8.0) * 0.25;
        body = max(body, seen.y * heaps);
        sky = mix(sky, away ? mix(paint, mix(low, middle, 0.35), 0.24) : paint, seen.y * heaps);
      }
    }
    if (stars > 0.0) sky += stars * step(0.9975, h(floor(way.xz / (up + 0.3) * 190.0))) * smoothstep(0.05, 0.4, up) * (1.0 - body);
    gl_FragColor = vec4(sky, 1.0);
  }`;

export class SkyAndSun {
  constructor(scene, renderer, look) {
    const { sky, sun, fill, haze } = look;
    const high = THREE.MathUtils.degToRad(sun.height);
    const bearing = THREE.MathUtils.degToRad(sun.bearing);
    this.way = new THREE.Vector3(Math.sin(bearing) * Math.cos(high), Math.sin(high), Math.cos(bearing) * Math.cos(high));
    const colour = (c) => ({ value: new THREE.Color(c) });
    this.uniforms = { top: colour(sky.top), middle: colour(sky.middle), low: colour(sky.low), sun: colour(sky.sun), cloud: colour(sky.cloud), crest: colour(sky.crest ?? sky.cloud), sunWay: { value: this.way }, clock: { value: 0 }, stars: { value: sky.stars ?? 0 }, moon: { value: sky.moon ?? 0 }, heaps: { value: sky.heaps ?? 1 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false }));
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;

    // Paint and brass mirror this sky.
    const mirror = new THREE.Scene();
    mirror.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), this.dome.material));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(49, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(look.growth.tip).multiplyScalar(0.35) }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3;
    mirror.add(floor);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(mirror, 0.02).texture;
    scene.environmentIntensity = look.mirror ?? 0.55;
    pmrem.dispose();

    this.light = new THREE.DirectionalLight(sun.colour, sun.strength);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(2048, 2048);
    Object.assign(this.light.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 260 });
    this.light.shadow.camera.updateProjectionMatrix();
    this.light.shadow.bias = -0.0006;
    this.light.shadow.normalBias = 0.05;
    this.light.shadow.radius = 3;
    const bounce = new THREE.HemisphereLight(fill.sky, fill.ground, fill.strength);
    scene.add(this.dome, this.light, this.light.target, bounce);
    scene.fog = new THREE.Fog(haze.colour, haze.near, haze.far);
  }

  /** Keeps the shadows sharp where the camera looks, without letting them crawl. */
  follow(spot, camera, clock) {
    const grid = 92 / 2048;
    const x = Math.round(spot.x / grid) * grid;
    const z = Math.round(spot.z / grid) * grid;
    this.light.target.position.set(x, spot.y, z);
    this.light.position.set(x, spot.y, z).addScaledVector(this.way, 130);
    this.dome.position.copy(camera.position);
    this.uniforms.clock.value = clock;
  }
}
