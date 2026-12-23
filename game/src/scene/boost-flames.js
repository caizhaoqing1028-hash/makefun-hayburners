// Burning hay out of the two chimneys: tongues of flame that always turn their flat side to the eye,
// a white-hot mouth for whoever looks straight into them, and the light they throw on the ground
// behind the kart. The colour says how many bales went in.
import * as THREE from '../../vendor/three.min.js';

export const HEAT = ['#fff3cf', '#ff4e10', '#ffc928', '#49b8ff']; // no step, then one, two and three bales: hotter and hotter
const RAMPS = [
  ['#ffe9a0', '#ffb020', '#d9480a'],
  ['#ffd870', '#ff6c10', '#c82006'],
  ['#ffeaa0', '#ff9c14', '#e2480a'],
  ['#e8fbff', '#4fc0ff', '#2a4fe0'],
];

const VERTEX = /* glsl */ `
  attribute vec3 mouth; attribute vec4 jet; attribute vec3 core, body, edge; attribute vec2 more; // more: power, seed
  varying vec2 vUv; varying vec3 vCore, vBody, vEdge; varying vec2 vMore;
  void main() {
    vUv = vec2(uv.x * 2.0 - 1.0, uv.y);
    vCore = core; vBody = body; vEdge = edge; vMore = more;
    vec3 at = mouth + jet.xyz * uv.y;
    vec3 side = normalize(cross(jet.xyz, cameraPosition - at));
    float across = length(cross(normalize(jet.xyz + vec3(0.0, 1e-4, 0.0)), normalize(cameraPosition - mouth))); // 0: straight into the jet
    at += side * vUv.x * jet.w * mix(0.66, 1.0, across);
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }`;
const FRAGMENT = /* glsl */ `
  varying vec2 vUv; varying vec3 vCore, vBody, vEdge; varying vec2 vMore; uniform float clock;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    float up = vUv.y;
    float t = clock + vMore.y * 7.0;
    float sway = (n(vec2(up * 3.0 - t * 7.0, vMore.y * 9.0)) - 0.5) * 0.7 * up;
    float x = vUv.x + sway;
    // Narrow at the mouth, full a third of the way out, then torn into tongues.
    float wide = 0.2 + 0.62 * smoothstep(0.0, 0.28, up) * (1.0 - smoothstep(0.35, 1.05, up));
    float tear = n(vec2(x * 3.4 + vMore.y * 5.0, up * 4.2 - t * 9.0)) * 0.6 + n(vec2(x * 8.0, up * 9.0 - t * 16.0)) * 0.4;
    float body = 1.0 - abs(x) / wide;
    float heat = body + (tear - 0.62) * (0.35 + 1.5 * up) - up * 0.42 + 0.12;
    heat -= 1.4 * (smoothstep(0.72, 1.0, up) + smoothstep(0.75, 1.0, abs(vUv.x))); // no tongue is cut off by the card's rim
    float a = smoothstep(0.02, 0.2, heat) * vMore.x;
    if (a < 0.01) discard;
    vec3 c = mix(vEdge, vBody, smoothstep(0.08, 0.42, heat));
    c = mix(c, vCore * 1.5, smoothstep(0.5, 0.92, heat));
    // Half paint, half light: it stays orange against a bright sky and still glows at night.
    gl_FragColor = vec4(c * a * 1.35, a * 0.72);
  }`;
// The burning mouth itself: a hot disc with a torn, flickering rim.
const MOUTH_VERTEX = /* glsl */ `
  attribute vec3 mouth; attribute vec4 jet; attribute vec3 core, body, edge; attribute vec2 more;
  varying vec2 vUv; varying vec3 vCore, vBody, vEdge; varying vec2 vMore;
  void main() {
    vUv = uv * 2.0 - 1.0; vCore = core; vBody = body; vEdge = edge; vMore = more;
    vec3 eye = normalize(cameraPosition - mouth);
    vMore.x *= smoothstep(0.55, 0.9, dot(normalize(jet.xyz + vec3(0.0, 1e-4, 0.0)), eye));
    vec4 at = viewMatrix * vec4(mouth + eye * 0.25, 1.0);
    at.xy += vUv * (0.09 + 0.115 * length(jet.xyz));
    gl_Position = projectionMatrix * at;
  }`;
const MOUTH_FRAGMENT = /* glsl */ `
  varying vec2 vUv; varying vec3 vCore, vBody, vEdge; varying vec2 vMore; uniform float clock;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    if (vMore.x < 0.01) discard;
    float r = length(vUv);
    float round_ = abs(atan(vUv.x, -vUv.y)) * 2.2;
    float tongue = n(vec2(round_ * 2.0 + vMore.y * 9.0, r * 3.0 - clock * 11.0)) * 0.65 + n(vec2(round_ * 5.0, r * 6.0 - clock * 19.0)) * 0.35;
    float heat = 1.0 - r * 1.25 + (tongue - 0.55) * 1.1 * smoothstep(0.15, 0.7, r);
    float a = smoothstep(0.0, 0.3, heat) * vMore.x;
    vec3 c = mix(vEdge, vBody, smoothstep(0.05, 0.4, heat));
    c = mix(c, vCore, smoothstep(0.45, 0.8, heat));
    gl_FragColor = vec4(c * a * 1.1, a * 0.8);
  }`;
const POOL_VERTEX = /* glsl */ `
  attribute vec3 mouth; attribute vec3 body; attribute vec2 more; varying vec2 vUv; varying vec3 vTint; varying float vPower;
  void main() { vUv = uv - 0.5; vTint = body; vPower = more.x; gl_Position = projectionMatrix * viewMatrix * vec4(mouth.x + position.x * 5.4, mouth.y, mouth.z + position.z * 5.4, 1.0); }`;
const POOL_FRAGMENT = 'varying vec2 vUv; varying vec3 vTint; varying float vPower; void main() { float r = length(vUv) * 2.0; gl_FragColor = vec4(vTint * pow(max(0.0, 1.0 - r), 2.0) * vPower * 0.5, 1.0); }';

function spread(card, count, fields) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = card.index;
  geometry.setAttribute('position', card.attributes.position);
  geometry.setAttribute('uv', card.attributes.uv);
  for (const [name, size] of Object.entries(fields)) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(count * size), size));
  return geometry;
}

export class BoostFlames {
  constructor(karts) {
    this.group = new THREE.Group();
    this.clock = { value: 0 };
    const card = new THREE.PlaneGeometry(1, 1, 1, 8);
    this.jets = spread(card, karts * 2, { mouth: 3, jet: 4, core: 3, body: 3, edge: 3, more: 2 });
    const jets = new THREE.Mesh(this.jets, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { clock: this.clock }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    jets.renderOrder = 7;
    const mouths = new THREE.Mesh(this.jets, new THREE.ShaderMaterial({ vertexShader: MOUTH_VERTEX, fragmentShader: MOUTH_FRAGMENT, uniforms: { clock: this.clock }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    mouths.renderOrder = 8;
    const flat = new THREE.PlaneGeometry(1, 1);
    flat.rotateX(-Math.PI / 2);
    this.pools = spread(flat, karts, { mouth: 3, body: 3, more: 2 });
    const pools = new THREE.Mesh(this.pools, new THREE.ShaderMaterial({ vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }));
    pools.renderOrder = 3;
    jets.frustumCulled = mouths.frustumCulled = pools.frustumCulled = false;
    this.group.add(jets, mouths, pools);
    this.ramps = RAMPS.map((row) => row.map((c) => new THREE.Color(c)));
  }

  /** `mouths` are the two chimney ends and `way` where they point, in the world. */
  set(kart, mouths, way, long, heat, power, ground) {
    const [core, body, edge] = this.ramps[heat] ?? this.ramps[0];
    const { attributes: a } = this.jets;
    mouths.forEach((m, k) => {
      const i = kart * 2 + k;
      a.mouth.setXYZ(i, m.x, m.y, m.z);
      a.jet.setXYZW(i, way.x * long, way.y * long, way.z * long, 0.2 + long * 0.21);
      a.core.setXYZ(i, core.r, core.g, core.b);
      a.body.setXYZ(i, body.r, body.g, body.b);
      a.edge.setXYZ(i, edge.r, edge.g, edge.b);
      a.more.setXY(i, long > 0.05 ? power : 0, i * 0.37);
    });
    const p = this.pools.attributes;
    p.mouth.setXYZ(kart, (mouths[0].x + mouths[1].x) / 2 + way.x * 0.7, ground + 0.05, (mouths[0].z + mouths[1].z) / 2 + way.z * 0.7);
    p.body.setXYZ(kart, body.r, body.g, body.b);
    p.more.setXY(kart, power * Math.min(1, Math.max(0, long - 0.45) * 0.9), 0); // a drift only glows, a burning bale lights the road
  }

  send(clock) {
    this.clock.value = clock;
    for (const geometry of [this.jets, this.pools]) for (const [name, attribute] of Object.entries(geometry.attributes)) if (name !== 'position' && name !== 'uv') attribute.needsUpdate = true;
  }
}
