// The houses and landmarks of Vietnam as they stood in 1972. A house is about one wide, with its door to the south. White takes the
// wall colour.
//
// A village house stands on the ground, not on posts: three bays under palm leaves or tiles, open to a veranda in front. In
// town the houses are a few metres wide and very deep, with a shop below and rooms with a balcony above. The French left villas and
// offices with shutters, painted ochre. In the highlands the Bahnar build a common house with a roof as high as a church.
import { type Dyes, type Spot, gable, hip } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [OCHRE, CREAM, BRICK, SLATE] = ["#d9b366", "#ece3cc", "#9a5a43", "#6f7270"];

/** A roof that turns up at its corners, over halls and gates. */
function swept(kit: Kit, w: number, d: number, at: Spot, up: number, colour: string, ridge = 0.6) {
  hip(kit, w, d, at, up, colour, w * ridge);
  const [x, y, z] = at;
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const [cx, cz] = [x + (s * w) / 2, z + (t * d) / 2];
      const tip: Spot = [cx + s * 0.05, y + 0.07, cz + t * 0.05];
      const [a, b]: Spot[] = [
        [cx - s * 0.13, y + 0.012, cz],
        [cx, y + 0.012, cz - t * 0.13],
      ];
      // Seen from above whichever corner it is.
      if (s * t > 0) kit.face(a, tip, b, colour);
      else kit.face(a, b, tip, colour);
    }
  kit.box([w * ridge + 0.04, 0.035, 0.04], [x, y + up - 0.015, z], colour);
}
/** Walls of brick round a square, low and thick, with a bastion on each side, a gate, and water outside. */
function vauban(kit: Kit, half: number, high: number, wall: string) {
  const out = half + 0.2;
  // The moat lies a little over the ground, as a ring of four strips.
  for (const s of [-1, 1]) {
    kit.box([out * 2, 0.012, 0.13], [0, 0, s * (out - 0.065)], "#6f958c");
    kit.box([0.13, 0.012, out * 2 - 0.26], [s * (out - 0.065), 0, 0], "#6f958c");
    kit.box([half * 2, high, 0.09], [0, 0, s * half], wall);
    kit.box([0.09, high, half * 2], [s * half, 0, 0], wall);
    kit.box([half * 2 - 0.1, high * 0.6, 0.1], [0, 0, s * (half - 0.09)], "#7f8c55");
    kit.box([0.1, high * 0.6, half * 2 - 0.3], [s * (half - 0.09), 0, 0], "#7f8c55");
    for (const t of [-1, 1]) kit.box([0.26, high * 1.1, 0.26], [s * half, 0, t * half], wall, Math.PI / 4);
  }
}
/** A gate in such a wall, with a small house on top. */
function gate(kit: Kit, x: number, z: number, wall: string, tile: string, turn = false) {
  const [w, d] = turn ? [0.16, 0.24] : [0.24, 0.16];
  kit.box([w, 0.26, d], [x, 0, z], wall);
  kit.box(turn ? [d + 0.02, 0.15, 0.09] : [0.09, 0.15, d + 0.02], [x, 0, z], "#2a2622");
  kit.box([w * 0.7, 0.1, d * 0.7], [x, 0.26, z], CREAM);
  hip(kit, w * 1.15, d * 1.25, [x, 0.36, z], 0.08, tile, turn ? 0 : 0.1);
  // Its bridge over the moat.
  const far = 0.13;
  if (turn) kit.box([0.3, 0.02, 0.08], [x + Math.sign(x) * far, 0.01, z], "#b9ab90");
  else kit.box([0.08, 0.02, 0.3], [x, 0.01, z + Math.sign(z) * far], "#b9ab90");
}
/** A tower of the Cham: burnt brick, with a false storey over each true one. */
function kalan(kit: Kit, x: number, z: number, tall: number, w: number) {
  kit.box([w, tall * 0.5, w], [x, 0, z], BRICK);
  for (const s of [-1, 1]) {
    kit.box([w * 0.3, tall * 0.36, 0.05], [x, 0, z + (s * w) / 2], "#8a4e3a");
    kit.box([0.05, tall * 0.36, w * 0.3], [x + (s * w) / 2, 0, z], "#8a4e3a");
    kit.box([0.02, tall * 0.5, w * 1.02], [x + s * w * 0.32, 0, z], "#a96a50");
  }
  kit.box([w * 0.14, tall * 0.24, 0.08], [x, 0, z + w / 2], "#2a2320");
  [0.8, 0.6, 0.4].forEach((k, i) => {
    const y = tall * (0.5 + i * 0.15);
    kit.box([w * k * 1.12, tall * 0.03, w * k * 1.12], [x, y, z], "#a96a50");
    kit.box([w * k, tall * 0.13, w * k], [x, y + tall * 0.03, z], BRICK);
  });
  kit.drum(0, w * 0.22, tall * 0.12, [x, tall * 0.95, z], "#a96a50", 4);
}

export const VIETNAM = {
  /** Clay and bamboo under palm leaves, with the kitchen beside it, a jar for rain water, and a hedge. */
  thatched: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    const [clay, leaf] = ["#b99a6c", "#7d6a45"];
    kit.box([1.08, 0.05, 0.74], [0, 0, 0.02], "#a88f6a");
    kit.box([0.96, 0.28, 0.44], [0, 0.05, -0.08], clay);
    // Three bays, open in the middle.
    for (const x of [-0.31, 0, 0.31]) kit.box([0.17, 0.2, 0.02], [x, 0.05, 0.145], shade);
    for (const x of [-0.47, -0.16, 0.16, 0.47]) kit.box([0.03, 0.25, 0.03], [x, 0.05, 0.33], leaf);
    gable(kit, 1.0, 0.72, [0, 0.3, 0.02], 0.36, roof, 0.1, clay);
    kit.box([1.22, 0.03, 0.06], [0, 0.64, 0.02], leaf);
    kit.box([0.34, 0.22, 0.4], [-0.62, 0, -0.34], leaf);
    gable(kit, 0.34, 0.42, [-0.62, 0.22, -0.34], 0.17, roof, 0.05, leaf);
    kit.drum(0.07, 0.05, 0.13, [0.6, 0, 0.24], "#7c5a44", 7);
    return kit.done();
  },
  /** Better off: brick and lime wash under red tiles, with a deep veranda. */
  tiled: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.12, 0.06, 0.8], [0, 0, 0], "#b7a78a");
    kit.box([1.0, 0.36, 0.46], [0, 0.06, -0.1]);
    for (const x of [-0.33, 0, 0.33]) kit.box([0.18, 0.26, 0.02], [x, 0.06, 0.135], shade);
    for (const x of [-0.48, -0.16, 0.16, 0.48]) kit.drum(0.024, 0.028, 0.3, [x, 0.06, 0.34], CREAM, 6);
    kit.box([1.04, 0.04, 0.05], [0, 0.35, 0.34], CREAM);
    gable(kit, 1.04, 0.78, [0, 0.39, 0], 0.3, tile, 0.06);
    kit.box([1.18, 0.035, 0.05], [0, 0.68, 0], CREAM);
    return kit.done();
  },
  /** Four narrow houses in a row, each of its own height and colour, with shops that open to the street. */
  narrow: ({ shade, tile, green }: Dyes) => {
    const kit = new Kit();
    const [wide, deep, floor] = [0.4, 1.15, 0.35];
    const coats = [OCHRE, CREAM, "#c7d3c4", "#e3c7a0"];
    const cloth = ["#a65a43", "#5e7f78", "#c99a3f", "#7a8f9c"];
    [2, 3, 2, 3].forEach((floors, i) => {
      const [x, top] = [(i - 1.5) * wide, floors * floor + 0.02];
      kit.box([wide - 0.012, top, deep], [x, 0, 0], coats[i]);
      // The shop, its cloth, and a board with a name over it.
      kit.box([wide * 0.8, 0.24, 0.02], [x, 0.01, deep / 2], "#3f3730");
      const [a, b, z] = [x - wide * 0.44, x + wide * 0.44, deep / 2];
      kit.face([a, 0.23, z + 0.17], [b, 0.23, z + 0.17], [b, 0.31, z], cloth[i]);
      kit.face([a, 0.23, z + 0.17], [b, 0.31, z], [a, 0.31, z], cloth[i]);
      kit.box([wide * 0.8, 0.055, 0.03], [x, 0.31, z], ["#8a3b2e", "#35566b", "#4f6b43", "#8a6a34"][i]);
      for (let f = 1; f < floors; f++) {
        const y = f * floor;
        kit.box([wide * 0.86, 0.03, 0.12], [x, y + 0.03, z + 0.05], CREAM);
        kit.box([wide * 0.86, 0.07, 0.012], [x, y + 0.06, z + 0.105], shade);
        for (const o of [-0.09, 0.09])
          kit.box([0.11, 0.21, 0.02], [x + o, y + 0.06, z], i % 2 ? green : shade);
      }
      if (i % 2) {
        // A flat roof with a wall round it, and a hut where the stairs come out.
        kit.box([wide - 0.07, 0.012, deep - 0.07], [x, top, 0], "#a79f90");
        kit.box([wide - 0.012, 0.07, 0.03], [x, top, z - 0.015], coats[i]);
        kit.box([wide * 0.5, 0.18, 0.24], [x, top, -0.3], coats[i]);
      } else gable(kit, wide - 0.012, deep, [x, top, 0], 0.2, tile, 0.01, coats[i]);
    });
    return kit.done();
  },
  /** A villa of the French: thick ochre walls, green shutters, a gallery on the first floor. */
  villa: ({ tile, green }: Dyes) => {
    const kit = new Kit();
    kit.box([1.0, 0.7, 0.7], [0, 0, 0], OCHRE);
    kit.box([0.42, 0.74, 0.18], [0, 0, 0.42], OCHRE);
    kit.box([1.04, 0.04, 0.74], [0, 0.34, 0], CREAM).box([1.04, 0.04, 0.74], [0, 0.67, 0], CREAM);
    for (const y of [0.09, 0.43]) {
      for (const x of [-0.36, 0.36]) kit.box([0.17, 0.2, 0.02], [x, y, 0.352], green);
      for (const x of [-0.34, 0, 0.34]) kit.box([0.17, 0.2, 0.02], [x, y, -0.352], green);
      for (const s of [-1, 1]) kit.box([0.02, 0.2, 0.16], [s * 0.502, y, 0], green);
    }
    kit.box([0.17, 0.25, 0.02], [0, 0, 0.512], "#3f3730").box([0.22, 0.2, 0.02], [0, 0.43, 0.512], green);
    hip(kit, 1.2, 0.9, [0, 0.71, 0], 0.26, tile, 0.4);
    gable(kit, 0.2, 0.44, [0, 0.72, 0.36], 0.18, tile, 0.04, OCHRE);
    return kit.done();
  },
  /** A temple of the village: one low hall under a heavy roof, and dragons on its ridge. */
  chua: ({ tile }: Dyes) => {
    const kit = new Kit();
    const red = "#8c3b2e";
    kit.box([1.36, 0.08, 1.06], [0, 0, 0], "#b9ab90");
    kit.box([1.0, 0.32, 0.56], [0, 0.08, -0.08], OCHRE);
    for (const x of [-0.52, -0.26, 0, 0.26, 0.52]) kit.drum(0.028, 0.03, 0.3, [x, 0.08, 0.34], red, 6);
    for (const x of [-0.26, 0, 0.26]) kit.box([0.17, 0.24, 0.02], [x, 0.08, 0.205], red);
    swept(kit, 1.42, 1.04, [0, 0.38, 0], 0.18, tile, 0.7);
    kit.box([0.84, 0.12, 0.36], [0, 0.5, 0], OCHRE);
    swept(kit, 1.12, 0.62, [0, 0.61, 0], 0.17, tile, 0.7);
    for (const s of [-1, 1]) kit.box([0.12, 0.08, 0.03], [s * 0.3, 0.77, 0], "#c99a3f");
    return kit.done();
  },
  /** A church of a Catholic parish, with one tower in front. */
  parish: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.52, 0.5, 1.1], [0, 0, -0.12], CREAM);
    const g = new Kit();
    gable(g, 1.1, 0.52, [0, 0, 0], 0.32, tile, 0.04, CREAM);
    kit.put(
      g
        .done()
        .rotateY(Math.PI / 2)
        .translate(0, 0.5, -0.12),
      "#ffffff",
    );
    for (const z of [-0.5, -0.2, 0.1])
      for (const s of [-1, 1]) kit.box([0.02, 0.26, 0.09], [s * 0.262, 0.14, z], shade);
    kit.box([0.3, 0.96, 0.28], [0, 0, 0.52], CREAM).box([0.12, 0.24, 0.02], [0, 0, 0.665], shade);
    for (const y of [0.42, 0.72]) kit.box([0.09, 0.15, 0.02], [0, y, 0.665], shade);
    kit.drum(0, 0.2, 0.32, [0, 0.96, 0.52], SLATE, 4);
    kit.box([0.02, 0.14, 0.02], [0, 1.26, 0.52], shade).box([0.08, 0.02, 0.02], [0, 1.34, 0.52], shade);
    return kit.done();
  },

  // Landmarks.
  /**
   * The Citadel of Hue: ten kilometres of wall and moat, the flag tower that is seen from all over the town, and in the middle the
   * Imperial City with its Noon Gate and what the war of 1968 had left of its halls.
   */
  huecitadel: ({ tile }: Dyes) => {
    const kit = new Kit();
    const [wall, gold, red] = ["#8d7f6d", "#c99a3f", "#8c3b2e"];
    vauban(kit, 1.0, 0.17, wall);
    for (const o of [-0.5, 0.5]) {
      gate(kit, o, 1.0, wall, SLATE);
      gate(kit, o, -1.0, wall, SLATE);
      gate(kit, 1.0, o, wall, SLATE, true);
      gate(kit, -1.0, o, wall, SLATE, true);
    }
    // The flag tower: three terraces and a mast.
    kit.box([0.52, 0.12, 0.26], [0, 0, 0.86], wall).box([0.4, 0.12, 0.2], [0, 0.12, 0.86], wall);
    kit.box([0.28, 0.11, 0.14], [0, 0.24, 0.86], wall).drum(0.012, 0.02, 0.66, [0, 0.35, 0.86], CREAM, 6);
    // The inner wall, and the Noon Gate with its pavilion under yellow tiles.
    for (const s of [-1, 1]) {
      kit.box([1.0, 0.13, 0.04], [0, 0, s * 0.45 - 0.05], "#a89878");
      kit.box([0.04, 0.13, 0.94], [s * 0.5, 0, -0.05], "#a89878");
    }
    kit.box([0.5, 0.17, 0.14], [0, 0, 0.42], wall);
    for (const s of [-1, 1]) kit.box([0.11, 0.17, 0.26], [s * 0.24, 0, 0.5], wall);
    kit.box([0.4, 0.09, 0.09], [0, 0.17, 0.42], red);
    swept(kit, 0.5, 0.2, [0, 0.26, 0.42], 0.1, gold);
    // The hall of the throne, and what lies behind it.
    for (const [x, z, w, d, coat] of [
      [0, 0.08, 0.5, 0.26, gold],
      [-0.3, -0.24, 0.24, 0.14, tile],
      [0.3, -0.24, 0.24, 0.14, tile],
      [-0.33, 0.22, 0.2, 0.15, gold],
      [0.33, 0.2, 0.18, 0.13, tile],
    ] as const) {
      kit.box([w * 0.86, 0.1, d * 0.8], [x, 0, z], red);
      swept(kit, w, d, [x, 0.1, z], 0.1, coat);
    }
    kit.box([0.44, 0.02, 0.2], [0, 0, -0.32], "#a59a86");
    // People lived inside the outer wall, among gardens.
    for (const [x, z] of [
      [-0.76, 0.7],
      [-0.74, 0.2],
      [-0.78, -0.3],
      [-0.5, -0.76],
      [0, -0.74],
      [0.5, -0.78],
      [0.78, -0.4],
      [0.74, 0.1],
      [0.76, 0.66],
      [0.42, 0.74],
      [-0.42, 0.74],
    ]) {
      kit.box([0.17, 0.09, 0.12], [x, 0, z], OCHRE);
      gable(kit, 0.17, 0.12, [x, 0.09, z], 0.07, tile, 0.02, OCHRE);
      kit.drum(0.02, 0.09, 0.15, [x + 0.15, 0, z + 0.06], "#5d7a44", 6);
    }
    return kit.done();
  },
  /** The Citadel of Quang Tri: a square of brick five hundred metres wide, with a moat, four gates and low barracks. */
  qtcitadel: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    const wall = "#a2583f";
    vauban(kit, 0.72, 0.2, wall);
    gate(kit, 0, 0.72, wall, tile);
    gate(kit, 0, -0.72, wall, tile);
    gate(kit, 0.72, 0, wall, tile, true);
    gate(kit, -0.72, 0, wall, tile, true);
    kit.box([1.2, 0.012, 0.1], [0, 0, 0], "#c3ab82").box([0.1, 0.012, 1.2], [0, 0, 0], "#c3ab82");
    for (const [x, z, w, d] of [
      [-0.32, 0.3, 0.4, 0.13],
      [0.32, 0.3, 0.4, 0.13],
      [-0.32, -0.32, 0.4, 0.13],
      [0.34, -0.3, 0.34, 0.13],
      [-0.34, 0.12, 0.3, 0.12],
    ]) {
      kit.box([w, 0.12, d], [x, 0, z], OCHRE);
      gable(kit, w, d, [x, 0.12, z], 0.08, tile, 0.02, OCHRE);
      for (const o of [-0.3, 0, 0.3]) kit.box([0.04, 0.07, 0.01], [x + o * w, 0.01, z + d / 2], shade);
    }
    kit.drum(0.01, 0.015, 0.5, [0.12, 0, 0.1], CREAM, 6);
    return kit.done();
  },
  /** The tower of Thien Mu, seven storeys and eight sides, on its bank over the river. */
  thienmu: ({ tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.0, 0.1, 1.3], [0, 0, -0.1], "#a59a86");
    for (let i = 0; i < 7; i++) {
      const [r, y] = [0.27 - i * 0.027, 0.1 + i * 0.235];
      kit.drum(r * 0.96, r, 0.2, [0, y, 0.3], "#cda77f", 8);
      kit.drum(r * 0.98, r * 1.2, 0.045, [0, y + 0.19, 0.3], "#8a5a44", 8);
      kit.box([0.07, 0.12, 0.02], [0, y + 0.02, 0.3 + r * 0.96], "#4a3a30");
    }
    kit.drum(0, 0.08, 0.18, [0, 1.75, 0.3], "#c99a3f", 6);
    for (const s of [-1, 1]) {
      kit.box([0.17, 0.2, 0.17], [s * 0.36, 0.1, 0.16], OCHRE);
      swept(kit, 0.28, 0.28, [s * 0.36, 0.3, 0.16], 0.09, tile, 0.1);
    }
    kit.box([0.62, 0.2, 0.3], [0, 0.1, -0.44], "#8c3b2e");
    swept(kit, 0.84, 0.5, [0, 0.3, -0.44], 0.17, tile);
    return kit.done();
  },
  /** Towers of the kingdom of Champa on their hill. */
  cham: () => {
    const kit = new Kit();
    kit.drum(0.66, 0.85, 0.12, [0, -0.06, 0], "#8f8a58", 9);
    kalan(kit, 0.02, -0.12, 1.15, 0.4);
    kalan(kit, -0.42, 0.18, 0.74, 0.27);
    kalan(kit, 0.42, 0.2, 0.64, 0.25);
    return kit.done();
  },
  /** The temples of My Son. American bombs broke the greatest of them in 1969. */
  myson: () => {
    const kit = new Kit();
    kalan(kit, -0.34, -0.2, 0.7, 0.28);
    kalan(kit, 0.26, -0.3, 0.52, 0.24);
    kalan(kit, 0.4, 0.3, 0.42, 0.2);
    // What is left of the first of them.
    kit.box([0.42, 0.1, 0.4], [-0.3, 0, 0.36], BRICK).box([0.12, 0.3, 0.38], [-0.44, 0, 0.36], "#8a4e3a");
    kit.box([0.2, 0.18, 0.12], [-0.2, 0.08, 0.24], "#a96a50");
    for (const [x, z] of [
      [0.02, 0.42],
      [-0.02, 0.2],
      [0.1, 0.05],
    ])
      kit.box([0.12, 0.05, 0.08], [x, 0, z], "#a96a50", x * 9);
    return kit.done();
  },
  /** The Cathedral of Saigon, of red brick from Marseille, with two towers and their spires of iron. */
  notredame: ({ shade }: Dyes) => {
    const kit = new Kit();
    const red = "#b0674c";
    kit.box([0.56, 0.62, 1.4], [0, 0, -0.16], red).box([1.0, 0.56, 0.32], [0, 0, -0.44], red);
    const g = new Kit();
    gable(g, 1.4, 0.56, [0, 0, 0], 0.26, SLATE, 0.03, red);
    kit.put(
      g
        .done()
        .rotateY(Math.PI / 2)
        .translate(0, 0.62, -0.16),
      "#ffffff",
    );
    gable(kit, 1.0, 0.32, [0, 0.56, -0.44], 0.2, SLATE, 0.02, red);
    kit.drum(0.28, 0.28, 0.5, [0, 0, -0.86], red, 9).drum(0, 0.3, 0.18, [0, 0.5, -0.86], SLATE, 9);
    for (const s of [-1, 1]) {
      kit.box([0.25, 1.12, 0.25], [s * 0.24, 0, 0.58], red);
      for (const y of [0.45, 0.85]) kit.box([0.1, 0.18, 0.02], [s * 0.24, y, 0.71], shade);
      kit.drum(0, 0.17, 0.56, [s * 0.24, 1.12, 0.58], "#8d9290", 4);
    }
    kit.box([0.24, 0.72, 0.2], [0, 0, 0.6], red).box([0.13, 0.26, 0.02], [0, 0, 0.71], shade);
    kit.drum(0.08, 0.08, 0.02, [0, 0.5, 0.7], CREAM, 9);
    return kit.done();
  },
  /** The palace of the President, finished in 1966: long and white, with a screen of stone over its windows. */
  palace66: () => {
    const kit = new Kit();
    const [white, dark] = ["#e9e6da", "#6d7371"];
    kit.box([2.1, 0.012, 0.7], [0, 0, 0.72], "#7f9a55");
    kit.box([1.9, 0.62, 0.5], [0, 0, 0], white).box([0.5, 0.62, 0.8], [0, 0, -0.1], white);
    for (const y of [0.05, 0.25, 0.44]) kit.box([1.8, 0.13, 0.02], [0, y, 0.25], dark);
    for (let i = -13; i <= 13; i++) kit.box([0.03, 0.42, 0.03], [i * 0.066, 0.18, 0.27], white);
    for (const y of [0.18, 0.38, 0.6]) kit.box([1.98, 0.035, 0.58], [0, y, 0.01], white);
    kit.box([0.7, 0.14, 0.36], [0, 0.63, 0], white).box([0.8, 0.035, 0.46], [0, 0.77, 0], white);
    kit.box([0.44, 0.03, 0.26], [0, 0.2, 0.4], white);
    for (const x of [-0.2, 0.2]) kit.box([0.03, 0.2, 0.03], [x, 0, 0.5], white);
    kit.drum(0.008, 0.012, 0.36, [0, 0.8, 0], white, 5);
    return kit.done();
  },
  /** The Holy See of the Cao Dai: two towers in front, a dome behind, and roofs in steps along a yellow nave. */
  caodai: () => {
    const kit = new Kit();
    const [yellow, red, blue] = ["#dcb65c", "#a8503c", "#7fa3b0"];
    for (let i = 0; i < 4; i++) {
      const z = 0.3 - i * 0.32;
      kit.box([0.62, 0.42 + i * 0.03, 0.33], [0, 0, z], yellow);
      hip(kit, 0.84, 0.36, [0, 0.42 + i * 0.03, z], 0.14, red, 0.5);
      for (const s of [-1, 1]) kit.box([0.02, 0.2, 0.14], [s * 0.312, 0.12, z], blue);
    }
    for (const s of [-1, 1]) {
      kit.box([0.24, 0.94, 0.24], [s * 0.28, 0, 0.56], yellow);
      for (const y of [0.32, 0.62]) {
        kit.box([0.3, 0.035, 0.3], [s * 0.28, y, 0.56], CREAM);
        kit.box([0.1, 0.17, 0.02], [s * 0.28, y + 0.06, 0.685], blue);
      }
      hip(kit, 0.32, 0.32, [s * 0.28, 0.94, 0.56], 0.2, red);
    }
    kit.box([0.34, 0.6, 0.2], [0, 0, 0.58], yellow).box([0.16, 0.24, 0.02], [0, 0, 0.685], "#5a3a30");
    kit.drum(0.15, 0.15, 0.03, [0, 0.6, 0.58], CREAM, 9);
    kit.drum(0.2, 0.22, 0.26, [0, 0.5, -0.66], yellow, 8).dome(0.22, [0, 0.76, -0.66], blue, 10);
    return kit.done();
  },
  /** The cathedral of Kontum, of dark timber on a stone foot, with galleries like a house of the hills. */
  woodchurch: ({ tile }: Dyes) => {
    const kit = new Kit();
    const wood = "#6b4a35";
    kit.box([0.86, 0.12, 1.44], [0, 0, -0.1], "#a59a86").box([0.6, 0.42, 1.2], [0, 0.12, -0.14], wood);
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) kit.box([0.035, 0.32, 0.035], [s * 0.4, 0.12, 0.42 - i * 0.22], "#533827");
    const g = new Kit();
    gable(g, 1.24, 0.84, [0, 0, 0], 0.36, tile, 0.03, wood);
    kit.put(
      g
        .done()
        .rotateY(Math.PI / 2)
        .translate(0, 0.46, -0.14),
      "#ffffff",
    );
    kit.box([0.5, 0.86, 0.2], [0, 0.12, 0.54], wood).box([0.16, 0.26, 0.02], [0, 0.12, 0.65], "#2d221b");
    for (const [y, w] of [
      [0.62, 0.36],
      [0.86, 0.26],
    ])
      kit.box([w + 0.24, 0.03, 0.26], [0, y - 0.02, 0.54], "#533827");
    kit.box([0.26, 0.3, 0.2], [0, 0.98, 0.54], wood);
    kit.drum(0.08, 0.08, 0.02, [0, 0.7, 0.65], "#c9a45a", 8);
    kit.drum(0, 0.2, 0.3, [0, 1.28, 0.54], "#533827", 4);
    return kit.done();
  },
  /** The common house of a Bahnar village, on posts, under a roof like a blade. */
  rong: ({ roof }: Dyes) => {
    const kit = new Kit();
    const wood = "#7a5f43";
    for (const x of [-0.45, -0.15, 0.15, 0.45])
      for (const z of [-0.2, 0.2]) kit.box([0.05, 0.28, 0.05], [x, 0, z], wood);
    kit.box([1.1, 0.05, 0.62], [0, 0.26, 0.04], "#a88f6a").box([1.0, 0.22, 0.44], [0, 0.3, 0], "#a98a62");
    kit.box([0.14, 0.2, 0.02], [0, 0.31, 0.23], "#3f3024");
    gable(kit, 1.04, 0.52, [0, 0.5, 0], 1.15, roof, 0.05, "#8f7a50");
    kit.box([1.1, 0.03, 0.03], [0, 1.64, 0], wood);
    for (const s of [-1, 1]) kit.box([0.03, 0.14, 0.03], [s * 0.54, 1.62, 0], wood);
    kit.box([0.1, 0.03, 0.34], [0, 0.14, 0.46], wood);
    return kit.done();
  },
};
