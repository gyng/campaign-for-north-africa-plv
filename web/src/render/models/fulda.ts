// Hesse in 1985. Real sizes, each after the English and the German Wikipedia: Leopard 2 9.67 m with its gun x 3.7 x 2.79; Leopard 1
// 9.54 x 3.37 x 2.62; Marder 6.79 x 3.24 x 2.98; M60 hull 6.95 and 9.31 with its gun x 3.63 x 3.21; T-80B 9.9 x 3.4 x 2.2; T-64
// 9.23 x 3.42 x 2.17; BMP-2 6.74 x 3.15 x 2.45; BTR-70 7.54 x 2.8 x 2.32; 2S3 8.4 x 3.25 x 3.05; BM-21 7.35 x 2.4 x 3.09. Mi-24 17.5
// long under a rotor of 17.3, Mi-8 18.4 and 21.3, AH-1 13.6 and 13.4; Su-25 15.5 long and 14.4 span.
import { fin, gun, hatch, legs, runs, skirts, tailRotor } from "./gulf.ts";
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { type Badge, onSides, onWings, panel, redStar } from "./planes.ts";
import { type Mount, stowage } from "./tanks.ts";
import { phantom } from "./vietnam.ts";
import { axle } from "./wheels.ts";

type Edge = Parameters<typeof panel>[1];
type Spot = [x: number, y: number];
const [OLIVE, LEAF, DARK, SAND, LAMP] = ["#4d5340", "#55624a", "#3c4238", "#8d8262", "#d8d2b8"];

/** The iron cross of the West German air force: black with a white edge on its long sides. */
const cross = (r: number, x: number, y: number): Badge =>
  (
    [
      [r, r * 0.42, "#e8e6de"],
      [r * 0.42, r, "#e8e6de"],
      [r, r * 0.27, "#1f1f1d"],
      [r * 0.27, r, "#1f1f1d"],
    ] as const
  ).map(([w, h, coat]): Badge[number] => [
    [
      [x - w, y - h],
      [x + w, y - h],
      [x + w, y + h],
      [x - w, y + h],
    ],
    coat,
  ]);

/** The hull of a western tank: a sloping bow, boxes along the tracks, and a grille at the back. */
function western(k: Kit, long: number, half: number, deck: number, bow: number) {
  const back = long - bow;
  k.hull([
    [bow, 1.0, 1.08],
    [bow - 0.6, 0.5, 1.08],
    [-back + 0.5, 0.5, 1.08],
    [-back, 0.95, 1.08],
    [-back + 0.05, deck, 1.08],
    [bow - 2.1, deck - 0.02, 1.08],
  ]);
  for (const s of both) {
    k.side(
      [
        [bow - 0.25, 1.06],
        [bow - 2.0, deck - 0.03],
        [-back + 0.05, deck - 0.02],
        [-back + 0.05, 1.05],
      ],
      s > 0 ? 1.0 : -half,
      s > 0 ? half : -1.0,
      0.97,
    );
    k.box(0.1, 0.15, 0.24, bow - 0.5, 1.15, s * (half - 0.55), LAMP);
  }
  k.box(0.06, 0.3, 1.9, -back - 0.02, 1.2, 0, "#3a3733").box(1.5, 0.05, 1.8, -back + 1.2, deck, 0, 0.8);
}
function leopard2() {
  const k = new Kit(PLAIN);
  runs(k, [2.75, 1.95, 1.15, 0.3, -0.5, -1.35, -2.2], 0.35, 1.5, 0.62, [
    [3.35, 0.76],
    [-3.2, 0.78],
  ]);
  western(k, 7.7, 1.85, 1.58, 3.95);
  // Thick skirts in front, and rubber behind them.
  skirts(k, 1.3, 3.5, 0.62, 1.2, 1.85, 3);
  skirts(k, -3.3, 1.3, 0.72, 1.16, 1.82, 5);
  for (const s of both) k.rod([-2.6, 1.59, s * 0.72], [-2.6, 1.64, s * 0.72], 0.5, 0.48, 12, 0.74);
  return k;
}
/** Walls that stand straight up, before the wedge of later years. */
function leopard2Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.45, 0.95],
      [1.0, 1.42],
      [-2.0, 1.42],
      [-2.55, 1.18],
    ]),
    [
      [0, 1],
      [0.62, 1],
      [0.76, 0.94],
    ],
  );
  k.box(0.7, 0.42, 0.72, 1.45, 0.36, 0, 0.9);
  // The gunner looks through a slot in the front, and the commander through a drum on the roof.
  k.box(0.5, 0.2, 0.4, 1.16, 0.68, 0.62, "#33352f").rod(
    [0.0, 0.74, 0.3],
    [0.0, 1.05, 0.3],
    0.14,
    0.14,
    8,
    0.85,
    true,
  );
  hatch(k, -0.5, 0.74, 0.62, 0.36, false);
  hatch(k, -0.5, 0.74, -0.55, 0.34);
  for (const s of both)
    for (let i = 0; i < 4; i++)
      k.rod([-0.6 - i * 0.24, 0.42, s * 1.42], [-0.5 - i * 0.24, 0.6, s * 1.62], 0.06, 0.06, 5, 0.7, true);
  k.box(0.3, 0.4, 2.0, -2.7, 0.36, 0, 0.84);
  gun(k, 1.5, 0.36, 5.72, 0.115, 3.9);
  return k;
}
function leopard1() {
  const k = new Kit(PLAIN);
  runs(k, [2.45, 1.7, 0.95, 0.15, -0.65, -1.45, -2.2], 0.33, 1.36, 0.55, [
    [3.05, 0.72],
    [-2.95, 0.74],
  ]);
  western(k, 7.0, 1.68, 1.46, 3.55);
  skirts(k, -3.0, 2.9, 0.74, 1.1, 1.66, 7);
  for (const s of both)
    for (let i = 0; i < 5; i++) k.box(0.05, 0.2, 0.05, -1.6 - i * 0.3, 1.36, s * 1.69, 0.62);
  return k;
}
/** Cast and round, with a wedge over the gun, and later with plates of rubber and steel screwed on. */
function leopard1Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.35, 0.5],
      [0.7, 1.12],
      [-0.8, 1.2],
      [-1.85, 0.92],
    ]),
    [
      [0, 0.94],
      [0.3, 1.02],
      [0.62, 0.84],
      [0.76, 0.66],
    ],
  );
  k.hull(
    [
      [1.75, 0.2, 0.3],
      [1.75, 0.5, 0.3],
      [1.1, 0.66, 0.44],
      [1.1, 0.14, 0.44],
    ],
    0.9,
  );
  hatch(k, -0.3, 0.7, 0.46, 0.33, false);
  hatch(k, -0.3, 0.7, -0.48, 0.33);
  k.box(0.34, 0.2, 0.26, 0.4, 0.78, 0.42, 0.86).box(0.04, 0.13, 0.2, 0.58, 0.8, 0.42, GLASS);
  k.box(0.6, 0.36, 1.5, -1.85, 0.36, 0, "#6d6a4e");
  stowage(k, -1.9, 0.54, 0, 1.2);
  gun(k, 1.6, 0.36, 5.9, 0.09, 3.6);
  return k;
}
/** The turret of an M60 has a long narrow nose. Its hull is a boat with a high deck. */
function m60() {
  const k = new Kit(PLAIN);
  runs(k, [2.3, 1.5, 0.7, -0.1, -0.95, -1.8], 0.36, 1.46, 0.62, [
    [2.95, 0.84],
    [-2.85, 0.86],
  ]);
  k.hull([
    [3.45, 1.12, 0.96],
    [2.8, 0.46, 0.8],
    [-2.8, 0.46, 0.8],
    [-3.4, 1.0, 1.0],
    [-3.35, 1.72, 1.0],
    [0.6, 1.72, 1.06],
    [2.3, 1.62, 1.04],
  ]);
  for (const s of both) {
    k.box(6.3, 0.07, 0.72, -0.1, 1.26, s * 1.45, 0.92);
    for (const x of [1.4, 0.0, -1.5]) k.box(1.1, 0.28, 0.5, x, 1.42, s * 1.45, 0.95);
    k.rod([2.95, 1.42, s * 0.8], [3.08, 1.42, s * 0.8], 0.12, 0.13, 7, LAMP, true);
  }
  k.box(1.6, 0.06, 1.7, -2.4, 1.75, 0, 0.78);
  return k;
}
function m60Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.7, 0.42],
      [0.7, 1.06],
      [-0.8, 1.2],
      [-2.1, 0.75],
    ]),
    [
      [0, 0.94],
      [0.32, 1.02],
      [0.72, 0.8],
      [0.86, 0.6],
    ],
  );
  // The commander sat in a small turret of his own.
  k.loft(
    circle(0.46, 10),
    [
      [0.82, 1],
      [1.16, 0.92],
      [1.26, 0.7],
    ],
    0.9,
    [-0.35, 0.42],
  );
  k.rod([0.0, 1.06, 0.42], [0.95, 1.08, 0.42], 0.05, 0.04, 6, STEEL, true);
  hatch(k, -0.3, 0.8, -0.5, 0.32, false);
  k.box(0.5, 0.3, 1.5, -2.15, 0.44, 0, "#6d6a4e");
  stowage(k, -2.2, 0.6, 0, 1.1);
  k.box(0.5, 0.42, 0.7, 1.7, 0.42, 0, 0.88);
  gun(k, 1.7, 0.42, 5.7, 0.09, 4.0);
  return k;
}
/** The carrier of the Panzergrenadiers, with a small gun that stands clear above a flat turret, and a Milan beside it. */
function marder() {
  const k = new Kit(PLAIN);
  runs(k, [2.0, 1.25, 0.5, -0.25, -1.0, -1.75], 0.31, 1.36, 0.45, [
    [2.7, 0.76],
    [-2.6, 0.66],
  ]);
  k.hull([
    [3.35, 0.98, 1.1],
    [2.7, 0.46, 1.1],
    [-3.05, 0.46, 1.1],
    [-3.35, 1.0, 1.1],
    [-3.0, 1.9, 1.0],
    [0.7, 1.9, 1.0],
    [1.9, 1.6, 1.1],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.0, 1.04],
        [1.8, 1.54],
        [0.7, 1.84],
        [-2.95, 1.84],
        [-3.25, 1.04],
      ],
      s > 0 ? 1.0 : -1.6,
      s > 0 ? 1.6 : -1.0,
      0.96,
    );
    for (const x of [-1.0, -1.9]) k.rod([x, 1.55, s * 1.58], [x, 1.55, s * 1.68], 0.13, 0.12, 8, 0.72, true);
  }
  skirts(k, -2.9, 2.7, 0.66, 1.06, 1.62, 6);
  k.rod([-2.2, 1.9, 0], [-2.2, 2.08, 0], 0.26, 0.22, 8, 0.82);
  return k;
}
function marderTurret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.88, 10), [
    [0, 1],
    [0.26, 0.92],
    [0.36, 0.7],
  ]);
  hatch(k, -0.1, 0.34, 0.42, 0.28, false);
  k.box(0.7, 0.3, 0.3, 0.0, 0.62, 0, 0.84);
  k.slides = true;
  k.rod([0.3, 0.66, 0], [2.3, 0.68, 0], 0.055, 0.04, 6, STEEL, true);
  k.slides = false;
  k.rod([-0.5, 0.62, -0.62], [0.7, 0.62, -0.62], 0.1, 0.1, 7, SAND, true);
  return k;
}
/** Low and small, with six wheels of steel. The T-80 has bigger ones with rubber, and the T-64 the smallest of all. */
function low(at: number[], r: number, turbine: boolean) {
  const k = new Kit(PLAIN);
  runs(k, at, r, 1.38, 0.54, [
    [3.05, 0.72],
    [-2.85, 0.72],
  ]);
  k.hull([
    [3.5, 0.9, 1.05],
    [2.9, 0.42, 1.05],
    [-2.9, 0.42, 1.05],
    [-3.45, 0.88, 1.05],
    [-3.4, 1.28, 1.05],
    [1.75, 1.3, 1.05],
  ]);
  for (const s of both) {
    k.box(6.1, 0.24, 0.66, -0.2, 1.16, s * 1.38, 0.95);
    k.box(5.9, 0.36, 0.04, -0.1, 0.9, s * 1.7, "#3c3a34");
    k.rod([2.6, 1.18, s * 0.82], [2.76, 1.18, s * 0.82], 0.11, 0.12, 7, LAMP, true);
    k.rod([-3.55, 1.34, s * 0.14], [-3.55, 1.34, s * 1.0], 0.26, 0.26, 8, 0.8, true);
  }
  // The mouth of the turbine takes up the whole back.
  if (turbine) k.box(0.3, 0.36, 1.1, -3.5, 1.02, 0, "#2f2d29");
  else k.box(1.4, 0.05, 1.9, -2.2, 1.31, 0, 0.74);
  k.box(0.7, 0.04, 1.4, 2.5, 1.12, 0, 0.84);
  return k;
}
function lowTurret(smoke: number, pipe: boolean) {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.5, 0.42],
      [0.95, 1.02],
      [0, 1.24],
      [-0.95, 1.0],
      [-1.4, 0.45],
    ]),
    [
      [0, 0.95],
      [0.22, 1],
      [0.52, 0.8],
      [0.66, 0.5],
    ],
  );
  hatch(k, -0.35, 0.6, 0.5, 0.33);
  hatch(k, -0.25, 0.58, -0.48, 0.3, false);
  k.rod([1.2, 0.5, pipe ? 0.5 : -0.5], [1.42, 0.5, pipe ? 0.5 : -0.5], 0.17, 0.18, 9, "#4d2f2b", true);
  for (const s of both)
    for (let i = 0; i < smoke; i++) {
      const z = s * (0.72 + i * 0.13);
      k.rod([1.1 - i * 0.17, 0.4, z], [1.36 - i * 0.17, 0.5, z + s * 0.05], 0.05, 0.05, 5, 0.7, true);
    }
  // A tube behind the turret, to breathe through in a river.
  if (pipe) k.rod([-1.45, 0.42, -0.9], [-1.45, 0.42, 0.9], 0.16, 0.16, 8, 0.8, true);
  else k.box(0.44, 0.3, 1.2, -1.4, 0.32, 0, 0.84);
  gun(k, 1.3, 0.32, 6.3, 0.1, 4.0);
  return k;
}
/** Longer in the turret than the BMP-1, with a thin gun that could point at the sky. */
function bmp2() {
  const k = new Kit(PLAIN);
  runs(k, [1.85, 1.1, 0.35, -0.4, -1.15, -1.9], 0.32, 1.28, 0.32, [
    [2.55, 0.78],
    [-2.55, 0.68],
  ]);
  k.hull([
    [3.35, 1.05, 0.98],
    [2.45, 0.45, 0.98],
    [-2.9, 0.45, 0.98],
    [-3.3, 0.85, 0.98],
    [-3.2, 1.5, 0.94],
    [0.7, 1.5, 0.98],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.2, 1.04],
        [0.7, 1.46],
        [-3.1, 1.46],
        [-3.2, 0.92],
      ],
      s > 0 ? 0.9 : -1.56,
      s > 0 ? 1.56 : -0.9,
      0.95,
    );
    for (const x of [-1.2, -1.9]) k.box(0.18, 0.14, 0.05, x, 1.24, s * 1.57, 0.7);
    k.box(0.08, 0.8, 0.66, -3.3, 1.12, s * 0.4, 0.86);
  }
  for (let i = 0; i < 5; i++) k.box(0.06, 0.05, 1.6, 2.6 - i * 0.28, 1.17 + i * 0.05, 0, 0.8);
  return k;
}
function bmp2Turret() {
  const k = new Kit(PLAIN);
  k.loft(circle(1.05, 12), [
    [0, 1],
    [0.36, 0.72],
    [0.46, 0.6],
  ]);
  hatch(k, -0.12, 0.44, 0.36, 0.26, false);
  hatch(k, -0.12, 0.44, -0.36, 0.26, false);
  k.slides = true;
  k.rod([0.7, 0.3, 0], [3.0, 0.36, 0], 0.055, 0.04, 6, STEEL, true).box(0.24, 0.1, 0.1, 3.02, 0.36, 0, STEEL);
  k.slides = false;
  k.rod([-0.5, 0.74, 0], [0.75, 0.78, 0], 0.09, 0.09, 7, OLIVE, true);
  for (const s of both) k.rod([0.55, 0.32, s * 0.72], [0.74, 0.4, s * 0.8], 0.06, 0.06, 5, 0.7, true);
  return k;
}
/** A boat on eight wheels. */
function btr70() {
  const k = new Kit(PLAIN);
  for (const x of [2.4, 1.05, -0.55, -1.9]) axle(k, x, 0.54, 1.12);
  k.hull([
    [3.75, 1.1, 0.85],
    [3.1, 0.6, 0.95],
    [-3.3, 0.6, 0.95],
    [-3.75, 1.0, 0.95],
    [-3.7, 1.55, 0.95],
    [-1.9, 1.72, 0.9],
    [2.2, 1.72, 0.85],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.5, 1.12],
        [2.2, 1.66],
        [-1.9, 1.66],
        [-3.7, 1.5],
        [-3.7, 1.12],
      ],
      s > 0 ? 0.8 : -1.36,
      s > 0 ? 1.36 : -0.8,
      0.95,
    );
    k.box(0.04, 0.2, 0.42, 2.55, 1.6, s * 0.45, GLASS).box(0.5, 0.3, 0.04, 0.2, 1.05, s * 1.36, 0.78);
    k.rod([3.45, 1.24, s * 0.9], [3.55, 1.24, s * 0.9], 0.11, 0.12, 7, LAMP, true);
  }
  k.loft(
    circle(0.52, 9),
    [
      [1.7, 1],
      [2.05, 0.72],
      [2.12, 0.5],
    ],
    0.92,
    [0.75, 0],
  );
  k.slides = true;
  k.rod([1.1, 1.92, 0], [2.4, 1.96, 0], 0.05, 0.035, 6, STEEL, true);
  return k;
}
/** The Soviet answer to the M109. */
function akatsiya() {
  const k = new Kit(PLAIN);
  runs(k, [2.5, 1.55, 0.6, -0.5, -1.35, -2.2], 0.34, 1.32, 0.46, [
    [3.05, 0.76],
    [-3.0, 0.68],
  ]);
  k.hull([
    [3.8, 1.05, 1.1],
    [3.2, 0.46, 1.1],
    [-3.4, 0.46, 1.1],
    [-3.85, 0.9, 1.1],
    [-3.8, 1.55, 1.1],
    [1.7, 1.55, 1.1],
  ]);
  for (const s of both) k.box(6.6, 0.42, 0.5, -0.3, 1.2, s * 1.34, 0.95);
  k.slides = true;
  k.rod([0.1, 2.1, 0], [1.2, 2.32, 0], 0.22, 0.2, 8, 0.84);
  k.rod([1.2, 2.32, 0], [4.4, 3.0, 0], 0.13, 0.11, 8, 0.8, true);
  k.rod([2.7, 2.64, 0], [3.2, 2.75, 0], 0.19, 0.19, 8, 0.76, true);
  k.rod([4.3, 2.98, 0], [4.7, 3.07, 0], 0.17, 0.17, 7, 0.68, true);
  k.slides = false;
  k.loft(
    mirror([
      [0.7, 0.62],
      [0.1, 1.38],
      [-2.4, 1.45],
      [-2.8, 1.1],
    ]),
    [
      [1.5, 1],
      [2.4, 0.92],
      [2.62, 0.76],
    ],
  );
  hatch(k, -1.0, 2.58, -0.62, 0.4);
  return k;
}
/** Forty rockets on a lorry, gone in twenty seconds. */
function grad() {
  const k = new Kit(PLAIN);
  axle(k, 2.35, 0.6, 0.94);
  for (const x of [-1.3, -2.6]) axle(k, x, 0.6, 0.94);
  k.box(6.9, 0.2, 0.76, -0.15, 0.94, 0, RUBBER);
  k.hull([
    [3.3, 0.92, 0.5],
    [3.35, 1.45, 0.52],
    [1.75, 1.72, 0.66],
    [1.75, 0.92, 0.66],
  ]);
  k.box(0.05, 0.46, 0.8, 3.34, 1.2, 0, STEEL).box(0.16, 0.24, 1.9, 3.4, 0.92, 0, 0.82);
  k.hull([
    [1.8, 0.92, 1.0],
    [1.72, 1.72, 1.0],
    [1.5, 2.45, 0.92],
    [0.55, 2.48, 0.92],
    [0.5, 0.92, 1.0],
  ]);
  k.box(0.06, 0.44, 1.6, 1.64, 2.06, 0, GLASS).box(0.55, 0.42, 1.96, 1.1, 2.05, 0, GLASS);
  for (const s of both) k.box(2.5, 0.12, 0.6, -2.0, 1.32, s * 0.94, 0.8);
  k.rod([-2.2, 1.1, 0], [-2.2, 1.8, 0], 0.5, 0.42, 8, 0.8);
  k.slides = true;
  // The box of tubes, raised a little and turned to the front.
  const up = (x: number, y: number): Spot => [x, y + (x + 3.4) * 0.22];
  k.side([up(-3.5, 1.72), up(-0.4, 1.72), up(-0.4, 2.5), up(-3.5, 2.5)], -0.84, 0.84, 0.94);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 8; c++) {
      const [x, y] = up(-0.4, 1.83 + r * 0.19);
      k.rod(
        [x - 0.01, y, (c - 3.5) * 0.205],
        [x + 0.05, y + 0.01, (c - 3.5) * 0.205],
        0.075,
        0.075,
        6,
        "#23221f",
        true,
      );
    }
  return k;
}

/** The Mi-24: two glass bubbles one above the other, room for eight men behind them, and rockets under drooping wings. */
function hind() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.4, 1.35, 0.25, 0.25],
      [6.4, 1.4, 0.6, 0.5],
      [4.2, 1.6, 0.95, 0.76],
      [1.0, 1.75, 1.05, 0.85],
      [-2.2, 1.85, 0.9, 0.75],
      [-4.6, 2.15, 0.5, 0.42],
      [-9.0, 2.5, 0.24, 0.2],
    ],
    10,
    LEAF,
  );
  k.ball(6.0, 1.95, 0, 0.62, GLASS, 0.95).ball(4.6, 2.55, 0, 0.72, GLASS, 0.95);
  k.hull(
    [
      [3.4, 2.5, 0.75],
      [2.8, 3.3, 0.66],
      [-1.6, 3.35, 0.6],
      [-3.0, 2.6, 0.45],
    ],
    LEAF,
  );
  for (const s of both) {
    k.rod([3.0, 3.0, s * 0.38], [3.3, 3.0, s * 0.38], 0.34, 0.3, 8, "#2f322b", true);
    // The wings slope down.
    k.hull(
      [
        [1.0, 1.72, 0.06],
        [-0.9, 1.78, 0.06],
        [-0.7, 1.55, 0.06],
        [0.7, 1.55, 0.06],
      ],
      DARK,
      s * 0.9,
    );
    panel(k, [1.0, -0.9, 1.9, s * 0.8, 0.16], [0.7, -0.6, 1.3, s * 3.1, 0.1], SAND);
    for (const z of [1.7, 2.4]) k.rod([0.9, 1.12, s * z], [-0.8, 1.12, s * z], 0.27, 0.24, 8, DARK, true);
    k.box(1.1, 0.06, 0.05, 0.2, 2.3, s * 0.86, "#33382a");
  }
  onSides(k, redStar(0.36, -3.1, 2.1), 0.64, 0.05, -3.1);
  fin(
    k,
    [
      [-8.0, 2.5],
      [-9.0, 4.7],
      [-9.9, 4.7],
      [-9.6, 2.3],
    ],
    SAND,
    0,
    0.2,
  );
  panel(k, [-7.6, -8.6, 2.5, 0.1, 0.12], [-7.8, -8.5, 2.5, 1.7, 0.06], LEAF);
  tailRotor(k, -9.5, 4.2, -0.28, 1.9, 3);
  k.rod([0.2, 3.3, 0], [0.2, 3.95, 0], 0.18, 0.16, 7, STEEL, true);
  legs(k, 3.6, 0.7, 1.0);
  legs(k, -1.4, 1.3, 1.1);
  return k;
}
/** The Mi-8, which carried two dozen men, or rockets, or both. */
function hip8() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.0, 1.6, 0.4, 0.45],
      [6.2, 1.75, 1.0, 1.05],
      [4.4, 1.85, 1.25, 1.22],
      [-1.8, 1.85, 1.25, 1.22],
      [-4.4, 2.35, 0.65, 0.6],
      [-10.2, 2.9, 0.25, 0.22],
    ],
    12,
    LEAF,
  );
  k.hull(
    [
      [6.9, 1.8, 0.75],
      [6.2, 2.62, 0.9],
      [5.2, 2.85, 0.9],
      [5.3, 1.9, 1.12],
    ],
    GLASS,
  );
  k.hull(
    [
      [4.0, 2.9, 0.9],
      [3.4, 3.75, 0.75],
      [-1.6, 3.8, 0.7],
      [-3.0, 2.9, 0.5],
    ],
    LEAF,
  );
  for (const s of both) {
    k.rod([3.8, 3.35, s * 0.4], [4.1, 3.35, s * 0.4], 0.34, 0.3, 8, "#2f322b", true);
    for (const x of [3.4, 2.3, 1.2, 0.1, -1.0])
      k.rod([x, 2.1, s * 1.2], [x, 2.1, s * 1.28], 0.26, 0.24, 9, GLASS, true);
    k.rod([1.8, 0.95, s * 1.45], [-1.6, 0.95, s * 1.45], 0.34, 0.34, 8, SAND, true);
  }
  onSides(k, redStar(0.45, -3.4, 2.4), 0.88, 0.05, -3.4);
  fin(
    k,
    [
      [-9.0, 2.9],
      [-10.4, 5.2],
      [-11.2, 5.2],
      [-10.6, 2.7],
    ],
    LEAF,
    0,
    0.22,
  );
  tailRotor(k, -10.9, 4.8, 0.32, 1.95, 3);
  k.rod([0.6, 3.75, 0], [0.6, 4.4, 0], 0.18, 0.16, 7, STEEL, true);
  legs(k, 4.2, 0.4, 0.95);
  legs(k, -1.0, 2.0, 1.1);
  return k;
}
/** The Cobra, as narrow as a man's shoulders: 99 centimetres. */
function cobra() {
  const k = new Kit(PLAIN);
  k.hull(
    [
      [5.6, 1.15, 0.2],
      [5.4, 1.6, 0.34],
      [2.0, 2.2, 0.48],
      [-1.8, 2.3, 0.48],
      [-3.0, 1.9, 0.34],
      [-2.0, 1.0, 0.42],
      [3.6, 0.8, 0.48],
    ],
    OLIVE,
  );
  k.hull(
    [
      [4.9, 1.6, 0.36],
      [4.2, 2.15, 0.38],
      [2.8, 2.6, 0.4],
      [1.4, 2.65, 0.4],
      [0.7, 2.15, 0.42],
    ],
    GLASS,
  );
  k.hull(
    [
      [0.9, 2.2, 0.44],
      [0.5, 2.95, 0.36],
      [-1.2, 2.95, 0.34],
      [-2.6, 2.1, 0.3],
    ],
    OLIVE,
  );
  k.rod([-1.4, 2.7, 0], [-2.4, 2.75, 0], 0.26, 0.26, 8, "#2f322b", true);
  k.tube(
    [
      [-2.6, 1.8, 0.4, 0.3],
      [-6.0, 1.95, 0.22, 0.16],
      [-8.0, 2.1, 0.16, 0.12],
    ],
    8,
    OLIVE,
  );
  fin(
    k,
    [
      [-7.2, 2.0],
      [-8.1, 3.6],
      [-8.7, 3.6],
      [-8.4, 1.9],
    ],
    OLIVE,
    0,
    0.16,
  );
  k.box(0.7, 0.06, 2.1, -5.2, 1.95, 0, OLIVE);
  tailRotor(k, -8.2, 3.3, 0.25, 1.3, 1);
  k.rod([0, 2.9, 0], [0, 3.6, 0], 0.12, 0.1, 7, STEEL, true);
  for (const s of both) {
    k.box(0.9, 0.1, 1.2, 0.0, 1.55, s * 1.0, OLIVE);
    k.rod([0.8, 1.25, s * 0.95], [-0.8, 1.25, s * 0.95], 0.2, 0.2, 8, "#5d6248", true);
    for (const y of [1.36, 1.1])
      for (const z of [1.42, 1.66]) k.rod([0.7, y, s * z], [-0.7, y, s * z], 0.09, 0.09, 6, "#33352d", true);
    // Skids, and no wheels.
    k.rod([2.0, 0.08, s * 1.05], [-1.6, 0.08, s * 1.05], 0.05, 0.05, 5, STEEL, true);
    for (const x of [1.3, -0.9]) k.rod([x, 1.0, s * 0.35], [x, 0.08, s * 1.05], 0.05, 0.05, 5, STEEL);
  }
  k.rod([4.8, 0.86, 0], [5.9, 0.8, 0], 0.06, 0.05, 6, STEEL, true).ball(4.6, 0.85, 0, 0.26, "#33352d");
  return k;
}
/** The Su-25: straight wings with ten racks, and an engine along each side. */
function frogfoot() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.4, -0.1, 0.12, 0.12],
      [6.6, -0.05, 0.42, 0.4],
      [4.0, 0.1, 0.78, 0.6],
      [0, 0.15, 0.78, 0.66],
      [-4.4, 0.25, 0.5, 0.42],
      [-7.6, 0.35, 0.18, 0.16],
    ],
    10,
    LEAF,
  );
  k.hull(
    [
      [5.4, 0.6, 0.34],
      [4.6, 1.14, 0.34],
      [3.5, 1.2, 0.34],
      [2.6, 0.86, 0.34],
    ],
    GLASS,
  );
  k.box(3.4, 0.3, 0.3, 1.0, 0.94, 0, LEAF);
  const [a, b]: Edge[] = [
    [1.9, -1.5, 0.42, 0.9, 0.34],
    [0.4, -1.2, 0.2, 7.0, 0.14],
  ];
  for (const s of both) {
    k.tube(
      [
        [2.9, 0.1, 0.5, 0.42],
        [1.0, 0.1, 0.58, 0.5],
        [-3.0, 0.1, 0.52, 0.46],
        [-4.6, 0.1, 0.38, 0.36],
      ],
      9,
      SAND,
      s * 0.95,
    );
    k.rod([2.91, 0.1, s * 0.95], [2.94, 0.1, s * 0.95], 0.4, 0.4, 9, "#26282a", true);
    for (const z of [2.2, 3.3, 4.4, 5.4])
      k.rod([0.9, -0.2, s * z], [-1.0, -0.2, s * z], 0.17, 0.13, 6, DARK, true);
    k.box(1.6, 0.2, 0.24, -0.8, 0.2, s * 7.1, SAND);
  }
  panel(k, a, b, LEAF);
  onWings(k, a, b, redStar(0.55, -0.5, 4.8));
  panel(k, [-5.4, -7.0, 0.5, 0.1, 0.14], [-6.1, -7.1, 0.7, 2.3, 0.06], SAND);
  fin(
    k,
    [
      [-4.2, 0.6],
      [-6.6, 3.1],
      [-7.7, 3.1],
      [-7.5, 0.4],
    ],
    LEAF,
  );
  onSides(k, redStar(0.4, -6.5, 1.8), 0.07, 0.02, -6.5);
  return k;
}

export const FULDA = {
  leopard2: leopard2(),
  leopard2Turret: leopard2Turret(),
  leopard1: leopard1(),
  leopard1Turret: leopard1Turret(),
  m60: m60(),
  m60Turret: m60Turret(),
  marder: marder(),
  marderTurret: marderTurret(),
  t80: low([2.35, 1.5, 0.75, -0.1, -0.85, -1.95], 0.35, true),
  t80Turret: lowTurret(4, true),
  t64: low([2.35, 1.5, 0.65, -0.2, -1.05, -1.9], 0.28, false),
  t64Turret: lowTurret(4, false),
  bmp2: bmp2(),
  bmp2Turret: bmp2Turret(),
  btr70: btr70(),
  akatsiya: akatsiya(),
  grad: grad(),
  hind: hind(),
  hip8: hip8(),
  cobra: cobra(),
  frogfoot: frogfoot(),
  // The Phantoms of the West German air force, in green and grey.
  phantomF: phantom("#4b5745", "#6d7470", "#3f4a40", cross),
};
export const FULDA_MOUNTS: Record<string, Mount> = {
  leopard2: { x: 0.3, y: 1.58, muzzle: 5.72, rise: 0.36 },
  leopard1: { x: 0.2, y: 1.45, muzzle: 5.9, rise: 0.36 },
  m60: { x: 0.35, y: 1.72, muzzle: 5.7, rise: 0.42 },
  marder: { x: 0.4, y: 1.88, muzzle: 2.3, rise: 0.67 },
  t80: { x: 0.25, y: 1.29, muzzle: 6.3, rise: 0.32 },
  t64: { x: 0.25, y: 1.27, muzzle: 6.3, rise: 0.32 },
  bmp2: { x: -0.1, y: 1.48, muzzle: 3.0, rise: 0.36 },
  btr70: { x: 0, y: 0, muzzle: 2.4, rise: 1.94 },
  akatsiya: { x: 0, y: 0, muzzle: 4.7, rise: 3.07 },
  grad: { x: 0, y: 0, muzzle: -0.2, rise: 2.8 },
};
/** Where their rotors sit. */
export const FULDA_ROTORS = {
  hind: [["rotor5", 0.2, 3.95]],
  hip8: [["rotor5", 0.6, 4.4]],
  cobra: [["rotor2", 0, 3.6]],
} as const;
