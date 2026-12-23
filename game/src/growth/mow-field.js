// The growth on the whole map, a quarter metre at a time. Cutting is permanent for the race;
// only rain, brambles and the fen's sprinkler bring growth back.
import { FIELD } from '../track/track-shape.js';

export const CELL = 0.25;
export const CELLS = FIELD / CELL;
export const ROAD_GROWTH = 0.52; // metres
export const WILD_GROWTH = 1.35;
const STUBBLE = 12; // what is left standing after a cut, out of 255
const HALF = FIELD / 2;

export class MowField {
  constructor(track) {
    this.track = track;
    this.grown = new Uint8Array(CELLS * CELLS); // 255 is full height
    this.combed = new Uint8Array(CELLS * CELLS); // which way it was cut, a full turn is 256
    this.tall = new Uint8Array(CELLS * CELLS); // full height here, in centimetres
    this.strewn = new Uint8Array(CELLS * CELLS); // cut hay lying in rows along the edges of a swath
    this.dirty = [];
    this.#sow();
  }

  #sow() {
    const { track } = this;
    for (let j = 0; j < CELLS; j++) {
      const z = (j + 0.5) * CELL - HALF;
      for (let i = 0; i < CELLS; i++) {
        const x = (i + 0.5) * CELL - HALF;
        const c = j * CELLS + i;
        const road = track.roadEdgeAt(x, z);
        const wall = track.wallAt(x, z);
        const patch = 0.86 + 0.14 * Math.sin(x * 0.9 + 3 * Math.sin(z * 0.31)) * Math.sin(z * 0.8 + 2 * Math.sin(x * 0.27));
        let tall = ROAD_GROWTH;
        if (road > 0.15) tall = track.gapAt(x, z) >= 0 ? WILD_GROWTH : wall < 0 ? 0.3 : this.#beyondWall(x, z);
        else if (track.isBare(x, z)) tall = 0;
        this.tall[c] = Math.round(tall * patch * 100);
        this.grown[c] = road > -0.25 && road < 0.35 && track.gapAt(x, z) < 0 ? 0 : 255;
      }
    }
  }

  /** Outside the walls nobody mows: meadow, low ground between the crops, and nothing under water. */
  #beyondWall(x, z) {
    const { track } = this;
    if (track.wet) {
      const deep = track.waterAt(x, z) - track.heightAt(x, z);
      if (deep > 0.3) return 0;
      if (deep > -0.12) return 1.15;
    }
    for (const crop of track.plan.crops ?? []) {
      const c = Math.cos(crop.turn ?? 0);
      const s = Math.sin(crop.turn ?? 0);
      const dx = x - crop.x;
      const dz = z - crop.z;
      if (Math.abs(dx * c - dz * s) < crop.wide / 2 && Math.abs(dx * s + dz * c) < crop.deep / 2) return 0.16;
    }
    return 0.75;
  }

  /** The strip behind the start line and the line itself are mown before the race. */
  openStart(from, to) {
    for (let s = from; s <= to; s += 0.5) {
      const p = this.track.place(s);
      const stripe = Math.floor(s / 6) % 2 === 0 ? p.heading : p.heading + Math.PI;
      this.cut(p.x, p.z, p.heading, p.half * 2 - 0.4, 0.8, stripe);
    }
    this.strewn.fill(0);
    this.dirty.length = 0;
  }

  thicknessAt(x, z) {
    const i = Math.floor((x + HALF) / CELL);
    const j = Math.floor((z + HALF) / CELL);
    if (i < 0 || j < 0 || i >= CELLS || j >= CELLS) return 0;
    const c = j * CELLS + i;
    return (this.grown[c] / 255) * (this.tall[c] / 100);
  }

  isCut(x, z) {
    return this.thicknessAt(x, z) < 0.14;
  }

  /** Mean growth standing just in front of a reel of this width. */
  aheadOf(x, z, heading, reach, width) {
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    let sum = 0;
    for (let k = -1; k <= 1; k++) {
      const off = (k * width) / 3;
      sum += this.thicknessAt(x + fx * reach - fz * off, z + fz * reach + fx * off);
    }
    return sum / 3;
  }

  /** Mows a rectangle lying across the heading. Returns the hay it gave, in cubic metres of growth. */
  cut(x, z, heading, width, length, combing = heading) {
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    const comb = Math.round(((((combing / (Math.PI * 2)) % 1) + 1) % 1) * 255);
    let hay = 0;
    this.#visit(x, z, Math.hypot(width, length) / 2, (c, px, pz) => {
      const ahead = (px - x) * fx + (pz - z) * fz;
      const across = (px - x) * -fz + (pz - z) * fx;
      if (Math.abs(ahead) > length / 2 || Math.abs(across) > width / 2) return;
      if (this.grown[c] > STUBBLE) {
        hay += ((this.grown[c] - STUBBLE) / 255) * (this.tall[c] / 100) * CELL * CELL;
        this.grown[c] = STUBBLE;
        this.combed[c] = comb;
        const edge = Math.abs(across) / (width / 2);
        if (edge > 0.72) this.strewn[c] = Math.min(255, this.strewn[c] + 150);
      } else if (Math.abs(across) < width / 2 - 0.3) {
        this.combed[c] = comb;
        this.strewn[c] = Math.max(0, this.strewn[c] - 24); // wheels and reel scatter it again
      }
    });
    return hay;
  }

  /** Brings growth back inside a circle; amount 1 is full height at once. */
  regrow(x, z, radius, amount) {
    const add = Math.round(amount * 255);
    this.#visit(x, z, radius, (c, px, pz) => {
      const near = 1 - Math.hypot(px - x, pz - z) / radius;
      if (near > 0) this.grown[c] = Math.min(255, this.grown[c] + Math.round(add * Math.min(1, near * 2.5)));
    });
  }

  #visit(x, z, reach, visit) {
    const i0 = Math.max(0, Math.floor((x - reach + HALF) / CELL));
    const i1 = Math.min(CELLS - 1, Math.ceil((x + reach + HALF) / CELL));
    const j0 = Math.max(0, Math.floor((z - reach + HALF) / CELL));
    const j1 = Math.min(CELLS - 1, Math.ceil((z + reach + HALF) / CELL));
    if (i1 < i0 || j1 < j0) return;
    for (let j = j0; j <= j1; j++) {
      const pz = (j + 0.5) * CELL - HALF;
      for (let i = i0; i <= i1; i++) visit(j * CELLS + i, (i + 0.5) * CELL - HALF, pz);
    }
    this.dirty.push({ i0, j0, w: i1 - i0 + 1, h: j1 - j0 + 1 });
  }
}
