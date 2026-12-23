// Tanks that came to the desert after the spring of 1941. Sizes are the real ones: Valentine II 5.41 x 2.63 x 2.27 m,
// Stuart I 4.53 x 2.24 x 2.64, Grant I 5.64 x 2.72 x 3.02, Sherman II 5.84 x 2.62 x 2.74.
import { CANVAS, type Mount, shelf, stowage, twoPounder } from "./tanks.ts";
import { DUSTED, GLASS, Kit, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";

/** American running gear: pairs of wheels on bogies, a sprocket in front and an idler behind. */
function bogies(k: Kit, at: number[], z: number, wide: number, front: number, back: number, low: boolean) {
  for (const s of both) {
    const y = low ? 0.42 : 0.66;
    k.track(
      [
        [front, 0.8, 0.32],
        [back, y, low ? 0.4 : 0.28],
        [at[0] + 0.3, 0.27, 0.21],
        [at[at.length - 1] - 0.3, 0.27, 0.21],
        [0, 1.0, 0.07],
      ],
      s * z,
      wide,
    );
    for (const x of at) {
      for (const d of [-0.33, 0.33]) k.wheel(x + d, 0.29, s * z, 0.25, wide * 0.72, s, 0.18);
      k.side(
        [
          [x - 0.42, 0.34],
          [x + 0.42, 0.34],
          [x + 0.2, 0.8],
          [x - 0.2, 0.8],
        ],
        s * z - wide * 0.28,
        s * z + wide * 0.28,
        0.82,
      );
      k.wheel(x, 0.92, s * z, 0.09, wide * 0.6, s);
    }
    k.wheel(front, 0.8, s * z, 0.31, wide * 0.7, s, 0.1).wheel(
      back,
      y,
      s * z,
      low ? 0.38 : 0.26,
      wide * 0.6,
      s,
      0.14,
    );
  }
}

function valentine() {
  const k = new Kit(DUSTED);
  for (const s of both) {
    const z = s * 1.08;
    k.track(
      [
        [2.2, 0.66, 0.3],
        [-2.3, 0.66, 0.3],
        [1.6, 0.31, 0.24],
        [-1.7, 0.31, 0.24],
        [0, 0.98, 0.07],
      ],
      z,
      0.36,
    );
    // One large wheel and two small ones, twice.
    for (const [x, r] of [
      [1.55, 0.31],
      [0.95, 0.24],
      [0.4, 0.24],
      [-0.4, 0.24],
      [-0.95, 0.24],
      [-1.6, 0.31],
    ])
      k.wheel(x, r + 0.05, z, r, 0.28, s, 0.2);
    k.wheel(2.2, 0.66, z, 0.28, 0.24, s, 0.12).wheel(-2.3, 0.66, z, 0.28, 0.24, s, 0.12);
  }
  shelf(k, -2.65, 2.6, 1.06, 0.84, 1.3);
  k.hull([
    [2.5, 0.78, 0.86],
    [2.2, 0.42, 0.86],
    [-2.3, 0.42, 0.86],
    [-2.65, 0.8, 0.86],
    [-2.55, 1.12, 0.86],
    [1.4, 1.2, 0.86],
    [2.3, 1.0, 0.86],
  ]);
  k.hull([
    [1.35, 1.1, 0.82],
    [1.15, 1.52, 0.78],
    [-0.7, 1.52, 0.9],
    [-0.8, 1.1, 0.95],
  ]);
  k.hull([
    [-0.75, 1.1, 0.84],
    [-0.75, 1.42, 0.74],
    [-2.2, 1.22, 0.72],
    [-2.6, 1.08, 0.8],
  ]);
  k.box(0.04, 0.13, 0.34, 1.27, 1.38, 0, GLASS).box(0.8, 0.2, 0.26, 0.6, 1.2, 1.1, "#6e6a4a");
  stowage(k, -1.7, 1.32, 0, 1.3);
  return k;
}
function valentineTurret() {
  const k = new Kit(DUSTED);
  k.loft(
    mirror([
      [0.82, 0.4],
      [0.42, 0.74],
      [-0.5, 0.74],
      [-0.98, 0.46],
    ]),
    [
      [0, 0.94],
      [0.3, 1],
      [0.62, 0.86],
    ],
  );
  k.box(0.5, 0.06, 0.56, -0.25, 0.65, 0, 0.85).box(0.26, 0.28, 0.5, -1.04, 0.34, 0, CANVAS);
  twoPounder(k, 0.8, 0.34, 1.42);
  return k;
}

function stuart() {
  const k = new Kit(DUSTED);
  bogies(k, [0.95, -0.35], 0.93, 0.3, 1.85, -1.6, true);
  // The nose is flat and leans back, the driver's plate stands almost upright.
  k.hull([
    [2.05, 0.6, 0.76],
    [1.8, 0.4, 0.76],
    [-1.95, 0.42, 0.76],
    [-2.2, 0.9, 0.76],
    [-2.1, 1.1, 0.76],
    [1.15, 1.2, 0.76],
    [2.05, 0.92, 0.76],
  ]);
  k.hull([
    [1.05, 1.08, 1.0],
    [0.9, 1.64, 0.94],
    [-0.75, 1.64, 0.94],
    [-0.85, 1.08, 1.0],
  ]);
  k.hull([
    [-0.8, 1.08, 0.98],
    [-0.8, 1.52, 0.9],
    [-2.05, 1.46, 0.86],
    [-2.2, 1.08, 0.92],
  ]);
  shelf(k, -2.2, 2.1, 1.05, 0.76, 1.08);
  k.box(0.05, 0.2, 0.5, 1.0, 1.42, -0.42, GLASS).ball(1.0, 1.36, 0.5, 0.13);
  k.rod([1.05, 1.36, 0.5], [1.4, 1.36, 0.5], 0.035, 0.035, 5, STEEL);
  for (const s of both) k.wheel(-1.35, 1.62, s * 0.62, 0.17, 0.2, s, 0.1);
  stowage(k, -1.9, 1.5, 0, 1.0);
  return k;
}
function stuartTurret() {
  const k = new Kit(DUSTED);
  k.loft(circle(0.68, 7), [
    [0, 1],
    [0.62, 0.95],
  ]);
  k.loft(
    circle(0.28, 8),
    [
      [0.6, 1],
      [0.92, 0.95],
    ],
    0.92,
    [-0.2, -0.28],
  );
  k.box(0.2, 0.36, 0.44, 0.7, 0.34, 0, 0.9);
  k.rod([-0.3, 0.86, 0.4], [0.35, 0.92, 0.4], 0.04, 0.03, 5, STEEL);
  k.slides = true;
  k.rod([0.78, 0.34, 0], [1.8, 0.34, 0], 0.06, 0.048, 7, 0.75);
  return k;
}

/** The Czech tank of half the German armour before Smolensk: four large wheels on leaf springs, and rivets everywhere. */
function panzer38() {
  const k = new Kit(DUSTED);
  for (const s of both) {
    const z = s * 0.92;
    k.track(
      [
        [1.95, 0.72, 0.32],
        [-1.95, 0.62, 0.28],
        [1.2, 0.4, 0.36],
        [-1.3, 0.4, 0.36],
        [0, 0.98, 0.08],
      ],
      z,
      0.3,
    );
    for (const x of [1.22, 0.4, -0.45, -1.27]) k.wheel(x, 0.42, z, 0.375, 0.2, s, 0.16);
    k.wheel(1.95, 0.72, z, 0.3, 0.2, s, 0.1).wheel(-1.95, 0.62, z, 0.27, 0.2, s, 0.12);
    for (const x of [0.7, -0.4]) k.wheel(x, 0.96, z, 0.1, 0.16, s, 0.3);
  }
  k.hull([
    [2.2, 0.8, 0.74],
    [2.0, 0.42, 0.74],
    [-2.0, 0.42, 0.74],
    [-2.3, 0.8, 0.74],
    [-2.25, 1.1, 0.74],
    [1.1, 1.16, 0.74],
    [2.1, 0.98, 0.74],
  ]);
  shelf(k, -2.25, 2.2, 1.08, 0.74, 1.07);
  k.hull([
    [1.1, 1.1, 0.95],
    [1.05, 1.52, 0.92],
    [-0.7, 1.52, 0.92],
    [-0.85, 1.42, 0.8],
    [-2.0, 1.36, 0.72],
    [-2.25, 1.08, 0.74],
  ]);
  k.box(0.05, 0.12, 0.32, 1.09, 1.38, 0.35, GLASS).ball(1.08, 1.34, -0.42, 0.14);
  k.rod([1.12, 1.34, -0.42], [1.45, 1.34, -0.42], 0.035, 0.035, 5, STEEL);
  k.box(0.7, 0.05, 1.0, -1.45, 1.42, 0, 0.75);
  k.rod([-2.3, 0.98, -0.45], [-2.3, 0.98, 0.45], 0.13, 0.13, 7, "#5b4a3c", true);
  k.box(0.7, 0.2, 0.24, -0.3, 1.2, 1.0, 0.86).box(0.4, 0.3, 0.8, -1.95, 1.5, 0, "#6e6a4a");
  return k;
}
function panzer38Turret() {
  const k = new Kit(DUSTED);
  k.loft(
    mirror([
      [0.72, 0.5],
      [0.2, 0.72],
      [-0.45, 0.68],
      [-0.9, 0.4],
    ]),
    [
      [0, 1],
      [0.52, 0.9],
    ],
  );
  k.loft(
    circle(0.27, 9),
    [
      [0.52, 1],
      [0.74, 0.94],
    ],
    0.92,
    [-0.2, -0.28],
  );
  k.box(0.14, 0.3, 0.4, 0.74, 0.27, 0, 0.9).ball(0.72, 0.28, 0.32, 0.11);
  k.rod([0.76, 0.28, 0.32], [1.1, 0.28, 0.32], 0.035, 0.035, 5, STEEL);
  k.slides = true;
  k.rod([0.78, 0.29, 0], [2.0, 0.29, 0], 0.06, 0.042, 7, 0.75);
  return k;
}

function american(k: Kit) {
  bogies(k, [1.42, 0, -1.42], 1.1, 0.4, 2.42, -2.35, false);
  k.hull([
    [2.5, 0.66, 0.86],
    [2.3, 0.44, 0.86],
    [-2.4, 0.44, 0.86],
    [-2.75, 0.95, 0.86],
    [-2.7, 1.25, 0.86],
    [1.9, 1.25, 0.86],
    [2.66, 0.95, 0.86],
  ]);
  // The round cast nose over the gearbox.
  k.rod([2.36, 0.86, -0.86], [2.36, 0.86, 0.86], 0.38, 0.38, 10, 0.96, true);
}
function grant() {
  const k = new Kit(DUSTED);
  american(k);
  k.hull([
    [1.95, 1.18, 1.3],
    [1.2, 1.95, 1.16],
    [-0.9, 1.98, 1.16],
    [-1.1, 1.18, 1.3],
  ]);
  k.hull([
    [-1.0, 1.18, 1.28],
    [-1.0, 1.72, 1.14],
    [-2.6, 1.6, 1.08],
    [-2.8, 1.18, 1.2],
  ]);
  // The big gun sits low on the right, and cannot turn far.
  k.loft(
    circle(0.46, 10),
    [
      [1.18, 1],
      [1.86, 0.92],
    ],
    0.95,
    [1.38, 0.82],
  );
  k.rod([1.7, 1.52, 0.82], [2.1, 1.52, 0.82], 0.15, 0.12, 8, 0.85).rod(
    [2.1, 1.52, 0.82],
    [3.0, 1.52, 0.82],
    0.085,
    0.075,
    8,
    0.75,
  );
  k.box(0.05, 0.16, 0.4, 1.6, 1.62, -0.3, GLASS);
  for (const s of both) k.box(0.62, 0.62, 0.04, 0.1, 1.56, s * 1.24, 0.82);
  k.box(1.1, 0.22, 0.3, -1.8, 1.7, 0.86, "#6e6a4a");
  stowage(k, -2.3, 1.62, 0, 1.6);
  return k;
}
function grantTurret() {
  const k = new Kit(DUSTED);
  k.loft(
    mirror([
      [0.78, 0.34],
      [0.4, 0.66],
      [-0.6, 0.64],
      [-1.15, 0.4],
    ]),
    [
      [0, 0.96],
      [0.32, 1],
      [0.62, 0.82],
    ],
  );
  k.box(0.5, 0.07, 0.6, -0.3, 0.66, 0, 0.86).box(0.24, 0.32, 0.4, 0.78, 0.34, 0, 0.9);
  k.slides = true;
  k.rod([0.85, 0.34, 0], [1.95, 0.34, 0], 0.065, 0.05, 7, 0.75);
  return k;
}
export function shermanHull(pattern: number) {
  const k = new Kit(pattern);
  american(k);
  // One casting, round at every corner.
  k.hull([
    [2.55, 1.05, 1.02],
    [1.35, 1.78, 0.98],
    [0.9, 1.9, 1.02],
    [-1.3, 1.86, 1.04],
    [-2.6, 1.62, 0.98],
    [-2.85, 1.15, 1.02],
  ]);
  for (const s of both)
    k.side(
      [
        [2.05, 1.16],
        [1.3, 1.62],
        [-2.3, 1.56],
        [-2.8, 1.2],
        [-2.8, 1.12],
        [2.05, 1.1],
      ],
      s > 0 ? 0.98 : -1.3,
      s > 0 ? 1.3 : -0.98,
      0.97,
    );
  for (const s of both)
    k.box(0.42, 0.24, 0.42, 1.36, 1.72, s * 0.5, 0.95).box(0.05, 0.1, 0.26, 1.58, 1.76, s * 0.5, GLASS);
  k.ball(1.82, 1.42, 0.66, 0.15).rod([1.9, 1.42, 0.66], [2.2, 1.4, 0.66], 0.035, 0.035, 5, STEEL);
  for (const x of [-1.6, -2.1]) k.box(0.4, 0.05, 1.3, x, 1.8, 0, 0.76);
  stowage(k, -2.35, 1.7, 0, 1.7);
  return k;
}
function shermanTurret() {
  const k = new Kit(DUSTED);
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
  ).loft(circle(0.24, 8), [[0.93, 1]], RUBBER, [-0.15, 0.3]);
  k.rod([-0.45, 1.02, 0.3], [0.65, 1.1, 0.3], 0.045, 0.035, 5, STEEL);
  k.slides = true;
  k.rod([1.15, 0.36, 0], [1.5, 0.36, 0], 0.13, 0.11, 8, 0.86).rod(
    [1.5, 0.36, 0],
    [3.05, 0.36, 0],
    0.085,
    0.072,
    8,
    0.75,
  );
  return k;
}

export const LATER = {
  valentine: valentine(),
  valentineTurret: valentineTurret(),
  stuart: stuart(),
  stuartTurret: stuartTurret(),
  panzer38: panzer38(),
  panzer38Turret: panzer38Turret(),
  grant: grant(),
  grantTurret: grantTurret(),
  sherman: shermanHull(DUSTED),
  shermanTurret: shermanTurret(),
};
export const LATER_MOUNTS: Record<string, Mount> = {
  valentine: { x: 0.25, y: 1.52, muzzle: 2.22, rise: 0.34 },
  stuart: { x: 0.1, y: 1.64, muzzle: 1.8, rise: 0.34 },
  panzer38: { x: 0.3, y: 1.52, muzzle: 2.0, rise: 0.29 },
  grant: { x: 0.1, y: 1.96, muzzle: 1.95, rise: 0.34 },
  sherman: { x: 0.25, y: 1.88, muzzle: 3.05, rise: 0.36 },
};
