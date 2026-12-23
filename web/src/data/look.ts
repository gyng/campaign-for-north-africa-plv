// Colours and sizes on the map. Panels take theirs from ui/tokens.css.
export const NATION = {
  german: "#6d8294",
  italian: "#57a273",
  commonwealth: "#d4603f",
  japanese: "#c9a23c",
  american: "#7f9a4e",
  chinese: "#4f86b0",
  soviet: "#b8433a",
} as const;
/** Those with a look, tools and counters of their own. */
export type Nation = keyof typeof NATION;
/** Label, box and painted block of the counters. */
export const COUNTER = {
  german: { base: "#8fa3b2", box: "#dbe3e6", wood: "#435463" },
  italian: { base: "#93b98c", box: "#e0ebd3", wood: "#3d6342" },
  commonwealth: { base: "#dd8c68", box: "#f6dfc9", wood: "#86402a" },
  japanese: { base: "#d8b75c", box: "#f5ebc8", wood: "#75581c" },
  american: { base: "#9db06a", box: "#e8edd2", wood: "#4a5a28" },
  chinese: { base: "#83aac8", box: "#dce8f0", wood: "#2f4f69" },
  soviet: { base: "#cf6f5e", box: "#f3d9d0", wood: "#6e2720" },
} as const;
/** Grease pencil for arrows on the map. */
export const PENCIL = { move: ["#1f4e79", "#a32a18"], attack: "#c8200f", plan: "#fff4dc" } as const;
/** Inks of the paper map, after the War Office sheets of 1938 to 1943. */
export const PRINT = {
  page: "#f7e6bc",
  black: "#26211c",
  brown: "#9a5a30",
  road: "#b5321f",
  water: "#2a6f8f",
  grid: "#5f3f78",
  sea: "#c2d3cd",
  coast: "#4f9fb4",
  hills: "#ecbd78",
  sand: "#dcae8c",
  marsh: "#a9bf94",
} as const;
/** The lamp over the paper map. */
export const BRIGHT = 1.3;
/** Vehicle paint, before the light tint of the side. The patterns are in render/crowd.ts. */
export const PAINT: Record<Nation, string> = {
  german: "#757f86",
  italian: "#c9ab72",
  commonwealth: "#d0b27c",
  japanese: "#8a7d4e",
  american: "#6b6f45",
  chinese: "#6f7f74",
  soviet: "#5d6b45",
};
export const UNIFORM: Record<Nation, string> = {
  german: "#a39c72",
  italian: "#a5a68a",
  commonwealth: "#d0ab70",
  japanese: "#a8955c",
  american: "#8b8a5c",
  chinese: "#8a93a0",
  soviet: "#9a8f66",
};
export const CAMO = {
  slate: "#5d6a66",
  silver: "#94a496",
  green: "#5f6b41",
  sand: "#c4a26c",
  earth: "#6a5236",
  stripe: "#c9a94e",
};
/** Coats and cloth of 1944 in north-west Europe, where they are not those of the desert. */
const WEST: Record<"paint" | "cloth", Partial<Record<Nation, string>>> = {
  paint: { german: "#a3966a", commonwealth: "#686a48", american: "#62643f" },
  cloth: { german: "#7d8473", commonwealth: "#8c7650", american: "#80795a" },
};
/** Colours for the country of the war. Out of the desert there is no sand paint, but mud. */
export function dress(look: string) {
  if (look === "desert") return;
  Object.assign(PAINT, { commonwealth: "#6b7048" });
  // Field grey, and battledress.
  Object.assign(UNIFORM, { commonwealth: "#a8945f", german: "#6f776a" });
  Object.assign(CAMO, { slate: "#3f4632", silver: "#5a4e38", sand: "#8d7350" });
  if (look !== "polder") return;
  Object.assign(PAINT, WEST.paint);
  Object.assign(UNIFORM, WEST.cloth);
}
/** Shells in flight, their marks on the ground, and wrecks. */
export const SHOT = {
  tracer: ["#8dff9a", "#ff8a52"],
  bullet: "#ffe2a0",
  shell: "#2a2622",
  scorch: "#3a2c1e",
} as const;
export const SIDE = ["#36444f", "#b5472f"] as const;

/** Ground colours of the small map, in the order of the sim's terrain. */
export const GROUND = [
  "#3a7f93",
  "#dcbd84",
  "#c4a677",
  "#ab9058",
  "#84894f",
  "#e6b768",
  "#d5cfb6",
  "#7d9a52",
  "#97714a",
  "#c0a56e",
  "#4f6f3a",
  "#6d7c45",
  "#8fa25c",
  "#4b8396",
] as const;
/** Soils and plants on the ground. The first of a pair is the paler. */
export const LAND = {
  plainA: "#dfc391",
  plainB: "#c9a36a",
  stonyA: "#c8ab7e",
  stonyB: "#a88a64",
  hillA: "#8f8a4c",
  hillB: "#877345",
  duneA: "#efc885",
  duneB: "#d49a50",
  saltA: "#ece4d0",
  saltB: "#b9a684",
  fieldA: "#80924e",
  fieldB: "#a8a552",
  fieldC: "#566f40",
  rockA: "#cdb088",
  rockB: "#7d5d40",
  beachA: "#efdcb0",
  scrubA: "#6b6a3c",
  greenA: "#506a31",
  roadA: "#5a5046",
  trackA: "#7a5633",
  streetA: "#e3cda2",
} as const;

/** Plants and buildings. White parts of a building take one of the walls. */
export const FLORA = {
  palm: "#7d9a4a",
  palmDry: "#a08a52",
  trunk: "#7a5f43",
  juniper: "#566b39",
  olive: "#8d9866",
  thorn: "#a49a62",
  stone: "#a68c69",
} as const;
export const TOWN = {
  walls: ["#fbf3e2", "#f3e6cb", "#ecdab6", "#fffaf0"],
  roof: "#d9c49a",
  tile: "#b8694a",
  shade: "#5c4f42",
  mole: "#cdbd9c",
  green: "#6d9a80",
  iron: "#4d4a44",
} as const;

export const WATER = { shallow: "#5fb8b0", deep: "#1c5068", foam: "#f4f0dd" } as const;
export const SKY = {
  0: { sun: "#ffe9c4", power: 3.1, fill: "#bcd3dc", haze: "#d9cba4" },
  1: { sun: "#fff0c0", power: 3.7, fill: "#d8d0ae", haze: "#ecd59a" },
  2: { sun: "#f0b878", power: 2.2, fill: "#c79c68", haze: "#c89a5e" },
  3: { sun: "#cfd8dc", power: 1.9, fill: "#93a8b4", haze: "#a9b2ad" },
} as const;
