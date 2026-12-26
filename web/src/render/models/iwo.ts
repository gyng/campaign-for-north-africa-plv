// What came ashore on Iwo Jima and what waited there. Real sizes, after the English Wikipedia: LVT(4) 7.95 x 3.25 x 2.49 m; the
// Japanese mortar of 32 cm fired a shell of 1.5 m that sat over its short tube on a base of timber. The Marines wore a cover of
// cloth in greens and browns over the helmet.
import { runs } from "./gulf.ts";
import { Kit, PLAIN, STEEL, WOOD, both, circle, mirror } from "./kit.ts";
import { shermanHull } from "./later.ts";
import { walkers } from "./men.ts";
import type { Mount } from "./tanks.ts";

/** A box that swims, open on top, with tracks round its whole side and a ramp behind. */
function lvt4() {
  const k = new Kit(PLAIN);
  runs(k, [2.1, 1.3, 0.5, -0.3, -1.1, -1.9, -2.6], 0.3, 1.4, 0.36, [
    [3.35, 1.35],
    [-3.45, 0.95],
  ]);
  k.hull([
    [3.95, 1.75, 1.0],
    [2.6, 0.45, 1.05],
    [-3.3, 0.45, 1.1],
    [-3.9, 0.95, 1.1],
    [-3.9, 1.5, 1.1],
    [2.4, 1.6, 1.1],
  ]);
  for (const s of both) {
    // The pontoons, with the upper run of the track over them.
    k.side(
      [
        [3.75, 1.5],
        [3.2, 1.92],
        [-3.5, 1.72],
        [-3.75, 1.2],
        [-3.3, 0.75],
        [2.9, 0.75],
      ],
      s > 0 ? 1.08 : -1.56,
      s > 0 ? 1.56 : -1.08,
      0.96,
    );
    k.box(5.0, 0.62, 0.07, -1.35, 1.95, s * 1.07, 0.98);
    // Shields for the guns along the hold.
    k.box(0.5, 0.42, 0.05, 0.4, 2.36, s * 1.0, 0.88);
    k.rod([0.45, 2.42, s * 0.8], [1.25, 2.46, s * 1.25], 0.035, 0.028, 5, STEEL);
  }
  // The cab.
  k.hull(
    [
      [3.6, 1.72, 0.95],
      [2.75, 2.42, 0.95],
      [1.45, 2.42, 1.0],
      [1.35, 1.55, 1.0],
    ],
    0.94,
  );
  for (const s of both) k.box(0.05, 0.2, 0.36, 3.12, 2.14, s * 0.45, "#232a2e");
  // The hold, dark inside, with a few boxes and the ramp.
  k.box(5.2, 0.05, 2.0, -1.25, 1.66, 0, 0.42).box(0.08, 1.2, 2.0, -3.92, 1.7, 0, 0.84);
  for (const [x, z] of [
    [-2.9, 0.45],
    [-2.7, -0.42],
    [-1.9, 0.1],
  ])
    k.box(0.7, 0.42, 0.58, x, 1.9, z, "#857a4e");
  // White stripes, by which the boats of each beach knew their own.
  for (const s of both) k.box(0.34, 0.5, 0.02, 2.2, 1.42, s * 1.6, "#cfcab4");
  return k;
}

/** The turret of a Sherman whose gun was taken out for a flame thrower: the same shape, and a short thick tube. */
function flamerTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [0.98, 0.4],
      [0.6, 0.78],
      [-0.1, 0.92],
      [-0.75, 0.8],
      [-1.25, 0.46],
    ]),
    [
      [0, 0.92],
      [0.32, 1],
      [0.6, 0.93],
      [0.76, 0.72],
    ],
  );
  k.box(0.34, 0.44, 0.86, 1.02, 0.36, 0, 0.93);
  k.loft(
    circle(0.34, 9),
    [
      [0.77, 1],
      [0.92, 0.94],
    ],
    0.9,
    [-0.15, 0.3],
  );
  k.rod([1.15, 0.36, 0], [1.7, 0.36, 0], 0.15, 0.14, 8, 0.86);
  k.rod([1.7, 0.36, 0], [2.45, 0.36, 0], 0.115, 0.13, 8, 0.7, true);
  k.rod([2.45, 0.36, 0], [2.47, 0.36, 0], 0.1, 0.1, 8, "#1d1b19", true);
  return k;
}

/** The mortar whose shell is wider than its tube, on a bed of beams in a pit. */
function spigot() {
  const k = new Kit(PLAIN);
  for (const z of [-0.45, 0, 0.45]) k.box(1.5, 0.16, 0.3, 0, 0.1, z, WOOD);
  for (const x of [-0.5, 0.5]) k.box(0.3, 0.14, 1.5, x, 0.25, 0, WOOD);
  k.rod([0, 0.3, 0], [0.12, 0.45, 0], 0.32, 0.26, 10, 0.72, true);
  const at = (t: number): [number, number, number] => [0.1 + t * 0.45, 0.4 + t * 0.89, 0];
  k.rod(at(0), at(0.55), 0.13, 0.13, 9, STEEL, true);
  k.slides = true;
  k.rod(at(0.45), at(0.7), 0.13, 0.16, 10, "#6f6a45");
  k.rod(at(0.7), at(1.45), 0.16, 0.16, 10, "#6f6a45", true);
  k.rod(at(1.45), at(1.75), 0.16, 0.03, 10, "#8a7a3c");
  return k;
}

export const IWO = {
  lvt4: lvt4(),
  flamer: shermanHull(PLAIN),
  flamerTurret: flamerTurret(),
  spigot: spigot(),
  ...walkers("leatherneck", "cover"),
};
export const IWO_MOUNTS: Record<string, Mount> = {
  lvt4: { x: 0, y: 0, muzzle: 1.25, rise: 2.46 },
  flamer: { x: 0.25, y: 1.88, muzzle: 2.45, rise: 0.36 },
  spigot: { x: 0, y: 0, muzzle: 0.8, rise: 1.9 },
};
