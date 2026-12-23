// Dry river beds. Rain is let run down the bare ground, and where much of it meets there is a wadi.
import { rough } from "../noise.ts";
import { COARSE, EDGE, Field, type Frame, type Point, round } from "./frame.ts";

/** Ground, in square hexes, that has to drain through a point before it shows. */
const SPRING = 1.1;
/** Inland there is no rain. The beds fade out this far from the sea. */
const RAIN_REACH = 15;
/** The land is taken to rise this much for each hex away from the sea, so that water finds it. */
const TILT = 0.02;
const HUMPS = 0.12;
const STEPS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

/** A queue that gives the lowest first. */
class Lowest {
  private key: number[] = [];
  private item: number[] = [];
  get size() {
    return this.key.length;
  }
  add(key: number, item: number) {
    let i = this.key.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.key[up] <= key) break;
      [this.key[i], this.item[i]] = [this.key[up], this.item[up]];
      i = up;
    }
    [this.key[i], this.item[i]] = [key, item];
  }
  take() {
    const first = this.item[0];
    const [key, item] = [this.key.pop() as number, this.item.pop() as number];
    const n = this.key.length;
    if (n) {
      let i = 0;
      for (;;) {
        let kid = i * 2 + 1;
        if (kid >= n) break;
        if (kid + 1 < n && this.key[kid + 1] < this.key[kid]) kid++;
        if (this.key[kid] >= key) break;
        [this.key[i], this.item[i]] = [this.key[kid], this.item[kid]];
        i = kid;
      }
      [this.key[i], this.item[i]] = [key, item];
    }
    return first;
  }
}

/** Steps over the land to the nearest sea, in hexes. Below zero out at sea. */
export function shoreDistance(frame: Frame, land: Float32Array) {
  const field = new Field(frame, COARSE);
  const { nx, nz, data } = field;
  const [side, slant] = [1 / COARSE, Math.SQRT2 / COARSE];
  const inland = new Float32Array(nx * nz);
  const outside = new Float32Array(nx * nz);
  for (let i = 0; i < land.length; i++) [inland[i], outside[i]] = land[i] > 0 ? [99, 0] : [0, 99];
  // Two sweeps, there and back.
  for (const d of [inland, outside])
    for (const way of [1, -1]) {
      const [j0, i0] = way > 0 ? [0, 0] : [nz - 1, nx - 1];
      for (let j = j0; j >= 0 && j < nz; j += way)
        for (let i = i0; i >= 0 && i < nx; i += way) {
          const at = j * nx + i;
          let v = d[at];
          const [px, pz] = [i - way, j - way];
          const okX = px >= 0 && px < nx;
          if (okX) v = Math.min(v, d[j * nx + px] + side);
          if (pz >= 0 && pz < nz) {
            v = Math.min(v, d[pz * nx + i] + side);
            if (okX) v = Math.min(v, d[pz * nx + px] + slant);
            const ox = i + way;
            if (ox >= 0 && ox < nx) v = Math.min(v, d[pz * nx + ox] + slant);
          }
          d[at] = v;
        }
    }
  for (let i = 0; i < data.length; i++) data[i] = inland[i] - outside[i];
  return field;
}

/** A line, and how big the wadi is at each of its points, 0 to 1. */
export type Bed = { points: Point[]; size: number[] };

/**
 * Where the rain gathers, from the source down. `soak` is ground that drinks it: sand and salt, and in a wet
 * country the rivers. There it rains everywhere, and `spring` is the ground that a brook needs.
 */
export function wadis(
  height: Float32Array,
  land: Float32Array,
  soak: Float32Array,
  shore: Field,
  wetter?: number,
) {
  const spring = wetter ?? SPRING;
  const { nx, nz } = shore;
  const n = nx * nz;
  const down = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  const order = new Int32Array(n);
  const queue = new Lowest();
  const level = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    // Small humps, so that water on the flat does not follow the grid.
    const humps = land[i] > 0 ? rough((i % nx) * 0.23, Math.floor(i / nx) * 0.23, 3) * HUMPS : 0;
    level[i] = height[i] + humps + Math.min(Math.max(shore.data[i], 0), 40) * TILT;
  }
  let count = 0;
  // From the sea and the pans upwards, always taking the lowest rim next. So all water finds a way out.
  for (let i = 0; i < n; i++) {
    const [x, z] = [i % nx, Math.floor(i / nx)];
    if (land[i] <= 0 || soak[i] > 0.6 || !x || !z || x === nx - 1 || z === nz - 1) {
      done[i] = 1;
      queue.add(level[i], i);
    }
  }
  while (queue.size) {
    const at = queue.take();
    order[count++] = at;
    const [x, z] = [at % nx, Math.floor(at / nx)];
    for (const [dx, dz] of STEPS) {
      const [px, pz] = [x + dx, z + dz];
      if (px < 0 || pz < 0 || px >= nx || pz >= nz) continue;
      const next = pz * nx + px;
      if (done[next]) continue;
      done[next] = 1;
      down[next] = at;
      level[next] = Math.max(level[next], level[at] + 1e-5);
      queue.add(level[next], next);
    }
  }
  const flow = new Float32Array(n);
  for (let k = count - 1; k >= 0; k--) {
    const at = order[k];
    const rain = wetter ? 1 : Math.max(0, 1 - shore.data[at] / RAIN_REACH);
    flow[at] += rain / (COARSE * COARSE);
    if (down[at] >= 0) flow[down[at]] += flow[at];
  }
  const wet = (at: number) => at >= 0 && flow[at] > spring && land[at] > 0;
  const fed = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (wet(i) && down[i] >= 0) fed[down[i]] = 1;
  const seen = new Uint8Array(n);
  const beds: Bed[] = [];
  // The longest first would be better, but the highest first is close to it and needs no sorting.
  for (let k = count - 1; k >= 0; k--) {
    let at = order[k];
    if (!wet(at) || fed[at]) continue;
    const cells: number[] = [];
    while (at >= 0) {
      cells.push(at);
      if (seen[at] || land[at] <= 0) break;
      seen[at] = 1;
      at = down[at];
    }
    if (cells.length < 5) continue;
    // Every third point, so that the eight ways of the grid do not show.
    const kept = cells.filter((_, i) => i % 3 === 0 || i === cells.length - 1);
    const spot = (c: number): Point => [(c % nx) / COARSE - EDGE, Math.floor(c / nx) / COARSE - EDGE];
    const points = round(kept.map(spot), 2);
    const size = points.map((_, i) => {
      const cell = kept[Math.round((i / (points.length - 1)) * (kept.length - 1))];
      return Math.min(Math.log2(Math.max(flow[cell] / spring, 1)) / 6, 1);
    });
    beds.push({ points, size });
  }
  return beds;
}
