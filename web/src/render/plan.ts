// The battle plan: what a staff officer draws over the map in grease pencil. The front between the armies, trenches
// where units have dug in, broad arrows for attacks, the objective, and the road that supplies come up.
import { PENCIL } from "../data/look.ts";
import { planOf } from "../ui/steps.ts";
import type { Desk } from "../ui/desk.ts";
import type { Unit } from "../sim/session.ts";
import type { Counters } from "./counters.ts";
import type { Ground } from "./ground.ts";
import type { Shown } from "./march.ts";
import { type Spot, type Strokes, soften } from "./strokes.ts";

/** Hexes. Beyond this from either army there is no front, only empty desert. */
const REACH = 15;
/** The front is looked at on a grid this fine, and this often. */
const [CELL, EVERY] = [1, 0.7];
/** Seconds between looks at the front, and the shortest piece worth drawing, in hexes. */
const SHORT = 4;
const INK = "#2a2018";
const ROAD = "#a86a12";
type Point = { x: number; z: number };

export class BattlePlan {
  private front: Spot[][] = [];
  private wait = 0;
  private near: [Float32Array, Float32Array];
  private wide: number;
  private deep: number;
  private desk: Desk;
  private ground: Ground;

  constructor(desk: Desk, ground: Ground) {
    [this.desk, this.ground] = [desk, ground];
    [this.wide, this.deep] = [Math.ceil(ground.width / CELL), Math.ceil(ground.depth / CELL)];
    const n = this.wide * this.deep;
    this.near = [new Float32Array(n), new Float32Array(n)];
  }
  /** The war and the moment that the line is of. */
  private at = "";
  update(
    dt: number,
    strokes: Strokes,
    w: number,
    units: Map<number, Shown>,
    counters: Counters,
    way: (u: Unit) => Spot[],
  ) {
    // Nothing is due in a pause, but the line may be from long before it, or from another war.
    const now = `${this.desk.wars} ${this.desk.session.hud.tick}`;
    if ((this.wait -= dt) <= 0 || (dt <= 0 && now !== this.at)) {
      this.wait = EVERY;
      this.at = now;
      this.survey();
    }
    const { session } = this.desk;
    this.roads(strokes, w);
    this.line(strokes, w);
    for (const u of session.units.values()) {
      const at = counters.group.visible ? counters.placed.get(u.id) : units.get(u.id);
      if (!at) continue;
      if (u.dug > 0) this.trench(strokes, w, u, at, u.dug);
      const path = way(u);
      const from = units.get(u.id);
      if (path.length > 1) this.thrust(strokes, w, u, path);
      else if (u.goal < 0 && from && from.pace > 0.02) {
        // Where the enemy is going is not known. Which way they drive can be seen.
        const [c, s] = [Math.cos(from.turn), -Math.sin(from.turn)];
        const tip: Spot = [from.x + c * 2.6 * w, from.z + s * 2.6 * w];
        strokes.sweep([[from.x + c * w, from.z + s * w], tip], 0.36 * w, PENCIL.move[u.side], 0.6);
      }
    }
    this.objective(strokes, w);
  }

  /** Works out who is how near to everything, and where that is the same for both. */
  private survey() {
    const { session } = this.desk;
    const { near, wide, deep } = this;
    for (const side of [0, 1]) near[side].fill(REACH * 2);
    const mark = ({ x, z }: Point, side: number, off: number) => {
      const field = near[side];
      if (!field) return;
      const [r, c] = [REACH / CELL, REACH / CELL];
      for (let j = Math.max(0, Math.floor(z / CELL - r)); j <= Math.min(deep - 1, z / CELL + r); j++)
        for (let i = Math.max(0, Math.floor(x / CELL - c)); i <= Math.min(wide - 1, x / CELL + c); i++) {
          const far = Math.hypot(i * CELL - x, j * CELL - z) + off;
          const k = j * wide + i;
          if (far < field[k]) field[k] = far;
        }
    };
    for (const u of session.units.values()) mark(u, u.side, 0);
    // A town behind the armies holds less ground than an army does.
    for (const t of session.towns) mark(t, t.side, 5);
    this.front = this.trace();
  }
  /** Marching squares along the middle between both, joined into lines. */
  private trace(): Spot[][] {
    const [a, b] = this.near;
    const { wide, deep } = this;
    const f = (i: number, j: number) => a[j * wide + i] - b[j * wide + i];
    const close = (i: number, j: number) => Math.max(a[j * wide + i], b[j * wide + i]) < REACH;
    const next = new Map<string, Spot[]>();
    const key = ([x, z]: Spot) => `${x.toFixed(3)},${z.toFixed(3)}`;
    const ends: [Spot, Spot][] = [];
    for (let j = 0; j < deep - 1; j++)
      for (let i = 0; i < wide - 1; i++) {
        if (!close(i, j) || !close(i + 1, j + 1)) continue;
        const corners = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ];
        const cuts: Spot[] = [];
        corners.forEach(([x, z], n) => {
          const [x2, z2] = corners[(n + 1) % 4];
          const [p, q] = [f(x, z), f(x2, z2)];
          if (p < 0 === q < 0) return;
          const t = p / (p - q);
          cuts.push([(x + (x2 - x) * t) * CELL, (z + (z2 - z) * t) * CELL]);
        });
        if (cuts.length !== 2) continue;
        // No front on the water.
        if (this.ground.height((cuts[0][0] + cuts[1][0]) / 2, (cuts[0][1] + cuts[1][1]) / 2) <= 0.001)
          continue;
        ends.push([cuts[0], cuts[1]]);
      }
    for (const [p, q] of ends)
      for (const [from, to] of [
        [p, q],
        [q, p],
      ]) {
        const k = key(from);
        next.set(k, [...(next.get(k) ?? []), to]);
      }
    const used = new Set<string>();
    const lines: Spot[][] = [];
    const walk = (from: Spot) => {
      const path = [from];
      used.add(key(from));
      for (let at: Spot | undefined = from; at;) {
        at = next.get(key(at))?.find((n) => !used.has(key(n)));
        if (!at) break;
        used.add(key(at));
        path.push(at);
      }
      return path;
    };
    // Open ends first, so that a line is not cut in two.
    const starts = ends
      .flat()
      .sort((p, q) => (next.get(key(p))?.length ?? 0) - (next.get(key(q))?.length ?? 0));
    for (const s of starts) if (!used.has(key(s))) lines.push(walk(s));
    return lines.filter((l) => l.length * CELL * 0.7 > SHORT).map((l) => soften(l, 3));
  }
  /** Two pencil lines side by side, each army's on its own side, with ticks to the rear. */
  private line(strokes: Strokes, w: number) {
    const [a, b] = this.near;
    const at = (x: number, z: number) => {
      const [i, j] = [Math.round(x / CELL), Math.round(z / CELL)];
      const k = Math.min(Math.max(j, 0), this.deep - 1) * this.wide + Math.min(Math.max(i, 0), this.wide - 1);
      return a[k] - b[k];
    };
    for (const path of this.front) {
      const mid = path[path.length >> 1];
      const ahead = path[Math.min((path.length >> 1) + 1, path.length - 1)];
      const [dx, dz] = [ahead[0] - mid[0], ahead[1] - mid[1]];
      const long = Math.hypot(dx, dz) || 1;
      // Whether the first side lies to the left of the way the line runs.
      const flip = at(mid[0] - (dz / long) * 2, mid[1] + (dx / long) * 2) < 0 ? 1 : -1;
      for (const side of [0, 1]) {
        const s = side ? -flip : flip;
        const shifted = path.map(([x, z], i): Spot => {
          const [p, q] = [path[Math.max(i - 1, 0)], path[Math.min(i + 1, path.length - 1)]];
          const step = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          const [nx, nz] = [(-(q[1] - p[1]) / step) * s, ((q[0] - p[0]) / step) * s];
          return [x + nx * 0.13 * w, z + nz * 0.13 * w];
        });
        strokes.line(shifted, 0.11 * w, PENCIL.move[side], 0.9);
        let gone = 0;
        for (let i = 1; i < shifted.length; i++) {
          const [[ax, az], [bx, bz]] = [shifted[i - 1], shifted[i]];
          const step = Math.hypot(bx - ax, bz - az) || 1e-6;
          gone += step;
          if (gone < 0.8 * w) continue;
          gone = 0;
          const [nx, nz] = [(-(bz - az) / step) * s, ((bx - ax) / step) * s];
          strokes.line(
            [
              [bx, bz],
              [bx + nx * 0.3 * w, bz + nz * 0.3 * w],
            ],
            0.08 * w,
            PENCIL.move[side],
            0.85,
          );
        }
      }
    }
  }
  /** A trench as maps show it, a line with square teeth, towards the nearest enemy. */
  private trench(strokes: Strokes, w: number, u: Unit, { x, z }: Point, dug: number) {
    let [toX, toZ, least] = [u.side ? -1 : 1, 0, 40];
    for (const e of this.desk.session.units.values()) {
      const far = Math.hypot(e.x - x, e.z - z);
      if (e.side === u.side || far >= least) continue;
      [toX, toZ, least] = [e.x - x, e.z - z, far];
    }
    const middle = Math.atan2(toZ, toX);
    const teeth = 9;
    for (let row = 0; row < Math.min(Math.ceil(dug), 2); row++) {
      const radius = (0.98 + row * 0.3) * w;
      const path: Spot[] = [];
      for (let i = 0; i <= teeth * 2; i++) {
        const r = radius + (i % 4 < 2 ? 0 : 0.15 * w);
        const turn = middle + ((i >> 1) / teeth - 0.5) * 1.7 + (i & 1 ? 1.7 / teeth : 0);
        path.push([x + Math.cos(turn) * r, z + Math.sin(turn) * r]);
      }
      strokes.line(path, 0.09 * w, PENCIL.move[u.side], 0.95);
    }
  }
  private thrust(strokes: Strokes, w: number, u: Unit, path: Spot[]) {
    const foe = [...this.desk.session.units.values()].some((e) => e.side !== u.side && e.hex === u.goal);
    strokes.sweep(path, (foe ? 1.05 : 0.6) * w, INK, 0.35);
    strokes.sweep(path, (foe ? 0.92 : 0.5) * w, PENCIL.move[u.side], foe ? 0.85 : 0.6);
  }
  /** The town that decides the war, ringed twice and ticked like a target. */
  private objective(strokes: Strokes, w: number) {
    const { session } = this.desk;
    const plan = planOf(session);
    const t = session.towns[session.catalog.towns.findIndex((c) => c.key === plan?.key)];
    if (!t) return;
    strokes.ring(t.x, t.z, 1.25 * w, 0.09 * w, INK, 0.85);
    strokes.ring(t.x, t.z, 1.5 * w, 0.05 * w, INK, 0.85);
    for (let i = 0; i < 12; i++) {
      const [c, s] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)];
      strokes.line(
        [
          [t.x + c * 1.55 * w, t.z + s * 1.55 * w],
          [t.x + c * 1.8 * w, t.z + s * 1.8 * w],
        ],
        0.05 * w,
        INK,
        0.8,
      );
    }
  }
  /** From each of our dumps back to the one that fills it. */
  private roads(strokes: Strokes, w: number) {
    const { session } = this.desk;
    for (const d of session.dumps.values()) {
      const from = session.dumps.get(d.source);
      if (!from || (d.side !== session.side && !session.watching)) continue;
      const long = Math.hypot(d.x - from.x, d.z - from.z);
      const n = Math.floor(long / (0.7 * w));
      for (let i = 0; i < n; i++) {
        const at = (t: number): Spot => [from.x + (d.x - from.x) * t, from.z + (d.z - from.z) * t];
        strokes.line([at(i / n), at((i + 0.55) / n)], 0.07 * w, ROAD, 0.8);
      }
      if (n > 2)
        strokes.arrow([from.x, from.z], [(d.x + from.x) / 2, (d.z + from.z) / 2], 0.3 * w, ROAD, 0.9);
    }
  }
}
