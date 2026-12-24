// Where the railway runs. It has bends of its own, wide ones: at every hex the line goes straight through between the two
// neighbours that lie most nearly opposite, and any other line joins it in a curve, as at a set of points. Each town
// has its station on that straight, with loops and sidings on the side away from the houses.
import type { Grid } from "../../sim/hex.ts";
import type { Point } from "./frame.ts";
import { LAKE } from "./rivers.ts";

/** The line keeps this far beside the road, and this far from the middle of a town. */
const BESIDE = 0.17;
const OUTSIDE = 0.21;
const STEPS = 12;
/** Half the length of a station for each size of town, and how far out its tracks lie. An island platform goes between
 * the first two. */
const HALF = [0.2, 0.25, 0.42, 0.56, 0.7];
const TRACKS = [[], [], [0.13], [0.13, 0.205], [0.13, 0.205, 0.28]];
/** What a train will go round rather than stop and set back, in hexes. */
const SETBACK = 40;
const [SEA, RIVER] = [0, 13];

/** A station: its main line in even steps, the side of it that is away from the town, and its other tracks. */
export type Yard = {
  hex: number;
  size: number;
  main: Point[];
  /** 1 is to the right along `main`. */
  out: number;
  tracks: Point[][];
  /** Whether the last track ends at a buffer. */
  stub: boolean;
};
type Node = { at: Point; way: Point };

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
function unit([x, z]: Point): Point {
  const long = Math.hypot(x, z) || 1;
  return [x / long, z / long];
}
/** A line again, in steps of about this length. */
export function even(line: Point[], step: number): Point[] {
  const out: Point[] = [line[0]];
  let left = step;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left <= long; left += step)
      out.push([a[0] + ((b[0] - a[0]) * left) / long, a[1] + ((b[1] - a[1]) * left) / long]);
    left -= long;
  }
  return out;
}
/** Which way a line goes at one of its points. */
export const along = (line: Point[], i: number) =>
  unit(minus(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]));

export class Rails {
  /** Every line between two hexes. */
  readonly lines: Point[][] = [];
  readonly yards: Yard[] = [];
  private grid: Grid;
  private nodes = new Map<number, Node>();
  private ends = new Map<number, number[]>();

  /** `spot` is where the road runs through each hex, and `side` the side of it that the line from a to b keeps to. */
  constructor(
    grid: Grid,
    joined: (h: number) => number[],
    spot: Point[],
    terrain: Uint8Array,
    towns: Map<number, number>,
    side: ((a: number, b: number) => number) | null,
  ) {
    this.grid = grid;
    const wet = (x: number, z: number) => {
      const h = grid.at(x, z);
      return h < 0 || terrain[h] === SEA || terrain[h] === RIVER || terrain[h] === LAKE;
    };
    for (let h = 0; h < spot.length; h++) {
      const ends = joined(h);
      if (!ends.length) continue;
      this.ends.set(h, ends);
      const ways = ends.map((n) => unit(minus(spot[n], spot[h])));
      let [a, b, least] = [0, 0, 9];
      ways.forEach((u, i) =>
        ways.forEach((v, k) => {
          if (k > i && dot(u, v) < least) [a, b, least] = [i, k, dot(u, v)];
        }),
      );
      const way = a === b ? ways[0] : unit(minus(ways[b], ways[a]));
      const town = towns.get(h) ?? 0;
      let off = (side?.(h, ends[b]) ?? (Math.sign(way[0]) || 1)) * (town > 1 ? OUTSIDE : BESIDE);
      const over = (k: number): Point => [spot[h][0] - way[1] * k, spot[h][1] + way[0] * k];
      const reach = Math.sign(off) * 0.8;
      if (town && wet(...over(reach)) && !wet(...over(-reach))) off = -off;
      this.nodes.set(h, { at: over(off), way });
    }
    for (const [h, ends] of this.ends) for (const n of ends) if (n > h) this.lines.push(this.edge(h, n));
    for (const [h, size] of towns) if (this.ends.has(h)) this.yards.push(this.yard(h, size, spot[h]));
  }

  /** Leaves out the tracks that would lie in water. */
  drain(dry: (x: number, z: number) => boolean) {
    for (const y of this.yards) {
      const kept = y.tracks.filter((t) => t.every(([x, z]) => dry(x, z)));
      y.stub &&= kept.length === y.tracks.length;
      y.tracks = kept;
    }
  }

  /** The line from one hex to the next. */
  private edge(a: number, b: number): Point[] {
    const [p, q] = [this.nodes.get(a) as Node, this.nodes.get(b) as Node];
    const chord = minus(q.at, p.at);
    const long = Math.hypot(...chord);
    const [m, n] = [p, q].map(({ way }) => (dot(way, chord) < 0 ? -long : long));
    return Array.from({ length: STEPS + 1 }, (_, k): Point => {
      const t = k / STEPS;
      const [t2, t3] = [t * t, t * t * t];
      const on = (i: 0 | 1) =>
        p.at[i] * (2 * t3 - 3 * t2 + 1) +
        p.way[i] * m * (t3 - 2 * t2 + t) +
        q.at[i] * (3 * t2 - 2 * t3) +
        q.way[i] * n * (t3 - t2);
      return [on(0), on(1)];
    });
  }

  private yard(hex: number, size: number, middle: Point): Yard {
    const { at, way } = this.nodes.get(hex) as Node;
    const s = Math.min(size, 4);
    // The two lines that go straight on, one on each side.
    const halves = [-1, 1].map((sign) => {
      const n = (this.ends.get(hex) as number[])
        .map((e) => ({ e, d: sign * dot(unit(minus((this.nodes.get(e) as Node).at, at)), way) }))
        .filter(({ d }) => d > 0)
        .toSorted((a, b) => b.d - a.d)[0];
      return n ? this.edge(hex, n.e) : [];
    });
    const step = 0.03;
    const [back, on] = halves.map((l) => (l.length ? even(l, step) : []));
    const whole = [...back.slice(1).toReversed(), at, ...on.slice(1)];
    const half = Math.round(HALF[s] / step);
    // At the end of a line the station lies along the last stretch.
    const mid = back.length < 2 ? half : on.length < 2 ? back.length - 1 - half : back.length - 1;
    const main = whole.slice(Math.max(mid - half, 0), mid + half + 1);
    const right: Point = [-way[1], way[0]];
    const out = dot(right, minus(at, middle)) < 0 ? -1 : 1;
    const long = (main.length - 1) * step;
    const stub = s > 2;
    const tracks = TRACKS[s].map((off, k) => {
      const last = stub && k === TRACKS[s].length - 1;
      const ease = 0.1 + off * 0.9;
      const line = main.flatMap((p, i): Point[] => {
        const [from, to] = [i * step - k * 0.04, long - i * step - k * 0.04];
        if (from < 0 || (last ? to < long * 0.3 : to < 0)) return [];
        const t = Math.min((last ? from : Math.min(from, to)) / ease, 1);
        const [dx, dz] = along(main, i);
        const far = off * t * t * (3 - 2 * t) * out;
        return [[p[0] - dz * far, p[1] + dx * far]];
      });
      return line;
    });
    return { hex, size, main, out, tracks: tracks.filter((t) => t.length > 3), stub };
  }

  /** The way of a train from one hex to another, if the rails go there. It sets back only where it must. */
  route(from: number, to: number): Point[] | null {
    if (!this.nodes.has(from) || !this.nodes.has(to)) return null;
    // A state is a hex, and whether the train goes along its line or against it.
    const cost = new Map<number, number>();
    const back = new Map<number, number>();
    const open: number[][] = [[from * 2, from * 2 + 1]];
    for (const s of open[0]) cost.set(s, 0);
    for (let c = 0; c < open.length; c++)
      for (const s of open[c] ?? []) {
        if (cost.get(s) !== c) continue;
        const h = s >> 1;
        if (h === to) {
          const hexes: number[] = [];
          for (let at: number | undefined = s; at !== undefined; at = back.get(at)) hexes.unshift(at >> 1);
          return hexes.slice(1).flatMap((n, i) => this.edge(hexes[i], n).slice(i ? 1 : 0));
        }
        const here = this.nodes.get(h) as Node;
        for (const n of this.ends.get(h) as number[]) {
          const there = this.nodes.get(n) as Node;
          const chord = minus(there.at, here.at);
          const leaves = dot(here.way, chord) < 0 ? 1 : 0;
          const next = n * 2 + (dot(there.way, chord) < 0 ? 1 : 0);
          const all = c + 1 + (leaves === (s & 1) ? 0 : SETBACK);
          if (all >= (cost.get(next) ?? 1e9)) continue;
          cost.set(next, all);
          back.set(next, s);
          (open[all] ??= []).push(next);
        }
      }
    return null;
  }

  /** Where a train is that the sim has between two hexes, and the line behind it. */
  ride(x: number, z: number): { at: Point; line: Point[] } | null {
    const [a, ...rest] = this.grid.near(x, z);
    if (!a || !this.nodes.has(a[0])) return null;
    const ends = this.ends.get(a[0]) as number[];
    const b = rest.find(([h]) => ends.includes(h));
    if (!b || a[1] < 1e-4) return { at: (this.nodes.get(a[0]) as Node).at, line: this.edge(ends[0], a[0]) };
    const t = a[1] / Math.max(a[1] + b[1], 1e-6);
    const line = this.edge(a[0], b[0]);
    const i = Math.min(Math.floor(t * STEPS), STEPS - 1);
    const u = t * STEPS - i;
    const [p, q] = [line[i], line[i + 1]];
    return { at: [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], line };
  }
}
