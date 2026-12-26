// What fought on Crete and nowhere else in the game. Real sizes: the Ju 52 was 18.9 m long with a span of 29.3, the glider
// DFS 230 11.2 and 22; Panzer II 4.8 x 2.2 x 2.0 with a 2 cm gun; Light Tank Mk VI B 4.0 x 2.1 x 2.3; the 40 mm Bofors had a barrel
// of 2.25 m on four wheels; the BMW R 75 with its sidecar was 2.4 m long. After photographs and Wikipedia.
import { DUSTED, GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { walkers } from "./men.ts";
import { blades, cross, onSides, onWings, panel } from "./planes.ts";
import type { Mount } from "./tanks.ts";

type Edge = Parameters<typeof panel>[1];

/** Corrugated metal, three engines, wheels that never folded, and a yellow band as in the whole Balkan campaign. */
function ju52() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.6, -0.1, 0.7, 0.7],
      [6.0, 0, 0.98, 0.95],
      [-2.5, 0.05, 1.0, 0.98],
      [-6.0, 0.35, 0.62, 0.62],
      [-9.6, 0.75, 0.18, 0.2],
    ],
    8,
    0.94,
  );
  k.rod([7.6, -0.1, 0], [8.7, -0.1, 0], 0.72, 0.66, 9, 0.8);
  k.rod([8.7, -0.1, 0], [8.74, -0.1, 0], 0.5, 0.5, 9, RUBBER);
  blades(k, 8.95, -0.1, 1.45, 2);
  k.hull(
    [
      [5.9, 0.85, 0.7],
      [5.4, 1.35, 0.6],
      [4.3, 1.4, 0.6],
      [3.6, 0.85, 0.7],
    ],
    GLASS,
  );
  for (const s of both)
    for (let i = 0; i < 6; i++) k.box(0.44, 0.34, 0.05, 2.7 - i * 1.0, 0.3, s * 0.97, GLASS);
  // The thick wing, and the narrow second one behind it that every Junkers of the time had.
  const [a, b]: [Edge, Edge] = [
    [4.2, 0.0, -0.75, 0.8, 0.8],
    [1.9, -0.2, 0.35, 14.6, 0.2],
  ];
  panel(k, a, b, 0.96);
  panel(k, [-0.1, -0.75, -0.85, 0.9, 0.12], [-0.3, -0.8, 0.25, 14.4, 0.06], 0.8);
  for (const s of both) {
    k.tube(
      [
        [5.6, -0.45, 0.62, 0.62],
        [4.6, -0.45, 0.7, 0.7],
        [2.6, -0.45, 0.3, 0.32],
      ],
      9,
      0.8,
      s * 3.9,
    );
    k.rod([5.62, -0.45, s * 3.9], [5.66, -0.45, s * 3.9], 0.46, 0.46, 9, RUBBER);
    k.rod([5.85, -1.8, s * 3.72], [5.85, 0.9, s * 4.08], 0.05, 0.11, 4, RUBBER);
    k.rod([2.5, -0.7, s * 1.5], [2.5, -2.2, s * 1.9], 0.14, 0.12, 5, 0.75);
    k.wheel(2.5, -2.3, s * 1.95, 0.55, 0.3, s, 0.2);
  }
  onWings(k, a, b, cross(1.6, 1.1, 10.6));
  onSides(k, cross(0.95, -3.7, 0.2), 0.96, 0.12, -3.7);
  k.tube(
    [
      [-5.0, 0.26, 0.78, 0.76],
      [-5.8, 0.34, 0.68, 0.67],
    ],
    8,
    "#c8a234",
  );
  panel(k, [-7.6, -9.4, 0.95, 0.1, 0.22], [-8.1, -9.4, 0.95, 4.4, 0.1], 0.94);
  k.side(
    [
      [-7.4, 0.9],
      [-8.5, 3.1],
      [-9.8, 3.1],
      [-10.1, 0.7],
    ],
    -0.08,
    0.08,
  );
  return k;
}

/** The hull and the running gear of a small tank: five road wheels or four, and a return roller or two. */
function small(k: Kit, wheels: number[], r: number, long: number, z: number, wide: number) {
  for (const s of both) {
    k.track(
      [
        [long, 0.62, 0.28],
        [-long, 0.56, 0.24],
        [long * 0.62, r, r],
        [-long * 0.66, r, r],
        [0, 0.84, 0.08],
      ],
      s * z,
      wide,
    );
    for (const x of wheels) k.wheel(x, r + 0.02, s * z, r - 0.02, wide * 0.7, s, 0.16);
    k.wheel(long, 0.62, s * z, 0.26, wide * 0.7, s, 0.1).wheel(-long, 0.56, s * z, 0.22, wide * 0.7, s, 0.12);
  }
}
function panzer2() {
  const k = new Kit(DUSTED);
  small(k, [1.25, 0.62, 0, -0.62, -1.25], 0.3, 1.9, 0.94, 0.3);
  k.hull([
    [2.2, 0.72, 0.76],
    [2.0, 0.36, 0.76],
    [-2.1, 0.36, 0.76],
    [-2.35, 0.86, 0.76],
    [-2.2, 1.12, 0.76],
    [1.2, 1.14, 0.76],
    [2.1, 0.96, 0.76],
  ]);
  for (const s of both) k.box(4.4, 0.05, 0.34, -0.05, 0.99, s * 0.94, 0.85);
  k.hull([
    [1.2, 1.08, 1.0],
    [0.95, 1.44, 0.94],
    [-1.0, 1.44, 0.94],
    [-1.2, 1.08, 1.0],
  ]);
  k.box(0.06, 0.12, 0.42, 1.12, 1.27, 0.3, GLASS);
  k.box(0.9, 0.08, 1.2, -1.65, 1.16, 0, 0.75).box(0.5, 0.22, 0.26, -0.3, 1.12, 1.02, "#6e6a4a");
  return k;
}
function panzer2Turret() {
  const k = new Kit(DUSTED);
  k.loft(
    mirror([
      [0.72, 0.42],
      [0.25, 0.72],
      [-0.5, 0.68],
      [-0.85, 0.36],
    ]),
    [
      [0, 1],
      [0.42, 0.86],
    ],
  );
  k.loft(
    circle(0.24, 8),
    [
      [0.42, 1],
      [0.52, 0.9],
    ],
    0.9,
    [-0.15, 0.1],
  );
  k.box(0.14, 0.28, 0.66, 0.7, 0.22, 0, 0.88);
  k.rod([0.76, 0.22, -0.24], [1.15, 0.22, -0.24], 0.03, 0.03, 5, STEEL);
  k.slides = true;
  k.rod([0.76, 0.24, 0.16], [1.75, 0.24, 0.16], 0.04, 0.03, 6, STEEL);
  return k;
}
/** Tall and short, on two pairs of wheels. */
function mk6() {
  const k = new Kit(DUSTED);
  small(k, [0.98, 0.36, -0.36, -0.98], 0.3, 1.5, 0.88, 0.25);
  k.hull([
    [1.75, 0.62, 0.72],
    [1.5, 0.34, 0.72],
    [-1.6, 0.34, 0.72],
    [-1.85, 0.8, 0.72],
    [-1.7, 1.12, 0.72],
    [0.75, 1.2, 0.72],
    [1.6, 0.86, 0.72],
  ]);
  k.hull([
    [0.72, 1.0, 0.98],
    [0.5, 1.42, 0.86],
    [-0.8, 1.42, 0.86],
    [-1.05, 1.0, 0.98],
  ]);
  for (const s of both) k.box(3.4, 0.05, 0.3, 0, 0.92, s * 0.88, 0.85);
  k.box(0.05, 0.14, 0.3, 0.66, 1.26, -0.3, GLASS).box(0.6, 0.2, 0.7, -1.35, 1.2, 0, "#8a7f58");
  return k;
}
function mk6Turret() {
  const k = new Kit(DUSTED);
  k.loft(
    mirror([
      [0.62, 0.34],
      [0.3, 0.6],
      [-0.5, 0.58],
      [-0.75, 0.3],
    ]),
    [
      [0, 1],
      [0.56, 0.84],
    ],
  );
  k.loft(
    circle(0.26, 8),
    [
      [0.56, 1],
      [0.78, 0.9],
    ],
    0.92,
    [-0.15, 0.12],
  );
  k.box(0.12, 0.26, 0.36, 0.6, 0.3, 0, 0.86);
  k.slides = true;
  k.rod([0.62, 0.32, 0.08], [1.35, 0.32, 0.08], 0.045, 0.035, 6, STEEL);
  k.rod([0.62, 0.32, -0.08], [1.15, 0.32, -0.08], 0.03, 0.03, 5, STEEL);
  return k;
}
/** The 40 mm Bofors, off its wheels and pointing up. */
function bofors() {
  const k = new Kit(PLAIN);
  k.box(4.2, 0.16, 0.26, 0, 0.42, 0, 0.82);
  for (const s of both) {
    k.rod([0, 0.42, 0], [0, 0.3, s * 1.7], 0.09, 0.07, 6, 0.85);
    k.box(0.36, 0.05, 0.36, 0, 0.08, s * 1.7, 0.7).rod([0, 0.1, s * 1.7], [0, 0.34, s * 1.7], 0.05, 0.05, 5);
    for (const x of [1.75, -1.75]) k.wheel(x, 0.38, s * 0.72, 0.38, 0.18, s, 0.12);
  }
  for (const x of [1.75, -1.75]) k.rod([x, 0.4, -0.72], [x, 0.4, 0.72], 0.05, 0.05, 5, STEEL);
  k.loft(circle(0.5, 9), [
    [0.5, 1],
    [0.72, 0.8],
  ]);
  for (const s of both)
    k.box(0.7, 0.62, 0.08, -0.05, 1.0, s * 0.3, 0.9).box(0.3, 0.06, 0.3, -0.5, 0.86, s * 0.62, 0.7);
  const [cos, sin] = [Math.cos(0.5), Math.sin(0.5)];
  const at = (t: number): [number, number, number] => [t * cos, 1.3 + t * sin, 0];
  k.slides = true;
  k.rod(at(-0.8), at(0.55), 0.17, 0.14, 7, 0.8);
  k.rod(at(0.55), at(2.3), 0.06, 0.045, 7, STEEL);
  k.rod(at(2.3), at(2.55), 0.05, 0.1, 7, STEEL);
  k.slides = false;
  k.box(0.3, 0.4, 0.16, -0.15, 1.66, 0, 0.7);
  return k;
}
/** A motorcycle with a sidecar and three men. */
function beiwagen() {
  const k = new Kit(PLAIN);
  for (const x of [0.75, -0.7]) k.wheel(x, 0.34, -0.3, 0.34, 0.12, 1, 0.14);
  k.wheel(-0.55, 0.34, 0.86, 0.34, 0.12, 1, 0.14);
  k.tube(
    [
      [0.35, 0.72, 0.1, 0.12],
      [0.05, 0.76, 0.16, 0.18],
      [-0.4, 0.68, 0.12, 0.12],
    ],
    7,
    0.95,
    -0.3,
  );
  k.box(0.4, 0.3, 0.3, 0.05, 0.42, -0.3, STEEL).rod(
    [0.75, 0.34, -0.3],
    [0.45, 1.0, -0.3],
    0.04,
    0.04,
    5,
    STEEL,
  );
  k.rod([0.42, 1.02, -0.62], [0.42, 1.02, 0.02], 0.025, 0.025, 5, STEEL);
  k.hull([
    [0.95, 0.5, 0.12],
    [0.7, 0.32, 0.24],
    [-0.75, 0.32, 0.26],
    [-0.8, 0.86, 0.26],
    [0.2, 0.8, 0.26],
  ]);
  // Riders with their helmets.
  for (const [x, z, y] of [
    [-0.2, -0.3, 0.78],
    [-0.62, -0.3, 0.84],
    [-0.42, 0.1, 0.62],
  ]) {
    k.rod([x, y, z], [x + 0.06, y + 0.5, z], 0.17, 0.15, 7, "#6c7362");
    k.ball(x + 0.1, y + 0.66, z, 0.1, "#b98563", 1.1).ball(x + 0.08, y + 0.74, z, 0.14, "#5b6154", 0.7);
  }
  return k;
}

export const CRETE = {
  ju52: ju52(),
  panzer2: panzer2(),
  panzer2Turret: panzer2Turret(),
  mk6: mk6(),
  mk6Turret: mk6Turret(),
  bofors: bofors(),
  beiwagen: beiwagen(),
  ...walkers("jaeger", "berg"),
};
export const CRETE_MOUNTS: Record<string, Mount> = {
  panzer2: { x: 0.05, y: 1.44, muzzle: 1.75, rise: 0.24 },
  mk6: { x: -0.1, y: 1.42, muzzle: 1.35, rise: 0.32 },
  bofors: { x: 0, y: 0, muzzle: 2.2, rise: 2.5 },
};
