// Sky dome, clouds, the sun and the light that comes back off the land.
import * as THREE from '../../vendor/three.min.js';

const SKY_VERTEX = 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }';
const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  uniform vec3 top, middle, low, sun, cloud, sunWay;
  uniform float clock, stars, moon;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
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
    sky = mix(sky, mix(cloud * 1.12, cloud * mix(vec3(0.62, 0.68, 0.82), vec3(0.8), 0.3), lit), body * 0.88);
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
    this.uniforms = { top: colour(sky.top), middle: colour(sky.middle), low: colour(sky.low), sun: colour(sky.sun), cloud: colour(sky.cloud), sunWay: { value: this.way }, clock: { value: 0 }, stars: { value: sky.stars ?? 0 }, moon: { value: sky.moon ?? 0 } };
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
