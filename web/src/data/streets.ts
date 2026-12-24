// How the streets of real towns ran. A town of ours is far too big beside the land and has a few dozen streets, so these
// are sketches drawn by us: the main streets, and which way the others run in each quarter.
//
// Points are "x,y" pairs from the middle of the town: 1 is its edge, x goes east and y goes south. Turns are in degrees,
// clockwise from east.
//
// The sketches marked AMS follow city plans of the US Army Map Service: China 1945, Japan 1945-46 and Derna 1943, and for
// Cairo and Alexandria 1958-59 (University of Texas and Stanford libraries). Rangoon follows a map of 1912, and Moscow one
// of 1893 with the rings that were still there in 1941. Those without a source are from general knowledge of the towns.
export type Quarter = {
  /** Its corners. */
  area: string;
  turn: number;
  /** Between two streets, in hexes: those that run along `turn`, and those across it. */
  gaps?: [along: number, across: number];
  /** How crooked its lanes are, from 0 to 1. */
  crooked?: number;
};
export type Sketch = {
  from?: "AMS" | "1912" | "1893";
  streets: string[];
  /** Streets that are part of a circle: how far out, and from and to which direction. */
  rings?: [r: number, from: number, to: number][];
  quarters: Quarter[];
  /** Its small rivers, towards the sea. */
  water?: string[];
  /** How far out it is built like the middle of a town. 1 if not given. */
  dense?: number;
};

const ALL = "-1,-1 1,-1 1,1 -1,1";

export const SKETCHES: Record<string, Sketch> = {
  // Eastern Canada and its neighbours
  montreal: {
    // Everybody calls the way to the mountain north, though it is north-west. St Lawrence Boulevard goes there from the
    // old town, and Sherbrooke and St Catherine Streets cross it. Nobody has built on the mountain.
    streets: [
      "0.2,0.42 -0.02,0.05 -0.36,-0.45 -0.7,-1",
      "-0.9,0.55 -0.3,0.12 0.3,-0.3 0.95,-0.78",
      "-0.8,0.68 -0.15,0.25 0.35,-0.1 1,-0.55",
      "-0.45,0.78 0.12,0.42 0.55,0.05 1,-0.3",
      "0.02,0.55 -0.55,0.1 -0.75,-0.2",
    ],
    quarters: [
      { area: "0,0.3 0.3,0.05 0.5,0.15 0.15,0.52", turn: -34, gaps: [0.15, 0.18], crooked: 0.35 },
      { area: "-0.1,-0.1 0.75,-0.7 1.1,-0.3 0.2,0.3", turn: -34, gaps: [0.2, 0.34] },
      { area: "-1,0.7 -0.5,0.3 0,0.3 0.05,0.55 -0.5,1", turn: -34, gaps: [0.21, 0.3] },
      { area: "-0.9,-0.9 0.1,-1.1 0.5,-0.55 -0.1,-0.15 -0.5,-0.4", turn: -34, gaps: [0.21, 0.36] },
    ],
  },
  toronto: {
    // Yonge Street runs up from the lake, and the straight streets of a survey cross it: King, Queen, Bloor.
    streets: [
      "0.12,0.7 0,0.2 -0.14,-0.35 -0.32,-1.05",
      "-1,0.42 0,0.13 1,-0.17",
      "-0.95,0.66 0.05,0.36 0.75,0.12",
      "-1.05,-0.08 -0.12,-0.36 0.95,-0.66",
      "-0.18,0.4 -0.26,0.08 -0.3,-0.3",
    ],
    quarters: [
      { area: "-0.7,0.6 0.7,0.15 0.6,-0.2 -0.85,0.2", turn: -17, gaps: [0.17, 0.22] },
      { area: "-1.1,0.3 0.9,-0.2 0.8,-1.05 -1.1,-0.6", turn: -17, gaps: [0.24, 0.34] },
    ],
  },
  quebec: {
    // The old town inside its walls on the rock, Grande Allee out along the heights, and St. Roch below on the flat.
    streets: [
      "0.45,-0.12 0.12,0.12 -0.35,0.48 -0.95,0.9",
      "0.4,-0.25 0.02,0.0 -0.45,0.32",
      "0.32,-0.42 -0.1,-0.22 -0.6,0.05 -1,0.35",
      "0.05,-0.75 -0.12,-0.24",
    ],
    quarters: [
      { area: "0.1,-0.25 0.5,-0.4 0.62,0 0.2,0.3 0,0.1", turn: -35, gaps: [0.14, 0.17], crooked: 0.8 },
      { area: "-1,0.1 -0.7,-1 0.7,-1 0.55,-0.42 -0.7,0.2", turn: -30, gaps: [0.17, 0.24] },
      { area: "0.1,0.15 0.5,0.4 0.4,1 -1,1 -1,0.5 -0.3,0.15", turn: -36, gaps: [0.19, 0.26] },
    ],
  },
  ottawa: {
    // Wellington and Sparks Streets, Elgin and Bank Streets to the south, and Rideau Street beyond the canal.
    streets: [
      "-0.9,0.35 -0.3,-0.02 0.08,-0.24",
      "0.08,-0.24 0.5,-0.45 1,-0.72",
      "-0.32,0.0 0.0,0.55 0.3,1",
      "0.05,-0.2 0.32,0.3 0.55,0.8",
      "0.2,-0.3 0.05,-0.6 0.02,-1",
    ],
    quarters: [
      { area: "-0.8,0.3 0,-0.2 0.5,0.7 -0.2,1", turn: -30, gaps: [0.18, 0.22] },
      { area: "0.1,-0.25 0.9,-0.7 0.7,-1.1 0,-0.9", turn: -30, gaps: [0.19, 0.24] },
      { area: "0.35,-0.3 1,-0.65 1,0.1 0.6,0.3", turn: -30, gaps: [0.23, 0.3] },
    ],
  },
  halifax: {
    // A small grid of 1749 between the harbour and the Citadel, and straight streets along the peninsula.
    streets: [
      "0.55,0.85 0.25,0.2 -0.05,-0.4 -0.35,-0.95",
      "0.3,0.9 0.0,0.3 -0.3,-0.3 -0.6,-0.9",
      "0.32,0.1 -0.1,0.25 -0.7,0.55",
      "-0.02,-0.4 -0.5,-0.2 -0.95,0.05",
    ],
    quarters: [
      { area: "0.05,-0.35 0.3,-0.1 0.6,0.6 0.25,0.75", turn: 65, gaps: [0.14, 0.17] },
      { area: "0,0.35 0.3,0.8 -0.2,1.05 -0.6,0.6", turn: 65, gaps: [0.22, 0.24] },
      { area: "-0.05,-0.4 -0.3,-1 -0.9,-0.7 -0.4,0.2", turn: 65, gaps: [0.21, 0.3] },
      // Dartmouth, across the harbour.
      { area: "0.3,-0.9 1,-0.7 1,0.3 0.45,0.2", turn: 50, gaps: [0.22, 0.28] },
    ],
  },
  boston: {
    // The old town grew without a plan. Washington Street leaves it to the south-west, and the Back Bay, which was water
    // until about 1860, has the only straight streets.
    streets: [
      "0.35,-0.4 0.2,-0.05 0.1,0.25 -0.2,0.6 -0.55,1",
      "0.15,-0.1 -0.25,0.08 -0.7,0.22 -1.05,0.35",
      "0.1,-0.15 -0.3,-0.02 -0.95,0.16",
      "0.2,-0.05 0.5,0.4 0.6,0.95",
      "0.1,-0.2 -0.05,-0.55 -0.3,-1",
    ],
    quarters: [
      { area: "0.0,-0.55 0.6,-0.5 0.6,0.15 0.1,0.3", turn: 30, gaps: [0.15, 0.17], crooked: 0.95 },
      { area: "-0.95,0 -0.1,-0.2 0,0.2 -0.85,0.45", turn: -15, gaps: [0.14, 0.24] },
      { area: "-0.1,0.3 0.55,0.3 0.6,1 -0.55,1", turn: -52, gaps: [0.2, 0.26], crooked: 0.3 },
      { area: "-0.9,-0.95 0,-0.95 0,-0.45 -0.8,-0.25", turn: 25, gaps: [0.23, 0.28], crooked: 0.5 },
    ],
  },
  detroit: {
    // Five wide avenues meet at the river, as Judge Woodward drew them after the fire of 1805. The rest is a grid.
    streets: [
      "0.35,0.5 0.05,0 -0.25,-0.5 -0.55,-1.05",
      "0.3,0.42 0.5,0.05 0.75,-0.4 1,-0.9",
      "0.3,0.42 -0.3,0.4 -1,0.42",
      "0.3,0.42 -0.2,0.02 -0.95,-0.5",
      "0.35,0.5 0.75,0.22 1.1,-0.05",
      "0.35,0.5 -0.15,0.8 -0.65,1.05",
    ],
    rings: [[0.3, 190, 330]],
    quarters: [
      { area: "0.1,0.35 0.4,0.55 0.75,0.2 0.15,-0.1", turn: -30, gaps: [0.16, 0.19] },
      { area: "-0.95,-1 0.95,-1 0.6,0 -0.3,0.2 -0.95,0", turn: -30, gaps: [0.24, 0.3] },
      { area: "-1,0.35 0,0.3 0.1,0.6 -0.7,1", turn: -30, gaps: [0.22, 0.28] },
    ],
  },
  buffalo: {
    // Avenues fan out from Niagara Square. Main Street goes north-east, and Delaware Avenue north past the houses of the rich.
    streets: [
      "-0.2,0.6 -0.1,0.1 0.05,-0.5 0.3,-1.05",
      "-0.2,0.25 -0.16,-0.4 -0.14,-1.05",
      "-0.2,0.25 -0.45,-0.25 -0.65,-0.95",
      "-0.12,0.2 0.4,-0.05 1,-0.35",
      "-0.12,0.22 0.45,0.18 1.05,0.12",
      "-0.16,0.42 0.4,0.6 1,0.8",
    ],
    quarters: [
      { area: "-0.4,0.45 0.15,0.5 0.15,0 -0.35,0", turn: 8, gaps: [0.16, 0.18] },
      { area: "-0.8,-1 0.4,-1.05 0.1,0 -0.4,0", turn: 0, gaps: [0.23, 0.24] },
      { area: "0.1,-0.9 1.05,-0.8 1.05,0.95 0.1,0.6", turn: 0, gaps: [0.26, 0.24] },
    ],
  },
  // China
  hankow: {
    from: "AMS",
    // The river front of the concessions, and the long road behind them that turns west along the Han.
    streets: [
      "0.32,0.55 0.5,0.1 0.68,-0.4 0.88,-0.95",
      "-1,0.3 -0.45,0.3 -0.1,0.12 0.2,-0.35 0.5,-1",
      "-1,0.62 -0.4,0.6 0.1,0.62 0.32,0.55",
    ],
    quarters: [
      { area: "0.0,0.15 0.55,-1.1 1,-1 0.36,0.6", turn: -65, gaps: [0.2, 0.26] },
      { area: "-1,0.2 0,0.12 0.34,0.6 0.1,0.8 -1,0.8", turn: 4, gaps: [0.19, 0.2], crooked: 0.5 },
      { area: "-0.8,-0.5 0.4,-1.1 0,0.1 -0.8,0.15", turn: -50, gaps: [0.32, 0.4] },
    ],
  },
  wuchang: {
    from: "AMS",
    // Snake Hill lies across the middle, and one street goes through it.
    streets: ["-0.15,-1 -0.1,-0.2 -0.12,0.3 -0.05,1", "-0.9,-0.35 0.9,-0.3", "-0.85,0.22 0.9,0.3"],
    quarters: [
      { area: "-0.9,-0.9 0.9,-0.9 0.9,-0.22 -0.9,-0.28", turn: 6, gaps: [0.19, 0.24], crooked: 0.35 },
      { area: "-0.9,0 0.95,0.05 0.9,1 -0.75,0.95", turn: 3, gaps: [0.24, 0.27], crooked: 0.2 },
    ],
  },
  nanking: {
    from: "AMS",
    // The avenue made for Sun Yat-sen's funeral comes in from the river and turns east. The old town is in the south.
    streets: [
      "-0.75,-1.1 -0.4,-0.6 -0.15,-0.2 -0.12,0 0.35,0.0 1,-0.05",
      "-0.12,-0.6 -0.12,0.45 -0.1,1",
      "-0.75,0.45 -0.4,0.42 0.4,0.5",
    ],
    quarters: [
      { area: "-0.75,0.1 0.4,0.1 0.4,1 -0.65,1", turn: 4, gaps: [0.18, 0.2], crooked: 0.45 },
      { area: "0.4,-0.3 1,-0.35 1,0.7 0.4,0.7", turn: 1, gaps: [0.3, 0.36] },
      { area: "-0.4,-0.5 0.4,-0.5 0.4,0.08 -0.6,0.08", turn: 2, gaps: [0.22, 0.24] },
      { area: "-0.9,-1 0.3,-1 0.3,-0.5 -0.4,-0.5", turn: 52, gaps: [0.4, 0.5] },
    ],
  },
  shanghai: {
    from: "AMS",
    // The Bund, Nanking Road and Avenue Joffre. The old Chinese city keeps the round of its wall.
    streets: [
      "0.95,-0.6 0.62,-0.35 0.5,-0.2 0.45,0.1 0.55,0.4 0.5,0.8",
      "0.48,-0.12 0,-0.02 -0.5,0.08 -1.1,0.12",
      "0.46,0.16 0,0.2 -0.6,0.42 -1.1,0.6",
    ],
    quarters: [
      { area: "-1,-0.35 0.5,-0.4 0.46,0.1 -1,0.3", turn: 172, gaps: [0.17, 0.22] },
      { area: "-1,0.25 0.2,0.1 0.1,0.75 -1,0.9", turn: 160, gaps: [0.24, 0.27] },
      { area: "0.1,0.2 0.5,0.16 0.55,0.8 0.05,0.8", turn: 8, gaps: [0.14, 0.15], crooked: 1 },
      { area: "0.1,-1 1,-1 0.9,-0.55 0.45,-0.4 0.1,-0.4", turn: -32, gaps: [0.21, 0.26] },
    ],
  },
  hangchow: {
    streets: ["0,-1 0.02,0 -0.05,1", "-0.5,-0.5 -0.45,0.4", "-0.5,0 0.9,-0.05"],
    quarters: [{ area: "-0.55,-1 0.8,-1 0.7,1 -0.5,1", turn: 88, gaps: [0.2, 0.25], crooked: 0.3 }],
  },
  nanchang: {
    streets: ["-0.3,-1 -0.2,0 -0.35,1", "-0.6,0 1,0.08", "0.3,-0.9 0.32,0.9"],
    quarters: [{ area: ALL, turn: 4, gaps: [0.2, 0.24], crooked: 0.4 }],
  },
  changsha: {
    streets: ["-0.1,-1 -0.05,0 0,1", "-0.55,-1 -0.5,1", "-0.6,-0.1 1,-0.12"],
    quarters: [{ area: "-0.7,-1 0.7,-1 0.7,1 -0.65,1", turn: 87, gaps: [0.19, 0.24], crooked: 0.4 }],
  },
  soochow: {
    streets: ["0,-1 0,1", "-0.8,0 0.8,0", "-0.45,-0.9 -0.45,0.9"],
    quarters: [{ area: "-0.8,-1 0.8,-1 0.8,1 -0.8,1", turn: 0, gaps: [0.2, 0.22] }],
  },

  // Kyushu
  kagoshima: {
    from: "AMS",
    // The main street follows the shore below the castle hill. South of the river the streets turn.
    streets: [
      "0.75,-1 0.42,-0.5 0.1,-0.1 -0.2,0.12 -0.4,0.45",
      "0.75,-0.75 0.6,-0.3 0.55,0.1 0.6,0.45",
      "-0.45,-1 -0.35,-0.4 -0.2,0.12",
      "-0.4,0.45 -0.25,1.1",
    ],
    quarters: [
      { area: "0.3,-0.75 0.85,-1 0.7,0.5 -0.05,0.25 0,-0.1", turn: -62, gaps: [0.2, 0.22] },
      { area: "-0.95,-0.35 -0.4,-0.3 -0.15,0.2 0.1,0.45 -0.95,0.5", turn: 2, gaps: [0.21, 0.25] },
      { area: "-0.7,0.5 0.4,0.5 0.45,1.1 -0.7,1.1", turn: 24, gaps: [0.21, 0.24] },
    ],
  },
  kumamoto: {
    from: "AMS",
    // The castle hill stays free in the west. Tram streets go round it.
    streets: [
      "-0.75,0.75 -0.5,0.35 -0.15,0.15 0.25,-0.1 0.35,-0.6 0.4,-1",
      "0.25,-0.1 0.55,0.05 0.95,0.2",
      "-0.4,-0.95 -0.42,-0.3 -0.5,0.35",
    ],
    quarters: [
      { area: "-0.1,-1 0.75,-1 0.6,-0.25 0.1,-0.15 0,-0.45", turn: -72, gaps: [0.2, 0.25] },
      { area: "-0.1,0.1 0.3,-0.2 0.6,0 0.1,0.4", turn: -28, gaps: [0.18, 0.2] },
      { area: "-0.85,0.15 -0.2,0.1 0,0.45 -0.8,0.95", turn: -14, gaps: [0.18, 0.2] },
      { area: "0.1,0.4 0.65,0 1,0.1 1,0.9 0.2,0.95", turn: 24, gaps: [0.27, 0.33] },
      { area: "-0.7,-1 -0.15,-1 -0.15,-0.7 -0.4,-0.1 -0.7,-0.1", turn: 82, gaps: [0.22, 0.28] },
    ],
  },
  miyazaki: {
    from: "AMS",
    // Tachibana street runs due north from the great bridge.
    streets: ["0.05,-1.1 0.0,-0.3 -0.04,0.25 -0.1,1.05", "-0.8,-0.15 0.75,-0.15", "0.55,-0.85 0.5,0.25"],
    quarters: [
      { area: "-0.8,-0.5 0.9,-0.5 0.9,0.35 -0.4,0.3", turn: 5, gaps: [0.19, 0.22] },
      { area: "-0.35,-1.05 0.5,-1.05 0.5,-0.5 -0.35,-0.5", turn: 2, gaps: [0.3, 0.34] },
      { area: "-0.7,0.4 0.5,0.45 0.4,1.05 -0.7,1.05", turn: 10, gaps: [0.22, 0.25] },
    ],
  },
  miyakonojo: {
    from: "AMS",
    streets: ["0.35,-1 0.05,-0.35 -0.15,0.2 -0.2,1", "-0.6,0.2 0.8,0.05", "0.2,-0.75 0.9,-0.8"],
    quarters: [
      { area: "-0.6,-0.3 0.85,-0.2 0.85,0.7 -0.6,0.8", turn: -6, gaps: [0.2, 0.22] },
      { area: "0,-1 0.9,-1 0.85,-0.2 -0.2,-0.3", turn: -14, gaps: [0.26, 0.3] },
    ],
  },
  nobeoka: {
    from: "AMS",
    // Three rivers cut the town, and the road crosses all of them.
    streets: ["0.1,-1 0.05,-0.4 -0.05,0.1 -0.02,1", "-0.8,0 0.5,-0.08", "-0.75,0.5 0.4,0.45"],
    quarters: [
      { area: "-0.8,-0.3 0.4,-0.35 0.4,0.25 -0.8,0.3", turn: -4, gaps: [0.2, 0.22] },
      { area: "-0.6,0.4 0.4,0.35 0.4,1 -0.6,1", turn: 2, gaps: [0.24, 0.27] },
    ],
  },
  hitoyoshi: {
    from: "AMS",
    streets: ["-1,0.2 -0.3,0.15 0.3,-0.02 1,-0.1", "0,-0.9 -0.05,-0.2 -0.1,0.15 0.1,1", "-0.9,-0.1 0.6,-0.4"],
    quarters: [
      { area: "-0.9,-0.4 0.9,-0.6 0.9,0.05 -0.9,0.4", turn: -10, gaps: [0.21, 0.26] },
      { area: "-0.4,0.45 0.5,0.35 0.4,1 -0.4,1", turn: 78, gaps: [0.28, 0.32] },
    ],
  },
  kurume: {
    from: "AMS",
    streets: ["-0.9,-0.35 0.1,-0.3 0.95,-0.35", "0.1,-0.95 0.1,0.9", "-0.55,-0.85 -0.5,0.3 -0.2,0.95"],
    quarters: [
      { area: "-0.9,-0.9 0.8,-0.9 0.8,0.15 -0.9,0.2", turn: 2, gaps: [0.19, 0.22] },
      { area: "-0.6,0.2 0.7,0.2 0.6,0.95 -0.4,0.95", turn: 12, gaps: [0.28, 0.32] },
    ],
  },
  yatsushiro: {
    from: "AMS",
    streets: ["-1,0.05 -0.3,0.12 0.35,0.1 1,-0.1", "-0.1,-0.8 0,0.1 0.02,0.8", "0.4,-0.6 0.45,0.4"],
    quarters: [{ area: "-0.6,-0.4 0.95,-0.45 0.8,0.5 -0.6,0.45", turn: 3, gaps: [0.18, 0.22] }],
  },
  nagasaki: {
    from: "AMS",
    // Two valleys: the works along the Urakami in the north, and the old town in the east.
    streets: [
      "-0.25,-1.1 -0.12,-0.6 0.05,-0.15 0.3,0.05 0.75,0.1",
      "0.05,-0.15 0.2,0.35 0.1,0.8",
      "0.3,0.05 0.7,-0.45",
    ],
    quarters: [
      { area: "0.05,-0.2 0.95,-0.3 0.85,0.6 0.15,0.65", turn: 38, gaps: [0.18, 0.21], crooked: 0.45 },
      { area: "-0.45,-1.1 0.1,-1.1 0.1,-0.2 -0.2,-0.25", turn: 76, gaps: [0.2, 0.28] },
      { area: "-0.95,-0.1 -0.35,-0.3 -0.35,0.6 -0.9,0.6", turn: -50, gaps: [0.24, 0.3], crooked: 0.4 },
    ],
  },
  kokura: {
    from: "AMS",
    streets: ["-1,0 -0.3,-0.12 0.35,-0.1 1,-0.35", "-0.1,-0.5 0.02,0.15 -0.05,1", "0.3,-0.5 0.35,0.7"],
    quarters: [
      { area: "-0.5,-0.5 0.8,-0.5 0.8,0.4 -0.5,0.4", turn: 6, gaps: [0.19, 0.22] },
      { area: "-1,-0.3 -0.5,-0.35 -0.5,0.6 -1,0.6", turn: -22, gaps: [0.22, 0.26] },
      { area: "-0.4,0.4 0.6,0.4 0.5,1 -0.3,1", turn: 82, gaps: [0.27, 0.3] },
    ],
  },
  fukuoka: {
    // Hakata, the merchants' town, is square to its harbour. Fukuoka, the castle town, lies along the shore in the west.
    streets: ["-1,0.1 -0.3,0.08 0.1,0 0.45,0.25 0.7,0.5", "0.15,-0.6 0.55,0.45"],
    quarters: [
      { area: "0.05,-0.7 0.75,-0.6 0.85,0.5 0.2,0.5", turn: 58, gaps: [0.18, 0.2] },
      { area: "-1,-0.3 0,-0.3 0.1,0.55 -1,0.55", turn: 4, gaps: [0.2, 0.24] },
      { area: "-0.3,0.55 0.8,0.5 0.7,1 -0.2,1", turn: 20, gaps: [0.28, 0.32] },
    ],
  },

  // Korea
  seoul: {
    // Chongno runs from west to east through the old city, and the wide street from the Capitol goes south past the city
    // hall to the South Gate and the station. Yongsan lies on the way to the river.
    streets: [
      "-0.95,-0.25 -0.4,-0.28 0.2,-0.26 0.95,-0.2",
      "-0.3,-0.75 -0.3,-0.28 -0.28,0.05 -0.38,0.35 -0.3,0.95",
      "-0.28,-0.05 0.2,-0.05 0.9,0.02",
      "0.15,-0.8 0.18,-0.26 0.12,0.2",
    ],
    quarters: [
      { area: "-0.9,-0.85 0.9,-0.8 0.9,-0.26 -0.9,-0.28", turn: 4, gaps: [0.16, 0.18], crooked: 0.8 },
      { area: "-0.9,-0.28 0.9,-0.26 0.9,0.2 -0.9,0.2", turn: 2, gaps: [0.18, 0.22], crooked: 0.4 },
      { area: "-0.8,0.25 0.5,0.3 0.4,1 -0.8,1", turn: 78, gaps: [0.22, 0.26] },
    ],
  },
  pusan: {
    // A long town between the hills and the harbour, with the port and the station on the water side.
    streets: [
      "-0.6,0.75 -0.2,0.45 0.05,0.05 0.25,-0.4 0.55,-0.95",
      "-0.9,0.55 -0.2,0.45",
      "0,0.3 0.3,-0.2 0.6,-0.6",
    ],
    quarters: [
      { area: "-1,0.25 -0.1,0.2 0,0.7 -0.8,1", turn: -18, gaps: [0.18, 0.22] },
      { area: "-0.2,0.1 0.1,-0.5 0.5,-0.5 0.2,0.35", turn: -62, gaps: [0.17, 0.22], crooked: 0.4 },
      { area: "0,-0.5 0.4,-1 0.9,-1 0.5,-0.4", turn: -58, gaps: [0.22, 0.26] },
    ],
  },
  pyongyang: {
    // The old city stands on the west bank of the Taedong, and the straight streets laid out before 1945 lie south of it.
    streets: [
      "0.35,-0.9 0.25,-0.3 0.2,0.2 0,0.9",
      "-0.7,-0.1 0.25,-0.1",
      "-0.45,-0.6 -0.35,0 -0.4,0.8",
      "-0.8,0.4 0.15,0.35",
    ],
    quarters: [
      { area: "-0.3,-0.9 0.4,-0.9 0.3,-0.15 -0.3,-0.15", turn: 74, gaps: [0.16, 0.18], crooked: 0.8 },
      { area: "-0.9,-0.1 0.3,-0.1 0.1,0.95 -0.9,0.95", turn: 0, gaps: [0.22, 0.24] },
    ],
  },
  taegu: {
    // The streets inside the line of the old town wall, and the railway north of them.
    streets: [
      "-0.8,-0.05 0.8,-0.05",
      "0.02,-0.7 0,0.8",
      "-0.4,-0.4 0.4,-0.42 0.42,0.35 -0.42,0.35 -0.4,-0.4",
    ],
    quarters: [
      { area: "-0.42,-0.4 0.42,-0.4 0.42,0.35 -0.42,0.35", turn: 0, gaps: [0.15, 0.17], crooked: 0.7 },
      { area: "-0.95,-0.9 0.95,-0.9 0.95,0.9 -0.95,0.9", turn: 3, gaps: [0.24, 0.28], crooked: 0.2 },
    ],
  },
  taejon: {
    // A town of the railway: one wide street runs from the station to the west.
    streets: ["0.75,-0.05 0,0 -0.9,0.08", "0.1,-0.8 0.12,0.85"],
    quarters: [{ area: "-0.85,-0.85 0.75,-0.85 0.8,0.85 -0.85,0.85", turn: -4, gaps: [0.21, 0.24] }],
  },
  inchon: {
    // The old foreign quarters on the hill over the tidal harbour, and the road to Seoul.
    streets: ["-0.8,0.1 -0.2,0 0.3,-0.05 1,-0.2", "-0.3,-0.6 -0.25,0.6", "0.3,-0.7 0.3,0.6"],
    quarters: [
      { area: "-0.9,-0.4 -0.1,-0.4 -0.1,0.5 -0.9,0.5", turn: -8, gaps: [0.17, 0.2] },
      { area: "-0.1,-0.8 0.9,-0.8 0.9,0.7 -0.1,0.7", turn: -14, gaps: [0.21, 0.25], crooked: 0.5 },
    ],
  },
  wonsan: {
    // Along the shore of the bay, between the station and the port.
    streets: ["-0.7,-0.8 -0.1,-0.3 0.3,0.2 0.5,0.9", "-0.7,0.3 0.3,0.2"],
    quarters: [{ area: "-0.8,-0.9 0,-0.7 0.6,0.9 -0.7,0.9", turn: 52, gaps: [0.2, 0.24], crooked: 0.3 }],
  },
  kaesong: {
    // An old capital: roofs of tiles in crooked lanes round the crossing at the South Gate.
    streets: ["-0.8,0 0,0.02 0.8,-0.05", "0,-0.8 0,0.8"],
    quarters: [{ area: "-0.9,-0.9 0.9,-0.9 0.9,0.9 -0.9,0.9", turn: 6, gaps: [0.16, 0.18], crooked: 1 }],
  },

  // Vietnam
  hue: {
    // The Perfume River runs across the middle. The square citadel lies north of it, and the French quarter south.
    streets: [
      "-1,0.28 -0.2,0.16 0.4,0.2 1,-0.1",
      "-1,0.42 -0.1,0.32 0.5,0.36 1,0.3",
      "0.12,0.16 0.05,1",
      "0.5,-1 0.42,0.2",
    ],
    quarters: [
      { area: "-0.95,-0.9 0.4,-0.9 0.4,0.14 -0.95,0.2", turn: -4, gaps: [0.22, 0.24] },
      { area: "0.4,-0.9 1,-0.9 1,-0.15 0.45,0.15", turn: -20, gaps: [0.15, 0.17], crooked: 0.5 },
      { area: "-0.8,0.4 0.9,0.35 0.8,0.95 -0.7,0.95", turn: 8, gaps: [0.26, 0.28] },
    ],
  },
  danang: {
    // Bach Dang street follows the river, and the straight streets of the French town run back from it.
    streets: ["0.5,-1 0.55,0 0.4,1", "-1,-0.1 0.55,-0.05", "-0.05,-0.9 0.05,0.95", "-0.9,0.5 0.45,0.45"],
    quarters: [
      { area: "0,-0.95 0.55,-0.95 0.55,0.9 0.05,0.9", turn: 88, gaps: [0.18, 0.2] },
      { area: "-1,-0.9 0,-0.9 0.05,0.9 -1,0.9", turn: 4, gaps: [0.24, 0.27], crooked: 0.35 },
    ],
  },
  saigon: {
    // The river is in the east. Boulevards run from it up to the palace and the cathedral, and Cholon has its own streets in the west.
    streets: [
      "0.95,-0.7 0.6,0 0.45,0.4 -0.1,0.62 -1,0.7",
      "0.62,0.1 0.1,-0.45 -0.2,-0.95",
      "0.45,0.38 -0.1,-0.2 -0.45,-0.7",
      "-1,0.4 -0.3,0.3 0.45,0.38",
      "0.75,-0.3 -0.1,0.35",
    ],
    quarters: [
      { area: "0.8,-0.8 0.6,0.05 0.45,0.4 -0.15,0.4 -0.4,-0.7 0.1,-1", turn: 44, gaps: [0.19, 0.22] },
      { area: "-1,0.1 -0.2,0.2 -0.1,0.7 -1,0.8", turn: 6, gaps: [0.15, 0.18], crooked: 0.4 },
      { area: "-1,-0.9 -0.4,-0.8 -0.2,0.15 -1,0.1", turn: 30, gaps: [0.24, 0.28], crooked: 0.7 },
    ],
  },
  quinhon: {
    // A spit of sand between the bay and the sea, with the port at its end.
    streets: ["-1,-0.2 -0.1,0 0.8,-0.3", "-0.4,0.55 0.3,0.35 0.8,-0.3", "0.1,-0.4 0.2,0.4"],
    quarters: [{ area: "-0.9,-0.4 0.9,-0.6 0.8,0.4 -0.6,0.7", turn: -12, gaps: [0.19, 0.22], crooked: 0.2 }],
  },
  nhatrang: {
    // The avenue along the beach, and the old town by the mouth of the river in the north.
    streets: ["0.6,-0.95 0.65,0 0.55,1", "-1,-0.35 0.1,-0.3 0.62,-0.2", "-0.1,-0.8 0,0.9"],
    quarters: [
      { area: "-0.7,-0.9 0.6,-0.9 0.6,-0.1 -0.7,-0.1", turn: 8, gaps: [0.18, 0.2], crooked: 0.4 },
      { area: "-0.6,-0.1 0.65,-0.1 0.55,0.9 -0.5,0.9", turn: 86, gaps: [0.24, 0.28] },
    ],
  },
  kontum: {
    // A small grid north of the Dak Bla, on the road from Pleiku.
    streets: ["-0.35,1 -0.25,0.3 -0.1,-1", "-0.9,0.35 0.9,0.3", "0.4,-0.7 0.4,0.35"],
    quarters: [{ area: "-0.8,-0.7 0.85,-0.7 0.85,0.42 -0.8,0.45", turn: -3, gaps: [0.2, 0.22] }],
  },
  pleiku: {
    // A market town on a hill, where the roads from Kontum, An Khe and Ban Me Thuot meet.
    streets: ["0,-1 0,0", "0,0 1,0.1", "0,0 -0.15,1", "0,0 -0.9,-0.2"],
    quarters: [{ area: "-0.8,-0.8 0.8,-0.8 0.8,0.8 -0.8,0.8", turn: 10, gaps: [0.23, 0.26], crooked: 0.45 }],
  },
  quangtri: {
    // The square citadel with its moat in the middle, the river west of it, and the road to Hue south of it.
    streets: [
      "-0.7,-0.95 -0.62,0 -0.7,0.95",
      "-0.65,0.6 0.2,0.62 1,0.75",
      "0.55,-0.7 0.55,0.65",
      "-0.63,-0.55 0.55,-0.5",
    ],
    quarters: [{ area: "-0.6,-0.9 0.9,-0.9 0.9,0.85 -0.65,0.85", turn: 2, gaps: [0.24, 0.26] }],
  },

  // Egypt and Libya
  alexandria: {
    from: "AMS",
    // The curved front of the Eastern Harbour, the street that is as old as the city, and the canal behind.
    streets: [
      "-0.62,-0.8 -0.45,-0.45 -0.2,-0.3 0.1,-0.4 0.35,-0.45 1.1,-0.65",
      "-1,0.35 -0.45,0.05 0,-0.1 0.5,-0.2 1.1,-0.3",
      "-0.45,0.05 -0.6,-0.35 -0.62,-0.8",
      "-0.3,0.55 0.1,0.45 0.6,0.45 1,0.3",
    ],
    quarters: [
      { area: "-0.9,-1 -0.4,-0.9 -0.35,-0.25 -0.7,0", turn: -66, gaps: [0.16, 0.17], crooked: 0.8 },
      { area: "-0.4,-0.3 1.1,-0.65 1.1,0.0 -0.35,0.2", turn: -12, gaps: [0.19, 0.24] },
      { area: "-1,0.1 -0.35,0.1 0.1,0.8 -1,0.7", turn: 6, gaps: [0.2, 0.22], crooked: 0.4 },
      { area: "-0.3,0.2 1,0 1,0.6 0,0.8", turn: 8, gaps: [0.26, 0.3] },
    ],
  },
  cairo: {
    from: "AMS",
    // The Nile is in the west. Streets of the 1860s fan out from squares, and the old city keeps its crooked lanes.
    streets: [
      "-0.62,-0.9 -0.5,-0.3 -0.5,0.2 -0.42,0.9",
      "-0.5,0.05 -0.1,-0.05 0.05,-0.08 0.6,-0.12",
      "0.02,-0.08 0.25,0.25 0.5,0.55",
      "0.05,-0.08 0,-0.5 0.25,-1",
      "0.38,-0.85 0.33,-0.1 0.4,0.5",
      "-0.4,0.75 -0.1,0.35 0.02,-0.08",
    ],
    quarters: [
      { area: "-0.6,-0.6 0,-0.65 0.02,-0.05 -0.55,0.1", turn: -24, gaps: [0.2, 0.24] },
      {
        area: "0.05,-0.85 0.75,-0.8 0.75,0.6 0.35,0.55 0.05,-0.05",
        turn: 84,
        gaps: [0.15, 0.16],
        crooked: 1,
      },
      { area: "-0.5,0.15 0,-0.05 0.4,0.55 -0.35,0.9", turn: 48, gaps: [0.19, 0.22], crooked: 0.5 },
      { area: "-0.6,-1.1 0.3,-1.1 0,-0.65 -0.6,-0.6", turn: 2, gaps: [0.2, 0.22] },
    ],
  },
  derna: {
    from: "AMS",
    // Dense old quarters on both banks of the wadi, and gardens and barracks around them.
    streets: ["-1,-0.1 -0.2,-0.02 0.35,0.15 1,0.4", "0.3,-0.7 0.12,0 0,0.7"],
    quarters: [
      { area: "-0.4,-0.35 0.6,-0.2 0.5,0.45 -0.4,0.35", turn: 18, gaps: [0.15, 0.16], crooked: 0.7 },
      { area: "-1,-0.4 -0.4,-0.4 -0.4,0.3 -1,0.2", turn: 8, gaps: [0.28, 0.3] },
    ],
  },
  tobruk: {
    // A small Italian town on the north side of the harbour, in steps down to the quay.
    streets: ["-0.8,0.1 0,0.12 0.8,0.28", "0,-0.45 0.02,0.4"],
    quarters: [{ area: "-0.7,-0.5 0.7,-0.4 0.75,0.45 -0.7,0.35", turn: 12, gaps: [0.17, 0.2] }],
  },
  benghazi: {
    // The old town, between the sea and the salt lake, and the Italian avenues south of it.
    streets: ["-0.6,-0.6 -0.2,-0.1 0.1,0.3 0.5,0.9", "-0.7,0.1 -0.2,-0.1 0.4,-0.4", "0.1,0.3 1,0.1"],
    quarters: [
      { area: "-0.8,-0.7 0.1,-0.8 0.35,-0.2 -0.3,0.25", turn: 50, gaps: [0.15, 0.17], crooked: 0.5 },
      { area: "-0.6,0.2 0.8,-0.2 0.9,0.6 0,0.95", turn: 55, gaps: [0.23, 0.27] },
    ],
  },

  // Burma
  rangoon: {
    from: "1912",
    // Squares along the river, laid out by the British in 1852, and wide roads north to the Shwedagon.
    streets: [
      "-1.05,0.3 -0.4,0.45 0.4,0.5 1.05,0.62",
      "-0.05,0.75 -0.05,0.2 -0.1,-0.4 -0.2,-1.05",
      "-0.95,0.0 0.8,0.2",
      "-0.75,-0.95 -0.55,0.35",
    ],
    quarters: [
      { area: "-1,0.12 1.05,0.22 1.05,0.85 -1,0.72", turn: 5, gaps: [0.17, 0.15] },
      { area: "-0.9,-1 0.2,-1 0.15,0.1 -0.9,0", turn: -22, gaps: [0.36, 0.42] },
    ],
  },
  mandalay: {
    // Mindon's city of 1857 is all squares. The palace is in the north-east.
    streets: ["-1,0.1 1,0.1", "-0.15,-1 -0.15,1", "0.4,0.1 0.4,1", "-0.6,-0.8 -0.6,0.9"],
    quarters: [{ area: ALL, turn: 0, gaps: [0.22, 0.22] }],
  },
  moulmein: {
    streets: ["-0.15,-1 -0.1,0 -0.15,1", "0.25,-0.9 0.25,0.9"],
    quarters: [{ area: "-0.5,-1 0.5,-1 0.5,1 -0.5,1", turn: 88, gaps: [0.2, 0.26] }],
  },

  // Malaya
  singapore: {
    // After a town map of the 1930s (National University of Singapore, Historical Maps) and the survey sheet of 1935. Beach Road and North Bridge Road run
    // along the sea, Serangoon Road and Orchard Road go inland, and Chinatown lies over the river. The shore of our map runs
    // more to the west here than the real one, and Chinatown is turned with it.
    streets: [
      "0.1,0.3 0.42,-0.02 0.95,-0.5",
      "-0.02,0.12 0.25,-0.15 0.8,-0.65",
      "0.12,-0.1 0.14,-0.55 0.3,-1.1",
      "0.15,-0.05 -0.15,-0.32 -0.6,-0.5 -1.1,-0.65",
      "-0.02,0.12 -0.35,0.24 -0.9,0.27",
      "0,0.25 -0.4,0.25 -1.1,0.27",
      "-0.1,0.02 -0.5,-0.06 -1.1,-0.12",
      "0.5,-0.4 0.95,-0.75 1.3,-0.9",
    ],
    quarters: [
      { area: "0,0.12 0.12,0.4 1.1,-0.5 0.75,-0.85 0.1,-0.15", turn: -44, gaps: [0.18, 0.2] },
      { area: "0,-0.2 0.55,-0.6 0.45,-1.1 0,-1", turn: -80, gaps: [0.18, 0.2] },
      { area: "-1.1,0.12 0.05,0.12 0.15,0.6 -1.1,0.6", turn: 6, gaps: [0.19, 0.23] },
      { area: "-1.1,-0.95 0,-0.6 0.05,0.05 -1.1,0.12", turn: 24, gaps: [0.27, 0.34], crooked: 0.5 },
    ],
    water: ["-0.8,0.02 -0.7,0.1 -0.5,0.06 -0.3,0.14 -0.12,0.12 0,0.2 0.08,0.3 0.1,0.45 0.1,0.8"],
    dense: 1.7,
  },
  penang: {
    // George Town fills the corner of the island: Light Street and Beach Street meet at the fort.
    streets: [
      "0.55,-0.6 0.5,0 0.3,0.8",
      "0.55,-0.6 -0.1,-0.55 -1,-0.65",
      "0.5,-0.15 0,-0.05 -0.4,0.15",
      "-0.1,-0.55 -0.35,0.2 -0.6,0.9",
    ],
    quarters: [
      { area: "-0.2,-0.7 0.65,-0.7 0.45,0.7 -0.5,0.4", turn: 14, gaps: [0.18, 0.2] },
      { area: "-1,-0.7 -0.2,-0.65 -0.5,0.5 -1,0.6", turn: 20, gaps: [0.3, 0.36] },
    ],
  },
  lumpur: {
    // Batu Road runs north from the place where the two rivers meet. High Street and Petaling Street run south.
    streets: ["0,0 -0.05,-0.4 -0.2,-1", "0,0 0.1,0.45 0.2,1", "0,0 0.5,-0.2 1,-0.25"],
    quarters: [
      { area: "-0.1,0 0.5,-0.1 0.5,0.7 0.05,0.7", turn: 76, gaps: [0.17, 0.2] },
      { area: "-0.35,-1 0.35,-1 0.25,-0.1 -0.2,-0.1", turn: 80, gaps: [0.22, 0.25] },
      { area: "-1,-0.6 -0.35,-0.6 -0.25,0.5 -1,0.6", turn: 30, gaps: [0.36, 0.4], crooked: 0.6 },
    ],
  },
  ipoh: {
    // Old Town on the west bank of the Kinta, and New Town on the east.
    streets: ["-0.9,0 0,0.02 0.95,0.08", "-0.35,-0.7 -0.32,0.7", "0.3,-0.7 0.35,0.75"],
    quarters: [{ area: "-0.7,-0.7 0.8,-0.7 0.8,0.7 -0.7,0.7", turn: 6, gaps: [0.18, 0.21] }],
  },
  malacca: {
    streets: ["-0.8,-0.45 -0.2,-0.1 0,0.05", "0,0.05 0.35,0.35 0.8,0.7", "0,0.05 0.2,-0.8"],
    quarters: [
      { area: "-0.8,-0.7 0.1,-0.4 0.1,0.15 -0.7,0", turn: 32, gaps: [0.16, 0.24] },
      { area: "0,-0.2 0.8,0 0.8,0.8 0.2,0.4", turn: 40, gaps: [0.3, 0.34] },
    ],
  },

  // Holland
  arnhem: {
    // The road from the bridge goes up to the Velperplein. The old town lies west of it, inside a ring of boulevards.
    streets: [
      "0.12,0.8 0.12,0.3 0.15,-0.05 0.55,-0.25 1.1,-0.45",
      "-1.1,0.2 -0.6,0.02 -0.35,-0.05",
      "-0.6,0.42 0.12,0.42 0.8,0.5",
      "0.15,-0.05 0.1,-0.5 0.2,-1",
    ],
    rings: [[0.36, 170, 350]],
    quarters: [
      { area: "-0.35,-0.15 0.1,-0.2 0.1,0.42 -0.4,0.42", turn: 82, gaps: [0.15, 0.17], crooked: 0.5 },
      { area: "0.15,-0.9 0.95,-0.9 0.95,-0.45 0.2,-0.12", turn: -26, gaps: [0.21, 0.25] },
      { area: "-1,-0.7 -0.1,-0.7 -0.4,-0.1 -1,0", turn: -12, gaps: [0.28, 0.32] },
      { area: "0.2,-0.05 1,-0.35 1,0.45 0.15,0.42", turn: 4, gaps: [0.23, 0.27] },
    ],
  },
  nijmegen: {
    // The Waal is in the north. Boulevards where the walls were make a bow from the bridge to the Keizer Karelplein, and
    // roads fan out from there.
    streets: [
      "0.45,-0.6 0.4,-0.3 0.15,0.05 -0.1,0.15 -0.4,0.08",
      "0.15,-0.4 -0.05,-0.15 -0.1,0.15",
      "-0.1,0.15 -0.05,1",
      "-0.1,0.15 0.5,0.9",
      "-0.1,0.15 -0.75,0.75",
      "0.4,-0.3 1.1,-0.05",
    ],
    quarters: [
      { area: "-0.45,-0.45 0.4,-0.5 0.2,0 -0.4,0.05", turn: -24, gaps: [0.15, 0.17], crooked: 0.6 },
      { area: "-0.1,0.2 1,0 0.9,0.95 0,0.95", turn: 40, gaps: [0.23, 0.28] },
      { area: "-1,0.1 -0.2,0.15 -0.1,0.95 -0.9,0.95", turn: -42, gaps: [0.23, 0.28] },
    ],
  },
  eindhoven: {
    // Six villages that grew together along their roads. The Philips works are west of the middle.
    streets: [
      "0,-0.35 0.02,0.3 0.15,1",
      "0,-0.35 -0.1,-1",
      "0,-0.2 0.7,-0.75",
      "0,0.1 -0.6,-0.1 -1.1,-0.2",
      "0.03,0.3 0.9,0.35",
      "0,0.15 -0.6,0.8",
    ],
    quarters: [
      { area: "-0.3,-0.35 0.35,-0.35 0.35,0.4 -0.3,0.4", turn: 86, gaps: [0.17, 0.2], crooked: 0.3 },
      { area: "-1,-0.8 -0.3,-0.8 -0.3,0.1 -1,0.1", turn: -14, gaps: [0.24, 0.28] },
      { area: "0.35,-0.6 1,-0.6 1,0.6 0.35,0.6", turn: 12, gaps: [0.27, 0.33] },
    ],
  },
  hertogenbosch: {
    // Three streets meet at the market, and the walls make a triangle around them.
    streets: [
      "0,0 0.45,0.12 0.95,0.25",
      "0,0 -0.25,0.5 -0.4,1",
      "0,0 -0.02,-0.5 0.1,-1",
      "-0.05,0 -0.7,-0.15",
    ],
    quarters: [
      { area: "0.05,-0.8 0.9,0.2 0.3,0.6 -0.5,0.9 -0.5,-0.2", turn: 14, gaps: [0.18, 0.21], crooked: 0.6 },
    ],
  },

  // Russia
  moscow: {
    from: "1893",
    // The Kremlin in the middle, the boulevards, the Garden Ring, and the old high roads out of the city.
    streets: [
      "-0.1,-0.12 -0.32,-0.42 -0.75,-1",
      "-0.15,0.02 -0.55,0.08 -1.15,0.15",
      "0.12,-0.12 0.4,-0.32 1.1,-0.75",
      "0.18,0.02 0.6,0.12 1.15,0.3",
      "0.02,-0.16 0.1,-0.6 0.2,-1.1",
      "0.05,0.18 0.05,0.6 -0.02,1.1",
      "-0.08,0.18 -0.35,0.6 -0.65,1",
      "-0.15,-0.05 -0.55,-0.25 -1,-0.45",
    ],
    rings: [
      [0.26, 190, 350],
      [0.4, 165, 380],
      [0.55, 0, 360],
      [0.7, 0, 360],
      [0.88, 0, 360],
    ],
    quarters: [],
  },
  smolensk: {
    // One street climbs from the bridge through the old town, inside the great wall south of the Dnieper.
    streets: ["0.05,-0.8 0.05,-0.2 0,0.3 -0.1,0.9", "-0.9,-0.3 0.05,-0.28 0.95,-0.35", "-0.65,0.35 0.6,0.3"],
    quarters: [
      { area: "-0.75,-0.3 0.8,-0.3 0.65,0.6 -0.6,0.8", turn: 6, gaps: [0.21, 0.25], crooked: 0.45 },
      { area: "-0.8,-1 0.8,-1 0.8,-0.5 -0.8,-0.5", turn: -4, gaps: [0.24, 0.28], crooked: 0.2 },
    ],
  },
  minsk: {
    // Sovetskaya street runs slantwise through a town of squares.
    streets: ["-0.9,0.65 0,0 0.95,-0.75", "-0.6,-0.65 0.1,0.1 0.6,0.75", "-0.3,0.75 0.6,0.1"],
    quarters: [{ area: "-0.8,-0.5 0.5,-0.9 0.9,0.4 -0.3,0.9", turn: -38, gaps: [0.21, 0.24] }],
  },
  riga: {
    // The old town on the Daugava, and Brivibas street north-east through the boulevards.
    streets: [
      "-0.35,0.35 0.1,-0.05 0.8,-0.85",
      "-0.55,-0.4 -0.35,0.35 0.15,0.8",
      "-0.35,-0.65 0.1,-0.05 0.5,0.55",
    ],
    quarters: [
      { area: "-0.65,-0.35 -0.2,-0.4 0.15,0.1 0,0.6 -0.35,0.4", turn: -40, gaps: [0.14, 0.16], crooked: 0.7 },
      { area: "-0.2,-0.6 0.6,-1 1,-0.3 0.4,0.6", turn: -48, gaps: [0.21, 0.24] },
    ],
  },

  // Finland and the Soviet north, all from general knowledge
  viipuri: {
    // The castle stands on its island in the west, the old town with its crooked lanes on the cape beside it. East of them
    // lies the straight town of the 1860s round the Torkkeli park, with the station in the north.
    streets: [
      "-0.95,-0.35 -0.55,-0.15 -0.1,0 0.5,0.12 1,0.3",
      "0.05,-0.9 0,-0.4 -0.05,0 -0.1,0.6",
      "-0.1,-0.45 0.45,-0.35 0.95,-0.3",
      "0.45,-0.7 0.4,-0.1 0.35,0.7",
    ],
    quarters: [
      { area: "-0.65,-0.45 -0.12,-0.4 -0.12,0.45 -0.6,0.35", turn: 14, gaps: [0.14, 0.16], crooked: 0.9 },
      { area: "-0.1,-0.85 0.95,-0.75 0.95,0.75 -0.1,0.7", turn: 8, gaps: [0.21, 0.24] },
    ],
  },
  helsinki: {
    // The Esplanades run from the South Harbour to the wide road that leaves for the north-west past the station. The blocks
    // of Engel's town by the cathedral are square, and those in the south-west stand at another angle.
    streets: [
      "0.5,0.1 -0.1,0.22",
      "0.52,0.16 -0.08,0.28",
      "-0.02,0.35 -0.15,0.05 -0.3,-0.4 -0.5,-1",
      "-0.05,0.02 0.6,-0.1",
      "0.1,0 0.2,-0.45 0.35,-1",
      "-0.05,0.3 -0.35,0.55 -0.6,0.9",
    ],
    quarters: [
      { area: "-0.1,-0.25 0.75,-0.35 0.8,0.05 -0.05,0.2", turn: -11, gaps: [0.17, 0.2] },
      { area: "-0.8,-0.1 -0.15,0.1 -0.05,0.35 -0.4,0.95 -0.9,0.7", turn: 38, gaps: [0.18, 0.21] },
      { area: "-0.05,0.3 0.5,0.2 0.5,0.9 -0.3,0.9", turn: -16, gaps: [0.19, 0.22] },
      { area: "0.1,-1 0.8,-1 0.75,-0.4 0.2,-0.35", turn: 24, gaps: [0.21, 0.25] },
      { area: "-0.95,-0.9 -0.5,-0.95 -0.25,-0.3 -0.9,-0.2", turn: 66, gaps: [0.21, 0.25] },
    ],
  },
  leningrad: {
    // Three straight streets start at the Admiralty, and the canals and the Garden Street cross them in half circles. The
    // lines of Vasilyevsky Island lie over the river in the north-west.
    streets: [
      "-0.2,-0.1 0.3,0.05 0.9,0.2",
      "-0.2,-0.1 0.15,0.3 0.4,0.65",
      "-0.2,-0.1 -0.1,0.35 -0.1,0.9",
      "0.3,0.05 0.3,-0.75",
      "0.4,0.65 0.35,1",
      "-0.3,-0.35 -0.2,-0.9",
    ],
    rings: [
      [0.38, -20, 100],
      [0.62, -20, 100],
    ],
    quarters: [
      { area: "-0.2,-0.2 0.95,-0.1 0.95,0.4 0.35,0.35 -0.2,-0.05", turn: 15, gaps: [0.18, 0.21] },
      { area: "-0.2,-0.05 0.35,0.35 0.4,1 -0.6,0.9 -0.55,0.1", turn: 52, gaps: [0.18, 0.21] },
      { area: "-1,-0.6 -0.45,-0.5 -0.4,-0.05 -1,0.1", turn: -28, gaps: [0.17, 0.24] },
      { area: "-0.4,-1 0.4,-1 0.3,-0.4 -0.35,-0.35", turn: -12, gaps: [0.21, 0.24] },
    ],
  },
  oulu: {
    // Straight streets south of the river mouth, laid out after the fire of 1822, with the market on the water.
    streets: ["-0.5,-0.5 0.6,0.55", "-0.75,-0.2 0.3,0.85", "0.35,-0.45 -0.45,0.5"],
    quarters: [{ area: "-0.7,-0.6 0.2,-0.8 0.95,0.3 0.3,0.95 -0.9,0.2", turn: 44, gaps: [0.21, 0.24] }],
  },
  petrozavodsk: {
    // The main street comes down from the station to Lake Onega. South of the river is the works that gave the town its name.
    streets: ["-0.8,-0.15 0,-0.1 0.75,0.05", "0.45,-0.8 0.35,0 0.3,0.8", "-0.15,-0.7 -0.1,0.6"],
    quarters: [
      { area: "-0.9,-0.8 0.6,-0.8 0.6,0.2 -0.9,0.15", turn: 7, gaps: [0.22, 0.26] },
      { area: "-0.8,0.25 0.6,0.3 0.5,0.95 -0.7,0.95", turn: 22, gaps: [0.24, 0.28], crooked: 0.4 },
    ],
  },
  sortavala: {
    // On both sides of a narrow bay of Lake Ladoga, with the square by the shore.
    streets: ["-0.8,-0.2 0,-0.05 0.8,0.1", "0,-0.75 0,0.7", "-0.4,-0.6 -0.35,0.4"],
    quarters: [{ area: "-0.8,-0.8 0.8,-0.75 0.85,0.7 -0.75,0.6", turn: 10, gaps: [0.21, 0.24] }],
  },
  kuopio: {
    // A plain chessboard on its cape, where every second street was a narrow lane for people on foot.
    streets: ["-0.8,0 0.85,0", "0,-0.8 0,0.8"],
    quarters: [{ area: "-0.85,-0.85 0.9,-0.85 0.9,0.85 -0.85,0.85", turn: 0, gaps: [0.19, 0.19] }],
  },
};
