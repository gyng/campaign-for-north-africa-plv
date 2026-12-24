// The printed map: its roads, wadis, frontier and signs, and the margin with the title, the key and the scale.
// After the War Office sheets of the desert, such as G.S.G.S. 2871 (1:2,000,000) and 4386 (1:250,000).
import * as THREE from "three";
import { BRIGHT, PRINT } from "../../data/look.ts";
import type { Catalog } from "../../sim/core.ts";
import type { Grid } from "../../sim/hex.ts";
import type { Ground } from "../ground.ts";
import type { Point } from "../land/frame.ts";
import { type Face, type Glyphs, TOWN, WELL } from "./glyphs.ts";
import { type Ink, Letters } from "./letters.ts";
import { joined, Lines, type Pen } from "./lines.ts";

/** Hexes of paper beyond the map: west and east, north, south. */
const [SIDE, TOP, FOOT] = [5.5, 6.5, 11];
/** The ground itself goes on this far beyond the map. */
const RIM = 1.5;
/** The frame, outwards from the map: a thin line, the ladder of degrees, a thick line. */
const [LADDER, OUTER] = [0.95, 1.25];
const [BLACK, GRID, BLUE] = [0, 1, 2];
const INKS: Ink[] = [
  { ink: PRINT.black, strong: 0.95, halo: PRINT.page, soft: 0 },
  { ink: PRINT.grid, strong: 0.42, halo: PRINT.page, soft: 0 },
  { ink: PRINT.water, strong: 1, halo: PRINT.page, soft: 0.6 },
];
const PENS = {
  road: { colour: PRINT.road, wide: 0.075, least: 2.6, stroke: "road" },
  track: { colour: PRINT.road, wide: 0.03, least: 1.25, stroke: "track" },
  rail: { colour: PRINT.black, wide: 0.13, least: 6, stroke: "rail" },
  brook: { colour: PRINT.water, wide: 0.022, least: 0.9, strong: 0.5 },
  sign: { colour: PRINT.leaf, wide: 0.05, least: 0.8 },
  bridge: { colour: PRINT.black, wide: 0.022, least: 1.1 },
  wadi: { colour: PRINT.water, wide: 0.02, least: 0.9, stroke: "dash", strong: 0.6 },
  scarp: { colour: PRINT.brown, wide: 0.36, least: 6.5, stroke: "scarp", strong: 0.75 },
  frontier: { colour: PRINT.black, wide: 0.05, least: 2, stroke: "frontier", strong: 0.75 },
  state: { colour: PRINT.black, wide: 0.03, least: 1.2, stroke: "dash", strong: 0.4 },
  contour: { colour: PRINT.brown, wide: 0.02, least: 1, strong: 0.8 },
  rule: { colour: PRINT.black, wide: 0.03, least: 1 },
  thick: { colour: PRINT.black, wide: 0.13, least: 1.6 },
} satisfies Record<string, Pen>;

/** The letters of the squares, as the British grid has them: 25 to a block, without an I. */
const SQUARES = "ABCDEFGHJKLMNOPQRSTUVWXYZ";
/** Kilometres in a mile, and in a square of the grid. */
export const [MILE, SQUARE] = [1.609344, 100];
/** The key, in columns. */
type Wash = "sand" | "marsh" | "hills" | "water" | "wood" | "jungle" | "rice" | "rows";
type Key = [text: string, what: keyof typeof PENS | Wash][][];
const KEY: Key = [
  [
    ["Main road", "road"],
    ["Track", "track"],
    ["Railway", "rail"],
    ["Frontier", "frontier"],
    ["Dry river bed", "wadi"],
  ],
  [
    ["Escarpment", "scarp"],
    ["Contour", "contour"],
    ["High ground", "hills"],
    ["Sand", "sand"],
    ["Salt marsh, or below the sea", "marsh"],
  ],
];

/** For a wet country, each with the kinds of ground that it is for. Without one it is on every map. */
const WET_KEY: [text: string, what: keyof typeof PENS | Wash, kinds?: number[]][] = [
  ["Main road", "road"],
  ["Track", "track"],
  ["Railway", "rail"],
  ["Frontier", "frontier"],
  ["River or lake", "water", [13]],
  ["Stream", "brook"],
  ["Contour", "contour"],
  ["High ground", "hills", [3, 4]],
  ["Escarpment", "scarp", [8]],
  ["Jungle", "jungle", [10]],
  ["Wood", "wood", [11]],
  ["Plantation", "rows"],
  ["Rice fields", "rice", [12]],
  ["Marsh", "marsh", [6]],
  ["Sand", "sand", [5]],
];
const WASH: Record<Wash, string> = {
  sand: PRINT.sand,
  marsh: PRINT.marsh,
  hills: PRINT.hills,
  water: PRINT.coast,
  wood: PRINT.wood,
  jungle: PRINT.wood,
  rice: PRINT.rice,
  rows: PRINT.page,
};
/** A map less wide than this, in hexes, has less in its margin, and the bars of its scale are at most so long. */
const [NARROW, LONGEST] = [100, 24];
/** Rows of the key that there is room for. */
const ROWS = 7;

/** Everything that the sheet writes, so that the letters can be made first. */
export function wording({ sheet }: Catalog): [Face, string][] {
  const small = `${[...KEY.flat(), ...WET_KEY].map(([t]) => t)}${sheet.notes}Kilometres kilometres Miles Purple squares are wide. Good Fair Poor`;
  const heads = `${sheet.title}${sheet.under}${sheet.corners}${sheet.scale}REFERENCE RELIABILITY`;
  return [["roman", `${small}${heads}0123456789:,°${SQUARES}${TOWN}${WELL}`]];
}

export class Sheet {
  readonly group = new THREE.Group();
  private lines: Lines;
  private letters: Letters;
  private width: number;
  private depth: number;

  constructor(glyphs: Glyphs, ground: Ground, grid: Grid, catalog: Catalog) {
    // The rows of hexes begin half a hex before the first middle.
    [this.width, this.depth] = [ground.width, ground.depth];
    const [w, d] = [this.width, this.depth];
    const height = (x: number, z: number) =>
      Math.min(x, z, w - 1 - x, d - 1 - z) < -RIM ? 0 : Math.max(ground.height(x, z), 0);
    this.lines = new Lines(height);
    this.letters = new Letters(glyphs, height, INKS);
    this.land(ground);
    for (const b of catalog.borders) this.lines.draw(b.points, PENS[b.kind]);
    for (const t of catalog.towns) {
      const [x, z] = grid.centre(t.hex);
      this.letters.sign(TOWN, x, z, 0.12 + t.size * 0.05, 4 + t.size * 1.5, BLACK);
      if (t.oasis) this.letters.sign(WELL, x + 0.4, z, 0.22, 7, BLUE);
    }
    this.squares(catalog);
    this.frame(catalog);
    this.foot(catalog, this.key(ground, catalog));
    this.group.add(this.card(), this.lines.finish(), this.letters.finish());
  }

  /** What stands on the land: water first, then ways, so that roads cross over wadis. */
  private land({ land, ways }: Ground) {
    const bed = land.look === "desert" ? PENS.wadi : PENS.brook;
    for (const { points, size } of land.beds)
      if (points.length > 6 && Math.max(...size) > 0.16)
        for (const part of land.look === "desert" ? [points] : this.inside(points))
          this.lines.draw(part, bed);
    for (const points of land.scarps) {
      // The ticks point down the slope.
      const [[ax, az], [bx, bz]] = [points[(points.length / 2) | 0], points[((points.length / 2) | 0) + 1]];
      const long = Math.hypot(bx - ax, bz - az) || 1;
      const [nx, nz] = [(-(bz - az) / long) * 0.6, ((bx - ax) / long) * 0.6];
      const falls = land.smooth.at(ax + nx, az + nz) < land.smooth.at(ax - nx, az - nz);
      this.lines.draw(falls ? points : points.toReversed(), PENS.scarp);
    }
    for (const kind of ["track", "rail", "road"] as const) {
      const parts = ways.lines.filter((l) => l.kind === kind && !l.yard).map((l) => l.points);
      for (const line of joined(parts)) this.lines.draw(line, PENS[kind]);
    }
    // A bridge is a stroke on each side of the way, bent out at its ends.
    for (const { x, z, turn, long } of land.bridges)
      for (const side of [-1, 1]) {
        const [cos, sin, half] = [Math.cos(turn), -Math.sin(turn), long / 2];
        const at = (u: number, v: number): Point => [
          x + cos * u - sin * v * side,
          z + sin * u + cos * v * side,
        ];
        const strokes = [at(-half - 0.05, 0.15), at(-half, 0.09), at(half, 0.09), at(half + 0.05, 0.15)];
        this.lines.draw(strokes, PENS.bridge);
      }
  }

  /** A pale letter in the corner of each square of the grid. */
  private squares({ sheet }: Catalog) {
    const wide = SQUARE / sheet.km;
    for (let j = 0; (j + 0.4) * wide < this.depth; j++)
      for (let i = 0; (i + 0.2) * wide < this.width; i++) {
        const letter = SQUARES[(j % 5) * 5 + (i % 5)];
        this.letters.line(letter, i * wide + 0.35, j * wide + 0.75, 0.55, {
          face: "roman",
          ink: GRID,
          huge: 70,
        });
      }
  }

  private box(out: number, pen: Pen) {
    const [l, t, r, b] = [-0.5 - out, -0.5 - out, this.width - 0.5 + out, this.depth - 0.5 + out];
    const half = pen.wide / 2;
    this.ruled([l - half, t], [r + half, t], pen);
    this.ruled([l - half, b], [r + half, b], pen);
    this.ruled([l, t], [l, b], pen);
    this.ruled([r, t], [r, b], pen);
  }
  /** A straight line in short steps, so that it lies on the ground. */
  private ruled([ax, az]: Point, [bx, bz]: Point, pen: Pen) {
    const n = Math.max(Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5), 1);
    const at = (i: number): Point => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
    this.lines.draw(
      Array.from({ length: n + 1 }, (_, i) => at(i)),
      pen,
    );
  }

  /** The lines around the map, with a ladder of quarter degrees and the figures of the whole ones. */
  private frame({ sheet }: Catalog) {
    const { width: w, depth: d } = this;
    this.box(0, PENS.rule);
    this.box(LADDER - 0.12, PENS.rule);
    this.box(LADDER + 0.02, PENS.rule);
    this.box(OUTER, PENS.thick);
    const bar: Pen = { ...PENS.rule, wide: 0.14, least: 1.5 };
    const rung = LADDER - 0.05;
    for (const [from, one, end, flat] of [
      [sheet.west, sheet.lon, w, true],
      [-sheet.north, sheet.lat, d, false],
    ] as const) {
      const place = (v: number) => (v - from) * one;
      for (let q = Math.ceil(from * 4); place(q / 4) < end - 0.5; q++) {
        const v = place(q / 4);
        const next = Math.min(place((q + 1) / 4), end - 0.5);
        for (const side of [-0.5 - rung, (flat ? d : w) - 0.5 + rung]) {
          if (q % 2 === 0) this.ruled(flat ? [v, side] : [side, v], flat ? [next, side] : [side, next], bar);
          if (q % 4) continue;
          const [x, z] = flat ? [v, side < 0 ? -0.93 : d - 0.07] : [side < 0 ? -0.92 : w - 0.08, v];
          this.letters.line(`${Math.abs(q / 4)}°`, x, z, 0.38, { face: "roman", ink: BLACK }, 0.5);
        }
      }
    }
    const top = -0.5 - OUTER;
    const roman = { face: "roman", ink: BLACK } as const;
    this.letters.line(sheet.title, w / 2, top - 2.75, 1.5, { ...roman, gap: 0.14 }, 0.5);
    this.letters.line(sheet.under, w / 2, top - 1.05, 0.55, { ...roman, gap: 0.12 }, 0.5);
    this.letters.line(sheet.corners[0], -0.5 - OUTER, top - 0.8, 0.6, { ...roman, gap: 0.06 });
    this.letters.line(sheet.corners[1], w - 0.5 + OUTER, top - 0.8, 0.6, { ...roman, gap: 0.06 }, 1);
  }

  /** Below the map: the key, the scale, and how far the sheet can be trusted. */
  private foot({ sheet }: Catalog, key: Key) {
    const { width: w, depth: d } = this;
    const top = d - 0.5 + OUTER;
    const roman = { face: "roman", ink: BLACK } as const;
    const plain = { face: "roman", ink: BLACK, gap: 0.03 } as const;
    this.letters.line("REFERENCE", 9, top + 1.4, 0.6, { ...roman, gap: 0.1 }, 0.5);
    key.forEach((rows, i) =>
      rows.forEach(([text, what], j) => {
        const [x, z] = [0.5 + i * 11, top + 2.8 + j * (rows.length > 5 ? 1 : 1.15)];
        this.letters.line(text, x + 3.6, z, 0.48, plain);
        if (what in PENS) this.ruled([x, z], [x + 2.6, z], PENS[what as keyof typeof PENS]);
        else {
          this.ruled([x, z], [x + 2.6, z], { colour: WASH[what as Wash], wide: 0.75, least: 1 });
          this.signs(what as Wash, x, z);
          for (const s of [-0.375, 0.375]) this.ruled([x, z + s], [x + 2.6, z + s], PENS.rule);
        }
      }),
    );
    this.scale(sheet.scale, w / 2, top + 1.5, sheet.km);

    const lines = [...sheet.notes, `Purple squares are ${SQUARE} kilometres wide.`];
    lines.forEach((t, i) => this.letters.line(t, w - 0.5 + OUTER, top + 1.4 + i * 1.05, 0.48, plain, 1));
    // There is no room for more under a narrow map.
    if (w < NARROW) return;
    // Three patches: good along the coast, fair behind it, and poor in the desert.
    const [x, z] = [w - 38, top + 2.2];
    this.letters.line("RELIABILITY", x + 5.5, top + 1.2, 0.42, { ...roman, gap: 0.08 }, 0.5);
    ["A", "B", "C"].forEach((mark, i) => {
      const y = z + i * 1.5;
      this.ruled([x, y], [x + 11, y], PENS.rule);
      this.letters.line(mark, x + 5.5, y + 0.75, 0.6, roman, 0.5);
      this.letters.line(["Good", "Fair", "Poor"][i], x + 11.5, y + 0.75, 0.44, plain);
    });
    this.ruled([x, z + 4.5], [x + 11, z + 4.5], PENS.rule);
    for (const e of [x, x + 11]) this.ruled([e, z], [e, z + 4.5], PENS.rule);
  }
  /** The stretches of a line that are on the map, because the ground goes on under the margin. */
  private inside(points: Point[]) {
    const parts: Point[][] = [[]];
    for (const p of points) {
      const on = p[0] > -0.5 && p[1] > -0.5 && p[0] < this.width - 0.5 && p[1] < this.depth - 0.5;
      if (on) parts[parts.length - 1].push(p);
      else if (parts[parts.length - 1].length) parts.push([]);
    }
    return parts.filter((p) => p.length > 1);
  }

  /** Only what is on this map. */
  private key({ land, ways }: Ground, { borders }: Catalog): Key {
    if (land.look === "desert") return KEY;
    const { green } = land.country;
    const missing = new Set<string>();
    for (const kind of ["road", "track", "rail"])
      if (!ways.lines.some((l) => l.kind === kind)) missing.add(kind);
    if (!borders.some((b) => b.kind === "frontier")) missing.add("frontier");
    if (!land.beds.length) missing.add("brook");
    missing.add(green?.groves.rows ? "wood" : "rows");
    const all = WET_KEY.filter(
      ([, what, kinds]) => !missing.has(what) && (!kinds || kinds.some((k) => land.kinds.has(k))),
    ).map(([text, what]): Key[number][number] => [text, what]);
    return [all.slice(0, ROWS), all.slice(ROWS, ROWS * 2)];
  }
  /** The small signs in a box of the key, as the map has them. */
  private signs(what: Wash, x: number, z: number) {
    const tree = (cx: number, cz: number) => {
      const ring = Array.from({ length: 9 }, (_, i): Point => {
        const turn = (i / 8) * Math.PI * 2;
        return [cx + Math.sin(turn) * 0.13, cz - 0.05 - Math.cos(turn) * 0.13];
      });
      this.lines.draw(ring, PENS.sign);
      this.ruled([cx, cz + 0.08], [cx, cz + 0.22], PENS.sign);
    };
    if (what === "wood")
      for (const [u, v] of [
        [0.5, 0.05],
        [1.4, -0.08],
        [2.2, 0.1],
      ])
        tree(x + u, z + v);
    if (what === "jungle") for (let i = 0; i < 6; i++) tree(x + 0.25 + i * 0.42, z + (i % 2 ? -0.1 : 0.1));
    if (what === "rows")
      for (let i = 0; i < 24; i++) {
        const [cx, cz] = [x + 0.2 + (i % 8) * 0.31, z - 0.22 + Math.floor(i / 8) * 0.22];
        this.ruled([cx, cz], [cx + 0.09, cz], { ...PENS.sign, wide: 0.09 });
      }
    if (what === "rice")
      for (let i = 0; i < 12; i++) {
        const [cx, cz] = [
          x + 0.15 + (i % 4) * 0.62 + (Math.floor(i / 4) % 2) * 0.28,
          z - 0.2 + Math.floor(i / 4) * 0.2,
        ];
        this.ruled([cx, cz], [cx + 0.26, cz], { ...PENS.brook, wide: 0.04 });
      }
  }

  /** Two bars, for miles and for kilometres, true to the map. */
  private scale(name: string, x: number, z: number, km: number) {
    const roman = { face: "roman", ink: BLACK } as const;
    const plain = { face: "roman", ink: BLACK, gap: 0.03 } as const;
    this.letters.line(name, x, z, 0.6, { ...roman, gap: 0.06 }, 0.5);
    for (const [unit, one, most, down] of [
      ["Miles", MILE / km, 20, 2.4],
      ["Kilometres", 1 / km, 40, 4.8],
    ] as [string, number, number, number][]) {
      let step = most;
      while (step * one * 5 > LONGEST) step /= 2;
      const long = step * one;
      const from = x - long * 2.5;
      const y = z + down;
      for (const e of [-0.13, 0.13]) this.ruled([from, y + e], [from + long * 5, y + e], PENS.rule);
      for (let i = 0; i <= 5; i++) {
        this.letters.line(`${i * step}`, from + i * long, y - 0.62, 0.44, plain, 0.5);
        this.ruled([from + i * long, y - 0.13], [from + i * long, y + 0.13], PENS.rule);
        if (i % 2 === 0 && i < 5)
          this.ruled([from + i * long, y], [from + (i + 1) * long, y], { ...PENS.rule, wide: 0.26 });
      }
      this.letters.line(unit, from + long * 5 + 0.9, y, 0.48, plain);
    }
  }

  /** The paper beyond the map. */
  private card() {
    const { width: w, depth: d } = this;
    const shape = new THREE.PlaneGeometry(w + SIDE * 2, d + TOP + FOOT);
    const card = new THREE.Mesh(
      shape,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(PRINT.page).multiplyScalar(BRIGHT),
        roughness: 0.96,
      }),
    );
    card.rotation.x = -Math.PI / 2;
    card.position.set(w / 2 - 0.5, -0.03, d / 2 - 0.5 + (FOOT - TOP) / 2);
    card.receiveShadow = true;
    card.renderOrder = -4;
    return card;
  }
  /** Over the land the pen presses harder, because the ground shows through. */
  update(paper: boolean) {
    this.lines.update(paper ? 0 : 1);
    this.letters.update(0, !paper);
  }
}
