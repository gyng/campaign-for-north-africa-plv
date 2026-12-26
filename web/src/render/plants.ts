// What grows on the map, and loose stones. Date palms by the wells, juniper and olive on the Jebel, camel
// thorn on the plain. In a wet country there are woods, plantations and trees along the roads. Seen from afar the
// ground itself is painted green instead.
import * as THREE from "three";
import { type Country, type Green, SEASON } from "../data/look.ts";
import type { Ground } from "./ground.ts";
import { ROWS_TURNED } from "./land/bake.ts";
import {
  bamboo,
  canopy,
  fir,
  giant,
  leafy,
  mangrove,
  oilPalm,
  palm,
  planted,
  stone,
  thorn,
  tree,
} from "./land/flora.ts";
import { COARSE, EDGE } from "./land/frame.ts";
import { type Copy, type Habit, type Level, type Lush, lookFrom, Stand } from "./land/stand.ts";
import { ROW, STANDS } from "./land/surface.ts";
import { magnify } from "./magnify.ts";
import { dice, noise } from "./noise.ts";

/** The share that is drawn, how much sooner they get simpler, and how much bigger they are. */
const LUSH = { all: [1, 1, 1], fewer: [0.65, 1.35, 1.1], few: [0.35, 1.9, 1.25] } as const;

/** What the ground is like round a spot, each 0 to 1. */
type Soil = {
  rough: number;
  mountain: number;
  sand: number;
  marsh: number;
  delta: number;
  gravel: number;
  rain: number;
  cliff: number;
  /** In the bed of a wadi, in a town, and in the gardens of an oasis. */
  bed: number;
  town: number;
  /** In a wet country this is all ground under trees. */
  garden: number;
  jungle: number;
  wood: number;
  paddy: number;
  /** Hexes to the sea. */
  shore: number;
};
/** The spot itself. */
type Spot = {
  /** Plants stand in groups. High where they do. */
  clump: number;
  /** Rise over run. */
  steep: number;
  /** Hexes to the nearest way. */
  way: number;
};
type Rule = {
  /** How many are tried in a square hex. */
  tries: number;
  size: [least: number, most: number];
  colour: string;
  /** Each has a colour between that and this one. */
  other?: string;
  /** The best chance that one grows in such soil, and the share of it at one spot. */
  chance(s: Soil): number;
  suits(p: Spot): number;
  /** Moves to the edge of a field, where a country has hedges. */
  hedge?: true;
};
/** Plants of one shape are drawn together, so juniper and olive share theirs. */
type Sort = { levels: Level[]; patch: number; rules: Rule[]; turns?: string };
/** Points for each hex in the picture of where units stand, and how much room one needs. */
const TRODDEN = 4;
const ROOM = 0.55;
/** Seconds between looks at where units are. */
const LOOK = 0.15;

const { smoothstep } = THREE.MathUtils;
const FOREVER = 1e6;
const near = (shape: THREE.BufferGeometry, to: number): Level => ({ shape, from: 0, to, shadow: true });
const WHITE = "#ffffff";
const desert = ({ flora: FLORA, green }: Country): Sort[] => [
  {
    levels: [
      near(palm(15, 4, 5, FLORA), 17),
      { shape: palm(8, 2, 3, FLORA), from: 17, to: FOREVER, shadow: true },
    ],
    patch: 24,
    rules: [
      {
        tries: 76,
        size: [0.15, 0.24],
        colour: WHITE,
        chance: (s) =>
          Math.max(
            (s.garden - 0.1) * 1.1 * (1 - s.town * 0.6),
            s.town * 0.05,
            s.delta * (green ? 0.42 : 0.07),
          ),
        suits: (p) => (p.steep > 0.5 || p.way < 0.06 ? 0 : p.clump > 0.42 ? 1 : 0.12),
      },
    ],
  },
  {
    levels: [near(tree(1, FLORA), 17), { shape: tree(-1, FLORA), from: 17, to: 60, shadow: true }],
    patch: 8,
    rules: [
      {
        tries: 64,
        size: [0.055, 0.1],
        colour: FLORA.juniper,
        chance: (s) => (s.town > 0.2 ? 0 : s.rain * (s.rough * 0.5 + s.mountain * 0.9)),
        suits: (p) => (p.steep > 1 || p.way < 0.08 ? 0 : smoothstep(p.clump, 0.25, 0.6)),
      },
      {
        tries: 35,
        size: [0.06, 0.09],
        colour: FLORA.olive,
        chance: (s) =>
          s.town > 0.5
            ? 0
            : s.rain * (s.rough * 0.25 + s.mountain * 0.15 + s.bed * 0.5) + s.garden * 0.12 + s.delta * 0.04,
        suits: (p) => (p.steep > 0.6 || p.way < 0.08 ? 0 : p.clump < 0.5 ? 1 : 0.2),
      },
    ],
  },
  {
    levels: [near(thorn(FLORA), 27)],
    patch: 12,
    rules: [
      {
        tries: 25,
        size: [0.03, 0.06],
        colour: WHITE,
        chance: (s) =>
          s.town > 0.6
            ? 0
            : (1 - s.sand * 0.97) *
              (1 - s.marsh * 0.95) *
              (1 - s.delta) *
              Math.min(0.3 + s.bed * 0.6 + s.rain * 0.35, 1),
        suits: (p) => (p.way < 0.07 ? 0 : 0.2 + smoothstep(p.clump, 0.5, 0.9) * 0.8),
      },
    ],
  },
  {
    levels: [near(stone(FLORA), 24)],
    patch: 12,
    rules: [
      {
        tries: 28,
        size: [0.02, 0.05],
        colour: WHITE,
        chance: (s) =>
          s.town > 0.5
            ? 0
            : (1 - s.sand) *
              (1 - s.marsh) *
              (1 - s.delta) *
              Math.min(s.gravel * 0.3 + s.cliff * 0.5 + s.rough * 0.12, 1),
        suits: (p) => (p.way < 0.07 ? 0 : p.clump),
      },
    ],
  },
];

/** The nearest place on the edge of a field, or nothing where that is too far. */
function toHedge(edge: (x: number, z: number) => number, x: number, z: number): [number, number] | null {
  const step = 0.012;
  for (let k = 0; k < 6; k++) {
    const off = edge(x, z);
    if (off < 0.009) return [x, z];
    const [dx, dz] = [edge(x + step, z) - edge(x - step, z), edge(x, z + step) - edge(x, z - step)];
    const steep = Math.hypot(dx, dz);
    // In the middle of a wide field no side is nearer than another.
    if (steep < 1e-4) return null;
    [x, z] = [x - (dx / steep) * off, z - (dz / steep) * off];
  }
  return null;
}

/** From here on the many crowns of the jungle are simpler still. */
const AFAR = 18;
/** Near and far shapes of a tree that the painted woods take over from. */
const woods = (make: (fine: boolean) => THREE.BufferGeometry, fine = 12, to: number = STANDS[1]): Level[] => [
  near(make(true), fine),
  { shape: make(false), from: fine, to, shadow: true },
];
/** What grows in a wet country. Woods stand where the ground is painted with them. */
function wet({ flora, green }: Country): Sort[] {
  if (!green) return [];
  const { palms } = green;
  const { jungleA, jungleB, woodA, woodB } = green.colours;
  const jungly = green.groves.rows;
  const isJungle = (s: Soil) => (jungly ? s.jungle + s.rough + s.mountain > s.wood : s.jungle > s.wood);
  const under = (p: Spot) => (p.way < 0.075 ? 0 : 1);
  const open = (s: Soil) => (1 - s.garden) * (1 - s.town) * (1 - s.marsh) * (1 - s.sand) * (1 - s.paddy);
  const birch = "#e4dfd2";
  // Too windy for any tree outside the gardens of a settlement: low heath, and tussocks of grass.
  const bare = !!green.runs;
  const hedges = (s: Soil) =>
    smoothstep(s.delta, 0.4, 0.6) * (1 - s.garden) * (1 - s.town) * (1 - s.marsh) * (1 - s.sand);
  // Banks between small fields, with bushes on them and a tree here and there: oaks, ashes and elms, cut for their wood.
  const banks: Sort[] = green.hedges
    ? [
        {
          levels: [near(tree(-1, flora), 20)],
          patch: 6,
          rules: [
            {
              tries: 84,
              size: [0.028, 0.044],
              colour: woodA,
              other: woodB,
              hedge: true,
              chance: (s) => hedges(s) * 0.95,
              suits: under,
            },
          ],
        },
        {
          levels: woods((fine) => leafy(fine, 0.4, flora.trunk), 11, 44),
          patch: 8,
          rules: [
            {
              tries: 22,
              size: [0.07, 0.115],
              colour: woodA,
              other: woodB,
              hedge: true,
              chance: (s) => hedges(s) * 0.9,
              suits: (p) => (under(p) ? 0.35 + 0.65 * smoothstep(p.clump, 0.35, 0.7) : 0),
            },
          ],
          turns: SEASON.turned,
        },
      ]
    : [];
  const sorts: Sort[] = [
    ...banks,
    // One kind of undergrowth and one of reeds, everywhere.
    {
      levels: [near(tree(-1, flora), 24)],
      patch: 12,
      rules: [
        {
          tries: 20,
          size: bare ? [0.012, 0.026] : [0.03, 0.06],
          colour: flora.juniper,
          chance: (s) => open(s) * (0.25 + 0.6 * s.rough + 0.4 * s.mountain),
          suits: (p) => (under(p) ? smoothstep(p.clump, 0.35, 0.8) : 0),
        },
      ],
    },
    {
      levels: [near(thorn(flora), 24)],
      patch: 12,
      rules: [
        {
          tries: 48,
          size: [0.035, 0.07],
          colour: WHITE,
          chance: (s) =>
            s.town > 0.5
              ? 0
              : s.marsh * 0.9 + s.rough * (1 - s.garden) * 0.2 + (bare ? 0.35 * (1 - s.garden) : 0),
          suits: (p) => (under(p) ? 0.15 + smoothstep(p.clump, 0.4, 0.7) * 0.85 : 0),
        },
      ],
    },
    // Single trees on open ground.
    {
      levels: woods((fine) => leafy(fine, 0.42, flora.trunk), 13, 48),
      patch: 12,
      rules: [
        {
          tries: 9,
          size: [0.08, 0.13],
          colour: woodB,
          chance: (s) =>
            bare
              ? s.town * 0.25
              : (1 - s.garden) * (1 - s.sand) * (s.marsh * 0.25 + s.town * 0.6 + s.paddy * 0.12 + 0.16),
          suits: (p) => (under(p) ? smoothstep(p.clump, 0.3, 0.75) : 0),
        },
      ],
      turns: SEASON.turned,
    },
  ];
  if (jungly || green.wooded[1] > 0.4)
    for (const seed of [1, 2])
      sorts.push({
        levels: [
          near(canopy(true, seed, flora), 10),
          { shape: canopy(false, seed, flora), from: 10, to: AFAR, shadow: true },
          { shape: canopy(false, seed, flora, true), from: AFAR, to: STANDS[1], shadow: true },
        ],
        patch: 6,
        rules: [
          {
            tries: 10,
            size: [0.26, 0.37],
            colour: jungleA,
            other: jungleB,
            chance: (s) => (s.garden > 0.45 && isJungle(s) ? 0.9 : 0),
            // Broad as these are, they would hang over the roads.
            suits: (p) => (p.way < 0.19 ? 0 : 1),
          },
        ],
      });
  if (green.bamboo)
    sorts.push({
      levels: woods((fine) => bamboo(fine), 13),
      patch: 6,
      rules: [
        {
          tries: 14,
          size: [0.17, 0.26],
          colour: "#8fa65a",
          other: "#b3ad62",
          // Where a wood ends, on slopes, and behind houses.
          chance: (s) =>
            green.bamboo *
            Math.min(s.town * 0.8 + s.garden * (0.35 + s.rough + s.mountain) + s.rough * 0.3, 1) *
            (1 - s.marsh),
          suits: (p) => (p.way < 0.1 ? 0 : smoothstep(p.clump, 0.58, 0.72)),
        },
      ],
    });
  if (jungly) {
    sorts.push(
      // Swamps by the sea.
      {
        levels: woods((fine) => mangrove(fine, flora), 11),
        patch: 6,
        rules: [
          {
            tries: 46,
            size: [0.13, 0.2],
            colour: "#46643a",
            other: "#6f8246",
            chance: (s) => (s.shore < 5 && s.town < 0.3 ? smoothstep(s.marsh, 0.25, 0.7) * 0.9 : 0),
            suits: (p) => (under(p) ? 0.35 + 0.65 * smoothstep(p.clump, 0.25, 0.5) : 0),
          },
        ],
      },
      // Wild palms, whose heads come up between the trees.
      {
        levels: woods((fine) => palm(fine ? 9 : 6, fine ? 2 : 1, 3, flora), 11, 26),
        patch: 6,
        rules: [
          {
            tries: 7,
            size: [0.21, 0.28],
            colour: "#b9cfa6",
            chance: (s) => (s.garden > 0.45 && isJungle(s) ? 0.7 : 0),
            suits: (p) => (under(p) ? smoothstep(p.clump, 0.35, 0.65) : 0),
          },
        ],
      },
      {
        levels: woods((fine) => giant(fine, flora), 13, 44),
        patch: 12,
        rules: [
          {
            tries: 5,
            size: [0.24, 0.34],
            colour: jungleB,
            chance: (s) => (s.garden > 0.6 && isJungle(s) ? 0.55 : 0),
            suits: (p) => (p.way < 0.17 ? 0 : 1),
          },
        ],
      },
      {
        levels: [
          near(palm(11, 2, 4, flora), 15),
          { shape: palm(8, 1, 3, flora), from: 15, to: 60, shadow: true },
        ],
        patch: 16,
        rules: [
          {
            tries: 36,
            size: [0.12, 0.19],
            colour: WHITE,
            chance: (s) =>
              s.garden > 0.5
                ? 0
                : (palms ?? 1) *
                  Math.max(s.shore < 1.3 ? 0.5 : 0, s.town * 0.35, s.delta * 0.25, s.marsh * 0.3, 0.03),
            suits: (p) => (under(p) ? (p.clump > 0.42 ? 1 : 0.15) : 0),
          },
        ],
      },
    );
  }
  // Other woods: firs, and trees with leaves.
  const share = green.firs;
  const trees = 64 * (green.thick ?? 1);
  sorts.push({
    levels: woods((fine) => leafy(fine, share > 0.5 ? 0.27 : 0.4, share > 0.5 ? birch : flora.trunk)),
    patch: 6,
    rules: [
      {
        tries: trees,
        size: share > 0.5 ? [0.14, 0.2] : [0.13, 0.18],
        colour: woodB,
        chance: (s) => (s.garden > 0.4 && !isJungle(s) ? 1 - share * 0.8 : 0),
        suits: under,
      },
    ],
    turns: SEASON.turned,
  });
  if (share)
    sorts.push({
      levels: woods((fine) => fir(fine, flora)),
      patch: 6,
      rules: [
        {
          tries: trees,
          size: [0.14, 0.22],
          colour: woodA,
          chance: (s) => (s.garden > 0.4 && !isJungle(s) ? 0.2 + share * 0.8 : 0),
          suits: under,
        },
      ],
    });
  return sorts;
}

export class Plants {
  readonly group = new THREE.Group();
  private stands: Stand[];
  private lush: Lush = { value: new THREE.Vector3(1, 1, 1) };
  private trodden: THREE.DataTexture | null = null;
  private wait = 0;

  constructor(ground: Ground) {
    const { country } = ground.land;
    const { green } = country;
    let seed = 0;
    if (green) {
      const [w, h] = [ground.width, ground.depth].map((v) => Math.ceil((v + EDGE * 2) * TRODDEN));
      this.trodden = new THREE.DataTexture(new Uint8Array(w * h), w, h, THREE.RedFormat);
      this.trodden.magFilter = this.trodden.minFilter = THREE.LinearFilter;
      this.trodden.unpackAlignment = 1;
      this.trodden.needsUpdate = true;
    }
    const habit = (turned: string | null): Habit | undefined =>
      green
        ? {
            season: ground.uniforms.season,
            thin: ground.uniforms.thin,
            trodden: { value: this.trodden },
            fine: TRODDEN,
            edge: EDGE,
            turned: green.leaves ? turned && SEASON.bare : green.seasons ? turned : null,
            snow: SEASON.snow,
          }
        : undefined;
    this.stands = (green && !green.arid ? wet(country) : desert(country)).map(
      ({ levels, patch, rules, turns }) => {
        const copies = rules.flatMap((rule) => this.sow(ground, rule, seed++));
        return new Stand(levels, copies, patch, habit(turns ?? null), this.lush);
      },
    );
    if (green) {
      const { groveA, woodB } = green.colours;
      if (green.groves.rows) {
        const [rubber, oil] = this.rows(ground, groveA);
        const [rubberTree, oilTree] = [planted, oilPalm].map((make) =>
          woods((f) => make(f, country.flora), 11),
        );
        this.stands.push(
          new Stand(rubberTree, rubber, 6, habit(null), this.lush),
          new Stand(oilTree, oil, 6, habit(null), this.lush),
        );
      }
      if (green.avenues) {
        const poplar = woods((f) => leafy(f, 0.2, country.flora.trunk), 14, 60);
        this.stands.push(
          new Stand(poplar, this.avenues(ground, green, woodB), 16, habit(SEASON.turned), this.lush),
        );
      }
    }
    this.group.add(...this.stands.map((s) => s.group));
  }

  private one(ground: Ground, x: number, z: number, size: number, colour: string, roll: () => number): Copy {
    const dye = new THREE.Color(colour).multiplyScalar(0.8 + roll() * 0.4);
    return { x, y: ground.height(x, z) - size * 0.04, z, turn: roll() * 6.28, size, colour: dye };
  }
  /** A plantation. The painted ground has a dot under each of these trees. */
  private rows(ground: Ground, colour: string): [rubber: Copy[], oil: Copy[]] {
    const { land } = ground;
    const roll = dice(77);
    const [rubber, oil]: Copy[][] = [[], []];
    const [cos, sin] = [Math.cos(ROWS_TURNED) * ROW, Math.sin(ROWS_TURNED) * ROW];
    const far = Math.ceil((ground.width + ground.depth) / ROW);
    for (let j = -far; j < far; j++) {
      // Only as much of each row as is between the west and the east of the map.
      const first = Math.floor(((j + 0.5) * sin) / cos);
      for (let i = first; i < first + ground.width / cos + 1; i++) {
        const [x, z] = [(i + 0.5) * cos - (j + 0.5) * sin, (i + 0.5) * sin + (j + 0.5) * cos];
        if (x < 0 || z < 0 || x > ground.width - 1 || z > ground.depth - 1) continue;
        if (land.mark(x, z, 2) > -0.5 || land.wayOff(x, z) < 0.085 || land.bank(x, z, true) < 0.05) continue;
        if (roll() < 0.04 || ground.height(x, z) < 0.022) continue;
        // Most estates grow rubber, and a few oil palms.
        if (noise(x * 0.16 + 40, z * 0.16) > 0.68)
          oil.push(this.one(ground, x, z, 0.095 + roll() * 0.015, "#a9bd8c", roll));
        else rubber.push(this.one(ground, x, z, 0.09 + roll() * 0.03, colour, roll));
      }
    }
    return [rubber, oil];
  }
  /** Trees on both sides of some of the roads. */
  private avenues(ground: Ground, { avenues }: Green, colour: string) {
    const { land } = ground;
    const roll = dice(41);
    const copies: Copy[] = [];
    for (const { kind, points } of ground.ways.lines) {
      const lined = roll() < avenues;
      if (kind === "rail" || !lined) continue;
      let left = 0;
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
        const long = Math.hypot(bx - ax, bz - az) || 1;
        for (; left < long; left += 0.085)
          for (const side of [-0.1, 0.1]) {
            const [ux, uz] = [(bx - ax) / long, (bz - az) / long];
            const [x, z] = [ax + ux * left - uz * side, az + uz * left + ux * side];
            if (land.wayOff(x, z) < 0.075 || land.bank(x, z) < 0.05 || land.mark(x, z, 1) > 0.4) continue;
            if (ground.height(x, z) < 0.022 || roll() < 0.12) continue;
            copies.push(this.one(ground, x, z, 0.13 + roll() * 0.04, colour, roll));
          }
        left -= long;
      }
    }
    return copies;
  }

  private sow(ground: Ground, rule: Rule, seed: number) {
    const { land } = ground;
    const { nx, nz, kindA, kindB, kindC } = land.coarse;
    const roll = dice(seed * 7919 + 13);
    const copies: Copy[] = [];
    const [least, most] = rule.size;
    const tries = rule.tries / (COARSE * COARSE);
    for (let i = 0; i < nx * nz; i++) {
      const [cx, cz] = [(i % nx) / COARSE - EDGE, Math.floor(i / nx) / COARSE - EDGE];
      if (land.coarse.shore.data[i] <= 0 || cx < -0.3 || cz < -0.3) continue;
      if (cx > ground.width - 0.7 || cz > ground.depth - 0.7) continue;
      const at = i * 4;
      const chance = rule.chance({
        rough: kindA[at],
        mountain: kindA[at + 1],
        sand: kindA[at + 2],
        marsh: kindA[at + 3],
        delta: kindB[at],
        gravel: kindB[at + 1],
        cliff: kindB[at + 2],
        rain: kindB[at + 3],
        bed: land.mark(cx, cz, 0),
        town: land.mark(cx, cz, 1),
        garden: Math.max(land.mark(cx, cz, 2), 0),
        jungle: kindC?.[at] ?? 0,
        wood: kindC?.[at + 1] ?? 0,
        paddy: kindC?.[at + 2] ?? 0,
        shore: land.coarse.shore.data[i],
      });
      if (chance <= 0) continue;
      for (let k = Math.floor(tries + roll()); k > 0; k--) {
        const luck = roll();
        if (luck > chance) continue;
        let [x, z] = [cx + (roll() - 0.5) / COARSE, cz + (roll() - 0.5) / COARSE];
        if (rule.hedge) {
          const found = ground.edge && toHedge(ground.edge, x, z);
          if (!found) continue;
          [x, z] = found;
        }
        const y = ground.height(x, z);
        if (y < 0.022 || (kindC && (land.bank(x, z, true) < 0.03 || land.mark(x, z, 2) < -0.3))) continue;
        const spot = {
          clump: noise(x * 1.7 + seed * 31, z * 1.7),
          steep: Math.hypot(ground.height(x + 0.05, z) - y, ground.height(x, z + 0.05) - y) / 0.05,
          way: land.wayOff(x, z),
        };
        if (luck > chance * rule.suits(spot)) continue;
        const colour = new THREE.Color(rule.colour);
        if (rule.other) colour.lerp(new THREE.Color(rule.other), roll() * roll() * 1.1);
        colour.multiplyScalar(0.8 + roll() * 0.4);
        colour.r *= 0.92 + roll() * 0.2;
        const size = least + (most - least) * roll();
        copies.push({ x, y: y - size * 0.04, z, turn: roll() * 6.28, size, colour });
      }
    }
    return copies;
  }

  /** Marks where units are, so that the trees there make room for them. */
  private tread(units: Iterable<{ x: number; z: number }>, far: number) {
    const { trodden } = this;
    if (!trodden) return;
    const { data, width, height } = trodden.image;
    if (!data) return;
    data.fill(0);
    const room = ROOM * magnify(far) * TRODDEN;
    for (const { x, z } of units) {
      const [u, v] = [(x + EDGE) * TRODDEN, (z + EDGE) * TRODDEN];
      for (let j = Math.max(Math.floor(v - room), 0); j <= Math.min(v + room + 1, height - 1); j++)
        for (let i = Math.max(Math.floor(u - room), 0); i <= Math.min(u + room + 1, width - 1); i++) {
          const near = Math.min(Math.max(room + 0.5 - Math.hypot(i - u, j - v), 0), 1) * 255;
          data[j * width + i] = Math.max(data[j * width + i], near);
        }
    }
    trodden.needsUpdate = true;
  }

  /** Runs before the places, which are seen from the same spot. */
  update(eye: THREE.Vector3, units: Iterable<{ x: number; z: number }>, far: number, dt: number) {
    this.wait -= dt;
    // Beyond that there are no trees to make room.
    if (this.wait < 0 && far < STANDS[1] * 1.6) {
      this.wait = LOOK;
      this.tread(units, far);
    }
    this.look(eye);
  }
  /** Fewer of them for a slower machine. Nothing is planted again, so it may change at any time. */
  grow(trees: keyof typeof LUSH) {
    this.lush.value.fromArray([...LUSH[trees]]);
  }
  /** Picks the plants to draw for a lens that stands here. */
  look(eye: THREE.Vector3) {
    lookFrom(eye);
    for (const s of this.stands) s.update();
  }
}
