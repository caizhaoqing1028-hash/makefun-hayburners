// The road: a closed centre line with a width and a height at every metre, the ground around it,
// and where the walls stand. Everything the race asks about a place on the map is answered here.

export const FIELD = 320; // metres, the map is a square centred on 0,0
const HALF = FIELD / 2;
const WALL_CELL = 0.5;
const WALL_N = FIELD / WALL_CELL;
const GROUND_N = FIELD + 1; // one height every metre
const VERGE = 2.2; // metres of low verge between the kerb and the wall

const wrap = (v, n) => ((v % n) + n) % n;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}

/** Turns loose control points into evenly spaced samples, one about every metre. */
function resample(points, closed) {
  const dense = [];
  const n = points.length;
  const at = (i) => (closed ? points[wrap(i, n)] : points[Math.min(n - 1, Math.max(0, i))]);
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 40; k++) dense.push([0, 1, 2, 3].map((axis) => catmull(a[axis], b[axis], c[axis], d[axis], k / 40)));
  }
  dense.push(closed ? dense[0] : at(n - 1).slice(0, 4));
  let length = 0;
  const along = [0];
  for (let i = 1; i < dense.length; i++) {
    length += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
    along.push(length);
  }
  const count = Math.round(length);
  const out = [];
  let j = 0;
  for (let i = 0; i < count + (closed ? 0 : 1); i++) {
    const want = (i / count) * length;
    while (j < along.length - 2 && along[j + 1] < want) j++;
    const t = (want - along[j]) / (along[j + 1] - along[j] || 1);
    out.push([0, 1, 2, 3].map((axis) => lerp(dense[j][axis], dense[j + 1][axis], t)));
  }
  return { samples: out, length };
}

export class TrackShape {
  constructor(plan) {
    this.plan = plan;
    const road = resample(plan.road, true); // each point is [x, z, height, width]
    this.length = road.length;
    this.count = road.samples.length;
    this.step = this.length / this.count;
    this.x = Float32Array.from(road.samples, (p) => p[0]);
    this.z = Float32Array.from(road.samples, (p) => p[1]);
    this.high = Float32Array.from(road.samples, (p) => p[2]);
    this.half = Float32Array.from(road.samples, (p) => p[3] / 2);
    this.heading = new Float32Array(this.count);
    this.bend = new Float32Array(this.count); // signed turn per metre, + is to the right
    for (const hump of plan.humps ?? []) {
      for (let i = 0; i < this.count; i++) {
        const d = this.#apart(i * this.step, hump.at * this.length);
        if (Math.abs(d) < hump.long / 2) this.high[i] += hump.high * Math.cos((Math.PI * d) / hump.long) ** 2;
      }
    }
    for (let i = 0; i < this.count; i++) {
      const a = wrap(i - 1, this.count);
      const b = wrap(i + 1, this.count);
      this.heading[i] = Math.atan2(this.x[b] - this.x[a], this.z[b] - this.z[a]);
    }
    for (let i = 0; i < this.count; i++) {
      const turn = this.heading[wrap(i + 3, this.count)] - this.heading[wrap(i - 3, this.count)];
      this.bend[i] = -Math.atan2(Math.sin(turn), Math.cos(turn)) / (6 * this.step);
    }
    this.gaps = (plan.gaps ?? []).map((gap) => this.#layGap(gap));
    this.bare = Uint8Array.from({ length: this.count }, (_, i) => ((plan.over ?? []).some((o) => o.long && Math.abs(this.#apart(i * this.step, o.at * this.length)) < o.long / 2) ? 1 : 0));
    this.brooks = (plan.brooks ?? []).map((brook) => ({ ...brook, samples: resample(brook.path.map((p) => [p[0], p[1], 0, brook.width]), false).samples }));
    this.wet = plan.flood !== undefined || (plan.ponds ?? []).length > 0 || this.brooks.length > 0;
    this.#measureWalls();
    this.#raiseGround();
    this.racingLine = this.#findRacingLine();
  }

  /** Metres from b to a round the lap, the short way, + when a is further on. */
  #apart(a, b) {
    const d = wrap(a - b, this.length);
    return d > this.length / 2 ? d - this.length : d;
  }

  /** Under a roof nothing grows on the road. */
  isBare(x, z) {
    return this.bare[this.locate(x, z).index] === 1;
  }

  /** The height of still water here, or far below everything where there is none. */
  waterAt(x, z) {
    for (const pond of this.plan.ponds ?? []) if (Math.hypot(x - pond.x, z - pond.z) < pond.radius + 2) return pond.level;
    for (const brook of this.brooks) for (const p of brook.samples) if (Math.hypot(x - p[0], z - p[1]) < brook.width / 2 + 1.5) return brook.level;
    return this.plan.flood ?? -99;
  }

  #layGap(gap) {
    const { samples, length } = resample(gap.path.map((p) => [p[0], p[1], 0, p[2] ?? gap.width]), false);
    const first = this.#nearest(samples[0][0], samples[0][1]);
    const last = this.#nearest(samples.at(-1)[0], samples.at(-1)[1]);
    return { ...gap, samples, length, from: first * this.step, to: last * this.step, skips: wrap((last - first) * this.step, this.length) - length };
  }

  #nearest(x, z) {
    let best = 0;
    let near = Infinity;
    for (let i = 0; i < this.count; i++) {
      const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2;
      if (d < near) {
        near = d;
        best = i;
      }
    }
    return best;
  }

  /** Signed distance to the wall for every half metre: below zero is open ground, above is behind the wall. */
  #measureWalls() {
    const size = WALL_N + 1;
    this.wall = new Float32Array(size * size).fill(40);
    this.roadEdge = new Float32Array(size * size).fill(40); // below zero is on the road itself
    this.nearIndex = new Uint16Array(size * size).fill(65535);
    this.gapIndex = new Uint8Array(size * size); // 1 + index of the gap this place belongs to, 0 for none
    const best = new Float32Array(size * size).fill(1e9);
    const stamp = (x, z, reach, visit) => {
      const i0 = Math.max(0, Math.floor((x - reach + HALF) / WALL_CELL));
      const i1 = Math.min(WALL_N, Math.ceil((x + reach + HALF) / WALL_CELL));
      const j0 = Math.max(0, Math.floor((z - reach + HALF) / WALL_CELL));
      const j1 = Math.min(WALL_N, Math.ceil((z + reach + HALF) / WALL_CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * size + i, i * WALL_CELL - HALF, j * WALL_CELL - HALF);
    };
    for (let k = 0; k < this.count; k++) {
      const n = wrap(k + 1, this.count);
      const dx = this.x[n] - this.x[k];
      const dz = this.z[n] - this.z[k];
      const len2 = dx * dx + dz * dz;
      stamp(this.x[k], this.z[k], 34, (c, px, pz) => {
        const t = Math.min(1, Math.max(0, ((px - this.x[k]) * dx + (pz - this.z[k]) * dz) / len2));
        const d = Math.hypot(px - this.x[k] - dx * t, pz - this.z[k] - dz * t);
        if (d < best[c]) {
          best[c] = d;
          this.nearIndex[c] = k;
          this.roadEdge[c] = d - lerp(this.half[k], this.half[n], t);
          this.wall[c] = this.roadEdge[c] - VERGE;
        }
      });
    }
    this.gaps.forEach((gap, g) => {
      for (const [x, z, , width] of gap.samples) {
        stamp(x, z, width / 2 + 8, (c, px, pz) => {
          const d = Math.hypot(px - x, pz - z) - width / 2;
          if (d < 0 && d < this.wall[c]) this.gapIndex[c] = g + 1;
          if (d < this.wall[c]) this.wall[c] = d;
        });
      }
    });
  }

  /** Road cells keep the road's height; everything else relaxes between the road and the hills. */
  #raiseGround() {
    const n = GROUND_N;
    this.ground = new Float32Array(n * n);
    const pinned = new Uint8Array(n * n);
    const hill = this.plan.hills ?? (() => 0);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const c = j * n + i;
        const w = Math.min(WALL_N, j * 2) * (WALL_N + 1) + Math.min(WALL_N, i * 2);
        const k = this.nearIndex[w];
        const far = this.wall[w];
        const base = k === 65535 ? 0 : this.high[k];
        const wild = hill(i - HALF, j - HALF);
        this.ground[c] = k === 65535 ? wild : lerp(base, wild, smooth(1, this.plan.bank ?? 32, far));
        if (this.roadEdge[w] < 1.5) {
          const m = wrap(k + 1, this.count);
          const dx = this.x[m] - this.x[k];
          const dz = this.z[m] - this.z[k];
          const t = Math.min(1, Math.max(0, ((i - HALF - this.x[k]) * dx + (j - HALF - this.z[k]) * dz) / (dx * dx + dz * dz)));
          this.ground[c] = lerp(this.high[k], this.high[m], t);
          pinned[c] = 1;
        }
      }
    }
    let from = this.ground;
    let to = new Float32Array(from);
    for (let pass = 0; pass < 26; pass++) {
      for (let j = 1; j < n - 1; j++) {
        for (let i = 1; i < n - 1; i++) {
          const c = j * n + i;
          const around = (from[c - 1] + from[c + 1] + from[c - n] + from[c + n]) / 4;
          to[c] = pinned[c] ? lerp(from[c], around, 0.12) : around;
        }
      }
      [from, to] = [to, from];
    }
    this.ground = from;
    for (const gap of this.gaps) this.#raiseGap(gap);
    for (const pond of this.plan.ponds ?? []) this.#dig(pond.x, pond.z, pond.radius, pond.level - (pond.depth ?? 1.8));
    for (const brook of this.brooks) for (const p of brook.samples) this.#dig(p[0], p[1], brook.width / 2, brook.level - 0.9);
  }

  /** A gap is a level path between the two places it joins, banked up where the land is low. */
  #raiseGap(gap) {
    const held = new Map();
    const a = this.high[Math.round(gap.from / this.step) % this.count];
    const b = this.high[Math.round(gap.to / this.step) % this.count];
    gap.samples.forEach(([x, z, , width], i) => {
      const reach = width / 2 + 5;
      for (let j = Math.max(0, Math.floor(z + HALF - reach)); j <= Math.min(GROUND_N - 1, Math.ceil(z + HALF + reach)); j++) {
        for (let k = Math.max(0, Math.floor(x + HALF - reach)); k <= Math.min(GROUND_N - 1, Math.ceil(x + HALF + reach)); k++) {
          const hold = 1 - smooth(0.5, 5, Math.hypot(k - HALF - x, j - HALF - z) - width / 2);
          const c = j * GROUND_N + k;
          if (hold > (held.get(c)?.hold ?? 0)) held.set(c, { hold, high: lerp(a, b, i / (gap.samples.length - 1)) });
        }
      }
    });
    for (const [c, { hold, high }] of held) {
      const x = (c % GROUND_N) - HALF;
      const z = Math.floor(c / GROUND_N) - HALF;
      this.ground[c] = lerp(this.ground[c], high, hold * smooth(0, 3, this.roadEdgeAt(x, z)));
    }
  }

  /** Scoops a round hollow down to `floor`, with sloping banks, but never under the road. */
  #dig(x, z, radius, floor) {
    const reach = radius + 4;
    for (let j = Math.max(0, Math.floor(z + HALF - reach)); j <= Math.min(GROUND_N - 1, Math.ceil(z + HALF + reach)); j++) {
      for (let i = Math.max(0, Math.floor(x + HALF - reach)); i <= Math.min(GROUND_N - 1, Math.ceil(x + HALF + reach)); i++) {
        const px = i - HALF;
        const pz = j - HALF;
        const inside = 1 - smooth(radius - 1.6, radius + 3.4, Math.hypot(px - x, pz - z));
        const clear = smooth(0.2, 1.8, this.wallAt(px, pz) + 1.2);
        const c = j * GROUND_N + i;
        this.ground[c] = Math.min(this.ground[c], lerp(this.ground[c], floor, inside * clear));
      }
    }
  }

  heightAt(x, z) {
    const u = Math.min(GROUND_N - 1.001, Math.max(0, x + HALF));
    const v = Math.min(GROUND_N - 1.001, Math.max(0, z + HALF));
    const i = Math.floor(u);
    const j = Math.floor(v);
    const c = j * GROUND_N + i;
    const top = lerp(this.ground[c], this.ground[c + 1], u - i);
    const low = lerp(this.ground[c + GROUND_N], this.ground[c + GROUND_N + 1], u - i);
    return lerp(top, low, v - j);
  }

  #sampleWalls(grid, x, z) {
    const u = Math.min(WALL_N - 0.001, Math.max(0, (x + HALF) / WALL_CELL));
    const v = Math.min(WALL_N - 0.001, Math.max(0, (z + HALF) / WALL_CELL));
    const i = Math.floor(u);
    const j = Math.floor(v);
    const c = j * (WALL_N + 1) + i;
    const top = lerp(grid[c], grid[c + 1], u - i);
    const low = lerp(grid[c + WALL_N + 1], grid[c + WALL_N + 2], u - i);
    return lerp(top, low, v - j);
  }

  wallAt(x, z) {
    return this.#sampleWalls(this.wall, x, z);
  }

  roadEdgeAt(x, z) {
    return this.#sampleWalls(this.roadEdge, x, z);
  }

  /** Points away from the wall, for pushing a kart back onto open ground. */
  wallNormal(x, z) {
    const e = 0.6;
    const nx = this.wallAt(x - e, z) - this.wallAt(x + e, z);
    const nz = this.wallAt(x, z - e) - this.wallAt(x, z + e);
    const len = Math.hypot(nx, nz) || 1;
    return { x: nx / len, z: nz / len };
  }

  gapAt(x, z) {
    const i = Math.round((x + HALF) / WALL_CELL);
    const j = Math.round((z + HALF) / WALL_CELL);
    if (i < 0 || j < 0 || i > WALL_N || j > WALL_N) return -1;
    return this.gapIndex[j * (WALL_N + 1) + i] - 1;
  }

  /** How far round the lap a place is (metres) and how far right of the centre line. */
  locate(x, z) {
    const g = this.gapAt(x, z);
    if (g >= 0 && this.roadEdgeAt(x, z) > 0) {
      const gap = this.gaps[g];
      let best = 0;
      let near = Infinity;
      gap.samples.forEach((p, i) => {
        const d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
        if (d < near) {
          near = d;
          best = i;
        }
      });
      const span = wrap(gap.to - gap.from, this.length);
      return { along: wrap(gap.from + (best / (gap.samples.length - 1)) * span, this.length), side: 0, index: Math.floor(gap.from / this.step), gap: g };
    }
    const i = Math.min(WALL_N, Math.max(0, Math.round((x + HALF) / WALL_CELL)));
    const j = Math.min(WALL_N, Math.max(0, Math.round((z + HALF) / WALL_CELL)));
    let k = this.nearIndex[j * (WALL_N + 1) + i];
    if (k === 65535) k = this.#nearest(x, z);
    const n = wrap(k + 1, this.count);
    const dx = this.x[n] - this.x[k];
    const dz = this.z[n] - this.z[k];
    const len = Math.hypot(dx, dz);
    const t = ((x - this.x[k]) * dx + (z - this.z[k]) * dz) / (len * len);
    const side = ((x - this.x[k]) * -dz + (z - this.z[k]) * dx) / len;
    return { along: wrap((k + t) * this.step, this.length), side, index: k, gap: -1 };
  }

  /** The place `along` metres round the lap and `side` metres right of the centre line. */
  place(along, side = 0) {
    const f = wrap(along / this.step, this.count);
    const i = Math.floor(f) % this.count;
    const n = (i + 1) % this.count;
    const t = f - Math.floor(f);
    const turn = this.heading[n] - this.heading[i];
    const heading = this.heading[i] + Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
    const x = lerp(this.x[i], this.x[n], t) - Math.cos(heading) * side;
    const z = lerp(this.z[i], this.z[n], t) + Math.sin(heading) * side;
    return { x, z, y: this.heightAt(x, z), heading, half: lerp(this.half[i], this.half[n], t), bend: this.bend[i] };
  }

  /** Relaxes a string pulled round the lap inside the kerbs: wide in, tight at the apex, wide out. */
  #findRacingLine() {
    const every = 4;
    const n = Math.floor(this.count / every);
    const side = new Float32Array(n);
    const spot = (i) => {
      const k = (i % n) * every;
      const h = this.heading[k];
      return [this.x[k] - Math.cos(h) * side[i % n], this.z[k] + Math.sin(h) * side[i % n], h];
    };
    for (let pass = 0; pass < 500; pass++) {
      for (let i = 0; i < n; i++) {
        const a = spot(i + n - 1);
        const b = spot(i + 1);
        const k = i * every;
        const h = this.heading[k];
        const want = ((a[0] + b[0]) / 2 - this.x[k]) * -Math.cos(h) + ((a[1] + b[1]) / 2 - this.z[k]) * Math.sin(h);
        const room = this.half[k] - 1.7;
        side[i] = Math.max(-room, Math.min(room, lerp(side[i], want, 0.8)));
      }
    }
    const line = new Float32Array(this.count);
    for (let k = 0; k < this.count; k++) {
      const f = k / every;
      line[k] = lerp(side[Math.floor(f) % n], side[(Math.floor(f) + 1) % n], f % 1);
    }
    return line;
  }
}
