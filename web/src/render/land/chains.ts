// Cliffs and wadis are rows of hexes in the sim. Here they become smooth lines.
import type { Grid } from "../../sim/hex.ts";
import { COARSE, EDGE, Field, type Frame, type Point, round } from "./frame.ts";
import { around } from "./ways.ts";

export const [SEA, MOUNTAIN, MARSH, CLIFF, WADI] = [0, 4, 6, 8, 9];
/** How far from its foot a cliff still shapes the land. */
const CLIFF_REACH = 6;
/** How far off the sea or a pan is looked for, to tell which side is low. */
const LOW_REACH = 9;
/** A cliff runs out over this many hexes at its ends. */
const TAPER = 1;
/** Rain falls round high ground: all of it this near, and none beyond the second. */
const RAIN = [11, 17];

/** Each row of joined hexes of one kind, as a line through the middles, a little longer than the row. */
export function chains(grid: Grid, terrain: Uint8Array, kind: number, turns: number): Point[][] {
  const left = new Set<number>();
  terrain.forEach((t, h) => t === kind && left.add(h));
  /** The hex furthest off by steps, and the way there. */
  const walk = (from: number) => {
    const back = new Map([[from, -1]]);
    const line = [from];
    for (const h of line)
      for (const n of around(grid, h))
        if (terrain[n] === kind && n >= 0 && !back.has(n)) {
          back.set(n, h);
          line.push(n);
        }
    const way = [];
    for (let h = line[line.length - 1]; h >= 0; h = back.get(h) as number) way.push(h);
    return { all: line, way };
  };
  const out: Point[][] = [];
  while (left.size) {
    const [first] = left;
    const { all, way } = walk(walk(first).way[0]);
    for (const h of all) left.delete(h);
    const p = way.map((h) => grid.centre(h));
    if (p.length === 1) p.push([p[0][0] + 0.01, p[0][1]]);
    const past = ([ax, az]: Point, [bx, bz]: Point): Point => {
      const k = 0.8 / (Math.hypot(bx - ax, bz - az) || 1);
      return [bx + (bx - ax) * k, bz + (bz - az) * k];
    };
    const n = p.length;
    out.push(round([past(p[1], p[0]), ...p, past(p[n - 2], p[n - 1])], turns));
  }
  return out;
}

/** Steps from the nearest high ground, for each hex. */
function fromHeights(grid: Grid, terrain: Uint8Array) {
  const steps = new Uint8Array(terrain.length).fill(99);
  const line: number[] = [];
  terrain.forEach((t, h) => t === MOUNTAIN && line.push(h) && (steps[h] = 0));
  for (const h of line)
    for (const n of around(grid, h))
      if (n >= 0 && steps[n] === 99) {
        steps[n] = steps[h] + 1;
        line.push(n);
      }
  return steps;
}

/**
 * How far each point is above the foot of the nearest cliff, below zero on the low side, how much that
 * cliff counts, and how much rain falls.
 */
export function cliffs(frame: Frame, grid: Grid, terrain: Uint8Array) {
  const off = new Field(frame, COARSE).data.fill(CLIFF_REACH);
  const second = new Float32Array(off.length).fill(CLIFF_REACH);
  const side = new Float32Array(off.length);
  const strong = new Float32Array(off.length);
  const owner = new Int16Array(off.length).fill(-1);
  const field = new Field(frame, COARSE, off);
  chains(grid, terrain, CLIFF, 1).forEach((line, own) => {
    let lean = 0;
    const gone = [0];
    for (let i = 1; i < line.length; i++) {
      const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
      gone.push(gone[i - 1] + Math.hypot(bx - ax, bz - az));
      for (let dz = -LOW_REACH; dz <= LOW_REACH; dz += 2)
        for (let dx = -LOW_REACH; dx <= LOW_REACH; dx += 2) {
          const far = Math.hypot(dx, dz);
          if (far > LOW_REACH) continue;
          const t = terrain[grid.at(ax + dx, az + dz)];
          if (t === SEA || t === MARSH) lean += ((bx - ax) * dz - (bz - az) * dx) / far ** 3;
        }
    }
    const all = gone[gone.length - 1];
    const high = lean > 0 ? -1 : 1;
    for (let i = 1; i < line.length; i++)
      field.along(line[i - 1], line[i], CLIFF_REACH, (at, d, t, s) => {
        if (d >= off[at]) {
          if (owner[at] !== own) second[at] = Math.min(second[at], d);
          return;
        }
        if (owner[at] !== own) second[at] = off[at];
        owner[at] = own;
        off[at] = d;
        side[at] = Math.sign(s) * high;
        const run = gone[i - 1] + (gone[i] - gone[i - 1]) * t;
        strong[at] = Math.min(Math.min(run, all - run) / TAPER, 1);
      });
  });
  const steps = fromHeights(grid, terrain);
  const out = new Float32Array(off.length * 4);
  for (let i = 0; i < off.length; i++) {
    out[i * 4] = off[i] * (side[i] || 1);
    // Halfway between two cliffs neither counts, so there is no seam.
    out[i * 4 + 1] = Math.max(strong[i], 0) * Math.min(Math.max(second[i] - off[i], 0), 1);
    const [x, z] = [(i % field.nx) / COARSE - EDGE, Math.floor(i / field.nx) / COARSE - EDGE];
    const row = Math.round(z / grid.row);
    const near = steps[grid.hex(Math.round(x - 0.5 * (row & 1)), row)] ?? RAIN[1];
    out[i * 4 + 2] = Math.min(Math.max((RAIN[1] - near) / (RAIN[1] - RAIN[0]), 0), 1);
  }
  return out;
}
