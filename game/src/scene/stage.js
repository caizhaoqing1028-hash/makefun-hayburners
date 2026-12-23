// The canvas and what happens to a frame after it is drawn: glow, smoothing, colour, speed streaks.
import * as THREE from '../../vendor/three.min.js';

const STREAKS = {
  uniforms: { tDiffuse: { value: null }, rush: { value: 0 }, clock: { value: 0 }, sunAt: { value: new THREE.Vector2() }, rays: { value: 0 }, sunTint: { value: new THREE.Color() } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float rush, clock, rays; uniform vec2 sunAt; uniform vec3 sunTint; varying vec2 vUv;
    float h(float n) { return fract(sin(n * 91.7) * 43758.5453); }
    void main() {
      vec2 off = vUv - vec2(0.5, 0.52);
      float r = length(off * vec2(1.25, 1.0));
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (rush > 0.01) {
        float pull = rush * smoothstep(0.52, 1.02, r) * 0.05; // the rim flies by, the karts ahead stay sharp
        vec3 sum = c;
        for (int i = 1; i < 9; i++) sum += texture2D(tDiffuse, vUv - off * pull * float(i) / 8.0).rgb;
        c = sum / 9.0;
        float a = atan(off.y, off.x) * 38.0;
        float spoke = h(floor(a) + floor(clock * 18.0) * 7.0);
        float line = step(0.86, spoke) * smoothstep(0.5, 0.0, abs(fract(a) - 0.5)) * smoothstep(0.34, 0.8, r);
        c += vec3(1.0, 0.93, 0.76) * line * rush * 0.34;
      }
      if (rays > 0.01) {
        // Whatever stands before a low sun throws shafts towards the eye.
        vec2 step = (sunAt - vUv) / 22.0;
        float lit = 0.0;
        vec2 at = vUv + step * h(dot(vUv, vec2(91.0, 37.0)));
        for (int i = 0; i < 22; i++) {
          at += step;
          vec3 s = texture2D(tDiffuse, clamp(at, 0.002, 0.998)).rgb;
          lit += smoothstep(0.82, 1.0, dot(s, vec3(0.4, 0.45, 0.15))) * (1.0 - float(i) / 30.0);
        }
        float near = 1.0 - smoothstep(0.0, 1.25, length((vUv - sunAt) * vec2(1.6, 1.0)));
        c += sunTint * rays * (lit / 22.0 * 0.75 * near + near * near * 0.16);
      }
      float grey = dot(c, vec3(0.299, 0.587, 0.114));
      c = clamp(mix(vec3(grey), c, 1.09), 0.0, 1.0);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.06);
      c *= 1.0 - 0.15 * smoothstep(0.45, 0.95, r);
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export class Stage {
  constructor(canvas, quality = { samples: 4, pixels: 1.5, growth: 1 }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.quality = quality;
    this.scene = new THREE.Scene();
  }

  open(scene, camera, look) {
    this.scene = scene;
    this.renderer.toneMappingExposure = look.exposure;
    this.composer?.dispose();
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.quality.samples });
    this.composer = new THREE.EffectComposer(this.renderer, target);
    this.main = new THREE.RenderPass(scene, camera);
    this.composer.addPass(this.main);
    this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), look.bloom?.[0] ?? 0.22, 0.5, look.bloom?.[1] ?? 1.0);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new THREE.OutputPass());
    this.streaks = new THREE.ShaderPass(STREAKS);
    this.composer.addPass(this.streaks);
    this.fit();
  }

  fit() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, this.quality.pixels);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
    this.aspect = w / h;
  }

  /** `sunWay` points at the sun; the shafts only show while the camera looks towards it. */
  aimSun(camera, sunWay, strength, tint) {
    const { rays, sunAt, sunTint } = this.streaks.uniforms;
    const spot = camera.position.clone().addScaledVector(sunWay, 500).project(camera);
    const ahead = camera.getWorldDirection(new THREE.Vector3()).dot(sunWay);
    sunAt.value.set(spot.x * 0.5 + 0.5, spot.y * 0.5 + 0.5);
    const off = Math.max(0, Math.abs(spot.x) - 1, Math.abs(spot.y) - 1);
    rays.value = ahead > 0.1 ? strength * Math.max(0, 1 - off * 1.4) : 0;
    sunTint.value.set(tint);
  }

  draw(camera, rush, clock) {
    if (camera.aspect !== this.aspect) {
      camera.aspect = this.aspect;
      camera.updateProjectionMatrix();
    }
    this.main.camera = camera;
    this.streaks.uniforms.rush.value = rush;
    this.streaks.uniforms.clock.value = clock;
    this.composer.render();
  }
}
