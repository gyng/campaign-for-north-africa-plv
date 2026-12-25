// What came to Normandy in 1944 and to none of the earlier campaigns. Real sizes, long by wide by high: Cromwell 6.35 x 2.91 x
// 2.49 m, Churchill 7.44 x 3.25 x 2.49, Tiger I hull 6.32 x 3.56 x 3.0 and 8.45 with its gun, P-47D 11.0 long and 12.4 span.
import { BLOTCH, GLASS, Kit, PLAIN, RUBBER, STEEL, WOOD, both, circle, mirror } from "./kit.ts";
import { blades, onSides, onWings, panel, starBar } from "./planes.ts";
import { type Mount, shelf } from "./tanks.ts";

/** A 75 mm gun: the short one of the British tanks, with a brake at its muzzle. */
function gun75(k: Kit, x: number, y: number, long: number) {
  k.slides = true;
  k.rod([x, y, 0], [x + long - 0.3, y, 0], 0.085, 0.065, 8, 0.8);
  k.rod([x + long - 0.3, y, 0], [x + long, y, 0], 0.11, 0.1, 8, 0.68, true);
  k.slides = false;
}

function cromwell() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 1.23;
    // Five big wheels and nothing above them, so that it ran at 60 km/h.
    k.track(
      [
        [-2.72, 0.66, 0.33],
        [2.72, 0.66, 0.31],
        [2.0, 0.46, 0.4],
        [-1.95, 0.46, 0.4],
      ],
      z,
      0.39,
      30,
    );
    for (let i = 0; i < 5; i++) k.wheel(1.98 - i * 0.98, 0.47, z, 0.4, 0.32, s, 0.2);
    k.wheel(-2.72, 0.66, z, 0.3, 0.24, s, 0.1).wheel(2.72, 0.66, z, 0.28, 0.24, s, 0.12);
  }
  shelf(k, -3.05, 3.05, 1.07, 0.98, 1.45);
  k.hull([
    [2.95, 0.66, 1.0],
    [2.7, 0.42, 1.0],
    [-2.9, 0.42, 1.0],
    [-3.1, 0.95, 1.0],
    [-2.95, 1.3, 1.0],
    [1.45, 1.36, 1.0],
    [1.6, 1.0, 1.0],
    [2.75, 0.92, 1.0],
  ]);
  // The plate before the driver stood upright, as on older tanks.
  k.box(1.9, 0.5, 2.5, 0.55, 1.31, 0);
  k.box(0.05, 0.16, 0.5, 1.51, 1.38, 0.45, GLASS);
  k.ball(1.5, 1.36, -0.5, 0.15).rod([1.58, 1.36, -0.5], [1.95, 1.36, -0.5], 0.035, 0.035, 5, STEEL);
  k.box(2.0, 0.12, 1.7, -1.75, 1.36, 0, 0.88);
  for (const s of both) {
    k.box(1.5, 0.3, 0.4, -1.7, 1.28, s * 1.2, 0.93).box(0.9, 0.26, 0.38, 2.1, 1.1, s * 1.2, 0.93);
    k.box(0.5, 0.16, 0.5, -2.75, 1.42, s * 0.4, 0.74);
  }
  return k;
}
function cromwellTurret() {
  const k = new Kit(PLAIN);
  // Flat plates, and the big heads of the bolts that hold them.
  k.loft(
    mirror([
      [0.92, 0.82],
      [-0.8, 0.95],
      [-1.15, 0.6],
    ]),
    [
      [0, 1],
      [0.72, 0.98],
    ],
  );
  for (const s of both)
    for (const [x, y] of [
      [0.6, 0.16],
      [0.6, 0.56],
      [0, 0.16],
      [0, 0.56],
      [-0.6, 0.16],
      [-0.6, 0.56],
    ])
      k.rod([x, y, s * 0.85], [x, y, s * 0.95], 0.07, 0.06, 6, 0.86);
  k.box(0.1, 0.5, 0.9, 0.93, 0.36, 0, 0.7);
  k.loft(
    circle(0.32, 9),
    [
      [0.71, 1],
      [0.86, 0.94],
    ],
    0.9,
    [-0.25, 0.4],
  ).loft(circle(0.22, 8), [[0.87, 1]], RUBBER, [-0.25, 0.4]);
  k.box(0.34, 0.4, 1.1, -1.28, 0.34, 0, 0.94);
  gun75(k, 0.95, 0.36, 2.2);
  return k;
}
function churchill() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 1.28;
    // The tracks run right round the hull, on eleven small wheels to a side.
    k.track(
      [
        [3.3, 0.98, 0.36],
        [-3.3, 0.9, 0.36],
        [2.5, 0.3, 0.24],
        [-2.6, 0.3, 0.24],
        [1.9, 1.3, 0.1],
        [-2.6, 1.22, 0.1],
      ],
      z,
      0.56,
      40,
    );
    for (let i = 0; i < 11; i++) k.wheel(2.55 - i * 0.51, 0.27, z, 0.2, 0.36, s, 0.2);
    k.wheel(3.3, 0.98, z, 0.32, 0.3, s, 0.12).wheel(-3.3, 0.9, z, 0.32, 0.3, s, 0.12);
    // Sides like boxes between the two halves of the track, with a door for the crew.
    k.side(
      [
        [-3.0, 0.52],
        [2.9, 0.52],
        [3.05, 1.0],
        [2.1, 1.26],
        [-2.9, 1.2],
      ],
      s > 0 ? 1.0 : -1.54,
      s > 0 ? 1.54 : -1.0,
      0.93,
    );
    k.rod([0.55, 0.88, s * 1.53], [0.55, 0.88, s * 1.58], 0.26, 0.24, 9, 0.84);
    k.box(1.3, 0.05, 0.56, 2.65, 1.45, s * 1.28, 0.95).box(1.8, 0.05, 0.56, -2.4, 1.4, s * 1.28, 0.95);
    k.box(0.7, 0.3, 0.34, -0.9, 1.5, s * 1.34, 0.86);
  }
  k.hull([
    [2.95, 0.7, 1.0],
    [2.4, 0.4, 1.0],
    [-3.0, 0.4, 1.0],
    [-3.45, 1.0, 1.0],
    [-3.2, 1.38, 1.0],
    [1.75, 1.6, 1.0],
    [1.95, 1.02, 1.0],
    [2.95, 0.94, 1.0],
  ]);
  k.box(0.05, 0.3, 0.3, 1.86, 1.36, 0.4, GLASS);
  k.ball(1.85, 1.34, -0.42, 0.15).rod([1.95, 1.34, -0.42], [2.3, 1.34, -0.42], 0.035, 0.035, 5, STEEL);
  k.box(1.7, 0.1, 1.7, -2.05, 1.52, 0, 0.84);
  for (const s of both) k.rod([-1.4, 1.62, s * 0.62], [-2.9, 1.5, s * 0.62], 0.09, 0.09, 6, "#6a4a38", true);
  return k;
}
function churchillTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.05, 0.66],
      [0.65, 0.92],
      [-0.75, 0.92],
      [-1.2, 0.6],
    ]),
    [
      [0, 0.96],
      [0.3, 1],
      [0.72, 0.9],
    ],
  );
  k.box(0.14, 0.42, 0.8, 1.02, 0.36, 0, 0.72);
  k.loft(
    circle(0.32, 9),
    [
      [0.7, 1],
      [0.85, 0.94],
    ],
    0.9,
    [-0.2, 0.36],
  ).loft(circle(0.22, 8), [[0.86, 1]], RUBBER, [-0.2, 0.36]);
  k.box(0.36, 0.36, 1.0, -1.28, 0.36, 0, 0.92);
  gun75(k, 1.08, 0.36, 2.2);
  return k;
}
/** The Tiger of 1942, all in upright plates. The one with sloped armour is `tiger`. */
function tigerOne() {
  const k = new Kit(BLOTCH);
  const at = [1.95, 1.43, 0.91, 0.39, -0.13, -0.65, -1.17, -1.69];
  for (const s of both) {
    const z = s * 1.4;
    k.track(
      [
        [2.68, 0.78, 0.38],
        [-2.55, 0.62, 0.3],
        [at[0], 0.45, 0.4],
        [at[7], 0.45, 0.4],
      ],
      z,
      0.7,
      32,
    );
    at.forEach((x, i) =>
      k.wheel(x, 0.45, z + s * (i % 2 ? -0.06 : 0.12), 0.4, 0.4, s, 0.14, i % 2 ? 0.66 : 0.82),
    );
    k.wheel(2.68, 0.78, z, 0.36, 0.42, s, 0.1).wheel(-2.55, 0.62, z, 0.28, 0.42, s, 0.12);
    k.box(5.5, 0.05, 0.7, -0.2, 1.2, s * 1.42, 0.95).box(5.3, 0.16, 0.03, -0.2, 1.12, s * 1.77, 0.92);
    k.rod([-3.1, 1.2, s * 0.42], [-3.14, 2.0, s * 0.42], 0.15, 0.13, 7, 0.8, true);
  }
  k.hull([
    [3.1, 0.95, 1.05],
    [2.75, 0.47, 1.05],
    [-2.9, 0.47, 1.05],
    [-3.1, 1.2, 1.05],
    [2.1, 1.25, 1.05],
    [3.05, 1.12, 1.05],
  ]);
  k.box(4.9, 0.56, 2.9, -0.6, 1.46, 0);
  k.box(0.05, 0.12, 0.4, 1.87, 1.58, 0.5, GLASS);
  k.ball(1.86, 1.5, -0.6, 0.17).rod([1.95, 1.5, -0.6], [2.25, 1.5, -0.6], 0.035, 0.035, 5, STEEL);
  for (const s of both) k.rod([-2.2, 1.74, s * 0.8], [-2.2, 1.79, s * 0.8], 0.4, 0.38, 9, 0.7);
  k.rod([1.4, 1.79, 1.2], [-1.4, 1.79, 1.2], 0.05, 0.05, 5, WOOD);
  return k;
}
function tigerOneTurret() {
  const k = new Kit(BLOTCH);
  // The sides are one plate, bent like a horseshoe.
  k.loft(
    mirror([
      [1.0, 0.82],
      [-0.3, 1.02],
      [-0.95, 0.78],
      [-1.22, 0.36],
    ]),
    [
      [0, 1],
      [0.82, 1],
    ],
  );
  k.box(0.26, 0.74, 1.8, 1.08, 0.42, 0, 0.94);
  k.loft(
    circle(0.36, 10),
    [
      [0.8, 1],
      [1.08, 0.96],
    ],
    0.92,
    [-0.45, -0.45],
  );
  k.box(0.46, 0.5, 1.0, -1.35, 0.42, 0, 0.9);
  k.slides = true;
  k.rod([1.2, 0.42, 0], [2.7, 0.42, 0], 0.15, 0.115, 8, 0.86);
  k.rod([2.7, 0.42, 0], [4.7, 0.42, 0], 0.095, 0.08, 8, 0.8);
  k.rod([4.7, 0.42, 0], [5.15, 0.42, 0], 0.15, 0.135, 8, 0.7, true);
  k.slides = false;
  return k;
}
/** A P-47D with the round hood of 1944, bare metal, and the bands that every Allied aircraft wore from 5 June. */
function thunderbolt() {
  const k = new Kit(PLAIN);
  const [SKIN, OLIVE] = ["#b4bbbd", "#5a5d42"];
  k.tube(
    [
      [4.2, -0.12, 0.74, 0.6],
      [3.7, -0.12, 0.9, 0.7],
      [2.3, -0.08, 0.98, 0.72],
      [0, 0, 0.92, 0.62],
      [-2.6, 0.14, 0.56, 0.36],
      [-5.4, 0.3, 0.14, 0.09],
    ],
    11,
    SKIN,
  );
  k.rod([4.2, -0.1, 0], [4.23, -0.1, 0], 0.56, 0.56, 9, RUBBER).rod(
    [4.22, 0, 0],
    [4.75, 0, 0],
    0.2,
    0.05,
    8,
    STEEL,
  );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    k.rod([4.22, -0.1, 0], [4.24, -0.1 + Math.cos(a) * 0.5, Math.sin(a) * 0.44], 0.05, 0.07, 4, STEEL);
  }
  blades(k, 4.5, 0, 1.98, 4);
  k.hull(
    [
      [2.6, 0.78, 0.3],
      [2.2, 0.98, 0.22],
      [1.2, 0.9, 0.22],
      [1.2, 0.7, 0.3],
    ],
    OLIVE,
  );
  k.hull(
    [
      [1.35, 0.76, 0.34],
      [0.85, 1.28, 0.27],
      [-0.1, 1.32, 0.27],
      [-0.95, 0.74, 0.24],
    ],
    GLASS,
  );
  // Half an oval on each side.
  type Edge = [number, number, number, number, number];
  const cuts: Edge[] = [
    [2.35, -0.55, -0.42, 0.4, 0.44],
    [2.15, -0.5, -0.3, 2.6, 0.36],
    [1.75, -0.35, -0.1, 4.8, 0.22],
    [0.9, 0.05, 0.05, 6.15, 0.08],
  ];
  for (let i = 0; i < 3; i++) panel(k, cuts[i], cuts[i + 1], SKIN);
  onWings(k, cuts[1], cuts[2], starBar(0.5, 0.7, 3.9, false), [-1]);
  // Five bands, white and black in turn.
  const middle = (t: number) => cuts[0].map((v, i) => v + (cuts[1][i] - v) * t) as Edge;
  for (let i = 0; i < 5; i++) {
    const [a, b] = [middle(0.3 + i * 0.13), middle(0.3 + (i + 1) * 0.13)].map(([f, r, y, z, t]): Edge => [
      f + 0.02,
      r - 0.02,
      y,
      z,
      t + 0.05,
    ]);
    panel(k, a, b, i % 2 ? "#24231f" : "#e4e0d0");
  }
  for (let i = 0; i < 5; i++) {
    const ring = (n: number): [number, number, number, number] => {
      const x = -1.55 - n * 0.24;
      const t = x / -2.6;
      return [x, 0.14 * t, 0.94 - 0.36 * t, 0.64 - 0.26 * t];
    };
    k.tube([ring(i), ring(i + 1)], 11, i % 2 ? "#24231f" : "#e4e0d0");
  }
  onSides(k, starBar(0.34, -0.75, 0.05, true), 0.62, 0.06, -0.75);
  panel(k, [-3.75, -4.95, 0.4, 0.08, 0.14], [-4.0, -4.85, 0.4, 2.3, 0.07], SKIN);
  k.side(
    [
      [-3.5, 0.5],
      [-4.4, 1.9],
      [-5.0, 1.85],
      [-5.45, 0.24],
    ],
    -0.05,
    0.05,
    SKIN,
  );
  for (const s of both) {
    k.rod([1.7, -0.78, s * 2.3], [0.2, -0.78, s * 2.3], 0.17, 0.17, 7, OLIVE, true);
    k.rod([0.2, -0.78, s * 2.3], [-0.3, -0.78, s * 2.3], 0.17, 0.05, 7, OLIVE);
  }
  return k;
}

export const NORMANDY = {
  cromwell: cromwell(),
  cromwellTurret: cromwellTurret(),
  churchill: churchill(),
  churchillTurret: churchillTurret(),
  tigerOne: tigerOne(),
  tigerOneTurret: tigerOneTurret(),
  thunderbolt: thunderbolt(),
};
export const NORMANDY_MOUNTS: Record<string, Mount> = {
  cromwell: { x: 0.25, y: 1.56, muzzle: 3.15, rise: 0.36 },
  churchill: { x: 0.5, y: 1.6, muzzle: 3.28, rise: 0.36 },
  tigerOne: { x: 0.1, y: 1.74, muzzle: 5.15, rise: 0.42 },
};
