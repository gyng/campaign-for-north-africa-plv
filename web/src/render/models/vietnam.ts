// Vietnam in 1972. Real sizes, after Wikipedia: T-54 9.0 m over its 100 mm gun x 3.37 x 2.4; PT-76 hull 6.91 x 3.15 x 2.33, 7.63 over
// the barrel; Type 63 carrier 5.48 x 2.98 x 2.58; M41 hull 5.81 x 3.19 x 2.72; M48 9.3 over the barrel x 3.65 x 3.1; M113 4.86 x 2.69 x
// 2.5; M-46 11.73 ready to move, barrel 7.15; ZIL-157 6.93 x 2.32 x 2.74; M35 6.98 x 2.36 x 2.82 to the cab. A-1 11.8 long and 15.3 span,
// A-37 8.6 and 10.9, F-4 19.2 and 11.7, B-52 48.5 and 56.4, MiG-21 14.7 and 7.15. The 105 mm howitzer is the M2A1 of olympic.ts,
// which was renamed M101.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { radial } from "./malaya.ts";
import { walkers } from "./men.ts";
import { type Badge, onSides, onWings, panel, redStar } from "./planes.ts";
import { star47 } from "./korea.ts";
import { type Mount, shelf, stowage } from "./tanks.ts";
import { axle, bed, guard, tilt } from "./wheels.ts";

type Spot = [x: number, y: number];
/** Wheels of one size, a sprocket and an idler, and the belt round them. */
function runs(k: Kit, at: number[], r: number, z: number, wide: number, ends: [Spot, Spot], big = 0.28) {
  for (const s of both) {
    k.track(
      [
        ...ends.map(([x, y]): [number, number, number] => [x, y, big]),
        [at[0], r, r],
        [at[at.length - 1], r, r],
      ],
      s * z,
      wide,
      28,
    );
    for (const x of at) k.wheel(x, r, s * z, r - 0.04, wide * 0.7, s, 0.2);
    for (const [x, y] of ends) k.wheel(x, y, s * z, big - 0.03, wide * 0.5, s, 0.1);
  }
}

/** Low and flat, with a wide gap behind the first of its five big wheels. */
function t54() {
  const k = new Kit(PLAIN);
  runs(k, [2.15, 0.98, 0.02, -0.94, -1.9], 0.42, 1.36, 0.56, [
    [2.85, 0.72],
    [-2.75, 0.66],
  ]);
  k.hull([
    [3.1, 0.86, 1.04],
    [2.65, 0.44, 1.04],
    [-2.6, 0.44, 1.04],
    [-3.0, 0.82, 1.04],
    [-2.95, 1.3, 1.04],
    [2.05, 1.38, 1.04],
  ]);
  shelf(k, -3.0, 3.05, 1.06, 1.0, 1.66);
  // Flat fuel tanks on the right, boxes on the left, and two drums over the tail.
  for (const x of [1.0, -0.15, -1.3]) k.box(1.0, 0.22, 0.46, x, 1.22, 1.36, 0.92);
  k.box(1.5, 0.24, 0.42, 0.7, 1.23, -1.36, 0.9).box(0.9, 0.2, 0.4, -1.3, 1.21, -1.36, 0.88);
  for (const s of both) k.rod([-3.1, 1.32, s * 0.12], [-3.1, 1.32, s * 0.95], 0.27, 0.27, 8, 0.8, true);
  // The board that keeps waves off the driver, folded on the bow.
  k.box(0.06, 0.34, 1.9, 2.62, 1.22, 0, 0.86);
  k.box(1.1, 0.06, 1.6, -2.1, 1.35, 0, 0.74);
  k.rod([2.55, 1.32, 0.86], [2.68, 1.32, 0.86], 0.11, 0.12, 7, "#d8d2b8", true);
  return k;
}
function t54Turret() {
  const k = new Kit(PLAIN);
  // One casting like half an egg.
  k.loft(circle(1.12, 14), [
    [0, 1.0],
    [0.2, 0.98, 0.02],
    [0.48, 0.78],
    [0.7, 0.48, -0.04],
    [0.77, 0.26, -0.06],
  ]);
  for (const [z, r] of [
    [-0.42, 0.3],
    [0.42, 0.28],
  ])
    k.loft(
      circle(r, 8),
      [
        [0.62, 1],
        [0.86, 0.9],
      ],
      0.88,
      [-0.22, z],
    );
  // The gun of the loader, against aircraft.
  k.rod([-0.1, 1.06, 0.42], [0.95, 1.12, 0.42], 0.035, 0.03, 5, STEEL).box(
    0.3,
    0.16,
    0.12,
    -0.1,
    1.04,
    0.42,
    STEEL,
  );
  for (const s of both) k.rod([0.3, 0.42, s * 0.98], [-0.5, 0.42, s * 0.98], 0.025, 0.025, 4, STEEL);
  k.rod([1.05, 0.5, 0.42], [1.2, 0.5, 0.42], 0.13, 0.14, 8, "#d8d2b8", true);
  k.slides = true;
  k.rod([0.9, 0.34, 0], [1.4, 0.36, 0], 0.17, 0.12, 8, 0.88);
  k.rod([1.4, 0.36, 0], [5.35, 0.36, 0], 0.1, 0.08, 8, 0.78);
  // It draws the smoke out of the barrel.
  k.rod([4.75, 0.36, 0], [5.3, 0.36, 0], 0.13, 0.13, 8, 0.72, true);
  return k;
}

/** A boat with tracks. */
function pt76() {
  const k = new Kit(PLAIN);
  runs(k, [2.1, 1.3, 0.5, -0.3, -1.1, -1.9], 0.35, 1.38, 0.36, [
    [2.85, 0.82],
    [-2.8, 0.72],
  ]);
  k.hull([
    [3.45, 1.22, 1.16],
    [2.5, 0.42, 1.16],
    [-2.8, 0.42, 1.16],
    [-3.35, 0.7, 1.16],
    [-3.35, 1.36, 1.16],
    [-2.8, 1.5, 1.16],
    [1.75, 1.5, 1.16],
  ]);
  shelf(k, -3.3, 3.35, 1.16, 1.1, 1.56);
  k.box(0.05, 0.36, 2.0, 2.7, 1.44, 0, 0.88);
  for (const s of both) {
    k.rod([-3.36, 0.95, s * 0.72], [-3.42, 0.95, s * 0.72], 0.24, 0.24, 8, "#3a3936", true);
    k.box(1.2, 0.2, 0.36, -2.3, 1.3, s * 1.34, 0.9);
  }
  k.box(1.3, 0.05, 1.7, -2.0, 1.51, 0, 0.76);
  return k;
}
function pt76Turret() {
  const k = new Kit(PLAIN);
  k.loft(circle(1.02, 10), [
    [0, 1.02],
    [0.1, 1],
    [0.6, 0.66],
    [0.66, 0.6],
  ]);
  k.box(0.86, 0.12, 1.1, -0.2, 0.7, 0, 0.84);
  k.slides = true;
  k.rod([0.72, 0.36, 0], [1.2, 0.37, 0], 0.15, 0.1, 8, 0.86);
  k.rod([1.2, 0.37, 0], [3.35, 0.4, 0], 0.065, 0.055, 8, 0.76);
  k.rod([3.35, 0.4, 0], [3.65, 0.4, 0], 0.09, 0.09, 7, 0.64, true);
  return k;
}
/** The Chinese carrier that Hanoi called K-63. */
function k63() {
  const k = new Kit(PLAIN);
  runs(k, [1.5, 0.5, -0.5, -1.5], 0.38, 1.28, 0.36, [
    [2.25, 0.8],
    [-2.25, 0.7],
  ]);
  k.hull([
    [2.74, 1.16, 1.1],
    [2.05, 0.46, 1.1],
    [-2.4, 0.46, 1.1],
    [-2.72, 0.9, 1.1],
    [-2.6, 1.86, 1.02],
    [1.25, 1.94, 1.02],
  ]);
  for (const s of both) {
    k.box(5.0, 0.62, 0.36, -0.1, 1.38, s * 1.27, 0.95);
    k.rod([2.18, 1.72, s * 0.95], [2.32, 1.7, s * 0.95], 0.1, 0.11, 7, "#d8d2b8", true);
  }
  k.loft(
    circle(0.4, 8),
    [
      [1.93, 1],
      [2.06, 0.9],
    ],
    0.84,
    [0.3, 0],
  );
  // The heavy gun, and the man who stands behind it.
  k.rod([0.3, 2.05, 0], [0.42, 2.3, 0], 0.05, 0.05, 5, STEEL);
  k.rod([0.0, 2.05, 0], [0.0, 2.42, 0], 0.17, 0.19, 6, "#7d8055").ball(0.02, 2.54, 0, 0.13, "#5f6b47");
  k.slides = true;
  k.box(0.5, 0.16, 0.12, 0.42, 2.34, 0, STEEL).rod([0.6, 2.36, 0], [1.75, 2.42, 0], 0.04, 0.035, 5, STEEL);
  return k;
}

function m41() {
  const k = new Kit(PLAIN);
  runs(k, [1.65, 0.86, 0.06, -0.74, -1.54], 0.36, 1.32, 0.5, [
    [2.4, 0.78],
    [-2.4, 0.74],
  ]);
  k.hull([
    [2.9, 0.94, 1.06],
    [2.4, 0.46, 1.06],
    [-2.4, 0.46, 1.06],
    [-2.88, 0.86, 1.06],
    [-2.85, 1.42, 1.06],
    [1.45, 1.46, 1.06],
  ]);
  shelf(k, -2.86, 2.8, 1.18, 1.0, 1.58);
  for (const s of both) {
    k.box(1.3, 0.24, 0.44, 0.0, 1.34, s * 1.32, 0.92).box(1.0, 0.2, 0.4, -1.6, 1.32, s * 1.32, 0.88);
    k.rod([2.5, 1.28, s * 0.82], [2.62, 1.28, s * 0.82], 0.11, 0.12, 7, "#d8d2b8", true);
  }
  k.box(1.5, 0.05, 1.6, -1.95, 1.45, 0, 0.74);
  return k;
}
function m41Turret() {
  const k = new Kit(PLAIN);
  // Long and narrow, with a box behind that balances the gun.
  k.loft(
    mirror([
      [1.1, 0.4],
      [0.5, 0.84],
      [-0.7, 0.86],
      [-1.75, 0.6],
    ]),
    [
      [0, 0.92],
      [0.26, 1],
      [0.72, 0.8],
    ],
  );
  k.box(0.5, 0.42, 1.0, -1.85, 0.4, 0, 0.84);
  k.loft(
    circle(0.34, 9),
    [
      [0.71, 1],
      [0.92, 0.9],
    ],
    0.9,
    [-0.25, 0.36],
  );
  k.rod([-0.7, 0.98, -0.3], [0.5, 1.06, -0.3], 0.045, 0.035, 5, STEEL);
  k.slides = true;
  k.box(0.28, 0.42, 0.7, 1.08, 0.36, 0, 0.9);
  k.rod([1.2, 0.36, 0], [4.05, 0.36, 0], 0.08, 0.065, 8, 0.76);
  k.rod([3.3, 0.36, 0], [3.65, 0.36, 0], 0.11, 0.11, 8, 0.72, true);
  k.box(0.16, 0.14, 0.42, 4.1, 0.36, 0, 0.66);
  return k;
}

/** Its hull and turret are round castings, wider than any other here. */
function m48() {
  const k = new Kit(PLAIN);
  runs(k, [2.25, 1.38, 0.5, -0.38, -1.26, -2.14], 0.4, 1.46, 0.66, [
    [3.0, 0.82],
    [-3.05, 0.78],
  ]);
  k.hull([
    [3.35, 0.96, 0.8],
    [2.75, 0.44, 0.95],
    [-2.8, 0.44, 1.1],
    [-3.4, 0.9, 1.1],
    [-3.45, 1.55, 1.1],
    [-1.2, 1.6, 1.1],
    [1.5, 1.44, 1.1],
    [2.6, 1.3, 0.92],
  ]);
  shelf(k, -3.45, 3.3, 1.24, 1.0, 1.82);
  for (const s of both) {
    k.box(1.5, 0.26, 0.56, 0.3, 1.42, s * 1.48, 0.92).box(1.2, 0.24, 0.56, -1.7, 1.41, s * 1.48, 0.9);
    k.rod([2.9, 1.26, s * 0.78], [3.05, 1.26, s * 0.78], 0.13, 0.14, 7, "#d8d2b8", true);
  }
  for (const x of [-2.0, -2.6, -3.1]) k.box(0.42, 0.05, 1.8, x, 1.61, 0, 0.74);
  return k;
}
function m48Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.55, 0],
      [1.35, 0.55],
      [0.7, 1.06],
      [-0.2, 1.18],
      [-1.0, 0.98],
      [-1.75, 0.6],
      [-1.9, 0],
    ]),
    [
      [0, 0.86],
      [0.24, 1],
      [0.62, 0.8],
      [0.84, 0.56],
    ],
  );
  // The basket behind, full of kit, and the little turret of the commander with its heavy gun.
  k.box(0.5, 0.36, 1.5, -2.05, 0.4, 0, "#77714d");
  k.loft(
    circle(0.42, 9),
    [
      [0.76, 1],
      [1.1, 0.84],
      [1.2, 0.5],
    ],
    0.9,
    [-0.2, 0.36],
  );
  k.rod([0.1, 0.98, 0.36], [1.1, 1.02, 0.36], 0.045, 0.035, 5, STEEL);
  k.box(0.3, 0.4, 0.5, 1.15, 0.98, -0.1, "#4a4a40");
  stowage(k, -1.3, 0.7, 0, 1.2);
  k.slides = true;
  k.box(0.3, 0.5, 0.96, 1.42, 0.4, 0, 0.9);
  k.rod([1.55, 0.42, 0], [5.3, 0.42, 0], 0.11, 0.085, 8, 0.76);
  k.rod([4.3, 0.42, 0], [4.75, 0.42, 0], 0.14, 0.14, 8, 0.72, true);
  k.box(0.2, 0.16, 0.5, 5.36, 0.42, 0, 0.66);
  return k;
}
/** A box of aluminium, with a shield round its gun and men on the roof. */
function m113() {
  const k = new Kit(PLAIN);
  runs(k, [1.4, 0.72, 0.04, -0.64, -1.32], 0.31, 1.14, 0.38, [
    [2.0, 0.68],
    [-2.0, 0.6],
  ]);
  k.hull([
    [2.43, 0.86, 0.98],
    [2.1, 0.42, 0.98],
    [-2.3, 0.42, 0.98],
    [-2.43, 0.9, 0.98],
    [-2.25, 1.84, 0.98],
    [1.45, 1.84, 0.98],
  ]);
  for (const s of both) {
    k.side(
      [
        [2.3, 0.94],
        [1.45, 1.8],
        [-2.25, 1.8],
        [-2.4, 0.94],
      ],
      s > 0 ? 0.96 : -1.33,
      s > 0 ? 1.33 : -0.96,
      0.97,
    );
    k.rod([2.0, 1.36, s * 0.98], [2.14, 1.33, s * 0.98], 0.1, 0.11, 7, "#d8d2b8", true);
  }
  k.box(0.05, 0.56, 2.1, 2.22, 1.16, 0, 0.88);
  k.loft(
    circle(0.42, 8),
    [
      [1.83, 1],
      [1.98, 0.94],
    ],
    0.86,
    [0.15, 0],
  );
  for (const s of both) {
    k.box(0.05, 0.42, 0.42, 0.62, 2.18, s * 0.34, 0.9).box(0.7, 0.4, 0.05, 0.22, 2.17, s * 0.55, 0.9);
    k.rod([-0.9, 1.84, s * 0.55], [-0.9, 2.3, s * 0.55], 0.18, 0.2, 6, "#6f7350").ball(
      -0.88,
      2.44,
      s * 0.55,
      0.15,
      "#5a6040",
    );
  }
  k.rod([0.05, 1.9, 0], [0.05, 2.32, 0], 0.18, 0.2, 6, "#6f7350").ball(0.07, 2.46, 0, 0.15, "#5a6040");
  k.slides = true;
  k.box(0.5, 0.14, 0.12, 0.6, 2.22, 0, STEEL).rod([0.8, 2.24, 0], [1.75, 2.28, 0], 0.04, 0.032, 5, STEEL);
  return k;
}

/** The long 130 mm gun, on its two legs. Its shells went further than those of nearly every gun of the other side. */
function m46() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    for (const z of [0.94, 1.16]) k.wheel(0, 0.52, s * z, 0.52, 0.2, s, 0.32, 0.85);
    k.rod([-0.2, 0.6, s * 0.3], [-4.2, 0.2, s * 1.5], 0.14, 0.1, 6, 0.88);
    k.box(0.2, 0.44, 0.7, -4.25, 0.24, s * 1.5, 0.7);
    k.quad([0.55, 0.55, s * 0.18], [0.35, 0.55, s * 0.95], [0.2, 1.7, s * 0.9], [0.42, 1.7, s * 0.18]);
    k.quad([0.55, 0.55, s * 0.18], [0.42, 1.7, s * 0.18], [0.2, 1.7, s * 0.9], [0.35, 0.55, s * 0.95], 0.8);
  }
  k.box(0.7, 0.3, 1.7, 0, 0.62, 0, 0.8).box(2.0, 0.34, 0.44, 0.0, 0.95, 0, 0.86);
  k.rod([-0.7, 1.48, 0], [1.6, 1.86, 0], 0.13, 0.13, 7, 0.86, true);
  k.slides = true;
  k.box(0.7, 0.44, 0.42, -1.4, 1.04, 0, STEEL);
  k.rod([-1.1, 1.08, 0], [1.6, 1.52, 0], 0.17, 0.15, 8, 0.8);
  k.rod([1.6, 1.52, 0], [5.4, 2.13, 0], 0.13, 0.095, 8, 0.76);
  k.rod([5.4, 2.13, 0], [5.85, 2.2, 0], 0.17, 0.17, 7, 0.64, true);
  return k;
}

/** Three axles of single wheels, and a long nose. It came down the trail in tens of thousands of trips. */
function zil157() {
  const k = new Kit(PLAIN);
  axle(k, 2.3, 0.54, 0.86);
  for (const x of [-1.35, -2.5]) axle(k, x, 0.54, 0.86);
  k.box(6.4, 0.18, 0.7, -0.2, 0.86, 0, RUBBER);
  k.hull([
    [3.05, 0.86, 0.4],
    [3.05, 1.5, 0.38],
    [1.65, 1.66, 0.56],
    [1.65, 0.86, 0.56],
  ]);
  k.box(0.05, 0.5, 0.6, 3.07, 1.18, 0, STEEL).box(0.12, 0.2, 1.9, 3.36, 0.8, 0, 0.82);
  for (const s of both) {
    guard(k, 2.3, 0.62, s * 0.88, 0.36, 0.68);
    k.rod([2.8, 1.3, s * 0.78], [2.94, 1.3, s * 0.78], 0.11, 0.13, 7, "#d8d2b8", true);
  }
  k.hull([
    [1.7, 0.86, 0.88],
    [1.66, 1.66, 0.88],
    [1.46, 2.22, 0.84],
    [0.56, 2.26, 0.84],
    [0.5, 0.86, 0.88],
  ]);
  k.box(0.06, 0.38, 1.46, 1.6, 1.94, 0, GLASS).box(0.5, 0.36, 1.8, 1.06, 1.92, 0, GLASS);
  bed(k, -3.45, 0.35, 1.18, 1.1);
  tilt(k, -3.4, 0.3, 1.6, 2.74, 1.1, "#6d7048", "#4f5236");
  // Branches against the eyes of pilots.
  for (const [x, z] of [
    [-0.4, 0.5],
    [-1.5, -0.4],
    [-2.7, 0.3],
    [2.3, 0.1],
  ])
    k.ball(x, x > 0 ? 1.6 : 2.72, z, 0.34, "#4d6b36", 0.6);
  return k;
}
function m35() {
  const k = new Kit(PLAIN);
  axle(k, 2.35, 0.54, 0.88);
  axle(k, -1.3, 0.54, 0.84, true);
  axle(k, -2.5, 0.54, 0.84, true);
  k.box(6.5, 0.2, 0.72, -0.15, 0.9, 0, RUBBER);
  // A flat bonnet with square shoulders over the wheels.
  k.hull([
    [3.15, 0.9, 0.5],
    [3.15, 1.58, 0.5],
    [1.7, 1.7, 0.6],
    [1.7, 0.9, 0.6],
  ]);
  k.box(0.05, 0.56, 0.84, 3.17, 1.24, 0, STEEL).box(0.14, 0.24, 2.1, 3.42, 0.84, 0, 0.82);
  for (const s of both) {
    k.side(
      [
        [3.2, 1.05],
        [2.95, 1.3],
        [1.85, 1.3],
        [1.5, 0.95],
        [1.5, 0.88],
        [1.85, 1.2],
        [2.9, 1.2],
        [3.1, 1.0],
      ],
      s > 0 ? 0.56 : -1.16,
      s > 0 ? 1.16 : -0.56,
      0.93,
    );
    k.rod([3.1, 1.42, s * 0.76], [3.24, 1.42, s * 0.76], 0.11, 0.13, 7, "#d8d2b8", true);
  }
  k.hull([
    [1.72, 0.9, 0.94],
    [1.7, 1.7, 0.94],
    [1.56, 2.3, 0.9],
    [0.64, 2.32, 0.9],
    [0.6, 0.9, 0.94],
  ]);
  k.box(0.06, 0.4, 1.54, 1.66, 1.98, 0, GLASS).box(0.5, 0.36, 1.92, 1.14, 1.96, 0, GLASS);
  bed(k, -3.5, 0.45, 1.24, 1.16);
  tilt(k, -3.45, 0.4, 1.68, 2.82, 1.16, "#6f6d49", "#53523a");
  return k;
}

type Edge = [front: number, back: number, y: number, z: number, thick: number];
/** Brown and two greens above, pale grey below, as American and South Vietnamese aircraft were painted for this war. */
const [TAN, LEAF, DEEP, PALE] = ["#8f7a55", "#5f6b41", "#3f4d33", "#b8bcb6"];
/** Patches of the other colours, laid over a wing. */
const patches = (list: [number, number, number, number, string][]): Badge =>
  list.map(([x, z, l, w, coat]): Badge[number] => [
    circle(1, 7, 0.3).map(([a, b]): [number, number] => [x + a * l, z + b * w]),
    coat,
  ]);
/** A fin, or one of a pair. */
function fin(k: Kit, outline: Spot[], coat: string, z = 0, thick = 0.07) {
  k.side(outline, z - thick, z + thick, coat);
}
/** A yellow bar on each side of a white star, as the aircraft of South Vietnam had, with red edges. */
const south = (r: number, x: number, z: number, along: boolean): Badge => star47(r, x, z, along, "#d2ab3a");

function skyraider() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [4.0, 0, 0.78, 0.74],
      [2.6, 0, 0.86, 0.8],
      [0.6, 0.02, 0.88, 0.62],
      [-2.4, 0.16, 0.56, 0.36],
      [-6.4, 0.34, 0.14, 0.1],
    ],
    11,
    LEAF,
  );
  radial(k, 4.1, 0, 0, 0.72, 0.4, 2.05);
  k.hull(
    [
      [1.5, 0.76, 0.34],
      [1.0, 1.42, 0.28],
      [-0.1, 1.46, 0.28],
      [-1.2, 0.7, 0.26],
    ],
    GLASS,
  );
  const [a, b, c]: Edge[] = [
    [2.1, -1.0, -0.5, 0.5, 0.46],
    [1.95, -0.9, -0.46, 2.4, 0.42],
    [1.35, -0.35, 0.18, 7.6, 0.16],
  ];
  panel(k, a, b, TAN);
  panel(k, b, c, LEAF);
  onWings(
    k,
    b,
    c,
    patches([
      [0.6, 4.2, 1.3, 0.9, TAN],
      [0.7, 6.6, 1.2, 0.5, DEEP],
    ]),
  );
  // It carried as much as a bomber of the war before.
  for (const s of both) {
    k.tube(
      [
        [1.9, -1.02, 0.06, 0.06],
        [1.2, -1.02, 0.26, 0.26],
        [-0.6, -1.02, 0.26, 0.26],
        [-1.4, -1.02, 0.05, 0.05],
      ],
      7,
      "#5d6248",
      s * 2.2,
    );
    for (const z of [3.4, 4.2, 5.0, 5.8])
      k.rod([1.4, -0.46 + z * 0.05, s * z], [-0.2, -0.46 + z * 0.05, s * z], 0.13, 0.12, 6, "#5d6248", true);
  }
  panel(k, [-4.6, -6.1, 0.42, 0.12, 0.14], [-5.0, -6.0, 0.42, 2.9, 0.08], LEAF);
  fin(
    k,
    [
      [-4.0, 0.5],
      [-5.3, 2.5],
      [-6.3, 2.5],
      [-6.7, 0.3],
    ],
    DEEP,
  );
  onWings(k, b, c, south(0.5, 0.55, 5.4, false), [-1]);
  onSides(k, south(0.34, -2.8, 0.2, true), 0.42, 0.08, -2.8);
  return k;
}
function dragonfly() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [4.4, -0.16, 0.12, 0.14],
      [3.5, -0.08, 0.42, 0.56],
      [2.0, 0, 0.62, 0.78],
      [-0.4, 0.02, 0.6, 0.72],
      [-2.4, 0.2, 0.34, 0.34],
      [-4.2, 0.36, 0.12, 0.1],
    ],
    10,
    TAN,
  );
  // Two men side by side under a wide hood.
  k.hull(
    [
      [2.6, 0.44, 0.5],
      [1.9, 1.0, 0.44],
      [0.7, 1.02, 0.44],
      [-0.1, 0.56, 0.4],
    ],
    GLASS,
  );
  for (const s of both) {
    k.tube(
      [
        [1.5, -0.06, 0.34, 0.3],
        [0.4, -0.06, 0.4, 0.36],
        [-1.3, 0, 0.32, 0.28],
        [-1.9, 0.02, 0.22, 0.2],
      ],
      8,
      LEAF,
      s * 0.82,
    );
    k.rod([1.52, -0.06, s * 0.82], [1.54, -0.06, s * 0.82], 0.26, 0.26, 8, "#2c2b29", true);
  }
  const [a, b]: [Edge, Edge] = [
    [1.1, -1.0, -0.14, 0.7, 0.3],
    [0.75, -0.65, 0.12, 5.2, 0.14],
  ];
  panel(k, a, b, LEAF);
  onWings(
    k,
    a,
    b,
    patches([
      [0.1, 2.4, 1.0, 0.8, TAN],
      [0.1, 4.5, 0.8, 0.5, DEEP],
    ]),
  );
  for (const s of both) {
    k.tube(
      [
        [1.7, 0.12, 0.05, 0.05],
        [0.9, 0.12, 0.25, 0.25],
        [-0.8, 0.12, 0.25, 0.25],
        [-1.5, 0.12, 0.05, 0.05],
      ],
      7,
      TAN,
      s * 5.25,
    );
    for (const z of [2.0, 3.0])
      k.rod([0.9, -0.42, s * z], [-0.8, -0.42, s * z], 0.17, 0.12, 6, "#5d6248", true);
  }
  fin(
    k,
    [
      [-2.6, 0.4],
      [-3.5, 1.9],
      [-4.2, 1.9],
      [-4.4, 0.3],
    ],
    LEAF,
  );
  panel(k, [-3.2, -4.1, 0.9, 0.04, 0.1], [-3.5, -4.1, 0.9, 2.1, 0.06], TAN);
  onWings(k, a, b, south(0.36, 0.05, 3.6, false), [-1]);
  onSides(k, south(0.26, -1.9, 0.18, true), 0.42, 0.06, -1.9);
  return k;
}
/** Bent wings, a drooping tail, and two engines that smoked. */
export function phantom(
  leaf = LEAF,
  tan = TAN,
  deep = DEEP,
  badge = (r: number, x: number, z: number, along: boolean) => star47(r, x, z, along),
) {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [9.6, -0.3, 0.06, 0.06],
      [8.2, -0.22, 0.46, 0.42],
      [6.0, 0, 0.78, 0.62],
      [2.5, 0.12, 0.92, 0.72],
      [-2.0, 0.1, 0.8, 1.0],
      [-5.0, 0.2, 0.6, 0.8],
      [-8.2, 0.5, 0.26, 0.22],
    ],
    11,
    leaf,
  );
  k.tube(
    [
      [9.62, -0.3, 0.04, 0.04],
      [8.7, -0.25, 0.34, 0.3],
      [8.1, -0.22, 0.48, 0.44],
    ],
    9,
    "#33352f",
  );
  k.hull(
    [
      [6.6, 0.58, 0.36],
      [5.7, 1.24, 0.32],
      [3.4, 1.34, 0.32],
      [2.3, 0.9, 0.3],
    ],
    GLASS,
  );
  for (const s of both) {
    // The air goes in through a box behind a flat plate.
    k.hull(
      [
        [3.8, -0.6, 0.3],
        [3.8, 0.62, 0.3],
        [-3.8, 0.5, 0.36],
        [-3.8, -0.5, 0.36],
      ],
      tan,
      s * 0.98,
    );
    k.box(0.05, 1.0, 0.46, 3.84, 0, s * 1.0, "#24231f").box(0.9, 1.1, 0.05, 4.1, 0, s * 0.72, leaf);
    k.rod([-3.8, -0.05, s * 0.72], [-5.6, 0.0, s * 0.66], 0.52, 0.46, 9, "#4a4844", true);
  }
  const [a, b, c]: Edge[] = [
    [2.4, -4.0, -0.42, 1.0, 0.36],
    [-1.2, -4.5, -0.4, 4.1, 0.2],
    [-3.0, -4.9, 0.0, 5.85, 0.08],
  ];
  panel(k, a, b, tan);
  panel(k, b, c, leaf);
  onWings(
    k,
    a,
    b,
    patches([
      [-1.6, 2.4, 1.9, 0.9, deep],
      [-3.2, 3.5, 1.0, 0.7, leaf],
    ]),
  );
  // The tail planes slope down.
  panel(k, [-6.0, -8.2, 0.42, 0.2, 0.14], [-7.6, -9.0, -0.35, 2.7, 0.06], PALE);
  fin(
    k,
    [
      [-4.4, 0.7],
      [-7.4, 2.7],
      [-9.0, 2.75],
      [-9.0, 0.6],
    ],
    deep,
  );
  for (const s of both) {
    k.tube(
      [
        [2.2, -1.05, 0.05, 0.05],
        [1.0, -1.05, 0.3, 0.3],
        [-3.2, -1.05, 0.3, 0.3],
        [-4.2, -1.05, 0.06, 0.06],
      ],
      7,
      PALE,
      s * 3.4,
    );
    for (const z of [1.8, 2.3]) k.rod([0.8, -1.0, s * z], [-1.4, -1.0, s * z], 0.2, 0.16, 6, "#5d6248", true);
  }
  onWings(k, a, b, badge(0.46, -2.6, 3.3, false), [-1]);
  onSides(k, badge(0.36, 0.2, 0.1, true), 1.31, 0.02, 0.2);
  return k;
}
/** Eight engines, and a wing of fifty-six metres. Three together laid their bombs over a box of about a kilometre by two or three. */
export function stratofortress(leaf = LEAF, tan = TAN, deep = DEEP) {
  const k = new Kit(PLAIN);
  const NIGHT = "#2b2c2b";
  k.tube(
    [
      [24, -0.3, 0.3, 0.3],
      [22.6, -0.1, 1.2, 1.1],
      [19.5, 0.1, 1.9, 1.5],
      [-6, 0.1, 1.9, 1.5],
      [-17, 0.7, 1.1, 0.9],
      [-23.8, 1.2, 0.5, 0.45],
    ],
    12,
    leaf,
  );
  k.box(28, 0.7, 2.2, 5.5, -1.62, 0, NIGHT);
  k.hull(
    [
      [22.4, 0.9, 0.7],
      [21.2, 1.86, 0.8],
      [20.3, 1.96, 0.8],
      [20.3, 1.2, 1.0],
    ],
    GLASS,
  );
  const [a, b]: [Edge, Edge] = [
    [11, 0.4, 1.5, 1.2, 1.3],
    [-9.4, -12.0, 1.0, 28.2, 0.3],
  ];
  panel(k, a, b, leaf);
  onWings(
    k,
    a,
    b,
    patches([
      [2.6, 6, 4.2, 2.6, tan],
      [-3.0, 14.5, 3.0, 2.8, deep],
      [-7.4, 22, 2.6, 2.6, tan],
    ]),
  );
  // Two engines in each of four pods, hung out before the wing.
  for (const [z, x] of [
    [10.4, 7.0],
    [18.0, 1.6],
  ])
    for (const s of both) {
      for (const d of [-0.62, 0.62]) {
        k.tube(
          [
            [x, 0.05, 0.5, 0.5],
            [x - 1.2, 0.05, 0.66, 0.62],
            [x - 3.6, 0.1, 0.56, 0.52],
            [x - 4.6, 0.12, 0.36, 0.34],
          ],
          8,
          NIGHT,
          s * z + d,
        );
        k.rod([x + 0.01, 0.05, s * z + d], [x + 0.04, 0.05, s * z + d], 0.4, 0.4, 8, "#6d6b66", true);
      }
      k.side(
        [
          [x - 0.8, 0.5],
          [x - 2.2, 1.4],
          [x - 6.4, 1.3],
          [x - 3.8, 0.5],
        ],
        s * z - 0.1,
        s * z + 0.1,
        deep,
      );
    }
  // Tanks near the tips.
  for (const s of both)
    k.tube(
      [
        [-1.4, 0.3, 0.05, 0.05],
        [-2.8, 0.3, 0.42, 0.42],
        [-7.0, 0.3, 0.42, 0.42],
        [-8.6, 0.3, 0.06, 0.06],
      ],
      7,
      NIGHT,
      s * 23.4,
    );
  // Bombs on racks under the wing root.
  for (const s of both)
    for (const y of [-0.05, -0.5])
      k.rod([6.4, y, s * 4.6], [0.6, y, s * 4.6], 0.36, 0.36, 6, "#5d6248", true);
  panel(k, [-17.6, -21.8, 1.4, 0.6, 0.5], [-21.6, -23.6, 1.6, 7.9, 0.2], deep);
  fin(
    k,
    [
      [-13.6, 1.6],
      [-19.4, 8.9],
      [-22.0, 8.9],
      [-23.6, 1.6],
    ],
    NIGHT,
    0,
    0.16,
  );
  return k;
}
function mig21() {
  const k = new Kit(PLAIN);
  const SILVER = "#b9bdbb";
  // A pipe with a cone in its mouth.
  k.tube(
    [
      [5.6, 0, 0.44, 0.44],
      [4.4, 0, 0.58, 0.56],
      [1.0, 0.02, 0.66, 0.6],
      [-3.0, 0.02, 0.64, 0.62],
      [-6.0, 0.02, 0.5, 0.5],
    ],
    11,
    SILVER,
  );
  k.rod([5.62, 0, 0], [5.64, 0, 0], 0.4, 0.4, 9, "#2c2b29", true);
  k.rod([5.55, 0, 0], [6.4, 0, 0], 0.26, 0.03, 8, "#4f6b57");
  k.rod([5.3, -0.42, 0], [7.35, -0.42, 0], 0.03, 0.02, 4, STEEL);
  k.rod([-6.0, 0.02, 0], [-6.2, 0.02, 0], 0.44, 0.4, 9, "#3a3936", true);
  k.hull(
    [
      [3.7, 0.5, 0.3],
      [2.9, 1.0, 0.27],
      [1.8, 0.98, 0.26],
      [-1.6, 0.68, 0.2],
    ],
    GLASS,
  );
  k.box(3.2, 0.36, 0.44, -0.2, 0.66, 0, SILVER);
  const [a, b]: [Edge, Edge] = [
    [1.3, -3.4, -0.02, 0.55, 0.22],
    [-2.7, -3.35, -0.02, 3.57, 0.06],
  ];
  panel(k, a, b, SILVER);
  panel(k, [-4.4, -5.9, 0, 0.45, 0.12], [-5.9, -6.9, 0, 1.85, 0.05], SILVER);
  fin(
    k,
    [
      [-2.6, 0.55],
      [-5.3, 2.6],
      [-6.6, 2.6],
      [-6.2, 0.4],
    ],
    SILVER,
  );
  fin(
    k,
    [
      [-3.6, -0.5],
      [-4.2, -1.0],
      [-5.6, -1.0],
      [-5.6, -0.4],
    ],
    SILVER,
  );
  for (const s of both) k.rod([0.4, -0.3, s * 2.0], [-2.4, -0.3, s * 2.0], 0.08, 0.07, 6, "#e4e2d6", true);
  onWings(k, a, b, northern(0.4, -2.3, 1.9));
  onSides(k, northern(0.32, -2.2, 0.05), 0.62, 0.02, -2.2);
  return k;
}
/** The mark of the air force of the North: a yellow star on red, in a yellow ring, with a red bar to each side. */
const northern = (r: number, x: number, z: number): Badge => {
  const ring = (big: number, coat: string): Badge[number] => [
    circle(big, 12).map(([u, v]): [number, number] => [u + x, v + z]),
    coat,
  ];
  const bar = (l: number, w: number, coat: string): Badge[number] => [
    [
      [x - l, z - w],
      [x + l, z - w],
      [x + l, z + w],
      [x - l, z + w],
    ],
    coat,
  ];
  return [
    bar(r * 1.9, r * 0.42, "#d2ab3a"),
    bar(r * 1.75, r * 0.28, "#a83226"),
    ring(r * 1.1, "#d2ab3a"),
    ring(r * 0.94, "#a83226"),
    ...redStar(r * 0.8, x, z).map(([shape]): Badge[number] => [shape, "#d2ab3a"]),
  ];
};

export const VIETNAM = {
  t54: t54(),
  t54Turret: t54Turret(),
  pt76: pt76(),
  pt76Turret: pt76Turret(),
  k63: k63(),
  m41: m41(),
  m41Turret: m41Turret(),
  m48: m48(),
  m48Turret: m48Turret(),
  m113: m113(),
  m46: m46(),
  zil157: zil157(),
  m35: m35(),
  skyraider: skyraider(),
  dragonfly: dragonfly(),
  phantom: phantom(),
  stratofortress: stratofortress(),
  mig21: mig21(),
  ...walkers("pith", "pith"),
  ...walkers("bush", "bush"),
  ...walkers("arvn", "m1"),
};
export const VIETNAM_MOUNTS: Record<string, Mount> = {
  t54: { x: 0.35, y: 1.36, muzzle: 5.35, rise: 0.36 },
  pt76: { x: 0.55, y: 1.5, muzzle: 3.65, rise: 0.4 },
  k63: { x: 0, y: 0, muzzle: 1.75, rise: 2.42 },
  m41: { x: 0.1, y: 1.45, muzzle: 4.18, rise: 0.36 },
  m48: { x: 0.35, y: 1.5, muzzle: 5.46, rise: 0.42 },
  m113: { x: 0, y: 0, muzzle: 1.75, rise: 2.28 },
  m46: { x: 0, y: 0, muzzle: 5.85, rise: 2.2 },
};
