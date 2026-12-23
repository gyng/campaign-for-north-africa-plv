// What the plans for Kyushu in 1945 counted on. Real sizes: M26 Pershing hull 6.33 x 3.51 x 2.78 m, DUKW 9.45 x 2.5 x 2.7,
// 105 mm M2A1 howitzer with a barrel of 2.57, Type 3 Chi-Nu 5.64 x 2.41 x 2.68 with a 75 mm gun of 2.85, F4U Corsair 10.2
// long and 12.5 span, Ki-84 9.92 and 11.24.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, WAVES, both, circle, mirror } from "./kit.ts";
import { JAPAN } from "./japan.ts";
import { blades, panel } from "./planes.ts";
import { type Mount, shelf } from "./tanks.ts";
import { axle } from "./wheels.ts";

const [SUN, STAR, NAVY] = ["#b3322a", "#e9e4d2", "#2f3f58"];

function pershing() {
  const k = new Kit(PLAIN);
  const at = [1.95, 1.2, 0.42, -0.36, -1.14, -1.9];
  for (const s of both) {
    const z = s * 1.43;
    k.track(
      [
        [2.7, 0.78, 0.33],
        [-2.65, 0.74, 0.33],
        [at[0], 0.38, 0.34],
        [at[5], 0.38, 0.34],
        [0, 1.06, 0.08],
      ],
      z,
      0.58,
      30,
    );
    for (const x of at) k.wheel(x, 0.38, z, 0.33, 0.44, s);
    k.wheel(2.7, 0.78, z, 0.3, 0.3, s, 0.1).wheel(-2.65, 0.74, z, 0.3, 0.3, s, 0.12);
  }
  k.hull([
    [3.05, 0.95, 1.08],
    [2.6, 0.45, 1.08],
    [-2.7, 0.45, 1.08],
    [-3.1, 0.95, 1.08],
    [-2.95, 1.42, 1.08],
    [1.9, 1.5, 1.08],
  ]);
  shelf(k, -3.1, 2.9, 1.2, 1.05, 1.72);
  k.ball(2.4, 1.32, 0.55, 0.16).rod([2.5, 1.32, 0.55], [2.8, 1.3, 0.55], 0.035, 0.035, 5, STEEL);
  // Boxes on the shelves over the tracks, and the deck of the engine.
  for (const s of both) for (const x of [1.0, -0.4, -1.8]) k.box(1.1, 0.24, 0.42, x, 1.36, s * 1.44, 0.92);
  for (const x of [-1.7, -2.3]) k.box(0.45, 0.05, 1.5, x, 1.49, 0, 0.74);
  return k;
}
function pershingTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.15, 0.5],
      [0.6, 0.88],
      [-0.6, 0.95],
      [-1.75, 0.72],
    ]),
    [
      [0, 0.92],
      [0.4, 1],
      [0.76, 0.78],
    ],
  );
  k.box(0.3, 0.56, 1.24, 1.2, 0.38, 0, 0.92);
  k.loft(
    circle(0.35, 9),
    [
      [0.75, 1],
      [0.98, 0.92],
    ],
    0.9,
    [-0.15, 0.42],
  );
  k.rod([-0.7, 1.08, 0], [0.4, 1.14, 0], 0.045, 0.035, 5, STEEL);
  k.slides = true;
  k.rod([1.35, 0.38, 0], [2.0, 0.38, 0], 0.15, 0.12, 8, 0.86);
  k.rod([2.0, 0.38, 0], [4.7, 0.38, 0], 0.1, 0.08, 8, 0.78);
  k.rod([4.7, 0.38, 0], [5.1, 0.38, 0], 0.15, 0.14, 8, 0.68, true);
  return k;
}
/** The lorry that swims: it carried stores from the ships over the beach to the dumps. */
function dukw() {
  const k = new Kit(PLAIN);
  axle(k, 2.55, 0.5, 0.98);
  axle(k, -1.35, 0.5, 0.98);
  axle(k, -2.55, 0.5, 0.98);
  k.hull([
    [4.7, 1.72, 0.7],
    [4.35, 0.95, 0.7],
    [3.4, 0.52, 0.86],
    [-3.6, 0.52, 0.86],
    [-4.6, 1.1, 0.86],
    [-4.6, 1.6, 0.96],
    [3.4, 1.7, 1.02],
  ]);
  // The hull is wider above the wheels.
  for (const s of both) {
    k.box(1.5, 0.5, 0.3, 0.65, 1.32, s * 1.04, 0.94).box(1.1, 0.5, 0.3, -4.0, 1.32, s * 1.0, 0.94);
    k.box(6.8, 0.16, 0.36, -0.5, 1.62, s * 1.04, 0.98);
    k.rod([4.2, 1.8, s * 0.5], [4.32, 1.8, s * 0.5], 0.1, 0.1, 7, "#d8d2b8", true);
  }
  k.quad([3.3, 1.72, 0.95], [3.3, 1.72, -0.95], [2.0, 1.78, -0.98], [2.0, 1.78, 0.98], 0.9);
  k.hull(
    [
      [1.6, 1.74, 0.94],
      [1.35, 2.32, 0.9],
      [1.27, 2.32, 0.9],
      [1.5, 1.74, 0.94],
    ],
    GLASS,
  );
  k.box(3.7, 0.1, 1.72, -1.4, 1.6, 0, 0.62);
  for (const s of both) k.box(3.8, 0.42, 0.06, -1.4, 1.86, s * 0.92, 0.9);
  // What it brings.
  for (const [x, z, y] of [
    [-0.3, 0.38, 1.88],
    [-1.2, -0.36, 1.92],
    [-2.1, 0.32, 1.88],
    [-2.8, -0.3, 1.86],
  ])
    k.box(0.75, 0.5, 0.62, x, y, z, "#957a4e");
  k.rod([0.9, 1.95, 0.44], [0.82, 2.05, 0.44], 0.2, 0.2, 8, RUBBER, true);
  k.rod([-4.3, 1.75, 0], [-4.3, 1.75, 0.02], 0.5, 0.5, 9, RUBBER, true);
  return k;
}
function howitzer() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.wheel(0, 0.48, s * 0.88, 0.48, 0.2, s, 0.34, 0.85);
    k.rod([-0.1, 0.5, s * 0.25], [-3.2, 0.16, s * 1.1], 0.1, 0.07, 6, 0.85);
    k.box(0.14, 0.34, 0.5, -3.2, 0.17, s * 1.1, 0.7);
    // The shield is in two halves, with a gap for the barrel.
    k.box(0.05, 0.86, 0.62, 0.32, 0.95, s * 0.52, 0.95).box(0.05, 0.34, 0.5, 0.3, 0.42, s * 0.5, 0.86);
  }
  k.box(0.4, 0.26, 1.5, 0, 0.5, 0, 0.8).box(1.7, 0.22, 0.26, 0.3, 0.76, 0, 0.86);
  k.slides = true;
  k.box(0.4, 0.34, 0.32, -0.6, 0.98, 0, STEEL);
  k.rod([-0.45, 0.98, 0], [0.7, 1.05, 0], 0.13, 0.11, 8, 0.8);
  k.rod([0.7, 1.05, 0], [2.0, 1.13, 0], 0.09, 0.085, 8, 0.75);
  return k;
}
function chinuTurret() {
  const k = new Kit(WAVES);
  // Six plates, tall and as long as a room.
  k.loft(
    mirror([
      [1.1, 0.5],
      [0.62, 0.9],
      [-0.95, 0.9],
      [-1.55, 0.62],
    ]),
    [
      [0, 1],
      [0.76, 0.93],
      [0.82, 0.86],
    ],
  );
  k.loft(
    circle(0.32, 9),
    [
      [0.8, 1],
      [1.02, 0.94],
    ],
    0.92,
    [-0.25, 0.32],
  );
  k.box(0.28, 0.5, 0.62, 1.12, 0.36, 0, 0.9).box(0.7, 0.16, 0.26, 1.35, 0.18, 0, 0.8);
  k.slides = true;
  k.rod([1.25, 0.4, 0], [3.1, 0.4, 0], 0.085, 0.068, 8, 0.76);
  k.rod([3.1, 0.4, 0], [3.42, 0.4, 0], 0.13, 0.12, 8, 0.66, true);
  return k;
}
function corsair() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [4.0, 0, 0.6, 0.6],
      [3.6, 0, 0.7, 0.7],
      [2.0, 0, 0.72, 0.68],
      [-0.4, 0.06, 0.7, 0.54],
      [-3.0, 0.14, 0.44, 0.3],
      [-5.6, 0.22, 0.12, 0.08],
    ],
    11,
    NAVY,
  );
  k.rod([4.0, 0, 0], [4.04, 0, 0], 0.5, 0.5, 9, RUBBER).rod([4.04, 0, 0], [4.55, 0, 0], 0.2, 0.05, 8, STEEL);
  blades(k, 4.3, 0, 2.0, 4);
  k.hull(
    [
      [0.75, 0.68, 0.32],
      [0.3, 1.18, 0.26],
      [-0.6, 1.14, 0.26],
      [-1.5, 0.66, 0.26],
    ],
    GLASS,
  );
  // The bent wing kept that long propeller off the deck.
  panel(k, [2.3, -0.5, -0.2, 0.45, 0.5], [2.15, -0.45, -0.82, 1.9, 0.44], NAVY);
  panel(k, [2.15, -0.45, -0.82, 1.9, 0.44], [1.1, -0.35, 0.12, 6.2, 0.13], NAVY);
  panel(k, [-3.7, -4.9, 0.32, 0.08, 0.14], [-3.95, -4.8, 0.32, 2.2, 0.07], NAVY);
  k.side(
    [
      [-3.4, 0.4],
      [-4.3, 1.75],
      [-4.9, 1.7],
      [-5.6, 0.2],
    ],
    -0.05,
    0.05,
    NAVY,
  );
  for (const s of both) {
    k.rod([0.75, -0.3, s * 4.3], [0.75, -0.02, s * 4.3], 0.46, 0.46, 10, STAR);
    k.box(0.32, 0.27, 1.7, 0.75, -0.17, s * 4.3, STAR);
    k.rod([-1.9, 0.14, s * 0.36], [-1.9, 0.14, s * 0.44], 0.34, 0.34, 9, STAR);
  }
  return k;
}
function ki84() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [3.75, 0, 0.42, 0.42],
      [3.45, 0, 0.6, 0.6],
      [2.2, 0, 0.64, 0.62],
      [0.6, 0.06, 0.66, 0.5],
      [-1.4, 0.12, 0.54, 0.36],
      [-3.6, 0.18, 0.26, 0.18],
      [-5.3, 0.24, 0.08, 0.06],
    ],
    10,
  );
  k.rod([3.75, 0, 0], [4.4, 0, 0], 0.32, 0.06, 8, "#6d4a33");
  blades(k, 4.05, 0, 1.55, 4);
  k.hull(
    [
      [0.9, 0.64, 0.32],
      [0.4, 1.1, 0.24],
      [-0.6, 1.08, 0.24],
      [-1.5, 0.66, 0.26],
    ],
    GLASS,
  );
  panel(k, [1.95, -0.65, -0.32, 0.35, 0.4], [1.75, -0.6, -0.24, 2.1, 0.34]);
  panel(k, [1.75, -0.6, -0.24, 2.1, 0.34], [0.9, -0.25, 0.1, 5.6, 0.1]);
  panel(k, [-3.55, -4.6, 0.3, 0.06, 0.12], [-3.8, -4.55, 0.3, 1.9, 0.06]);
  k.side(
    [
      [-3.5, 0.34],
      [-4.3, 1.55],
      [-4.85, 1.5],
      [-5.3, 0.14],
    ],
    -0.05,
    0.05,
  );
  // On white squares, as fighters over Japan had them.
  for (const s of both) {
    k.rod([0.72, -0.1, s * 4.0], [0.72, 0.09, s * 4.0], 0.5, 0.5, 12, SUN, true);
    k.rod([-2.4, 0.15, s * 0.3], [-2.4, 0.15, s * 0.37], 0.34, 0.34, 10, SUN);
  }
  return k;
}

export const OLYMPIC = {
  pershing: pershing(),
  pershingTurret: pershingTurret(),
  dukw: dukw(),
  howitzer: howitzer(),
  // The hull hardly changed from the Type 97 on.
  chinu: JAPAN.chiha,
  chinuTurret: chinuTurret(),
  corsair: corsair(),
  ki84: ki84(),
};
export const OLYMPIC_MOUNTS: Record<string, Mount> = {
  pershing: { x: 0.45, y: 1.5, muzzle: 5.1, rise: 0.38 },
  howitzer: { x: 0, y: 0, muzzle: 2.0, rise: 1.13 },
  chinu: { x: 0.1, y: 1.53, muzzle: 3.42, rise: 0.4 },
};
