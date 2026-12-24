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

export { STREETS as SKETCHES } from "./made/streets.ts";
