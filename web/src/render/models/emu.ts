// What the army and the settlers brought into the wheat in November 1932: a lorry of about 1930, the Lewis gun on its two legs,
// and the same gun on the back of the lorry. The emus themselves are in mobs.ts, because they have to run.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, WOOD, both, circle } from "./kit.ts";
import { walkers } from "./men.ts";
import type { Mount } from "./tanks.ts";

const TIN = "#4a4a42";

/** The gun with its fat barrel and the round tin of 47 rounds on top. The hand of the gunner is at `x`, `y`. */
function lewis(k: Kit, x: number, y: number, z = 0) {
  k.rod([x + 0.1, y, z], [x + 1.02, y, z], 0.062, 0.062, 8, STEEL, true);
  k.rod([x + 1.0, y, z], [x + 1.16, y, z], 0.035, 0.05, 6, STEEL, true);
  k.box(0.36, 0.12, 0.08, x - 0.06, y - 0.01, z, "#34332f");
  k.side(
    [
      [x - 0.22, y + 0.03],
      [x - 0.24, y - 0.04],
      [x - 0.56, y - 0.14],
      [x - 0.56, y + 0.02],
    ],
    z - 0.025,
    z + 0.025,
    WOOD,
  );
  k.loft(
    circle(0.16, 12),
    [
      [y + 0.075, 1],
      [y + 0.125, 1],
      [y + 0.13, 0.4],
    ],
    "#2c2b28",
    [x + 0.04, z],
  );
  return k;
}
/** On its two legs, behind a low heap of sandbags, with a box of drums and the man who hands them up. */
function gun() {
  const k = new Kit(PLAIN);
  lewis(k, 0.1, 0.42);
  for (const s of both) k.rod([0.86, 0.4, 0], [1.0, 0, s * 0.24], 0.018, 0.014, 4, STEEL);
  for (const [x, y, z] of [
    [0.72, 0.09, 0.48],
    [0.72, 0.09, -0.48],
    [0.68, 0.24, 0.52],
    [0.68, 0.24, -0.52],
    [0.5, 0.09, 0.82],
    [0.5, 0.09, -0.82],
  ] as const)
    k.box(0.28, 0.16, 0.46, x, y, z, "#b89a68");
  k.box(0.42, 0.24, 0.3, -0.35, 0.12, 0.62, "#6d6a45").box(0.44, 0.03, 0.32, -0.35, 0.25, 0.62, "#58553a");
  k.loft(
    circle(0.15, 10),
    [
      [0.27, 1],
      [0.32, 1],
      [0.33, 0.4],
    ],
    "#2c2b28",
    [-0.35, 0.62],
  );
  // The gunner lies behind it, legs apart, with the butt at his shoulder. The other man kneels and holds the next drum.
  const [KHAKI, HAT, SKIN] = ["#a08a5a", "#9a865a", "#b98563"];
  const hat = (x: number, y: number, z: number) =>
    k.ball(x, y - 0.08, z, 0.1, SKIN, 1.1).loft(
      circle(0.2, 10),
      [
        [y, 1],
        [y + 0.03, 0.6],
        [y + 0.14, 0.52],
        [y + 0.16, 0.3],
      ],
      HAT,
      [x, z],
    );
  k.rod([-0.62, 0.28, 0.02], [-1.25, 0.14, 0], 0.19, 0.15, 8, KHAKI, true);
  for (const s of both) {
    k.rod([-1.2, 0.13, s * 0.08], [-2.0, 0.08, s * 0.3], 0.09, 0.06, 6, KHAKI, true);
    k.rod([-0.66, 0.3, s * 0.17], [-0.12, 0.36, s * 0.05], 0.06, 0.05, 5, KHAKI);
  }
  hat(-0.5, 0.56, 0.03);
  k.rod([-0.72, 0.1, 0.72], [-0.3, 0.42, 0.72], 0.09, 0.09, 6, KHAKI, true);
  k.rod([-0.72, 0.1, 0.92], [-1.1, 0.08, 0.92], 0.09, 0.07, 6, KHAKI, true);
  k.rod([-0.72, 0.4, 0.82], [-0.62, 0.98, 0.8], 0.17, 0.19, 8, KHAKI, true);
  k.rod([-0.58, 0.9, 0.66], [-0.14, 0.62, 0.42], 0.06, 0.05, 5, KHAKI);
  hat(-0.58, 1.2, 0.8);
  return k;
}

function wheels(k: Kit, x: number, twin: boolean) {
  for (const s of both) {
    k.wheel(x, 0.43, s * 0.78, 0.43, 0.16, s, 0.2, 0.7);
    if (twin) k.wheel(x, 0.43, s * 0.6, 0.43, 0.14, s, 0.2, 0.7);
  }
  k.rod([x, 0.43, -0.75], [x, 0.43, 0.75], 0.05, 0.05, 6, STEEL);
}
/** A thirty-hundredweight lorry: upright radiator, round lamps, sweeping mudguards, and a flat tray with low sides. */
function lorry() {
  const k = new Kit(PLAIN);
  wheels(k, 1.55, false);
  wheels(k, -1.25, true);
  k.box(4.4, 0.16, 0.7, 0.0, 0.62, 0, TIN);
  k.hull([
    [2.08, 0.62, 0.36],
    [2.1, 1.32, 0.34],
    [2.0, 1.4, 0.32],
    [1.0, 1.48, 0.5],
    [0.96, 0.62, 0.52],
  ]);
  k.box(0.05, 0.62, 0.6, 2.12, 1.0, 0, "#8d8f8c").box(0.06, 0.7, 0.05, 2.12, 1.02, 0.31, "#c9cac4");
  k.box(0.06, 0.7, 0.05, 2.12, 1.02, -0.31, "#c9cac4").box(0.06, 0.06, 0.66, 2.12, 1.37, 0, "#c9cac4");
  for (let i = 0; i < 5; i++)
    for (const s of both) k.box(0.05, 0.3, 0.012, 1.9 - i * 0.17, 1.1, s * (0.36 + i * 0.03), 0.55);
  for (const s of both) {
    k.rod([2.04, 1.12, s * 0.5], [2.2, 1.12, s * 0.5], 0.1, 0.12, 9, "#e6e0c4", true);
    k.side(
      [
        [2.06, 0.66],
        [1.9, 0.96],
        [1.55, 1.04],
        [1.2, 0.94],
        [0.86, 0.5],
        [0.1, 0.44],
        [0.1, 0.5],
        [0.82, 0.57],
        [1.15, 1.0],
        [1.55, 1.1],
        [1.95, 1.02],
        [2.13, 0.68],
      ],
      s * 0.8 - 0.17,
      s * 0.8 + 0.17,
      "#2f2d2a",
    );
  }
  k.box(0.08, 0.12, 1.6, 2.3, 0.62, 0, "#55534d");
  // An open cab with a canvas top, and a screen that folds.
  k.box(0.08, 0.5, 1.24, 0.92, 1.18, 0).box(0.7, 0.42, 1.2, 0.42, 0.86, 0, 0.9);
  k.box(0.03, 0.44, 1.16, 0.88, 1.68, 0, GLASS);
  k.box(0.18, 0.5, 1.2, 0.02, 1.3, 0, "#5a3f2c").box(0.5, 0.12, 1.16, 0.28, 1.12, 0, "#5a3f2c");
  for (const s of both)
    for (const x of [0.88, -0.02]) k.rod([x, 1.4, s * 0.6], [x, 2.0, s * 0.6], 0.022, 0.022, 4, TIN);
  k.box(1.1, 0.06, 1.34, 0.42, 2.02, 0, "#9c8c66");
  k.rod([0.72, 1.3, 0.3], [0.6, 1.42, 0.3], 0.2, 0.2, 10, RUBBER, true);
  // The tray.
  k.box(2.5, 0.08, 1.76, -1.32, 0.98, 0, WOOD);
  for (const s of both) k.box(2.5, 0.24, 0.04, -1.32, 1.12, s * 0.87, "#8d7350");
  k.box(0.04, 0.24, 1.76, -2.56, 1.12, 0, "#8d7350").box(0.05, 0.62, 1.76, -0.09, 1.3, 0, "#8d7350");
  return k;
}
/** With boxes of rounds, a drum of petrol and a water bag on the back. */
function loaded() {
  const k = lorry();
  for (const [x, z] of [
    [-0.5, 0.4],
    [-0.5, -0.1],
    [-0.95, 0.42],
  ] as const)
    k.box(0.38, 0.28, 0.4, x, 1.17, z, "#6d6a45");
  k.rod([-1.5, 1.03, -0.45], [-1.5, 1.75, -0.45], 0.24, 0.24, 9, "#6a3b2c", true);
  k.rod([-2.1, 1.03, 0.4], [-2.1, 1.6, 0.4], 0.2, 0.2, 9, "#54606a", true);
  k.box(0.7, 0.2, 0.5, -1.9, 1.13, -0.42, "#a59468");
  return k;
}
/** The gun on a post in the tray, and the gunner, who has to hold on to it. */
function mounted() {
  const k = lorry();
  k.rod([-1.05, 1.02, 0], [-1.05, 2.32, 0], 0.05, 0.04, 6, STEEL);
  lewis(k, -1.35, 2.4);
  k.box(0.5, 0.28, 0.4, -2.2, 1.17, 0.5, "#6d6a45");
  k.rod([-1.75, 1.02, 0.12], [-1.72, 1.62, 0.1], 0.08, 0.1, 6, "#8f7a4e");
  k.rod([-1.75, 1.02, -0.12], [-1.72, 1.62, -0.1], 0.08, 0.1, 6, "#8f7a4e");
  k.rod([-1.72, 1.58, 0], [-1.66, 2.2, 0], 0.17, 0.2, 8, "#a08a5a", true);
  for (const s of both) k.rod([-1.66, 2.12, s * 0.2], [-1.38, 2.34, s * 0.06], 0.06, 0.05, 5, "#a08a5a");
  k.ball(-1.62, 2.4, 0, 0.11, "#b98563", 1.15);
  // The brim is turned up on the left.
  k.loft(
    circle(0.21, 10),
    [
      [2.47, 1],
      [2.5, 0.6],
      [2.63, 0.52],
      [2.65, 0.3],
    ],
    "#9a865a",
    [-1.62, 0],
  );
  return k;
}
export const EMU = {
  lorry30: loaded(),
  lewis: gun(),
  lewisLorry: mounted(),
  ...walkers("settler", "bush"),
  ...walkers("digger", "slouch"),
};
export const EMU_MOUNTS: Record<string, Mount> = {
  lewis: { x: 0, y: 0, muzzle: 1.3, rise: 0.42 },
  lewisLorry: { x: 0, y: 0, muzzle: -0.15, rise: 2.4 },
};
