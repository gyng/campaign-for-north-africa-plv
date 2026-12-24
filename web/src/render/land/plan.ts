// The ground plan of a town: its streets, and what is built on already. Streets come first, and houses then stand in rows
// along both sides of them, so that blocks with yards inside come about by themselves.
import type { Sketch } from "../../data/streets.ts";
import type { Point } from "./frame.ts";

/** How a town grew: along its road, in squares, in crooked lanes, or in rings round its church. */
export type Pattern = "ribbon" | "grid" | "lanes" | "rings";
export type Street = {
  points: Point[];
  /** From its middle to the houses, in hexes. */
  half: number;
  /** The roads of the map are painted on the ground already. */
  drawn: boolean;
};

/** Squares of the plan to a hex. */
const FINE = 48;
const STEP = 0.05;
const LANE = 0.024;
/** A main street, and the widest water that one goes over. */
const AVENUE = 0.034;
const LEAP = 0.42;

/** Where a street of the town goes over water. */
export type Crossing = { from: Point; to: Point };

const corners = (text: string) => text.split(" ").map((p) => p.split(",").map(Number) as Point);
function within([x, z]: Point, area: Point[]) {
  let inside = false;
  for (const [i, [ax, az]] of area.entries()) {
    const [bx, bz] = area[(i || area.length) - 1];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

/** A line with a point at every step, and its corners rounded off. */
function even(points: Point[]): Point[] {
  let line = points;
  for (let k = 0; k < 2; k++)
    line = [
      line[0],
      ...line.slice(1).flatMap(([bx, bz], i): Point[] => {
        const [ax, az] = line[i];
        return [
          [ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25],
          [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75],
        ];
      }),
      line[line.length - 1],
    ];
  return line.slice(1).flatMap(([bx, bz], i) => {
    const [ax, az] = line[i];
    const n = Math.max(Math.round(Math.hypot(bx - ax, bz - az) / STEP), 1);
    return Array.from({ length: n }, (_, k): Point => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  });
}

export class Plan {
  readonly streets: Street[] = [];
  readonly channels: Street[] = [];
  private cells: Uint8Array;
  private n: number;
  private x: number;
  private z: number;
  private room: number;

  constructor(x: number, z: number, room: number) {
    this.n = Math.ceil(room * 2 * FINE);
    this.cells = new Uint8Array(this.n * this.n);
    [this.x, this.z, this.room] = [x, z, room];
  }
  private cell(x: number, z: number) {
    const [i, j] = [Math.floor((x - this.x + this.room) * FINE), Math.floor((z - this.z + this.room) * FINE)];
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i;
  }
  /** Marks a round place as built on. */
  fill(x: number, z: number, r: number) {
    for (let a = -r; a <= r; a += 0.7 / FINE)
      for (let b = -r; b <= r; b += 0.7 / FINE) {
        const at = a * a + b * b <= r * r ? this.cell(x + a, z + b) : -1;
        if (at >= 0) this.cells[at] = 1;
      }
  }
  /** Takes a plot, if all of it is free. `turn` is the way it faces, `w` its front and `d` its depth. */
  take(x: number, z: number, turn: number, w: number, d: number, ok: (x: number, z: number) => boolean) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const plot: number[] = [];
    const [nu, nv] = [Math.ceil(w * FINE * 1.3), Math.ceil(d * FINE * 1.3)];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        // A little less than all of it, so that houses in a row may touch.
        const [u, v] = [(i / nu - 0.5) * w * 0.84, (j / nv - 0.5) * d * 0.9];
        const [px, pz] = [x + cos * u + sin * v, z - sin * u + cos * v];
        const at = this.cell(px, pz);
        if (at < 0 || this.cells[at]) return false;
        if ((i === 0 || i === nu) && (j === 0 || j === nv) && !ok(px, pz)) return false;
        plot.push(at);
      }
    for (const at of plot) this.cells[at] = 1;
    return true;
  }
  /** Adds a street wherever the ground allows it. What is built on breaks it off. */
  street(points: Point[], half: number, drawn: boolean, ok: (x: number, z: number) => boolean) {
    let run: Point[] = [];
    const end = () => {
      if (run.length > 2) this.streets.push({ points: run, half, drawn });
      run = [];
    };
    for (const p of points) {
      const at = this.cell(...p);
      if (at >= 0 && !this.cells[at] && ok(...p)) run.push(p);
      else end();
    }
    end();
  }
  /** Lets the small rivers of a town run before anything is built. */
  flood(sketch: Sketch, reach: number) {
    for (const text of sketch.water ?? []) {
      const points = even(corners(text).map(([u, v]): Point => [this.x + u * reach, this.z + v * reach]));
      this.channels.push({ points, half: 0.045, drawn: true });
      for (const p of points) this.fill(...p, 0.057);
    }
  }
  /** Whether a river of the town flows here. */
  wet(x: number, z: number) {
    return this.channels.some(({ points, half }) =>
      points.some(([a, b]) => Math.hypot(a - x, b - z) < half + 0.02),
    );
  }
  /** After the last street, so that no house stands on one. */
  pave() {
    for (const { points, half } of this.streets) for (const [x, z] of points) this.fill(x, z, half * 0.8);
  }

  /** The streets of a town that we have a sketch of. Gives back where they need a bridge. */
  trace(sketch: Sketch, reach: number, roll: () => number, ground: (x: number, z: number) => boolean) {
    const { x, z } = this;
    const at = ([u, v]: Point): Point => [x + u * reach, z + v * reach];
    const ok = (px: number, pz: number) => ground(px, pz) && !this.wet(px, pz);
    const crossings: Crossing[] = [];
    for (const text of sketch.streets) {
      const line = even(corners(text).map(at));
      this.street(line, AVENUE, true, ok);
      // Where it breaks off and goes on again soon after, there may be a river.
      let from = -1;
      line.forEach((p, i) => {
        if (!ok(...p)) return;
        const gap = from >= 0 && i > from + 1 ? Math.hypot(p[0] - line[from][0], p[1] - line[from][1]) : 9;
        if (gap < LEAP) crossings.push({ from: line[from], to: p });
        from = i;
      });
    }
    for (const [r, first, last] of sketch.rings ?? []) {
      const n = Math.ceil((((last - first) / 57.3) * r * reach) / STEP);
      const points = Array.from({ length: n + 1 }, (_, k) => {
        const a = (first + ((last - first) * k) / n) / 57.3;
        return at([Math.cos(a) * r, Math.sin(a) * r]);
      });
      this.street(points, LANE, true, ok);
    }
    const areas = sketch.quarters.map((q) => corners(q.area));
    sketch.quarters.forEach(({ turn, gaps = [0.23, 0.25], crooked = 0 }, k) => {
      // Where two quarters lie over each other, the first one stands.
      const mine = (p: Point) => within(p, areas[k]) && !areas.slice(0, k).some((a) => within(p, a));
      const [cos, sin] = [Math.cos(turn / 57.3), Math.sin(turn / 57.3)];
      const bend = 0.006 + crooked * 0.04;
      const long = 1.6 * reach;
      const n = Math.ceil((long * 2) / STEP);
      gaps.forEach((gap, way) => {
        for (let off = gap / 2 - Math.ceil(long / gap) * gap; off < long; off += gap) {
          const [slip, wave] = [(roll() - 0.5) * bend, roll() * 6.28];
          let run: Point[] = [];
          const end = () => {
            if (run.length > 2) this.street(run, LANE, true, ok);
            run = [];
          };
          for (let i = 0; i <= n; i++) {
            const u = ((i / n) * 2 - 1) * long;
            const v = off + slip + Math.sin(u * 5 + wave) * bend;
            const [a, b] = way ? [v, u] : [u, v];
            const p: Point = [(cos * a - sin * b) / reach, (sin * a + cos * b) / reach];
            if (mine(p)) run.push(at(p));
            else end();
          }
          end();
        }
      });
    });
    return crossings;
  }

  /** The side streets of a town that reaches `reach` out. */
  lay(
    pattern: Pattern,
    reach: number,
    axis: number,
    roll: () => number,
    ok: (x: number, z: number) => boolean,
  ) {
    const { x, z } = this;
    const [cos, sin] = [Math.cos(axis), Math.sin(axis)];
    const at = (u: number, v: number): Point => [x + cos * u - sin * v, z + sin * u + cos * v];
    const [p1, p2] = [roll() * 6.28, roll() * 6.28];
    // The edge of the town is no circle.
    const edge = (a: number) => reach * (1 + 0.16 * Math.sin(a * 2 + p1) + 0.12 * Math.sin(a * 3 + p2));
    const add = (count: number, spot: (t: number) => Point, half = LANE) => {
      const points: Point[] = [];
      for (let k = 0; k <= count; k++) {
        const p = spot(k / count);
        const [dx, dz] = [p[0] - x, p[1] - z];
        if (Math.hypot(dx, dz) < edge(Math.atan2(dz, dx))) points.push(p);
      }
      this.street(points, half, true, ok);
    };
    if (pattern === "ribbon") {
      // One lane across the road, and a second in a bigger village.
      for (const u of reach > 0.6 ? [-0.24, 0.2] : [0.08])
        add(Math.ceil((reach * 1.2) / STEP), (t) => at(u, (t - 0.5) * reach * 1.2));
      return;
    }
    if (pattern === "rings") {
      for (let r = 0.24; r < reach * 0.95; r += 0.235) {
        const n = Math.ceil((r * 6.283) / STEP);
        add(n, (t) => {
          const a = t * 6.283;
          const wide = r * (1 + 0.07 * Math.sin(a * 3 + p1));
          return [x + Math.cos(a) * wide, z + Math.sin(a) * wide];
        });
      }
      const spokes = Math.round(4 + reach * 4);
      for (let k = 0; k < spokes; k++) {
        const a = axis + ((k + 0.5) / spokes) * 6.283 + (roll() - 0.5) * 0.25;
        const from = k % 2 ? 0.24 : 0.13;
        add(Math.ceil(reach / STEP), (t) => {
          const r = from + t * (reach - from);
          return [x + Math.cos(a + 0.12 * t) * r, z + Math.sin(a + 0.12 * t) * r];
        });
      }
      return;
    }
    const crooked = pattern === "lanes" ? 0.045 : 0.006;
    const [gu, gv] = pattern === "lanes" ? [0.23, 0.25] : [0.33, 0.25];
    const long = reach * 1.3;
    const n = Math.ceil((long * 2) / STEP);
    for (let u = gu / 2 - Math.ceil(long / gu) * gu; u < long; u += gu) {
      const [slip, wave] = [(roll() - 0.5) * crooked, roll() * 6.28];
      add(n, (t) => {
        const v = (t * 2 - 1) * long;
        return at(u + slip + Math.sin(v * 5 + wave) * crooked, v);
      });
    }
    for (let v = gv / 2 - Math.ceil(long / gv) * gv; v < long; v += gv) {
      const [slip, wave] = [(roll() - 0.5) * crooked, roll() * 6.28];
      add(n, (t) => {
        const u = (t * 2 - 1) * long;
        return at(u, v + slip + Math.sin(u * 5 + wave) * crooked);
      });
    }
  }
}
