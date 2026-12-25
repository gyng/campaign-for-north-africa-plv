// The houses of Normandy, and what everybody knows there. A house is about one wide, with its door to the south. White takes
// the colour of the copy, which is the wall: pale limestone round Caen and Bayeux, dark schist and granite in the hedgerows.
// Roofs were of slate, and of brown tiles in the villages. In the Pays d'Auge the walls were timber frames filled with clay.
import * as THREE from "three";
import { type Dyes, gable, hip, type Spot, WHITE } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [SLATE, LEAD, BRICK] = ["#5c646b", "#7d868a", "#9a5b48"];
const [CREAM, CLAY, OAK] = ["#d9cba6", "#e4d8bd", "#5a4433"];
const [GRANITE, ROCK, MOSS] = ["#a59a86", "#84796a", "#6d7a4c"];
const [CONCRETE, STEEL, RUST] = ["#a4a196", "#5f676a", "#6f4a38"];

/** Panes with a shutter on each side, along a wall that looks to `s`. */
function windows(kit: Kit, xs: number[], y: number, z: number, shade: string, shutter?: string) {
  const out = Math.sign(z) * 0.004;
  for (const x of xs) {
    kit.box([0.1, 0.17, 0.02], [x, y, z], shade);
    if (shutter) for (const s of [-1, 1]) kit.box([0.045, 0.18, 0.02], [x + s * 0.075, y, z + out], shutter);
  }
}
/** A square tower with a pointed window on each side. */
function belfry(kit: Kit, w: number, tall: number, [x, y, z]: Spot, wall: string, shade: string) {
  kit.box([w, tall, w], [x, y, z], wall);
  kit.box([w * 1.08, 0.02, w * 1.08], [x, y + tall * 0.6, z], wall);
  for (const s of [-1, 1])
    for (const k of [-0.2, 0.2]) {
      kit.box([w * 0.16, tall * 0.24, 0.012], [x + k * w, y + tall * 0.68, z + (s * w) / 2], shade);
      kit.box([0.012, tall * 0.24, w * 0.16], [x + (s * w) / 2, y + tall * 0.68, z + k * w], shade);
    }
}
/** A slim spire of eight sides with a small one at each corner of its tower. */
function spire(kit: Kit, w: number, tall: number, [x, y, z]: Spot, colour: string) {
  kit.drum(0.004, w * 0.46, tall, [x, y, z], colour, 8);
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      kit.drum(0.003, w * 0.12, tall * 0.3, [x + i * w * 0.4, y, z + j * w * 0.4], colour, 4);
}
/** A church along x with its towers in the west: a nave, lower aisles, a choir with a round end, and props along the walls. */
function nave(kit: Kit, long: number, wide: number, tall: number, wall: string, roof: string, shade: string) {
  kit.box([long, tall, wide], [0, 0, 0], wall);
  gable(kit, long, wide, [0, tall, 0], wide * 0.62, roof, 0.01, wall);
  for (const s of [-1, 1]) {
    kit.box([long * 0.96, tall * 0.55, wide * 0.46], [0, 0, s * wide * 0.7], wall);
    const [z0, z1] = [s * wide * 0.5, s * wide * 0.95];
    const [a, b]: Spot[] = [
      [-long * 0.48, tall * 0.56, z1],
      [long * 0.48, tall * 0.56, z1],
    ];
    const [c, d]: Spot[] = [
      [long * 0.48, tall * 0.7, z0],
      [-long * 0.48, tall * 0.7, z0],
    ];
    if (s > 0) {
      kit.face(a, b, c, roof);
      kit.face(a, c, d, roof);
    } else {
      kit.face(b, a, d, roof);
      kit.face(b, d, c, roof);
    }
    const n = Math.round(long / 0.2);
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * long * 0.94;
      kit.box([0.07, tall * 0.3, 0.012], [x, tall * 0.12, s * wide * 0.935], shade);
      kit.box([0.06, tall * 0.17, 0.012], [x, tall * 0.76, s * wide * 0.505], shade);
      kit.box([0.035, tall * 0.62, 0.07], [x + long / n / 2, 0, s * wide * 0.96], wall);
    }
  }
  kit.drum(wide * 0.5, wide * 0.5, tall * 0.86, [long / 2, 0, 0], wall, 10);
  kit.drum(0.01, wide * 0.53, wide * 0.5, [long / 2, tall * 0.86, 0], roof, 10);
}

export const BOCAGE_HOUSES = {
  /** A long farmhouse of stone with the barn under the same roof. */
  longere: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.34, 0.36, 0.44], [0, 0, 0]);
    gable(kit, 1.34, 0.44, [0, 0.36, 0], 0.32, tile, 0.04);
    windows(kit, [-0.5, -0.12, 0.08], 0.13, 0.222, shade, "#7f8a7c");
    windows(kit, [-0.4, 0.1], 0.13, -0.222, shade);
    kit.box([0.12, 0.25, 0.02], [-0.31, 0, 0.222], "#5b5a48").box([0.26, 0.27, 0.02], [0.44, 0, 0.222], OAK);
    for (const x of [-0.63, 0.2]) kit.box([0.1, 0.22, 0.14], [x, 0.58, 0], BRICK);
    for (const x of [-0.3, 0]) {
      kit.box([0.13, 0.13, 0.14], [x, 0.4, 0.14]);
      gable(kit, 0.13, 0.14, [x, 0.53, 0.14], 0.07, tile, 0.02);
    }
    return kit.done();
  },
  /** A big farm round three sides of a yard, with a wall and a gate on the road. */
  ferme: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.3, 0.015, 1.0], [0, 0, 0.05], "#a4926c");
    kit.box([0.86, 0.46, 0.34], [0, 0, -0.42]);
    gable(kit, 0.86, 0.34, [0, 0.46, -0.42], 0.28, SLATE, 0.03);
    windows(kit, [-0.32, -0.11, 0.11, 0.32], 0.26, -0.245, shade, "#8b9382");
    windows(kit, [-0.32, 0.32], 0.05, -0.245, shade, "#8b9382");
    kit.box([0.11, 0.22, 0.02], [0, 0, -0.245], "#4f5a4e");
    for (const x of [-0.38, 0.38]) kit.box([0.08, 0.2, 0.12], [x, 0.68, -0.42], BRICK);
    for (const s of [-1, 1]) {
      kit.box([0.32, 0.3, 0.86], [s * 0.6, 0, 0.12]);
      const roof = new Kit();
      gable(roof, 0.86, 0.32, [0, 0.3, 0], 0.26, tile, 0.03);
      kit.put(
        coloured(roof)
          .rotateY(Math.PI / 2)
          .translate(s * 0.6, 0, 0.12),
        tile,
      );
      for (const z of [-0.08, 0.3]) kit.box([0.02, 0.2, 0.2], [s * 0.435, 0, z], OAK);
      kit.box([0.3, 0.16, 0.05], [s * 0.29, 0, 0.53]);
      kit.box([0.07, 0.24, 0.07], [s * 0.15, 0, 0.53], GRANITE);
    }
    // The heap in the middle of every yard.
    kit.drum(0.08, 0.15, 0.07, [0.1, 0.01, 0.1], "#6b5639", 7);
    return kit.done();
  },
  /** A town house of three floors in cut stone, under a steep roof of slate with dormers. It stands in a row. */
  maison: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.86, 0.92, 0.6], [0, 0, 0]);
    for (const y of [0.3, 0.6, 0.9]) kit.box([0.88, 0.025, 0.63], [0, y, 0], CREAM);
    kit.box([0.86, 0.26, 0.02], [0, 0.01, 0.302], "#6d5b48");
    windows(kit, [-0.27, 0.27], 0.07, 0.31, "#2e3a3c");
    for (const y of [0.38, 0.66]) {
      windows(kit, [-0.28, 0, 0.28], y, 0.302, shade, "#aeb3a4");
      windows(kit, [-0.28, 0.28], y, -0.302, shade);
    }
    hip(kit, 0.9, 0.64, [0, 0.92, 0], 0.36, SLATE, 0.62);
    for (const x of [-0.2, 0.2]) {
      kit.box([0.14, 0.18, 0.14], [x, 0.94, 0.2], CREAM).box([0.09, 0.12, 0.012], [x, 0.96, 0.272], shade);
      gable(kit, 0.14, 0.16, [x, 1.12, 0.2], 0.06, SLATE, 0.02, CREAM);
    }
    for (const x of [-0.39, 0.39]) kit.box([0.08, 0.4, 0.2], [x, 0.94, 0], BRICK);
    return kit.done();
  },
  /** Timber frames filled with clay, the upper floor out over the lower, as in Lisieux and on the farms of the Pays d'Auge. */
  colombage: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.94, 0.3, 0.5], [0, 0, 0], CLAY).box([1.0, 0.3, 0.56], [0, 0.3, 0], CLAY);
    kit.box([0.96, 0.06, 0.52], [0, 0, 0], GRANITE);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const x = (k / 8 - 0.5) * 0.97;
        kit
          .box([0.022, 0.3, 0.012], [x * 0.95, 0, s * 0.252], OAK)
          .box([0.022, 0.3, 0.012], [x, 0.3, s * 0.282], OAK);
      }
      for (const y of [0.28, 0.42, 0.585]) kit.box([1.0, 0.025, 0.012], [0, y, s * 0.283], OAK);
      for (let k = 0; k < 4; k++) kit.box([0.012, 0.6, 0.022], [s * 0.502, 0, (k / 3 - 0.5) * 0.48], OAK);
      windows(kit, [-0.31, 0.06, 0.31], 0.4, s * 0.286, shade);
    }
    windows(kit, [-0.3, 0.3], 0.08, 0.256, shade);
    kit.box([0.13, 0.23, 0.02], [0, 0, 0.256], OAK);
    gable(kit, 1.0, 0.56, [0, 0.6, 0], 0.4, tile, 0.06, CLAY);
    kit.box([0.12, 0.26, 0.14], [-0.2, 0.86, 0], BRICK);
    return kit.done();
  },
  /** A village church: a low nave, and a square tower in the middle with a steep roof that has two gables. */
  clocher: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.8, 0.42, 0.42], [-0.28, 0, 0]);
    gable(kit, 0.8, 0.42, [-0.28, 0.42, 0], 0.32, SLATE, 0.02);
    kit.box([0.5, 0.34, 0.36], [0.55, 0, 0]);
    gable(kit, 0.5, 0.36, [0.55, 0.34, 0], 0.26, SLATE, 0.02);
    for (const z of [-1, 1]) {
      for (const x of [-0.56, -0.3, -0.04]) kit.box([0.07, 0.2, 0.02], [x, 0.14, z * 0.212], shade);
      kit.box([0.07, 0.17, 0.02], [0.6, 0.1, z * 0.182], shade);
      for (const x of [-0.43, -0.17]) kit.box([0.05, 0.3, 0.07], [x, 0, z * 0.23]);
    }
    belfry(kit, 0.32, 0.98, [0.2, 0, 0], WHITE, shade);
    gable(kit, 0.32, 0.32, [0.2, 0.98, 0], 0.34, SLATE, 0.015);
    kit.box([0.012, 0.13, 0.012], [0.2, 1.31, 0], STEEL).box([0.06, 0.012, 0.012], [0.2, 1.39, 0], STEEL);
    kit.box([0.13, 0.22, 0.02], [-0.685, 0, 0], OAK, Math.PI / 2);
    return kit.done();
  },
  /** What stood in the surf at low water: beams welded to stars, stakes with mines, and gates of steel. Runs along x. */
  obstacles: () => {
    const kit = new Kit();
    for (let k = 0; k < 9; k++) {
      const [x, z] = [(k - 4) * 0.24, k % 2 ? 0.16 : -0.12];
      for (const [a, b] of [
        [0.9, 0],
        [-0.9, 1.05],
        [0.9, 2.1],
      ])
        kit.put(
          new THREE.BoxGeometry(0.02, 0.22, 0.02)
            .rotateZ(a)
            .rotateY(b + k)
            .translate(x, 0.06, z),
          RUST,
        );
    }
    for (let k = 0; k < 7; k++)
      kit.put(
        new THREE.CylinderGeometry(0.011, 0.013, 0.24, 5).rotateX(0.5).translate((k - 3) * 0.31, 0.07, 0.4),
        "#6a5a45",
      );
    return kit.done();
  },
};

/** The shape of a small kit, to be turned before it goes into another. */
function coloured(kit: Kit) {
  const g = kit.done();
  g.deleteAttribute("color");
  return g;
}

export const BOCAGE_MONUMENTS = {
  /**
   * Mont-Saint-Michel: a cone of granite in the sands, walls and a village at its foot, and the abbey on top with the spire
   * that it got in 1897.
   */
  michel: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.put(new THREE.CylinderGeometry(0.42, 1.02, 0.62, 11).rotateY(0.3).translate(0, 0.28, 0), ROCK, 0.72);
    kit.put(new THREE.CylinderGeometry(0.5, 0.93, 0.3, 9).translate(-0.06, 0.3, -0.1), MOSS, 0.8);
    // The walls of the village, with round towers.
    for (let k = 0; k < 9; k++) {
      const a = -0.35 + (k / 8) * 3.9;
      const [x, z] = [Math.cos(a) * 1.03, Math.sin(a) * 1.03];
      kit.box([0.44, 0.2, 0.06], [x, 0, z], GRANITE, -a + Math.PI / 2);
      if (k % 2 === 0) kit.drum(0.09, 0.1, 0.28, [x, 0, z], GRANITE, 9);
    }
    for (let k = 0; k < 17; k++) {
      const a = 0.1 + (k / 16) * 2.9;
      const r = k % 2 ? 0.72 : 0.87;
      const [x, y, z] = [Math.cos(a) * r, k % 2 ? 0.3 : 0.12, Math.sin(a) * r];
      kit.box([0.16, 0.18, 0.13], [x, y, z], CREAM, -a);
      hip(kit, 0.18, 0.15, [x, y + 0.18, z], 0.1, SLATE, 0.05);
    }
    // The abbey, on its cellars.
    kit.box([0.86, 0.34, 0.6], [0, 0.55, 0], GRANITE);
    for (let k = 0; k < 8; k++)
      for (const s of [-1, 1]) kit.box([0.035, 0.36, 0.05], [(k / 7 - 0.5) * 0.82, 0.55, s * 0.32], GRANITE);
    kit.box([0.42, 0.28, 0.24], [-0.18, 0.86, -0.2], GRANITE);
    gable(kit, 0.42, 0.24, [-0.18, 1.14, -0.2], 0.16, SLATE, 0.01, GRANITE);
    kit.box([0.72, 0.24, 0.2], [0.02, 0.89, 0.08], CREAM);
    gable(kit, 0.72, 0.2, [0.02, 1.13, 0.08], 0.16, SLATE, 0.01, CREAM);
    for (const x of [-0.26, -0.12, 0.26]) kit.box([0.04, 0.13, 0.01], [x, 0.95, 0.182], shade);
    belfry(kit, 0.2, 0.52, [0.06, 0.89, 0.08], CREAM, shade);
    spire(kit, 0.2, 0.62, [0.06, 1.41, 0.08], LEAD);
    return kit.done();
  },
  /** The Pointe du Hoc: a cliff of clay and rock into the sea, a battery of concrete on it, and the craters of the bombs. */
  hoc: ({ shade }: Dyes) => {
    const kit = new Kit();
    const edge: [number, number][] = [
      [-0.9, 0.55],
      [-0.75, -0.1],
      [-0.28, -0.35],
      [-0.06, -0.95],
      [0.1, -0.92],
      [0.3, -0.32],
      [0.8, -0.12],
      [0.92, 0.55],
    ];
    const shape = new THREE.Shape(edge.map(([x, z]) => new THREE.Vector2(x, -z)));
    const cliff = (depth: number) =>
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).rotateX(-Math.PI / 2);
    kit.put(cliff(0.24), "#a08c68", 0.75);
    kit.put(cliff(0.03).translate(0, 0.24, 0), MOSS);
    kit.drum(0.05, 0.1, 0.2, [0.03, 0, -1.12], "#a08c68", 6);
    for (const [x, z, r] of [
      [-0.45, 0.2, 0.09],
      [-0.12, 0.35, 0.12],
      [0.24, 0.28, 0.08],
      [0.5, 0.12, 0.1],
      [0.04, -0.05, 0.09],
      [-0.6, 0.42, 0.07],
      [0.66, 0.4, 0.08],
    ]) {
      kit.drum(r, r * 1.25, 0.02, [x, 0.265, z], "#8d7a58", 9);
      kit.drum(r * 0.7, r * 0.8, 0.012, [x, 0.283, z], "#54472f", 9);
    }
    for (const [x, z] of [
      [-0.36, -0.06],
      [0.36, -0.02],
      [0.0, 0.18],
    ]) {
      kit.box([0.24, 0.1, 0.2], [x, 0.27, z], CONCRETE).box([0.28, 0.03, 0.24], [x, 0.37, z], CONCRETE);
      kit.box([0.13, 0.05, 0.012], [x, 0.3, z - 0.102], shade);
    }
    kit
      .box([0.16, 0.08, 0.12], [0.02, 0.27, -0.66], CONCRETE)
      .box([0.12, 0.02, 0.012], [0.02, 0.31, -0.722], shade);
    return kit.done();
  },
  /** The Abbaye aux Hommes in Caen, where William the Conqueror lies: two plain towers with tall spires, begun in 1063. */
  hommes: ({ shade }: Dyes) => {
    const kit = new Kit();
    nave(kit, 1.5, 0.34, 0.5, CREAM, SLATE, shade);
    for (const z of [-0.17, 0.17]) {
      belfry(kit, 0.26, 1.0, [-0.86, 0, z], CREAM, shade);
      spire(kit, 0.26, 0.66, [-0.86, 1.0, z], CREAM);
    }
    kit.box([0.12, 0.24, 0.02], [-0.995, 0, 0], shade, Math.PI / 2);
    kit.box([0.3, 0.5, 0.9], [0.24, 0, 0], CREAM);
    kit.drum(0.13, 0.15, 0.24, [0.24, 0.62, 0], CREAM, 8);
    kit.drum(0.01, 0.16, 0.14, [0.24, 0.86, 0], SLATE, 8);
    // Four thin towers round the choir.
    for (const [x, z] of [
      [0.52, -0.3],
      [0.52, 0.3],
      [0.8, -0.24],
      [0.8, 0.24],
    ]) {
      kit.box([0.09, 0.66, 0.09], [x, 0, z], CREAM);
      kit.drum(0.004, 0.06, 0.24, [x, 0.66, z], CREAM, 4);
    }
    return kit.done();
  },
  /** Bayeux Cathedral, of 1077: two spires in the west and a tower with a small dome of copper over the middle. */
  bayeux: ({ shade }: Dyes) => {
    const kit = new Kit();
    nave(kit, 1.6, 0.32, 0.46, "#d6c8a4", SLATE, shade);
    for (const z of [-0.18, 0.18]) {
      belfry(kit, 0.24, 0.86, [-0.9, 0, z], "#d6c8a4", shade);
      spire(kit, 0.24, 0.7, [-0.9, 0.86, z], "#d6c8a4");
    }
    for (const z of [-0.18, 0, 0.18]) kit.box([0.1, 0.2, 0.02], [-1.025, 0, z], shade, Math.PI / 2);
    kit.box([0.26, 0.46, 0.92], [0.2, 0, 0], "#d6c8a4");
    belfry(kit, 0.24, 0.42, [0.2, 0.5, 0], "#d6c8a4", shade);
    kit.drum(0.1, 0.12, 0.3, [0.2, 0.92, 0], "#d6c8a4", 8);
    kit.dome(0.11, [0.2, 1.22, 0], "#7d9b86", 8);
    kit.drum(0.02, 0.03, 0.12, [0.2, 1.32, 0], "#7d9b86", 6);
    return kit.done();
  },
  /**
   * The bridge at Bénouville that gliders took in the first minutes of 6 June: a span that rolls back on two arcs of steel
   * under a heavy box over the road. One long, laid along x.
   */
  pegasus: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.04, 0.05, 0.3], [0, -0.05, 0], "#6b665b");
    for (const x of [-0.5, 0.22, 0.5]) kit.box([0.1, 0.2, 0.34], [x, -0.24, 0], CONCRETE);
    for (const s of [-1, 1]) {
      const z = s * 0.15;
      kit.box([0.72, 0.03, 0.016], [-0.12, 0.09, z], STEEL);
      for (let k = 0; k < 7; k++) {
        kit.box([0.014, 0.1, 0.016], [-0.46 + k * 0.11, 0, z], STEEL);
        kit.put(
          new THREE.BoxGeometry(0.012, 0.14, 0.012)
            .rotateZ(k % 2 ? 0.84 : -0.84)
            .translate(-0.405 + k * 0.11, 0.05, z),
          STEEL,
        );
      }
      // The arc it rolls on.
      const arc = new THREE.TorusGeometry(0.2, 0.018, 4, 10, Math.PI / 2).rotateZ(-Math.PI / 2);
      kit.put(arc.translate(0.24, 0.21, z), STEEL);
      kit.box([0.022, 0.32, 0.022], [0.24, 0, z], STEEL);
      kit.put(new THREE.BoxGeometry(0.26, 0.02, 0.02).rotateZ(0.6).translate(0.34, 0.26, z), STEEL);
    }
    kit.box([0.13, 0.12, 0.34], [0.42, 0.3, 0], "#50585b");
    kit.box([0.12, 0.13, 0.1], [0.24, 0.32, 0], "#8f8a78").box([0.13, 0.05, 0.08], [0.24, 0.37, 0], shade);
    return kit.done();
  },
};

/**
 * An artificial harbour, one hex across, open to the land in the south: a bow of sunken ships and boxes of concrete, two roads
 * on floats, and at their ends platforms on legs where ships unloaded. `broken` is what a storm left of one.
 */
export function mulberry(broken: boolean) {
  const kit = new Kit();
  const tip = (g: THREE.BufferGeometry, k: number) =>
    broken ? g.rotateZ(((k * 7) % 5) * 0.16 - 0.3).rotateX(((k * 5) % 4) * 0.14 - 0.2) : g;
  const n = 17;
  for (let k = 0; k < n; k++) {
    if (broken && k % 3 === 1) continue;
    const a = Math.PI * (0.07 + (0.86 * k) / (n - 1));
    const [x, z] = [Math.cos(a) * 0.52, -Math.sin(a) * 0.46];
    const ship = k > 11;
    const g = tip(new THREE.BoxGeometry(ship ? 0.078 : 0.082, 0.05, ship ? 0.024 : 0.034), k);
    kit.put(g.rotateY(a + Math.PI / 2).translate(x, broken ? 0.004 : 0.018, z), ship ? "#56504a" : CONCRETE);
    if (ship && !broken) kit.box([0.018, 0.03, 0.02], [x, 0.042, z], "#8a8274", a + Math.PI / 2);
  }
  for (const x of [-0.13, 0.12]) {
    for (let k = 0; k < 11; k++) {
      if (broken && (k * 3 + (x > 0 ? 1 : 0)) % 4 < 2) continue;
      const g = tip(new THREE.BoxGeometry(0.014, 0.006, 0.034), k).translate(x, 0.012, 0.02 - k * 0.03);
      kit.put(g, STEEL);
      kit.box([0.022, 0.008, 0.01], [x, 0.002, 0.02 - k * 0.03], "#7f7a6e");
    }
    for (let k = -1; k < 2; k++) {
      if (broken && k !== 0) continue;
      const at: Spot = [x + k * 0.048, 0.014, -0.31];
      kit.put(
        tip(new THREE.BoxGeometry(0.042, 0.012, 0.026), k + 4).translate(at[0], at[1], at[2]),
        "#6f7677",
      );
      if (!broken)
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          kit.box([0.004, 0.055, 0.004], [at[0] + i * 0.018, 0, at[2] + j * 0.011], STEEL);
    }
  }
  return kit.done();
}
