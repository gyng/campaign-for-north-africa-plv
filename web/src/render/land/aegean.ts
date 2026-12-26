// The houses of Crete, and the few buildings that everybody there knows. A house is about one wide, with its door to the south,
// and white takes the colour of the copy. Village houses were cubes of rubble under lime, with flat roofs of clay on beams. In
// the towns Venetians and Ottomans had built with stone and tiles. After photographs of the time and Wikipedia.
import { type Dyes, gable, hip } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [STONE, PALE, WARM, DARK, OAK] = ["#cbb58c", "#e6dabd", "#d7b98a", "#94815f", "#5d4836"];
const [GREY, CLAY, RED, SEA] = ["#7b8078", "#b9a27c", "#a2412f", "#4f7480"];

/** A window or a door in the south wall, or in the north one. */
const hole = (kit: Kit, x: number, y: number, z: number, colour: string, w = 0.08, h = 0.13) =>
  kit.box([w, h, 0.016], [x, y, z], colour);
/** A flat roof with a low wall round it. */
function flat(kit: Kit, w: number, d: number, [x, y, z]: [number, number, number]) {
  kit.box([w, 0.03, d], [x, y, z], CLAY);
  for (const s of [-1, 1]) {
    kit.box([w, 0.06, 0.03], [x, y, z + (s * (d - 0.03)) / 2]);
    kit.box([0.03, 0.06, d], [x + (s * (w - 0.03)) / 2, y, z]);
  }
}

export const AEGEAN_HOUSES = {
  /** One cube beside a lower one, and stairs up to the roof. */
  spiti: ({ shade, green }: Dyes) => {
    const kit = new Kit();
    kit.box([0.5, 0.46, 0.52], [-0.18, 0, 0]).box([0.42, 0.3, 0.46], [0.28, 0, 0.03]);
    flat(kit, 0.5, 0.52, [-0.18, 0.46, 0]);
    flat(kit, 0.42, 0.46, [0.28, 0.3, 0.03]);
    hole(kit, -0.18, 0, 0.262, green, 0.12, 0.23);
    for (const x of [-0.34, -0.02]) hole(kit, x, 0.24, 0.262, shade);
    hole(kit, 0.3, 0.1, 0.262, shade);
    for (const x of [-0.3, 0.2]) hole(kit, x, 0.2, x < 0 ? -0.262 : -0.202, shade);
    for (let k = 0; k < 4; k++) kit.box([0.07, 0.075 * (k + 1), 0.1], [0.52 - k * 0.07, 0, 0.31]);
    return kit.done();
  },
  /** A town house of two floors: a flat front, shutters, and a wooden bay over the street. */
  archontiko: ({ tile, shade, green }: Dyes) => {
    const kit = new Kit();
    kit.box([0.8, 0.64, 0.56], [0, 0, 0]);
    kit.box([0.84, 0.03, 0.6], [0, 0.31, 0], PALE);
    hip(kit, 0.9, 0.66, [0, 0.64, 0], 0.14, tile, 0.3);
    for (const s of [-1, 1])
      for (const x of [-0.28, 0, 0.28]) {
        if (s < 0 || x) hole(kit, x, 0.4, s * 0.282, green, 0.11, 0.15);
        hole(kit, x, 0.05, s * 0.282, x ? shade : OAK, 0.11, x ? 0.14 : 0.22);
      }
    kit.box([0.26, 0.22, 0.12], [0, 0.36, 0.33], OAK).box([0.3, 0.03, 0.16], [0, 0.58, 0.33], tile);
    for (const x of [-0.07, 0.07]) hole(kit, x, 0.42, 0.392, shade, 0.07, 0.11);
    return kit.done();
  },
  /** A farm among the olives: a long low house, a shed of bare stone, and a yard wall. */
  metochi: ({ shade, green }: Dyes) => {
    const kit = new Kit();
    kit.box([0.86, 0.32, 0.42], [-0.05, 0, -0.1]);
    flat(kit, 0.86, 0.42, [-0.05, 0.32, -0.1]);
    kit.box([0.3, 0.24, 0.34], [0.44, 0, 0.26], STONE).box([0.33, 0.03, 0.37], [0.44, 0.24, 0.26], CLAY);
    kit.box([0.72, 0.1, 0.035], [-0.12, 0, 0.44], STONE).box([0.035, 0.1, 0.36], [-0.47, 0, 0.27], STONE);
    hole(kit, -0.05, 0, 0.112, green, 0.11, 0.21);
    for (const x of [-0.32, 0.2]) hole(kit, x, 0.12, 0.112, shade);
    kit.dome(0.09, [-0.32, 0, 0.26], PALE, 7);
    return kit.done();
  },
  /** A church with one round vault, whitewashed, and a wall with two bells over the door in the west. */
  ekklisia: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.86, 0.4, 0.44], [0.04, 0, 0]);
    gable(kit, 0.86, 0.44, [0.04, 0.4, 0], 0.15, tile, 0.02);
    kit.box([0.05, 0.52, 0.46], [-0.4, 0, 0]);
    for (const z of [-0.12, 0, 0.12]) kit.box([0.05, 0.26, 0.05], [-0.4, 0.52, z]);
    kit.box([0.06, 0.05, 0.32], [-0.4, 0.77, 0]);
    for (const z of [-0.06, 0.06]) kit.drum(0.015, 0.035, 0.06, [-0.4, 0.66, z], "#8a7440", 7);
    kit.box([0.016, 0.24, 0.13], [-0.43, 0, 0], OAK).box([0.02, 0.14, 0.03], [-0.4, 0.82, 0], shade);
    kit.drum(0.17, 0.17, 0.32, [0.47, 0, 0], "#ffffff", 9).drum(0.01, 0.18, 0.08, [0.47, 0.32, 0], tile, 9);
    for (const s of [-1, 1]) hole(kit, 0.1, 0.18, s * 0.222, shade, 0.05, 0.12);
    return kit.done();
  },
};

/** A DFS 230 with its nose to +x, flat on the ground, one unit long. */
function glider(kit: Kit, x: number, z: number, turn: number, broken = false) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const part = (size: [number, number, number], a: number, y: number, b: number, colour: string, more = 0) =>
    kit.box(size, [x + a * cos + b * sin, y, z + b * cos - a * sin], colour, turn + more);
  const [cloth, under] = ["#5f6b52", "#4d5845"];
  part([0.42, 0.07, 0.055], 0.05, 0, 0, cloth);
  part([0.3, 0.045, 0.035], -0.3, 0.02, 0, under);
  part([0.09, 0.03, 0.04], 0.16, 0.07, 0, "#9fb4b4");
  part([0.1, 0.012, 0.5], 0.08, 0.075, -0.25, cloth);
  if (broken) part([0.1, 0.012, 0.42], -0.06, 0.01, 0.32, cloth, 0.7);
  else part([0.1, 0.012, 0.5], 0.08, 0.075, 0.25, cloth);
  part([0.07, 0.01, 0.26], -0.42, 0.06, 0, cloth);
  part([0.08, 0.1, 0.01], -0.43, 0.05, 0, cloth);
}

export const AEGEAN_MONUMENTS = {
  /** The Venetian harbour of Chania: the mole, and the lighthouse at its end that Egyptian troops rebuilt about 1830. */
  faros: () => {
    const kit = new Kit();
    for (let k = 0; k < 5; k++)
      kit.box([0.3, 0.09, 0.13], [-0.52 + k * 0.22, -0.02, 0.05 - k * k * 0.012], STONE, k * 0.1);
    kit.box([0.26, 0.24, 0.26], [0.5, -0.02, -0.1], STONE);
    kit.drum(0.075, 0.1, 0.3, [0.5, 0.22, -0.1], WARM, 8).drum(0.1, 0.085, 0.03, [0.5, 0.51, -0.1], STONE, 8);
    kit
      .drum(0.055, 0.065, 0.24, [0.5, 0.54, -0.1], WARM, 12)
      .drum(0.08, 0.065, 0.025, [0.5, 0.77, -0.1], STONE, 10);
    kit.drum(0.035, 0.035, 0.08, [0.5, 0.8, -0.1], "#8fa8a8", 8).dome(0.045, [0.5, 0.88, -0.1], GREY, 8);
    return kit.done();
  },
  /** The fort at the mouth of the harbour of Heraklion. */
  koules: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.0, 0.38, 0.66], [0, -0.04, 0], WARM).box([0.32, 0.36, 0.4], [-0.58, -0.04, 0], WARM);
    kit.box([0.94, 0.02, 0.6], [0, 0.33, 0], CLAY);
    for (let k = 0; k < 8; k++)
      for (const s of [-1, 1]) kit.box([0.07, 0.07, 0.05], [-0.42 + k * 0.12, 0.34, s * 0.305], STONE);
    for (let k = 0; k < 5; k++)
      for (const s of [-1, 1]) kit.box([0.05, 0.07, 0.05], [s * 0.475, 0.34, -0.24 + k * 0.12], STONE);
    for (let k = 0; k < 5; k++) kit.box([0.06, 0.06, 0.012], [-0.36 + k * 0.18, 0.12, 0.332], shade);
    kit.box([0.13, 0.17, 0.012], [0.25, 0, 0.334], OAK).box([0.12, 0.12, 0.014], [0, 0.22, 0.334], PALE);
    kit.box([1.1, 0.07, 0.16], [0.95, -0.04, 0.2], DARK);
    return kit.done();
  },
  /** The fortress over Rethymno: long low walls with bastions, and a mosque with a wide dome inside. */
  fortezza: () => {
    const kit = new Kit();
    kit.box([1.5, 0.12, 0.9], [0, -0.1, 0], DARK);
    for (const s of [-1, 1]) {
      kit.box([1.5, 0.22, 0.07], [0, 0, s * 0.45], WARM).box([0.07, 0.22, 0.9], [s * 0.75, 0, 0], WARM);
      for (const t of [-1, 1]) kit.box([0.26, 0.24, 0.26], [s * 0.72, 0, t * 0.42], STONE, Math.PI / 4);
    }
    kit.box([0.26, 0.16, 0.26], [0.1, 0, -0.05], PALE).dome(0.15, [0.1, 0.16, -0.05], STONE, 10);
    kit.box([0.2, 0.12, 0.12], [-0.35, 0, 0.15], PALE).box([0.12, 0.1, 0.2], [-0.4, 0, -0.18], PALE);
    return kit.done();
  },
  /** The front of the church of Arkadi, with its paired columns and three bells, inside its square of cells. */
  arkadi: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    for (const s of [-1, 1]) {
      kit.box([1.1, 0.24, 0.13], [0, 0, s * 0.46], STONE).box([0.13, 0.24, 1.05], [s * 0.52, 0, 0], STONE);
      for (let k = 0; k < 8; k++) hole(kit, -0.42 + k * 0.12, 0.05, s * 0.527, shade, 0.04, 0.08);
    }
    kit.box([0.5, 0.32, 0.36], [0.08, 0, 0], WARM);
    for (const z of [-0.09, 0.09]) gable(kit, 0.5, 0.18, [0.08, 0.32, z], 0.07, tile, 0.01);
    kit.box([0.05, 0.42, 0.42], [-0.18, 0, 0], PALE).box([0.05, 0.12, 0.2], [-0.18, 0.42, 0], PALE);
    kit.box([0.05, 0.09, 0.08], [-0.18, 0.54, 0], PALE).box([0.02, 0.08, 0.02], [-0.18, 0.63, 0], shade);
    for (const z of [-0.18, -0.13, -0.025, 0.025, 0.13, 0.18])
      kit.drum(0.014, 0.014, 0.28, [-0.215, 0, z], STONE, 6);
    for (const z of [-0.08, 0.08]) kit.box([0.012, 0.17, 0.07], [-0.208, 0, z], OAK);
    return kit.done();
  },
  /** Long white blocks round a yard. */
  fylaki: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.1, 0.4, 0.26], [0, 0, 0.3], PALE);
    gable(kit, 1.1, 0.26, [0, 0.4, 0.3], 0.09, tile, 0.02);
    for (const s of [-1, 1]) {
      kit
        .box([0.24, 0.32, 0.62], [s * 0.43, 0, -0.12], PALE)
        .box([0.27, 0.03, 0.65], [s * 0.43, 0.32, -0.12], tile);
      for (let k = 0; k < 9; k++)
        hole(kit, -0.46 + k * 0.115, s > 0 ? 0.24 : 0.07, 0.432, shade, 0.045, 0.07);
    }
    kit.box([0.62, 0.2, 0.04], [0, 0, -0.42], STONE).box([0.14, 0.2, 0.02], [0, 0, 0.436], OAK);
    return kit.done();
  },
  /** The rooms of Knossos that Arthur Evans had rebuilt in concrete, with red columns that are thinner at the foot. */
  knossos: () => {
    const kit = new Kit();
    kit.box([1.4, 0.07, 1], [0, -0.02, 0], STONE).box([0.7, 0.1, 0.5], [0.2, 0.05, 0.15], CLAY);
    for (const [x, z, w, d] of [
      [-0.45, -0.3, 0.4, 0.06],
      [-0.6, 0.1, 0.06, 0.5],
      [-0.2, 0.38, 0.4, 0.06],
      [0.5, -0.2, 0.06, 0.4],
    ])
      kit.box([w, 0.12, d], [x, 0.05, z], STONE);
    kit.box([0.34, 0.3, 0.05], [-0.35, 0.05, -0.12], WARM).box([0.05, 0.3, 0.22], [-0.52, 0.05, -0.02], WARM);
    kit.box([0.42, 0.05, 0.3], [-0.34, 0.35, 0.02], PALE);
    for (const x of [-0.5, -0.36, -0.22]) kit.drum(0.032, 0.022, 0.28, [x, 0.06, 0.13], RED, 8);
    for (const x of [0.02, 0.18, 0.34]) kit.drum(0.032, 0.022, 0.24, [x, 0.14, 0.36], RED, 8);
    kit.box([0.44, 0.05, 0.12], [0.18, 0.38, 0.36], PALE);
    return kit.done();
  },
  /** The olive oil factory by Stavromenos, with its chimney. */
  factory: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.9, 0.36, 0.44], [0, 0, 0], STONE);
    gable(kit, 0.9, 0.44, [0, 0.36, 0], 0.15, tile, 0.03);
    kit.box([0.36, 0.26, 0.34], [0.4, 0, 0.36], STONE).box([0.4, 0.03, 0.38], [0.4, 0.26, 0.36], CLAY);
    kit.drum(0.045, 0.07, 0.86, [-0.52, 0, -0.26], "#a9603f", 9);
    for (let k = 0; k < 5; k++) hole(kit, -0.34 + k * 0.15, 0.13, 0.222, shade);
    return kit.done();
  },
  /** Four gliders where they came to rest on 20 May 1941, one of them with a wing torn off. */
  gliders: () => {
    const kit = new Kit();
    glider(kit, -0.6, -0.3, 0.3);
    glider(kit, 0.1, 0.25, -0.5, true);
    glider(kit, 0.7, -0.25, 1.1);
    glider(kit, -0.35, 0.75, 0.1);
    kit
      .box([0.1, 0.05, 0.06], [0.32, 0, -0.35], SEA, 0.4)
      .box([0.07, 0.05, 0.07], [-0.1, 0, -0.2], CLAY, 0.9);
    return kit.done();
  },
};
