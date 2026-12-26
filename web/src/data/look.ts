// Colours and sizes on the map. Panels take theirs from ui/tokens.css.
import { COLOURS, DRESS, LANDS } from "./made/look.ts";

export const NATION = {
  german: "#6d8294",
  italian: "#57a273",
  commonwealth: "#d4603f",
  japanese: "#c9a23c",
  american: "#7f9a4e",
  chinese: "#4f86b0",
  soviet: "#b8433a",
  northkorean: "#b5574a",
  northvietnamese: "#b06a3f",
  finnish: "#5b86b5",
  argentine: "#6fa3cf",
  grenadian: "#c98a3c",
  iraqi: "#a8874e",
  mujahideen: "#7a9a72",
  emu: "#8b7355",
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
  northkorean: { base: "#b58ba0", box: "#eddfe6", wood: "#5a2f45" },
  northvietnamese: { base: "#c9a070", box: "#f1e4cb", wood: "#6b3f22" },
  finnish: { base: "#a9c3dc", box: "#f1f5f8", wood: "#34567a" },
  argentine: { base: "#93bfe0", box: "#eef5fa", wood: "#33608a" },
  grenadian: { base: "#dfa65a", box: "#f7e8cb", wood: "#7a4a1a" },
  iraqi: { base: "#c8a86c", box: "#f3e8cc", wood: "#5f4a22" },
  mujahideen: { base: "#a9bf95", box: "#e9f0dd", wood: "#445a38" },
  emu: { base: "#b39a78", box: "#ece2d0", wood: "#4a3a28" },
} as const;
/** A bar in the colours of the counters of both sides, so many per cent of it in those of the first. */
export const shares = ([a, b]: readonly [Nation, Nation], percent: number) =>
  `linear-gradient(90deg, ${COUNTER[a].base} ${percent}%, ${COUNTER[b].base} 0)`;
/** Grease pencil for arrows on the map. */
export const PENCIL = { move: ["#1f4e79", "#a32a18"], attack: "#c8200f", plan: "#fff4dc" };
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
  wood: "#a5c186",
  leaf: "#4a7a40",
  rice: "#cfdfc2",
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
  northkorean: "#5f6b47",
  northvietnamese: "#56633f",
  finnish: "#6d7565",
  argentine: "#5b6244",
  grenadian: "#5f6b45",
  iraqi: "#b9a06b",
  mujahideen: "#7d7a62",
  emu: "#5b4a3a",
};
export const UNIFORM: Record<Nation, string> = {
  german: "#a39c72",
  italian: "#a5a68a",
  commonwealth: "#d0ab70",
  japanese: "#a8955c",
  american: "#8b8a5c",
  chinese: "#8a93a0",
  soviet: "#9a8f66",
  northkorean: "#a3925f",
  northvietnamese: "#7c8452",
  finnish: "#e4e7e2",
  argentine: "#6e7650",
  grenadian: "#747a50",
  iraqi: "#85805a",
  mujahideen: "#a3937a",
  emu: "#5b4a3a",
};
export const CAMO = {
  slate: "#5d6a66",
  silver: "#94a496",
  green: "#5f6b41",
  sand: "#c4a26c",
  earth: "#6a5236",
  stripe: "#c9a94e",
};
type Clothes = {
  paint?: Partial<Record<Nation, string>>;
  uniform?: Partial<Record<Nation, string>>;
  camo?: Partial<typeof CAMO>;
};
/** What a country changes in the colours above. `later` holds from a day on. */
export type Dress = Clothes & {
  later?: Clothes & { from: string };
  /** Peoples whose flag had another form by then. */
  flags?: Record<string, string>;
  /** Flags that changed while the war went on, the first change first. */
  dated?: { from: string; flags: Record<string, string> }[];
};
export const FLAGS: Record<string, string> = {};
const wear = ({ paint, uniform, camo }: Clothes) => {
  Object.assign(PAINT, paint);
  Object.assign(UNIFORM, uniform);
  Object.assign(CAMO, camo);
};
let first: Clothes = {};
let worn = false;
/** Colours for the country of the war. Out of the desert there is no sand paint, but mud. */
export function dress(look: string, key: string) {
  // Field grey, and battledress.
  if (look !== "desert")
    wear({
      paint: { commonwealth: "#6b7048" },
      uniform: { commonwealth: "#a8945f", german: "#6f776a" },
      camo: { slate: "#3f4632", silver: "#5a4e38", sand: "#8d7350" },
    });
  wear(DRESS[key] ?? {});
  Object.assign(FLAGS, DRESS[key]?.flags);
  first = { paint: { ...PAINT }, uniform: { ...UNIFORM }, camo: { ...CAMO } };
}
/** The flags of a war on a day of it. */
export const flagsOn = (key: string, day: string): Record<string, string> =>
  Object.assign(
    {},
    DRESS[key]?.flags,
    ...(DRESS[key]?.dated ?? []).filter((d) => day >= d.from).map((d) => d.flags),
  );
/** Coats and flags that a day of the war changes. */
export function season(key: string, day: string) {
  if (DRESS[key]?.dated) Object.assign(FLAGS, flagsOn(key, day));
  const later = DRESS[key]?.later;
  const now = !!later && day >= later.from;
  if (now !== worn) wear(now ? later : first);
  worn = now;
}
/** Shells in flight, their marks on the ground, and wrecks. */
export const SHOT = {
  tracer: ["#8dff9a", "#ff8a52"],
  bullet: "#ffe2a0",
  shell: "#2a2622",
  scorch: "#3a2c1e",
} as const;
export const SIDE = ["#36444f", "#b5472f"];
let swapped = false;
/** The first side is blue and the second red, unless the country says that the counters of the second are blue. */
export function tell(key: string) {
  const swap = COLOURS[key]?.blue === 1;
  if (swap !== swapped) for (const pair of [SIDE, PENCIL.move]) pair.reverse();
  swapped = swap;
  globalThis.document?.documentElement?.classList.toggle("swapped", swap);
}

/** The colour of a side, out of a pair where the blue one comes first. */
export const sided = <T>(pair: readonly T[], side: number) => pair[swapped ? 1 - side : side];

/** What a country looks like, and which sounds fit there. A theatre says which it is. */
export type Look =
  | "desert"
  | "jungle"
  | "polder"
  | "river"
  | "steppe"
  | "island"
  | "ridges"
  | "maple"
  | "monsoon"
  | "taiga"
  | "peat"
  | "volcano"
  | "ash"
  | "bocage"
  | "gravel"
  | "upland"
  | "rhineland"
  | "wheatbelt"
  | "stony"
  | "aegean"
  | "hindukush";

/** Soils and plants on the ground. The first of a pair is the paler. */
type Soils = Record<
  | "plainA"
  | "plainB"
  | "stonyA"
  | "stonyB"
  | "hillA"
  | "hillB"
  | "duneA"
  | "duneB"
  | "saltA"
  | "saltB"
  | "fieldA"
  | "fieldB"
  | "fieldC"
  | "rockA"
  | "rockB"
  | "beachA"
  | "scrubA"
  | "greenA"
  | "roadA"
  | "trackA"
  | "streetA",
  string
>;
/** Plants and buildings. White parts of a building take one of the walls. */
type Flora = Record<"palm" | "palmDry" | "trunk" | "juniper" | "olive" | "thorn" | "stone", string>;
type Town = Record<"roof" | "tile" | "shade" | "mole" | "green" | "iron", string> & { walls: string[] };

/** What only a wet country has: woods, wet and dry fields, rivers, marshes. */
export type Green = {
  colours: {
    /** Crowns in the light, two kinds, and the dark between them. Jungle first, then other woods. */
    jungleA: string;
    jungleB: string;
    woodA: string;
    woodB: string;
    gloom: string;
    /** Planted trees in rows, or groves, and the soil under them. */
    groveA: string;
    groveB: string;
    /** Rice: young, ripe, and under water. Then the banks between the fields. */
    riceA: string;
    riceB: string;
    riceC: string;
    bund: string;
    /** The fourth crop, or ploughed land, and what runs between fields: a ditch, a hedge or a balk. */
    ploughed: string;
    ditch: string;
    /** A river at its banks and in the middle, and the banks themselves. */
    riverA: string;
    riverB: string;
    bank: string;
    brook: string;
  };
  /** How high the plains and the hills stand beside those of the desert. */
  lie: [plain: number, hills: number];
  /** How steep ground has to be before the rock shows. */
  rock: number;
  /** The share of rough ground and of mountains that is under trees. */
  wooded: [rough: number, mountain: number];
  /** The share of woods that is conifers. */
  firs: number;
  /** Fewer trees than usual in a wood, below 1, where nearly all of the land is one. */
  thick?: number;
  /** How much bamboo grows in the hills and round the villages. */
  bamboo: number;
  /** The share of open ground that is fields, and how much of a rice field is under water, and how much is ripe. */
  tilled: number;
  flooded: number;
  ripe: number;
  /** Crops by the chance of a field: up to the first number the first one, and so on. */
  crops: [number, number, number];
  /**
   * The pattern of fields: hexes that it covers before it repeats, blocks along that, fields in a block each way,
   * how far blocks are turned, and how much their edges bend.
   */
  plots: { wide: number; blocks: number; across: number; along: number; turned: number; bent: number };
  /** Half the width of what runs between fields, in hexes. */
  edges: number;
  /** The same on the sim's ground of the kind `delta`, where hedges with trees on banks stand between the fields. */
  hedges?: number;
  /**
   * Trees in rows, or in groves without any order, and the share of open ground that has them. Where they stand in
   * rows, as rubber does, the sim's woods are plantations too.
   */
  groves: { rows: boolean; share: number };
  /** How wide the rivers are, beside those of the others. */
  broad: number;
  /** Square hexes that drain into a brook before it shows. Nothing for no brooks. */
  spring: number;
  /** Trees along this share of the roads. */
  avenues: number;
  /** A desert with rivers in it: bare hills, dry wadis, drifts of sand, and palms on the watered land. */
  arid?: boolean;
  /** Dry beds are rivers of grey boulders, as on the Falkland Islands, and have no water. */
  runs?: boolean;
  /** Farms on this share of the open hexes. */
  farms: number;
  /** Snow lies only above this height, in hexes, until spring: a warm country with high mountains. */
  snowline?: number;
  /** The days of the year in which that snow begins to go and is gone, if not in April. */
  thaw?: [from: number, to: number];
  /** The days in which it falls again, where a war sees more than one winter, and the height above which it never goes. */
  falls?: [from: number, to: number];
  firn?: number;
  /** The share of the usual palms by the sea and in the towns. */
  palms?: number;
  /** The days of the year in which the trees come into leaf, in a war that begins in winter. Until then twigs are bare. */
  leaves?: [from: number, to: number];
  /** Whether leaves turn and snow falls when the date says so. */
  seasons: boolean;
};
export type Country = {
  land: Soils;
  flora: Flora;
  town: Town;
  water: Record<"shallow" | "deep" | "foam", string>;
  /** Colours on the small map, in the order of the sim's terrain. */
  ground: readonly string[];
  /** Light that the ground throws back. */
  bounce: string;
  green?: Green;
};

export const COUNTRY = LANDS as Record<Look, Country>;
/** Theatres that sound and are built like one land, and have soils and water of their own. */
const OWN: Record<string, string> = { island: "strait" };
export const landOf = ({ key, look }: { key: string; look: Look }): Country =>
  LANDS[OWN[key]] ?? COUNTRY[look];
/** Whether a country is a desert, with rivers or without. */
export const isDesert = (look: Look) => look === "desert" || look === "gravel";
/** Whether a storm there is hard frost, and not sand. */
export const frosty = (look: Look) => !!COUNTRY[look].green?.seasons || look === "hindukush";
/** Snow, leaves that have turned, stubble, and twigs in winter. */
export const SEASON = { snow: "#e8eef2", turned: "#d9a03c", stubble: "#c9b27a", bare: "#75695a" } as const;
export const SKY = {
  0: { sun: "#ffe9c4", power: 3.1, fill: "#bcd3dc", haze: "#d9cba4" },
  1: { sun: "#fff0c0", power: 3.7, fill: "#d8d0ae", haze: "#ecd59a" },
  2: { sun: "#f0b878", power: 2.2, fill: "#c79c68", haze: "#c89a5e" },
  3: { sun: "#cfd8dc", power: 1.9, fill: "#93a8b4", haze: "#a9b2ad" },
} as const;
/** Hard frost in Russia, which is where other countries have a sandstorm: a pale sun and blue shade. */
export const FROST = { sun: "#f3e9dc", power: 2.7, fill: "#a9c4e4", haze: "#c9d6e2" } as const;
