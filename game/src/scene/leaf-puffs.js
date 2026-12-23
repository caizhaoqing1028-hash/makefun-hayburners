// Hedges and trees are heaps of leaf puffs: a ball of leaf cards that all catch the light as one.
import * as THREE from '../../vendor/three.min.js';
import { makeDice } from '../race/dice.js';
import { NOISE_WORDS } from './growth-maps.js';

const BUSH = { leaves: 46, size: 1, blossom: '#ffffff', bloom: 0 }; // unless the look says otherwise

function drawLeaves({ leaves, size: scale }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const dice = makeDice(9);
  for (let i = 0; i < leaves; i++) {
    const turn = dice() * Math.PI * 2;
    const r = Math.sqrt(dice()) * 86;
    const x = 128 + Math.cos(turn) * r;
    const y = 128 + Math.sin(turn) * r;
    const size = (20 + dice() * 16) * scale;
    const shade = 150 + dice() * 105;
    g.save();
    g.translate(x, y);
    g.rotate(turn + (dice() - 0.5));
    g.fillStyle = `rgb(${shade},${shade},${shade})`;
    g.beginPath();
    g.moveTo(-size, 0);
    g.quadraticCurveTo(-size * 0.1, -size * 0.62, size, 0);
    g.quadraticCurveTo(-size * 0.1, size * 0.62, -size, 0);
    g.fill();
    g.strokeStyle = 'rgba(60,60,60,0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-size, 0);
    g.lineTo(size * 0.8, 0);
    g.stroke();
    g.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function puffGeometry(cards) {
  const dice = makeDice(31);
  const position = [];
  const normal = [];
  const uv = [];
  const index = [];
  const out = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < cards; i++) {
    const y = 1 - (2 * (i + 0.5)) / cards;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    out.set(Math.cos(a) * r, y, Math.sin(a) * r);
    u.set(dice() - 0.5, dice() - 0.5, dice() - 0.5).cross(out).normalize();
    v.crossVectors(out, u).applyAxisAngle(u, (dice() - 0.5) * 1.1);
    const size = 0.44 + dice() * 0.16;
    const start = position.length / 3;
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = out.clone().multiplyScalar(0.78 + dice() * 0.02).addScaledVector(u, s * size).addScaledVector(v, t * size);
      position.push(p.x, p.y, p.z);
      const n = p.clone().normalize().lerp(out, 0.5).normalize();
      normal.push(n.x, n.y, n.z);
      uv.push((s + 1) / 2, (t + 1) / 2);
    }
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

export class LeafPuffs {
  constructor(look, clock) {
    this.list = [];
    this.look = look;
    this.clock = clock;
  }

  add(x, y, z, sx, sy, sz, tint = 0.5, colour = null) {
    this.list.push({ x, y, z, sx, sy, sz, tint, colour });
  }

  build() {
    const bush = { ...BUSH, ...this.look.bush };
    const material = new THREE.MeshStandardMaterial({ map: drawLeaves(bush), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.clock = this.clock;
      shader.uniforms.blossom = { value: new THREE.Color(bush.blossom) };
      shader.uniforms.bloom = { value: bush.bloom };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float clock; varying float vDeep; varying vec3 vSpray;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 stands = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          transformed.xz += 0.035 * vec2(sin(clock * 1.9 + stands.x + position.y * 4.0), cos(clock * 1.6 + stands.z + position.x * 4.0));
          vDeep = position.y;
          vSpray = (instanceMatrix * vec4(position, 1.0)).xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${NOISE_WORDS}\nvarying float vDeep; varying vec3 vSpray; uniform vec3 blossom; uniform float bloom;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          // Sprays of blossom, thickest on top.
          float spray = noise21(vSpray.xz * 2.3 + vSpray.y * 1.7) * 0.6 + noise21(vSpray.xy * 9.0 + vSpray.z * 7.0) * 0.4;
          diffuseColor.rgb = mix(diffuseColor.rgb, blossom * sampledDiffuseColor.rgb, bloom * smoothstep(0.56, 0.64, spray + 0.13 * vDeep));
          diffuseColor.rgb *= 0.62 + 0.5 * smoothstep(-1.0, 0.9, vDeep);`)
        .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    const mesh = new THREE.InstancedMesh(puffGeometry(44), material, this.list.length);
    const at = new THREE.Object3D();
    const dark = new THREE.Color(this.look.leaf[0]);
    const light = new THREE.Color(this.look.leaf[1]);
    const c = new THREE.Color();
    this.list.forEach((p, i) => {
      at.position.set(p.x, p.y, p.z);
      at.rotation.set(0, (i * 2.4) % 6.28, 0);
      at.scale.set(p.sx, p.sy, p.sz);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
      mesh.setColorAt(i, p.colour ? c.set(p.colour) : c.lerpColors(dark, light, p.tint));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}
