// Rivers are rows of hexes in the sim. Here they become winding lines with a width, that run into the sea, keep
// to one side of a road that follows them, and get a bridge where a way crosses.
import type { Core } from "../../sim/core.ts";
import type { Grid } from "../../sim/hex.ts";
import { rough } from "../noise.ts";
import { COARSE, EDGE, Field, type Frame, type Point, round } from "./frame.ts";
import type { Bed } from "./water.ts";
import { around, type WayKind, type Ways } from "./ways.ts";

const [SEA, RIVER] = [0, 13];
/** Only here: a hex of open fresh water. */
export const LAKE = 14;
/** Points for each hex in the picture of the water. */
export const WATERS = 20;
/** What that picture holds: hexes from the bank, from the first, in the water, to the second. */
export const BANK = [-0.3, 0.9] as const;
/** Half the width of a river, in hexes, at its spring and where it is widest. */
const WIDE = [0.07, 0.17];
/** A river is at its widest after this many hexes. */
const GROWN = 22;
/** Half the width of a brook, small and big. */
const BROOK = [0.012, 0.03];
/** How far a river is moved out of the way of a road beside it, and of a town. */
const [ASIDE, ROUND_TOWN] = [0.34, 0.46];
/** A river hex with this many wet neighbours is a lake. */
const OPEN = 5;
/** Half the width of a deck, and what it is above the banks. */
const [DECK, RISE] = [0.075, 0.014];

/** Where a river is as wide as a lake. */
function broads(grid: Grid, terrain: Uint8Array) {
  const wide = new Set<number>();
  const wet = (h: number) => h >= 0 && terrain[h] === RIVER;
  terrain.forEach((_, h) => {
    if (!wet(h)) return;
    const beside = around(grid, h);
    if (beside.filter(wet).length >= OPEN) for (const n of [h, ...beside]) if (wet(n)) wide.add(n);
  });
  return wide;
}

/** Hexes of sea with land all round are a lake, unless there are more than this. */
const POND = 400;
/** How soft the shore of a lake is drawn, and what all hexes add up to at that softness. */
const [MELT, WHOLE] = [2.2, 1.649];
/** The terrain with every closed piece of sea as fresh water, and with every wide river mouth as sea. */
export function fresh(grid: Grid, terrain: Uint8Array) {
  const out = terrain.slice();
  const seen = new Uint8Array(terrain.length);
  for (let h = 0; h < out.length; h++) {
    if (terrain[h] !== SEA || seen[h]) continue;
    const all = [h];
    seen[h] = 1;
    let closed = true;
    for (const at of all)
      for (const n of around(grid, at)) {
        if (n < 0) closed = false;
        else if (terrain[n] === SEA && !seen[n]) seen[n] = all.push(n) && 1;
      }
    if (closed && all.length < POND) for (const at of all) out[at] = LAKE;
  }
  // The rules let units over an estuary, so it is a river there. It looks like the sea that it opens on.
  const open = [...broads(grid, terrain)];
  const salt = open.filter((h) =>
    around(grid, h).some((n) => n >= 0 && terrain[n] === SEA && out[n] === SEA),
  );
  const joined = new Set(salt);
  for (const at of salt)
    for (const n of around(grid, at))
      if (open.includes(n) && !joined.has(n)) {
        joined.add(n);
        salt.push(n);
      }
  for (const h of joined) out[h] = SEA;
  return out;
}

/** `size` is half the width of a river at each point. */
export type Rivers = { lines: Bed[]; lakes: Point[] };
export type Bridge = { kind: WayKind; x: number; z: number; turn: number; long: number; y: number };

export function rivers(core: Core, grid: Grid, terrain: Uint8Array, broad: number): Rivers {
  const ways = (["road", "track", "rail"] as const).map((l) => core.layer(l));
  const beside = Array.from({ length: terrain.length }, (_, h) => around(grid, h));
  const wet = (h: number) => h >= 0 && terrain[h] === RIVER;
  const wide = broads(grid, terrain);
  terrain.forEach((_, h) => terrain[h] === LAKE && wide.add(h));
  const left = new Set<number>();
  terrain.forEach((_, h) => wet(h) && !wide.has(h) && left.add(h));
  // A town stands on dry ground, so the river has a gap there. It runs past the houses.
  const towns = new Set(core.catalog.towns.map((t) => t.hex));
  for (const h of towns) {
    const near = beside[h].flatMap((n, s) => (left.has(n) ? [s] : []));
    if (near.some((s) => near.some((o) => Math.min(Math.abs(s - o), 6 - Math.abs(s - o)) > 1))) left.add(h);
  }

  // Where the row is two hexes thick, one goes if the others round it still hold together.
  for (const h of left) {
    const near = beside[h].map((n) => left.has(n));
    const count = near.filter(Boolean).length;
    const stretches = near.filter((on, s) => on && !near[(s + 1) % 6]).length;
    if (count > 1 && stretches === 1 && !towns.has(h)) left.delete(h);
  }

  /** Steps out from some hexes, over those that are left. The last one is the furthest. */
  const flood = (from: number[]) => {
    const back = new Map(from.map((h) => [h, -1]));
    const line = [...from];
    for (const h of line)
      for (const n of beside[h])
        if (left.has(n) && !back.has(n)) {
          back.set(n, h);
          line.push(n);
        }
    const way: number[] = [];
    for (let h = line[line.length - 1]; h >= 0; h = back.get(h) as number) way.push(h);
    return { all: line, way };
  };
  const paths: { path: number[]; branch: boolean; island: boolean }[] = [];
  const free = new Set(left);
  while (free.size) {
    const [first] = free;
    const { all, way } = flood([first]);
    const { way: main } = flood([way[0]]);
    for (const h of all) free.delete(h);
    paths.push({ path: main, branch: false, island: false });
    const drawn = new Set(main);
    // What runs into it, the longest first.
    for (;;) {
      const { way: arm } = flood([...drawn]);
      if (arm.length < 2) break;
      const [tip, last] = arm;
      const on = beside[tip].find((n) => drawn.has(n) && n !== last && !beside[last]?.includes(n));
      for (const h of arm) drawn.add(h);
      // A single hex that leads nowhere is only a bulge. One that joins again goes round an island.
      if (arm.length > 2 || on !== undefined)
        paths.push({ path: on === undefined ? arm : [on, ...arm], branch: true, island: on !== undefined });
    }
  }

  // Two arms that met in the middle are not joined yet.
  const linked = new Set(
    paths.flatMap(({ path }) =>
      path.slice(1).map((h, i) => `${Math.min(h, path[i])},${Math.max(h, path[i])}`),
    ),
  );
  for (const h of left)
    for (const n of beside[h]) {
      if (n < h || !left.has(n) || linked.has(`${h},${n}`)) continue;
      if (!beside[h].some((m) => left.has(m) && beside[n].includes(m)))
        paths.push({ path: [h, n], branch: true, island: true });
    }

  const water = (h: number) => h >= 0 && (terrain[h] === SEA || wide.has(h));
  /** Where each hex has its river, so that others join it there. */
  const at = new Map<number, Point>();
  const lines = paths.map(({ path, branch, island }) => {
    // Out into the sea or a lake at the end that has one, or off the map.
    const mouths = [path[0], path[path.length - 1]].map((h): Point | undefined => {
      const n = beside[h].find(water);
      if (n !== undefined) return grid.centre(n);
      const [x, z] = grid.centre(h);
      const [c, r] = [h % grid.cols, Math.floor(h / grid.cols)];
      if (!r || r === grid.rows - 1) return [x, r ? z + 2 : -2];
      if (!c || c === grid.cols - 1) return [c ? x + 2 : -2, z];
    });
    // Downstream is where the sea is, or where it joins another.
    const ends = [path[0], path[path.length - 1]].map((h) => beside[h].some(water));
    if (!branch && mouths[0] !== undefined && (mouths[1] === undefined || (ends[0] && !ends[1]))) {
      path = path.toReversed();
      mouths.reverse();
    }
    const side = sides(grid, path, beside, ways);
    const spots = path.map((h, i): Point => {
      const [x, z] = grid.centre(h);
      const [ax, az] = grid.centre(path[Math.max(i - 1, 0)]);
      const [bx, bz] = grid.centre(path[Math.min(i + 1, path.length - 1)]);
      const long = Math.hypot(bx - ax, bz - az) || 1;
      const joins = (branch && i === path.length - 1) || (island && !i);
      const there = joins && at.get(h);
      if (there) return there;
      const way = ways.some((w) => w[h]);
      const town = towns.has(h);
      const far = joins ? 0 : town ? (side[i] || 1) * ROUND_TOWN : (side[i] ?? 0) * ASIDE;
      // It winds where nothing is in its way.
      const loose = way || joins || town ? 0 : 0.8;
      const [wx, wz] = [rough(x * 0.9, z * 0.9, 3) - 0.5, rough(x * 0.9 + 50, z * 0.9, 3) - 0.5];
      return [x + (-(bz - az) / long) * far + wx * loose, z + ((bx - ax) / long) * far + wz * loose];
    });
    path.forEach((h, i) => at.has(h) || at.set(h, spots[i]));
    if (mouths[0] !== undefined) spots.unshift(mouths[0]);
    if (mouths[1] !== undefined) spots.push(mouths[1]);
    if (spots.length < 2) spots.push([spots[0][0] + 0.4, spots[0][1] + 0.1]);
    const points = round(spots, 3);
    const most = Math.min(path.length / GROWN, 1) * (branch ? 0.75 : 1);
    const spring = mouths[0] === undefined && !island;
    const size = points.map((_, i) => {
      const t = i / (points.length - 1);
      const full = broad * (WIDE[0] + (WIDE[1] - WIDE[0]) * most * (spring ? 0.35 + 0.65 * t : 1));
      return spring ? full * Math.min(0.35 + i / 12, 1) : full;
    });
    return { points, size };
  });
  return { lines, lakes: [...wide].map((h) => grid.centre(h)) };
}

/** Which side of the river its ways keep to at each hex, so that it can make room: 1 is the left bank. */
function sides(grid: Grid, path: number[], beside: number[][], ways: Uint8Array[]) {
  const mask = (h: number) => ways[0][h] | ways[1][h] | ways[2][h];
  const known = path.map((h, i): number | null => {
    if (!mask(h)) return 0;
    const [prev, next] = [path[i - 1] ?? h, path[i + 1] ?? h];
    const [[x, z], [ax, az], [bx, bz]] = [h, prev, next].map((n) => grid.centre(n));
    const on = beside[h].flatMap((n, s) => {
      if (!(mask(h) & (1 << s)) || n === prev || n === next || n < 0) return [];
      const [nx, nz] = grid.centre(n);
      return [Math.sign((bx - ax) * (nz - z) - (bz - az) * (nx - x))];
    });
    if (!on.length) return null;
    const all = on.reduce((sum, s) => sum + s, 0);
    // Ways that come from both sides cross here.
    return on.some((s) => s !== on[0]) ? 0 : -Math.sign(all);
  });
  const joined = (i: number) => {
    const s = beside[path[i]].indexOf(path[i + 1]);
    return s >= 0 && !!(mask(path[i]) & (1 << s));
  };
  // A way along the river keeps to the bank it came from, and changes over in the middle if it leaves by the other.
  return known.map((v, i) => {
    if (v !== null) return v;
    let [a, b] = [i, i];
    while (a > 0 && known[a] === null && joined(a - 1)) a--;
    while (b < path.length - 1 && known[b] === null && joined(b)) b++;
    const [from, to] = [known[a], known[b]];
    if (from === null && to === null) return 1;
    if (from === null || to === null) return (from ?? to) || 1;
    return from + ((to - from) * (i - a)) / Math.max(b - a, 1);
  });
}

/** Which way rivers run, east and then south, on the coarse grid. Lakes are still. */
export function currents(frame: Frame, { lines }: Rivers) {
  const field = new Field(frame, COARSE, new Float32Array(0));
  const { nx, nz } = field;
  const sum = new Float32Array(nx * nz * 2);
  for (const { points, size } of lines)
    for (let i = 1; i < points.length; i++) {
      const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
      const long = Math.hypot(bx - ax, bz - az) || 1;
      const reach = size[i] + 0.4;
      // Long pieces count for more, or the way would jump where short ones meet.
      field.along(points[i - 1], points[i], reach, (at, off) => {
        const w = (1 - off / reach) ** 2 * long;
        sum[at * 2] += ((bx - ax) / long) * w;
        sum[at * 2 + 1] += ((bz - az) / long) * w;
      });
    }
  for (let at = 0; at < sum.length; at += 2) {
    const long = Math.hypot(sum[at], sum[at + 1]) || 1;
    sum[at] /= long;
    sum[at + 1] /= long;
  }
  return sum;
}

/** How far each point is from any water, and from rivers and lakes alone, as a picture. */
export function waters(frame: Frame, { lines, lakes }: Rivers, brooks: Bed[]) {
  const field = new Field(frame, WATERS, new Float32Array(0));
  const { nx, nz } = field;
  const data = new Uint8Array(nx * nz * 2).fill(255);
  const [low, high] = BANK;
  const put = (at: number, off: number) => {
    const v = Math.round((Math.min(Math.max(off, low), high) - low) * (255 / (high - low)));
    if (v < data[at]) data[at] = v;
  };
  const draw = (beds: Bed[], width: (size: number) => number, river: boolean, reach: number) => {
    for (const { points, size } of beds)
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [width(size[i - 1]), width(size[i])];
        field.along(points[i - 1], points[i], Math.max(a, b) + reach, (at, off, t) => {
          const d = off - a - (b - a) * t;
          put(at * 2, d);
          if (river) put(at * 2 + 1, d);
        });
      }
  };
  draw(lines, (s) => s, true, high);
  draw(brooks, (s) => BROOK[0] + (BROOK[1] - BROOK[0]) * s, false, 0.2);
  // The hexes of a lake run together, and its shore is as ragged as that of the sea.
  const melt = new Map<number, number>();
  for (const [x, z] of lakes)
    field.along([x, z], [x, z], 1.7, (at) => {
      const [px, pz] = [(at % nx) / WATERS - EDGE, Math.floor(at / nx) / WATERS - EDGE];
      const [bx, bz] = [rough(px * 0.8, pz * 0.8, 3) - 0.5, rough(px * 0.8 + 40, pz * 0.8, 3) - 0.5];
      const off = (px + bx - x) ** 2 + (pz + bz - z) ** 2;
      melt.set(at, (melt.get(at) ?? 0) + Math.exp(-MELT * off));
    });
  for (const [at, sum] of melt) {
    const d = (0.5 - sum / WHOLE) * 1.1;
    put(at * 2, d);
    put(at * 2 + 1, d);
  }
  const near = (x: number, z: number, which: 0 | 1) => {
    const i = Math.min(Math.max(Math.round((x + EDGE) * WATERS), 0), nx - 1);
    const j = Math.min(Math.max(Math.round((z + EDGE) * WATERS), 0), nz - 1);
    return low + (data[(j * nx + i) * 2 + which] / 255) * (high - low);
  };
  return { data, nx, nz, near };
}

/** Where ways cross rivers. `height` gives the banks. */
export function bridges({ lines }: Ways, { lines: beds }: Rivers, height: Field): Bridge[] {
  const out: Bridge[] = [];
  // Each short piece of a river by the square it is in, or every way would have to be held against every piece.
  const squares = new Map<string, [Bed, number][]>();
  for (const bed of beds)
    for (let j = 1; j < bed.points.length; j++) {
      const key = bed.points[j].map(Math.floor).join();
      const list = squares.get(key) ?? [];
      squares.set(key, list);
      list.push([bed, j]);
    }
  const around9 = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dz) => [dx, dz]));
  for (const { kind, points, yard } of lines)
    for (let i = yard ? points.length : 1; i < points.length; i++) {
      const [px, pz] = points[i].map(Math.floor);
      for (const [dx, dz] of around9)
        for (const [bed, j] of squares.get(`${px + dx},${pz + dz}`) ?? []) {
          const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
          const [[cx, cz], [ex, ez]] = [bed.points[j - 1], bed.points[j]];
          const [ux, uz, vx, vz] = [bx - ax, bz - az, ex - cx, ez - cz];
          const turned = ux * vz - uz * vx;
          if (!turned) continue;
          const t = ((cx - ax) * vz - (cz - az) * vx) / turned;
          const s = ((cx - ax) * uz - (cz - az) * ux) / turned;
          if (t < 0 || t > 1 || s < 0 || s > 1) continue;
          const [x, z] = [ax + ux * t, az + uz * t];
          if (out.some((o) => o.kind === kind && Math.hypot(o.x - x, o.z - z) < 0.2)) continue;
          const [way, run] = [Math.hypot(ux, uz), Math.hypot(vx, vz)];
          const slant = Math.max(Math.abs(turned) / (way * run), 0.45);
          const long = (bed.size[j] * 2) / slant + 0.12;
          const [hx, hz] = [((ux / way) * long) / 2, ((uz / way) * long) / 2];
          const y = Math.max(height.at(x + hx, z + hz), height.at(x - hx, z - hz), 0.024) + RISE;
          out.push({ kind, x, z, turn: -Math.atan2(uz, ux), long, y });
        }
    }
  return out;
}

/** The height that things stand and drive on: the ground, and the decks of the bridges. */
export function decked(frame: Frame, ground: Field, all: Bridge[]) {
  if (!all.length) return ground;
  const field = new Field(frame, ground.fine, ground.data.slice());
  for (const { x, z, turn, long, y } of all) {
    const [ex, ez] = [(Math.cos(turn) * long) / 2, (-Math.sin(turn) * long) / 2];
    field.along([x - ex, z - ez], [x + ex, z + ez], DECK + 0.03, (at) => {
      field.data[at] = Math.max(field.data[at], y);
    });
  }
  return field;
}
