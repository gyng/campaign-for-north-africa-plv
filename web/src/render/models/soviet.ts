// The Red Army of 1941, and the horses that drew most of the German one. Sizes are the real ones: T-34 M1941 5.92 m of
// hull x 3.00 x 2.45, KV-1 6.75 x 3.32 x 2.71, BT-7 5.66 x 2.23 x 2.42, BA-10 4.65 x 2.07 x 2.21, GAZ-AA 5.35 x 2.04 x 1.97.
// 76 mm F-22: barrel 3.9 m, 1.7 high. 45 mm 53-K: barrel 2.1 m, 1.2 high and 1.4 wide.
import { type Mount, shelf } from "./tanks.ts";
import { GLASS, Kit, PLAIN, RUBBER, STEEL, WOOD, both, circle, mirror } from "./kit.ts";

/** Big wheels that carry the track on their backs, as on every tank of Christie's. */
function christie(k: Kit, at: number[], r: number, z: number, wide: number, front: number, back: number) {
  for (const s of both) {
    k.track(
      [
        [front, 0.72, 0.27],
        [back, 0.66, 0.3],
        [at[0], r, r],
        [at[at.length - 1], r, r],
        [0, r, r],
      ],
      s * z,
      wide,
      30,
    );
    for (const x of at) k.wheel(x, r + 0.03, s * z, r - 0.02, wide * 0.72, s, 0.2);
    k.wheel(front, 0.72, s * z, 0.24, wide * 0.6, s, 0.14).wheel(back, 0.66, s * z, 0.28, wide * 0.6, s, 0.1);
  }
}

function t34() {
  const k = new Kit(PLAIN);
  christie(k, [1.62, 0.72, -0.22, -1.14, -1.98], 0.415, 1.22, 0.52, 2.42, -2.6);
  k.hull([
    [2.78, 0.98, 0.95],
    [2.35, 0.44, 0.95],
    [-2.3, 0.44, 0.95],
    [-2.85, 0.95, 0.95],
    [-2.6, 1.1, 0.95],
    [2.6, 1.12, 0.95],
  ]);
  // Every plate slopes: nose, sides over the tracks, and tail.
  k.hull([
    [2.86, 0.98, 1.44],
    [1.36, 1.58, 1.02],
    [-1.55, 1.58, 1.02],
    [-2.78, 1.12, 1.3],
    [-2.86, 0.98, 1.44],
  ]);
  shelf(k, -2.9, 2.9, 0.98, 0.94, 1.5);
  // The driver's hatch in the nose, and the machine gun beside it.
  k.hull(
    [
      [2.12, 1.33, 0.3],
      [1.58, 1.55, 0.3],
      [1.6, 1.62, 0.3],
      [2.14, 1.4, 0.3],
    ],
    0.86,
    -0.38,
  );
  k.ball(1.92, 1.38, 0.48, 0.16, 0.9).rod([2.0, 1.4, 0.48], [2.34, 1.44, 0.48], 0.035, 0.03, 5, STEEL);
  k.rod([2.36, 1.3, -0.72], [2.48, 1.3, -0.72], 0.1, 0.12, 7, "#d8d2b8", true);
  k.box(0.95, 0.05, 1.3, -1.15, 1.6, 0, 0.78).box(0.42, 0.04, 1.2, -1.95, 1.44, 0, 0.72);
  for (const s of both) {
    k.rod([-2.5, 1.2, s * 0.42], [-2.82, 1.1, s * 0.42], 0.1, 0.1, 6, "#5b4a3c", true);
    // Spare fuel in drums on the slope behind the turret.
    k.rod([-0.7, 1.32, s * 1.3], [-1.6, 1.32, s * 1.3], 0.18, 0.18, 8, 0.88, true);
  }
  k.box(1.5, 0.12, 0.12, 0.5, 1.28, -1.36, WOOD);
  return k;
}
function t34Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.0, 0.36],
      [0.5, 0.78],
      [-0.4, 0.82],
      [-1.2, 0.5],
    ]),
    [
      [0, 1],
      [0.56, 0.74],
    ],
  );
  // One broad hatch for both men, which hid everything ahead when it was open.
  k.hull(
    [
      [0.05, 0.56, 0.42],
      [0.02, 0.63, 0.4],
      [-0.72, 0.62, 0.36],
      [-0.75, 0.55, 0.38],
    ],
    0.86,
  );
  k.rod([0.26, 0.5, 0.28], [0.26, 0.72, 0.28], 0.07, 0.07, 6, STEEL, true);
  k.box(0.3, 0.36, 0.44, 0.92, 0.29, 0, 0.92);
  k.slides = true;
  k.rod([1.0, 0.29, 0], [1.42, 0.29, 0], 0.15, 0.13, 8, 0.86).rod(
    [1.42, 0.29, 0],
    [2.95, 0.29, 0],
    0.075,
    0.065,
    8,
    0.76,
  );
  return k;
}

function kv1() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 1.3;
    k.track(
      [
        [2.75, 0.74, 0.34],
        [-2.85, 0.7, 0.36],
        [2.0, 0.34, 0.3],
        [-2.1, 0.34, 0.3],
        [0, 1.06, 0.1],
      ],
      z,
      0.7,
      32,
    );
    for (let i = 0; i < 6; i++) k.wheel(2.0 - i * 0.82, 0.34, z, 0.3, 0.5, s, 0.1, 0.72);
    k.wheel(2.75, 0.74, z, 0.32, 0.4, s, 0.12).wheel(-2.85, 0.7, z, 0.34, 0.4, s, 0.08);
    for (const x of [1.4, 0, -1.5]) k.wheel(x, 1.02, z, 0.13, 0.4, s, 0.3);
  }
  k.hull([
    [3.05, 0.95, 0.94],
    [2.7, 0.46, 0.94],
    [-2.6, 0.46, 0.94],
    [-3.2, 1.0, 0.94],
    [-3.1, 1.3, 0.94],
    [-1.0, 1.56, 0.94],
    [1.55, 1.56, 0.94],
    [1.78, 1.2, 0.94],
    [2.9, 1.08, 0.94],
  ]);
  shelf(k, -3.2, 3.1, 1.2, 0.92, 1.65);
  k.box(0.05, 0.16, 0.3, 1.74, 1.42, 0, GLASS).ball(1.72, 1.4, 0.55, 0.15, 0.9);
  k.rod([1.8, 1.4, 0.55], [2.12, 1.4, 0.55], 0.035, 0.03, 5, STEEL);
  k.box(1.1, 0.05, 1.3, -1.8, 1.5, 0, 0.78);
  for (const s of both) k.box(1.0, 0.24, 0.4, -0.4, 1.37, s * 1.38, 0.88);
  k.rod([-2.4, 1.36, -1.4], [-0.6, 1.36, -1.4], 0.06, 0.06, 5, STEEL);
  return k;
}
function kv1Turret() {
  const k = new Kit(PLAIN);
  // A tall box with a gun in its back.
  k.loft(
    mirror([
      [1.1, 0.5],
      [0.55, 0.84],
      [-0.9, 0.84],
      [-1.5, 0.6],
    ]),
    [
      [0, 1],
      [0.84, 0.84],
    ],
  );
  k.loft(circle(0.34, 9), [
    [0.84, 1],
    [0.92, 0.95],
  ]);
  k.rod([0.45, 0.82, 0.4], [0.45, 1.04, 0.4], 0.07, 0.07, 6, STEEL, true);
  k.box(0.34, 0.5, 0.6, 1.05, 0.4, 0, 0.92).ball(-1.42, 0.46, 0, 0.14, 0.85);
  k.slides = true;
  k.rod([1.2, 0.4, 0], [1.62, 0.4, 0], 0.16, 0.14, 8, 0.86).rod(
    [1.62, 0.4, 0],
    [3.1, 0.4, 0],
    0.08,
    0.07,
    8,
    0.76,
  );
  return k;
}

function bt7() {
  const k = new Kit(PLAIN);
  christie(k, [1.52, 0.5, -0.62, -1.68], 0.415, 0.98, 0.27, 2.36, -2.45);
  k.hull([
    [2.82, 0.84, 0.3],
    [2.6, 0.5, 0.3],
    [1.4, 0.4, 0.78],
    [-2.3, 0.4, 0.78],
    [-2.7, 0.85, 0.78],
    [-2.6, 1.18, 0.78],
    [-0.85, 1.36, 0.78],
    [1.2, 1.36, 0.78],
    [1.4, 1.1, 0.6],
    [2.7, 0.92, 0.3],
  ]);
  // Fuel lies along both sides over the wheels.
  for (const s of both) k.box(2.3, 0.4, 0.2, -1.1, 1.12, s * 0.86, 0.94);
  shelf(k, -2.7, 2.5, 0.96, 0.8, 1.12);
  k.box(0.05, 0.16, 0.44, 1.36, 1.24, 0, GLASS);
  k.box(1.2, 0.05, 1.0, -1.7, 1.32, 0, 0.76);
  k.rod([-2.62, 1.2, 0], [-2.95, 1.2, 0], 0.13, 0.13, 7, "#5b4a3c", true);
  for (const s of both) k.rod([2.1, 1.02, s * 0.5], [2.22, 1.02, s * 0.5], 0.09, 0.11, 7, "#d8d2b8", true);
  return k;
}
/** The round turret with the long 45 mm gun, on the BT, the T-26 and the BA-10. */
function gun45Turret(cone: number, small = 1) {
  const k = new Kit(PLAIN);
  k.loft(circle(0.72 * small, 10, 0.5), [
    [0, 1],
    [0.62, cone],
  ]);
  k.hull(
    [
      [-0.55 * small, 0.1, 0.4],
      [-1.12 * small, 0.14, 0.36],
      [-1.06 * small, 0.6, 0.32],
      [-0.5 * small, 0.6, 0.36],
    ],
    0.95,
  );
  for (const s of both) k.box(0.4, 0.04, 0.34, -0.05, 0.65, s * 0.22, 0.86);
  k.box(0.22, 0.34, 0.6, 0.7 * small, 0.34, 0, 0.9);
  k.slides = true;
  k.rod([0.78 * small, 0.36, 0], [2.15, 0.36, 0], 0.055, 0.042, 7, 0.76);
  return k;
}

function ba10() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.wheel(1.48, 0.42, s * 0.78, 0.42, 0.22, s, 0.3);
    for (const x of [-0.95, -1.75]) k.wheel(x, 0.42, s * 0.76, 0.42, 0.36, s, 0.3);
    // The spare wheels turn freely, and help it over a ridge.
    k.wheel(0.42, 0.52, s * 0.86, 0.38, 0.18, s, 0.3);
    k.side(
      [
        [-0.35, 0.78],
        [-0.5, 1.0],
        [-2.1, 1.0],
        [-2.3, 0.72],
        [-2.2, 0.72],
        [-2.05, 0.92],
        [-0.56, 0.92],
        [-0.44, 0.78],
      ],
      s * 0.8 - 0.2,
      s * 0.8 + 0.2,
    );
    k.rod([2.2, 1.04, s * 0.52], [2.34, 1.04, s * 0.52], 0.1, 0.13, 7, "#d8d2b8", true);
  }
  k.box(4.2, 0.2, 0.8, 0, 0.62, 0, RUBBER);
  k.hull([
    [2.3, 0.6, 0.38],
    [2.3, 1.12, 0.36],
    [1.05, 1.28, 0.56],
    [1.05, 0.6, 0.62],
  ]);
  k.hull([
    [1.08, 0.56, 0.76],
    [1.05, 1.3, 0.8],
    [0.72, 1.72, 0.66],
    [-0.35, 1.72, 0.66],
    [-0.5, 1.5, 0.76],
    [-2.05, 1.46, 0.74],
    [-2.32, 0.95, 0.78],
    [-2.2, 0.56, 0.72],
  ]);
  k.box(0.06, 0.16, 0.7, 0.92, 1.5, 0, GLASS);
  return k;
}

/** The Soviet Ford: a small square cab and an open wooden bed, with a load under canvas. */
function gazAa() {
  const k = new Kit(PLAIN);
  const axle = (x: number, twin: boolean) => {
    for (const s of both) k.wheel(x, 0.42, s * 0.76, 0.42, twin ? 0.4 : 0.2, s, 0.36, 0.8);
  };
  axle(1.75, false);
  axle(-1.55, true);
  k.box(5.0, 0.16, 0.7, -0.1, 0.66, 0, RUBBER);
  k.hull([
    [2.34, 0.66, 0.32],
    [2.32, 1.32, 0.34],
    [1.2, 1.42, 0.5],
    [1.2, 0.66, 0.5],
  ]);
  k.box(0.05, 0.56, 0.52, 2.35, 1.0, 0, STEEL).box(0.08, 0.12, 1.6, 2.6, 0.62, 0, 0.8);
  for (const s of both) {
    k.side(
      [
        [2.3, 0.62],
        [2.1, 0.92],
        [1.7, 0.98],
        [1.1, 0.62],
        [0.4, 0.56],
        [0.4, 0.5],
        [1.2, 0.54],
        [1.7, 0.9],
        [2.05, 0.84],
        [2.2, 0.6],
      ],
      s * 0.78 - 0.17,
      s * 0.78 + 0.17,
      0.88,
    );
    k.rod([2.2, 1.12, s * 0.56], [2.34, 1.12, s * 0.56], 0.1, 0.13, 7, "#d8d2b8", true);
  }
  k.hull([
    [1.22, 0.66, 0.68],
    [1.2, 1.44, 0.68],
    [1.1, 1.96, 0.66],
    [0.2, 1.98, 0.66],
    [0.16, 0.66, 0.68],
  ]);
  k.box(0.05, 0.4, 1.08, 1.17, 1.66, 0, GLASS).box(0.5, 0.36, 1.38, 0.72, 1.66, 0, GLASS);
  // The bed is bare wood.
  k.box(2.75, 0.12, 1.9, -1.35, 0.98, 0, "#8a7350");
  for (const s of both) k.box(2.75, 0.4, 0.06, -1.35, 1.22, s * 0.95, "#957c56");
  for (const x of [-2.72, 0.02]) k.box(0.06, 0.4, 1.9, x, 1.22, 0, "#957c56");
  k.hull(
    [
      [-0.2, 1.2, 0.84],
      [-0.4, 1.66, 0.62],
      [-2.2, 1.6, 0.66],
      [-2.55, 1.2, 0.84],
    ],
    "#8b8867",
  );
  return k;
}

function legs(k: Kit, long: number, spread: number, y: number) {
  for (const s of both) {
    k.rod([0, y, s * 0.26], [-long, 0.14, s * spread], 0.09, 0.06, 6, 0.85);
    k.box(0.12, 0.3, 0.4, -long, 0.16, s * spread, 0.7);
  }
}
/** The sloping shield, with its outer thirds swept back. */
function shield(k: Kit, x: number, y0: number, y1: number, half: number) {
  const lean = 0.22;
  const mid = half * 0.6;
  for (const s of both)
    for (const [d, coat] of [
      [0, 1],
      [-0.03, 0.78],
    ] as const) {
      const a: [number, number, number][] = [
        [x + d, y0, 0],
        [x + d, y0, s * mid],
        [x - lean + d, y1, s * mid],
        [x - lean + d, y1, 0],
      ];
      const b: [number, number, number][] = [
        [x + d, y0, s * mid],
        [x - 0.24 + d, y0, s * half],
        [x - 0.24 - lean + d, y1 - 0.1, s * half],
        [x - lean + d, y1, s * mid],
      ];
      for (const [p, q, r, t] of [a, b]) {
        if (s > 0 === d < 0) k.quad(p, q, r, t, coat);
        else k.quad(t, r, q, p, coat);
      }
    }
}
function f22() {
  const k = new Kit(PLAIN);
  for (const s of both) k.wheel(0, 0.5, s * 0.72, 0.5, 0.2, s, 0.3, 0.85);
  k.box(0.44, 0.3, 1.2, 0, 0.6, 0, 0.8);
  legs(k, 3.1, 1.1, 0.52);
  shield(k, 0.5, 0.42, 1.62, 0.82);
  const [c, h] = [Math.cos(0.2), Math.sin(0.2)];
  k.rod([-0.9 * c, 0.95 - 0.9 * h, 0], [1.1 * c, 0.95 + 1.1 * h, 0], 0.11, 0.11, 7, 0.8, true);
  k.slides = true;
  k.box(0.4, 0.3, 0.3, -0.85 * c, 1.1 - 0.85 * h, 0, STEEL);
  k.rod([-0.7 * c, 1.12 - 0.7 * h, 0], [1.4 * c, 1.12 + 1.4 * h, 0], 0.1, 0.085, 8, 0.78);
  k.rod([1.4 * c, 1.12 + 1.4 * h, 0], [3.1 * c, 1.12 + 3.1 * h, 0], 0.07, 0.055, 8, 0.75);
  return k;
}
function gun45() {
  const k = new Kit(PLAIN);
  for (const s of both) k.wheel(0, 0.38, s * 0.56, 0.38, 0.14, s, 0.24, 0.85);
  k.box(0.34, 0.2, 0.9, 0, 0.44, 0, 0.8);
  legs(k, 2.0, 0.8, 0.36);
  shield(k, 0.42, 0.26, 1.16, 0.66);
  k.slides = true;
  k.box(0.3, 0.2, 0.2, -0.42, 0.68, 0, STEEL);
  k.rod([-0.3, 0.69, 0], [0.7, 0.72, 0], 0.075, 0.065, 7, 0.8).rod(
    [0.7, 0.72, 0],
    [1.75, 0.75, 0],
    0.045,
    0.038,
    6,
    0.75,
  );
  return k;
}

const HORSE = ["#5b402c", "#6d4a30"];
/** A heavy horse in harness, with its head at +x. */
export function horse(k: Kit, x: number, z: number, coat: string, step: number) {
  k.tube(
    [
      [x + 0.75, 1.24, 0.24, 0.17],
      [x + 0.5, 1.2, 0.34, 0.25],
      [x - 0.1, 1.17, 0.36, 0.28],
      [x - 0.65, 1.25, 0.36, 0.27],
      [x - 0.92, 1.24, 0.18, 0.14],
    ],
    7,
    coat,
    z,
  );
  k.rod([x + 0.58, 1.32, z], [x + 1.02, 1.78, z], 0.2, 0.12, 6, coat);
  k.rod([x + 0.94, 1.84, z], [x + 1.42, 1.56, z], 0.12, 0.07, 6, coat, true);
  k.rod([x + 0.5, 1.5, z], [x + 0.95, 1.94, z], 0.05, 0.03, 4, "#2e241c");
  k.rod([x - 0.9, 1.34, z], [x - 1.08, 0.74, z], 0.06, 0.03, 5, "#2e241c");
  for (const [at, s, way] of [
    [0.52, 1, step],
    [0.52, -1, -step],
    [-0.7, 1, -step],
    [-0.7, -1, step],
  ]) {
    const knee: [number, number, number] = [x + at + way * 0.5, 0.56, z + s * 0.13];
    k.rod([x + at, 1.02, z + s * 0.13], knee, 0.1, 0.06, 5, coat);
    k.rod(knee, [x + at + way * 0.7, 0.03, z + s * 0.13], 0.05, 0.06, 5, "#33281f");
  }
  // The collar and the traces back to the wagon.
  k.rod([x + 0.44, 1.2, z], [x + 0.52, 1.22, z], 0.36, 0.36, 7, "#2b2520", true);
}
/** The army field wagon with two horses. Most German divisions walked to Moscow beside these. */
function wagon() {
  const k = new Kit(PLAIN);
  horse(k, 1.75, 0.42, HORSE[0], 0.2);
  horse(k, 1.7, -0.42, HORSE[1], -0.24);
  k.rod([-0.2, 0.62, 0], [2.6, 0.86, 0], 0.045, 0.035, 5, WOOD);
  for (const s of both) k.rod([2.2, 1.1, s * 0.62], [-0.1, 0.72, s * 0.5], 0.02, 0.02, 4, "#2b2520");
  for (const [x, r] of [
    [-0.55, 0.45],
    [-2.25, 0.55],
  ])
    for (const s of both) {
      const z = s * 0.72;
      k.rod([x, r, z - 0.03], [x, r, z + 0.03], r, r, 12, WOOD, true);
      k.rod([x, r, z + s * 0.031], [x, r, z + s * 0.05], r * 0.82, r * 0.82, 12, "#4f4131", true);
      k.rod([x, r, z + s * 0.05], [x, r, z + s * 0.12], 0.1, 0.08, 7, STEEL, true);
    }
  k.box(2.7, 0.1, 1.1, -1.4, 0.78, 0, "#6f5a3e");
  for (const s of both) k.box(2.7, 0.42, 0.06, -1.4, 1.0, s * 0.56, 0.9);
  for (const x of [-2.74, -0.06]) k.box(0.06, 0.42, 1.1, x, 1.0, 0, 0.9);
  k.hull(
    [
      [-0.5, 1.1, 0.55],
      [-0.62, 1.7, 0.36],
      [-2.5, 1.7, 0.36],
      [-2.68, 1.1, 0.55],
    ],
    "#8d8a72",
  );
  // The driver on his box.
  k.loft(
    circle(0.18, 6),
    [
      [1.24, 1],
      [1.68, 1.1],
      [1.82, 0.6],
    ],
    "#6b7264",
    [-0.24, 0],
  );
  k.ball(-0.22, 1.95, 0, 0.1, "#b98563", 1.15).rod(
    [-0.22, 1.99, 0],
    [-0.22, 2.1, 0],
    0.15,
    0.09,
    7,
    "#545b56",
    true,
  );
  k.box(0.42, 0.12, 0.34, 0.0, 1.24, 0, "#5d6458");
  return k;
}

export const SOVIET = {
  t34: t34(),
  t34Turret: t34Turret(),
  kv1: kv1(),
  kv1Turret: kv1Turret(),
  bt7: bt7(),
  bt7Turret: gun45Turret(0.8),
  ba10: ba10(),
  ba10Turret: gun45Turret(0.94, 0.92),
  gazAa: gazAa(),
  f22: f22(),
  gun45: gun45(),
  wagon: wagon(),
};
export const SOVIET_MOUNTS: Record<string, Mount> = {
  t34: { x: 0.45, y: 1.58, muzzle: 2.95, rise: 0.29 },
  kv1: { x: 0.35, y: 1.56, muzzle: 3.1, rise: 0.4 },
  bt7: { x: 0.35, y: 1.36, muzzle: 2.15, rise: 0.36 },
  ba10: { x: -1.2, y: 1.46, muzzle: 2.15, rise: 0.36 },
  f22: { x: 0, y: 0, muzzle: 3.04, rise: 1.74 },
  gun45: { x: 0, y: 0, muzzle: 1.75, rise: 0.75 },
};
