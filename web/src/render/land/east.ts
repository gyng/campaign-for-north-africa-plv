// The houses of Malaya and of Kyushu. A house is about one wide, with its door to the south. White takes the wall colour.
//
// Malaya: a shophouse is a narrow house two or three storeys high in a row, its upper floors built out over a covered way
// (URA Singapore, Understanding the Shophouse). A Malay house stands on posts, with a porch and stairs in front and the
// kitchen behind. The Hokkien built temples with a ridge that turns up at both ends.
// Kyushu: town houses of wood with a lattice and a small roof between the floors, white storehouses that fire could not get
// into, and in the south farms under two thatched roofs side by side (futamune-zukuri).
import type { Dyes, Spot } from "./buildings.ts";
import { WHITE, gable, hip } from "./buildings.ts";
import { Kit } from "./kit.ts";

/** Says what stands for it far away: a box with walls in this colour, or only a slab if nothing is left of it. */
function far(kit: Kit, wall: string, slab = false) {
  const g = kit.done();
  Object.assign(g.userData, { wall, slab });
  return g;
}
/** One slope of a roof, from the edge `a` to `b` up to the line above it. It always looks up. */
function slope(kit: Kit, a: Spot, b: Spot, up: Spot, over: Spot, colour: string) {
  const high = (b[2] - a[2]) * (up[0] - a[0]) - (b[0] - a[0]) * (up[2] - a[2]);
  if (high < 0) [a, b, up, over] = [b, a, over, up];
  kit.face(a, b, up, colour, [0.86, 0.86, 1.06]);
  kit.face(a, up, over, colour, [0.86, 1.06, 1.06]);
}
/** Four shophouses in a row, `floors` high, each with a front of its own. */
function terrace({ shade, tile, green }: Dyes, floors: number) {
  const kit = new Kit();
  const [wide, deep, floor] = [0.43, 1.0, 0.36];
  const top = floor * floors + 0.06;
  const coats = [WHITE, "#d8dccb", "#f0d9b8", "#c9d6d8"];
  const shutters = [green, "#5d7f92", green, "#8a5a44"];
  coats.forEach((coat, i) => {
    const x = (i - 1.5) * wide;
    // The shop stands back behind the covered way, and the rooms above come out over it.
    kit.box([wide, floor, deep - 0.19], [x, 0, -0.095], coat);
    kit.box([wide - 0.05, floor - 0.02, 0.02], [x, 0, deep / 2 - 0.18], shade);
    kit.box([0.12, 0.2, 0.02], [x, 0, -deep / 2], shade);
    kit.box([0.1, 0.14, 0.02], [x, floor + 0.1, -deep / 2], shade);
    kit.box([wide, top - floor, deep], [x, floor, 0], coat);
    kit.box([wide * 0.99, 0.05, 0.03], [x, floor, deep / 2], "#efe6d0");
    for (let f = 1; f < floors; f++)
      for (const o of [-0.115, 0, 0.115])
        kit.box([0.075, 0.21, 0.02], [x + o, f * floor + 0.09, deep / 2], shutters[i]);
    // A signboard over the shop.
    kit.box(
      [0.26, 0.055, 0.02],
      [x, floor - 0.075, deep / 2 - 0.01],
      ["#a8402f", "#2f3a34", "#c99a3f", "#a8402f"][i],
    );
    // Where the light comes into the house: a small roof lifted over the big one.
    if (i % 3 === 0) {
      kit.box([0.22, 0.12, 0.24], [x, top + 0.18, 0], coat);
      gable(kit, 0.22, 0.24, [x, top + 0.3, 0], 0.07, tile, 0.04, coat);
    }
  });
  const half = wide * 2;
  gable(kit, half * 2, deep, [0, top, 0], 0.26, tile, 0.03);
  // Walls against fire stand up between the roofs, and come down to the pillars of the covered way.
  for (let i = 0; i <= 4; i++) {
    const x = (i - 2) * wide;
    kit.box([0.05, floor, 0.06], [x, 0, deep / 2 - 0.03], "#e6dcc4");
    for (const s of [-1, 1]) {
      const [lo, hi, z] = [top + 0.03, top + 0.32, s * (deep / 2 + 0.03)];
      for (const e of [-0.02, 0.02])
        kit.face([x + e, lo - 0.04, z], [x + e, hi, 0], [x + e, lo - 0.04, 0], "#e6dcc4");
      slope(kit, [x - 0.02, lo, z], [x + 0.02, lo, z], [x + 0.02, hi, 0], [x - 0.02, hi, 0], "#e6dcc4");
    }
  }
  return kit.done();
}
/** A roof of a temple or a great house: low and wide at the eaves, with a gable on top of it. */
function temple(kit: Kit, w: number, d: number, at: Spot, up: number, colour: string, wall: string) {
  const [x, y, z] = at;
  const mid = up * 0.45;
  const [a, b, c, e] = [w / 2, d / 2, w * 0.33, d * 0.24];
  const p = (dx: number, dy: number, dz: number): Spot => [x + dx, y + dy, z + dz];
  for (const s of [-1, 1]) {
    slope(kit, p(-a, 0, s * b), p(a, 0, s * b), p(c, mid, s * e), p(-c, mid, s * e), colour);
    slope(kit, p(s * a, 0, -b), p(s * a, 0, b), p(s * c, mid, e), p(s * c, mid, -e), colour);
  }
  gable(kit, c * 2, e * 2, [x, y + mid, z], up - mid, colour, 0.04, wall);
  kit.box([c * 2 + 0.1, 0.05, 0.06], [x, y + up - 0.02, z], "#5d6365");
}

export const EAST = {
  terrace: (dyes: Dyes) => terrace(dyes, 2),
  terrace3: (dyes: Dyes) => terrace(dyes, 3),
  /** A house on posts under palm leaves: the main house, the porch with its stairs, and the kitchen behind. */
  kampong: ({ roof, shade, tile }: Dyes) => {
    const kit = new Kit();
    const [board, dark] = ["#a98a62", "#8a6c4a"];
    const up = 0.24;
    for (const x of [-0.42, 0, 0.42])
      for (const z of [-0.26, 0.24]) kit.box([0.045, up, 0.045], [x, 0, z], shade);
    kit.box([0.98, 0.3, 0.6], [0, up, 0], board);
    gable(kit, 0.98, 0.6, [0, up + 0.3, 0], 0.44, roof, 0.13, dark);
    kit.box([1.26, 0.03, 0.05], [0, up + 0.73, 0], "#6f5631");
    // Windows down to the floor, with rails.
    for (const x of [-0.36, -0.12]) kit.box([0.11, 0.2, 0.02], [x, up + 0.04, 0.305], shade);
    for (const x of [-0.26, 0.1, 0.34]) kit.box([0.11, 0.2, 0.02], [x, up + 0.04, -0.305], shade);
    kit.box([0.42, 0.24, 0.3], [0.26, up - 0.04, 0.42], board);
    gable(kit, 0.42, 0.34, [0.26, up + 0.2, 0.42], 0.2, roof, 0.07, dark);
    for (const x of [0.09, 0.43]) kit.box([0.04, up, 0.04], [x, 0, 0.54], shade);
    for (const [y, z] of [
      [0.12, 0.62],
      [0.04, 0.7],
    ])
      kit.box([0.17, 0.04, 0.08], [0.26, y, z], tile);
    kit.box([0.44, 0.22, 0.3], [-0.24, 0.12, -0.5], dark);
    gable(kit, 0.44, 0.32, [-0.24, 0.34, -0.5], 0.2, roof, 0.08, dark);
    return kit.done();
  },
  /** A church of the Spanish friars: thick walls with buttresses, a stepped front, and a bell tower that stands low against
   * earthquakes. */
  simbahan: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    const [wall, trim] = ["#cfbf9f", "#e6dabd"];
    kit.box([1.25, 0.5, 0.56], [0.12, 0, 0], wall);
    gable(kit, 1.25, 0.56, [0.12, 0.5, 0], 0.3, tile, 0.04, wall);
    for (const x of [-0.2, 0.1, 0.4, 0.68])
      for (const s of [-1, 1]) {
        kit.box([0.09, 0.34, 0.12], [x, 0, s * 0.32], wall);
        kit.box([0.09, 0.16, 0.02], [x + 0.15, 0.22, s * 0.285], shade);
      }
    // The front, with its curves told as steps.
    kit.box([0.09, 0.62, 0.72], [-0.54, 0, 0], trim);
    kit.box([0.09, 0.18, 0.46], [-0.54, 0.62, 0], trim);
    kit.box([0.09, 0.12, 0.2], [-0.54, 0.8, 0], trim);
    kit.box([0.02, 0.28, 0.17], [-0.59, 0, 0], shade);
    kit.box([0.02, 0.13, 0.12], [-0.59, 0.42, 0], shade);
    for (const [r, y, h] of [
      [0.21, 0, 0.42],
      [0.18, 0.42, 0.26],
      [0.15, 0.68, 0.22],
    ]) {
      kit.drum(r, r, h, [-0.46, y, 0.52], wall, 8);
      kit.drum(r + 0.025, r + 0.025, 0.03, [-0.46, y + h - 0.03, 0.52], trim, 8);
    }
    kit.box([0.32, 0.11, 0.06], [-0.46, 0.73, 0.52], shade);
    kit.drum(0, 0.16, 0.14, [-0.46, 0.9, 0.52], tile, 8);
    return kit.done();
  },
  /** A Chinese temple: two halls with a court between them, and dragons on the ridges. */
  joss: ({ green }: Dyes) => {
    const kit = new Kit();
    const [red, clay] = ["#a63a2a", "#b0623c"];
    kit.box([1.36, 0.07, 1.3], [0, 0, 0], "#b9ab90");
    for (const [z, w, h] of [
      [0.36, 1.16, 0.36],
      [-0.38, 1.16, 0.46],
    ]) {
      kit.box([w, h, 0.36], [0, 0.07, z], "#e4d3b0");
      gable(kit, w, 0.44, [0, h + 0.07, z], 0.24, clay, 0.07, "#e4d3b0");
      const [y, end] = [h + 0.31, w / 2 + 0.07];
      kit.box([w * 0.8, 0.05, 0.05], [0, y - 0.01, z], green);
      // The ridge turns up at its ends like the tail of a swallow.
      for (const s of [-1, 1])
        for (const [t, u] of [
          [0.026, 1],
          [-0.026, -1],
        ]) {
          const [a, b]: Spot[] = [
            [s * w * 0.4, y - 0.01, z + t],
            [s * w * 0.4, y + 0.04, z + t],
          ];
          const tip: Spot = [s * (end + 0.09), y + 0.17, z + t];
          if (u * s > 0) kit.face(a, tip, b, green);
          else kit.face(a, b, tip, green);
        }
    }
    for (const s of [-1, 1]) kit.box([0.1, 0.3, 0.5], [s * 0.53, 0.07, 0], "#e4d3b0");
    for (const x of [-0.42, -0.15, 0.15, 0.42]) kit.box([0.05, 0.36, 0.05], [x, 0.07, 0.6], red);
    kit.box([0.96, 0.05, 0.06], [0, 0.4, 0.6], "#c99a3f");
    kit.box([0.22, 0.28, 0.02], [0, 0.07, 0.55], red);
    kit.drum(0.05, 0.04, 0.09, [0, 0.07, 0.02], "#c99a3f", 6);
    return kit.done();
  },
  /** A tin dredge on the pond that it digs for itself, white sand behind it. Seventy-five metres long, and five floors high. */
  dredge: ({ iron }: Dyes) => {
    const kit = new Kit();
    const [tin, rust] = ["#8c8f8b", "#7c5a44"];
    // Banks of washed sand, and water as brown as it is green.
    const shore = Array.from({ length: 14 }, (_, i): [number, number] => {
      const a = (i / 14) * Math.PI * 2;
      const r = 0.9 + 0.13 * Math.sin(i * 2.6) + (i > 5 && i < 9 ? 0.14 : 0);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    shore.forEach(([x, z], i) => {
      const [u, w] = shore[(i + 1) % 14];
      const [out, down, foot] = [1.13, -0.12, "#b98f68"];
      kit.face([0, 0.02, 0], [u, 0.02, w], [x, 0.02, z], "#6f978b");
      slope(kit, [x * out, down, z * out], [u * out, down, w * out], [u, 0.03, w], [x, 0.03, z], foot);
    });
    kit.box([1.0, 0.07, 0.44], [0, 0.03, 0], rust);
    kit.box([0.62, 0.36, 0.4], [-0.08, 0.1, 0], tin);
    gable(kit, 0.62, 0.4, [-0.08, 0.46, 0], 0.09, "#777b78", 0.03, tin);
    kit.box([0.26, 0.2, 0.26], [-0.04, 0.5, 0], tin);
    gable(kit, 0.26, 0.26, [-0.04, 0.7, 0], 0.06, "#777b78", 0.02, tin);
    kit.box([0.6, 0.05, 0.41], [-0.08, 0.27, 0], "#5b5d59");
    // The ladder of buckets goes down into the water in front, under its gantry.
    for (const s of [-1, 1]) {
      kit.box([0.035, 0.56, 0.035], [0.38, 0.1, s * 0.13], iron);
      slope(
        kit,
        [0.86, 0.02, s * 0.06],
        [0.86, 0.08, s * 0.06],
        [0.2, 0.56, s * 0.06],
        [0.2, 0.48, s * 0.06],
        iron,
      );
      // Chutes let the washed sand out behind.
      kit.face([-0.38, 0.3, s * 0.1], [-0.38, 0.3, s * 0.18], [-0.84, 0.1, s * 0.2], "#a5a59c");
      kit.face([-0.38, 0.3, s * 0.1], [-0.84, 0.1, s * 0.2], [-0.84, 0.1, s * 0.1], "#a5a59c");
    }
    slope(kit, [0.86, 0.08, -0.06], [0.86, 0.08, 0.06], [0.2, 0.56, 0.06], [0.2, 0.56, -0.06], rust);
    kit.box([0.04, 0.04, 0.32], [0.38, 0.65, 0], iron);
    kit.drum(0.03, 0.035, 0.34, [-0.3, 0.46, 0.1], iron, 6);
    kit.drum(0.16, 0.34, 0.1, [-0.78, 0, 0.36], "#e4dbc4", 7);
    kit.drum(0.12, 0.28, 0.08, [-0.6, 0, -0.52], "#e4dbc4", 7);
    return kit.done();
  },

  /** Kyushu: two houses of a street, with a lattice below, a small roof over it, and low rooms above. */
  machiya: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    const wood = "#6b5442";
    for (const [x, w, h, plaster] of [
      [-0.27, 0.56, 0.62, "#d9d0bb"],
      [0.29, 0.54, 0.54, "#a8957a"],
    ] as const) {
      kit.box([w, 0.34, 0.86], [x, 0, 0], wood);
      kit.box([w - 0.02, h - 0.34, 0.74], [x, 0.34, -0.03], plaster);
      for (let k = 0; k < 5; k++) kit.box([0.02, 0.22, 0.02], [x - w * 0.34 + k * 0.055, 0.05, 0.435], shade);
      kit.box([0.14, 0.26, 0.02], [x + w * 0.24, 0, 0.432], "#2f2822");
      kit.box([w * 0.7, 0.08, 0.02], [x, h - 0.16, 0.345], shade);
      slope(
        kit,
        [x - w / 2 - 0.02, 0.33, 0.56],
        [x + w / 2 + 0.02, 0.33, 0.56],
        [x + w / 2 + 0.02, 0.43, 0.32],
        [x - w / 2 - 0.02, 0.43, 0.32],
        tile,
      );
      gable(kit, w, 0.8, [x, h, -0.03], 0.23, tile, 0.05, plaster);
      kit.box([w + 0.12, 0.04, 0.06], [x, h + 0.21, -0.03], "#5d6365");
    }
    return far(kit, "#8a7762");
  },
  /** A house in a garden with a hipped roof. */
  yashiki: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.box([0.98, 0.34, 0.6], [0, 0.04, 0], "#cdbf9f");
    kit.box([1.02, 0.04, 0.72], [0, 0, 0.04], "#6b5442");
    kit.box([0.6, 0.22, 0.02], [-0.12, 0.08, 0.305], "#e9e2cc");
    for (const x of [-0.4, -0.2, 0, 0.18]) kit.box([0.025, 0.26, 0.03], [x, 0.06, 0.31], shade);
    temple(kit, 1.24, 0.92, [0, 0.38, 0], 0.36, tile, "#d9d0bb");
    kit.box([0.34, 0.26, 0.34], [-0.34, 0, -0.42], "#6b5442");
    gable(kit, 0.34, 0.34, [-0.34, 0.26, -0.42], 0.12, tile, 0.05, "#d9d0bb");
    return far(kit, "#cdbf9f");
  },
  /** A farm of the south: the house and the kitchen each under a thatched roof of its own, with a gutter between them. */
  minka: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    const [thatch, wood] = ["#8f7d56", "#7a614a"];
    for (const [x, z, w, d, up] of [
      [-0.24, 0.02, 0.74, 0.72, 0.5],
      [0.5, -0.02, 0.5, 0.62, 0.42],
    ]) {
      kit.box([w, 0.27, d], [x, 0, z], wood);
      hip(kit, w + 0.22, d + 0.24, [x, 0.25, z], up, thatch, 0.3);
      kit.box([0.36, 0.05, 0.09], [x, 0.24 + up, z], "#6f5f40");
    }
    kit.box([0.44, 0.19, 0.02], [-0.28, 0.03, 0.385], "#e9e2cc");
    for (const x of [-0.5, -0.36, -0.2, -0.06]) kit.box([0.025, 0.24, 0.03], [x, 0, 0.39], shade);
    kit.box([0.16, 0.22, 0.02], [0.5, 0, 0.295], shade);
    // The storehouse is the only thing here with tiles.
    kit.box([0.3, 0.32, 0.26], [-0.62, 0, -0.56], "#ece6d6");
    gable(kit, 0.3, 0.26, [-0.62, 0.32, -0.56], 0.13, tile, 0.04, "#ece6d6");
    return far(kit, "#7a614a");
  },
  /** A storehouse: walls of clay a foot thick, white above, with dark tiles in a net of plaster below. */
  kura: ({ tile }: Dyes) => {
    const kit = new Kit();
    kit.box([0.62, 0.62, 0.78], [0, 0, 0], "#ece6d6");
    kit.box([0.64, 0.22, 0.8], [0, 0, 0], "#50565a");
    for (const y of [0.07, 0.15]) kit.box([0.65, 0.012, 0.81], [0, y, 0], "#ece6d6");
    gable(kit, 0.62, 0.78, [0, 0.62, 0], 0.24, tile, 0.06, "#ece6d6");
    kit.box([0.2, 0.3, 0.03], [0, 0, 0.4], "#ece6d6").box([0.14, 0.26, 0.03], [0, 0, 0.41], "#38332e");
    kit.box([0.12, 0.1, 0.03], [0, 0.46, 0.39], "#38332e");
    return far(kit, "#d6d2c6");
  },
  /** The hall of a temple, under the widest roof in the town. */
  tera: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.3, 0.1, 1.1], [0, 0, 0], "#a9a397");
    kit.box([1.0, 0.36, 0.8], [0, 0.1, -0.04], "#6b5442");
    kit.box([0.8, 0.26, 0.02], [0, 0.12, 0.365], "#e9e2cc");
    for (const x of [-0.54, -0.18, 0.18, 0.54]) kit.box([0.06, 0.38, 0.06], [x, 0.1, 0.46], shade);
    temple(kit, 1.64, 1.38, [0, 0.46, 0], 0.72, tile, "#d9d0bb");
    // The porch, and the bell in its frame beside it.
    slope(kit, [-0.3, 0.46, 0.92], [0.3, 0.46, 0.92], [0.3, 0.66, 0.5], [-0.3, 0.66, 0.5], tile);
    for (const x of [-0.25, 0.25]) kit.box([0.05, 0.47, 0.05], [x, 0, 0.86], shade);
    kit.box([0.44, 0.05, 0.14], [0, 0, 0.72], "#a9a397");
    return kit.done();
  },
  /** What the fires of the summer left: ash, stumps of walls, sheets of iron, and now and then a storehouse. */
  ashes: ({ tile }: Dyes) => {
    const kit = new Kit();
    const [ash, soot, brick] = ["#726b64", "#35302c", "#7d6457"];
    kit.box([1.16, 0.02, 1.1], [0, 0, 0], ash);
    kit.box([0.44, 0.025, 0.36], [-0.24, 0, 0.2], "#4a4440");
    kit.box([0.3, 0.025, 0.4], [0.3, 0, -0.2], "#57504a");
    for (const [x, z, w, h, d] of [
      [-0.46, -0.3, 0.05, 0.2, 0.3],
      [-0.3, -0.44, 0.34, 0.13, 0.05],
      [0.1, 0.42, 0.28, 0.09, 0.05],
      [0.46, 0.2, 0.05, 0.12, 0.32],
    ])
      kit.box([w, h, d], [x, 0, z], brick);
    for (const [x, z, h] of [
      [-0.12, 0.02, 0.3],
      [0.14, -0.06, 0.22],
      [0.36, 0.38, 0.26],
      [-0.4, 0.4, 0.16],
      [0.02, -0.36, 0.34],
    ])
      kit.box([0.035, h, 0.035], [x, 0, z], soot);
    kit.box([0.3, 0.03, 0.04], [0.02, 0.2, -0.17], soot, 1.1);
    kit.box([0.09, 0.44, 0.09], [0.32, 0, -0.34], brick);
    // Somebody already lives here again, under burnt iron.
    kit.box([0.22, 0.12, 0.16], [-0.24, 0.02, 0.2], "#5b4a3c");
    slope(kit, [-0.38, 0.13, 0.33], [-0.1, 0.13, 0.33], [-0.1, 0.2, 0.08], [-0.38, 0.2, 0.08], "#7f6a5a");
    kit.box([0.2, 0.03, 0.14], [0.24, 0.02, 0.12], tile, 0.6);
    return far(kit, "#57504a", true);
  },
};
