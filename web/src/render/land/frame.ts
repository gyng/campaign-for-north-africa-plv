// The rectangle of ground that is worked out, and how its pictures line up with the map.
import type { Grid } from "../../sim/hex.ts";

/** Points for each hex, each way, in the finest pictures. */
export const FINE = 16;
/** The same for the coarse fields that the page works out itself. */
export const COARSE = 4;
/** How far the ground goes on beyond the map, in hexes. */
export const EDGE = 2;
/** The ground is drawn in square tiles this wide. */
export const TILE = 12;

export type Frame = { cols: number; rows: number; tilesX: number; tilesZ: number };

export function frameOf(grid: Grid): Frame {
  const tilesX = Math.ceil((grid.cols + EDGE * 2) / TILE);
  const tilesZ = Math.ceil((grid.rows * grid.row + EDGE * 2) / TILE);
  return { cols: grid.cols, rows: grid.rows, tilesX, tilesZ };
}
/** A field of numbers over the frame, with a point on every edge. */
export class Field {
  readonly fine: number;
  readonly nx: number;
  readonly nz: number;
  readonly data: Float32Array;

  constructor(frame: Frame, fine: number, data?: Float32Array) {
    this.fine = fine;
    this.nx = frame.tilesX * TILE * fine + 1;
    this.nz = frame.tilesZ * TILE * fine + 1;
    this.data = data ?? new Float32Array(this.nx * this.nz);
  }
  /** Between the four points around a place. */
  at(x: number, z: number) {
    const { nx, nz, fine, data } = this;
    const [fx, fz] = [(x + EDGE) * fine, (z + EDGE) * fine];
    const i = Math.min(Math.max(Math.floor(fx), 0), nx - 2);
    const j = Math.min(Math.max(Math.floor(fz), 0), nz - 2);
    const u = Math.min(Math.max(fx - i, 0), 1);
    const v = Math.min(Math.max(fz - j, 0), 1);
    const at = j * nx + i;
    const near = data[at] * (1 - u) + data[at + 1] * u;
    const far = data[at + nx] * (1 - u) + data[at + nx + 1] * u;
    return near * (1 - v) + far * v;
  }
  /** Calls back for each point within reach of a stretch of line, with how far off it is and which side. */
  along(
    [ax, az]: Point,
    [bx, bz]: Point,
    reach: number,
    each: (at: number, off: number, t: number, side: number) => void,
  ) {
    const { nx, nz, fine } = this;
    const low = (v: number) => Math.max(Math.ceil((v - reach + EDGE) * fine), 0);
    const high = (v: number, n: number) => Math.min(Math.floor((v + reach + EDGE) * fine), n - 1);
    const [i0, i1] = [low(Math.min(ax, bx)), high(Math.max(ax, bx), nx)];
    const [j0, j1] = [low(Math.min(az, bz)), high(Math.max(az, bz), nz)];
    const [dx, dz] = [bx - ax, bz - az];
    const long = dx * dx + dz * dz || 1e-9;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const [px, pz] = [i / fine - EDGE - ax, j / fine - EDGE - az];
        const t = Math.min(Math.max((px * dx + pz * dz) / long, 0), 1);
        const off = Math.hypot(px - dx * t, pz - dz * t);
        if (off < reach) each(j * nx + i, off, t, dx * pz - dz * px);
      }
  }
}
export type Point = [x: number, z: number];

/** Cuts the corners off a path. */
export function round(path: Point[], turns: number): Point[] {
  for (let k = 0; k < turns && path.length > 2; k++) {
    const next: Point[] = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const [[ax, az], [bx, bz]] = [path[i - 1], path[i]];
      next.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25]);
      next.push([ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    next.push(path[path.length - 1]);
    path = next;
  }
  return path;
}
