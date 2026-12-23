// The names of seas, regions and features, lettered as map makers do it: water sloped, land upright.
import type { NameKind, NameRow } from "../../sim/core.ts";
import type { Ground } from "../ground.ts";
import type { Face, Glyphs } from "./glyphs.ts";
import { type Ink, Letters } from "./letters.ts";

const KINDS: NameKind[] = ["sea", "region", "sand", "hills", "place", "well"];
export const HAND: Record<NameKind, Face> = {
  sea: "italic",
  region: "roman",
  sand: "italic",
  hills: "roman",
  place: "roman",
  well: "italic",
};
/** Pixels at which a name has grown too big to be read at a glance. */
const HUGE: Record<NameKind, number> = { sea: 96, region: 96, sand: 80, hills: 70, place: 42, well: 42 };
const land = { halo: "#f3dcae", soft: 0.42, night: "#ead9b4" };
const water = { ink: "#d9ecec", halo: "#0c3646", soft: 0.3, night: "#b9d0d2" };
/** On the land itself, in the order of the kinds. */
const LAND: Ink[] = [
  { ...water, strong: 0.7 },
  { ink: "#3d2814", strong: 0.76, ...land },
  { ink: "#5a3413", strong: 0.68, ...land },
  { ink: "#f0e4bf", strong: 0.85, halo: "#1d1c0e", soft: 0.45, night: "#ead9b4" },
  { ink: "#2e1f10", strong: 0.88, ...land, soft: 0.6 },
  { ink: "#1f4c63", strong: 0.9, ...land, soft: 0.6 },
];
/** Printed: black for land, blue for water, brown for sand. */
const PRINT: Ink[] = [
  { ink: "#23657e", strong: 0.85, halo: "#c3d6d2", soft: 0.35 },
  { ink: "#2a231c", strong: 0.82, halo: "#f3ead2", soft: 0.5 },
  { ink: "#7a4a2c", strong: 0.9, halo: "#f3ead2", soft: 0.5 },
  { ink: "#4a2f1c", strong: 0.9, halo: "#f3ead2", soft: 0.5 },
  { ink: "#1d1a17", strong: 0.95, halo: "#f3ead2", soft: 0.75 },
  { ink: "#23657e", strong: 1, halo: "#f3ead2", soft: 0.75 },
];

export class Names {
  private letters: Letters;
  private paper = false;
  readonly mesh;

  constructor(glyphs: Glyphs, ground: Ground, rows: NameRow[]) {
    this.letters = new Letters(glyphs, (x, z) => Math.max(ground.land.smooth.at(x, z), 0), LAND);
    for (const { text, kind, size, points } of rows) {
      // Capitals may stand far apart. Small letters have to stay together to make a word.
      const most = text === text.toUpperCase() ? 1.6 : 0.34;
      const style = { face: HAND[kind], ink: KINDS.indexOf(kind), gap: 0.03, huge: HUGE[kind] };
      const [[x, z]] = points;
      if (points.length > 1) this.letters.along(text, points, size, style, most);
      else this.letters.line(text, x, z, size, style, 0.5);
    }
    this.mesh = this.letters.finish();
  }
  update(paper: boolean, night: number) {
    if (paper !== this.paper) this.letters.dye(paper ? PRINT : LAND);
    this.paper = paper;
    this.letters.update(paper ? 0 : night);
  }
}
