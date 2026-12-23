// Dark ribbons left on cut ground by a slide or by the one full turn of a hit.
import * as THREE from '../../vendor/three.min.js';

const PIECES = 2600;

export class TyreMarks {
  constructor(track) {
    this.track = track;
    this.next = 0;
    this.last = new Map();
    const geometry = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(PIECES * 12), 3);
    this.shade = new THREE.BufferAttribute(new Float32Array(PIECES * 4), 1);
    this.position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('shade', this.shade);
    const index = [];
    for (let i = 0; i < PIECES; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    geometry.setIndex(index);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      side: THREE.DoubleSide,
      vertexShader: 'attribute float shade; varying float vShade; void main() { vShade = shade; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vShade; void main() { gl_FragColor = vec4(0.085, 0.055, 0.03, vShade); }',
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  lift(key) {
    this.last.delete(key);
  }

  /** Draws one wheel's ribbon on to this spot. */
  press(key, x, z, strength, wide = 0.13) {
    const from = this.last.get(key);
    if (from && Math.hypot(x - from.x, z - from.z) < 0.22) return;
    const here = { x, z, strength };
    this.last.set(key, here);
    if (!from || Math.hypot(x - from.x, z - from.z) > 3) return;
    const dx = x - from.x;
    const dz = z - from.z;
    const len = Math.hypot(dx, dz);
    const nx = (-dz / len) * wide;
    const nz = (dx / len) * wide;
    here.nx = nx;
    here.nz = nz;
    const ax = from.nx ?? nx;
    const az = from.nz ?? nz;
    const i = this.next;
    this.next = (this.next + 1) % PIECES;
    const y = (px, pz) => this.track.heightAt(px, pz) + 0.03;
    const corners = [[from.x + ax, from.z + az, from.strength], [from.x - ax, from.z - az, from.strength], [x + nx, z + nz, strength], [x - nx, z - nz, strength]];
    corners.forEach(([px, pz, s], k) => {
      this.position.setXYZ(i * 4 + k, px, y(px, pz), pz);
      this.shade.setX(i * 4 + k, s);
    });
    this.position.needsUpdate = this.shade.needsUpdate = true;
  }
}
