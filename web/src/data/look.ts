// Colours and sizes on the map. Panels take theirs from ui/tokens.css.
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
} as const;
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
export function dress(look: string, key = "") {
  if (look === "desert") return;
  Object.assign(PAINT, { commonwealth: "#6b7048" });
  // Field grey, and battledress.
  Object.assign(UNIFORM, { commonwealth: "#a8945f", german: "#6f776a" });
  Object.assign(CAMO, { slate: "#3f4632", silver: "#5a4e38", sand: "#8d7350" });
  // Jungle green, dyed in India, for men and lorries.
  if (key === "burma") {
    Object.assign(PAINT, { commonwealth: "#59623f" });
    Object.assign(UNIFORM, { commonwealth: "#69734a" });
  }
  // Dark green on both sides of the frontier, long before the war, and wool that was brown here and olive there.
  if (look === "maple") {
    Object.assign(PAINT, { commonwealth: "#5a6a48", american: "#64683f" });
    Object.assign(UNIFORM, { commonwealth: "#97805a", american: "#8f8659" });
  }
  // Brown greatcoats in the snow. The Red Army had hardly any white smocks until February.
  if (look === "taiga") UNIFORM.soviet = "#8a7f66";
  // The yellow lines on Japanese tanks went out of use in 1942.
  if (key === "burma" || look === "island") CAMO.stripe = PAINT.japanese;
  // Dark grey was the only paint of the German army until 1943, but for the desert.
  if (look === "steppe") PAINT.german = "#626b71";
  // Olive drab, and the mustard cotton of the Chinese winter coats.
  if (look === "ridges") {
    Object.assign(PAINT, { american: "#5c5f3f", commonwealth: "#545c3e" });
    Object.assign(UNIFORM, { american: "#7d7b52", commonwealth: "#86794f", chinese: "#a8935c" });
  }
  // Olive drab again, and jungle fatigues, for the Americans and for the army of South Vietnam, which had both from them.
  if (look === "monsoon") {
    Object.assign(PAINT, { american: "#5d6141" });
    Object.assign(UNIFORM, { american: "#6f7650" });
  }
  if (look !== "polder") return;
  Object.assign(PAINT, WEST.paint);
  Object.assign(UNIFORM, WEST.cloth);
}
/** The German army in Africa was told on 17 March 1941 to paint its dark grey vehicles yellow-brown. That took time, so
 * they are grey under the dust in 1941, and brown from 1942. */
const DESERT_COAT = [PAINT.german, "#9a8050"] as const;
export function season(look: string, day: string) {
  if (look === "desert") PAINT.german = DESERT_COAT[day < "1942" ? 0 : 1];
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
/** The first side is blue and the second red, unless the counters of the second side are the blue ones. */
export function tell(flags: readonly string[]) {
  const swap = flags[1] === "finnish" || flags[1] === "chinese";
  if (swap !== swapped) for (const pair of [SIDE, PENCIL.move]) pair.reverse();
  swapped = swap;
  globalThis.document?.documentElement?.classList.toggle("swapped", swap);
}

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
  | "taiga";

/** Ground colours of the small map, in the order of the sim's terrain. */
const DESERT_GROUND = [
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
];
/** Soils and plants on the ground. The first of a pair is the paler. */
const DESERT_LAND = {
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
};
type Soils = typeof DESERT_LAND;

/** Plants and buildings. White parts of a building take one of the walls. */
const DESERT_FLORA = {
  palm: "#7d9a4a",
  palmDry: "#a08a52",
  trunk: "#7a5f43",
  juniper: "#566b39",
  olive: "#8d9866",
  thorn: "#a49a62",
  stone: "#a68c69",
};
const DESERT_TOWN = {
  walls: ["#fbf3e2", "#f3e6cb", "#ecdab6", "#fffaf0"],
  roof: "#d9c49a",
  tile: "#b8694a",
  shade: "#5c4f42",
  mole: "#cdbd9c",
  green: "#6d9a80",
  iron: "#4d4a44",
};
const DESERT_WATER = { shallow: "#5fb8b0", deep: "#1c5068", foam: "#f4f0dd" };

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
  /** Farms on this share of the open hexes. */
  farms: number;
  /** Whether leaves turn and snow falls when the date says so. */
  seasons: boolean;
};
export type Country = {
  land: Soils;
  flora: typeof DESERT_FLORA;
  town: typeof DESERT_TOWN;
  water: typeof DESERT_WATER;
  ground: readonly string[];
  /** Light that the ground throws back. */
  bounce: string;
  green: Green | null;
};

export const COUNTRY: Record<Look, Country> = {
  desert: {
    land: DESERT_LAND,
    flora: DESERT_FLORA,
    town: DESERT_TOWN,
    water: DESERT_WATER,
    ground: DESERT_GROUND,
    bounce: "#8c6f45",
    green: null,
  },
  // Malaya: forest over the hills, rubber in rows on red soil, coconut palms along the beaches.
  jungle: {
    land: {
      plainA: "#8b8f54",
      plainB: "#6f7b46",
      stonyA: "#b9774a",
      stonyB: "#985632",
      hillA: "#687743",
      hillB: "#56663c",
      duneA: "#ead9ac",
      duneB: "#cfb581",
      saltA: "#626940",
      saltB: "#485034",
      fieldA: "#7c904f",
      fieldB: "#959251",
      fieldC: "#57723f",
      rockA: "#a59679",
      rockB: "#665740",
      beachA: "#f0dfb2",
      scrubA: "#546638",
      greenA: "#49643c",
      roadA: "#57504a",
      trackA: "#a3603a",
      streetA: "#c48f62",
    },
    flora: {
      palm: "#798b4c",
      palmDry: "#a08a4c",
      trunk: "#8a7763",
      juniper: "#556c3c",
      olive: "#7b894d",
      thorn: "#83894d",
      stone: "#9a7a5c",
    },
    town: {
      walls: ["#f6efdd", "#efe2c4", "#cdd3c4", "#ecd3b4"],
      roof: "#91703f",
      tile: "#b5603f",
      shade: "#4c3f33",
      mole: "#bfb296",
      green: "#5f8f78",
      iron: "#4d4a44",
    },
    water: { shallow: "#63bfa4", deep: "#1b5a66", foam: "#e7e6d1" },
    ground: [
      "#2f7f86",
      "#858b52",
      "#b1764a",
      "#627241",
      "#3b5837",
      "#e2cf9d",
      "#57603d",
      "#7c8e4e",
      "#8c7a54",
      "#5d8a80",
      "#305130",
      "#4f683a",
      "#9fa957",
      "#807a5b",
    ],
    bounce: "#696e45",
    green: {
      colours: {
        jungleA: "#2b5232",
        jungleB: "#6d8b4a",
        woodA: "#4f6e3b",
        woodB: "#829050",
        gloom: "#162b1a",
        groveA: "#57713f",
        groveB: "#a9774c",
        riceA: "#7c9c4d",
        riceB: "#c3b45a",
        riceC: "#7d947c",
        bund: "#6a6f3f",
        ploughed: "#a86a44",
        ditch: "#4d613a",
        riverA: "#7f8a5e",
        riverB: "#56694f",
        bank: "#6f6a45",
        brook: "#4d7066",
      },
      lie: [0.6, 1],
      rock: 1.05,
      wooded: [0.85, 1],
      firs: 0,
      bamboo: 0.5,
      tilled: 0.25,
      flooded: 0.4,
      ripe: 0.25,
      crops: [0.4, 0.55, 0.85],
      plots: { wide: 8, blocks: 8, across: 6, along: 3, turned: 0.8, bent: 0.3 },
      edges: 0.008,
      groves: { rows: true, share: 0.2 },
      broad: 0.95,
      spring: 9,
      avenues: 0,
      farms: 0.22,
      seasons: false,
    },
  },
  // Holland in September: long strips of meadow and stubble between ditches, poplars, heath and pines on the sand.
  polder: {
    land: {
      plainA: "#97a45a",
      plainB: "#7f9154",
      stonyA: "#c0ab7c",
      stonyB: "#a08c62",
      hillA: "#94875f",
      hillB: "#86636c",
      duneA: "#e6d5aa",
      duneB: "#cbb684",
      saltA: "#7a8755",
      saltB: "#5f6d4a",
      fieldA: "#859a58",
      fieldB: "#cdb86c",
      fieldC: "#637c4a",
      rockA: "#b8a37c",
      rockB: "#7d6b4e",
      beachA: "#eadcb6",
      scrubA: "#697549",
      greenA: "#5c6d43",
      roadA: "#5c5852",
      trackA: "#8d7750",
      streetA: "#b9ad86",
    },
    flora: {
      palm: "#798b4c",
      palmDry: "#a08a4c",
      trunk: "#6f5c48",
      juniper: "#5d7242",
      olive: "#7b8b51",
      thorn: "#8b6f74",
      stone: "#a89c80",
    },
    town: {
      walls: ["#a9654a", "#b87558", "#94563f", "#d8cdb6"],
      roof: "#8f7a55",
      tile: "#a65a42",
      shade: "#efe8d6",
      mole: "#a9a493",
      green: "#5f7466",
      iron: "#4b4f50",
    },
    water: { shallow: "#7fa9a0", deep: "#2f5866", foam: "#e4e4d4" },
    ground: [
      "#46798a",
      "#90a05a",
      "#b9a878",
      "#94835f",
      "#716c51",
      "#e0cd9c",
      "#6b7c51",
      "#a1ae60",
      "#8a7c5a",
      "#6d98a0",
      "#3f5f3b",
      "#546d42",
      "#9baa65",
      "#5b8ea2",
    ],
    bounce: "#6e734c",
    green: {
      colours: {
        jungleA: "#466332",
        jungleB: "#77894b",
        woodA: "#415839",
        woodB: "#808f4f",
        gloom: "#1d2e20",
        groveA: "#567040",
        groveB: "#859355",
        riceA: "#8da459",
        riceB: "#c9b968",
        riceC: "#8fa6a0",
        bund: "#6c7c4a",
        ploughed: "#8f7352",
        ditch: "#5b8894",
        riverA: "#7f9fa0",
        riverB: "#3f697a",
        bank: "#8f8f62",
        brook: "#5b8894",
      },
      lie: [0.32, 0.45],
      rock: 1.4,
      wooded: [0.35, 0.6],
      firs: 0.5,
      bamboo: 0,
      tilled: 1,
      flooded: 0.3,
      ripe: 0.3,
      crops: [0.52, 0.7, 0.93],
      plots: { wide: 10, blocks: 6, across: 9, along: 2, turned: 0.35, bent: 0.12 },
      edges: 0.008,
      groves: { rows: false, share: 0.07 },
      broad: 1,
      spring: 0,
      avenues: 0.6,
      farms: 0.4,
      seasons: false,
    },
  },
  // The Yangtze in summer: rice between low banks, brown hills with pines, silt in the river, and lakes.
  river: {
    land: {
      plainA: "#a29d5f",
      plainB: "#878b52",
      stonyA: "#bda27a",
      stonyB: "#9a805a",
      hillA: "#79814b",
      hillB: "#8c8450",
      duneA: "#e4d2a4",
      duneB: "#c8ae7c",
      saltA: "#808a5b",
      saltB: "#626c41",
      fieldA: "#809552",
      fieldB: "#c4b45e",
      fieldC: "#607c4a",
      rockA: "#b8a584",
      rockB: "#75624a",
      beachA: "#d9c596",
      scrubA: "#6a7244",
      greenA: "#5e6f42",
      roadA: "#6a5e50",
      trackA: "#93744a",
      streetA: "#cdb78c",
    },
    flora: {
      palm: "#798b4c",
      palmDry: "#a08a4c",
      trunk: "#6f5b46",
      juniper: "#506741",
      olive: "#839355",
      thorn: "#938b5d",
      stone: "#a4937a",
    },
    town: {
      walls: ["#f1ece0", "#e4ddcd", "#c9c0b0", "#d8c4a4"],
      roof: "#6b6d6c",
      tile: "#595d5e",
      shade: "#5a4438",
      mole: "#b3a78e",
      green: "#4f7d6c",
      iron: "#4d4a44",
    },
    water: { shallow: "#87a491", deep: "#40707a", foam: "#e4e4d0" },
    ground: [
      "#4d8790",
      "#9c995f",
      "#b39a72",
      "#7b7b4d",
      "#626840",
      "#dcc994",
      "#79875f",
      "#8b9d58",
      "#8f7c58",
      "#6f9a94",
      "#425f38",
      "#597042",
      "#85a154",
      "#b39a68",
    ],
    bounce: "#737149",
    green: {
      colours: {
        jungleA: "#436036",
        jungleB: "#829050",
        woodA: "#3f5d3b",
        woodB: "#889754",
        gloom: "#1f3020",
        groveA: "#5e7b43",
        groveB: "#899355",
        riceA: "#769a4d",
        riceB: "#cdb356",
        riceC: "#7f988a",
        bund: "#807a51",
        ploughed: "#a98a5c",
        ditch: "#778051",
        riverA: "#8d8c62",
        riverB: "#577263",
        bank: "#8f8558",
        brook: "#64857c",
      },
      lie: [0.45, 1.05],
      rock: 0.9,
      wooded: [0.22, 0.5],
      firs: 0.45,
      bamboo: 0.35,
      tilled: 0.9,
      flooded: 0.42,
      ripe: 0.18,
      crops: [0.38, 0.62, 0.86],
      plots: { wide: 8, blocks: 8, across: 6, along: 3, turned: 0.8, bent: 0.3 },
      edges: 0.009,
      groves: { rows: false, share: 0.08 },
      broad: 1.4,
      spring: 14,
      avenues: 0,
      farms: 0.45,
      seasons: false,
    },
  },
  // Kyushu in November: cedar and oak on steep hills, terraces of cut rice, dark volcanic soil, grey tiles, clear water.
  island: {
    land: {
      plainA: "#9a955c",
      plainB: "#7c824a",
      stonyA: "#8d8273",
      stonyB: "#5f574f",
      hillA: "#667647",
      hillB: "#58683f",
      duneA: "#e0d2ac",
      duneB: "#c2ae82",
      saltA: "#7b8557",
      saltB: "#5f6a42",
      fieldA: "#7f934f",
      fieldB: "#c9b063",
      fieldC: "#5f7b48",
      rockA: "#a39a88",
      rockB: "#5e564b",
      beachA: "#d3c7a4",
      scrubA: "#5f6e41",
      greenA: "#4f673e",
      roadA: "#6b6457",
      trackA: "#8a7452",
      streetA: "#b9ad94",
    },
    flora: {
      palm: "#798b4c",
      palmDry: "#a08a4c",
      trunk: "#6a5542",
      juniper: "#3f5c3d",
      olive: "#718549",
      thorn: "#8d8351",
      stone: "#8e8578",
    },
    town: {
      walls: ["#a89274", "#94805f", "#dcd2bb", "#b7a383"],
      roof: "#83898a",
      tile: "#7f8789",
      shade: "#463a30",
      mole: "#a9a397",
      green: "#57766a",
      iron: "#4b4d4e",
    },
    water: { shallow: "#5fa7a0", deep: "#1b4d68", foam: "#eaece0" },
    ground: [
      "#35748c",
      "#989656",
      "#7b7166",
      "#5f7043",
      "#3f5838",
      "#d6c799",
      "#6c7a4e",
      "#8d9d58",
      "#7f7462",
      "#5f8f96",
      "#33532f",
      "#4a6339",
      "#b3a45c",
      "#4d89a0",
    ],
    bounce: "#676c49",
    green: {
      colours: {
        jungleA: "#2f5136",
        jungleB: "#6f8649",
        woodA: "#34543a",
        woodB: "#7d8a4c",
        gloom: "#17291c",
        groveA: "#6f8f4b",
        groveB: "#93a058",
        riceA: "#8f9a55",
        riceB: "#cdb468",
        riceC: "#8a9c90",
        bund: "#6f7347",
        ploughed: "#7d6348",
        ditch: "#67744a",
        riverA: "#7fa39a",
        riverB: "#3f6f7a",
        bank: "#8b8765",
        brook: "#5b878a",
      },
      lie: [0.5, 1.25],
      rock: 1,
      wooded: [0.72, 0.9],
      firs: 0.55,
      bamboo: 0.4,
      tilled: 0.85,
      flooded: 0.12,
      ripe: 0.6,
      crops: [0.4, 0.62, 0.84],
      plots: { wide: 6, blocks: 8, across: 7, along: 4, turned: 0.9, bent: 0.42 },
      edges: 0.009,
      groves: { rows: false, share: 0.1 },
      broad: 0.7,
      spring: 12,
      avenues: 0,
      farms: 0.4,
      seasons: false,
    },
  },
  // Vietnam: jungle on steep hills, bright rice by the coast and in the delta, red earth in the highlands, white sand, and
  // rivers brown with it.
  monsoon: {
    land: {
      plainA: "#8f9a55",
      plainB: "#7a8a48",
      stonyA: "#cdb488",
      stonyB: "#a08a5c",
      hillA: "#5a7040",
      hillB: "#6b7c46",
      duneA: "#ece0bd",
      duneB: "#d3c193",
      saltA: "#6f8257",
      saltB: "#566a42",
      fieldA: "#7f9f4b",
      fieldB: "#b9b25a",
      fieldC: "#5c7f42",
      rockA: "#a59a84",
      rockB: "#6b5c49",
      beachA: "#eee2c2",
      scrubA: "#5f733c",
      greenA: "#4d6c38",
      roadA: "#6e6257",
      trackA: "#a5623c",
      streetA: "#c9a57c",
    },
    flora: {
      palm: "#789a45",
      palmDry: "#a08a4c",
      trunk: "#75604a",
      juniper: "#46643a",
      olive: "#7a914c",
      thorn: "#8d8c51",
      stone: "#958a78",
    },
    town: {
      walls: ["#ece2c8", "#e2c98f", "#dcd6c2", "#d8b98a"],
      roof: "#a58d5c",
      tile: "#b0603f",
      shade: "#4a3f35",
      mole: "#b5ab97",
      green: "#5b8571",
      iron: "#4d4e4c",
    },
    water: { shallow: "#66b3a6", deep: "#1d566c", foam: "#f0eddf" },
    ground: [
      "#35788c",
      "#8f9a55",
      "#b9a271",
      "#56713d",
      "#3f5c36",
      "#e0d2a8",
      "#66804c",
      "#86a350",
      "#7f7462",
      "#5f8f96",
      "#33552d",
      "#62803f",
      "#8fae55",
      "#5c8f98",
    ],
    bounce: "#6a7446",
    green: {
      colours: {
        jungleA: "#2f5630",
        jungleB: "#6d8c42",
        woodA: "#48693a",
        woodB: "#8a9a4c",
        gloom: "#142618",
        groveA: "#567a3c",
        groveB: "#7f9a4a",
        riceA: "#7fae45",
        riceB: "#c5b858",
        riceC: "#8fa695",
        bund: "#74804a",
        ploughed: "#a0643f",
        ditch: "#637a48",
        riverA: "#a39a72",
        riverB: "#6f7f68",
        bank: "#948a5f",
        brook: "#7a8f78",
      },
      lie: [0.45, 1.2],
      rock: 1.05,
      wooded: [0.86, 0.96],
      firs: 0,
      bamboo: 0.4,
      tilled: 0.62,
      flooded: 0.34,
      ripe: 0.2,
      crops: [0.4, 0.62, 0.84],
      plots: { wide: 6, blocks: 8, across: 7, along: 4, turned: 0.7, bent: 0.3 },
      edges: 0.009,
      groves: { rows: true, share: 0.06 },
      broad: 1.05,
      spring: 13,
      avenues: 0,
      farms: 0.5,
      seasons: false,
    },
  },
  // Korea: hills of pale granite with most of their pines cut for fuel, rice in the valleys, thatch and grey tiles. The
  // leaves turn in October, and in November the snow comes.
  ridges: {
    land: {
      plainA: "#a59d67",
      plainB: "#8b8c52",
      stonyA: "#bda585",
      stonyB: "#99805f",
      hillA: "#8b8755",
      hillB: "#a08a62",
      duneA: "#e4d4ab",
      duneB: "#c9b385",
      saltA: "#8a8a62",
      saltB: "#6b6d4b",
      fieldA: "#829750",
      fieldB: "#cfb562",
      fieldC: "#657f49",
      rockA: "#c2b195",
      rockB: "#83705a",
      beachA: "#dccfa8",
      scrubA: "#737645",
      greenA: "#5b6d3f",
      roadA: "#77695a",
      trackA: "#9a7c55",
      streetA: "#c4b08d",
    },
    flora: {
      palm: "#798b4c",
      palmDry: "#a08a4c",
      trunk: "#6a5542",
      juniper: "#3f5c3d",
      olive: "#718549",
      thorn: "#8d8351",
      stone: "#8e8578",
    },
    town: {
      walls: ["#d9c7a2", "#c7ae84", "#e8dfca", "#bda07a"],
      roof: "#b59a63",
      tile: "#5f6567",
      shade: "#4c3b2e",
      mole: "#a9a397",
      green: "#57766a",
      iron: "#4b4d4e",
    },
    water: { shallow: "#5fa7a0", deep: "#1b4d68", foam: "#eaece0" },
    ground: [
      "#35748c",
      "#989656",
      "#7b7166",
      "#5f7043",
      "#3f5838",
      "#d6c799",
      "#6c7a4e",
      "#8d9d58",
      "#7f7462",
      "#5f8f96",
      "#33532f",
      "#4a6339",
      "#b3a45c",
      "#4d89a0",
    ],
    bounce: "#676c49",
    green: {
      colours: {
        jungleA: "#46603a",
        jungleB: "#8b8d50",
        woodA: "#46603a",
        woodB: "#8b8d50",
        gloom: "#17291c",
        groveA: "#6b7f47",
        groveB: "#95954f",
        riceA: "#7c9d4d",
        riceB: "#d0b45a",
        riceC: "#8a9c90",
        bund: "#6f7347",
        ploughed: "#94714e",
        ditch: "#67744a",
        riverA: "#7fa39a",
        riverB: "#3f6f7a",
        bank: "#8b8765",
        brook: "#5b878a",
      },
      lie: [0.5, 1.2],
      rock: 1,
      wooded: [0.24, 0.5],
      firs: 0.8,
      bamboo: 0.04,
      tilled: 0.85,
      flooded: 0.34,
      ripe: 0.25,
      crops: [0.4, 0.62, 0.84],
      plots: { wide: 6, blocks: 8, across: 7, along: 4, turned: 0.9, bent: 0.42 },
      edges: 0.009,
      groves: { rows: false, share: 0.05 },
      broad: 1,
      spring: 12,
      avenues: 0,
      farms: 0.4,
      seasons: true,
    },
  },
  // Russia: grass and wide fields of rye, birch and fir, bogs. In autumn the birches turn, and then snow falls.
  steppe: {
    land: {
      plainA: "#9c985c",
      plainB: "#858a50",
      stonyA: "#b5a479",
      stonyB: "#93825c",
      hillA: "#848851",
      hillB: "#747848",
      duneA: "#e2cf9c",
      duneB: "#c4ab74",
      saltA: "#726b47",
      saltB: "#565638",
      fieldA: "#829051",
      fieldB: "#dcbf62",
      fieldC: "#a09e59",
      rockA: "#b3a17e",
      rockB: "#74624a",
      beachA: "#dccb9c",
      scrubA: "#6a6f42",
      greenA: "#5a693e",
      roadA: "#6f604c",
      trackA: "#856a46",
      streetA: "#b59f74",
    },
    flora: {
      palm: "#798b4c",
      palmDry: "#a08a4c",
      trunk: "#6a5644",
      juniper: "#596d40",
      olive: "#848b52",
      thorn: "#a8a058",
      stone: "#a39a84",
    },
    town: {
      walls: ["#b08f66", "#9c7b54", "#c2a57e", "#8d7052"],
      roof: "#a09786",
      tile: "#6f8274",
      shade: "#e6e2d2",
      mole: "#a39a86",
      green: "#5f9a86",
      iron: "#4d4a44",
    },
    water: { shallow: "#7da09a", deep: "#2b5466", foam: "#e2e3d8" },
    ground: [
      "#46798a",
      "#9d9a5c",
      "#ab9a70",
      "#828550",
      "#6e7241",
      "#d8c48c",
      "#696640",
      "#c0b45c",
      "#8c7a56",
      "#6d98a0",
      "#365039",
      "#485e3d",
      "#949d59",
      "#5586a0",
    ],
    bounce: "#726c49",
    green: {
      colours: {
        jungleA: "#2f4a36",
        jungleB: "#818f4f",
        woodA: "#365c46",
        woodB: "#8d9855",
        gloom: "#17261e",
        groveA: "#7b894b",
        groveB: "#888f51",
        riceA: "#8c9d59",
        riceB: "#d6bd62",
        riceC: "#8fa6a0",
        bund: "#787a48",
        ploughed: "#75573e",
        ditch: "#797d4a",
        riverA: "#6c929a",
        riverB: "#2f5a72",
        bank: "#8c8658",
        brook: "#5f8790",
      },
      lie: [0.75, 0.6],
      rock: 1.3,
      wooded: [0.2, 0.5],
      firs: 0.55,
      bamboo: 0,
      tilled: 0.62,
      flooded: 0.3,
      ripe: 0.3,
      crops: [0.34, 0.68, 0.92],
      plots: { wide: 14, blocks: 6, across: 4, along: 2, turned: 0.5, bent: 0.14 },
      edges: 0.009,
      groves: { rows: false, share: 0.12 },
      broad: 0.95,
      spring: 16,
      avenues: 0.1,
      farms: 0.3,
      seasons: true,
    },
  },
  // The St Lawrence and New England in summer: maples and spruce to the edge of every field, long strips of hay and oats
  // down to the river, grey rock where the ice has been, and thousands of lakes.
  maple: {
    land: {
      plainA: "#92a058",
      plainB: "#75894d",
      stonyA: "#a89f84",
      stonyB: "#857f6b",
      hillA: "#6f7f4e",
      hillB: "#5d6d46",
      duneA: "#e2d3ab",
      duneB: "#c4b083",
      saltA: "#6f8050",
      saltB: "#566644",
      fieldA: "#8ba357",
      fieldB: "#d0bd6f",
      fieldC: "#66824a",
      rockA: "#a8a296",
      rockB: "#6a6660",
      beachA: "#d6c8a4",
      scrubA: "#5c6e44",
      greenA: "#4e6540",
      roadA: "#6a655c",
      trackA: "#947a56",
      streetA: "#b0a68a",
    },
    flora: {
      palm: "#6f8a48",
      palmDry: "#a08a4c",
      trunk: "#6a5a4a",
      juniper: "#47603c",
      olive: "#6f8a4c",
      thorn: "#7f8a52",
      stone: "#a5a096",
    },
    town: {
      walls: ["#f4efe2", "#e9e2cf", "#a65f4a", "#d9c795", "#b9c2b8", "#efe9da"],
      roof: "#77736b",
      tile: "#5b6266",
      shade: "#4a4640",
      mole: "#a8a294",
      green: "#6f9c86",
      iron: "#4b4f50",
    },
    water: { shallow: "#6f9ea0", deep: "#224d63", foam: "#e6e8df" },
    ground: [
      "#3f7488",
      "#8b9c55",
      "#a39a80",
      "#6c7c4c",
      "#58694a",
      "#dccba0",
      "#5f7049",
      "#a9ac5c",
      "#7f7a62",
      "#63929c",
      "#35543a",
      "#466440",
      "#93a758",
      "#4f8299",
    ],
    bounce: "#68714a",
    green: {
      colours: {
        jungleA: "#345639",
        jungleB: "#6d8a48",
        woodA: "#3f6440",
        woodB: "#7d9a4c",
        gloom: "#17281e",
        groveA: "#5b7a42",
        groveB: "#86974f",
        riceA: "#8ba357",
        riceB: "#d2bd6a",
        riceC: "#8fa6a0",
        bund: "#6b7a46",
        ploughed: "#86694a",
        ditch: "#56683f",
        riverA: "#6a97a2",
        riverB: "#2b5b74",
        bank: "#8a8a60",
        brook: "#5b8896",
      },
      lie: [0.5, 0.9],
      rock: 1.05,
      wooded: [0.8, 0.95],
      firs: 0.5,
      bamboo: 0,
      tilled: 0.6,
      flooded: 0,
      ripe: 0.45,
      crops: [0.42, 0.68, 0.94],
      plots: { wide: 10, blocks: 6, across: 8, along: 2, turned: 0.4, bent: 0.06 },
      edges: 0.01,
      groves: { rows: false, share: 0.2 },
      broad: 1.1,
      spring: 10,
      avenues: 0.25,
      farms: 0.34,
      seasons: true,
    },
  },
  // Finland and Karelia: spruce, pine and birch over low ridges of granite, small fields in clearings, and a lake behind
  // every wood. All of it lies under snow from the first day of this war to the last.
  taiga: {
    land: {
      plainA: "#98995f",
      plainB: "#7d8350",
      stonyA: "#a7a194",
      stonyB: "#7f7b72",
      hillA: "#6d7650",
      hillB: "#5c6648",
      duneA: "#e2d3ab",
      duneB: "#c4b083",
      saltA: "#7a7350",
      saltB: "#5c5a40",
      fieldA: "#8f9858",
      fieldB: "#c8b66e",
      fieldC: "#6d7f4c",
      rockA: "#aaa59c",
      rockB: "#6d6964",
      beachA: "#cfc5a8",
      scrubA: "#59643f",
      greenA: "#4c5d3c",
      roadA: "#8f8b84",
      trackA: "#8c8172",
      streetA: "#aaa69a",
    },
    flora: {
      palm: "#6f8a48",
      palmDry: "#a08a4c",
      trunk: "#6a5a4a",
      juniper: "#3f573d",
      olive: "#66784a",
      thorn: "#8a8458",
      stone: "#a19d95",
    },
    town: {
      walls: ["#dcc88a", "#e6e0cf", "#c9b27c", "#d9b9a0", "#cfd6cf", "#e9dfc2"],
      roof: "#6b6762",
      tile: "#6f4a40",
      shade: "#4a4640",
      mole: "#a8a294",
      green: "#6f9c86",
      iron: "#4b4f50",
    },
    water: { shallow: "#6b9096", deep: "#23465a", foam: "#e6e8df" },
    // Under snow, as the whole campaign is.
    ground: [
      "#4c7488",
      "#dfe5e6",
      "#c3c9ca",
      "#7f9489",
      "#6a7f78",
      "#e3e2d8",
      "#b9c4bf",
      "#d6dcd6",
      "#8a8780",
      "#7ba0b4",
      "#3f5c4e",
      "#5a7568",
      "#d6dcd6",
      "#7ba0b4",
    ],
    bounce: "#8b969c",
    green: {
      colours: {
        jungleA: "#2c4a37",
        jungleB: "#4c6a45",
        woodA: "#2e4f3c",
        woodB: "#7e8c52",
        gloom: "#15241c",
        groveA: "#5b7a42",
        groveB: "#86974f",
        riceA: "#8ba357",
        riceB: "#d2bd6a",
        riceC: "#8fa6a0",
        bund: "#6b7a46",
        ploughed: "#7a6248",
        ditch: "#56683f",
        riverA: "#5f8590",
        riverB: "#274a5e",
        bank: "#8a8a60",
        brook: "#58808c",
      },
      lie: [0.45, 0.6],
      rock: 1.1,
      wooded: [0.9, 0.95],
      firs: 0.72,
      thick: 0.6,
      bamboo: 0,
      tilled: 0.55,
      flooded: 0,
      ripe: 0.45,
      crops: [0.55, 0.78, 0.92],
      plots: { wide: 10, blocks: 6, across: 8, along: 2, turned: 0.4, bent: 0.06 },
      edges: 0.01,
      groves: { rows: false, share: 0.24 },
      broad: 1,
      spring: 14,
      avenues: 0.05,
      farms: 0.2,
      seasons: true,
    },
  },
};
/** Whether a storm there is hard frost, and not sand. */
export const frosty = (look: Look) => !!COUNTRY[look].green?.seasons;
/** Snow, leaves that have turned, and stubble. */
export const SEASON = { snow: "#e8eef2", turned: "#d9a03c", stubble: "#c9b27a" } as const;
export const SKY = {
  0: { sun: "#ffe9c4", power: 3.1, fill: "#bcd3dc", haze: "#d9cba4" },
  1: { sun: "#fff0c0", power: 3.7, fill: "#d8d0ae", haze: "#ecd59a" },
  2: { sun: "#f0b878", power: 2.2, fill: "#c79c68", haze: "#c89a5e" },
  3: { sun: "#cfd8dc", power: 1.9, fill: "#93a8b4", haze: "#a9b2ad" },
} as const;
/** Hard frost in Russia, which is where other countries have a sandstorm: a pale sun and blue shade. */
export const FROST = { sun: "#f3e9dc", power: 2.7, fill: "#a9c4e4", haze: "#c9d6e2" } as const;
