// What is chalked on the road before the race: a numbered box for every kart, and the chequered line.
import * as THREE from '../../vendor/three.min.js';
import { gridSpot } from '../race/start-grid.js';
import { makeDice } from '../race/dice.js';

const CELL = 256; // pixels a box gets in the picture all eight share
const BOX = { wide: 3.5, long: 4.9, middle: 0.75 };
const CHECK = 0.95;

/** Dusty: the powder misses a blade here and there. */
function crumble(g, w, h, dice, grains) {
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < grains; i++) {
    g.globalAlpha = 0.15 + dice() * 0.55;
    g.fillRect(dice() * w, dice() * h, 0.8 + dice() * 1.6, 2 + dice() * 9);
  }
  g.globalAlpha = 1;
}

function chalked(w, h, grains, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  draw(g);
  crumble(g, w, h, makeDice(11), grains);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

/** A sheet that lies on the land, drawn at its own piece of the picture. */
class Sheet {
  constructor(track) {
    Object.assign(this, { track, spots: [], uv: [], index: [] });
  }

  lay({ x, z, heading }, wide, long, [u, v, uw, vh]) {
    const [nx, nz] = [Math.ceil(wide / 0.8), Math.ceil(long / 0.8)];
    const first = this.spots.length / 3;
    const [s, c] = [Math.sin(heading), Math.cos(heading)];
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const right = (i / nx - 0.5) * wide;
        const ahead = (j / nz - 0.5) * long;
        const at = [x - c * right + s * ahead, z + s * right + c * ahead];
        this.spots.push(at[0], this.track.heightAt(at[0], at[1]) + 0.035, at[1]);
        this.uv.push(u + (i / nx) * uw, v + (j / nz) * vh);
        const k = first + j * (nx + 1) + i;
        if (i < nx && j < nz) this.index.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
      }
    }
  }

  mesh(material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.spots, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.renderOrder = -1;
    return mesh;
  }
}

function gridBoxes(track, karts) {
  const sheet = new Sheet(track);
  for (let slot = 0; slot < karts; slot++) {
    const p = gridSpot(track, slot);
    const middle = { x: p.x + Math.sin(p.heading) * BOX.middle, z: p.z + Math.cos(p.heading) * BOX.middle, heading: p.heading };
    sheet.lay(middle, BOX.wide, BOX.long, [(slot % 4) / 4, slot < 4 ? 0.5 : 0, 0.25, 0.5]);
  }
  return sheet.mesh(chalked(CELL * 4, CELL * 2, 5200, (g) => {
    g.fillStyle = '#fffaf0';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = `900 ${CELL * 0.3}px "Alfa Slab One", serif`;
    for (let slot = 0; slot < karts; slot++) {
      const [x, y] = [(slot % 4) * CELL, Math.floor(slot / 4) * CELL];
      g.fillRect(x + 12, y + 74, CELL - 24, 13);
      g.fillRect(x + 12, y + 74, 14, 116);
      g.fillRect(x + CELL - 26, y + 74, 14, 116);
      g.fillText(String(slot + 1), x + CELL / 2, y + 62);
    }
  }));
}

function chequeredLine(track, dark) {
  const p = track.place(0);
  const across = Math.round((p.half * 2 - 0.3) / CHECK / 2) * 2;
  const sheet = new Sheet(track);
  sheet.lay(p, across * CHECK, CHECK * 3, [0, 0, 1, 1]);
  const px = 64;
  return sheet.mesh(chalked(across * px, px * 3, 7000, (g) => {
    for (let i = 0; i < across; i++) {
      for (let j = 0; j < 3; j++) {
        g.fillStyle = (i + j) % 2 ? '#fffaf0' : dark;
        g.fillRect(i * px, j * px, px, px);
      }
    }
  }));
}

export function chalkLines(track, look, karts) {
  const group = new THREE.Group();
  group.add(gridBoxes(track, karts), chequeredLine(track, look.chequer ?? '#2a211c'));
  return group;
}
