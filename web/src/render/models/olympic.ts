// What the plans for Kyushu in 1945 counted on. Real sizes: M26 Pershing hull 6.33 x 3.51 x 2.78 m, DUKW 9.45 x 2.5 x 2.7,
// 105 mm M2A1 howitzer with a barrel of 2.57, Type 3 Chi-Nu 5.64 x 2.41 x 2.68 with a 75 mm gun of 2.85, F4U Corsair 10.2
// long and 12.5 span, Ki-84 9.92 and 11.24. North American B-25J 16.13 and 20.6, Mitsubishi Ki-67 18.7 and 22.5.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, WAVES, both, circle, mirror } from "./kit.ts";
import { JAPAN } from "./japan.ts";
import { radial } from "./malaya.ts";
import { type Badge, blades, onSides, onWings, panel, starBar, sun } from "./planes.ts";
import { type Mount, shelf } from "./tanks.ts";
import { axle } from "./wheels.ts";

const NAVY = "#2f3f58";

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
  // On top the star was only on the left wing.
  onWings(
    k,
    [2.15, -0.45, -0.82, 1.9, 0.44],
    [1.1, -0.35, 0.12, 6.2, 0.13],
    starBar(0.56, 0.62, 4.2, false),
    [-1],
  );
  onSides(k, starBar(0.4, -1.9, 0.14, true), 0.44, 0.08, -1.9);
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
  onWings(k, [1.75, -0.6, -0.24, 2.1, 0.34], [0.9, -0.25, 0.1, 5.6, 0.1], sun(0.52, 0.72, 4.0));
  onSides(k, sun(0.36, -2.4, 0.15), 0.31, 0.08, -2.4);
  return k;
}

/** The Mitchell of the squadrons on Okinawa: eight guns in a blunt nose, and two fins. */
function b25() {
  const k = new Kit(PLAIN);
  // Deep and flat-sided, with the tail gunner at the very end.
  k.tube(
    [
      [6.6, -0.12, 0.24, 0.22],
      [6.2, -0.1, 0.56, 0.48],
      [4.9, 0, 0.94, 0.7],
      [2.6, 0.06, 1.06, 0.74],
      [-2.4, 0.08, 1.0, 0.72],
      [-6.2, 0.3, 0.66, 0.52],
      [-8.9, 0.42, 0.44, 0.34],
    ],
    11,
  );
  for (const y of [-0.34, -0.14, 0.06, 0.26])
    for (const s of both) k.rod([5.9, y, s * 0.2], [6.95, y, s * 0.2], 0.045, 0.04, 4, STEEL);
  for (const s of both)
    for (const y of [-0.2, 0.1]) k.rod([4.0, y, s * 0.86], [5.2, y, s * 0.86], 0.09, 0.05, 5, STEEL, true);
  k.hull(
    [
      [4.9, 0.76, 0.52],
      [4.2, 1.36, 0.42],
      [2.9, 1.4, 0.42],
      [2.5, 1.02, 0.52],
    ],
    GLASS,
  );
  for (const x of [3.9, 3.3]) k.box(0.08, 0.42, 0.92, x, 1.2, 0, 0.92);
  k.ball(1.7, 1.22, 0, 0.5, GLASS, 0.8);
  for (const s of both) k.rod([1.9, 1.38, s * 0.14], [2.9, 1.46, s * 0.14], 0.04, 0.035, 4, STEEL);
  k.hull(
    [
      [-8.4, 0.72, 0.36],
      [-8.7, 1.12, 0.26],
      [-9.3, 1.06, 0.24],
      [-9.45, 0.3, 0.3],
      [-8.8, 0.1, 0.34],
    ],
    GLASS,
  );
  for (const s of both) k.rod([-9.2, 0.5, s * 0.12], [-9.9, 0.5, s * 0.12], 0.035, 0.03, 4, STEEL);
  // Up as far as the engines, and level beyond them.
  const [root, bend, end]: Parameters<typeof panel>[1][] = [
    [2.1, -1.35, 0.02, 0.5, 0.62],
    [1.95, -1.2, 0.3, 3.2, 0.54],
    [1.0, -0.4, 0.26, 9.8, 0.14],
  ];
  panel(k, root, bend);
  panel(k, bend, end);
  panel(k, end, [0.7, -0.15, 0.26, 10.3, 0.06]);
  radial(k, 3.7, -0.02, 2.95, 0.78, 6.6, 1.9);
  onWings(k, bend, end, starBar(0.72, 0.4, 7.6, false), [-1]);
  onSides(k, starBar(0.44, -5.0, 0.24, true), 0.62, 0.05, -5.0);
  panel(k, [-6.6, -8.5, 0.86, 0.1, 0.2], [-6.8, -8.3, 0.86, 3.3, 0.14]);
  for (const s of both)
    k.side(
      [
        [-6.2, 0.5],
        [-6.6, 1.7],
        [-7.3, 2.3],
        [-8.4, 2.25],
        [-8.9, 1.2],
        [-8.5, 0.0],
        [-7.0, -0.1],
      ],
      s * 3.3 - 0.07,
      s * 3.3 + 0.07,
    );
  return k;
}
/** The Hiryu, slim and quick, and by 1945 more often sent out on one way. */
function ki67() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.0, -0.05, 0.6, 0.52],
      [5.0, 0, 0.88, 0.68],
      [2.0, 0.02, 0.94, 0.72],
      [-2.6, 0.12, 0.84, 0.66],
      [-6.6, 0.32, 0.46, 0.36],
      [-10.1, 0.5, 0.26, 0.2],
    ],
    11,
  );
  k.tube(
    [
      [8.1, -0.12, 0.18, 0.16],
      [7.75, -0.1, 0.42, 0.36],
      [6.95, -0.05, 0.62, 0.53],
    ],
    9,
    GLASS,
  );
  k.rod([7.4, -0.08, 0], [7.47, -0.08, 0], 0.52, 0.5, 9, 1);
  k.hull(
    [
      [6.2, 0.64, 0.46],
      [5.6, 1.26, 0.36],
      [3.4, 1.34, 0.36],
      [2.7, 0.9, 0.48],
    ],
    GLASS,
  );
  for (const x of [5.2, 4.5, 3.8]) k.box(0.08, 0.44, 0.8, x, 1.12, 0, 0.92);
  k.ball(-1.9, 1.0, 0, 0.52, GLASS, 0.9);
  k.rod([-2.1, 1.2, 0], [-3.3, 1.4, 0], 0.055, 0.04, 4, STEEL);
  // A blister on each side for a gun, and glass at the tail.
  for (const s of both) k.ball(-4.3, 0.3, s * 0.42, 0.42, GLASS, 0.9);
  k.rod([-10.05, 0.5, 0], [-10.5, 0.5, 0], 0.26, 0.14, 7, GLASS);
  const [root, mid, tip]: Parameters<typeof panel>[1][] = [
    [2.5, -1.5, -0.1, 0.5, 0.58],
    [2.3, -1.4, -0.02, 3.0, 0.52],
    [0.95, -0.35, 0.6, 10.7, 0.14],
  ];
  panel(k, root, mid);
  panel(k, mid, tip);
  panel(k, tip, [0.6, -0.1, 0.63, 11.25, 0.05]);
  radial(k, 4.3, -0.14, 2.9, 0.78, 6.0, 1.8);
  const ring = (r: number, x: number, z: number): Badge => [
    [sun(r * 1.16, x, z)[0][0], "#e9e4d2"],
    ...sun(r, x, z),
  ];
  onWings(k, mid, tip, ring(0.86, 0.35, 8.0));
  onSides(k, ring(0.42, -6.2, 0.3), 0.42, 0.07, -6.2);
  panel(k, [-7.4, -9.4, 0.62, 0.1, 0.18], [-8.1, -9.2, 0.62, 4.3, 0.08]);
  k.side(
    [
      [-6.6, 0.6],
      [-8.2, 3.1],
      [-8.8, 3.5],
      [-9.5, 3.3],
      [-9.9, 0.5],
    ],
    -0.08,
    0.08,
  );
  return k.own("#4b573d");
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
  b25: b25(),
  ki67: ki67(),
};
export const OLYMPIC_MOUNTS: Record<string, Mount> = {
  pershing: { x: 0.45, y: 1.5, muzzle: 5.1, rise: 0.38 },
  howitzer: { x: 0, y: 0, muzzle: 2.0, rise: 1.13 },
  chinu: { x: 0.1, y: 1.53, muzzle: 3.42, rise: 0.4 },
};
