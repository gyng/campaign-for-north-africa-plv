// The map of the front as a newspaper draws it: lines only, the sea ruled, and the enemy's ground hatched.
// The coast, the rivers and the ways are those of the land itself, as on the printed map.
import type { Point } from "../render/land/frame.ts";
import type { WayKind } from "../render/land/ways.ts";
import { joined } from "../render/print/lines.ts";
import { nearest } from "../data/words.ts";
import type { Session } from "../sim/session.ts";

/** Hexes across. Pixels across, twice what the page shows. */
const [SPAN, WIDE] = [30, 900];
const INK = "#1c1813";
/** The shore is evened out over this far each way, in hexes: a paper draws no small coves. */
const COVE = 0.75;
/** But land that reaches this far from the water is drawn, so islands and spits stay. */
const CORE = 0.15;
/** A river with less than this to each side is one line, in dots. */
const THIN = 3;
/** How far the edge of the enemy's ground is evened out, in hexes, and the points of it for each hex. */
const [EVEN, FINE] = [1.6, 4];

export type Chart = {
  land: {
    /** Hexes to the shore, below zero at sea. */
    coarse: { shore: { at(x: number, z: number): number } };
    /** Hexes to the bank of a river or a lake, below zero in the water. */
    bank(x: number, z: number): number;
    /** Each from its source down, with half its width at every point. */
    rivers: { lines: { points: Point[]; size: number[] }[]; lakes: Point[] };
  };
  ways: { lines: { kind: WayKind; points: Point[]; yard?: true }[] };
};

export function newsmap(
  canvas: HTMLCanvasElement,
  session: Session,
  { land, ways }: Chart,
  at: { x: number; z: number },
  tall: number,
  /** What the paper calls a town. */
  called: (name: string) => string,
) {
  const high = Math.round(WIDE * tall);
  [canvas.width, canvas.height] = [WIDE, high];
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { territory, catalog } = session;
  const { grid } = territory;
  territory.look();
  const k = WIDE / SPAN;
  // It stays on the map.
  const fit = (v: number, half: number, all: number) =>
    all < half * 2 ? all / 2 : Math.min(Math.max(v, half), all - half);
  const left = fit(at.x, SPAN / 2, catalog.cols) - SPAN / 2;
  const top = fit(at.z, high / k / 2, catalog.rows * catalog.row) - high / k / 2;
  const enemy = 1 - Math.min(session.side, 1);
  // The share of the enemy's hexes around each point: half of it is the front, without the corners of the hexes.
  const [nx, nz] = [SPAN * FINE + 2, Math.ceil((high / k) * FINE) + 2];
  const share = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const [x, z] = [left + i / FINE, top + j / FINE];
      let [sum, all] = [0, 0];
      for (let r = Math.ceil((z - EVEN) / grid.row); r <= (z + EVEN) / grid.row; r++)
        for (let c = Math.floor(x - EVEN) - 1; c <= x + EVEN; c++) {
          const h = grid.hex(c, r);
          // The sea is nobody's, and a headland is no less held for it.
          if (h < 0 || !territory.terrain[h]) continue;
          const [hx, hz] = grid.centre(h);
          const weight = Math.max(1 - ((hx - x) ** 2 + (hz - z) ** 2) / EVEN ** 2, 0) ** 2;
          all += weight;
          if (territory.side[h] === enemy) sum += weight;
        }
      share[j * nx + i] = all ? sum / all : 0;
    }
  const coast = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const { shore } = land.coarse;
      const [x, z] = [left + i / FINE, top + j / FINE];
      let sum = 0;
      for (let n = 0; n < 25; n++)
        sum += shore.at(x + ((n % 5) / 2 - 1) * COVE, z + (Math.floor(n / 5) / 2 - 1) * COVE);
      coast[j * nx + i] = Math.max(sum / 25, shore.at(x, z) - CORE);
    }
  /** Between the four points around a dot. */
  const of = (field: Float32Array, x: number, y: number) => {
    const [u, v] = [(x / k) * FINE, (y / k) * FINE];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b, n] = [u - i, v - j, j * nx + i];
    const over = field[n] * (1 - a) + field[n + 1] * a;
    return over * (1 - b) + (field[n + nx] * (1 - a) + field[n + nx + 1] * a) * b;
  };
  const image = pen.createImageData(WIDE, high);
  const dry = new Uint8Array(WIDE * high);
  for (let y = 0; y < high; y++)
    for (let x = 0; x < WIDE; x++) {
      const i = y * WIDE + x;
      dry[i] = of(coast, x, y) > 0 && land.bank(left + x / k, top + y / k) > 0 ? 1 : 0;
      const hatch = dry[i] && (x + y) % 15 < 3 && of(share, x, y) > 0.5;
      const shore = (y > 0 && dry[i] !== dry[i - WIDE]) || (x > 0 && dry[i] !== dry[i - 1]);
      const ruled = !dry[i] && y % 9 < 1.5;
      if (hatch || ruled || shore) image.data.set([28, 24, 19, shore ? 255 : hatch ? 150 : 120], i * 4);
      // The line is a few dots thick.
      if (shore)
        for (const n of [i - 1, i - WIDE, i - WIDE - 1]) if (n >= 0) image.data.set([28, 24, 19, 255], n * 4);
    }
  pen.putImageData(image, 0, 0);
  pen.strokeStyle = INK;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  const line = (kind: WayKind, wide: number, dash: number[]) => {
    pen.lineWidth = wide;
    pen.setLineDash(dash);
    pen.beginPath();
    for (const points of joined(ways.lines.filter((l) => l.kind === kind && !l.yard).map((l) => l.points)))
      points.forEach(([x, z], i) => {
        const to = [(x - left) * k, (z - top) * k] as const;
        if (i) pen.lineTo(...to);
        else pen.moveTo(...to);
      });
    pen.stroke();
  };
  // The line ends at the shore of the sea or of a lake, whose hexes the rivers run into the middle of.
  const open = ([x, z]: Point) =>
    land.coarse.shore.at(x, z) < 0 || land.rivers.lakes.some(([a, b]) => Math.hypot(a - x, b - z) < 0.5);
  pen.lineWidth = 3;
  pen.beginPath();
  for (const { points, size } of land.rivers.lines)
    for (let i = 1; i < points.length; i++) {
      if (Math.min(size[i - 1], size[i]) * k > THIN || open(points[i])) continue;
      pen.moveTo((points[i - 1][0] - left) * k, (points[i - 1][1] - top) * k);
      pen.lineTo((points[i][0] - left) * k, (points[i][1] - top) * k);
    }
  pen.stroke();
  line("road", 4, []);
  line("rail", 7, [3, 9]);
  pen.setLineDash([]);
  pen.font = '600 25px "Jost Variable", Jost, "Yu Mincho", "Songti TC", "MingLiU", sans-serif';
  const main = nearest(session, at).name;
  // The town in the news gets its name first, then the large ones. A name with no room is left out.
  const [ax, ay] = [(at.x - left) * k, (at.z - top) * k];
  // No name runs into the ring round the news.
  const full: [l: number, t: number, r: number, b: number][] = [[ax - 49, ay - 49, ax + 49, ay + 49]];
  const towns = catalog.towns
    .map((t, i) => ({ ...t, x: session.towns[i].x, z: session.towns[i].z }))
    .sort((a, b) => Number(b.name === main) - Number(a.name === main) || b.size - a.size);
  for (const { name, x, z } of towns) {
    const [px, py] = [(x - left) * k, (z - top) * k];
    if (px < 20 || px > WIDE - 20 || py < 14 || py > high - 20) continue;
    const big = name === main;
    pen.beginPath();
    pen.arc(px, py, big ? 11 : 7, 0, 7);
    pen.fillStyle = INK;
    pen.fill();
    const text = big ? called(name).toUpperCase() : called(name);
    const wide = pen.measureText(text).width;
    const off = big ? 54 : 16;
    // At the upper edge the name goes a little lower.
    const foot = Math.max(py - 8, 26);
    const spot = [px + off, px - off - wide].find(
      (l) =>
        l > 4 &&
        l + wide < WIDE - 4 &&
        !full.some(([a, b, c, d]) => l < c && l + wide > a && foot - 22 < d && foot + 10 > b),
    );
    if (spot === undefined) continue;
    full.push([spot, foot - 22, spot + wide, foot + 10]);
    pen.lineWidth = 9;
    pen.strokeStyle = "#e0d5b8";
    pen.strokeText(text, spot, foot);
    pen.fillText(text, spot, foot);
  }
  // An arrow to the news.
  pen.beginPath();
  pen.arc(ax, ay, 46, 0, 7);
  pen.lineWidth = 6;
  pen.strokeStyle = INK;
  pen.stroke();
}
