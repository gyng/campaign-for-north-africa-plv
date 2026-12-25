// The houses of the Liri valley and the hills round it, and the abbey over Cassino, before and after the bombs. A house is about
// one wide, with its door to the south, and white takes the colour of the copy. Walls were of limestone, bare or with plaster,
// and roofs low, of round tiles. The abbey was a block of about 200 by 100 metres on the top of its hill, with three yards and a
// church inside, and walls three metres thick at the foot. After 15 February 1944 most of the outer wall in the west still
// stood, and the rest was a heap. The castle was a ruin long before the war. All after photographs of the time and Wikipedia.
import { type Dyes, gable, hip } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [STONE, PALE, DARK, OAK] = ["#c4b799", "#dcd2b8", "#8f856f", "#5d4836"];
const [LEAD, RUBBLE, DUST] = ["#8a9290", "#a89d84", "#bdb297"];

/** Small windows with shutters in `floors` rows on both long sides. */
function holes(kit: Kit, w: number, d: number, floors: number, n: number, shade: string, shutter?: string) {
  for (const s of [-1, 1])
    for (let f = 0; f < floors; f++)
      for (let k = 0; k < n; k++) {
        const [x, y] = [((k + 0.5) / n - 0.5) * w * 0.92, 0.1 + f * 0.27];
        kit.box([0.075, 0.12, 0.014], [x, y, (s * d) / 2], shade);
        if (shutter)
          for (const t of [-1, 1]) kit.box([0.035, 0.125, 0.018], [x + t * 0.057, y, (s * d) / 2], shutter);
      }
}
/** Broken stones in a heap, always the same ones: `n` of them round a point. */
function heap(kit: Kit, x: number, z: number, wide: number, deep: number, tall: number, n: number) {
  for (let k = 0; k < n; k++) {
    const [a, b] = [((k * 0.618) % 1) - 0.5, ((k * 0.755) % 1) - 0.5];
    const near = 1 - Math.max(Math.abs(a), Math.abs(b)) * 1.5;
    const s = 0.05 + 0.07 * ((k * 0.37) % 1);
    kit.box(
      [s * 1.5, 0.02 + tall * Math.max(near, 0.12), s * 1.2],
      [x + a * wide, 0, z + b * deep],
      [RUBBLE, DUST, DARK][k % 3],
      k * 1.3,
    );
  }
}
/** A wall along x that has been broken off, high in some places and low in others. */
function broken(kit: Kit, x0: number, x1: number, z: number, tall: number[], colour: string, thick = 0.05) {
  const step = (x1 - x0) / tall.length;
  tall.forEach((t, i) => t > 0 && kit.box([step * 1.02, t, thick], [x0 + (i + 0.5) * step, 0, z], colour));
}

export const STONY_HOUSES = {
  /** Two floors under a low roof, in the street of a village or on the edge of the town. */
  casa: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.8, 0.54, 0.54], [0, 0, 0]);
    gable(kit, 0.8, 0.54, [0, 0.54, 0], 0.17, tile, 0.045);
    holes(kit, 0.8, 0.54, 2, 3, shade, "#6d7a62");
    kit.box([0.13, 0.22, 0.02], [0.13, 0, 0.272], OAK).box([0.08, 0.14, 0.08], [-0.24, 0.62, 0.06], PALE);
    return kit.done();
  },
  /** Three floors with a flat front, in the middle of the town. */
  palazzo: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.94, 0.84, 0.62], [0, 0, 0]);
    kit.box([1, 0.03, 0.68], [0, 0.82, 0], PALE).box([0.96, 0.02, 0.64], [0, 0.29, 0], PALE);
    hip(kit, 1.02, 0.7, [0, 0.85, 0], 0.16, tile, 0.4);
    holes(kit, 0.94, 0.62, 3, 5, shade);
    kit.box([0.15, 0.24, 0.02], [0, 0, 0.312], OAK).box([0.28, 0.02, 0.08], [0, 0.35, 0.34], PALE);
    return kit.done();
  },
  /** A farm: the house, a lower barn built on to it, and stairs outside. */
  casale: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.62, 0.52, 0.5], [-0.2, 0, 0]);
    gable(kit, 0.62, 0.5, [-0.2, 0.52, 0], 0.15, tile, 0.04);
    kit.box([0.56, 0.3, 0.44], [0.38, 0, 0]);
    gable(kit, 0.56, 0.44, [0.38, 0.3, 0], 0.13, tile, 0.03);
    for (let k = 0; k < 5; k++) kit.box([0.09, 0.06 * (k + 1), 0.12], [-0.02 - k * 0.085, 0, 0.31], STONE);
    for (const x of [-0.36, -0.08]) kit.box([0.08, 0.12, 0.016], [x, 0.33, 0.251], shade);
    kit.box([0.2, 0.2, 0.02], [0.4, 0, 0.222], OAK).drum(0.1, 0.13, 0.17, [0.72, 0, 0.32], "#b39a5e", 7);
    return kit.done();
  },
  /** A church with a plain front, and its square bell tower beside it. */
  chiesa: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.96, 0.5, 0.5], [0.08, 0, 0]);
    gable(kit, 0.96, 0.5, [0.08, 0.5, 0], 0.2, tile, 0.02);
    kit.box([0.05, 0.66, 0.56], [-0.41, 0, 0], PALE);
    kit
      .box([0.02, 0.24, 0.13], [-0.44, 0, 0], OAK)
      .drum(0.05, 0.05, 0.01, [-0.44, 0.44, 0], shade, 10)
      .drum(0.25, 0.25, 0.4, [0.56, 0, 0], "#ffffff", 9)
      .drum(0.01, 0.27, 0.12, [0.56, 0.4, 0], tile, 9);
    kit.box([0.24, 1.06, 0.24], [-0.24, 0, -0.38], STONE);
    for (const y of [0.42, 0.72]) kit.box([0.26, 0.02, 0.26], [-0.24, y, -0.38], PALE);
    for (const s of [-1, 1]) {
      kit.box([0.09, 0.17, 0.012], [-0.24, 0.8, -0.38 + s * 0.121], shade);
      kit.box([0.012, 0.17, 0.09], [-0.24 + s * 0.121, 0.8, -0.38], shade);
    }
    hip(kit, 0.28, 0.28, [-0.24, 1.06, -0.38], 0.14, tile);
    return kit.done();
  },
};

/** The outer block of the abbey is this long and deep in its model. */
const [LONG, DEEP] = [1.7, 0.92];
export const STONY_MONUMENTS = {
  /** The abbey as it stood until 15 February 1944. Its long front looks south over the valley. */
  abbazia: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    // The hill falls away under the walls.
    kit.box([LONG * 1.02, 0.3, DEEP * 1.03], [0, -0.22, 0], DARK);
    const wing = (w: number, d: number, x: number, z: number, tall = 0.36) => {
      kit.box([w, tall, d], [x, 0, z], PALE);
      const roof = d > w;
      const g = new Kit();
      gable(g, roof ? d : w, roof ? w : d, [0, tall, 0], 0.07, tile, 0.012);
      const made = g.done();
      made.deleteAttribute("color");
      kit.put(made.rotateY(roof ? Math.PI / 2 : 0).translate(x, 0, z), tile);
    };
    for (const s of [-1, 1]) wing(LONG, 0.15, 0, s * (DEEP / 2 - 0.075));
    for (const x of [-LONG / 2 + 0.075, -0.3, 0.27, LONG / 2 - 0.075]) wing(0.15, DEEP - 0.3, x, 0);
    // Rows of small windows, one for each cell.
    for (const s of [-1, 1])
      for (const y of [0.05, 0.16, 0.26])
        for (let k = 0; k < 22; k++)
          kit.box([0.026, 0.045, 0.01], [((k + 0.5) / 22 - 0.5) * LONG * 0.95, y, (s * DEEP) / 2], shade);
    for (const s of [-1, 1])
      for (const y of [0.05, 0.16, 0.26])
        for (let k = 0; k < 11; k++)
          kit.box([0.01, 0.045, 0.026], [(s * LONG) / 2, y, ((k + 0.5) / 11 - 0.5) * DEEP * 0.9], shade);
    // The church in the east, with a small dome, and the bell tower.
    kit.box([0.24, 0.5, 0.62], [0.52, 0, -0.02], PALE);
    const nave = new Kit();
    gable(nave, 0.62, 0.24, [0, 0.5, 0], 0.09, LEAD, 0.01);
    const top = nave
      .done()
      .rotateY(Math.PI / 2)
      .translate(0.52, 0, -0.02);
    top.deleteAttribute("color");
    kit.put(top, LEAD);
    kit.drum(0.09, 0.09, 0.1, [0.52, 0.52, -0.2], PALE, 10).dome(0.1, [0.52, 0.62, -0.2], LEAD, 10);
    kit.box([0.09, 0.62, 0.09], [0.36, 0, 0.24], STONE);
    hip(kit, 0.11, 0.11, [0.36, 0.62, 0.24], 0.06, tile);
    return kit.done();
  },
  /** The same after the bombs: the thick foot of the walls, the shell of the west wing, and heaps of stone in the yards. */
  macerie: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([LONG * 1.02, 0.28, DEEP * 1.03], [0, -0.22, 0], DARK);
    broken(
      kit,
      -LONG / 2,
      LONG / 2,
      DEEP / 2,
      [0.34, 0.36, 0.3, 0.33, 0.2, 0.12, 0.16, 0.05, 0.09, 0.21, 0.1, 0.04, 0.13],
      STONE,
      0.07,
    );
    broken(
      kit,
      -LONG / 2,
      LONG / 2,
      -DEEP / 2,
      [0.24, 0.31, 0.14, 0.07, 0.1, 0.04, 0.06, 0.15, 0.05, 0.03, 0.08],
      STONE,
      0.07,
    );
    const sides: [number, number[]][] = [
      [-LONG / 2, [0.31, 0.35, 0.26, 0.34, 0.3]],
      [-0.3, [0.12, 0.22, 0.05, 0.09]],
      [0.27, [0.04, 0.1, 0.17, 0.06]],
      [LONG / 2, [0.08, 0.13, 0.05, 0.19, 0.1]],
    ];
    for (const [x, tall] of sides) {
      const step = DEEP / tall.length;
      tall.forEach((t, i) => kit.box([0.07, t, step * 1.02], [x, 0, (i + 0.5) * step - DEEP / 2], STONE));
    }
    for (const [x, y] of [
      [-0.78, 0.05],
      [-0.65, 0.05],
      [-0.52, 0.05],
      [-0.78, 0.17],
      [-0.65, 0.17],
      [-0.39, 0.12],
    ])
      kit.box([0.035, 0.055, 0.02], [x, y, DEEP / 2 + 0.03], shade);
    heap(kit, -0.55, 0, 0.5, 0.75, 0.12, 34);
    heap(kit, 0, 0, 0.5, 0.8, 0.13, 34);
    heap(kit, 0.52, 0, 0.55, 0.85, 0.2, 46);
    // What was left of the church.
    broken(kit, 0.4, 0.64, -0.32, [0.26, 0.12, 0.2], PALE);
    heap(kit, 0, 0.56, 1.7, 0.2, 0.05, 30);
    return kit.done();
  },
  /** The castle over the town: a square keep inside a wall that follows the edge of the rock. */
  rocca: ({ shade }: Dyes) => {
    const kit = new Kit();
    broken(kit, -0.6, 0.5, 0.42, [0.2, 0.26, 0.24, 0.16, 0.25, 0.22], STONE, 0.07);
    broken(kit, -0.5, 0.6, -0.4, [0.24, 0.15, 0.2, 0.26, 0.2], STONE, 0.07);
    for (const [x, z, t] of [
      [-0.6, 0.18, 0.24],
      [-0.56, -0.16, 0.17],
      [0.58, -0.14, 0.22],
      [0.55, 0.2, 0.25],
    ])
      kit.box([0.07, t, 0.4], [x, 0, z], STONE, x * z);
    kit.box([0.34, 0.86, 0.34], [-0.08, 0, 0.02], STONE);
    for (const i of [-1, 0, 1])
      for (const s of [-1, 1])
        kit
          .box([0.07, 0.05, 0.05], [-0.08 + i * 0.13, 0.86, 0.02 + s * 0.145], STONE)
          .box([0.05, 0.05, 0.07], [-0.08 + s * 0.145, 0.86, 0.02 + i * 0.13], STONE);
    for (const y of [0.34, 0.6]) kit.box([0.05, 0.11, 0.012], [-0.08, y, 0.192], shade);
    kit.drum(0.11, 0.13, 0.34, [0.5, 0, 0.38], STONE, 9);
    return kit.done();
  },
  /** The castle after March 1944: half the keep and the foot of its walls. */
  roccarotta: ({ shade }: Dyes) => {
    const kit = new Kit();
    broken(kit, -0.6, 0.5, 0.42, [0.05, 0.14, 0.08, 0.03, 0.12, 0.09], STONE, 0.07);
    broken(kit, -0.5, 0.6, -0.4, [0.11, 0.04, 0.09, 0.15, 0.06], STONE, 0.07);
    kit.box([0.07, 0.12, 0.4], [-0.6, 0, 0.18], STONE).box([0.07, 0.09, 0.4], [0.58, 0, -0.14], STONE);
    kit
      .box([0.34, 0.3, 0.34], [-0.08, 0, 0.02], STONE)
      .box([0.09, 0.58, 0.34], [-0.205, 0, 0.02], STONE)
      .box([0.24, 0.44, 0.08], [-0.1, 0, -0.11], STONE)
      .box([0.05, 0.11, 0.012], [-0.2, 0.34, 0.192], shade);
    heap(kit, 0.12, 0.16, 0.7, 0.6, 0.12, 30);
    return kit.done();
  },
};
