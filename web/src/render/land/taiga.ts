// The houses of Finland and of the Karelian side of the frontier. A house is about one wide, with its door to the south.
// White takes the wall colour.
//
// A Finnish farm was a house of logs, bare and grey or painted with red earth, its corners and window frames white, and a
// cowshed, a barn and a sauna round the yard. Church villages had a church of wood with its bell tower standing apart.
// Viipuri and Helsinki had stone houses of the years about 1900 with round corner towers (after Wikipedia).
import * as THREE from "three";
import { type Dyes, WHITE, gable, hip, onion, type Spot } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [RED, GREY, TRIM] = ["#8c3f30", "#8b8478", "#ece8dc"];
const [COPPER, GOLD, GRANITE] = ["#7fa893", "#d9a93c", "#9b958c"];

/** Rows of windows on the long sides. */
function panes(
  kit: Kit,
  w: number,
  d: number,
  ys: number[],
  n: number,
  colour: string,
  at: Spot = [0, 0, 0],
) {
  for (const y of ys)
    for (const s of [-1, 1])
      for (let k = 0; k < n; k++)
        kit.box(
          [(w / n) * 0.44, 0.13, 0.02],
          [at[0] + ((k + 0.5) / n - 0.5) * w * 0.92, at[1] + y, at[2] + (s * d) / 2],
          colour,
        );
}
/** A house of logs: courses along the walls, and boards in another colour over the corners. */
function logs(kit: Kit, [w, h, d]: Spot, [x, y, z]: Spot, wall: string, corner: string, seam: string) {
  kit.box([w, h, d], [x, y, z], wall);
  for (let k = 1; k * 0.1 < h; k++) kit.box([w + 0.012, 0.014, d + 0.012], [x, y + k * 0.1, z], seam);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) kit.box([0.055, h, 0.055], [x + (a * w) / 2, y, z + (b * d) / 2], corner);
}
/** A round tower with a pointed roof. */
function spire(kit: Kit, [x, y, z]: Spot, r: number, tall: number, wall: string, roof: string, up: number) {
  kit.drum(r, r, tall, [x, y, z], wall, 10);
  kit.put(new THREE.ConeGeometry(r * 1.16, up, 10).translate(x, y + tall + up / 2, z), roof, 0.86, true);
}
/** A roof with its ridge along z, `d` long. The gables take the colour of the wall. */
function across(
  kit: Kit,
  w: number,
  d: number,
  [x, y, z]: Spot,
  up: number,
  colour: string,
  over: number,
  wall: string,
) {
  const [a, b, top] = [w / 2 + over, d / 2 + over, y + up];
  const lit = [0.86, 0.86, 1.08];
  for (const s of [1, -1]) {
    kit.face([x + s * a, y, z + s * b], [x + s * a, y, z - s * b], [x, top, z - s * b], colour, lit);
    kit.face([x + s * a, y, z + s * b], [x, top, z - s * b], [x, top, z + s * b], colour, [0.86, 1.08, 1.08]);
    kit.face([x - s * a, y, z + s * b], [x + s * a, y, z + s * b], [x, top, z + s * b], wall);
  }
}
/** A cross on a thin rod. */
function cross(kit: Kit, [x, y, z]: Spot, tall: number, colour = GOLD) {
  kit
    .box([0.016, tall, 0.016], [x, y, z], colour)
    .box([tall * 0.5, 0.016, 0.016], [x, y + tall * 0.6, z], colour);
}

export const TAIGA_HOUSES = {
  /** A farmhouse painted with red earth. */
  tupa: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.06, 0.06, 0.6], [0, 0, 0], GRANITE);
    logs(kit, [1.04, 0.36, 0.56], [0, 0.05, 0], RED, TRIM, "#73321f");
    gable(kit, 1.04, 0.56, [0, 0.41, 0], 0.34, roof, 0.07, RED);
    for (const x of [-0.36, -0.13, 0.34])
      for (const z of [-0.29, 0.29])
        kit.box([0.15, 0.17, 0.015], [x, 0.15, z], TRIM).box([0.11, 0.13, 0.02], [x, 0.17, z], shade);
    // The porch.
    kit.box([0.24, 0.3, 0.2], [0.11, 0.03, 0.37], RED);
    gable(kit, 0.24, 0.22, [0.11, 0.33, 0.37], 0.1, roof, 0.04, RED);
    kit.box([0.1, 0.2, 0.02], [0.11, 0.05, 0.475], TRIM);
    kit
      .box([0.11, 0.17, 0.11], [-0.12, 0.66, 0], "#b9b0a2")
      .box([0.11, 0.15, 0.11], [0.3, 0.62, -0.06], "#b9b0a2");
    return kit.done();
  },
  /** An older house of bare logs with its sauna, as most stood in Karelia. */
  hirsi: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    logs(kit, [0.78, 0.34, 0.6], [-0.2, 0, -0.08], WHITE, GREY, "#6b6458");
    gable(kit, 0.78, 0.6, [-0.2, 0.34, -0.08], 0.34, roof, 0.08, GREY);
    for (const x of [-0.42, -0.2, 0.02])
      kit.box([0.12, 0.14, 0.02], [x, 0.12, 0.225], TRIM).box([0.08, 0.1, 0.025], [x, 0.14, 0.225], shade);
    kit.box([0.12, 0.18, 0.12], [-0.12, 0.58, -0.1], "#a89f92");
    logs(kit, [0.36, 0.22, 0.34], [0.48, 0, 0.22], GREY, GREY, "#5e574c");
    gable(kit, 0.36, 0.34, [0.48, 0.22, 0.22], 0.17, roof, 0.05, GREY);
    kit.box([0.09, 0.15, 0.02], [0.48, 0, 0.395], shade);
    return kit.done();
  },
  /** A barn for hay with walls that lean out, and stacks of wood. */
  lato: ({ roof }: Dyes) => {
    const kit = new Kit();
    logs(kit, [0.74, 0.3, 0.5], [0, 0, 0], GREY, "#6b6458", "#5e574c");
    gable(kit, 0.74, 0.5, [0, 0.3, 0], 0.26, roof, 0.08, GREY);
    kit.box([0.22, 0.24, 0.02], [0, 0, 0.255], "#3f3a33");
    kit
      .box([0.4, 0.16, 0.12], [0.62, 0, -0.1], "#a98a62")
      .box([0.42, 0.03, 0.15], [0.62, 0.16, -0.1], "#6b5a42");
    return kit.done();
  },
  /** A house of a small town: two floors of boards in a pale colour. */
  puutalo: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.22, 0.07, 0.62], [0, 0, 0], GRANITE);
    kit.box([1.2, 0.6, 0.6], [0, 0.05, 0]);
    kit.box([1.22, 0.03, 0.62], [0, 0.34, 0], TRIM);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) kit.box([0.06, 0.6, 0.06], [a * 0.6, 0.05, b * 0.3], TRIM);
    panes(kit, 1.2, 0.61, [0.13, 0.42], 5, shade);
    gable(kit, 1.2, 0.6, [0, 0.65, 0], 0.26, tile, 0.07, WHITE);
    for (const x of [-0.32, 0.3]) kit.box([0.1, 0.17, 0.1], [x, 0.82, 0], "#a86a52");
    kit.box([0.14, 0.24, 0.03], [0, 0.05, 0.31], "#5a4a38");
    return kit.done();
  },
  /** A stone house of about 1900 on a corner, five floors high, with a round tower. */
  jugend: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.22, 0.16, 0.82], [0, 0, 0], GRANITE);
    kit.box([1.18, 1.0, 0.78], [0, 0.1, 0]);
    panes(kit, 1.16, 0.79, [0.22, 0.44, 0.66, 0.88], 6, shade);
    hip(kit, 1.24, 0.84, [0, 1.1, 0], 0.3, tile, 0.7);
    spire(kit, [0.54, 0, 0.36], 0.17, 1.2, WHITE, tile, 0.4);
    for (const y of [0.24, 0.5, 0.76, 1.02])
      for (const a of [0.2, 1, 1.8])
        kit.box([0.06, 0.12, 0.06], [0.54 + Math.sin(a) * 0.15, y, 0.36 + Math.cos(a) * 0.15], shade);
    kit.box([0.3, 0.26, 0.06], [-0.3, 1.02, 0.38]);
    gable(kit, 0.3, 0.12, [-0.3, 1.28, 0.36], 0.14, tile, 0.02, WHITE);
    return kit.done();
  },
  /** A church of wood on the plan of a cross, and its bell tower beside it. */
  puukirkko: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    const wall = "#d8c27a";
    kit.box([1.0, 0.42, 0.42], [-0.1, 0, -0.06], wall).box([0.42, 0.42, 1.0], [-0.1, 0, -0.06], wall);
    gable(kit, 1.0, 0.42, [-0.1, 0.42, -0.06], 0.36, roof, 0.05, wall);
    across(kit, 0.42, 1.0, [-0.1, 0.42, -0.06], 0.36, roof, 0.05, wall);
    kit.box([0.24, 0.24, 0.24], [-0.1, 0.72, -0.06], wall);
    hip(kit, 0.32, 0.32, [-0.1, 0.96, -0.06], 0.22, roof, 0.01);
    cross(kit, [-0.1, 1.16, -0.06], 0.16);
    for (const x of [-0.44, 0.24])
      for (const z of [-0.28, 0.16]) kit.box([0.1, 0.2, 0.02], [x, 0.12, z], shade);
    // Three floors of the tower, each smaller than the one below, all red.
    for (const [w, y, h] of [
      [0.36, 0, 0.5],
      [0.29, 0.54, 0.26],
      [0.2, 0.84, 0.16],
    ]) {
      kit.box([w, h, w], [0.68, y, 0.36], RED);
      hip(kit, w + 0.1, w + 0.1, [0.68, y + h, 0.36], h * 0.36, roof, 0.01);
    }
    kit.box([0.12, 0.13, 0.3], [0.68, 0.59, 0.36], shade);
    cross(kit, [0.68, 1.02, 0.36], 0.2);
    return kit.done();
  },
  /** Karelia east of the lakes: an Orthodox chapel of logs with a porch, and a small onion of shingles. */
  tsasouna: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    logs(kit, [0.62, 0.42, 0.44], [0.1, 0, 0], "#9a8f7c", GREY, "#6b6458");
    gable(kit, 0.62, 0.44, [0.1, 0.42, 0], 0.36, roof, 0.07, "#9a8f7c");
    logs(kit, [0.3, 0.6, 0.3], [-0.36, 0, 0], "#9a8f7c", GREY, "#6b6458");
    hip(kit, 0.42, 0.42, [-0.36, 0.6, 0], 0.46, roof, 0.01);
    onion(kit, 0.07, [-0.36, 1.02, 0], "#8c9490");
    cross(kit, [-0.36, 1.18, 0], 0.16, shade);
    kit.drum(0.05, 0.05, 0.12, [0.1, 0.74, 0], "#9a8f7c", 6);
    onion(kit, 0.09, [0.1, 0.84, 0], "#8c9490");
    cross(kit, [0.1, 1.04, 0], 0.16, shade);
    kit.box([0.1, 0.24, 0.02], [-0.36, 0, 0.155], shade).box([0.09, 0.12, 0.02], [0.14, 0.16, 0.225], shade);
    return kit.done();
  },
  /** A bunker of the Mannerheim Line: concrete under earth, with slits to the side, stones against tanks, and wire. */
  bunker: () => {
    const kit = new Kit();
    const [earth, stone] = ["#8d8673", "#8f8a80"];
    kit.drum(0.42, 0.72, 0.24, [0, 0, -0.06], earth, 9);
    kit.box([0.7, 0.26, 0.42], [0, 0, 0.12], "#a5a29a").box([0.78, 0.06, 0.5], [0, 0.24, 0.1], "#96938b");
    for (const s of [-1, 1]) {
      kit.box([0.2, 0.06, 0.03], [s * 0.2, 0.13, 0.33], "#1f1e1c");
      kit.box([0.12, 0.2, 0.2], [s * 0.42, 0, 0.26], "#96938b");
    }
    kit.drum(0.09, 0.1, 0.09, [0.1, 0.3, 0.04], "#55534d", 8);
    // Four rows of granite blocks as high as a man's chest.
    for (let i = 0; i < 26; i++) {
      const [x, z] = [((i % 13) - 6) * 0.15 + (i > 12 ? 0.07 : 0), 0.62 + (i > 12 ? 0.13 : 0)];
      kit.drum(0.025, 0.05, 0.12 + ((i * 7) % 5) * 0.012, [x, 0, z], stone, 4);
    }
    for (let i = 0; i < 7; i++) kit.box([0.016, 0.13, 0.016], [(i - 3) * 0.29, 0, 0.92], "#5b4a36");
    for (const y of [0.05, 0.1]) kit.box([1.76, 0.008, 0.008], [0, y, 0.92], "#4a4844");
    return kit.done();
  },
  /** Finland: boards in yellow and white under a wide roof, with a gable at each end. */
  stopTaiga: ({ mole, shade, tile }: Dyes) => {
    const kit = new Kit();
    const wall = "#d6b56c";
    kit.box([1.5, 0.32, 0.4], [0, 0, 0], wall);
    gable(kit, 1.5, 0.4, [0, 0.32, 0], 0.2, tile, 0.07, wall);
    for (const x of [-0.56, 0.56]) {
      kit.box([0.34, 0.5, 0.48], [x, 0, 0], wall);
      across(kit, 0.34, 0.48, [x, 0.5, 0], 0.22, tile, 0.06, wall);
      for (const s of [-1, 1]) kit.box([0.02, 0.5, 0.5], [x + s * 0.17, 0, 0], TRIM);
    }
    panes(kit, 1.46, 0.41, [0.11], 9, shade);
    for (const x of [-0.3, 0.3]) kit.box([0.03, 0.26, 0.03], [x, 0, 0.36], TRIM);
    kit.box([0.72, 0.03, 0.26], [0, 0.26, 0.31], tile);
    kit.box([1.95, 0.07, 0.26], [0, 0, 0.42], mole);
    return kit.done();
  },
};

export const TAIGA_MONUMENTS = {
  /** Viipuri Castle on its island: the white tower of St Olav over walls of granite. */
  viipuriCastle: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.72, 0.86, 0.12, [0, 0, 0], GRANITE, 11);
    kit.drum(0.6, 0.66, 0.26, [0, 0.1, 0], "#a79f92", 9);
    kit
      .box([0.86, 0.42, 0.24], [0, 0.3, -0.26], "#d9d1be")
      .box([0.24, 0.38, 0.6], [-0.34, 0.3, 0], "#d9d1be");
    gable(kit, 0.86, 0.24, [0, 0.72, -0.26], 0.14, "#6f7b73", 0.02, "#d9d1be");
    panes(kit, 0.84, 0.25, [0.16], 6, shade, [0, 0.3, -0.26]);
    kit.box([0.38, 0.62, 0.38], [0.06, 0.3, 0.04], "#a79f92");
    kit.drum(0.2, 0.21, 0.5, [0.06, 0.92, 0.04], "#e9e4d6", 8);
    kit.drum(0.24, 0.22, 0.05, [0.06, 1.4, 0.04], "#d0c8b6", 8);
    kit.dome(0.2, [0.06, 1.45, 0.04], COPPER, 9).drum(0.06, 0.06, 0.12, [0.06, 1.62, 0.04], "#e9e4d6", 6);
    kit.dome(0.07, [0.06, 1.74, 0.04], COPPER, 6).box([0.012, 0.2, 0.012], [0.06, 1.8, 0.04], shade);
    for (const a of [0.4, 1.5, 2.6])
      spire(kit, [Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62], 0.1, 0.34, "#a79f92", "#6f7b73", 0.16);
    return kit.done();
  },
  /** Olavinlinna at Savonlinna: three round towers over the water. */
  olavinlinna: ({ shade }: Dyes) => {
    const kit = new Kit();
    const wall = "#a1998b";
    kit.drum(0.76, 0.86, 0.1, [0, 0, 0], GRANITE, 11);
    kit.box([1.1, 0.4, 0.5], [0, 0.08, 0], wall);
    gable(kit, 1.1, 0.24, [0, 0.48, -0.13], 0.16, "#7a5a48", 0.02, wall);
    for (const [x, z, h] of [
      [-0.52, -0.2, 0.86],
      [0.5, -0.24, 0.8],
      [0.42, 0.3, 0.74],
    ])
      spire(kit, [x, 0.08, z], 0.19, h, wall, "#6b5348", 0.3);
    panes(kit, 1, 0.51, [0.28], 5, shade);
    return kit.done();
  },
  /** The great white church of Helsinki on its steps, with a green dome and four small ones. */
  suurkirkko: ({ shade }: Dyes) => {
    const kit = new Kit();
    const white = "#f3f1ea";
    for (let i = 0; i < 4; i++)
      kit.box([1.5 - i * 0.05, 0.05, 1.2 - i * 0.07], [0, i * 0.05, 0.06], "#c9c2b4");
    kit.box([1.0, 0.5, 0.46], [0, 0.2, 0], white).box([0.46, 0.5, 1.0], [0, 0.2, 0], white);
    for (const s of [-1, 1]) {
      for (const o of [-0.16, -0.055, 0.055, 0.16]) {
        kit
          .drum(0.026, 0.03, 0.42, [o, 0.2, s * 0.56], white, 6)
          .drum(0.026, 0.03, 0.42, [s * 0.56, 0.2, o], white, 6);
      }
      kit
        .box([0.46, 0.08, 0.16], [0, 0.62, s * 0.54], white)
        .box([0.16, 0.08, 0.46], [s * 0.54, 0.62, 0], white);
      for (const t of [-1, 1]) {
        kit.drum(0.09, 0.09, 0.22, [s * 0.36, 0.7, t * 0.36], white, 8);
        kit.dome(0.1, [s * 0.36, 0.92, t * 0.36], COPPER, 8);
      }
    }
    kit.drum(0.24, 0.25, 0.4, [0, 0.7, 0], white, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      kit.box([0.05, 0.2, 0.05], [Math.sin(a) * 0.235, 0.8, Math.cos(a) * 0.235], shade, a);
    }
    const dome = [
      [1, 0],
      [0.96, 0.3],
      [0.78, 0.66],
      [0.46, 0.94],
      [0.18, 1.06],
      [0, 1.08],
    ].map(([a, b]) => new THREE.Vector2(a * 0.27, b * 0.27));
    kit.put(new THREE.LatheGeometry(dome, 14).translate(0, 1.1, 0), COPPER, 0.85, true);
    kit.drum(0.05, 0.05, 0.12, [0, 1.38, 0], white, 6);
    kit.dome(0.055, [0, 1.5, 0], GOLD, 6);
    cross(kit, [0, 1.54, 0], 0.18);
    return kit.done();
  },
  /** St Isaac's in Leningrad: a gold dome on a ring of columns. */
  isaac: ({ shade }: Dyes) => {
    const kit = new Kit();
    const stone = "#b9b2a6";
    kit.box([1.1, 0.56, 0.8], [0, 0, 0], stone);
    for (const s of [-1, 1]) {
      kit.box([0.6, 0.1, 0.24], [0, 0.46, s * 0.48], stone);
      for (let i = 0; i < 6; i++)
        kit.drum(0.03, 0.034, 0.44, [-0.25 + i * 0.1, 0.02, s * 0.54], "#8d5a4c", 6);
      for (const t of [-1, 1]) {
        kit.box([0.17, 0.26, 0.17], [s * 0.42, 0.56, t * 0.28], stone);
        kit.dome(0.09, [s * 0.42, 0.82, t * 0.28], GOLD, 8);
      }
    }
    panes(kit, 1.04, 0.81, [0.16], 6, shade);
    kit.drum(0.2, 0.2, 0.42, [0, 0.56, 0], stone, 12);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      kit.drum(0.02, 0.022, 0.34, [Math.sin(a) * 0.27, 0.58, Math.cos(a) * 0.27], "#8d5a4c", 5);
    }
    kit.drum(0.3, 0.3, 0.04, [0, 0.92, 0], stone, 14).drum(0.22, 0.22, 0.12, [0, 0.96, 0], stone, 12);
    kit.dome(0.24, [0, 1.08, 0], GOLD, 14).drum(0.05, 0.05, 0.14, [0, 1.3, 0], stone, 8);
    kit.dome(0.06, [0, 1.44, 0], GOLD, 8);
    cross(kit, [0, 1.48, 0], 0.16);
    return kit.done();
  },
  /** Valaam: the monastery on its island in Ladoga, white with blue domes and a tall bell tower. */
  valaam: ({ shade }: Dyes) => {
    const kit = new Kit();
    const [white, blue] = ["#efeadd", "#5a83a8"];
    kit.drum(0.86, 1.0, 0.1, [0, 0, 0], GRANITE, 11);
    kit.box([1.3, 0.24, 0.1], [0, 0.1, 0.5], "#a8604c").box([1.3, 0.24, 0.1], [0, 0.1, -0.5], "#a8604c");
    for (const x of [-0.65, 0.65]) kit.box([0.1, 0.24, 1.1], [x, 0.1, 0], "#a8604c");
    kit.box([0.6, 0.52, 0.5], [0.12, 0.1, 0], white);
    hip(kit, 0.66, 0.56, [0.12, 0.62, 0], 0.1, blue, 0.2);
    kit.drum(0.13, 0.13, 0.22, [0.12, 0.66, 0], white, 8);
    onion(kit, 0.17, [0.12, 0.88, 0], blue);
    for (const x of [-0.1, 0.34])
      for (const z of [-0.17, 0.17]) {
        kit.drum(0.055, 0.055, 0.14, [x, 0.64, z], white, 6);
        onion(kit, 0.08, [x, 0.78, z], blue);
      }
    kit.box([0.26, 1.1, 0.26], [-0.34, 0.1, 0], white);
    kit.box([0.12, 0.2, 0.28], [-0.34, 0.86, 0], shade);
    onion(kit, 0.16, [-0.34, 1.2, 0], blue);
    return kit.done();
  },
};
