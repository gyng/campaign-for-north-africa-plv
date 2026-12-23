// Tanks of spring 1941, each as a hull and a turret that turns on its own.
// Sizes are the real ones: Panzer III G 5.41 x 2.95 x 2.44 m, M13/40 4.92 x 2.28 x 2.37, A13 6.02 x 2.54 x 2.59,
// A10 5.59 x 2.54 x 2.65, Crusader 5.98 x 2.77 x 2.24, Matilda II 5.61 x 2.59 x 2.52.
import {
  BLOTCH,
  CAUNTER,
  DUSTED,
  GLASS,
  Kit,
  RUBBER,
  STEEL,
  TRACK,
  WOOD,
  both,
  circle,
  mirror,
} from "./kit.ts";

/** Where the turret sits on the hull and where its muzzle is, both in metres. */
export type Mount = { x: number; y: number; muzzle: number; rise: number };

export const CANVAS = "#a4946c";
/** Rolled canvas, tins and a spare link or two. Desert crews carried their house with them. */
export function stowage(k: Kit, x: number, y: number, z: number, wide: number) {
  k.rod([x, y + 0.13, z - wide / 2], [x, y + 0.13, z + wide / 2], 0.14, 0.14, 6, CANVAS, true);
  k.box(0.34, 0.32, 0.2, x - 0.36, y + 0.16, z + wide * 0.28, "#6e6a4a");
  k.box(0.34, 0.32, 0.2, x - 0.36, y + 0.16, z - wide * 0.1, "#7a7250");
}
/** The long shelf over a track. */
export function shelf(k: Kit, from: number, to: number, y: number, z0: number, z1: number) {
  for (const s of both) {
    const [a, b] = s > 0 ? [z0, z1] : [-z1, -z0];
    k.side(
      [
        [from, y],
        [to - 0.35, y],
        [to, y - 0.16],
        [to, y - 0.12],
        [to - 0.35, y + 0.05],
        [from, y + 0.05],
      ],
      a,
      b,
      0.93,
    );
  }
}

function panzer3() {
  const k = new Kit(DUSTED);
  for (const s of both) {
    const z = s * 1.27;
    k.track(
      [
        [2.22, 0.74, 0.36],
        [-2.3, 0.66, 0.34],
        [1.5, 0.33, 0.26],
        [-1.6, 0.33, 0.26],
        [0, 1.02, 0.08],
      ],
      z,
      0.38,
    );
    for (let i = 0; i < 6; i++) k.wheel(1.52 - i * 0.61, 0.34, z, 0.27, 0.3, s);
    k.wheel(2.22, 0.74, z, 0.33, 0.24, s, 0.1).wheel(-2.3, 0.66, z, 0.31, 0.24, s, 0.12);
    for (const x of [1.1, 0, -1.2]) k.wheel(x, 0.96, z, 0.13, 0.2, s, 0.3);
  }
  k.hull([
    [2.55, 0.85, 1.05],
    [2.3, 0.45, 1.05],
    [-2.3, 0.45, 1.05],
    [-2.62, 0.85, 1.05],
    [-2.55, 1.2, 1.05],
    [1.5, 1.24, 1.05],
    [2.45, 1.02, 1.05],
  ]);
  shelf(k, -2.65, 2.62, 1.14, 1.05, 1.48);
  // The fighting compartment, then the lower engine deck.
  k.hull([
    [1.32, 1.18, 1.27],
    [1.24, 1.66, 1.22],
    [-0.95, 1.66, 1.22],
    [-0.95, 1.18, 1.27],
  ]);
  k.hull([
    [-0.95, 1.18, 1.1],
    [-0.95, 1.6, 0.95],
    [-2.2, 1.52, 0.92],
    [-2.6, 1.18, 1.05],
  ]);
  k.box(0.04, 0.12, 0.62, 1.3, 1.46, -0.5, GLASS).ball(1.32, 1.42, 0.62, 0.15);
  k.rod([1.4, 1.42, 0.62], [1.68, 1.42, 0.62], 0.035, 0.035, 5, STEEL);
  for (const x of [-1.35, -1.9]) k.box(0.4, 0.05, 1.2, x, 1.6, 0, 0.75);
  k.box(0.62, 0.22, 0.32, -1.7, 1.3, 1.27, WOOD).box(0.9, 0.16, 0.3, 0.6, 1.26, -1.29, 0.8);
  k.box(0.5, 0.3, 1.5, -2.45, 1.45, 0, "#6e6a4a");
  return k;
}
function panzer3Turret() {
  const k = new Kit(DUSTED);
  k.loft(
    mirror([
      [0.95, 0.62],
      [0.3, 0.92],
      [-0.75, 0.88],
      [-1.0, 0.55],
    ]),
    [
      [0, 1],
      [0.6, 0.83],
    ],
  );
  k.side(
    [
      [0.9, 0.08],
      [1.12, 0.14],
      [1.12, 0.46],
      [0.8, 0.56],
    ],
    -0.55,
    0.55,
    0.9,
  );
  k.loft(
    circle(0.36, 10),
    [
      [0.6, 1],
      [0.88, 0.94],
    ],
    0.92,
    [-0.52, 0],
  );
  k.loft(circle(0.27, 8), [[0.89, 1]], RUBBER, [-0.52, 0]);
  // The stowage bin that German crews in Africa had on the turret.
  k.hull(
    [
      [-0.98, 0.08, 0.68],
      [-1.5, 0.12, 0.62],
      [-1.5, 0.5, 0.58],
      [-0.9, 0.52, 0.62],
    ],
    0.94,
  );
  k.slides = true;
  k.rod([1.05, 0.31, 0], [1.6, 0.31, 0], 0.12, 0.1, 8, 0.9).rod(
    [1.6, 0.31, 0],
    [2.85, 0.31, 0],
    0.075,
    0.065,
    7,
    0.75,
  );
  return k;
}
function panzer4(skirts = false) {
  const k = new Kit(skirts ? BLOTCH : DUSTED);
  for (const s of both) {
    const z = s * 1.23;
    k.track(
      [
        [2.35, 0.76, 0.34],
        [-2.55, 0.66, 0.31],
        [1.72, 0.3, 0.23],
        [-1.9, 0.3, 0.23],
        [0, 1.02, 0.08],
      ],
      z,
      0.38,
      28,
    );
    for (let i = 0; i < 8; i++) k.wheel(1.72 - i * 0.52, 0.31, z, 0.235, 0.3, s);
    k.wheel(2.35, 0.76, z, 0.31, 0.24, s, 0.1).wheel(-2.55, 0.66, z, 0.28, 0.24, s, 0.12);
  }
  k.hull([
    [2.75, 0.85, 1.02],
    [2.45, 0.42, 1.02],
    [-2.6, 0.42, 1.02],
    [-2.9, 0.85, 1.02],
    [-2.8, 1.2, 1.02],
    [1.6, 1.24, 1.02],
    [2.6, 1.04, 1.02],
  ]);
  shelf(k, -2.9, 2.75, 1.12, 1.0, 1.44);
  k.hull([
    [1.42, 1.18, 1.36],
    [1.38, 1.72, 1.36],
    [-2.3, 1.72, 1.3],
    [-2.85, 1.3, 1.2],
    [-2.85, 1.18, 1.2],
  ]);
  k.box(0.04, 0.12, 0.7, 1.42, 1.5, -0.62, GLASS).ball(1.42, 1.46, 0.75, 0.14);
  for (const x of [-1.2, -1.8]) k.box(0.42, 0.05, 1.7, x, 1.74, 0, 0.75);
  k.rod([-2.95, 0.98, -0.8], [-2.95, 0.98, 0.8], 0.18, 0.18, 8, 0.6, true);
  if (skirts)
    // Thin plates against light shells hung on rails on both sides.
    for (const s of both)
      for (let i = 0; i < 4; i++) k.box(1.12, 0.86, 0.03, 1.55 - i * 1.16, 1.2, s * 1.6, i % 2 ? 0.96 : 0.9);
  else stowage(k, -2.1, 1.72, 0, 1.6);
  return k;
}
/** `long` is how far the gun reaches: 2.3 for the short one, 3.5 from 1942, and 3.85 for the last. */
function panzer4Turret(long = 2.3, skirts = false) {
  const k = new Kit(skirts ? BLOTCH : DUSTED);
  k.loft(
    mirror([
      [1.05, 0.6],
      [0.25, 0.96],
      [-0.8, 0.9],
      [-1.12, 0.6],
    ]),
    [
      [0, 1],
      [0.62, 0.85],
    ],
  );
  k.box(0.24, 0.42, 0.6, 1.08, 0.3, 0, 0.9);
  k.loft(
    circle(0.37, 10),
    [
      [0.6, 1],
      [0.9, 0.92],
    ],
    0.92,
    [-0.62, 0],
  );
  k.hull(
    [
      [-1.05, 0.08, 0.7],
      [-1.6, 0.12, 0.64],
      [-1.6, 0.52, 0.6],
      [-1.0, 0.54, 0.64],
    ],
    0.94,
  );
  if (skirts)
    // More plates in a horseshoe round the turret.
    k.loft(
      mirror([
        [0.5, 1.2],
        [-0.9, 1.2],
        [-1.95, 0.74],
      ]),
      [
        [0.06, 1],
        [0.54, 1],
      ],
      0.96,
    );
  k.slides = true;
  k.rod([1.15, 0.31, 0], [1.5, 0.31, 0], 0.16, 0.14, 8, 0.85);
  if (long < 3) k.rod([1.5, 0.31, 0], [long, 0.31, 0], 0.11, 0.1, 8, 0.75);
  else
    k.rod([1.5, 0.31, 0], [long - 0.3, 0.31, 0], 0.085, 0.07, 8, 0.75).rod(
      [long - 0.3, 0.31, 0],
      [long, 0.31, 0],
      0.12,
      0.11,
      8,
      0.7,
      true,
    );
  return k;
}

function m13() {
  const k = new Kit(BLOTCH);
  for (const s of both) {
    const z = s * 0.96;
    k.track(
      [
        [1.95, 0.72, 0.36],
        [-1.95, 0.62, 0.33],
        [1.2, 0.27, 0.2],
        [-1.25, 0.27, 0.2],
        [0, 1.0, 0.07],
      ],
      z,
      0.28,
    );
    // Four little pairs of wheels on two leaf springs.
    for (const x of [1.22, 0.88, 0.42, 0.08, -0.32, -0.66, -0.98, -1.3])
      k.wheel(x, 0.28, z, 0.18, 0.24, s, 0.2);
    for (const x of [0.65, -0.82])
      k.side(
        [
          [x - 0.62, 0.4],
          [x + 0.62, 0.4],
          [x, 0.68],
        ],
        z - 0.08,
        z + 0.08,
        0.85,
      );
    k.wheel(1.95, 0.72, z, 0.34, 0.2, s, 0.08).wheel(-1.95, 0.62, z, 0.3, 0.2, s, 0.1);
    for (const x of [0.8, 0, -0.9]) k.wheel(x, 0.94, z, 0.1, 0.2, s);
    // Curved mudguard at the front, and the long exhaust box behind.
    k.side(
      [
        [2.42, 0.86],
        [2.3, 1.1],
        [1.9, 1.2],
        [1.3, 1.16],
        [1.3, 1.11],
        [1.9, 1.13],
        [2.24, 1.05],
      ],
      z - 0.17,
      z + 0.17,
    );
    k.rod([-0.8, 1.22, s * 1.0], [-1.75, 1.22, s * 1.0], 0.12, 0.12, 7, "#7b5a45", true);
  }
  // The round, bolted nose.
  k.hull([
    [2.2, 0.5, 0.78],
    [2.38, 0.72, 0.78],
    [2.36, 0.92, 0.78],
    [2.15, 1.1, 0.78],
    [1.3, 1.26, 0.8],
    [-2.1, 1.2, 0.8],
    [-2.4, 0.8, 0.78],
    [-2.1, 0.42, 0.78],
    [1.9, 0.38, 0.78],
  ]);
  k.hull([
    [1.35, 1.12, 1.02],
    [1.1, 1.7, 0.82],
    [-0.65, 1.7, 0.82],
    [-0.75, 1.12, 1.02],
  ]);
  k.hull([
    [-0.7, 1.12, 0.92],
    [-0.65, 1.56, 0.74],
    [-1.8, 1.42, 0.72],
    [-2.3, 1.12, 0.85],
  ]);
  for (const x of [-1.0, -1.45]) k.box(0.3, 0.05, 1.1, x, 1.53 - (-x - 1) * 0.11, 0, 0.72);
  // Twin machine guns in the hull front.
  k.ball(1.28, 1.42, 0.42, 0.2);
  for (const z of [0.36, 0.48]) k.rod([1.4, 1.42, z], [1.74, 1.42, z], 0.035, 0.035, 5, STEEL);
  k.box(0.04, 0.14, 0.4, 1.27, 1.46, -0.3, GLASS);
  k.wheel(-1.95, 1.52, 0, 0.26, 0.16, 1).box(0.6, 0.18, 0.5, -1.55, 1.52, -0.45, "#7a7250");
  return k;
}
function m13Turret() {
  const k = new Kit(BLOTCH);
  k.loft(
    mirror([
      [0.86, 0.3],
      [0.74, 0.56],
      [0.4, 0.76],
      [-0.35, 0.74],
      [-0.78, 0.42],
    ]),
    [
      [0, 1],
      [0.42, 0.93],
      [0.6, 0.82],
    ],
  );
  k.side(
    [
      [0.78, 0.1],
      [1.0, 0.18],
      [1.0, 0.44],
      [0.74, 0.52],
    ],
    -0.3,
    0.3,
    0.92,
  );
  k.box(0.6, 0.06, 0.62, -0.1, 0.64, 0.08, 0.85).rod(
    [-0.35, 0.6, -0.3],
    [-0.35, 0.8, -0.3],
    0.07,
    0.07,
    6,
    0.8,
  );
  k.slides = true;
  k.rod([0.95, 0.31, 0], [1.25, 0.31, 0], 0.11, 0.09, 8, 0.9).rod(
    [1.25, 0.31, 0],
    [2.1, 0.31, 0],
    0.065,
    0.055,
    7,
    0.75,
  );
  return k;
}

/** The British two-pounder in its round mantlet. */
export function twoPounder(k: Kit, x: number, y: number, long: number) {
  k.rod([x - 0.2, y, 0], [x + 0.12, y, 0], 0.22, 0.17, 8, 0.9);
  k.rod([x, y - 0.02, -0.26], [x + 0.36, y - 0.02, -0.26], 0.045, 0.045, 5, STEEL);
  k.slides = true;
  k.rod([x, y, 0], [x + 0.45, y, 0], 0.095, 0.075, 7, 0.85).rod(
    [x + 0.45, y, 0],
    [x + long, y, 0],
    0.06,
    0.052,
    7,
    0.75,
  );
  k.slides = false;
}
/** Big wheels on Christie springs, as the A13 and the Crusader have. */
function christie(k: Kit, wheels: number[], r: number, z: number, front: number, back: number) {
  for (const s of both) {
    k.track(
      [
        [front, 0.62, 0.28],
        [back, 0.62, 0.3],
        [wheels[0], r + 0.06, r],
        [wheels[wheels.length - 1], r + 0.06, r],
      ],
      s * z,
      0.27,
    );
    for (const x of wheels) k.wheel(x, r + 0.06, s * z, r, 0.25, s, 0.2, 0.86);
    k.wheel(front, 0.62, s * z, 0.25, 0.2, s, 0.15).wheel(back, 0.62, s * z, 0.27, 0.2, s, 0.1);
  }
}
/** The faceted turret that leans out and then in. */
const FACETS = mirror([
  [0.98, 0.4],
  [0.35, 0.98],
  [-0.55, 0.98],
  [-1.22, 0.42],
]);

function a13() {
  const k = new Kit(CAUNTER);
  christie(k, [1.72, 0.55, -0.62, -1.7], 0.42, 1.1, 2.6, -2.55);
  k.hull([
    [2.75, 0.8, 0.72],
    [2.5, 0.42, 0.78],
    [-2.5, 0.42, 0.9],
    [-2.85, 0.8, 0.9],
    [-2.7, 1.2, 0.9],
    [1.3, 1.24, 0.9],
    [2.3, 1.0, 0.74],
  ]);
  // Guards that curve down in front.
  for (const s of both)
    k.side(
      [
        [2.98, 0.66],
        [2.86, 0.98],
        [2.4, 1.14],
        [-2.5, 1.16],
        [-2.95, 0.9],
        [-2.95, 0.96],
        [-2.5, 1.22],
        [2.42, 1.21],
        [2.94, 1.02],
        [3.03, 0.66],
      ],
      s * 1.1 - 0.17,
      s * 1.1 + 0.17,
    );
  k.hull([
    [1.35, 1.2, 0.62],
    [1.28, 1.62, 0.56],
    [0.6, 1.66, 0.7],
    [-0.9, 1.6, 0.86],
    [-0.9, 1.2, 0.9],
  ]);
  k.hull([
    [-0.9, 1.2, 0.86],
    [-0.9, 1.5, 0.78],
    [-2.3, 1.4, 0.74],
    [-2.7, 1.2, 0.8],
  ]);
  k.box(0.04, 0.16, 0.42, 1.34, 1.44, 0, GLASS);
  k.box(0.7, 0.2, 0.28, -0.6, 1.32, 1.1, "#6e6a4a").box(0.7, 0.2, 0.28, 0.5, 1.32, -1.1, 0.85);
  for (const x of [-1.3, -1.8]) k.box(0.36, 0.05, 1.1, x, 1.48, 0, 0.75);
  stowage(k, -1.9, 1.44, 0, 1.4);
  return k;
}
function a13Turret() {
  const k = new Kit(CAUNTER);
  k.loft(FACETS, [
    [0, 0.76],
    [0.32, 0.98],
    [0.78, 0.68],
  ]);
  k.box(0.5, 0.2, 0.5, -0.3, 0.86, 0.12, 0.92);
  twoPounder(k, 0.86, 0.36, 1.6);
  return k;
}
function a10() {
  const k = new Kit(CAUNTER);
  for (const s of both) {
    const z = s * 1.02;
    k.track(
      [
        [2.3, 0.68, 0.3],
        [-2.3, 0.62, 0.32],
        [1.55, 0.36, 0.3],
        [-1.6, 0.36, 0.3],
        [0, 1.02, 0.07],
      ],
      z,
      0.28,
    );
    for (const x of [1.55, -1.62]) k.wheel(x, 0.37, z, 0.3, 0.24, s, 0.24);
    for (const x of [0.92, 0.38, -0.42, -0.98]) k.wheel(x, 0.3, z, 0.24, 0.24, s, 0.24);
    k.wheel(2.3, 0.68, z, 0.27, 0.2, s, 0.12).wheel(-2.3, 0.62, z, 0.29, 0.2, s, 0.1);
    k.side(
      [
        [1.5, 0.42],
        [0.4, 0.42],
        [0.9, 0.78],
      ],
      z - 0.06,
      z + 0.06,
      0.85,
    );
    k.side(
      [
        [-1.6, 0.42],
        [-0.4, 0.42],
        [-1, 0.78],
      ],
      z - 0.06,
      z + 0.06,
      0.85,
    );
  }
  shelf(k, -2.6, 2.72, 1.12, 0.85, 1.27);
  k.hull([
    [2.5, 0.8, 0.86],
    [2.25, 0.4, 0.86],
    [-2.3, 0.4, 0.86],
    [-2.65, 0.8, 0.86],
    [-2.5, 1.24, 0.86],
    [1.5, 1.24, 0.86],
    [2.4, 1.02, 0.86],
  ]);
  k.hull([
    [1.42, 1.14, 1.12],
    [1.36, 1.7, 1.08],
    [-0.8, 1.7, 1.0],
    [-0.9, 1.14, 1.12],
  ]);
  k.hull([
    [-0.8, 1.14, 0.9],
    [-0.8, 1.52, 0.8],
    [-2.3, 1.44, 0.78],
    [-2.6, 1.14, 0.86],
  ]);
  k.box(0.3, 0.5, 0.44, 1.5, 1.42, 0.3).ball(1.42, 1.44, -0.5, 0.17);
  k.rod([1.5, 1.44, -0.5], [1.86, 1.44, -0.5], 0.05, 0.05, 5, STEEL);
  k.box(0.04, 0.12, 0.3, 1.67, 1.54, 0.3, GLASS);
  stowage(k, -1.7, 1.48, 0, 1.5);
  return k;
}
function a10Turret() {
  const k = new Kit(CAUNTER);
  k.loft(
    mirror([
      [0.9, 0.52],
      [0.45, 0.82],
      [-0.6, 0.84],
      [-0.98, 0.58],
    ]),
    [
      [0, 1],
      [0.68, 0.78],
    ],
  );
  k.loft(
    circle(0.32, 8),
    [
      [0.66, 1],
      [0.86, 0.95],
    ],
    0.9,
    [-0.32, 0.1],
  );
  twoPounder(k, 0.86, 0.36, 1.6);
  return k;
}
function crusader() {
  const k = new Kit(CAUNTER);
  christie(k, [1.92, 0.98, 0.04, -0.9, -1.84], 0.4, 1.2, 2.68, -2.6);
  k.hull([
    [2.85, 0.78, 0.92],
    [2.5, 0.42, 0.96],
    [-2.5, 0.42, 1.02],
    [-2.9, 0.8, 1.02],
    [-2.75, 1.14, 1.02],
    [1.6, 1.16, 1.0],
    [2.6, 0.98, 0.94],
  ]);
  for (const s of both)
    k.side(
      [
        [3.0, 0.78],
        [2.7, 1.02],
        [1.7, 1.06],
        [-2.6, 1.06],
        [-3.0, 0.86],
        [-3.0, 0.92],
        [-2.6, 1.12],
        [1.72, 1.13],
        [2.74, 1.08],
        [3.04, 0.82],
      ],
      s * 1.2 - 0.18,
      s * 1.2 + 0.18,
    );
  k.hull([
    [1.2, 1.1, 1.05],
    [1.02, 1.38, 0.98],
    [-0.9, 1.38, 0.98],
    [-2.5, 1.32, 0.94],
    [-2.85, 1.1, 1.0],
  ]);
  // The driver's box, and the little machine-gun turret beside it.
  k.hull(
    [
      [1.75, 1.08, 0.3],
      [1.68, 1.5, 0.28],
      [0.95, 1.52, 0.28],
      [0.95, 1.08, 0.3],
    ],
    1,
    0.36,
  );
  k.box(0.04, 0.14, 0.3, 1.74, 1.38, 0.36, GLASS);
  k.loft(
    circle(0.36, 8),
    [
      [1.1, 1],
      [1.46, 0.8],
    ],
    1,
    [1.4, -0.5],
  );
  k.rod([1.62, 1.34, -0.5], [2.02, 1.34, -0.5], 0.045, 0.045, 5, STEEL);
  for (const x of [-1.4, -2]) k.box(0.46, 0.05, 1.3, x, 1.38, 0, 0.75);
  k.rod([-3.05, 1.12, -0.62], [-3.05, 1.12, 0.62], 0.24, 0.24, 8, 0.86, true);
  k.box(0.8, 0.22, 0.3, -1.4, 1.22, 1.2, "#6e6a4a").box(0.8, 0.22, 0.3, 0.1, 1.22, -1.2, 0.85);
  return k;
}
function crusaderTurret() {
  const k = new Kit(CAUNTER);
  k.loft(
    mirror([
      [1.05, 0.42],
      [0.35, 1.08],
      [-0.5, 1.08],
      [-1.32, 0.42],
    ]),
    [
      [0, 0.74],
      [0.24, 1],
      [0.68, 0.62],
    ],
  );
  k.box(0.62, 0.07, 0.66, -0.3, 0.7, 0, 0.88);
  twoPounder(k, 0.88, 0.32, 1.65);
  return k;
}
function matilda() {
  const k = new Kit(CAUNTER);
  for (const s of both) {
    const z = s * 1.06;
    k.track(
      [
        [2.3, 0.78, 0.36],
        [-2.3, 0.68, 0.34],
        [1.7, 0.24, 0.18],
        [-1.7, 0.24, 0.18],
      ],
      z,
      0.36,
    );
    k.wheel(2.3, 0.78, z, 0.33, 0.3, s, 0.1);
    // The armoured skirt with its five mud chutes.
    k.side(
      [
        [2.02, 0.6],
        [1.75, 0.26],
        [-1.95, 0.26],
        [-2.42, 0.62],
        [-2.5, 1.0],
        [-2.2, 1.24],
        [1.9, 1.24],
        [2.12, 1.05],
      ],
      s > 0 ? 1.22 : -1.31,
      s > 0 ? 1.31 : -1.22,
    );
    for (let i = 0; i < 5; i++) k.box(0.52, 0.2, 0.05, 1.3 - i * 0.68, 0.94, s * 1.3, TRACK);
    for (const x of [1.4, 0.5, -0.4, -1.3]) k.box(0.04, 0.34, 0.04, x - 0.1, 0.48, s * 1.31, 0.7);
  }
  // A cast nose, rounded in both directions.
  k.hull([
    [2.62, 0.72, 0.42],
    [2.52, 0.5, 0.5],
    [1.8, 0.34, 0.86],
    [-2.3, 0.34, 0.86],
    [-2.72, 0.8, 0.86],
    [-2.5, 1.28, 0.9],
    [1.3, 1.3, 0.88],
    [2.0, 1.12, 0.66],
    [2.52, 0.92, 0.48],
  ]);
  k.hull([
    [1.45, 1.22, 0.7],
    [1.05, 1.6, 0.66],
    [-0.75, 1.62, 1.0],
    [-0.75, 1.22, 1.2],
  ]);
  k.hull([
    [-0.75, 1.22, 1.18],
    [-0.75, 1.5, 0.98],
    [-2.2, 1.44, 0.92],
    [-2.6, 1.22, 1.0],
  ]);
  k.box(0.05, 0.16, 0.36, 1.33, 1.42, 0, GLASS);
  for (const x of [-1.2, -1.75]) k.box(0.36, 0.05, 1.4, x, 1.53, 0, 0.75);
  k.rod([-2.75, 1.38, -0.6], [-2.75, 1.38, 0.6], 0.24, 0.24, 8, 0.86, true);
  for (const s of both) k.box(0.55, 0.24, 0.34, 1.5, 1.34, s * 1.05, 0.9);
  return k;
}
function matildaTurret() {
  const k = new Kit(CAUNTER);
  k.loft(
    mirror([
      [0.92, 0.32],
      [0.68, 0.64],
      [0.2, 0.8],
      [-0.45, 0.8],
      [-0.95, 0.52],
    ]),
    [
      [0, 1],
      [0.5, 0.95],
      [0.68, 0.84],
    ],
  );
  k.loft(
    circle(0.32, 9),
    [
      [0.62, 1],
      [0.98, 0.94],
    ],
    0.95,
    [-0.25, -0.36],
  );
  k.box(0.4, 0.05, 0.4, -0.25, 1.0, -0.36, 0.8).box(0.3, 0.34, 0.5, -1.02, 0.36, 0.25, CANVAS);
  twoPounder(k, 0.9, 0.34, 1.4);
  return k;
}

export const TANKS = {
  panzer3: panzer3(),
  panzer3Turret: panzer3Turret(),
  panzer4: panzer4(),
  panzer4Turret: panzer4Turret(),
  panzer4Long: panzer4(),
  panzer4LongTurret: panzer4Turret(3.5),
  panzer4Late: panzer4(true),
  panzer4LateTurret: panzer4Turret(3.85, true),
  m13: m13(),
  m13Turret: m13Turret(),
  a13: a13(),
  a13Turret: a13Turret(),
  a10: a10(),
  a10Turret: a10Turret(),
  crusader: crusader(),
  crusaderTurret: crusaderTurret(),
  matilda: matilda(),
  matildaTurret: matildaTurret(),
};
export const TANK_MOUNTS: Record<string, Mount> = {
  panzer3: { x: 0.2, y: 1.66, muzzle: 2.85, rise: 0.31 },
  panzer4: { x: 0.25, y: 1.72, muzzle: 2.3, rise: 0.31 },
  panzer4Long: { x: 0.25, y: 1.72, muzzle: 3.5, rise: 0.31 },
  panzer4Late: { x: 0.25, y: 1.72, muzzle: 3.85, rise: 0.31 },
  m13: { x: 0.25, y: 1.7, muzzle: 2.1, rise: 0.31 },
  a13: { x: 0.1, y: 1.6, muzzle: 2.46, rise: 0.36 },
  a10: { x: 0.2, y: 1.7, muzzle: 2.46, rise: 0.36 },
  crusader: { x: -0.1, y: 1.38, muzzle: 2.53, rise: 0.32 },
  matilda: { x: 0.2, y: 1.6, muzzle: 2.3, rise: 0.34 },
};
