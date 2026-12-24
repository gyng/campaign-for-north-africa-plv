// The shapes of a town. A house is about one wide, with its door to the south. White takes the wall colour.
import * as THREE from "three";
import type { Country } from "../../data/look.ts";
import { Kit } from "./kit.ts";

/** The colours of a town in that country. */
export type Dyes = Country["town"];
export const WHITE = "#ffffff";

/** A flat roof with a low wall round it, seen as a paler rim. */
function block({ roof }: Dyes, kit: Kit, w: number, h: number, d: number, x = 0, z = 0) {
  kit.box([w, h, d], [x, 0, z]);
  kit.box([w - 0.12, 0.015, d - 0.12], [x, h, z], roof);
}
function openings({ shade }: Dyes, kit: Kit, x: number, z: number, at: number[], y = 0.3) {
  for (const o of at) kit.box([0.1, 0.16, 0.02], [x + o, y, z], shade);
}

export type Spot = [x: number, y: number, z: number];
/** A roof with its ridge along x. The gables take the colour of the wall. */
export function gable(
  kit: Kit,
  w: number,
  d: number,
  at: Spot,
  up: number,
  colour: string,
  over = 0.06,
  wall = WHITE,
) {
  const [x0, x1, z0, z1] = [
    at[0] - w / 2 - over,
    at[0] + w / 2 + over,
    at[2] - d / 2 - over,
    at[2] + d / 2 + over,
  ];
  const [y, top, z] = [at[1], at[1] + up, at[2]];
  const lit = [0.86, 0.86, 1.08];
  kit.face([x0, y, z1], [x1, y, z1], [x1, top, z], colour, lit);
  kit.face([x0, y, z1], [x1, top, z], [x0, top, z], colour, [0.86, 1.08, 1.08]);
  kit.face([x1, y, z0], [x0, y, z0], [x0, top, z], colour, lit);
  kit.face([x1, y, z0], [x0, top, z], [x1, top, z], colour, [0.86, 1.08, 1.08]);
  kit.face([x1, y, z1], [x1, y, z0], [x1, top, z], wall);
  kit.face([x0, y, z0], [x0, y, z1], [x0, top, z], wall);
}
/** A roof that slopes on all four sides up to a ridge `ridge` long. Nothing makes a pyramid. */
export function hip(kit: Kit, w: number, d: number, at: Spot, up: number, colour: string, ridge = 0) {
  const [x, z, r] = [w / 2, d / 2, ridge / 2];
  const p = (dx: number, dy: number, dz: number): Spot => [at[0] + dx, at[1] + dy, at[2] + dz];
  kit.face(p(-x, 0, z), p(x, 0, z), p(r, up, 0), colour);
  kit.face(p(x, 0, -z), p(-x, 0, -z), p(-r, up, 0), colour);
  if (r) {
    kit.face(p(-x, 0, z), p(r, up, 0), p(-r, up, 0), colour);
    kit.face(p(x, 0, -z), p(-r, up, 0), p(r, up, 0), colour);
  }
  kit.face(p(x, 0, z), p(x, 0, -z), p(r, up, 0), colour);
  kit.face(p(-x, 0, -z), p(-x, 0, z), p(-r, up, 0), colour);
}
/** A dome like an onion, with a spike. */
export function onion(kit: Kit, r: number, at: Spot, colour: string) {
  const profile = [
    [0.62, 0],
    [1, 0.55],
    [0.8, 1.15],
    [0.25, 1.75],
    [0.05, 2.3],
  ].map(([x, y]) => new THREE.Vector2(x * r, y * r));
  kit.put(new THREE.LatheGeometry(profile, 8).translate(...at), colour, 0.8, true);
}
/** A span of a bridge, one long, laid along x: a deck with what holds it up on both sides. */
function span(deck: string, build: (kit: Kit, side: number) => void) {
  const kit = new Kit();
  kit.box([1.02, 0.07, 0.86], [0, -0.07, 0], deck);
  for (const side of [-1, 1]) build(kit, side);
  return kit.done();
}

export const BUILDINGS = {
  /** One storey, a door and two windows. */
  small: (dyes: Dyes) => {
    const { shade } = dyes;
    const kit = new Kit();
    block(dyes, kit, 1, 0.6, 0.85);
    kit.box([0.17, 0.34, 0.02], [0.05, 0, 0.43], shade);
    openings(dyes, kit, 0, 0.43, [-0.3, 0.34]);
    kit.box([0.16, 0.12, 0.16], [-0.28, 0.6, -0.2]);
    return kit.done();
  },
  /** Two storeys with a lower wing. */
  tall: (dyes: Dyes) => {
    const { shade } = dyes;
    const kit = new Kit();
    block(dyes, kit, 0.62, 1.05, 0.9, -0.22);
    block(dyes, kit, 0.5, 0.55, 0.7, 0.32, 0.08);
    openings(dyes, kit, -0.22, 0.455, [-0.16, 0.16], 0.68);
    kit.box([0.15, 0.32, 0.02], [-0.22, 0, 0.455], shade);
    openings(dyes, kit, 0.32, 0.435, [0], 0.26);
    return kit.done();
  },
  /** Rooms round a court. */
  court: (dyes: Dyes) => {
    const kit = new Kit();
    block(dyes, kit, 1.3, 0.55, 0.38, 0, -0.42);
    block(dyes, kit, 0.36, 0.5, 0.8, -0.47, 0.15);
    block(dyes, kit, 0.36, 0.5, 0.8, 0.47, 0.15);
    kit.box([0.6, 0.3, 0.06], [0, 0, 0.5]);
    kit.box([0.56, 0.02, 0.7], [0, 0, 0.12], "#b79f74");
    return kit.done();
  },
  /** A store or a barracks from the Italian years, with a tiled roof. */
  store: (dyes: Dyes) => {
    const { tile } = dyes;
    const kit = new Kit();
    const [w, d, h, up] = [0.85, 0.36, 0.5, 0.75];
    kit.box([w * 2, h, d * 2], [0, 0, 0]);
    const o = 0.05;
    const [x, z] = [w + o, d + o];
    kit.face([-x, h, z], [x, h, z], [x, up, 0], tile);
    kit.face([-x, h, z], [x, up, 0], [-x, up, 0], tile);
    kit.face([x, h, -z], [-x, h, -z], [-x, up, 0], tile);
    kit.face([x, h, -z], [-x, up, 0], [x, up, 0], tile);
    kit.face([x, h, z], [x, h, -z], [x, up, 0], WHITE);
    kit.face([-x, h, -z], [-x, h, z], [-x, up, 0], WHITE);
    openings(dyes, kit, 0, 0.365, [-0.6, -0.3, 0, 0.3, 0.6], 0.22);
    return kit.done();
  },
  mosque: (dyes: Dyes) => {
    const { shade, green } = dyes;
    const kit = new Kit();
    block(dyes, kit, 1.5, 0.65, 1.2, 0.2);
    kit.drum(0.4, 0.42, 0.2, [0.2, 0.65, 0], WHITE, 10);
    kit.dome(0.4, [0.2, 0.85, 0]);
    kit.box([0.24, 0.42, 0.02], [0.2, 0, 0.605], shade);
    kit.box([0.36, 1.5, 0.36], [-0.8, 0, 0.35]);
    kit.box([0.46, 0.07, 0.46], [-0.8, 1.5, 0.35]);
    kit.drum(0.13, 0.15, 0.5, [-0.8, 1.57, 0.35]);
    kit.drum(0.0, 0.16, 0.3, [-0.8, 2.07, 0.35], green);
    return kit.done();
  },
  /** A desert fort: four walls, four towers and a gate. */
  fort: (dyes: Dyes) => {
    const { shade, iron } = dyes;
    const kit = new Kit();
    for (const s of [-1, 1]) {
      kit.box([2.4, 0.5, 0.16], [0, 0, s * 1.1]);
      kit.box([0.16, 0.5, 2.2], [s * 1.15, 0, 0]);
      for (const t of [-1, 1]) block(dyes, kit, 0.5, 0.75, 0.5, s * 1.15, t * 1.1);
    }
    kit.box([0.5, 0.44, 0.2], [0, 0, 1.1], shade);
    block(dyes, kit, 1.3, 0.55, 0.5, 0, -0.7);
    kit.box([0.03, 1.3, 0.03], [0.6, 0, 0.2], iron);
    return kit.done();
  },
  /** A well: a stone ring, a beam and a trough. */
  well: (dyes: Dyes) => {
    const { shade, mole } = dyes;
    const kit = new Kit();
    kit.drum(0.42, 0.46, 0.24, [0, 0, 0], mole, 9);
    kit.drum(0.3, 0.3, 0.015, [0, 0.235, 0], "#22301f", 9);
    for (const s of [-1, 1]) kit.box([0.06, 0.85, 0.06], [s * 0.4, 0, 0], shade);
    kit.box([0.95, 0.06, 0.06], [0, 0.82, 0], shade);
    kit.box([0.9, 0.16, 0.3], [0.2, 0, 0.8], mole);
    return kit.done();
  },
  /** A length of harbour wall, one long, laid along x. */
  mole: ({ mole }: Dyes) =>
    new Kit().box([1.06, 0.5, 0.42], [0, -0.2, 0], mole).box([1.06, 0.1, 0.12], [0, 0.3, 0.15], mole).done(),
  light: (dyes: Dyes) => {
    const { tile, mole, iron } = dyes;
    const kit = new Kit();
    kit.drum(0.32, 0.36, 0.12, [0, 0.25, 0], mole);
    kit.drum(0.14, 0.2, 1.1, [0, 0.3, 0]);
    kit.drum(0.2, 0.2, 0.05, [0, 1.4, 0], iron);
    kit.drum(0.1, 0.1, 0.18, [0, 1.45, 0], "#ffe9a8");
    kit.dome(0.13, [0, 1.62, 0], tile);
    return kit.done();
  },
  crane: (dyes: Dyes) => {
    const { iron } = dyes;
    const kit = new Kit();
    kit.box([0.5, 0.3, 0.5], [0, 0, 0], iron);
    kit.box([0.12, 1.1, 0.12], [0, 0.2, 0], iron);
    kit.box([1.3, 0.08, 0.1], [0.35, 1.25, 0], "#7c4a35");
    kit.box([0.02, 0.5, 0.02], [0.9, 0.75, 0], iron);
    return kit.done();
  },
  /** Wire on posts, one long, laid along x. */
  wire: (dyes: Dyes) => {
    const { iron } = dyes;
    const kit = new Kit();
    for (const x of [-0.5, 0, 0.5]) kit.box([0.05, 0.42, 0.05], [x, 0, 0], iron);
    for (const y of [0.14, 0.34]) kit.box([1, 0.018, 0.018], [0, y, 0], iron);
    kit.box([1.05, 0.03, 0.03], [0, 0.2, 0.05], iron, 0.35);
    kit.box([1.05, 0.03, 0.03], [0, 0.2, 0.05], iron, -0.35);
    return kit.done();
  },
  /** A strongpoint: a ring of sandbags round a pit. */
  post: (dyes: Dyes) => {
    const { roof, shade, iron } = dyes;
    const kit = new Kit();
    kit.drum(0.5, 0.62, 0.16, [0, 0, 0], roof, 9);
    kit.drum(0.36, 0.36, 0.012, [0, 0.155, 0], shade, 9);
    kit.box([0.5, 0.05, 0.05], [0.4, 0.2, 0], iron, 0.4);
    return kit.done();
  },

  /** Malaya: a house on posts under a roof of palm leaves. */
  hut: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    for (const x of [-0.38, 0.38])
      for (const z of [-0.24, 0.24]) kit.box([0.06, 0.2, 0.06], [x, 0, z], shade);
    kit.box([0.95, 0.32, 0.62], [0, 0.18, 0], "#b89a70");
    gable(kit, 0.95, 0.62, [0, 0.5, 0], 0.42, roof, 0.12, "#a58a62");
    kit.box([0.16, 0.24, 0.02], [0.1, 0.2, 0.32], shade);
    kit.box([0.2, 0.05, 0.3], [0.1, 0.1, 0.45], shade);
    return kit.done();
  },
  /** Shops with a covered way in front, and rooms above. */
  shops: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([1.7, 0.72, 0.8], [0, 0, 0]);
    kit.box([1.7, 0.22, 0.02], [0, 0.02, 0.41], dyes.shade);
    kit.box([1.72, 0.05, 0.16], [0, 0.32, 0.46], dyes.tile);
    for (const x of [-0.85, -0.28, 0.28, 0.85]) kit.box([0.05, 0.9, 0.84], [x, 0, 0]);
    openings(dyes, kit, 0, 0.41, [-0.68, -0.46, -0.11, 0.11, 0.46, 0.68], 0.46);
    gable(kit, 1.68, 0.8, [0, 0.72, 0], 0.26, dyes.tile);
    return kit.done();
  },
  bungalow: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([1.05, 0.38, 0.75], [0, 0.06, 0]);
    kit.box([1.25, 0.06, 0.95], [0, 0, 0], dyes.mole);
    openings(dyes, kit, 0, 0.38, [-0.36, -0.12, 0.12, 0.36], 0.18);
    hip(kit, 1.35, 1.05, [0, 0.44, 0], 0.36, dyes.tile, 0.4);
    return kit.done();
  },
  masjid: ({ tile, green, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.1, 0.42, 1.1], [0, 0, 0]);
    kit.box([0.24, 0.3, 0.02], [0, 0, 0.56], shade);
    hip(kit, 1.4, 1.4, [0, 0.42, 0], 0.42, tile, 0.01);
    kit.box([0.5, 0.2, 0.5], [0, 0.6, 0]);
    hip(kit, 0.75, 0.75, [0, 0.8, 0], 0.4, tile, 0.01);
    kit.drum(0.1, 0.13, 1.25, [0.85, 0, 0.35], WHITE, 7);
    kit.drum(0, 0.17, 0.26, [0.85, 1.25, 0.35], green, 7);
    return kit.done();
  },
  /** Holland: brick under steep red tiles. In these towns `shade` is the white of the window frames. */
  brick: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([0.85, 0.5, 0.66], [0, 0, 0]);
    gable(kit, 0.85, 0.66, [0, 0.5, 0], 0.46, dyes.tile, 0.04);
    openings(dyes, kit, 0, 0.335, [-0.26, 0.26], 0.2);
    kit.box([0.12, 0.28, 0.02], [0, 0, 0.335], dyes.green);
    kit.box([0.1, 0.2, 0.1], [0.24, 0.82, 0]);
    return kit.done();
  },
  /** Narrow houses side by side with stepped gables to the street. */
  gables: (dyes: Dyes) => {
    const kit = new Kit();
    [-0.42, 0, 0.42].forEach((x, i) => {
      const tall = 0.72 + (i % 2) * 0.12;
      kit.box([0.41, tall, 0.78], [x, 0, 0], ["#ffffff", "#d9cfc4", "#eee2d8"][i]);
      for (const [w, y] of [
        [0.41, 0],
        [0.27, 0.12],
        [0.13, 0.24],
      ])
        for (const z of [-0.4, 0.4]) kit.box([w, 0.13, 0.05], [x, tall + y, z]);
      kit.face([x - 0.2, tall, 0.4], [x, tall + 0.32, 0.4], [x - 0.2, tall, -0.4], dyes.tile);
      kit.face([x, tall + 0.32, 0.4], [x, tall + 0.32, -0.4], [x - 0.2, tall, -0.4], dyes.tile);
      kit.face([x + 0.2, tall, 0.4], [x + 0.2, tall, -0.4], [x, tall + 0.32, 0.4], dyes.tile);
      kit.face([x, tall + 0.32, 0.4], [x + 0.2, tall, -0.4], [x, tall + 0.32, -0.4], dyes.tile);
      openings(dyes, kit, x, 0.4, [-0.1, 0.1], 0.18);
      openings(dyes, kit, x, 0.4, [-0.1, 0.1], 0.48);
    });
    return kit.done();
  },
  /** A farm: low walls and a great roof, half of it for the hay. */
  farm: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([1.5, 0.28, 0.78], [0, 0, 0]);
    gable(kit, 0.95, 0.78, [0.28, 0.28, 0], 0.62, dyes.roof, 0.08);
    gable(kit, 0.55, 0.62, [-0.5, 0.28, 0], 0.5, dyes.tile, 0.05);
    openings(dyes, kit, 0, 0.395, [-0.62, -0.38], 0.1);
    kit.box([0.26, 0.26, 0.02], [0.4, 0, 0.395], dyes.green);
    return kit.done();
  },
  kirk: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    const slate = "#5f6a70";
    kit.box([1.25, 0.62, 0.62], [0.2, 0, 0]);
    gable(kit, 1.25, 0.62, [0.2, 0.62, 0], 0.5, tile, 0.04);
    for (const x of [-0.12, 0.16, 0.44, 0.7]) kit.box([0.09, 0.34, 0.64], [x, 0.16, 0], shade);
    kit.box([0.44, 1.35, 0.44], [-0.62, 0, 0]);
    kit.box([0.46, 0.18, 0.2], [-0.62, 1.05, 0], shade);
    hip(kit, 0.5, 0.5, [-0.62, 1.35, 0], 0.95, slate, 0.01);
    return kit.done();
  },
  mill: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.24, 0.42, 1, [0, 0, 0], roof, 8);
    kit.dome(0.25, [0, 1, 0], "#5c4a38", 8);
    for (const turn of [0.5, 0.5 + Math.PI / 2, 0.5 + Math.PI, 0.5 - Math.PI / 2]) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const at = (r: number, w: number): Spot => [c * r - s * w, 1.04 + s * r + c * w, 0.36];
      kit.face(at(0.1, 0), at(0.8, 0), at(0.8, 0.16), shade);
      kit.face(at(0.1, 0), at(0.8, 0.16), at(0.1, 0.16), shade);
    }
    return kit.done();
  },
  /** China: grey roofs round a court. */
  yard: (dyes: Dyes) => {
    const kit = new Kit();
    const { roof, shade } = dyes;
    const wing = (w: number, x: number, z: number, d = 0.36) => {
      kit.box([w, 0.36, d], [x, 0, z]);
      gable(kit, w, d, [x, 0.36, z], 0.22, roof, 0.07);
    };
    wing(1.25, 0, -0.5, 0.42);
    wing(1.25, 0, 0.52, 0.28);
    for (const x of [-0.5, 0.5]) {
      kit.box([0.3, 0.32, 0.62], [x, 0, 0.03]);
      const [a, b, top] = [x - 0.2, x + 0.2, 0.5];
      kit.face([a, 0.32, 0.36], [x, top, 0.36], [x, top, -0.3], roof);
      kit.face([a, 0.32, 0.36], [x, top, -0.3], [a, 0.32, -0.3], roof);
      kit.face([b, 0.32, 0.36], [x, top, -0.3], [x, top, 0.36], roof);
      kit.face([b, 0.32, 0.36], [b, 0.32, -0.3], [x, top, -0.3], roof);
    }
    kit.box([0.66, 0.02, 0.66], [0, 0, 0.03], "#a89a7c");
    kit.box([0.2, 0.26, 0.02], [0, 0, 0.67], shade);
    return kit.done();
  },
  /** A white house of the south, with end walls that step up over the roof. */
  hall: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([1.1, 0.6, 0.62], [0, 0, 0]);
    gable(kit, 1.06, 0.62, [0, 0.6, 0], 0.24, dyes.tile, 0.07);
    for (const x of [-0.56, 0.56]) {
      kit.box([0.06, 0.72, 0.72], [x, 0, 0]);
      kit.box([0.06, 0.16, 0.34], [x, 0.72, 0]);
      kit.box([0.09, 0.035, 0.76], [x, 0.72, 0], dyes.tile);
      kit.box([0.09, 0.035, 0.38], [x, 0.88, 0], dyes.tile);
    }
    openings(dyes, kit, 0, 0.315, [-0.32, 0, 0.32], 0.26);
    return kit.done();
  },
  pagoda: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    for (let i = 0; i < 5; i++) {
      const [r, y] = [0.36 - i * 0.05, i * 0.36];
      kit.drum(r - 0.02, r, 0.28, [0, y, 0], "#c98f6a", 6);
      kit.drum(r * 0.55, r + 0.16, 0.12, [0, y + 0.26, 0], tile, 6);
    }
    kit.drum(0, 0.05, 0.4, [0, 1.8, 0], shade, 4);
    return kit.done();
  },
  /** Korea: clay walls round a corner under thick thatch, tied down with straw rope. */
  thatch: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([1.0, 0.34, 0.42], [0, 0, -0.14]);
    kit.box([0.4, 0.34, 0.44], [-0.32, 0, 0.26]);
    hip(kit, 1.24, 0.66, [0, 0.33, -0.14], 0.24, dyes.roof, 0.82);
    hip(kit, 0.62, 0.7, [-0.32, 0.31, 0.24], 0.2, dyes.roof, 0.2);
    for (const x of [-0.3, 0, 0.3]) kit.box([0.02, 0.02, 0.2], [x, 0.555, -0.14], "#8d774b");
    openings(dyes, kit, 0.1, 0.075, [0, 0.28], 0.08);
    // The wall of the yard, and jars of pickles behind it.
    kit.box([0.62, 0.14, 0.05], [0.22, 0, 0.48]);
    for (const x of [0.3, 0.39, 0.46]) kit.drum(0.03, 0.035, 0.08, [x, 0, 0.3], "#5b3a2a", 6);
    return kit.done();
  },
  /** Korea: a house of timber and plaster round a court, with roofs of dark tiles that turn up at their ends. */
  hanok: (dyes: Dyes) => {
    const kit = new Kit();
    const wing = (w: number, d: number, x: number, z: number, along: boolean) => {
      kit.box([w, 0.36, d], [x, 0.05, z]);
      hip(kit, w + 0.22, d + 0.22, [x, 0.4, z], 0.12, dyes.tile, along ? w * 0.86 : 0.05);
      if (along) gable(kit, w * 0.8, d * 0.62, [x, 0.46, z], 0.13, dyes.tile, 0.05);
    };
    kit.box([1.12, 0.05, 0.98], [0, 0, 0], "#a89c84");
    wing(1.0, 0.36, 0, -0.26, true);
    wing(0.32, 0.56, -0.36, 0.16, false);
    for (const x of [-0.42, -0.14, 0.14, 0.42]) kit.box([0.04, 0.36, 0.02], [x, 0.05, -0.075], "#6b4a33");
    openings(dyes, kit, 0, -0.07, [0, 0.28], 0.12);
    kit.box([0.66, 0.2, 0.05], [0.22, 0, 0.46], "#b9ab90");
    kit.box([0.7, 0.03, 0.09], [0.22, 0.2, 0.46], dyes.tile);
    return kit.done();
  },
  /** Russia: logs under a steep roof of boards, with white frames round the windows. */
  izba: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([0.85, 0.42, 0.7], [0, 0, 0]);
    for (const y of [0.1, 0.24, 0.38]) kit.box([0.93, 0.03, 0.78], [0, y, 0], "#5c4632");
    gable(kit, 0.85, 0.7, [0, 0.42, 0], 0.46, dyes.roof, 0.09, "#8a6c4c");
    openings(dyes, kit, 0, 0.395, [-0.24, 0, 0.24], 0.15);
    kit.box([0.12, 0.2, 0.12], [0.12, 0.78, 0.05], "#b5a792");
    return kit.done();
  },
  barn: ({ roof }: Dyes) => {
    const kit = new Kit();
    kit.box([1.4, 0.3, 0.6], [0, 0, 0]);
    gable(kit, 1.4, 0.6, [0, 0.3, 0], 0.4, roof, 0.1, "#7a5f44");
    kit.box([0.3, 0.27, 0.02], [0, 0, 0.31], "#4a3a2b");
    return kit.done();
  },
  /** Offices and flats in the middle of a big town. */
  offices: ({ tile }: Dyes) => {
    const kit = new Kit();
    const pale = "#d9cdb2";
    kit.box([1.35, 1, 0.75], [0, 0, 0], pale);
    kit.box([1.42, 0.05, 0.82], [0, 0.96, 0], "#efe6d0");
    hip(kit, 1.4, 0.8, [0, 1.01, 0], 0.22, tile, 0.7);
    for (const y of [0.16, 0.44, 0.72])
      for (const z of [-0.38, 0.38])
        for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) kit.box([0.1, 0.15, 0.02], [x, y, z], "#5a564e");
    return kit.done();
  },
  works: ({ iron }: Dyes) => {
    const kit = new Kit();
    kit.box([1.4, 0.45, 0.9], [0, 0, 0], "#a8705a");
    for (const x of [-0.47, 0, 0.47]) {
      kit.face([x - 0.23, 0.45, 0.45], [x + 0.23, 0.45, 0.45], [x + 0.23, 0.72, 0.45], "#a8705a");
      kit.face([x - 0.23, 0.45, 0.45], [x + 0.23, 0.72, 0.45], [x + 0.23, 0.72, -0.45], "#6f6f6a");
      kit.face([x - 0.23, 0.45, 0.45], [x + 0.23, 0.72, -0.45], [x - 0.23, 0.45, -0.45], "#6f6f6a");
      kit.face([x + 0.23, 0.45, 0.45], [x + 0.23, 0.45, -0.45], [x + 0.23, 0.72, -0.45], "#b9c4c4");
      kit.face([x + 0.23, 0.45, 0.45], [x + 0.23, 0.72, -0.45], [x + 0.23, 0.72, 0.45], "#b9c4c4");
    }
    kit.drum(0.06, 0.1, 1.6, [0.85, 0, -0.2], "#96604c", 7);
    kit.drum(0.07, 0.07, 0.05, [0.85, 1.6, -0.2], iron, 7);
    return kit.done();
  },
  /** A white church with green and gold domes. */
  domes: ({ green, tile }: Dyes) => {
    const kit = new Kit();
    const [white, gold] = ["#f4efe2", "#d9a93c"];
    kit.box([0.9, 0.62, 0.8], [0.15, 0, 0], white);
    hip(kit, 1, 0.9, [0.15, 0.62, 0], 0.16, tile, 0.2);
    kit.drum(0.2, 0.2, 0.26, [0.15, 0.7, 0], white, 8);
    onion(kit, 0.27, [0.15, 0.96, 0], gold);
    for (const x of [-0.14, 0.44])
      for (const z of [-0.26, 0.26]) {
        kit.drum(0.08, 0.08, 0.18, [x, 0.66, z], white, 6);
        onion(kit, 0.12, [x, 0.84, z], green);
      }
    kit.box([0.36, 1, 0.36], [-0.62, 0, 0], white);
    hip(kit, 0.42, 0.42, [-0.62, 1, 0], 0.42, green, 0.01);
    onion(kit, 0.09, [-0.62, 1.36, 0], gold);
    return kit.done();
  },
  /** Bridges for a road, for a track and for a railway. */
  bridge: ({ mole, iron }: Dyes) =>
    span("#6a625a", (kit, side) => {
      kit.box([1.02, 0.04, 0.05], [0, 0.3, side * 0.44], iron);
      kit.box([1.02, 0.06, 0.07], [0, 0, side * 0.44], iron);
      for (const [x, lean] of [
        [-0.25, 0.9],
        [0.25, -0.9],
      ]) {
        const g = new THREE.BoxGeometry(0.4, 0.035, 0.04).rotateZ(lean);
        kit.put(g.translate(x, 0.17, side * 0.44), iron);
      }
      kit.box([0.16, 0.4, 0.3], [0.5, -0.44, side * 0.26], mole);
    }),
  /** Of stone, on low arches. For the streets of towns. */
  arches: ({ mole }: Dyes) =>
    span("#7d766b", (kit, side) => {
      kit.box([1.02, 0.13, 0.06], [0, 0.05, side * 0.42], mole);
      kit.box([1.02, 0.03, 0.09], [0, 0.13, side * 0.42], "#a39c8f");
      // The arch, in five stones, and half a pier at each end.
      for (const k of [-2, -1, 0, 1, 2]) {
        const deep = 0.05 + 0.035 * k * k;
        kit.box([0.17, deep, 0.05], [k * 0.165, -0.02 - deep / 2, side * 0.41], mole);
      }
      for (const end of [-1, 1]) kit.box([0.13, 0.55, 0.14], [end * 0.45, -0.28, side * 0.38], mole);
    }),
  planks: () =>
    span("#8f7350", (kit, side) => {
      kit.box([1.02, 0.03, 0.04], [0, 0.13, side * 0.4], "#6f563a");
      for (const x of [-0.4, 0, 0.4]) kit.box([0.05, 0.46, 0.05], [x, -0.3, side * 0.4], "#6f563a");
    }),
  girders: ({ mole, iron }: Dyes) =>
    span("#54483c", (kit, side) => {
      kit.box([1.02, 0.26, 0.05], [0, -0.05, side * 0.42], iron);
      kit.box([1.04, 0.03, 0.1], [0, 0.2, side * 0.42], "#6b665e");
      for (const x of [-0.33, 0, 0.33]) kit.box([0.03, 0.26, 0.09], [x, -0.05, side * 0.42], "#6b665e");
      kit.box([0.18, 0.4, 0.3], [0.5, -0.44, side * 0.26], mole);
    }),
};
export type Building = keyof typeof BUILDINGS;
