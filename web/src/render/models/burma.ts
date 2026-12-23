// What fought at Imphal and Kohima, where it is not in the other files. Sizes are the real ones: 3.7-inch mountain
// howitzer: barrel 0.89 m, wheels 1.0 m across. Vultee Vengeance: 12.1 m long, 14.6 m span. A mule stands 1.4 m high.
import { Matrix4, Vector3 } from "three";
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { blades, panel } from "./planes.ts";
import { LATER } from "./later.ts";
import { horse } from "./soviet.ts";
import type { Mount } from "./tanks.ts";

const LOAD = "#8c8259";
/** Two pack mules, one behind the other, with boxes and sacks. Trucks stopped where the hills began. */
function mules() {
  const k = new Kit(PLAIN);
  for (const [x, z, coat, step] of [
    [0.85, 0.16, "#5a4635", 0.18],
    [-1.1, -0.16, "#6b5a49", -0.2],
  ] as const)
    k.placed(new Matrix4().makeTranslation(x, 0, z).scale(new Vector3(0.84, 0.86, 0.84)), () => {
      horse(k, 0, 0, coat, step);
      // A mule is known by its ears.
      for (const s of both) k.rod([0.98, 1.86, s * 0.07], [0.92, 2.2, s * 0.14], 0.05, 0.02, 4, coat);
      k.box(0.72, 0.1, 0.62, 0.0, 1.5, 0, "#6d5638");
      for (const s of both) {
        k.box(0.62, 0.46, 0.26, 0.0, 1.22, s * 0.46, LOAD);
        k.rod([0.1, 1.56, s * 0.02], [0.1, 0.94, s * 0.6], 0.02, 0.02, 4, "#3b3026");
      }
      k.rod([-0.34, 1.62, 0], [0.34, 1.62, 0], 0.16, 0.16, 6, "#77704f", true);
    });
  // The halter goes from the first to the second.
  k.rod([0.1, 1.2, 0.12], [-0.3, 1.32, -0.12], 0.015, 0.015, 3, "#3b3026");
  return k;
}
/** It came apart into eight loads for mules, and looked it: a short barrel between two spread legs. */
function howitzer37() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.wheel(0, 0.5, s * 0.62, 0.5, 0.15, s, 0.24, 0.85);
    k.rod([0, 0.46, s * 0.2], [-1.3, 0.3, s * 0.62], 0.07, 0.06, 6, 0.85);
    k.rod([-1.3, 0.3, s * 0.62], [-2.3, 0.1, s * 0.95], 0.06, 0.05, 6, 0.85);
    k.box(0.12, 0.34, 0.34, -2.3, 0.16, s * 0.95, 0.7);
    // The small shield, folded back at the sides.
    k.quad([0.42, 0.4, 0], [0.42, 0.4, s * 0.48], [0.26, 1.36, s * 0.46], [0.26, 1.36, 0]);
    k.quad([0.42, 0.4, 0], [0.26, 1.36, 0], [0.26, 1.36, s * 0.46], [0.42, 0.4, s * 0.48], 0.78);
  }
  k.box(0.34, 0.24, 1.0, 0, 0.5, 0, 0.8);
  k.box(0.5, 0.36, 0.44, -0.05, 0.76, 0, 0.88);
  k.rod([-0.5, 0.78, 0], [0.66, 1.08, 0], 0.11, 0.11, 7, 0.85, true);
  k.slides = true;
  k.box(0.3, 0.28, 0.28, -0.52, 0.94, 0, STEEL);
  k.rod([-0.42, 0.96, 0], [0.62, 1.24, 0], 0.115, 0.1, 9, 0.75, true);
  return k;
}
/** The American turret of the Lee: taller, with a machine gun in a small turret of its own on top. */
function leeTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [0.76, 0.34],
      [0.4, 0.62],
      [-0.4, 0.62],
      [-0.82, 0.38],
    ]),
    [
      [0, 1],
      [0.42, 0.98],
      [0.62, 0.84],
    ],
  );
  k.box(0.24, 0.32, 0.4, 0.74, 0.32, 0, 0.9);
  k.loft(
    circle(0.36, 9),
    [
      [0.62, 1],
      [0.92, 0.96],
      [0.98, 0.7],
    ],
    0.94,
    [-0.24, 0.14],
  );
  k.rod([0.08, 0.82, 0.14], [0.5, 0.83, 0.14], 0.04, 0.03, 5, STEEL);
  k.slides = true;
  k.rod([0.82, 0.32, 0], [1.9, 0.32, 0], 0.065, 0.05, 7, 0.75);
  return k;
}
/** The dive-bomber that the RAF and the Indian Air Force had only here. Its wing swept back, then forward again. */
function vengeance() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [5.1, 0, 0.72, 0.7],
      [4.6, 0, 0.86, 0.82],
      [3.2, 0.02, 0.88, 0.82],
      [0.5, 0.06, 0.92, 0.72],
      [-3.4, 0.16, 0.58, 0.42],
      [-6.6, 0.3, 0.16, 0.1],
    ],
    11,
  );
  k.rod([5.1, 0, 0], [5.14, 0, 0], 0.58, 0.58, 10, RUBBER);
  k.rod([5.12, 0, 0], [5.6, 0, 0], 0.24, 0.08, 7, 0.75);
  blades(k, 5.34, 0, 1.68);
  // Two men under a long greenhouse, back to back.
  k.hull(
    [
      [2.1, 0.8, 0.46],
      [1.5, 1.42, 0.34],
      [-1.7, 1.42, 0.32],
      [-2.7, 0.72, 0.38],
    ],
    GLASS,
  );
  for (const x of [1.0, 0.1, -0.8]) k.box(0.07, 0.62, 0.74, x, 1.14, 0, 0.9);
  k.rod([-2.0, 1.2, 0], [-2.9, 1.5, 0], 0.045, 0.03, 4, STEEL);
  panel(k, [2.4, -0.9, -0.24, 0.5, 0.56], [1.5, -1.6, -0.2, 2.5, 0.48]);
  panel(k, [1.5, -1.6, -0.2, 2.5, 0.48], [0.6, -0.8, 0.34, 7.3, 0.14]);
  // Roundels of the Far East: two blues and no red, which might be taken for a sun.
  for (const s of both) {
    k.rod([0.2, 0.28, s * 5.1], [0.2, 0.31, s * 5.1], 0.62, 0.62, 12, "#26406e", true);
    k.rod([0.2, 0.31, s * 5.1], [0.2, 0.33, s * 5.1], 0.3, 0.3, 10, "#9dc0d8", true);
    // Thick posts for the wheels hang under the wing.
    k.tube(
      [
        [1.0, -0.42, 0.3, 0.2],
        [-0.4, -0.42, 0.34, 0.24],
        [-1.7, -0.34, 0.1, 0.08],
      ],
      6,
      0.9,
      s * 2.5,
    );
  }
  panel(k, [-4.7, -6.2, 0.42, 0.1, 0.18], [-5.3, -6.2, 0.42, 2.9, 0.08]);
  k.side(
    [
      [-3.9, 0.55],
      [-5.2, 2.1],
      [-6.3, 2.15],
      [-6.9, 0.35],
    ],
    -0.07,
    0.07,
  );
  for (const s of both) k.box(0.7, 0.5, 0.02, -5.7, 1.3, s * 0.08, "#9dc0d8");
  return k;
}

export const BURMA = {
  mules: mules(),
  howitzer37: howitzer37(),
  // The hull was the same.
  lee: LATER.grant,
  leeTurret: leeTurret(),
  vengeance: vengeance(),
};
export const BURMA_MOUNTS: Record<string, Mount> = {
  lee: { x: 0.1, y: 1.96, muzzle: 1.9, rise: 0.32 },
  howitzer37: { x: 0, y: 0, muzzle: 0.62, rise: 1.24 },
};
