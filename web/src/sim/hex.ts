// The map's grid, the same as crates/sim/src/hex.rs: every other row sits half a hex to the right.
import type { Catalog } from "./core.ts";

export class Grid {
  readonly cols: number;
  readonly rows: number;
  readonly row: number;
  constructor(c: Catalog) {
    [this.cols, this.rows, this.row] = [c.cols, c.rows, c.row];
  }
  centre(hex: number): [x: number, z: number] {
    const r = Math.floor(hex / this.cols);
    return [(hex % this.cols) + 0.5 * (r & 1), r * this.row];
  }
  hex(c: number, r: number) {
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c;
  }
  /** Nearest hexes to a point, the closest first. */
  near(x: number, z: number): [hex: number, distance: number][] {
    const found: [number, number][] = [];
    const r0 = Math.round(z / this.row);
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      const c0 = Math.round(x - 0.5 * (r & 1));
      for (let c = c0 - 1; c <= c0 + 1; c++) {
        const hex = this.hex(c, r);
        if (hex >= 0) found.push([hex, Math.hypot(c + 0.5 * (r & 1) - x, r * this.row - z)]);
      }
    }
    return found.sort((a, b) => a[1] - b[1]);
  }
  /** The hex that a point is in. Asked for every point of the map, so it makes no lists as `near` does. */
  at(x: number, z: number) {
    const r0 = Math.round(z / this.row);
    let [best, hex] = [0.75 * 0.75, -1];
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      const c = Math.min(Math.max(Math.round(x - 0.5 * (r & 1)), 0), this.cols - 1);
      const [dx, dz] = [c + 0.5 * (r & 1) - x, r * this.row - z];
      const far = dx * dx + dz * dz;
      const here = far < best ? this.hex(c, r) : -1;
      if (here >= 0) [best, hex] = [far, here];
    }
    return hex;
  }
}
