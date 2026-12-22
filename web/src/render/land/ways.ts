// Where the roads, tracks and the railway run. The ground is levelled for them and painted with them.
import type { Core } from "../../sim/core.ts";
import type { Grid } from "../../sim/hex.ts";
import { Field, type Frame, FINE, type Point } from "./frame.ts";

/** How far from a way the ground still knows of it, in hexes. */
export const WAY_REACH = 0.4;
/** The railway keeps this far beside the road. */
const BESIDE = 0.17;
const STEPS = 8;

export type WayKind = "track" | "rail" | "road";
const KINDS: WayKind[] = ["track", "rail", "road"];

/** The six neighbours in the sim's order. */
export function around(grid: Grid, h: number) {
  const [c, r] = [h % grid.cols, Math.floor(h / grid.cols)];
  const odd = r & 1;
  return [
    [1, 0],
    [odd, 1],
    [odd - 1, 1],
    [-1, 0],
    [odd - 1, -1],
    [odd, -1],
  ].map(([dc, dr]) => grid.hex(c + dc, r + dr));
}

export class Ways {
  readonly lines: { kind: WayKind; points: Point[] }[] = [];
  private grid: Grid;
  /** Where the way really runs through each hex. */
  private spot: Point[];
  /** The hexes that each hex is joined to. */
  private joined = new Map<number, number[]>();

  constructor(core: Core, grid: Grid) {
    this.grid = grid;
    const layers = KINDS.map((k) => core.layer(k));
    const count = grid.cols * grid.rows;
    const towns = new Set(core.catalog.towns.map((t) => t.hex));
    this.spot = Array.from({ length: count }, (_, h) => grid.centre(h));
    for (let h = 0; h < count; h++) {
      // The railway goes by the road where they meet.
      const mask = layers[0][h] | layers[2][h] || layers[1][h];
      if (mask)
        this.joined.set(
          h,
          around(grid, h).filter((n, s) => mask & (1 << s) && n >= 0),
        );
    }
    for (let pass = 0; pass < 3; pass++) {
      const next = this.spot.map((p) => [...p] as Point);
      for (const [h, ends] of this.joined) {
        if (towns.has(h) || ends.length !== 2) continue;
        const [a, b] = ends.map((n) => this.spot[n]);
        for (const axis of [0, 1] as const)
          next[h][axis] = this.spot[h][axis] * 0.4 + (a[axis] + b[axis]) * 0.3;
      }
      this.spot = next;
    }
    KINDS.forEach((kind, i) => {
      for (let h = 0; h < count; h++) {
        if (!layers[i][h]) continue;
        around(grid, h).forEach((n, s) => {
          if (n < h || !(layers[i][h] & (1 << s))) return;
          // The road covers a track that shares its way.
          if (kind === "track" && layers[2][h] & (1 << s)) return;
          const points: Point[] = [];
          for (let k = 0; k <= STEPS; k++) {
            const [x, z, dx, dz] = this.curve(h, n, k / STEPS);
            // Always south of the road, whichever end we come from.
            const south = Math.sign(dx) || 1;
            const off = kind === "rail" ? (south * BESIDE) / (Math.hypot(dx, dz) || 1) : 0;
            points.push([x - dz * off, z + dx * off]);
          }
          this.lines.push({ kind, points });
        });
      }
    });
  }

  /** Which way the line heads as it leaves `a` for `b`. */
  private heading(a: number, b: number): Point {
    const [p, q] = [this.spot[a], this.spot[b]];
    const ends = this.joined.get(a);
    const other = ends?.length === 2 ? ends.find((n) => n !== b) : undefined;
    if (other === undefined) return [q[0] - p[0], q[1] - p[1]];
    const o = this.spot[other];
    return [(q[0] - o[0]) / 2, (q[1] - o[1]) / 2];
  }
  /** A smooth line from one hex to the next: the place, then which way it goes. */
  private curve(a: number, b: number, t: number): [number, number, number, number] {
    const [p, q, m, back] = [this.spot[a], this.spot[b], this.heading(a, b), this.heading(b, a)];
    const [t2, t3] = [t * t, t * t * t];
    const on = (i: 0 | 1) =>
      p[i] * (2 * t3 - 3 * t2 + 1) +
      m[i] * (t3 - 2 * t2 + t) +
      q[i] * (3 * t2 - 2 * t3) -
      back[i] * (t3 - t2);
    const to = (i: 0 | 1) =>
      (p[i] - q[i]) * (6 * t2 - 6 * t) + m[i] * (3 * t2 - 4 * t + 1) - back[i] * (3 * t2 - 2 * t);
    return [on(0), on(1), to(0), to(1)];
  }

  /** Moves a point from the sim's straight lines onto the drawn road. */
  bend(x: number, z: number): Point {
    const [a, b] = this.grid.near(x, z);
    if (!a) return [x, z];
    const [ax, az] = this.grid.centre(a[0]);
    const p = this.spot[a[0]];
    if (!b) return [x + p[0] - ax, z + p[1] - az];
    const [bx, bz] = this.grid.centre(b[0]);
    const q = this.spot[b[0]];
    const t = a[1] / Math.max(a[1] + b[1], 1e-6);
    let [ox, oz] = [(p[0] - ax) * (1 - t) + (q[0] - bx) * t, (p[1] - az) * (1 - t) + (q[1] - bz) * t];
    if (this.joined.get(a[0])?.includes(b[0])) {
      // The curve leaves the straight line between two hexes. Follow it as far as we are on the way.
      const [cx, cz] = this.curve(a[0], b[0], t);
      const near = Math.max(0, 1 - Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) / 0.35);
      ox += (cx - p[0] * (1 - t) - q[0] * t) * near;
      oz += (cz - p[1] * (1 - t) - q[1] * t) * near;
    }
    return [x + ox, z + oz];
  }

  /**
   * How far each point is from a way, as a picture: the road, the track with its side (for two ruts), the
   * track without it, and the railway. Half is on the line for the second one, and nothing for the others.
   */
  paint(frame: Frame) {
    const field = new Field(frame, FINE, new Float32Array(0));
    const { nx, nz } = field;
    const out = new Uint8Array(nx * nz * 4);
    for (let i = 0; i < out.length; i++) out[i] = 255;
    const slot = { road: 0, track: 2, rail: 3 };
    for (const { kind, points } of this.lines)
      for (let i = 1; i < points.length; i++)
        field.along(points[i - 1], points[i], WAY_REACH, (at, off, _t, side) => {
          const v = Math.round((off / WAY_REACH) * 255);
          const k = at * 4 + slot[kind];
          if (v >= out[k]) return;
          out[k] = v;
          if (kind === "track") out[k - 1] = 128 + Math.sign(side) * v * 0.498;
        });
    return { data: out, nx, nz };
  }
}
