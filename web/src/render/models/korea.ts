// Korea in 1950. Real sizes: T-34-85 hull 6.1 x 3.0 x 2.72 m with an 85 mm gun, 8.15 over the barrel; SU-76M 4.97 x 2.71 x
// 2.1; M24 Chaffee hull 5.03 x 3.0 x 2.77; M4A3E8 hull 6.3 x 3.0 x 2.97, 7.54 over the barrel; Centurion Mk 3 hull 7.6 x
// 3.39 x 3.01, 9.8 over the barrel; GMC CCKW 6.93 x 2.24 x 2.8. F-51D 9.83 long and 11.28 span, F-80C 10.49 and 11.81,
// Yak-9 8.55 and 9.74, Il-10 11.12 and 13.4, B-29 30.2 and 43.1.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { shermanHull } from "./later.ts";
import { walkers } from "./men.ts";
import { type Badge, blades, onSides, onWings, panel, redStar, starBar } from "./planes.ts";
import { SOVIET } from "./soviet.ts";
import { type Mount, shelf, stowage } from "./tanks.ts";
import { axle, bed, guard, tilt } from "./wheels.ts";

function t3485Turret() {
  const k = new Kit(PLAIN);
  // One big casting for three men, wider at its foot, with a flat front.
  k.loft(
    mirror([
      [1.3, 0.46],
      [0.72, 0.88],
      [-0.55, 0.92],
      [-1.35, 0.56],
    ]),
    [
      [0, 0.9],
      [0.18, 1],
      [0.76, 0.76],
    ],
  );
  k.loft(
    circle(0.34, 9),
    [
      [0.74, 1],
      [0.98, 0.94],
    ],
    0.9,
    [-0.25, -0.36],
  );
  // Two mushrooms over the fans, and rails for men to hold.
  for (const s of both) {
    k.rod([-0.95, 0.7, s * 0.2], [-0.95, 0.84, s * 0.2], 0.13, 0.1, 7, 0.84);
    k.rod([0.4, 0.48, s * 0.9], [-0.6, 0.48, s * 0.93], 0.025, 0.025, 4, STEEL);
  }
  k.box(0.34, 0.46, 0.56, 1.24, 0.36, 0, 0.92);
  k.slides = true;
  k.rod([1.35, 0.36, 0], [1.9, 0.36, 0], 0.15, 0.13, 8, 0.86);
  k.rod([1.9, 0.36, 0], [4.85, 0.36, 0], 0.09, 0.07, 8, 0.76);
  return k;
}

/** Small wheels under a low hull: the SU-76 and the Chaffee. */
function runs(k: Kit, at: number[], r: number, z: number, wide: number, ends: [number, number][]) {
  for (const s of both) {
    k.track(
      [
        ...ends.map(([x, y]): [number, number, number] => [x, y, 0.27]),
        [at[0], r, r],
        [at[at.length - 1], r, r],
      ],
      s * z,
      wide,
      28,
    );
    for (const x of at) k.wheel(x, r, s * z, r - 0.04, wide * 0.7, s, 0.24);
    for (const [x, y] of ends) k.wheel(x, y, s * z, 0.24, wide * 0.5, s, 0.1);
  }
}
function su76() {
  const k = new Kit(PLAIN);
  runs(k, [1.6, 0.98, 0.36, -0.26, -0.88, -1.5], 0.29, 1.12, 0.3, [
    [2.12, 0.58],
    [-2.12, 0.5],
  ]);
  k.hull([
    [2.45, 0.7, 0.96],
    [2.1, 0.34, 0.96],
    [-2.2, 0.34, 0.96],
    [-2.45, 0.7, 0.96],
    [-2.45, 1.02, 0.96],
    [0.9, 1.08, 0.96],
  ]);
  shelf(k, -2.45, 2.2, 0.9, 0.95, 1.33);
  // A box of thin plates, open at the top and the back.
  for (const s of both) {
    k.side(
      [
        [0.75, 0.98],
        [0.28, 1.98],
        [-1.2, 1.98],
        [-1.5, 1.55],
        [-2.4, 1.5],
        [-2.4, 0.98],
      ],
      s > 0 ? 1.2 : -1.26,
      s > 0 ? 1.26 : -1.2,
    );
    k.box(0.36, 0.3, 0.4, -1.9, 1.16, s * 0.8, "#7a6a4a");
  }
  k.quad([0.8, 0.98, 1.24], [0.8, 0.98, -1.24], [0.3, 1.98, -1.24], [0.3, 1.98, 1.24]);
  k.quad([0.24, 1.98, 1.24], [0.24, 1.98, -1.24], [0.74, 0.98, -1.24], [0.74, 0.98, 1.24], 0.7);
  k.box(2.9, 0.05, 2.3, -0.9, 1.0, 0, 0.62);
  for (const [x, z] of [
    [-0.6, 0.5],
    [-0.9, -0.5],
  ])
    k.rod([x, 1.0, z], [x, 1.62, z], 0.17, 0.19, 6, "#8b8560").ball(x + 0.02, 1.76, z, 0.12, "#5a5f43");
  k.box(0.5, 0.5, 0.66, 0.66, 1.42, 0.1, 0.9);
  k.slides = true;
  k.rod([0.8, 1.42, 0.1], [1.5, 1.46, 0.1], 0.13, 0.11, 8, 0.84);
  k.rod([1.5, 1.46, 0.1], [3.15, 1.56, 0.1], 0.065, 0.055, 8, 0.75);
  k.rod([3.15, 1.56, 0.1], [3.42, 1.58, 0.1], 0.1, 0.1, 8, 0.66, true);
  return k;
}

function chaffee() {
  const k = new Kit(PLAIN);
  runs(k, [1.5, 0.78, 0.06, -0.66, -1.38], 0.33, 1.25, 0.4, [
    [2.18, 0.72],
    [-2.2, 0.66],
  ]);
  k.hull([
    [2.52, 0.86, 1.02],
    [2.15, 0.42, 1.02],
    [-2.2, 0.42, 1.02],
    [-2.5, 0.8, 1.02],
    [-2.3, 1.36, 1.02],
    [1.3, 1.42, 1.02],
  ]);
  shelf(k, -2.45, 2.3, 1.02, 1.0, 1.48);
  k.ball(1.85, 1.2, 0.5, 0.14).rod([1.95, 1.2, 0.5], [2.22, 1.19, 0.5], 0.03, 0.03, 5, STEEL);
  for (const s of both) k.box(0.9, 0.2, 0.34, -0.9, 1.18, s * 1.24, 0.92);
  k.box(0.9, 0.05, 1.3, -1.55, 1.41, 0, 0.76);
  stowage(k, -2.1, 1.44, 0, 1.4);
  return k;
}
function chaffeeTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [0.95, 0.42],
      [0.45, 0.8],
      [-0.6, 0.84],
      [-1.2, 0.52],
    ]),
    [
      [0, 1],
      [0.3, 1],
      [0.64, 0.74],
    ],
  );
  k.box(0.26, 0.44, 0.8, 0.98, 0.34, 0, 0.92);
  k.loft(
    circle(0.32, 9),
    [
      [0.63, 1],
      [0.86, 0.92],
    ],
    0.9,
    [-0.2, -0.36],
  );
  k.rod([-0.85, 0.92, 0], [0.25, 0.98, 0], 0.045, 0.035, 5, STEEL);
  k.slides = true;
  k.rod([1.1, 0.34, 0], [1.6, 0.34, 0], 0.12, 0.1, 8, 0.86);
  k.rod([1.6, 0.34, 0], [3.05, 0.34, 0], 0.07, 0.06, 8, 0.76);
  return k;
}

/** The turret of the last Shermans, with the long 76 mm gun and its muzzle brake. */
function easy8Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.05, 0.5],
      [0.55, 0.9],
      [-0.55, 0.94],
      [-1.55, 0.66],
    ]),
    [
      [0, 0.9],
      [0.34, 1],
      [0.8, 0.8],
    ],
  );
  k.box(0.32, 0.52, 1.0, 1.12, 0.4, 0, 0.92);
  k.loft(
    circle(0.35, 9),
    [
      [0.79, 1],
      [1.02, 0.92],
    ],
    0.9,
    [-0.2, 0.42],
  );
  k.rod([-0.75, 1.12, 0], [0.4, 1.18, 0], 0.045, 0.035, 5, STEEL);
  k.box(0.4, 0.3, 1.1, -1.5, 0.42, 0, "#8a8059");
  k.slides = true;
  k.rod([1.25, 0.4, 0], [1.75, 0.4, 0], 0.14, 0.12, 8, 0.86);
  k.rod([1.75, 0.4, 0], [4.0, 0.4, 0], 0.085, 0.07, 8, 0.76);
  k.rod([4.0, 0.4, 0], [4.35, 0.4, 0], 0.13, 0.12, 8, 0.66, true);
  return k;
}

function centurion() {
  const k = new Kit(PLAIN);
  runs(k, [2.3, 1.4, 0.5, -0.4, -1.3, -2.2], 0.4, 1.36, 0.6, [
    [3.0, 0.8],
    [-3.05, 0.74],
  ]);
  k.hull([
    [3.75, 1.0, 1.08],
    [3.1, 0.48, 1.08],
    [-3.2, 0.48, 1.08],
    [-3.75, 1.0, 1.08],
    [-3.5, 1.52, 1.08],
    [2.1, 1.56, 1.08],
  ]);
  shelf(k, -3.6, 3.4, 1.28, 1.06, 1.69);
  // Plates hang down over the upper half of the wheels.
  for (const s of both) {
    k.box(6.2, 0.52, 0.05, -0.1, 1.0, s * 1.68, 0.96);
    for (const x of [1.4, -0.3, -2.0]) k.box(1.4, 0.28, 0.5, x, 1.44, s * 1.38, 0.9);
  }
  k.box(1.4, 0.06, 1.7, -2.4, 1.56, 0, 0.74);
  return k;
}
function centurionTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.25, 0.62],
      [0.6, 1.06],
      [-0.7, 1.06],
      [-1.7, 0.72],
    ]),
    [
      [0, 0.96],
      [0.34, 1],
      [0.82, 0.84],
    ],
  );
  for (const s of both) k.box(1.3, 0.36, 0.26, -0.2, 0.34, s * 1.12, 0.9);
  k.box(0.6, 0.46, 1.3, -1.85, 0.4, 0, 0.88).box(0.34, 0.56, 1.0, 1.3, 0.4, 0, 0.92);
  k.loft(
    circle(0.38, 9),
    [
      [0.81, 1],
      [1.06, 0.92],
    ],
    0.9,
    [-0.3, 0.42],
  );
  k.slides = true;
  k.rod([1.45, 0.42, 0], [2.0, 0.42, 0], 0.16, 0.13, 8, 0.86);
  k.rod([2.0, 0.42, 0], [5.6, 0.42, 0], 0.1, 0.075, 8, 0.76);
  return k;
}

/** The two-and-a-half-ton lorry that carried nearly everything the United Nations had. */
function gmc() {
  const k = new Kit(PLAIN);
  axle(k, 2.2, 0.46, 0.82);
  axle(k, -1.2, 0.46, 0.8, true);
  axle(k, -2.35, 0.46, 0.8, true);
  k.box(6.3, 0.18, 0.7, -0.2, 0.74, 0, RUBBER);
  k.hull([
    [3.0, 0.78, 0.42],
    [3.0, 1.42, 0.42],
    [1.75, 1.52, 0.56],
    [1.75, 0.78, 0.56],
  ]);
  k.box(0.05, 0.56, 0.72, 3.02, 1.1, 0, STEEL).box(0.12, 0.2, 1.9, 3.3, 0.72, 0, 0.82);
  for (const s of both) {
    guard(k, 2.2, 0.52, s * 0.86, 0.34, 0.6);
    k.rod([2.92, 1.28, s * 0.62], [3.04, 1.28, s * 0.62], 0.1, 0.12, 7, "#d8d2b8", true);
  }
  k.hull([
    [1.8, 0.78, 0.86],
    [1.78, 1.52, 0.86],
    [1.6, 2.1, 0.82],
    [0.75, 2.12, 0.82],
    [0.72, 0.78, 0.86],
  ]);
  k.box(0.06, 0.36, 1.4, 1.72, 1.8, 0, GLASS).box(0.46, 0.34, 1.76, 1.26, 1.78, 0, GLASS);
  bed(k, -3.35, 0.6, 1.06, 1.08);
  tilt(k, -3.3, 0.55, 1.5, 2.8, 1.08, "#7b7651", "#5d5a3f");
  return k;
}

type Edge = [front: number, back: number, y: number, z: number, thick: number];
const [GREY, OLIVE] = ["#b9bdbb", "#5c6146"];
/** A white star between two bars with a red stripe along them, all on blue, as painted since 1947. South Vietnam had the same with
 * yellow bars. */
export const star47 = (r: number, x: number, z: number, along: boolean, bar?: string): Badge => {
  const [l, t] = [r * 1.95, r * 0.1];
  const [a, b] = along ? [l, t] : [t, l];
  const [p, q] = along ? [l * 1.06, r * 0.36] : [r * 0.36, l * 1.06];
  // The blue shows as a rim.
  const blue = "#1f2f57";
  return [
    [circle(r * 1.08, 12).map(([i, j]) => [i + x, j + z]), blue],
    [
      [
        [x - p, z - q],
        [x + p, z - q],
        [x + p, z + q],
        [x - p, z + q],
      ],
      blue,
    ],
    ...starBar(r, x, z, along).map((b, i): Badge[number] => (bar && i > 4 ? [b[0], bar] : b)),
    [
      [
        [x - a, z - b],
        [x + a, z - b],
        [x + a, z + b],
        [x - a, z + b],
      ],
      "#a83226",
    ],
    ...starBar(r, x, z, along).slice(0, 5),
  ];
};

function mustang() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [4.0, 0, 0.36, 0.34],
      [2.6, 0.02, 0.52, 0.42],
      [0.9, 0.02, 0.62, 0.44],
      [-1.0, 0.04, 0.56, 0.4],
      [-3.2, 0.12, 0.3, 0.2],
      [-4.9, 0.18, 0.1, 0.07],
    ],
    10,
    GREY,
  );
  k.rod([4.0, 0, 0], [4.7, 0, 0], 0.34, 0.05, 8, "#a83226");
  blades(k, 4.35, 0, 1.7, 4);
  // The scoop of the radiator under the belly, and a hood like a drop.
  k.hull(
    [
      [0.1, -0.5, 0.3],
      [-0.2, -0.98, 0.28],
      [-1.4, -0.86, 0.24],
      [-2.4, -0.3, 0.2],
    ],
    GREY,
  );
  k.hull(
    [
      [1.15, 0.58, 0.3],
      [0.55, 1.08, 0.26],
      [-0.3, 1.1, 0.26],
      [-1.5, 0.56, 0.2],
    ],
    GLASS,
  );
  k.hull(
    [
      [3.8, 0.34, 0.2],
      [1.2, 0.62, 0.26],
      [1.2, 0.5, 0.26],
      [3.8, 0.24, 0.2],
    ],
    OLIVE,
  );
  const [a, b]: [Edge, Edge] = [
    [1.9, -0.85, -0.42, 0.35, 0.4],
    [0.75, -0.5, -0.05, 5.6, 0.12],
  ];
  panel(k, a, b, GREY);
  panel(k, [-3.5, -4.5, 0.26, 0.08, 0.12], [-3.75, -4.45, 0.26, 2.0, 0.06], GREY);
  tail(k, [-3.1, -4.1, -4.8, -4.95], 0.3, 1.55, GREY);
  // Rockets and tanks of napalm or petrol.
  for (const s of both) {
    k.tube(
      [
        [1.6, -0.72, 0.05, 0.05],
        [1.1, -0.72, 0.24, 0.24],
        [-0.2, -0.72, 0.24, 0.24],
        [-0.9, -0.72, 0.05, 0.05],
      ],
      7,
      GREY,
      s * 2.3,
    );
    for (const z of [3.2, 3.6]) k.rod([1.4, -0.42, s * z], [0, -0.42, s * z], 0.05, 0.05, 5, OLIVE);
  }
  onWings(k, a, b, star47(0.5, 0.45, 3.9, false), [-1]);
  onSides(k, star47(0.34, -2.1, 0.12, true), 0.33, 0.08, -2.1);
  return k;
}
function tail(k: Kit, [a, b, c, d]: number[], low: number, high: number, coat: string | number = 1) {
  k.side(
    [
      [a, low],
      [b, high],
      [c, high],
      [d, low - 0.1],
    ],
    -0.05,
    0.05,
    coat,
  );
}
function shooting() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [5.2, -0.12, 0.08, 0.08],
      [4.2, -0.06, 0.34, 0.34],
      [2.2, 0, 0.6, 0.56],
      [0.2, 0.02, 0.66, 0.66],
      [-2.0, 0.04, 0.6, 0.56],
      [-4.6, 0.12, 0.36, 0.34],
    ],
    11,
    GREY,
  );
  k.rod([-4.6, 0.12, 0], [-4.75, 0.12, 0], 0.32, 0.3, 9, "#3a3936", true);
  k.hull(
    [
      [2.7, 0.5, 0.26],
      [2.1, 0.98, 0.24],
      [1.2, 1.0, 0.24],
      [0.2, 0.62, 0.2],
    ],
    GLASS,
  );
  // Air for the engine goes in beside the wing.
  for (const s of both) {
    k.hull(
      [
        [1.7, -0.36, 0.14],
        [1.6, 0.22, 0.14],
        [-0.6, 0.26, 0.05],
        [-0.6, -0.3, 0.05],
      ],
      GREY,
      s * 0.68,
    );
    k.box(0.04, 0.46, 0.2, 1.68, -0.06, s * 0.68, "#2c2b29");
  }
  const [a, b]: [Edge, Edge] = [
    [1.3, -1.7, -0.2, 0.5, 0.36],
    [0.35, -0.85, 0.12, 5.7, 0.1],
  ];
  panel(k, a, b, GREY);
  for (const s of both)
    k.tube(
      [
        [2.2, 0.06, 0.05, 0.05],
        [1.2, 0.06, 0.32, 0.32],
        [-1.0, 0.06, 0.32, 0.32],
        [-2.4, 0.06, 0.05, 0.05],
      ],
      8,
      GREY,
      s * 5.75,
    );
  panel(k, [-3.2, -4.4, 0.36, 0.1, 0.12], [-3.6, -4.4, 0.36, 2.1, 0.06], GREY);
  tail(k, [-2.7, -3.9, -4.7, -4.7], 0.4, 1.95, GREY);
  onWings(k, a, b, star47(0.52, -0.25, 3.9, false), [-1]);
  onSides(k, star47(0.36, -2.4, 0.1, true), 0.56, 0.05, -2.4);
  return k;
}
/** The four-engined bomber of the big raids on the cities and bridges of the North. */
function superfortress() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [15.0, 0, 0.5, 0.5],
      [14.0, 0.02, 1.2, 1.2],
      [11.5, 0.05, 1.45, 1.45],
      [-3.0, 0.05, 1.45, 1.45],
      [-9.5, 0.6, 0.85, 0.8],
      [-15.1, 1.2, 0.3, 0.26],
    ],
    12,
    GREY,
  );
  k.tube(
    [
      [15.04, 0, 0.46, 0.46],
      [14.1, 0.1, 1.23, 1.18],
      [13.2, 0.16, 1.38, 1.3],
    ],
    12,
    GLASS,
  );
  const [a, b]: [Edge, Edge] = [
    [4.6, -0.7, -0.1, 1.2, 1.0],
    [1.8, -0.6, 1.35, 21.3, 0.3],
  ];
  panel(k, a, b, GREY);
  for (const [z, x, y] of [
    [4.4, 6.4, 0.0],
    [9.4, 5.5, 0.4],
  ])
    for (const s of both) {
      k.tube(
        [
          [x, y, 0.72, 0.72],
          [x - 0.8, y, 0.92, 0.9],
          [x - 3, y, 0.8, 0.76],
          [x - 7, y + 0.1, 0.16, 0.16],
        ],
        8,
        GREY,
        s * z,
      );
      k.rod([x + 0.02, y, s * z], [x + 0.05, y, s * z], 0.56, 0.56, 8, RUBBER);
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2 + 0.4;
        k.rod(
          [x + 0.3, y, s * z],
          [x + 0.28, y + Math.cos(t) * 2.5, s * z + Math.sin(t) * 2.5],
          0.14,
          0.06,
          4,
          RUBBER,
        );
      }
    }
  panel(k, [-11.6, -14.4, 1.2, 0.2, 0.26], [-12.6, -14.4, 1.2, 6.5, 0.12], GREY);
  k.side(
    [
      [-8.4, 1.0],
      [-12.0, 6.2],
      [-14.2, 6.2],
      [-15.0, 1.1],
    ],
    -0.1,
    0.1,
    GREY,
  );
  onWings(k, a, b, star47(1.3, 0.5, 15.5, false), [-1]);
  onSides(k, star47(0.8, -5.5, 0.4, true), 1.25, 0.06, -5.5);
  return k;
}
function yak9() {
  const k = new Kit(PLAIN);
  k.tube([
    [3.5, 0, 0.32, 0.32],
    [2.2, 0.02, 0.5, 0.42],
    [0.6, 0.04, 0.58, 0.42],
    [-1.2, 0.08, 0.46, 0.34],
    [-4.2, 0.18, 0.1, 0.08],
  ]);
  k.rod([3.5, 0, 0], [4.05, 0, 0], 0.32, 0.05, 8, "#a83226");
  blades(k, 3.75, 0, 1.5);
  k.hull(
    [
      [0.8, 0.56, 0.28],
      [0.3, 1.0, 0.22],
      [-0.7, 0.98, 0.22],
      [-1.6, 0.46, 0.2],
    ],
    GLASS,
  );
  k.hull([
    [0.2, -0.46, 0.26],
    [-0.1, -0.76, 0.24],
    [-1.0, -0.7, 0.22],
    [-1.6, -0.3, 0.18],
  ]);
  const [a, b]: [Edge, Edge] = [
    [1.55, -0.65, -0.36, 0.3, 0.36],
    [0.7, -0.3, 0.05, 4.85, 0.1],
  ];
  panel(k, a, b);
  panel(k, [-2.9, -3.8, 0.24, 0.06, 0.1], [-3.1, -3.75, 0.24, 1.7, 0.05]);
  tail(k, [-2.7, -3.4, -4.1, -4.3], 0.3, 1.35);
  onWings(k, a, b, korean(0.46, 0.45, 3.4));
  onSides(k, korean(0.32, -2.0, 0.12), 0.33, 0.08, -2.0);
  return k;
}
/** The mark of the North: a red star on white in a ring of red and blue. */
const korean = (r: number, x: number, z: number): Badge => {
  const ring = (big: number, coat: string): Badge[number] => [
    circle(big, 12).map(([u, v]): [number, number] => [u + x, v + z]),
    coat,
  ];
  return [
    ring(r * 1.2, "#2f4f86"),
    ring(r * 1.05, "#a83226"),
    ring(r * 0.88, "#e9e4d2"),
    ...redStar(r * 0.8, x, z),
  ];
};
function il10() {
  const k = new Kit(PLAIN);
  k.tube([
    [4.7, 0.0, 0.4, 0.36],
    [3.8, 0.02, 0.62, 0.5],
    [1.6, 0.06, 0.8, 0.56],
    [-0.6, 0.1, 0.76, 0.52],
    [-3.4, 0.18, 0.4, 0.28],
    [-6.0, 0.26, 0.12, 0.08],
  ]);
  k.rod([4.7, 0, 0], [5.35, 0, 0], 0.36, 0.06, 8, 0.8);
  blades(k, 5.0, 0, 1.75, 4);
  // One roof over the pilot and the gunner, who looks back.
  k.hull(
    [
      [1.6, 0.76, 0.34],
      [1.0, 1.24, 0.26],
      [-0.7, 1.22, 0.26],
      [-1.3, 0.68, 0.3],
    ],
    GLASS,
  );
  k.rod([-0.9, 1.02, 0], [-2.0, 1.16, 0], 0.04, 0.03, 5, STEEL);
  const [a, b, c]: Edge[] = [
    [2.0, -0.7, -0.5, 0.4, 0.4],
    [1.85, -0.6, -0.48, 2.0, 0.36],
    [0.9, -0.5, -0.02, 6.7, 0.12],
  ];
  panel(k, a, b);
  panel(k, b, c);
  for (const s of both) k.rod([1.6, -0.4, s * 2.7], [2.7, -0.4, s * 2.7], 0.05, 0.04, 5, STEEL);
  panel(k, [-4.3, -5.5, 0.36, 0.1, 0.12], [-4.6, -5.4, 0.36, 2.3, 0.06]);
  tail(k, [-4.1, -5.0, -5.7, -6.05], 0.36, 1.7);
  onWings(k, b, c, korean(0.6, 0.45, 4.6));
  onSides(k, korean(0.38, -3.0, 0.18), 0.33, 0.06, -3.0);
  return k;
}
export const KOREA = {
  t3485: SOVIET.t34,
  t3485Turret: t3485Turret(),
  su76: su76(),
  chaffee: chaffee(),
  chaffeeTurret: chaffeeTurret(),
  easy8: shermanHull(PLAIN),
  easy8Turret: easy8Turret(),
  centurion: centurion(),
  centurionTurret: centurionTurret(),
  gmc: gmc(),
  mustang: mustang(),
  shooting: shooting(),
  superfortress: superfortress(),
  yak9: yak9(),
  il10: il10(),
  ...walkers("korean", "pot"),
  ...walkers("volunteer", "fur"),
};
export const KOREA_MOUNTS: Record<string, Mount> = {
  t3485: { x: 0.45, y: 1.58, muzzle: 4.85, rise: 0.36 },
  su76: { x: 0, y: 0, muzzle: 3.42, rise: 1.58 },
  chaffee: { x: 0.25, y: 1.42, muzzle: 3.05, rise: 0.34 },
  easy8: { x: 0.25, y: 1.88, muzzle: 4.35, rise: 0.4 },
  centurion: { x: 0.3, y: 1.56, muzzle: 5.6, rise: 0.42 },
};
