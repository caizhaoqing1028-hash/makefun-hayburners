// Hands the mow field to the graphics card: how high the growth stands, which way it was combed,
// what the ground is, and how high the ground lies. Only the patches that changed are sent again.
import * as THREE from '../../vendor/three.min.js';
import { CELLS } from '../growth/mow-field.js';
import { FIELD } from '../track/track-shape.js';
import { WAVES } from '../track/moor-fire.js';

const PLACE_CELLS = 640;
// The comb is sent as a direction, so the card can blend it between cells.
const EAST = Uint8Array.from({ length: 256 }, (_, a) => Math.round(127.5 + 127 * Math.sin((a / 255) * Math.PI * 2)));
const SOUTH = Uint8Array.from({ length: 256 }, (_, a) => Math.round(127.5 + 127 * Math.cos((a / 255) * Math.PI * 2)));

export class GrowthMaps {
  constructor(renderer, track, field) {
    this.renderer = renderer;
    this.field = field;
    const both = new Uint8Array(CELLS * CELLS * 4);
    this.#pack(both, { i0: 0, j0: 0, w: CELLS, h: CELLS });
    this.growth = new THREE.DataTexture(both, CELLS, CELLS, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.growth.minFilter = this.growth.magFilter = THREE.LinearFilter;
    this.growth.unpackAlignment = 1;
    this.growth.needsUpdate = true;
    this.place = this.#drawPlaces(track);
    this.height = this.#drawHeights(track);
    this.shared = {
      growthMap: { value: this.growth },
      placeMap: { value: this.place },
      heightMap: { value: this.height },
      fieldSize: { value: FIELD },
      clock: { value: 0 },
      fireX: { value: -9999 }, // where the heath fire stands; far off on every other track
      crowd: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    };
    field.dirty.length = 0;
  }

  #pack(out, { i0, j0, w, h }) {
    const { grown, combed, strewn } = this.field;
    let o = 0;
    for (let j = j0; j < j0 + h; j++) {
      for (let i = i0; i < i0 + w; i++) {
        const c = j * CELLS + i;
        out[o++] = grown[c];
        out[o++] = EAST[combed[c]];
        out[o++] = SOUTH[combed[c]];
        out[o++] = strewn[c];
      }
    }
  }

  /** R: full growth height (1.6 m = 1). G: metres to the kerb. B: metres to the wall. A: 1 inside a gap. */
  #drawPlaces(track) {
    const data = new Uint8Array(PLACE_CELLS * PLACE_CELLS * 4);
    const cell = FIELD / PLACE_CELLS;
    for (let j = 0; j < PLACE_CELLS; j++) {
      for (let i = 0; i < PLACE_CELLS; i++) {
        const x = (i + 0.5) * cell - FIELD / 2;
        const z = (j + 0.5) * cell - FIELD / 2;
        const o = (j * PLACE_CELLS + i) * 4;
        const c = Math.floor((j + 0.5) * (CELLS / PLACE_CELLS)) * CELLS + Math.floor((i + 0.5) * (CELLS / PLACE_CELLS));
        data[o] = Math.min(255, (this.field.tall[c] / 160) * 255);
        data[o + 1] = Math.max(0, Math.min(255, 128 + track.roadEdgeAt(x, z) * 12));
        data[o + 2] = Math.max(0, Math.min(255, 128 + track.wallAt(x, z) * 12));
        data[o + 3] = track.gapAt(x, z) >= 0 ? 255 : 0;
      }
    }
    const map = new THREE.DataTexture(data, PLACE_CELLS, PLACE_CELLS, THREE.RGBAFormat, THREE.UnsignedByteType);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  }

  #drawHeights(track) {
    const n = FIELD + 1;
    const half = new Uint16Array(n * n);
    for (let c = 0; c < n * n; c++) half[c] = THREE.DataUtils.toHalfFloat(track.ground[c]);
    const map = new THREE.DataTexture(half, n, n, THREE.RedFormat, THREE.HalfFloatType);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.unpackAlignment = 2;
    map.needsUpdate = true;
    return map;
  }

  /** Sends the rectangles mown or regrown since the last frame. */
  refresh() {
    const { dirty } = this.field;
    if (dirty.length === 0) return;
    const gl = this.renderer.getContext();
    const handle = this.renderer.properties.get(this.growth).__webglTexture;
    if (!handle || dirty.length > 400) {
      this.#pack(this.growth.image.data, { i0: 0, j0: 0, w: CELLS, h: CELLS });
      this.growth.needsUpdate = true;
      dirty.length = 0;
      return;
    }
    this.renderer.state.activeTexture(gl.TEXTURE0);
    this.renderer.state.bindTexture(gl.TEXTURE_2D, handle);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    for (const patch of dirty) {
      const bytes = new Uint8Array(patch.w * patch.h * 4);
      this.#pack(bytes, patch);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, patch.i0, patch.j0, patch.w, patch.h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    }
    this.renderer.state.unbindTexture();
    dirty.length = 0;
  }
}

/** Shader words shared by the ground and everything that grows on it. */
export const NOISE_WORDS = /* glsl */ `
  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise21(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
  }
`;

export const MAP_WORDS = /* glsl */ `
  ${NOISE_WORDS}
  uniform sampler2D growthMap;
  uniform sampler2D placeMap;
  uniform sampler2D heightMap;
  uniform float fieldSize;
  uniform float clock;
  uniform float fireX;
  float fireLine(float z) { return fireX${WAVES.map(([far, often, shift]) => ` + ${far.toFixed(3)} * sin(z * ${often.toFixed(4)} + ${shift.toFixed(3)})`).join('')}; }
  vec2 mapSpot(vec2 xz) { return xz / fieldSize + 0.5; }
  float groundAt(vec2 xz) { return texture2D(heightMap, ((xz + fieldSize * 0.5) + 0.5) / (fieldSize + 1.0)).r; }
`;
