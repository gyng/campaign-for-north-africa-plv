// What grows on the map, and loose stones. Date palms by the wells, juniper and olive on the Jebel, camel
// thorn on the plain. Seen from afar the ground itself is painted green instead.
import * as THREE from "three";
import { FLORA } from "../data/look.ts";
import type { Ground } from "./ground.ts";
import { palm, stone, thorn, tree } from "./land/flora.ts";
import { COARSE, EDGE } from "./land/frame.ts";
import { type Copy, type Level, lookFrom, Stand } from "./land/stand.ts";
import { dice, noise } from "./noise.ts";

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
  garden: number;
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
  /** The best chance that one grows in such soil, and the share of it at one spot. */
  chance(s: Soil): number;
  suits(p: Spot): number;
};
/** Plants of one shape are drawn together, so juniper and olive share theirs. */
type Sort = { levels: Level[]; patch: number; rules: Rule[] };

const { smoothstep } = THREE.MathUtils;
const FOREVER = 1e6;
const near = (shape: THREE.BufferGeometry, to: number): Level => ({ shape, from: 0, to, shadow: true });
const WHITE = "#ffffff";
const SORTS: Sort[] = [
  {
    levels: [near(palm(15, 4, 5), 23), { shape: palm(8, 2, 3), from: 23, to: FOREVER, shadow: true }],
    patch: 24,
    rules: [
      {
        tries: 76,
        size: [0.15, 0.24],
        colour: WHITE,
        chance: (s) => Math.max((s.garden - 0.1) * 1.1 * (1 - s.town * 0.6), s.town * 0.05, s.delta * 0.07),
        suits: (p) => (p.steep > 0.5 || p.way < 0.06 ? 0 : p.clump > 0.42 ? 1 : 0.12),
      },
    ],
  },
  {
    levels: [near(tree(1), 17), { shape: tree(-1), from: 17, to: 60, shadow: true }],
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
    levels: [near(thorn(), 27)],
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
    levels: [near(stone(), 24)],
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

export class Plants {
  readonly group = new THREE.Group();
  private stands: Stand[];

  constructor(ground: Ground) {
    let seed = 0;
    this.stands = SORTS.map(({ levels, patch, rules }) => {
      const copies = rules.flatMap((rule) => this.sow(ground, rule, seed++));
      return new Stand(levels, copies, patch);
    });
    this.group.add(...this.stands.map((s) => s.group));
  }

  private sow(ground: Ground, rule: Rule, seed: number) {
    const { land } = ground;
    const { nx, nz, kindA, kindB } = land.coarse;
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
        garden: land.mark(cx, cz, 2),
      });
      if (chance <= 0) continue;
      for (let k = Math.floor(tries + roll()); k > 0; k--) {
        const luck = roll();
        if (luck > chance) continue;
        const [x, z] = [cx + (roll() - 0.5) / COARSE, cz + (roll() - 0.5) / COARSE];
        const y = ground.height(x, z);
        if (y < 0.022) continue;
        const spot = {
          clump: noise(x * 1.7 + seed * 31, z * 1.7),
          steep: Math.hypot(ground.height(x + 0.05, z) - y, ground.height(x, z + 0.05) - y) / 0.05,
          way: land.wayOff(x, z),
        };
        if (luck > chance * rule.suits(spot)) continue;
        const colour = new THREE.Color(rule.colour).multiplyScalar(0.8 + roll() * 0.4);
        colour.r *= 0.92 + roll() * 0.2;
        const size = least + (most - least) * roll();
        copies.push({ x, y: y - size * 0.04, z, turn: roll() * 6.28, size, colour });
      }
    }
    return copies;
  }

  /** Runs before the places, which are seen from the same spot. */
  update(eye: THREE.Vector3) {
    lookFrom(eye);
    for (const s of this.stands) s.update();
  }
}
