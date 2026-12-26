// What fought in Afghanistan from 1979 to 1989, where it is not in the other files. Sizes are the real ones, after Wikipedia: DShK 1.63 m
// long, its barrel 1.07; BMD-1 5.34 x 2.65 x 2.04.
import { Kit, PLAIN, STEEL, both, circle } from "./kit.ts";
import { walkers } from "./men.ts";
import type { Mount } from "./tanks.ts";

/** A heavy machine gun on a tall tripod, set up against helicopters, with its boxes of belts. */
function dshk() {
  const k = new Kit(PLAIN);
  for (const [x, z] of [
    [-0.75, 0.55],
    [-0.75, -0.55],
    [0.8, 0],
  ])
    k.rod([0, 1.05, 0], [x, 0.03, z], 0.045, 0.035, 5, STEEL);
  k.rod([0, 0.95, 0], [0, 1.2, 0], 0.08, 0.06, 7, STEEL);
  k.slides = true;
  k.box(0.52, 0.16, 0.12, -0.1, 1.28, 0, STEEL);
  k.rod([0.14, 1.32, 0], [1.22, 1.62, 0], 0.045, 0.032, 6, "#3f423c", true);
  k.rod([0.3, 1.365, 0], [0.8, 1.505, 0], 0.062, 0.062, 7, "#33352f");
  k.rod([1.18, 1.61, 0], [1.3, 1.645, 0], 0.055, 0.055, 6, "#2a2b28", true);
  for (const s of both) k.rod([-0.36, 1.26, s * 0.05], [-0.66, 1.2, s * 0.12], 0.02, 0.02, 4, STEEL);
  k.box(0.2, 0.2, 0.18, -0.02, 1.16, 0.17, "#5e6146");
  for (const x of [-0.5, -0.24]) k.box(0.22, 0.2, 0.34, x, 0.02, 0.95, "#5e6146");
  return k;
}
/** The fighting vehicle of the paratroops: as low as a man's chest, with a pointed bow, and light enough to drop. */
function bmd1() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.track(
      [
        [2.2, 0.62, 0.24],
        [-2.25, 0.6, 0.24],
        [1.6, 0.28, 0.28],
        [-1.55, 0.28, 0.28],
      ],
      s * 1.1,
      0.26,
      24,
    );
    for (const x of [1.6, 0.8, 0, -0.78, -1.55]) k.wheel(x, 0.28, s * 1.1, 0.25, 0.18, s, 0.2);
  }
  k.hull([
    [2.62, 0.86, 0.92],
    [2.1, 0.34, 0.92],
    [-2.3, 0.34, 0.92],
    [-2.62, 0.7, 0.92],
    [-2.5, 1.24, 0.92],
    [0.95, 1.3, 0.92],
  ]);
  for (const s of both) k.box(4.4, 0.1, 0.4, -0.2, 0.92, s * 1.12, 0.94);
  k.box(1.1, 0.06, 1.3, -1.6, 1.28, 0, 0.8);
  for (const z of [-0.42, 0, 0.42]) k.box(0.3, 0.05, 0.3, 1.05, 1.3, z, 0.78);
  return k;
}
function bmd1Turret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.78, 12), [
    [0, 1],
    [0.22, 0.82],
    [0.44, 0.5, -0.05],
    [0.47, 0.2, -0.06],
  ]);
  k.box(0.3, 0.05, 0.34, -0.2, 0.42, 0.18, 0.8);
  k.rod([0.5, 0.2, 0], [1.62, 0.24, 0], 0.075, 0.06, 8, 0.72, true);
  // A guided missile on its rail over the gun.
  k.rod([0.1, 0.52, 0], [0.96, 0.55, 0], 0.055, 0.06, 6, "#4f5545", true);
  return k;
}

export const AFGHAN = {
  dshk: dshk(),
  bmd1: bmd1(),
  bmd1Turret: bmd1Turret(),
  ...walkers("mujahid", "pakol"),
};
export const AFGHAN_MOUNTS: Record<string, Mount> = {
  dshk: { x: 0, y: 0, muzzle: 1.3, rise: 1.64 },
  bmd1: { x: 0.35, y: 1.28, muzzle: 1.65, rise: 0.24 },
};
