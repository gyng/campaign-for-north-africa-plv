// The names of seas, regions and features, lettered as map makers do it: water sloped, land upright.
import * as THREE from "three";
import type { NameKind, NameRow } from "../../sim/core.ts";
import type { Settings } from "../../ui/settings.ts";
import type { Ground } from "../ground.ts";
import type { Marks } from "../land/town.ts";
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
const HUGE: Record<NameKind, number> = { sea: 64, region: 58, sand: 54, hills: 50, place: 42, well: 42 };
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

/**
 * Printed over the land, where the ground shows through: full ink, and more paper round each letter. Regions and hills are
 * fainter, for the names of towns lie on them.
 */
const OVER = PRINT.map((i, kind) =>
  KINDS[kind] === "region" || KINDS[kind] === "hills"
    ? { ...i, strong: 0.68, soft: 0.3 }
    : { ...i, strong: 1, soft: 0.85 },
);

/** The names of landmarks hang over the roofs, and are only there for who comes close. */
const OVER_ROOFS = 0.16;
const CLOSE = 22;

export class Names {
  private letters: Letters;
  private marks: Letters;
  private inks = LAND;
  readonly group = new THREE.Group();

  constructor(glyphs: Glyphs, ground: Ground, rows: NameRow[], marks: Marks, edge: [number, number]) {
    const height = (x: number, z: number) => Math.max(ground.land.smooth.at(x, z), 0);
    this.letters = new Letters(glyphs, height, LAND, edge);
    this.marks = new Letters(glyphs, (x, z) => height(x, z) + OVER_ROOFS, LAND);
    for (const { text, kind, size, points } of rows) {
      // Capitals may stand far apart. Small letters have to stay together to make a word.
      const most = text === text.toUpperCase() ? 1.6 : 0.34;
      const style = { face: HAND[kind], ink: KINDS.indexOf(kind), gap: 0.03, huge: HUGE[kind] };
      const mark = marks.get(text);
      const [[x, z]] = points;
      // In the middle of a town its own name is in the way.
      if (mark?.inside) continue;
      if (mark) this.marks.line(text, mark.x, mark.z + mark.r + size * 1.6, size, style, 0.5);
      else if (points.length > 1) this.letters.along(text, points, size, style, most);
      else this.letters.line(text, x, z, size, style, 0.5);
    }
    this.group.add(this.letters.finish(), this.marks.finish());
  }
  update(map: Settings["map"], night: number, far: number) {
    const inks = { land: LAND, both: OVER, paper: PRINT }[map];
    if (inks !== this.inks) for (const l of [this.letters, this.marks]) l.dye(inks);
    this.inks = inks;
    for (const l of [this.letters, this.marks]) l.update(map === "land" ? night : 0, false);
    this.marks.mesh.visible = far < CLOSE;
  }
}
