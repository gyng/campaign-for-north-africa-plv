// What stood between the Meuse and the Elbe in 1945, and what the bombs had left of it. A house is about one wide, with its door to
// the south, and white takes the colour of the copy. After their articles in Wikipedia: Cologne Cathedral has two towers 157 metres
// high and lost the vaults of its nave, but stood. The Ludendorff Bridge had two pairs of round towers of black stone and one flat
// arch of steel. The winding tower of shaft 12 of Zollverein is 55 metres high and dates from 1932. The Monument to the Battle of the
// Nations is 91 metres high. The Krupp works were in ruins by then, and most of their chimneys had no fire under them.
import * as THREE from "three";
import { type Dyes, gable } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [STONE, SOOT, SLATE, BASALT] = ["#a59c8a", "#5f5a53", "#565d64", "#4a4844"];
const [BRICK, RUST, ASH, STEEL] = ["#8f5a48", "#7a4a38", "#7b736a", "#59625f"];

/** Two points joined by a bar. */
function bar(kit: Kit, a: [number, number], b: [number, number], z: number, thick: number, colour: string) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const g = new THREE.BoxGeometry(Math.hypot(dx, dy) + thick, thick, thick).rotateZ(Math.atan2(dy, dx));
  kit.put(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), colour);
}

export const RHINELAND_HOUSES = {
  /** A town house of 1900 with shops below, four floors high, its neighbour one lower. */
  mietshaus: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    for (const [x, w, tall, wall] of [
      [-0.25, 0.5, 1.02, "#ffffff"],
      [0.25, 0.48, 0.84, "#e2d8ca"],
    ] as const) {
      kit.box([w, tall, 0.62], [x, 0, 0], wall);
      kit.box([w + 0.03, 0.03, 0.66], [x, tall - 0.02, 0], STONE);
      gable(kit, w, 0.62, [x, tall, 0], 0.3, tile, 0.02, wall);
      const floors = Math.round(tall / 0.24);
      for (const z of [-0.315, 0.315])
        for (let f = 0; f < floors; f++)
          for (const o of [-0.14, 0, 0.14])
            kit.box([0.07, f ? 0.12 : 0.16, 0.014], [x + o, f * 0.24 + 0.05, z], shade);
      kit.box([0.08, 0.16, 0.08], [x + 0.12, tall + 0.2, -0.08], BRICK);
    }
    return kit.done();
  },
  /** What fire and bombs left of one: the outer walls with holes for windows, and the floors in a heap inside. */
  truemmer: () => {
    const kit = new Kit();
    /** A wall in strips with sky between them, each as high as it still stood. */
    const front = (z: number, tops: number[]) =>
      tops.forEach((top, i) => {
        const x = -0.42 + (i * 0.84) / (tops.length - 1);
        kit.box([0.1, top, 0.05], [x, 0, z]);
        if (i && Math.min(top, tops[i - 1]) > 0.3)
          for (let y = 0.2; y < Math.min(top, tops[i - 1]); y += 0.24)
            kit.box([0.12, 0.07, 0.05], [x - 0.105, y, z]);
      });
    front(0.3, [0.92, 0.78, 0.5, 0.26, 0.5]);
    front(-0.3, [0.34, 0.62, 0.7, 0.98, 1.04]);
    kit.box([0.05, 0.86, 0.2], [-0.45, 0, 0.2]).box([0.05, 0.4, 0.24], [-0.45, 0, -0.04]);
    kit.box([0.05, 0.96, 0.26], [0.45, 0, -0.18]).box([0.05, 0.3, 0.2], [0.45, 0, 0.1]);
    // A chimney that nothing holds any more.
    kit.box([0.09, 1.08, 0.09], [0.08, 0, -0.24], BRICK);
    for (const [x, z, r, h] of [
      [-0.12, 0.02, 0.4, 0.26],
      [0.24, 0.12, 0.3, 0.2],
      [0.06, 0.42, 0.24, 0.1],
    ])
      kit.put(new THREE.ConeGeometry(r, h, 6).translate(x, h / 2, z), ASH, 0.75);
    kit
      .box([0.5, 0.03, 0.03], [-0.04, 0.24, 0.04], SOOT, 0.7)
      .box([0.4, 0.03, 0.03], [0.2, 0.17, 0.1], SOOT, -0.4);
    return kit.done();
  },
  /** A pit of the Ruhr: a winding tower on four legs, the engine house, a chimney, and a heap of slag behind them. */
  zeche: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.put(
      new THREE.ConeGeometry(0.72, 0.62, 9).scale(1.25, 1, 0.8).translate(-0.5, 0.31, -0.5),
      "#4d4a47",
      0.8,
    );
    kit.box([0.62, 0.34, 0.4], [0.42, 0, 0.16], BRICK);
    gable(kit, 0.62, 0.4, [0.42, 0.34, 0.16], 0.14, SLATE, 0.02, BRICK);
    for (const x of [0.22, 0.42, 0.62]) kit.box([0.08, 0.16, 0.014], [x, 0.1, 0.366], shade);
    kit.box([0.4, 0.3, 0.3], [-0.14, 0, 0.2], BRICK);
    for (const z of [0.12, 0.28]) {
      bar(kit, [-0.2, 0.3], [-0.16, 1.0], z, 0.035, STEEL);
      bar(kit, [-0.08, 0.3], [-0.12, 1.0], z, 0.035, STEEL);
      // The long leg that takes the pull of the rope.
      bar(kit, [0.34, 0.02], [-0.1, 1.0], z, 0.035, STEEL);
    }
    kit.box([0.2, 0.03, 0.26], [-0.14, 0.98, 0.2], STEEL);
    for (const x of [-0.2, -0.08])
      kit.put(
        new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10).rotateX(Math.PI / 2).translate(x, 1.1, 0.2),
        STEEL,
      );
    kit.drum(0.045, 0.075, 1.25, [0.86, 0, -0.08], BRICK, 7);
    return kit.done();
  },
};

export const RHINELAND_MONUMENTS = {
  /** Cologne Cathedral, black with soot: a long nave with buttresses, the crossing, and two towers like lace. It faces west. */
  koelnerdom: () => {
    const kit = new Kit();
    const wall = "#6d6a62";
    kit.box([1.4, 0.3, 0.62], [0.25, 0, 0], wall).box([1.42, 0.6, 0.26], [0.25, 0, 0], wall);
    gable(kit, 1.42, 0.27, [0.25, 0.6, 0], 0.26, SLATE, 0.01, wall);
    kit.box([0.26, 0.6, 0.86], [0.42, 0, 0], wall);
    const cross = new Kit();
    gable(cross, 0.88, 0.27, [0, 0.6, 0], 0.26, SLATE, 0.01, wall);
    const g = cross
      .done()
      .rotateY(Math.PI / 2)
      .translate(0.42, 0, 0);
    g.deleteAttribute("color");
    kit.put(g, SLATE);
    kit.drum(0.31, 0.31, 0.3, [0.95, 0, 0], wall, 9).drum(0.13, 0.13, 0.6, [0.95, 0, 0], wall, 9);
    kit.drum(0.004, 0.14, 0.26, [0.95, 0.6, 0], SLATE, 9);
    kit.drum(0.004, 0.05, 0.42, [0.42, 0.84, 0], SLATE, 6);
    for (let k = 0; k < 7; k++)
      for (const s of [-1, 1]) {
        const x = -0.32 + k * 0.2;
        if (Math.abs(x - 0.42) < 0.16) continue;
        kit
          .box([0.035, 0.44, 0.05], [x, 0, s * 0.33], wall)
          .drum(0, 0.028, 0.13, [x, 0.44, s * 0.33], wall, 4);
        kit.box([0.025, 0.03, 0.2], [x, 0.42, s * 0.22], wall);
        kit.box([0.07, 0.24, 0.27], [x + 0.1, 0.32, 0], "#3f4547");
      }
    for (const z of [-0.18, 0.18]) {
      kit.box([0.3, 0.76, 0.3], [-0.55, 0, z], wall).drum(0.12, 0.15, 0.32, [-0.55, 0.76, z], wall, 8);
      kit.drum(0.003, 0.13, 0.5, [-0.55, 1.08, z], "#77746b", 8);
      for (const x of [-0.69, -0.41])
        for (const s of [-1, 1]) kit.drum(0, 0.035, 0.3, [x, 0.76, z + s * 0.14], wall, 4);
      for (const y of [0.3, 0.52]) kit.box([0.31, 0.15, 0.09], [-0.55, y, z], "#3f4547");
      kit.box([0.09, 0.15, 0.31], [-0.55, 0.52, z], "#3f4547");
    }
    kit.box([0.12, 0.5, 0.12], [-0.6, 0, 0], wall);
    return kit.done();
  },
  /** The bridge at Remagen: a flat arch of steel over the middle, two half arches, and round towers at both ends. */
  ludendorff: () => {
    const kit = new Kit();
    const [tall, half] = [0.13, 0.2];
    for (const z of [-0.055, 0.055]) {
      let was: [number, number] | null = null;
      for (let k = 0; k <= 10; k++) {
        const t = k / 5 - 1;
        const at: [number, number] = [t * half, tall * (1 - t * t) + 0.012];
        if (was) bar(kit, was, at, z, 0.012, STEEL);
        kit.box([0.006, at[1], 0.006], [at[0], 0, z], STEEL);
        was = at;
      }
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const x = s * (half + k * 0.045);
          bar(kit, [x, k % 2 ? 0.045 : 0.004], [x + s * 0.045, k % 2 ? 0.004 : 0.045], z, 0.008, STEEL);
        }
      kit.box([0.76, 0.012, 0.01], [0, 0.045, z], STEEL);
    }
    for (const x of [-0.42, 0.42])
      for (const z of [-0.09, 0.09]) {
        kit.drum(0.032, 0.036, 0.26, [x, -0.1, z], BASALT, 9);
        kit
          .drum(0.038, 0.038, 0.02, [x, 0.14, z], "#6a6760", 9)
          .drum(0.02, 0.03, 0.02, [x, 0.16, z], BASALT, 8);
      }
    for (const x of [-half, half]) kit.box([0.03, 0.14, 0.15], [x, -0.16, 0], BASALT);
    return kit.done();
  },
  /** The works of Krupp in Essen: halls with saw teeth, half of them without a roof, and a row of chimneys. */
  kruppwerk: () => {
    const kit = new Kit();
    for (let k = 0; k < 6; k++) {
      const [x, z] = [((k % 3) - 1) * 0.62, k < 3 ? -0.3 : 0.32];
      kit.box([0.56, 0.24, 0.05], [x, 0, z - 0.22], BRICK).box([0.56, 0.24, 0.05], [x, 0, z + 0.22], BRICK);
      kit.box([0.04, 0.3, 0.44], [x - 0.27, 0, z], BRICK).box([0.04, 0.3, 0.44], [x + 0.27, 0, z], BRICK);
      if (k % 2) {
        // The girders are bent, and the roof lies on the floor.
        for (let i = 0; i < 4; i++)
          kit.box([0.5, 0.014, 0.014], [x, 0.24 - i * 0.04, z - 0.15 + i * 0.1], RUST, 0.2 - i * 0.14);
        kit.put(new THREE.ConeGeometry(0.2, 0.14, 6).translate(x + 0.05, 0.07, z), ASH, 0.75);
      } else
        for (let i = 0; i < 3; i++)
          gable(kit, 0.56, 0.15, [x, 0.24, z - 0.15 + i * 0.15], 0.09, SLATE, 0, BRICK);
    }
    for (let k = 0; k < 6; k++)
      kit.drum(0.022, 0.04, k === 2 ? 0.38 : 0.86 + (k % 3) * 0.08, [-0.75 + k * 0.3, 0, 0.02], BRICK, 7);
    return kit.done();
  },
  /** Shaft 12 of Zollverein: plain boxes of brick and steel, with the winding tower over the middle one. */
  zollverein: () => {
    const kit = new Kit();
    kit.box([0.46, 0.34, 0.34], [0, 0, 0], BRICK);
    for (const [x, w, h] of [
      [-0.56, 0.42, 0.24],
      [0.56, 0.42, 0.24],
      [-0.56, 0.2, 0.36],
    ])
      kit.box([w, h, 0.3], [x, 0, -0.14], BRICK);
    for (let k = 0; k < 8; k++) kit.box([0.012, 0.35, 0.345], [-0.21 + k * 0.06, 0, 0], RUST);
    for (const s of [-1, 1]) {
      // Two pairs of struts, one on each side, and the wheels between them.
      for (const z of [-0.1, 0.1]) bar(kit, [s * 0.42, 0], [s * 0.07, 1.04], z, 0.036, RUST);
      kit
        .box([0.03, 0.72, 0.03], [s * 0.06, 0.34, 0.06], RUST)
        .box([0.03, 0.72, 0.03], [s * 0.06, 0.34, -0.06], RUST);
    }
    kit.box([0.26, 0.05, 0.3], [0, 1.02, 0], RUST).box([0.2, 0.03, 0.26], [0, 0.82, 0], RUST);
    for (const y of [0.92, 1.14])
      kit.put(
        new THREE.CylinderGeometry(0.085, 0.085, 0.024, 12).rotateX(Math.PI / 2).translate(0, y, 0),
        RUST,
      );
    return kit.done();
  },
  /** The Monument to the Battle of the Nations at Leipzig, of 1913: a mountain of granite under a round top. */
  voelki: () => {
    const kit = new Kit();
    const dark = "#5c574f";
    kit.put(new THREE.CylinderGeometry(0.78, 0.95, 0.12, 8).translate(0, 0.06, 0), "#76815a", 0.85);
    kit.box([0.9, 0.2, 0.9], [0, 0.1, 0], dark).box([0.74, 0.34, 0.74], [0, 0.3, 0], dark);
    for (const turn of [0, Math.PI / 2]) {
      const arch = new THREE.CylinderGeometry(0.19, 0.19, 0.76, 9).rotateX(Math.PI / 2).rotateY(turn);
      kit.put(arch.translate(0, 0.44, 0), "#3f3b36");
    }
    kit.drum(0.33, 0.36, 0.24, [0, 0.64, 0], dark, 12);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      kit.box([0.05, 0.16, 0.05], [Math.cos(a) * 0.32, 0.86, Math.sin(a) * 0.32], "#6b665c", -a);
    }
    kit.drum(0.25, 0.27, 0.18, [0, 0.86, 0], dark, 12);
    kit.drum(0.22, 0.29, 0.05, [0, 1.04, 0], "#6b665c", 12).drum(0.1, 0.2, 0.06, [0, 1.09, 0], dark, 12);
    // The water in front of it.
    kit.box([0.5, 0.02, 0.9], [0, 0, 1.2], "#5c7a80").box([0.62, 0.015, 1.0], [0, 0, 1.2], STONE);
    return kit.done();
  },
};
