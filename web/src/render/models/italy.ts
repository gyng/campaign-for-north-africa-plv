// What the Italian army had of its own beside its tanks and lorries. Real sizes, long by wide by high: Autoblindo 41
// 5.2 x 1.92 x 2.48 m, 75/27 of 1906 with a barrel of 2.25, CR.42 8.27 long with spans of 9.7 above and 6.5 below.
import { krupp75 } from "./japan.ts";
import { BLOTCH, GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { blades, type Badge, onSides, onWings, painted, panel } from "./planes.ts";
import type { Mount } from "./tanks.ts";
import { axle, guard } from "./wheels.ts";

/** It could be driven from either end. A spare wheel hung on each side, and turned when it touched the ground. */
function ab41() {
  const k = new Kit(BLOTCH);
  axle(k, 1.6, 0.5, 0.8);
  axle(k, -1.6, 0.5, 0.8);
  k.loft(
    mirror([
      [2.35, 0.3],
      [1.0, 0.62],
      [-1.3, 0.62],
      [-2.5, 0.42],
    ]),
    [
      [0.55, 0.9],
      [1.0, 1],
      [1.3, 0.94],
    ],
  );
  // The tall box for the crew, with the engine behind it.
  k.hull([
    [1.3, 1.1, 0.72],
    [0.95, 1.74, 0.6],
    [-0.75, 1.78, 0.62],
    [-1.1, 1.52, 0.66],
    [-2.3, 1.36, 0.44],
    [-2.5, 1.0, 0.46],
  ]);
  for (const s of both) {
    guard(k, 1.6, 0.54, s * 0.8, 0.32, 0.64);
    guard(k, -1.6, 0.54, s * 0.8, 0.32, 0.64);
    k.wheel(0.02, 0.72, s * 0.76, 0.46, 0.22, s, 0.36, 0.8);
    k.rod([2.0, 1.2, s * 0.5], [2.14, 1.2, s * 0.5], 0.1, 0.12, 7, "#d8d2b8", true);
    k.box(0.05, 0.1, 0.22, 1.12, 1.5, s * 0.3, GLASS);
  }
  k.rod([-2.3, 1.2, 0.2], [-2.75, 1.22, 0.2], 0.04, 0.03, 5, STEEL);
  k.rod([-1.3, 1.5, 0.66], [-1.3, 2.3, 0.72], 0.02, 0.012, 4, STEEL);
  return k;
}
function ab41Turret() {
  const k = new Kit(BLOTCH);
  k.loft(circle(0.66, 8, 0.5), [
    [0, 1],
    [0.5, 0.8],
    [0.66, 0.5],
  ]);
  k.box(0.26, 0.26, 0.42, 0.56, 0.3, 0, 0.9);
  k.rod([0.62, 0.3, 0.14], [1.0, 0.31, 0.14], 0.035, 0.03, 5, STEEL);
  k.slides = true;
  k.rod([0.62, 0.32, -0.06], [1.55, 0.33, -0.06], 0.045, 0.03, 6, STEEL);
  return k;
}
/** The last biplane that anybody fought with in numbers, over Libya until the Germans came. */
function cr42() {
  const k = new Kit(PLAIN);
  k.tube([
    [3.0, 0, 0.56, 0.56],
    [2.7, 0, 0.66, 0.66],
    [1.7, 0, 0.64, 0.6],
    [0.2, 0.06, 0.66, 0.46],
    [-1.6, 0.1, 0.48, 0.34],
    [-4.5, 0.18, 0.12, 0.08],
  ]);
  k.rod([3.0, 0, 0], [3.03, 0, 0], 0.46, 0.46, 9, RUBBER).rod([3.03, 0, 0], [3.5, 0, 0], 0.2, 0.05, 7, 0.8);
  blades(k, 3.3, 0, 1.4);
  k.box(0.5, 0.04, 0.34, -0.45, 0.68, 0, RUBBER).ball(-0.45, 0.82, 0, 0.14, "#5a4a3a");
  k.hull(
    [
      [0.0, 0.62, 0.22],
      [-0.12, 0.94, 0.16],
      [-0.2, 0.62, 0.22],
    ],
    GLASS,
  );
  k.hull([
    [-0.72, 0.58, 0.2],
    [-0.76, 0.92, 0.12],
    [-2.4, 0.42, 0.1],
  ]);
  // The upper wing is the longer one, and struts in a zigzag hold the two together.
  const [top, tip]: [number, number, number, number, number][] = [
    [1.75, 0.05, 1.28, 0.02, 0.2],
    [1.5, 0.15, 1.36, 4.85, 0.08],
  ];
  panel(k, top, tip);
  panel(k, [1.05, -0.3, -0.42, 0.3, 0.2], [0.9, -0.2, -0.3, 3.25, 0.08]);
  for (const s of both) {
    for (const [a, b] of [
      [1.3, 0.7],
      [0.35, 0.7],
      [0.35, -0.1],
    ])
      k.rod([a, 1.28, s * 2.7], [b, -0.32, s * 2.6], 0.035, 0.035, 3, STEEL);
    k.rod([1.2, 0.5, s * 0.3], [1.1, 1.24, s * 0.7], 0.03, 0.03, 3, STEEL);
    // Wheels that stay down, in spats on stout legs.
    k.rod([1.35, -0.3, s * 0.5], [1.3, -1.05, s * 0.92], 0.1, 0.12, 5, 0.9);
    k.tube(
      [
        [1.75, -1.2, 0.14, 0.08],
        [1.35, -1.12, 0.3, 0.13],
        [0.6, -1.12, 0.08, 0.04],
      ],
      6,
      0.92,
      s * 0.95,
    );
    k.rod([1.3, -1.3, s * 0.95 - 0.07], [1.3, -1.3, s * 0.95 + 0.07], 0.22, 0.22, 7, RUBBER, true);
    // Green blotches on the sand, on both wings and along the body.
    for (const [x, z] of [
      [0.75, 1.0],
      [0.35, 2.05],
      [1.1, 3.0],
    ])
      painted(
        k,
        top,
        tip,
        circle(0.42, 6).map(([a, b]) => [x + a * 1.2, z + b]),
        "#59613c",
        0.012,
        [s],
      );
  }
  // Three rods on white under wings and over them.
  const axes: Badge = [
    [circle(0.42, 10).map(([x, z]) => [x + 0.8, z + 4.1]), "#e9e4d2"],
    ...[-0.18, 0, 0.18].map((d): Badge[number] => [
      [
        [0.52, 4.05 + d],
        [1.08, 4.05 + d],
        [1.08, 4.14 + d],
        [0.52, 4.14 + d],
      ],
      "#1e1d1b",
    ]),
  ];
  onWings(k, top, tip, axes);
  k.tube(
    [
      [-2.0, 0.11, 0.45, 0.32],
      [-2.5, 0.12, 0.39, 0.28],
    ],
    10,
    "#e9e4d2",
  );
  panel(k, [-3.3, -4.4, 0.24, 0.08, 0.1], [-3.6, -4.3, 0.24, 1.6, 0.05]);
  k.side(
    [
      [-3.2, 0.3],
      [-3.8, 1.2],
      [-4.3, 1.2],
      [-4.7, 0.1],
    ],
    -0.05,
    0.05,
  );
  // The white cross of Savoy on the rudder.
  onSides(
    k,
    [
      [
        [
          [-4.22, 0.25],
          [-4.02, 0.25],
          [-4.02, 1.18],
          [-4.22, 1.18],
        ],
        "#e9e4d2",
      ],
      [
        [
          [-4.44, 0.62],
          [-3.6, 0.62],
          [-3.6, 0.82],
          [-4.44, 0.82],
        ],
        "#e9e4d2",
      ],
    ],
    0.06,
  );
  return k.own("#bd9f6b");
}

export const ITALY = {
  ab41: ab41(),
  ab41Turret: ab41Turret(),
  gun75Italian: krupp75(BLOTCH),
  cr42: cr42(),
};
export const ITALY_MOUNTS: Record<string, Mount> = {
  ab41: { x: 0.1, y: 1.74, muzzle: 1.55, rise: 0.33 },
  gun75Italian: { x: 0, y: 1.06, muzzle: 1.7, rise: 0.52 },
};
