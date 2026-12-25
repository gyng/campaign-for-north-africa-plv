// The helicopters of Vietnam and Korea. Real sizes, after Wikipedia: a UH-1H is 12.8 m long without its rotor of 14.63 m, and an
// H-13 is 8.6 m long under a rotor of 10.7 m.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both } from "./kit.ts";

type Point = [x: number, y: number, z: number];
const [OLIVE, DARK, LITTER] = ["#4b5238", "#2d3126", "#6a6f52"];

/** Two tubes to stand on, each on two bent legs. */
function skids(k: Kit, front: number, back: number, wide: number, from: number) {
  for (const s of both) {
    k.rod([back, 0.06, s * wide], [front, 0.06, s * wide], 0.06, 0.06, 6, DARK, true);
    k.rod([front, 0.06, s * wide], [front + 0.45, 0.3, s * wide], 0.06, 0.04, 6, DARK, true);
    for (const x of [front - 0.6, back + 0.7])
      k.rod([x, 0.06, s * wide], [x, from, s * wide * 0.45], 0.05, 0.05, 5, DARK);
  }
}
function tail(k: Kit, x: number, y: number, z: number, r: number) {
  k.rod([x - r * 0.5, y - r * 0.87, z], [x + r * 0.5, y + r * 0.87, z], 0.09, 0.09, 4, RUBBER);
}

/** The Huey: a cabin that is open on both sides, a hump with the engine, and a thin boom. */
function huey() {
  const k = new Kit(PLAIN);
  k.hull(
    [
      [4.1, 0.95, 0.4],
      [4.25, 1.25, 0.52],
      [3.5, 1.7, 0.86],
      [2.5, 2.35, 1.02],
      [-1.3, 2.42, 1.16],
      [-2.6, 2.1, 0.62],
      [-1.8, 0.75, 0.9],
      [3.0, 0.6, 0.9],
    ],
    OLIVE,
  );
  // The windscreen, and the small windows under the feet of the pilots.
  k.hull(
    [
      [3.62, 1.72, 0.82],
      [2.5, 2.38, 0.98],
      [2.3, 2.3, 1.05],
      [2.7, 1.62, 1.05],
    ],
    GLASS,
  );
  for (const s of both) {
    k.box(0.75, 0.62, 0.04, 2.0, 1.85, s * 1.08, GLASS);
    // The door is slid back, and it is dark inside.
    k.box(1.95, 1.28, 0.04, 0.35, 1.5, s * 1.13, DARK);
    k.box(0.9, 1.3, 0.05, -1.05, 1.5, s * 1.16, OLIVE);
    k.rod([-1.4, 2.72, s * 0.42], [-3.0, 2.78, s * 0.2], 0.2, 0.26, 8, "#3c4230", true);
  }
  // The red cross of the ambulances stood on the nose and the doors. These carry everything, and have none.
  k.hull(
    [
      [1.5, 2.4, 0.62],
      [1.1, 3.0, 0.42],
      [-1.4, 3.05, 0.42],
      [-3.0, 2.3, 0.3],
    ],
    OLIVE,
  );
  k.tube(
    [
      [-2.0, 1.75, 0.58, 0.55],
      [-5.0, 1.95, 0.34, 0.26],
      [-7.6, 2.15, 0.24, 0.14],
    ],
    8,
    OLIVE,
  );
  k.side(
    [
      [-7.0, 2.0],
      [-8.3, 3.85],
      [-8.85, 3.85],
      [-8.0, 1.9],
    ],
    -0.06,
    0.06,
    OLIVE,
  );
  k.box(0.75, 0.06, 2.8, -5.7, 2.05, 0, OLIVE);
  tail(k, -8.4, 3.7, -0.26, 1.28);
  k.rod([0, 3.0, 0], [0, 3.75, 0], 0.13, 0.11, 7, STEEL, true);
  skids(k, 2.5, -1.3, 1.25, 0.8);
  return k;
}

/** The Sioux: a glass ball for the pilot, an engine in the open, a boom of tubes, and a covered litter on each side. */
function sioux() {
  const k = new Kit(PLAIN);
  k.ball(1.35, 1.35, 0, 0.82, GLASS);
  k.box(1.5, 0.22, 1.2, 1.1, 0.72, 0, OLIVE);
  k.box(0.35, 0.9, 1.05, 0.45, 1.15, 0, OLIVE);
  k.box(0.9, 0.95, 0.75, -0.25, 1.1, 0, STEEL);
  for (const s of both) k.rod([0.3, 2.15, s * 0.55], [-0.75, 2.15, s * 0.55], 0.24, 0.24, 8, OLIVE, true);
  // Three long tubes that meet at the tail, with ties between them.
  const [end, start]: [Point, Point[]] = [
    [-6.6, 1.75, 0],
    [
      [-0.5, 1.75, 0.36],
      [-0.5, 1.75, -0.36],
      [-0.5, 0.85, 0],
    ],
  ];
  const on = (p: Point, t: number): Point => [
    p[0] + (end[0] - p[0]) * t,
    p[1] + (end[1] - p[1]) * t,
    p[2] + (end[2] - p[2]) * t,
  ];
  for (const p of start) k.rod(p, end, 0.05, 0.04, 4, OLIVE);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 3; j++)
      k.rod(on(start[j], i / 7), on(start[(j + 1) % 3], (i + 0.6) / 7), 0.03, 0.03, 3, OLIVE);
  k.box(0.5, 0.05, 1.5, -5.4, 1.7, 0, OLIVE);
  tail(k, -6.6, 1.9, -0.2, 0.85);
  k.rod([0, 1.6, 0], [0, 2.8, 0], 0.09, 0.08, 7, STEEL, true);
  skids(k, 2.0, -0.9, 1.05, 0.65);
  for (const s of both) {
    k.box(2.1, 0.2, 0.55, 0.3, 0.55, s * 1.3, LITTER);
    k.ball(1.2, 0.72, s * 1.3, 0.3, GLASS, 0.7);
  }
  return k;
}

/** Two wide blades, and the bar with weights across them that keeps them steady. */
function pair(r: number, wide: number) {
  const k = new Kit(PLAIN);
  k.rod([0, -0.08, 0], [0, 0.14, 0], 0.22, 0.18, 8, STEEL, true);
  for (const s of both) {
    k.box(r - 0.4, 0.06, wide, s * (r / 2 + 0.2), 0.05, 0, RUBBER);
    k.rod([0, 0.2, 0], [0, 0.2, s * r * 0.19], 0.03, 0.03, 4, STEEL);
    k.ball(0, 0.2, s * r * 0.19, 0.09, STEEL);
  }
  return k;
}

export const ROTORCRAFT = {
  huey: huey(),
  sioux: sioux(),
  rotor2: pair(7.3, 0.53),
  rotor2small: pair(5.35, 0.3),
};
/** Where their rotors sit, and which blades they have. */
export const ROTORCRAFT_ROTORS = {
  huey: [["rotor2", 0, 3.75]],
  sioux: [["rotor2small", 0, 2.8]],
} as const;
