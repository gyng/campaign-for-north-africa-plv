// The mud-brick houses of Afghanistan, and the few buildings that everybody there knows. A house is about one wide, with its door
// to the south, and white takes the colour of the copy. Families lived behind high walls of rammed earth, round a yard with a
// tree. Hill villages stood on each other's flat roofs. After photographs of the time and Wikipedia.
import type { Dyes } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [MUD, DUST, POLE, LEAF, STONE] = ["#b59b74", "#c8b088", "#6b543a", "#7c8f4c", "#9a8f7c"];
const [BLUE, SKY, WHITE_TILE, DARK] = ["#2f7f9c", "#5fb0bd", "#e8e6da", "#3c342b"];

const hole = (kit: Kit, x: number, y: number, z: number, colour: string, w = 0.08, h = 0.13) =>
  kit.box([w, h, 0.016], [x, y, z], colour);
/** A flat roof of earth on poles, whose ends show under it. */
function flat(kit: Kit, w: number, d: number, [x, y, z]: [number, number, number]) {
  kit.box([w + 0.03, 0.035, d + 0.03], [x, y, z], DUST);
  for (let k = 0; k < 4; k++)
    kit.box([0.02, 0.02, 0.05], [x + ((k - 1.5) * w) / 4, y - 0.025, z + d / 2], POLE);
}
/** Trees of an orchard, or the poplars along a ditch. */
const tree = (kit: Kit, x: number, z: number, r: number, tall = 1) =>
  kit
    .drum(0.014, 0.018, 0.12 * tall, [x, 0, z], POLE, 5)
    .drum(r * 0.45, r, r * 1.5 * tall, [x, 0.1 * tall, z], LEAF, 7);

export const HINDUKUSH_HOUSES = {
  /** A walled yard with rooms along two sides, a tower at one corner, and a tree. */
  qala: ({ shade }: Dyes) => {
    const kit = new Kit();
    for (const s of [-1, 1]) {
      kit.box([1.02, 0.26, 0.05], [0, 0, s * 0.42]);
      kit.box([0.05, 0.26, 0.86], [s * 0.49, 0, 0]);
    }
    kit.box([0.96, 0.32, 0.28], [0, 0, -0.29]);
    flat(kit, 0.96, 0.28, [0, 0.32, -0.29]);
    kit.box([0.26, 0.28, 0.4], [-0.35, 0, 0.05]);
    flat(kit, 0.26, 0.4, [-0.35, 0.28, 0.05]);
    kit
      .drum(0.1, 0.13, 0.46, [0.46, 0, 0.39], "#ffffff", 8)
      .drum(0.115, 0.115, 0.03, [0.46, 0.46, 0.39], DUST, 8);
    hole(kit, 0.02, 0, 0.45, shade, 0.15, 0.19);
    for (const x of [-0.05, 0.2]) hole(kit, x, 0.12, -0.145, shade);
    tree(kit, 0.18, 0.12, 0.13);
    return kit.done();
  },
  /** Houses that climb a slope: the roof of one is the yard of the next. */
  terraced: ({ shade }: Dyes) => {
    const kit = new Kit();
    const rows: [number, number, number, number, number][] = [
      [-0.22, 0.24, 0.5, 0.3, 0.24],
      [0.26, 0.2, 0.42, 0.32, 0.2],
      [0.04, -0.08, 0.6, 0.34, 0.42],
      [-0.2, -0.34, 0.4, 0.26, 0.58],
    ];
    for (const [x, z, w, d, y] of rows) {
      kit.box([w, y, d], [x, 0, z]);
      flat(kit, w, d, [x, y, z]);
      for (const o of [-0.25, 0.2]) hole(kit, x + o * w, y - 0.17, z + d / 2 + 0.006, shade, 0.07, 0.1);
    }
    kit.box([0.1, 0.07, 0.1], [0.12, 0.45, -0.1], "#b98a4a");
    return kit.done();
  },
  /** Shops with their shutters up under one long roof. */
  dukan: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1, 0.3, 0.4], [0, 0, -0.04]);
    flat(kit, 1, 0.4, [0, 0.3, -0.04]);
    for (let k = 0; k < 4; k++) {
      const x = -0.37 + k * 0.247;
      hole(kit, x, 0.02, 0.165, shade, 0.19, 0.2);
      kit.box([0.21, 0.015, 0.14], [x, 0.23, 0.24], ["#a5654a", "#7f8a76", "#b99a5c", "#66808a"][k]);
      for (const s of [-0.09, 0.09]) kit.box([0.012, 0.23, 0.012], [x + s, 0, 0.3], POLE);
    }
    return kit.done();
  },
  /** A small mosque of a village or a quarter: a porch on wooden posts, and one low minaret. */
  masjidak: ({ shade, green }: Dyes) => {
    const kit = new Kit();
    kit.box([1, 0.4, 0.5], [0, 0, -0.18]);
    flat(kit, 1, 0.8, [0, 0.4, -0.04]);
    for (let k = 0; k < 5; k++) kit.box([0.035, 0.4, 0.035], [-0.44 + k * 0.22, 0, 0.32], POLE);
    for (const x of [-0.28, 0, 0.28]) hole(kit, x, 0.02, 0.08, shade, 0.12, 0.24);
    kit.drum(0.075, 0.09, 0.78, [0.58, 0, 0.2]).drum(0.1, 0.09, 0.03, [0.58, 0.78, 0.2], DUST);
    kit.drum(0.06, 0.06, 0.1, [0.58, 0.81, 0.2]).drum(0, 0.075, 0.1, [0.58, 0.91, 0.2], green);
    return kit.done();
  },
};

/** Walls of rammed earth round a mound, with round towers. */
function fortress(kit: Kit, w: number, d: number, tall: number, colour: string, towers: number) {
  for (const s of [-1, 1]) {
    kit
      .box([w, tall, 0.07], [0, 0.1, (s * d) / 2], colour)
      .box([0.07, tall, d], [(s * w) / 2, 0.1, 0], colour);
    for (let k = 0; k <= towers; k++)
      kit.drum(0.085, 0.12, tall * 1.22, [(k / towers - 0.5) * w, 0.08, (s * d) / 2], colour, 9);
  }
  for (const s of [-1, 1]) kit.drum(0.085, 0.12, tall * 1.22, [(s * w) / 2, 0.08, 0], colour, 9);
}

export const HINDUKUSH_MONUMENTS = {
  /** The Bala Hissar over Kabul: old walls that go up and down a spur, and barracks inside. */
  balahissar: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.72, 1.05, 0.22, [0, 0, 0], STONE, 11);
    fortress(kit, 1.1, 0.7, 0.32, MUD, 4);
    kit.box([0.6, 0.24, 0.16], [0, 0.2, -0.12], DUST).box([0.2, 0.3, 0.2], [0.3, 0.2, 0.12], MUD);
    for (const x of [-0.2, -0.05, 0.1, 0.25]) hole(kit, x, 0.28, -0.035, shade, 0.05, 0.08);
    return kit.done();
  },
  /** The citadel of Herat, on the mound that stands in the old city. */
  ikhtiyar: () => {
    const kit = new Kit();
    kit.drum(0.85, 1.05, 0.18, [0, 0, 0], MUD, 12);
    fortress(kit, 1.36, 0.56, 0.42, "#b39468", 5);
    kit.box([0.42, 0.5, 0.42], [-0.5, 0.12, 0], "#ab8d62");
    for (const s of [-1, 1]) kit.drum(0.1, 0.13, 0.62, [-0.5 + s * 0.2, 0.12, 0.2], "#ab8d62", 10);
    kit.box([0.22, 0.05, 0.012], [-0.5, 0.56, 0.215], BLUE);
    return kit.done();
  },
  /** What was left of the Musalla of Herat: leaning minarets that have lost their tiles, and a ribbed dome. */
  musalla: () => {
    const kit = new Kit();
    for (const [x, z, tall] of [
      [-0.7, -0.4, 1.2],
      [-0.2, -0.45, 1.24],
      [0.3, -0.4, 1.16],
      [0.72, -0.3, 1.2],
      [-0.5, 0.4, 1.12],
    ])
      kit
        .drum(0.05, 0.075, tall, [x, 0, z], "#b99b6e", 9)
        .drum(0.056, 0.058, 0.1, [x, tall * 0.7, z], BLUE, 9);
    kit
      .box([0.44, 0.32, 0.44], [0.3, 0, 0.32], "#c3a679")
      .drum(0.17, 0.18, 0.14, [0.3, 0.32, 0.32], BLUE, 12);
    kit.dome(0.2, [0.3, 0.46, 0.32], SKY, 12);
    return kit.done();
  },
  /** The shrine at Mazar-i-Sharif, all in blue tiles, on a white court. */
  blueshrine: () => {
    const kit = new Kit();
    kit.box([2, 0.03, 1.5], [0, 0, 0], WHITE_TILE);
    kit.box([1.1, 0.4, 0.62], [0, 0.03, -0.06], SKY).box([1.14, 0.05, 0.66], [0, 0.4, -0.06], BLUE);
    for (const s of [-1, 1]) {
      kit.box([0.4, 0.56, 0.09], [0, 0.03, -0.06 + s * 0.31], BLUE);
      kit.box([0.22, 0.38, 0.1], [0, 0.03, -0.06 + s * 0.312], "#1f5468");
      for (const x of [-0.21, 0.21]) kit.drum(0.028, 0.034, 0.72, [x, 0.03, -0.06 + s * 0.35], WHITE_TILE, 7);
      kit.drum(0.17, 0.17, 0.12, [s * 0.27, 0.44, -0.06], BLUE, 12);
      kit.dome(0.18, [s * 0.27, 0.56, -0.06], "#6cc0c8", 12);
      for (const z of [-0.36, 0.24])
        kit.drum(0.035, 0.045, 0.62, [s * 0.55, 0.03, z], SKY, 8).dome(0.045, [s * 0.55, 0.65, z], BLUE, 8);
    }
    return kit.done();
  },
  /** The Tajbeg Palace on its round hill in the south of Kabul. */
  tajbeg: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.5, 0.95, 0.26, [0, 0, 0], MUD, 12).drum(0.62, 0.7, 0.03, [0, 0.12, 0], DUST, 12);
    kit.box([0.62, 0.3, 0.32], [0, 0.26, 0], "#e6d8b8").box([0.68, 0.03, 0.38], [0, 0.55, 0], "#f0e6cc");
    for (const x of [-0.3, 0.3])
      kit.drum(0.1, 0.1, 0.34, [x, 0.26, 0.1], "#e6d8b8", 10).dome(0.1, [x, 0.6, 0.1], "#8f9c92", 10);
    for (const s of [-1, 1])
      for (const y of [0.31, 0.43])
        for (let k = 0; k < 5; k++) hole(kit, -0.18 + k * 0.09, y, s * 0.165, shade, 0.045, 0.07);
    return kit.done();
  },
  /** The mouth of the tunnel under the Salang, 3,200 metres up, and the galleries that keep snow off the road. */
  tunnel: ({ shade }: Dyes) => {
    const kit = new Kit();
    for (const [x, z, r, tall] of [
      [-0.5, -0.45, 0.5, 0.8],
      [0.15, -0.6, 0.6, 1.0],
      [0.7, -0.4, 0.45, 0.7],
    ])
      kit
        .drum(0.12, r, tall, [x, -0.05, z], STONE, 7)
        .drum(0.05, 0.16, 0.14, [x, tall - 0.1, z], "#eef2f4", 7);
    kit
      .box([0.44, 0.34, 0.3], [0.1, 0, -0.02], "#a8a394")
      .box([0.52, 0.06, 0.34], [0.1, 0.34, -0.02], "#bcb7a8");
    hole(kit, 0.1, 0, 0.135, shade, 0.26, 0.26);
    kit.box([0.95, 0.03, 0.34], [-0.55, 0.26, 0.24], "#a8a394");
    for (let k = 0; k < 6; k++) kit.box([0.035, 0.26, 0.035], [-0.98 + k * 0.17, 0, 0.39], "#a8a394");
    return kit.done();
  },
  /** The cliff of Bamyan with its two great standing Buddhas, cut in the sixth century, and hundreds of caves. They stood until 2001. */
  bamyancliff: () => {
    const kit = new Kit();
    kit.box([2.4, 0.86, 0.34], [0, 0, -0.2], "#c39a72").box([2.5, 0.2, 0.42], [0, 0, -0.16], "#b38c66");
    for (const [x, w, tall] of [
      [-0.72, 0.28, 0.72],
      [0.62, 0.21, 0.52],
    ]) {
      kit.box([w, tall, 0.02], [x, 0, -0.025], "#6f5540");
      kit
        .box([w * 0.42, tall * 0.72, 0.04], [x, 0.02, -0.01], "#c9a27c")
        .dome(w * 0.17, [x, 0.02 + tall * 0.72, 0], "#c9a27c", 8);
    }
    for (let k = 0; k < 26; k++) {
      const x = -1.1 + ((k * 0.377) % 2.2);
      if (Math.abs(x + 0.72) < 0.2 || Math.abs(x - 0.62) < 0.16) continue;
      hole(kit, x, 0.24 + ((k * 0.171) % 0.5), -0.028, DARK, 0.045, 0.06);
    }
    return kit.done();
  },
  /** An airfield: one runway, parking places, a tower, and the earth walls round the aircraft. */
  afghanfield: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([4.6, 0.012, 0.34], [0, 0, 0], "#6d6a64").box([2.4, 0.011, 0.5], [0.4, 0, 0.62], "#8d8779");
    for (const x of [-0.7, 1.5]) kit.box([0.15, 0.011, 0.5], [x, 0, 0.36], "#6d6a64");
    for (let k = -6; k <= 6; k++) kit.box([0.17, 0.015, 0.02], [k * 0.34, 0, 0], "#d8d3c4");
    for (let k = 0; k < 6; k++)
      kit
        .box([0.03, 0.09, 0.3], [-0.6 + k * 0.4, 0, 0.78], MUD)
        .box([0.36, 0.09, 0.03], [-0.42 + k * 0.4, 0, 0.93], MUD);
    kit.box([0.14, 0.42, 0.14], [2.0, 0, 0.8], "#d8ccb0").box([0.22, 0.1, 0.22], [2.0, 0.42, 0.8], shade);
    for (const x of [-1.6, -1.25, -0.9]) kit.box([0.28, 0.12, 0.2], [x, 0, 0.8], "#a6a08e");
    return kit.done();
  },
  /** A post on a hill: a trench, bags of earth, a gun in its pit and a hut half in the ground. */
  zastava: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.5, 0.8, 0.16, [0, 0, 0], STONE, 10);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      if (k !== 4)
        kit.box([0.2, 0.09, 0.07], [Math.cos(a) * 0.44, 0.15, Math.sin(a) * 0.44], "#a08c66", -a + 1.57);
    }
    kit
      .box([0.34, 0.12, 0.24], [-0.1, 0.15, -0.12], MUD)
      .box([0.4, 0.03, 0.3], [-0.1, 0.27, -0.12], "#8a7a58");
    hole(kit, -0.1, 0.16, 0.005, shade, 0.07, 0.09);
    kit
      .drum(0.09, 0.1, 0.02, [0.2, 0.15, 0.12], DARK, 10)
      .box([0.26, 0.02, 0.02], [0.28, 0.24, 0.12], "#4f5545", 0.5);
    kit.box([0.012, 0.4, 0.012], [-0.3, 0.15, 0.1], POLE);
    return kit.done();
  },
  /** Caves in a hillside with a wall of stones before them, as at Zhawar and Tora Bora. */
  caves: () => {
    const kit = new Kit();
    for (const [x, z, r, tall] of [
      [-0.45, -0.25, 0.45, 0.5],
      [0.1, -0.35, 0.55, 0.66],
      [0.6, -0.2, 0.4, 0.42],
    ])
      kit.drum(0.14, r, tall, [x, -0.04, z], "#8f8069", 7);
    for (const x of [-0.42, 0.06, 0.5]) hole(kit, x, 0, 0.13 + (x > 0.3 ? -0.02 : 0), DARK, 0.13, 0.15);
    for (let k = 0; k < 9; k++)
      kit.box([0.12, 0.06, 0.07], [-0.55 + k * 0.14, 0, 0.36 + (k % 3) * 0.015], STONE, k * 0.3);
    return kit.done();
  },
};
