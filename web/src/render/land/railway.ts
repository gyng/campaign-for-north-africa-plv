// What stands beside the railway. The track side is to the south, at +z. A station is about a hall and its platform long.
import { type Dyes, gable, hip, WHITE } from "./buildings.ts";
import { Kit } from "./kit.ts";

const PLANK = "#6b5540";
const COAL = "#242322";
const BRICK = "#7d4a3a";
const SLATE = "#5b5f62";

/** Doors and windows along the front and the back. */
function holes(kit: Kit, w: number, d: number, n: number, colour: string, y = 0.12, tall = 0.16, x = 0) {
  for (const s of [-1, 1])
    for (let k = 0; k < n; k++)
      kit.box([(w / n) * 0.4, tall, 0.02], [x + ((k + 0.5) / n - 0.5) * w * 0.94, y, (s * d) / 2], colour);
}
/** A platform in front, and a clock over the door. */
function front(kit: Kit, { mole, iron }: Dyes, w: number, z: number, clock: number) {
  kit.box([w, 0.07, 0.26], [0, 0, z + 0.13], mole);
  kit.box([0.11, 0.11, 0.02], [0, clock, z + 0.03], "#f5efdc");
  kit.box([0.02, 0.05, 0.025], [0, clock + 0.05, z + 0.032], iron);
}
/** A roof on posts over a platform. */
function awning(kit: Kit, w: number, z: number, colour: string, post: string, y = 0.33) {
  kit.box([w, 0.03, 0.24], [0, y, z + 0.13], colour);
  const n = Math.max(Math.round(w / 0.4), 1);
  for (let k = 0; k <= n; k++) kit.box([0.025, y, 0.025], [(k / n - 0.5) * w * 0.94, 0, z + 0.21], post);
}

export const RAILWAY = {
  /** Egypt and Libya: white, flat, with an arcade and a hall that is a little higher. */
  stopDesert: (d: Dyes) => {
    const kit = new Kit();
    kit.box([1.5, 0.36, 0.4], [0, 0, 0]);
    kit.box([1.4, 0.02, 0.3], [0, 0.36, 0], d.roof);
    kit.box([0.46, 0.56, 0.48], [0, 0, 0]);
    kit.box([0.36, 0.02, 0.38], [0, 0.56, 0], d.roof);
    for (const x of [-0.19, 0, 0.19]) kit.box([0.06, 0.07, 0.06], [x, 0.56, 0.2]);
    holes(kit, 1.5, 0.4, 9, d.shade, 0.04, 0.22);
    front(kit, d, 1.9, 0.22, 0.4);
    return kit.done();
  },
  /** Malaya and Burma: on low piers, with wide eaves against sun and rain, and a gable over the way in. */
  stopJungle: (d: Dyes) => {
    const kit = new Kit();
    kit.box([1.5, 0.08, 0.5], [0, 0, 0], d.mole);
    kit.box([1.35, 0.28, 0.36], [0, 0.08, 0]);
    hip(kit, 1.75, 0.8, [0, 0.36, 0.04], 0.3, d.tile, 1.1);
    kit.box([0.4, 0.2, 0.24], [0, 0.36, 0.14]);
    gable(kit, 0.24, 0.44, [0, 0.56, 0.14], 0.14, d.tile, 0.05);
    holes(kit, 1.35, 0.36, 8, d.shade, 0.12, 0.2);
    for (const x of [-0.8, -0.4, 0.4, 0.8]) kit.box([0.03, 0.36, 0.03], [x, 0, 0.36], PLANK);
    front(kit, d, 1.9, 0.24, 0.42);
    return kit.done();
  },
  /** Holland: brick, a high middle with a stepped gable, and two wings. */
  stopPolder: (d: Dyes) => {
    const kit = new Kit();
    kit.box([1.7, 0.34, 0.36], [0, 0, 0], BRICK);
    gable(kit, 1.7, 0.36, [0, 0.34, 0], 0.2, SLATE, 0.04, BRICK);
    kit.box([0.5, 0.62, 0.46], [0, 0, 0], BRICK);
    hip(kit, 0.56, 0.52, [0, 0.62, 0], 0.26, SLATE, 0.2);
    for (const [w, y] of [
      [0.36, 0.62],
      [0.24, 0.7],
      [0.12, 0.78],
    ])
      kit.box([w, 0.09, 0.05], [0, y, 0.22], BRICK);
    for (const x of [-0.6, 0.6]) kit.box([0.07, 0.2, 0.07], [x, 0.44, 0], BRICK);
    holes(kit, 1.7, 0.37, 10, d.shade, 0.08, 0.17);
    awning(kit, 1.5, 0.2, SLATE, d.iron);
    front(kit, d, 1.9, 0.22, 0.46);
    return kit.done();
  },
  /** Russia: painted plaster with white corners, a tall roof over the hall, and round-topped windows. */
  stopSteppe: (d: Dyes) => {
    const kit = new Kit();
    const wall = "#d9b56a";
    kit.box([1.7, 0.36, 0.4], [0, 0, 0], wall);
    hip(kit, 1.8, 0.5, [0, 0.36, 0], 0.18, "#4f6b57", 1.4);
    kit.box([0.56, 0.6, 0.5], [0, 0, 0], wall);
    hip(kit, 0.64, 0.58, [0, 0.6, 0], 0.32, "#4f6b57", 0.18);
    kit.box([0.02, 0.18, 0.02], [0, 0.88, 0], d.iron);
    for (const x of [-0.85, -0.28, 0.28, 0.85])
      kit.box([0.05, x * x > 0.5 ? 0.36 : 0.6, 0.52], [x, 0, 0], "#efe9da");
    holes(kit, 1.7, 0.41, 10, d.shade, 0.08, 0.19);
    front(kit, d, 2, 0.25, 0.44);
    return kit.done();
  },
  /** China: grey brick and tiles, in the plain western way that railways brought. */
  stopRiver: (d: Dyes) => {
    const kit = new Kit();
    kit.box([1.5, 0.36, 0.4], [0, 0, 0], "#8b8883");
    gable(kit, 1.5, 0.4, [0, 0.36, 0], 0.2, d.tile, 0.08, "#8b8883");
    kit.box([0.44, 0.6, 0.48], [0, 0, 0], "#8b8883");
    hip(kit, 0.6, 0.64, [0, 0.6, 0], 0.18, d.tile, 0.2);
    holes(kit, 1.5, 0.41, 8, d.shade, 0.08, 0.18);
    awning(kit, 1.3, 0.22, d.tile, PLANK);
    front(kit, d, 1.9, 0.24, 0.42);
    return kit.done();
  },
  /** Japan: low, of dark wood, under one broad roof of tiles. */
  stopIsland: (d: Dyes) => {
    const kit = new Kit();
    kit.box([1.4, 0.28, 0.38], [0, 0, 0], PLANK);
    kit.box([1.41, 0.1, 0.39], [0, 0.17, 0], "#e6dfcc");
    hip(kit, 1.75, 0.8, [0, 0.28, 0.04], 0.16, d.tile, 1.3);
    gable(kit, 1.2, 0.34, [0, 0.4, 0.04], 0.17, d.tile, 0.06, "#e6dfcc");
    hip(kit, 0.5, 0.3, [0, 0.28, -0.36], 0.12, d.tile, 0.2);
    holes(kit, 1.4, 0.4, 8, d.shade, 0.04, 0.17);
    front(kit, d, 1.9, 0.24, 0.22);
    return kit.done();
  },
  /** One length of a platform between two tracks, along x, and one with a roof. */
  platform: ({ mole }: Dyes) => new Kit().box([1.02, 0.07, 0.27], [0, 0, 0], mole).done(),
  shelter: ({ mole, iron, tile }: Dyes) => {
    const kit = new Kit().box([1.02, 0.07, 0.27], [0, 0, 0], mole);
    gable(kit, 1.02, 0.26, [0, 0.36, 0], 0.07, tile, 0.01, iron);
    for (const x of [-0.34, 0, 0.34]) kit.box([0.03, 0.32, 0.03], [x, 0.06, 0], iron);
    return kit.done();
  },
  /** Stairs up, over the tracks, and down. The bridge runs along z. */
  footbridge: ({ iron }: Dyes) => {
    const kit = new Kit();
    kit.box([0.14, 0.03, 1.9], [0, 0.52, 0], PLANK);
    for (const s of [-1, 1]) {
      kit.box([0.015, 0.1, 1.9], [s * 0.07, 0.53, 0], iron);
      for (const x of [-0.06, 0.06]) kit.box([0.025, 0.53, 0.025], [x, 0, s * 0.9], iron);
      kit.face([0.07, 0.54, s * 0.95], [0.07, 0.54, s * 0.82], [0.62, 0, s * 0.82], PLANK);
      kit.face([0.07, 0.54, s * 0.95], [0.62, 0, s * 0.82], [0.62, 0, s * 0.95], PLANK);
      kit.face([0.07, 0.54, s * 0.82], [0.07, 0.54, s * 0.95], [0.62, 0, s * 0.82], PLANK);
      kit.face([0.62, 0, s * 0.95], [0.62, 0, s * 0.82], [0.07, 0.54, s * 0.95], PLANK);
    }
    return kit.done();
  },
  /** A goods shed with a loading dock. */
  goods: ({ mole, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.3, 0.09, 0.56], [0, 0, 0.04], mole);
    kit.box([1.2, 0.34, 0.4], [0, 0.08, 0], PLANK);
    gable(kit, 1.2, 0.4, [0, 0.42, 0], 0.18, "#77766f", 0.09, PLANK);
    for (const x of [-0.38, 0, 0.38]) kit.box([0.2, 0.24, 0.02], [x, 0.08, 0.2], shade);
    return kit.done();
  },
  /** Coal in a heap between boards, and the crane that loads it. */
  coal: ({ iron }: Dyes) => {
    const kit = new Kit();
    kit.box([0.9, 0.12, 0.03], [0, 0, 0.18], PLANK).box([0.9, 0.12, 0.03], [0, 0, -0.18], PLANK);
    hip(kit, 0.86, 0.34, [0, 0.03, 0], 0.2, COAL, 0.4);
    kit.box([0.05, 0.5, 0.05], [0.56, 0, 0], iron).box([0.03, 0.03, 0.34], [0.56, 0.48, 0.14], iron);
    return kit.done();
  },
  /** An engine shed with room for three, its doors to the +x. */
  roundhouse: ({ shade }: Dyes) => {
    const kit = new Kit();
    for (const z of [-0.36, 0, 0.36]) {
      kit.box([1.25, 0.4, 0.36], [0, 0, z], BRICK);
      gable(kit, 1.25, 0.36, [0, 0.4, z], 0.14, SLATE, 0.01, BRICK);
      kit.box([0.02, 0.33, 0.22], [0.625, 0, z], shade);
      for (const x of [-0.3, 0.2]) kit.box([0.06, 0.14, 0.06], [x, 0.5, z], SLATE);
    }
    return kit.done();
  },
  /** A bridge in a round pit, on which an engine is turned. */
  turntable: ({ iron, mole }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.6, 0.62, 0.05, [0, 0, 0], mole, 20);
    kit.drum(0.55, 0.55, 0.004, [0, 0.05, 0], "#4a443c", 20);
    kit.box([1.08, 0.05, 0.2], [0, 0.05, 0], PLANK);
    for (const s of [-1, 1]) {
      kit.box([1.08, 0.015, 0.02], [0, 0.1, s * 0.055], "#9a968e");
      kit.box([1.0, 0.08, 0.015], [0, 0.1, s * 0.11], iron);
    }
    kit.box([0.12, 0.2, 0.09], [0.34, 0.1, 0.17], WHITE);
    return kit.done();
  },
  /** A signal: a red arm on a white post. */
  signal: ({ iron }: Dyes) => {
    const kit = new Kit();
    kit.box([0.035, 0.7, 0.035], [0, 0, 0], "#e9e5da");
    kit.box([0.02, 0.055, 0.22], [0, 0.6, 0.1], "#b5392b");
    kit.box([0.025, 0.055, 0.03], [0, 0.6, 0.15], "#f1ece0");
    kit.box([0.06, 0.03, 0.06], [0, 0.7, 0], iron);
    return kit.done();
  },
  /** Where a siding ends. The track comes from the -x. */
  buffer: () => {
    const kit = new Kit();
    for (const z of [-0.09, 0.09]) kit.box([0.05, 0.2, 0.04], [0, 0, z], PLANK);
    return kit.box([0.05, 0.06, 0.3], [-0.03, 0.12, 0], "#a83a2c").done();
  },
};
