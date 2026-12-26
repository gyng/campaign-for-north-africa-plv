// Grenada in 1983: what no other campaign has. Real sizes, each after the English Wikipedia. CH-46: body 13.66 m long under two
// rotors of 15.24. A-7: 14.06 m long, 11.8 span. C-130: 29.8 m long, 40.4 span, 11.7 high. LVTP-7: 7.94 x 3.27 x 3.26.
// ZU-23-2: 4.57 m long on the road, two barrels of 2 m.
import { rotor } from "./falklands.ts";
import { fin, legs, runs } from "./gulf.ts";
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle } from "./kit.ts";
import { onSides, onWings, panel, starBar } from "./planes.ts";
import type { Mount } from "./tanks.ts";

type Edge = Parameters<typeof panel>[1];
const [GREEN, DARK, SEA, PALE, CARGO] = ["#4e5740", "#363c2e", "#8b9499", "#b4babb", "#58604a"];

/** The Sea Knight: a rotor at each end, the one at the back on a tall fin, and two stubs with the wheels in them. */
function seaknight() {
  const k = new Kit(PLAIN);
  k.hull(
    [
      [6.9, 1.0, 0.7],
      [7.0, 1.7, 0.92],
      [6.2, 2.5, 1.06],
      [5.3, 2.75, 1.08],
      [-4.6, 2.75, 1.08],
      [-6.6, 2.5, 0.96],
      [-4.2, 0.8, 1.06],
      [6.2, 0.7, 1.0],
    ],
    GREEN,
  );
  k.hull(
    [
      [6.95, 1.65, 0.9],
      [6.25, 2.46, 0.98],
      [5.5, 2.66, 1.02],
      [5.5, 1.72, 1.1],
    ],
    GLASS,
  );
  k.hull(
    [
      [5.4, 2.65, 0.55],
      [4.9, 3.35, 0.36],
      [3.9, 3.35, 0.34],
      [2.6, 2.7, 0.5],
    ],
    GREEN,
  );
  k.hull(
    [
      [-2.2, 2.65, 0.5],
      [-3.9, 4.35, 0.3],
      [-5.6, 4.75, 0.24],
      [-6.9, 4.7, 0.2],
      [-6.5, 2.4, 0.4],
    ],
    GREEN,
  );
  k.rod([4.4, 3.3, 0], [4.4, 3.85, 0], 0.15, 0.13, 7, STEEL, true);
  k.rod([-5.2, 4.6, 0], [-5.2, 5.15, 0], 0.15, 0.13, 7, STEEL, true);
  for (const s of both) {
    k.rod([-3.5, 3.2, s * 0.62], [-6.0, 3.15, s * 0.62], 0.36, 0.3, 9, DARK, true);
    k.hull(
      [
        [-2.2, 0.75, 0.3],
        [-2.8, 1.45, 0.44],
        [-4.9, 1.45, 0.44],
        [-5.4, 0.85, 0.3],
      ],
      GREEN,
      s * 1.35,
    );
    for (const x of [4.0, 2.5, 1.0, -0.5, -2.0])
      k.rod([x, 1.95, s * 1.07], [x, 1.95, s * 1.11], 0.21, 0.21, 9, GLASS);
    k.wheel(-4.2, 0.32, s * 1.5, 0.32, 0.24, s, 0.3);
  }
  k.box(1.1, 1.5, 0.04, 4.6, 1.6, 1.09, DARK);
  k.box(0.04, 1.3, 1.6, -5.35, 1.65, 0, "#262a20");
  legs(k, 5.4, 0.28, 0.9);
  onSides(k, starBar(0.34, 0.2, 1.25, true), 1.1);
  return k;
}
/** The Corsair of the Navy: short, with its mouth under its nose and a wing on top of its back. */
function corsair2() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [6.6, 0.42, 0.08, 0.08],
      [6.0, 0.36, 0.34, 0.34],
      [5.2, 0.2, 0.72, 0.52],
      [3.4, 0.12, 0.96, 0.62],
      [-1.8, 0.12, 0.92, 0.62],
      [-4.8, 0.3, 0.66, 0.56],
      [-6.6, 0.42, 0.44, 0.42],
    ],
    11,
    SEA,
  );
  k.rod([5.45, -0.3, 0], [5.9, -0.28, 0], 0.42, 0.42, 9, SEA, true);
  k.rod([5.91, -0.28, 0], [5.95, -0.28, 0], 0.34, 0.34, 9, "#1f1e1b", true);
  k.rod([-6.6, 0.42, 0], [-6.9, 0.42, 0], 0.36, 0.33, 9, "#26241f", true);
  k.hull(
    [
      [5.0, 0.78, 0.32],
      [4.2, 1.42, 0.3],
      [3.2, 1.45, 0.3],
      [2.4, 1.0, 0.3],
    ],
    GLASS,
  );
  k.hull(
    [
      [2.7, 0.9, 0.36],
      [2.2, 1.22, 0.32],
      [-2.4, 1.1, 0.28],
      [-3.4, 0.8, 0.24],
    ],
    SEA,
  );
  const [a, b]: Edge[] = [
    [2.1, -2.6, 0.92, 0.4, 0.4],
    [-1.6, -3.3, 0.42, 5.9, 0.12],
  ];
  panel(k, a, b, SEA);
  onWings(k, a, b, starBar(0.42, -1.5, 3.8, false), [-1]);
  panel(k, [-4.4, -6.2, 0.4, 0.4, 0.12], [-5.7, -6.7, 0.5, 2.75, 0.06], SEA);
  fin(
    k,
    [
      [-3.2, 0.8],
      [-5.4, 3.5],
      [-6.6, 3.5],
      [-6.6, 0.7],
    ],
    SEA,
  );
  onSides(k, starBar(0.3, -3.6, 0.42, true), 0.63, 0.02, -3.6);
  for (const s of both)
    for (const z of [1.8, 2.8, 3.8])
      k.rod([0.6, 0.3, s * z], [-1.8, 0.3, s * z], 0.17, 0.12, 6, GREEN, true).box(
        1.0,
        0.36,
        0.08,
        -0.8,
        0.55,
        s * z,
        PALE,
      );
  return k;
}
/** Four engines under one high wing, a round body, and a tail that stands up so that lorries can drive in below it. */
function hercules() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [15.2, -0.7, 0.25, 0.25],
      [14.2, -0.4, 1.3, 1.2],
      [12.2, 0.1, 2.1, 2.0],
      [10.4, 0.2, 2.3, 2.15],
      [-4.0, 0.2, 2.3, 2.15],
      [-9.0, 1.1, 1.5, 1.4],
      [-14.4, 2.2, 0.4, 0.3],
    ],
    12,
    CARGO,
  );
  k.hull(
    [
      [14.0, 0.75, 0.95],
      [13.1, 1.75, 1.05],
      [12.1, 2.12, 1.1],
      [12.1, 1.1, 1.6],
    ],
    GLASS,
  );
  const [a, b, c]: Edge[] = [
    [3.6, -1.6, 2.5, 0.4, 0.9],
    [3.4, -1.5, 2.6, 9.6, 0.7],
    [2.6, -0.4, 2.9, 20.2, 0.26],
  ];
  panel(k, a, b, CARGO);
  panel(k, b, c, CARGO);
  onWings(k, b, c, starBar(0.9, 1.0, 14.6, false), [-1]);
  for (const s of both) {
    for (const z of [5.0, 10.2]) {
      k.tube(
        [
          [7.0, 2.1, 0.36, 0.36],
          [6.2, 2.05, 0.66, 0.56],
          [3.4, 2.1, 0.62, 0.52],
          [-0.4, 2.3, 0.22, 0.22],
        ],
        9,
        CARGO,
        s * z,
      );
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2 + 0.4 + z;
        k.rod(
          [7.1, 2.1, s * z],
          [7.08, 2.1 + Math.cos(t) * 2.05, s * z + Math.sin(t) * 2.05],
          0.17,
          0.1,
          4,
          RUBBER,
        );
      }
    }
    // Wheels fold into a long box on each side.
    k.hull(
      [
        [4.6, -1.9, 0.3],
        [3.6, -0.7, 0.5],
        [-2.6, -0.7, 0.5],
        [-3.8, -1.7, 0.3],
      ],
      CARGO,
      s * 2.2,
    );
    k.rod([5.8, 1.6, s * 7.6], [0.6, 1.6, s * 7.6], 0.5, 0.34, 8, CARGO, true);
  }
  panel(k, [-10.6, -14.0, 2.5, 0.2, 0.4], [-11.6, -13.8, 2.6, 8.0, 0.16], CARGO);
  fin(
    k,
    [
      [-7.6, 2.3],
      [-11.0, 8.6],
      [-14.0, 8.6],
      [-14.4, 2.2],
    ],
    CARGO,
    0,
    0.3,
  );
  onSides(k, starBar(0.7, -5.4, 0.9, true), 2.0, 0.12, -5.4);
  return k;
}
/** Two barrels on a small carriage. Its wheels lie flat on the ground when it fires. */
function zu23() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.62, 10), [
    [0.14, 1],
    [0.3, 0.9],
    [0.44, 0.5],
  ]);
  k.box(2.2, 0.12, 0.14, -0.2, 0.22, 0, 0.8).box(0.14, 0.12, 1.7, 0.1, 0.22, 0, 0.8);
  for (const s of both) {
    k.rod([0.1, 0.12, s * 0.98], [0.1, 0.3, s * 0.98], 0.34, 0.34, 10, RUBBER, true);
    k.box(0.8, 0.46, 0.07, -0.05, 0.72, s * 0.36, 0.95);
    // A box of rounds on each side.
    k.box(0.5, 0.4, 0.26, 0.05, 0.92, s * 0.6, 0.86);
    k.rod([-0.5, 0.5, s * 0.22], [-0.66, 0.94, s * 0.22], 0.17, 0.15, 6, DARK, true);
  }
  k.slides = true;
  for (const s of both) {
    k.rod([0.05, 0.94, s * 0.15], [2.05, 1.62, s * 0.15], 0.055, 0.04, 6, STEEL, true);
    k.rod([1.9, 1.57, s * 0.15], [2.14, 1.65, s * 0.15], 0.075, 0.09, 6, STEEL, true);
  }
  k.slides = false;
  k.box(0.7, 0.22, 0.5, -0.1, 0.94, 0, STEEL);
  return k;
}
/** The tractor that swims: a high box on tracks with a bow like a boat, and a small turret on its right. */
function lvtp7() {
  const k = new Kit(PLAIN);
  runs(k, [2.3, 1.5, 0.7, -0.1, -0.9, -1.7], 0.33, 1.4, 0.5, [
    [3.0, 1.0],
    [-2.75, 0.8],
  ]);
  k.hull([
    [3.95, 1.75, 1.0],
    [3.0, 0.55, 1.05],
    [-3.3, 0.55, 1.1],
    [-3.95, 1.1, 1.1],
    [-3.8, 2.5, 1.1],
    [2.5, 2.5, 1.1],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.75, 1.75],
        [2.5, 2.46],
        [-3.8, 2.46],
        [-3.9, 1.2],
        [3.0, 1.2],
      ],
      s > 0 ? 1.0 : -1.63,
      s > 0 ? 1.63 : -1.0,
      0.96,
    );
    k.box(0.9, 0.5, 0.05, -2.9, 1.7, s * 1.64, 0.82);
    k.box(0.1, 0.16, 0.24, 3.45, 1.98, s * 1.2, "#d8d2b8");
  }
  k.box(3.2, 0.06, 1.5, -1.6, 2.53, 0, 0.84).box(0.05, 1.3, 1.7, -3.92, 1.8, 0, 0.8);
  k.loft(
    circle(0.52, 9),
    [
      [2.5, 1],
      [2.92, 0.86],
      [3.06, 0.5],
    ],
    0.94,
    [1.3, 0.72],
  );
  k.loft(
    circle(0.36, 8),
    [
      [2.5, 1],
      [2.72, 0.8],
    ],
    0.88,
    [1.5, -0.72],
  );
  k.slides = true;
  k.rod([1.7, 2.8, 0.72], [2.85, 2.84, 0.72], 0.045, 0.035, 6, STEEL, true);
  return k;
}

export const GRENADA = {
  seaknight: seaknight(),
  corsair2: corsair2(),
  hercules: hercules(),
  zu23: zu23(),
  lvtp7: lvtp7(),
  rotor3sea: rotor(3, 7.6, 0.24),
};
export const GRENADA_MOUNTS: Record<string, Mount> = {
  zu23: { x: 0, y: 0, muzzle: 2.1, rise: 1.6 },
  lvtp7: { x: 0, y: 0, muzzle: 2.85, rise: 2.84 },
};
export const GRENADA_ROTORS = {
  seaknight: [
    ["rotor3sea", 4.4, 3.88],
    ["rotor3sea", -5.2, 5.18],
  ],
} as const;
