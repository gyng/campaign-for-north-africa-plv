// Houses of eastern Canada and New England, and the landmarks of both. Heights and shapes of the landmarks are from their
// articles in Wikipedia and from photographs there.
import * as THREE from "three";
import { type Dyes, gable, hip, type Spot } from "./buildings.ts";
import { Kit } from "./kit.ts";

const COPPER = "#6f9c86";
const GREY = "#b3ab9b";
const SLATE = "#5b6266";
const RED = "#9c5441";
const WHITE = "#f4efe2";

/** Rows of windows on the front and the back. */
function panes(kit: Kit, w: number, d: number, ys: number[], n: number, colour: string, x = 0, tall = 0.13) {
  for (const y of ys)
    for (const s of [-1, 1])
      for (let k = 0; k < n; k++)
        kit.box([(w / n) * 0.4, tall, 0.02], [x + ((k + 0.5) / n - 0.5) * w * 0.94, y, (s * d) / 2], colour);
}
/** A beam of steel between two points in a plane across z. */
function beam(kit: Kit, a: [number, number], b: [number, number], z: number, thick: number, colour: string) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const g = new THREE.BoxGeometry(Math.hypot(dx, dy), thick, thick).rotateZ(Math.atan2(dy, dx));
  kit.put(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), colour);
}
/** A round tower with a cone on it. */
function turret(kit: Kit, [x, y, z]: Spot, r: number, tall: number, wall: string, roof: string) {
  kit.drum(r, r, tall, [x, y, z], wall, 8);
  kit.drum(0, r * 1.2, r * 2.6, [x, y + tall, z], roof, 8);
}
/** The low walls of a fort in the shape of a star, with grass on top and a yard inside. */
function star(kit: Kit, points: number, wall: string) {
  const at = (k: number, r: number, y: number): Spot => {
    const a = (k / (points * 2)) * Math.PI * 2 + Math.PI / 4;
    return [Math.cos(a) * r * (k % 2 ? 0.72 : 1.12), y, Math.sin(a) * r * (k % 2 ? 0.72 : 1.12)];
  };
  for (let k = 0; k < points * 2; k++) {
    // The slope in front of the ditch, the wall, the walk behind it, and the drop into the yard.
    const strip = (a: Spot, b: Spot, c: Spot, d: Spot, colour: string) => {
      kit.face(b, a, d, colour);
      kit.face(b, d, c, colour);
    };
    strip(at(k, 1.2, 0), at(k + 1, 1.2, 0), at(k + 1, 1.0, 0.12), at(k, 1.0, 0.12), "#7f8f55");
    strip(at(k, 0.94, 0), at(k + 1, 0.94, 0), at(k + 1, 0.92, 0.24), at(k, 0.92, 0.24), wall);
    strip(at(k, 0.92, 0.24), at(k + 1, 0.92, 0.24), at(k + 1, 0.74, 0.24), at(k, 0.74, 0.24), "#86965a");
    strip(at(k, 0.74, 0.24), at(k + 1, 0.74, 0.24), at(k + 1, 0.7, 0.03), at(k, 0.7, 0.03), wall);
    kit.face([0, 0.03, 0], at(k + 1, 0.71, 0.03), at(k, 0.71, 0.03), "#b8ab84");
  }
}

export const NORTH_HOUSES = {
  /** Boards laid over each other and painted, a porch, and a chimney of brick. In these towns `shade` is the dark of windows. */
  clapboard: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([0.62, 0.62, 0.78], [0, 0, 0]);
    // The gable looks at the street.
    const [w, y, top] = [0.36, 0.62, 1.0];
    for (const z of [0.39, -0.39]) {
      const s = Math.sign(z);
      kit.face([-0.31 * s, y, z], [0.31 * s, y, z], [0, 0.95, z], "#ffffff");
    }
    kit.face([-w, y - 0.04, -0.45], [-w, y - 0.04, 0.45], [0, top, 0.45], SLATE, [0.86, 0.86, 1.08]);
    kit.face([-w, y - 0.04, -0.45], [0, top, 0.45], [0, top, -0.45], SLATE, [0.86, 1.08, 1.08]);
    kit.face([w, y - 0.04, 0.45], [w, y - 0.04, -0.45], [0, top, -0.45], SLATE, [0.86, 0.86, 1.08]);
    kit.face([w, y - 0.04, 0.45], [0, top, -0.45], [0, top, 0.45], SLATE, [0.86, 1.08, 1.08]);
    for (const h of [0.12, 0.4])
      for (const x of [-0.18, 0.18]) kit.box([0.11, 0.17, 0.02], [x, h, 0.395], dyes.shade);
    for (const z of [-0.2, 0.15])
      for (const h of [0.12, 0.4])
        for (const x of [-0.312, 0.312]) kit.box([0.02, 0.17, 0.11], [x, h, z], dyes.shade);
    kit.box([0.66, 0.03, 0.22], [0, 0.32, 0.5], SLATE);
    for (const x of [-0.3, 0, 0.3]) kit.box([0.03, 0.32, 0.03], [x, 0, 0.58], WHITE);
    kit.box([0.66, 0.05, 0.2], [0, 0, 0.49], "#8d857a");
    return kit.box([0.1, 0.36, 0.1], [0.12, 0.78, -0.14], RED).done();
  },
  /** Brick houses of three floors in a row, with a flat roof, a cornice, and stairs up to the doors. */
  rowhouse: (dyes: Dyes) => {
    const kit = new Kit();
    for (const [x, tint] of [
      [-0.42, "#a65f4a"],
      [0, "#b57059"],
      [0.42, "#955241"],
    ] as const) {
      kit.box([0.41, 0.96, 0.72], [x, 0, 0], tint);
      kit.box([0.42, 0.06, 0.8], [x, 0.94, 0], "#4e4a46");
      kit.box([0.36, 0.012, 0.6], [x, 1.0, 0], dyes.roof);
      for (const y of [0.16, 0.44, 0.72])
        for (const z of [-0.365, 0.365])
          for (const dx of [-0.11, 0.11]) kit.box([0.1, 0.16, 0.02], [x + dx, y, z], dyes.shade);
      kit.box([0.1, 0.12, 0.2], [x + 0.11, 0, 0.44], GREY);
      kit.box([0.08, 0.14, 0.08], [x - 0.12, 1.0, -0.18], tint);
    }
    return kit.done();
  },
  /** A business block of about 1910: ten floors, a base of stone, and a heavy cornice. */
  skyblock: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([0.9, 0.3, 0.8], [0, 0, 0], GREY);
    kit.box([0.86, 1.5, 0.76], [0, 0.3, 0]);
    kit.box([0.96, 0.08, 0.86], [0, 1.78, 0], "#d8cdb6");
    kit.box([0.8, 0.012, 0.7], [0, 1.86, 0], dyes.roof);
    panes(kit, 0.86, 0.76, [0.38, 0.62, 0.86, 1.1, 1.34, 1.58], 5, dyes.shade, 0, 0.14);
    for (const s of [-1, 1])
      for (const z of [-0.22, 0, 0.22])
        for (const y of [0.38, 0.62, 0.86, 1.1, 1.34, 1.58])
          kit.box([0.02, 0.14, 0.1], [s * 0.435, y, z], dyes.shade);
    panes(kit, 0.9, 0.8, [0.05], 4, dyes.shade, 0, 0.18);
    // A water tank of wood, as on so many roofs.
    kit.drum(0.1, 0.1, 0.18, [0.22, 1.96, -0.12], "#7d5f45", 8);
    return kit.drum(0, 0.12, 0.08, [0.22, 2.14, -0.12], "#5f4a38", 8).done();
  },
  /** A red barn with a roof that breaks half way up, and a silo. */
  redbarn: () => {
    const kit = new Kit();
    const wall = "#94493a";
    kit.box([1.2, 0.36, 0.7], [0, 0, 0], wall);
    const line: [number, number][] = [
      [0.4, 0.34],
      [0.26, 0.64],
      [0, 0.78],
    ];
    for (const s of [-1, 1]) {
      const strip = (a: [number, number], b: [number, number]) => {
        const [l, r] = s > 0 ? [-0.66, 0.66] : [0.66, -0.66];
        kit.face([l, a[1], s * a[0]], [r, a[1], s * a[0]], [r, b[1], s * b[0]], SLATE);
        kit.face([l, a[1], s * a[0]], [r, b[1], s * b[0]], [l, b[1], s * b[0]], SLATE);
      };
      strip(line[0], line[1]);
      strip(line[1], line[2]);
      const x = s * 0.6;
      const p = (z: number, y: number): Spot => [x, y, -z * s];
      kit.face(p(-0.35, 0.36), p(0.35, 0.36), p(0.24, 0.63), wall);
      kit.face(p(-0.35, 0.36), p(0.24, 0.63), p(-0.24, 0.63), wall);
      kit.face(p(-0.24, 0.63), p(0.24, 0.63), p(0, 0.75), wall);
    }
    kit.box([0.32, 0.3, 0.02], [0, 0, 0.355], WHITE).box([0.26, 0.26, 0.02], [0, 0.01, 0.36], "#7d3c30");
    kit.drum(0.16, 0.16, 0.8, [-0.82, 0, -0.1], "#cfc6b0", 9);
    return kit.dome(0.16, [-0.82, 0.8, -0.1], "#8d9294").done();
  },
  /** The white wooden church of New England, and with a silver spire that of any village on the St Lawrence. */
  steeple: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([1.0, 0.46, 0.56], [0.18, 0, 0], WHITE);
    gable(kit, 1.0, 0.56, [0.18, 0.46, 0], 0.32, SLATE, 0.04, WHITE);
    for (const x of [-0.12, 0.12, 0.36, 0.58]) kit.box([0.1, 0.26, 0.58], [x, 0.12, 0], dyes.shade);
    kit.box([0.32, 0.9, 0.32], [-0.42, 0, 0], WHITE);
    kit.box([0.36, 0.03, 0.36], [-0.42, 0.9, 0], WHITE);
    kit.box([0.22, 0.24, 0.22], [-0.42, 0.93, 0], WHITE);
    kit
      .box([0.12, 0.16, 0.24], [-0.42, 0.96, 0], dyes.shade)
      .box([0.24, 0.16, 0.12], [-0.42, 0.96, 0], dyes.shade);
    kit.drum(0, 0.13, 0.95, [-0.42, 1.17, 0], "#b9c0c2", 8);
    return kit.box([0.02, 0.2, 0.32], [-0.585, 0, 0], dyes.shade).done();
  },
  /** Grain from the prairies waits here for a ship: concrete tubes side by side, and a house of machines on top. */
  elevator: (dyes: Dyes) => {
    const kit = new Kit();
    const pale = "#d9d2c0";
    for (let k = 0; k < 6; k++)
      for (const z of [-0.16, 0.16]) kit.drum(0.165, 0.165, 1.15, [(k - 2.5) * 0.32, 0, z], pale, 9);
    kit.box([1.95, 0.2, 0.34], [0, 1.15, 0], pale);
    kit.box([0.4, 1.75, 0.6], [1.12, 0, 0], pale);
    panes(kit, 1.9, 0.34, [1.19], 9, dyes.shade, 0, 0.09);
    panes(kit, 0.4, 0.6, [0.3, 0.7, 1.1, 1.5], 2, dyes.shade, 1.12);
    kit.box([0.5, 0.07, 0.1], [-1.1, 1.0, 0], dyes.iron, 0.4);
    return kit.done();
  },
  /** Beside the railway: a station of brick under a wide, low roof, as from Maine to Ontario. */
  stopMaple: (dyes: Dyes) => {
    const kit = new Kit();
    kit.box([1.5, 0.3, 0.4], [0, 0, 0], RED);
    kit.box([1.52, 0.1, 0.42], [0, 0, 0], GREY);
    hip(kit, 1.9, 0.84, [0, 0.3, 0.03], 0.24, SLATE, 1.2);
    kit.box([0.3, 0.42, 0.14], [0, 0, 0.22], RED);
    hip(kit, 0.42, 0.42, [0, 0.42, 0.14], 0.24, SLATE, 0.02);
    panes(kit, 1.5, 0.42, [0.12], 9, dyes.shade, 0, 0.13);
    for (const x of [-0.85, -0.45, 0.45, 0.85]) kit.box([0.03, 0.3, 0.03], [x, 0, 0.4], "#6b5540");
    kit.box([1.95, 0.07, 0.26], [0, 0, 0.42], dyes.mole);
    return kit.box([0.11, 0.11, 0.02], [0, 0.27, 0.3], "#f5efdc").done();
  },
};

export const NORTH_MONUMENTS = {
  /** Château Frontenac: a hotel like a castle on the Loire, with the great tower of 1924 in its middle. */
  frontenac: ({ shade }: Dyes) => {
    const kit = new Kit();
    const wall = "#b0745a";
    // Four wings round a court, each with a steep roof of copper.
    for (const s of [-1, 1]) {
      kit.box([1.5, 0.5, 0.34], [0, 0, s * 0.42], wall);
      gable(kit, 1.5, 0.34, [0, 0.5, s * 0.42], 0.34, COPPER, 0.02, wall);
      kit.box([0.34, 0.5, 0.9], [s * 0.6, 0, 0], wall);
      for (const x of [-0.45, -0.15, 0.15, 0.45])
        kit
          .box([0.1, 0.16, 0.06], [x, 0.52, s * 0.58], wall)
          .box([0.12, 0.03, 0.08], [x, 0.68, s * 0.58], COPPER);
      for (const t of [-1, 1]) turret(kit, [s * 0.76, 0, t * 0.58], 0.14, 0.66, wall, COPPER);
    }
    panes(kit, 1.4, 1.2, [0.08, 0.28], 9, shade, 0, 0.11);
    kit.box([0.5, 1.2, 0.44], [0, 0, 0], wall);
    panes(kit, 0.5, 0.45, [0.56, 0.74, 0.92], 4, shade, 0, 0.1);
    for (const x of [-0.25, 0.25])
      for (const z of [-0.22, 0.22]) turret(kit, [x, 0.9, z], 0.07, 0.36, wall, COPPER);
    hip(kit, 0.54, 0.48, [0, 1.2, 0], 0.62, COPPER, 0.26);
    return kit.done();
  },
  /** The Citadelle on Cape Diamond: a star of grey walls. */
  citadelle: () => {
    const kit = new Kit();
    star(kit, 4, GREY);
    for (const [x, z, turn] of [
      [0.2, -0.28, 0],
      [-0.28, 0.12, 1.57],
      [0.28, 0.22, 0.4],
    ]) {
      kit.box([0.5, 0.14, 0.16], [x, 0.03, z], GREY, turn);
      kit.box([0.52, 0.05, 0.12], [x, 0.17, z], RED, turn);
    }
    kit.box([0.02, 0.6, 0.02], [0.62, 0.2, 0.55], WHITE);
    return kit.box([0.2, 0.11, 0.01], [0.73, 0.68, 0.55], "#b5322a").done();
  },
  /** The Citadel of Halifax on its round hill, and below it the clock that a punctual prince gave the garrison. */
  halifaxCitadel: () => {
    const kit = new Kit();
    kit.drum(1.28, 1.7, 0.28, [0, 0, 0], "#7f8f55", 14);
    const top = new Kit();
    star(top, 4, GREY);
    top.box([0.62, 0.2, 0.18], [0, 0.03, -0.2], GREY).box([0.64, 0.05, 0.14], [0, 0.23, -0.2], SLATE);
    top.box([0.02, 0.62, 0.02], [0.1, 0.03, 0.2], WHITE).box([0.2, 0.11, 0.01], [0.21, 0.54, 0.2], "#b5322a");
    const g = top.done();
    const c = g.getAttribute("color");
    const p = g.getAttribute("position");
    // Copies the fort on top of the hill, corner by corner.
    for (let i = 0; i < p.count; i += 3) {
      const [u, v, w] = [0, 1, 2].map((k): Spot => [p.getX(i + k), p.getY(i + k) + 0.28, p.getZ(i + k)]);
      kit.face(u, v, w, `#${new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHexString()}`);
    }
    kit.box([0.44, 0.22, 0.24], [1.5, 0.08, 0.4], WHITE);
    kit.drum(0.09, 0.09, 0.2, [1.5, 0.3, 0.4], WHITE, 8);
    kit.box([0.17, 0.15, 0.17], [1.5, 0.5, 0.4], WHITE).drum(0.03, 0.12, 0.12, [1.5, 0.65, 0.4], COPPER, 8);
    for (const [dx, dz] of [
      [0.09, 0],
      [0, 0.09],
    ])
      kit.box([dz ? 0.1 : 0.01, 0.1, dx ? 0.1 : 0.01], [1.5 + dx, 0.525, 0.4 + dz], "#3f3b36");
    return kit.done();
  },
  /** The Quebec Bridge: two great arms of steel on two piers, that hold a third piece between them. One long, along x. */
  cantilever: ({ mole }: Dyes) => {
    const kit = new Kit();
    const steel = "#5f6d68";
    const [PIER, HIGH] = [0.21, 0.2];
    for (const z of [-0.1, 0.1]) {
      for (const s of [-1, 1]) {
        const p = s * PIER;
        const [shore, tip] = [s * 0.43, s * 0.075];
        // Up from the shore to the tower on the pier, and down again to the tip. The lower edge hangs below the road.
        beam(kit, [shore, 0.02], [p, HIGH], z, 0.012, steel);
        beam(kit, [p, HIGH], [tip, 0.075], z, 0.012, steel);
        beam(kit, [shore, 0], [p, -0.07], z, 0.014, steel);
        beam(kit, [p, -0.07], [tip, 0], z, 0.014, steel);
        beam(kit, [p, -0.07], [p, HIGH], z, 0.016, steel);
        for (const t of [0.33, 0.66]) {
          for (const far of [shore, tip]) {
            const x = p + (far - p) * t;
            const up = HIGH + ((far === tip ? 0.075 : 0.02) - HIGH) * t;
            beam(kit, [x, -0.07 * (1 - t)], [x, up], z, 0.007, steel);
            beam(
              kit,
              [p + (far - p) * (t - 0.33), HIGH - (HIGH - 0.03) * (t - 0.33)],
              [x, 0],
              z,
              0.007,
              steel,
            );
          }
        }
      }
      // The middle span, of 640 feet, which fell into the river when it was first lifted.
      const line: [number, number][] = [
        [-0.075, 0.075],
        [-0.03, 0.085],
        [0.03, 0.085],
        [0.075, 0.075],
      ];
      for (let k = 0; k < 3; k++) beam(kit, line[k], line[k + 1], z, 0.01, steel);
      for (const x of [-0.05, 0, 0.05]) beam(kit, [x, 0], [x, 0.082], z, 0.006, steel);
      beam(kit, [-0.075, 0], [0.075, 0], z, 0.01, steel);
    }
    for (const x of [-PIER, PIER]) {
      kit.box([0.016, 0.014, 0.21], [x, HIGH, 0], steel);
      kit.box([0.05, 0.22, 0.26], [x, -0.29, 0], mole);
    }
    return kit.done();
  },
  /** The Centre Block and the Peace Tower, which was new in 1927, with the round library behind. */
  parliament: ({ shade }: Dyes) => {
    const kit = new Kit();
    const wall = "#b8a98a";
    kit.box([1.9, 0.44, 0.5], [0, 0, 0], wall);
    hip(kit, 1.94, 0.54, [0, 0.44, 0], 0.22, COPPER, 1.6);
    panes(kit, 1.8, 0.5, [0.07, 0.25], 13, shade, 0, 0.12);
    for (const x of [-0.92, -0.44, 0.44, 0.92]) {
      kit.box([0.22, 0.58, 0.58], [x, 0, 0], wall);
      hip(kit, 0.26, 0.62, [x, 0.58, 0], 0.26, COPPER, 0);
    }
    kit.box([0.25, 1.24, 0.25], [0, 0, 0.34], wall);
    for (const z of [0.22, 0.46]) kit.box([0.11, 0.34, 0.02], [0, 0.82, z], shade);
    kit.box([0.19, 0.19, 0.27], [0, 1.24, 0.34], WHITE).box([0.27, 0.19, 0.19], [0, 1.24, 0.34], WHITE);
    kit.box([0.28, 0.04, 0.28], [0, 1.43, 0.34], wall);
    hip(kit, 0.27, 0.27, [0, 1.47, 0.34], 0.42, COPPER, 0);
    kit.box([0.015, 0.24, 0.015], [0, 1.86, 0.34], shade);
    kit.drum(0.24, 0.27, 0.34, [0, 0, -0.46], wall, 10);
    kit.drum(0.05, 0.25, 0.36, [0, 0.34, -0.46], COPPER, 10);
    return kit.done();
  },
  /** The Horseshoe Falls: a bend in a cliff, white water over it, and mist. */
  falls: () => {
    const kit = new Kit();
    const [rock, green, white] = ["#8d8672", "#5f9a94", "#eef3ee"];
    const n = 14;
    const at = (k: number, r: number, y: number): Spot => {
      const a = Math.PI * (1 + k / n);
      return [Math.cos(a) * r * 1.1, y, Math.sin(a) * r + 0.35];
    };
    const quad = (a: Spot, b: Spot, c: Spot, d: Spot, colour: string, shade = [1, 1, 1, 1]) => {
      kit.face(a, b, c, colour, [shade[0], shade[1], shade[2]]);
      kit.face(a, c, d, colour, [shade[0], shade[2], shade[3]]);
    };
    for (let k = 0; k < n; k++) {
      quad(at(k, 1.05, 0.42), at(k, 0.72, 0.4), at(k + 1, 0.72, 0.4), at(k + 1, 1.05, 0.42), green);
      const pale = k % 3 ? white : "#cfe3df";
      quad(
        at(k, 0.72, 0.4),
        at(k, 0.64, 0.02),
        at(k + 1, 0.64, 0.02),
        at(k + 1, 0.72, 0.4),
        pale,
        [0.86, 1.1, 1.1, 0.86],
      );
      quad(at(k, 1.05, 0), at(k, 1.05, 0.42), at(k + 1, 1.05, 0.42), at(k + 1, 1.05, 0), rock);
      kit.face([0, 0.03, 0.35], at(k + 1, 0.66, 0.03), at(k, 0.66, 0.03), "#a9cbc6");
    }
    for (const s of [-1, 1]) kit.box([0.42, 0.42, 0.16], [s * 0.96, 0, 0.42], rock);
    // Spray in the bend.
    for (const [x, z, r] of [
      [0, -0.08, 0.17],
      [-0.26, 0.04, 0.13],
      [0.27, 0.03, 0.14],
    ])
      kit.dome(r, [x, 0.03, z], white, 8);
    return kit.done();
  },
  /** Notre-Dame of Montreal: two square towers without spires, and a porch with three arches between them. */
  twintowers: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.25, 0.6, 0.6], [0.25, 0, 0], GREY);
    gable(kit, 1.25, 0.6, [0.25, 0.6, 0], 0.26, COPPER, 0.02, GREY);
    for (const x of [-0.1, 0.12, 0.34, 0.56, 0.78]) kit.box([0.08, 0.34, 0.62], [x, 0.14, 0], shade);
    kit.box([0.22, 0.86, 0.3], [-0.46, 0, 0], GREY);
    for (const z of [-0.26, 0.26]) {
      kit.box([0.28, 1.36, 0.26], [-0.46, 0, z], GREY);
      for (const y of [0.5, 0.95]) kit.box([0.3, 0.26, 0.1], [-0.46, y, z], shade);
      for (const dx of [-0.12, 0.12])
        for (const dz of [-0.11, 0.11]) kit.drum(0, 0.035, 0.16, [-0.46 + dx, 1.36, z + dz], GREY, 5);
    }
    for (const z of [-0.26, 0, 0.26]) kit.box([0.03, 0.3, 0.13], [-0.6, 0, z], shade);
    return kit.done();
  },
  /** The State House on Beacon Hill: red brick, white columns, and a dome under gold leaf. */
  statehouse: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.4, 0.5, 0.5], [0, 0, 0], RED);
    kit.box([1.44, 0.05, 0.54], [0, 0.5, 0], WHITE);
    panes(kit, 1.36, 0.5, [0.06, 0.28], 9, shade);
    kit.box([0.6, 0.14, 0.2], [0, 0, 0.33], RED).box([0.62, 0.04, 0.24], [0, 0.46, 0.33], WHITE);
    for (let k = 0; k < 6; k++) kit.drum(0.02, 0.022, 0.32, [(k - 2.5) * 0.11, 0.14, 0.41], WHITE, 6);
    kit.box([0.5, 0.2, 0.36], [0, 0.55, 0.05], RED);
    kit.face([-0.27, 0.75, 0.24], [0.27, 0.75, 0.24], [0, 0.9, 0.24], WHITE);
    kit.drum(0.2, 0.2, 0.07, [0, 0.75, 0], WHITE, 12);
    kit.dome(0.21, [0, 0.82, 0], "#dba83a", 12);
    return kit
      .drum(0.045, 0.05, 0.1, [0, 1.02, 0], WHITE, 6)
      .drum(0, 0.03, 0.12, [0, 1.12, 0], "#dba83a", 6)
      .done();
  },
  /** The smelter at Copper Cliff: sheds, three great chimneys, and a black hill of slag. */
  smelter: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.5, 0.4, 0.4], [0, 0, 0], RED);
    gable(kit, 1.5, 0.4, [0, 0.4, 0], 0.18, SLATE, 0.03, RED);
    kit.box([1.0, 0.28, 0.34], [0.2, 0, 0.38], "#8b8b84");
    gable(kit, 1.0, 0.34, [0.2, 0.28, 0.38], 0.12, SLATE, 0.03, "#8b8b84");
    panes(kit, 1.46, 0.4, [0.12], 9, shade);
    for (const [x, tall] of [
      [-0.5, 1.7],
      [0.02, 1.9],
      [0.5, 1.6],
    ])
      kit
        .drum(0.055, 0.1, tall, [x, 0, -0.4], "#a4735c", 9)
        .drum(0.06, 0.06, 0.06, [x, tall, -0.4], SLATE, 9);
    return kit.drum(0.12, 0.42, 0.22, [-0.98, 0, 0.3], "#3a3734", 8).done();
  },
};
