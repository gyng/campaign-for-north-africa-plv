// What can be painted over the map, and its key. `sim/paint.ts` works out the colours of the hexes.
export type Layer = "plan" | "held" | "ground" | "going" | "fed";
export const HELD = ["#2377c4", "#c8361c"] as const;
/** Ground that a side took in the last week. */
export const TAKEN = ["#5cc9f5", "#ffc04d"] as const;
/** In the order of the sim's terrain. Stronger than the ground itself, to tell the kinds apart. */
export const KINDS = [
  "#3a7f93",
  "#ead2a0",
  "#c9a56a",
  "#a5663a",
  "#5f6f35",
  "#f2a531",
  "#c3d3e2",
  "#58ad45",
  "#5f3226",
  "#7f8f9c",
  "#1f6b3c",
  "#7a8a2f",
  "#9cc76a",
  "#2f6fa8",
] as const;
export const GOING = ["#5f9a4c", "#d9b23c", "#d97a2b", "#a3271a"] as const;
export const FED = ["#c46a2a", "#ffcf5c"] as const;

export const LAYERS: Record<
  Layer,
  { name: string; about: string; key: readonly (readonly [string, string])[] }
> = {
  plan: {
    name: "Battle plan",
    about:
      "What your staff draws on the map: the front, trenches, attacks, the road supplies come up, and the objective.",
    key: [
      ["#1f4e79", "Axis"],
      ["#a32a18", "Commonwealth"],
      ["#a86a12", "Supply road"],
      ["#2a2018", "Objective"],
    ],
  },
  held: {
    name: "Who holds what",
    about:
      "Each side's ground, from its towns, dumps and units, and what changed hands in the last seven days. Only the enemies you know of count.",
    key: [
      [HELD[0], "Axis"],
      [HELD[1], "Commonwealth"],
      [TAKEN[0], "Taken by the Axis"],
      [TAKEN[1], "Taken by the Commonwealth"],
    ],
  },
  ground: {
    name: "Terrain",
    about: "The kind of ground, which slows units and helps defenders.",
    key: [
      [KINDS[1], "Desert"],
      [KINDS[2], "Gravel"],
      [KINDS[3], "Rough"],
      [KINDS[4], "Mountain"],
      [KINDS[5], "Sand"],
      [KINDS[6], "Salt marsh"],
      [KINDS[7], "Delta"],
      [KINDS[8], "Cliff"],
      [KINDS[9], "Wadi"],
    ],
  },
  going: {
    name: "Going for vehicles",
    about: "What it costs to drive there. Roads and tracks are easy.",
    key: [
      [GOING[0], "Road"],
      [GOING[1], "Open"],
      [GOING[2], "Slow"],
      [GOING[3], "No way"],
    ],
  },
  fed: {
    name: "Supply reach",
    about: "Where your dumps can feed a unit. The paler it is, the nearer the dump.",
    key: [
      [FED[1], "Near a dump"],
      [FED[0], "At the edge"],
    ],
  },
};
export const ORDER = Object.keys(LAYERS) as Layer[];
