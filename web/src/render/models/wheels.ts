// Lorries and armoured cars.
// Opel Blitz 3.6 t 6.02 x 2.27 m, Lancia 3Ro 7.08 x 2.35 x 3.0, CMP 3 t 6.2 x 2.25 x 3.0 with its tilt,
// Sd.Kfz. 222 4.8 x 1.95 x 2.0, Marmon-Herrington Mk II about 5.2 x 2.0 x 2.6.
import * as THREE from "three";
import { BLOTCH, CAUNTER, DUSTED, GLASS, Kit, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import type { Mount } from "./tanks.ts";

const TURN = new THREE.Matrix4().makeRotationY(Math.PI / 2);

/** Canvas over hoops: an arch that runs from x0 to x1. */
export function tilt(
  k: Kit,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  half: number,
  coat: string,
  dark: string,
) {
  const arch: [number, number][] = [
    [half, y0],
    [half, y1 - 0.36],
    [half * 0.82, y1 - 0.1],
    [half * 0.4, y1],
    [-half * 0.4, y1],
    [-half * 0.82, y1 - 0.1],
    [-half, y1 - 0.36],
    [-half, y0],
  ];
  // Turned, so what was z runs along x.
  const bays = 4;
  k.placed(TURN, () => {
    for (let i = 0; i < bays; i++) {
      const [a, b] = [x0 + ((x1 - x0) * i) / bays, x0 + ((x1 - x0) * (i + 1)) / bays];
      k.side(arch, a, b - 0.05, coat);
      k.side(
        arch.map(([z, y]): [number, number] => [z * 0.97, y - 0.03]),
        b - 0.05,
        b,
        dark,
      );
    }
  });
}
export function axle(k: Kit, x: number, r: number, z: number, twin = false) {
  for (const s of both) {
    k.wheel(x, r, s * z, r, twin ? 0.46 : 0.26, s, 0.36, 0.8);
    k.box(0.1, 0.1, 0.1, x, r, s * (z + (twin ? 0.24 : 0.14)), STEEL);
  }
}
/** Flat bed with drop sides. */
export function bed(k: Kit, x0: number, x1: number, y: number, half: number) {
  k.box(x1 - x0, 0.14, half * 2, (x0 + x1) / 2, y, 0, 0.8);
  for (const s of both) k.box(x1 - x0, 0.46, 0.07, (x0 + x1) / 2, y + 0.26, s * half);
  k.box(0.07, 0.46, half * 2, x0, y + 0.26, 0);
}
/** A mudguard over a front wheel. */
export function guard(k: Kit, x: number, y: number, z: number, wide: number, r = 0.62) {
  const arc = Array.from({ length: 7 }, (_, i) => {
    const t = Math.PI * (0.02 + (i / 6) * 0.94);
    return [x + Math.cos(t) * r, y + Math.sin(t) * r * 0.9] as [number, number];
  });
  const inner = arc.map(([ax, ay]): [number, number] => [x + (ax - x) * 0.9, y + (ay - y) * 0.9]);
  k.side([...arc, ...inner.toReversed()], z - wide / 2, z + wide / 2, 0.92);
}

function opel() {
  const k = new Kit(DUSTED);
  axle(k, 1.9, 0.46, 0.86);
  axle(k, -1.72, 0.46, 0.84, true);
  k.box(5.6, 0.2, 0.8, -0.05, 0.72, 0, RUBBER);
  // Rounded bonnet behind a leaning grille.
  k.hull([
    [2.62, 0.72, 0.36],
    [2.72, 1.05, 0.38],
    [2.5, 1.46, 0.34],
    [1.25, 1.62, 0.6],
    [1.25, 0.72, 0.62],
  ]);
  k.hull(
    [
      [2.66, 0.78, 0.27],
      [2.76, 1.05, 0.28],
      [2.56, 1.4, 0.24],
      [2.5, 1.4, 0.24],
      [2.5, 0.78, 0.27],
    ],
    STEEL,
  );
  for (const s of both) {
    guard(k, 1.9, 0.5, s * 0.86, 0.36);
    k.rod([2.35, 1.12, s * 0.62], [2.5, 1.12, s * 0.62], 0.1, 0.13, 7, "#d8d2b8", true);
  }
  k.box(0.12, 0.16, 1.9, 2.92, 0.62, 0, 0.8);
  // Cab: round at the back, with a leaning windscreen.
  k.hull([
    [1.3, 0.72, 0.92],
    [1.3, 1.6, 0.9],
    [1.0, 2.14, 0.78],
    [0.3, 2.2, 0.76],
    [0.12, 2.05, 0.8],
    [0.12, 0.72, 0.92],
  ]);
  k.hull(
    [
      [1.33, 1.64, 0.72],
      [1.08, 2.06, 0.66],
      [0.9, 2.06, 0.66],
      [0.9, 1.64, 0.72],
    ],
    GLASS,
  );
  k.box(0.5, 0.34, 1.78, 0.68, 1.8, 0, GLASS);
  bed(k, -2.95, 0.02, 1.02, 1.06);
  tilt(k, -2.9, -0.02, 1.3, 2.72, 1.04, "#8f8a72", "#77725d");
  return k;
}
function lancia() {
  const k = new Kit(BLOTCH);
  axle(k, 2.25, 0.52, 0.92);
  axle(k, -1.75, 0.52, 0.84, true);
  k.box(6.6, 0.22, 0.8, -0.1, 0.82, 0, RUBBER);
  // A tall, upright radiator and square bonnet, with an open-sided cab.
  k.hull([
    [3.05, 0.8, 0.42],
    [3.05, 1.72, 0.42],
    [1.75, 1.8, 0.5],
    [1.75, 0.8, 0.5],
  ]);
  k.box(0.08, 0.8, 0.7, 3.08, 1.28, 0, STEEL).box(0.12, 0.18, 1.9, 3.28, 0.72, 0, 0.8);
  for (const s of both) {
    guard(k, 2.25, 0.56, s * 0.94, 0.38, 0.68);
    k.rod([3.0, 1.3, s * 0.72], [3.16, 1.3, s * 0.72], 0.12, 0.15, 7, "#d8d2b8", true);
  }
  k.hull([
    [1.78, 0.8, 1.05],
    [1.78, 1.75, 1.05],
    [1.0, 1.7, 1.05],
    [0.55, 1.75, 1.05],
    [0.55, 0.8, 1.05],
  ]);
  k.hull(
    [
      [1.76, 1.75, 0.98],
      [1.62, 2.3, 0.92],
      [1.55, 2.3, 0.92],
      [1.68, 1.75, 0.98],
    ],
    GLASS,
  );
  k.hull(
    [
      [1.75, 2.26, 1.0],
      [1.6, 2.4, 0.94],
      [0.55, 2.42, 0.94],
      [0.5, 2.26, 1.0],
      [0.5, 1.7, 1.0],
      [0.62, 1.7, 1.0],
      [0.64, 2.24, 1.0],
    ],
    "#7d7a58",
  );
  bed(k, -3.5, 0.4, 1.18, 1.14);
  tilt(k, -3.45, 0.36, 1.46, 3.0, 1.12, "#8c8860", "#74704e");
  return k;
}
function cmp() {
  const k = new Kit(CAUNTER);
  axle(k, 2.0, 0.54, 0.9);
  axle(k, -1.6, 0.54, 0.9);
  k.box(5.4, 0.22, 0.8, -0.1, 0.84, 0, RUBBER);
  // The pug-nosed cab with its flat grille.
  k.hull([
    [2.72, 0.82, 0.62],
    [2.78, 1.42, 0.62],
    [2.5, 1.66, 0.6],
    [1.95, 1.76, 0.74],
    [1.95, 0.82, 0.86],
  ]);
  k.box(0.06, 0.52, 0.86, 2.78, 1.12, 0, STEEL).box(0.14, 0.18, 1.9, 2.98, 0.76, 0, 0.8);
  for (const s of both) {
    k.side(
      [
        [2.72, 0.9],
        [2.62, 1.16],
        [2.3, 1.28],
        [1.5, 1.26],
        [1.3, 0.86],
        [1.4, 0.86],
        [1.6, 1.14],
        [2.3, 1.16],
        [2.56, 0.98],
      ],
      s * 0.92 - 0.2,
      s * 0.92 + 0.2,
      0.95,
    );
    k.rod([2.68, 1.36, s * 0.76], [2.82, 1.36, s * 0.76], 0.11, 0.13, 7, "#d8d2b8", true);
  }
  k.hull([
    [2.0, 0.84, 1.02],
    [1.98, 1.74, 1.0],
    [1.78, 2.34, 0.86],
    [0.9, 2.38, 0.84],
    [0.78, 2.2, 0.88],
    [0.78, 0.84, 1.02],
  ]);
  for (const s of both)
    k.hull(
      [
        [2.02, 1.78, 0.36],
        [1.86, 2.24, 0.33],
        [1.6, 2.24, 0.33],
        [1.6, 1.78, 0.36],
      ],
      GLASS,
      s * 0.42,
    );
  k.box(0.5, 0.36, 1.92, 1.35, 1.96, 0, GLASS);
  bed(k, -3.0, 0.66, 1.18, 1.1);
  tilt(k, -2.95, 0.62, 1.46, 2.92, 1.08, "#b3a273", "#9a8a60");
  return k;
}

function sdkfz222() {
  const k = new Kit(DUSTED);
  axle(k, 1.42, 0.47, 0.82);
  axle(k, -1.38, 0.47, 0.82);
  // Plates that lean out to the waist and in again above it.
  k.loft(
    mirror([
      [2.35, 0.34],
      [1.0, 0.86],
      [-1.3, 0.86],
      [-2.4, 0.46],
    ]),
    [
      [0.5, 0.86],
      [0.98, 1],
      [1.3, 0.8, -0.12],
      [1.5, 0.52, -0.1],
    ],
  );
  for (const s of both) {
    guard(k, 1.42, 0.5, s * 0.84, 0.34, 0.6);
    guard(k, -1.38, 0.5, s * 0.84, 0.34, 0.6);
    k.rod([2.0, 1.12, s * 0.56], [2.16, 1.12, s * 0.56], 0.1, 0.13, 7, "#d8d2b8", true);
  }
  k.box(0.06, 0.12, 0.5, 1.06, 1.42, 0, GLASS);
  k.box(0.5, 0.36, 0.2, 0.1, 0.78, -0.94, "#6e6a4a").rod(
    [-2.36, 1.0, 0],
    [-2.52, 1.0, 0],
    0.4,
    0.4,
    10,
    RUBBER,
  );
  return k;
}
function sdkfz222Turret() {
  const k = new Kit(DUSTED);
  k.loft(circle(0.72, 10, 0.5), [
    [0, 1],
    [0.42, 0.74],
  ]);
  // The wire screens on top stand half open.
  for (const s of both)
    k.quad(
      [-0.45, 0.44, s * 0.05],
      [0.45, 0.44, s * 0.05],
      [0.45, 0.72, s * 0.5],
      [-0.45, 0.72, s * 0.5],
      STEEL,
    );
  k.rod([0.4, 0.28, 0.2], [1.3, 0.3, 0.2], 0.04, 0.04, 5, STEEL);
  k.slides = true;
  k.rod([0.4, 0.3, -0.05], [1.0, 0.33, -0.05], 0.075, 0.06, 6, 0.75).rod(
    [1.0, 0.33, -0.05],
    [1.75, 0.36, -0.05],
    0.045,
    0.045,
    6,
    STEEL,
  );
  return k;
}
function marmon() {
  const k = new Kit(CAUNTER);
  axle(k, 1.55, 0.48, 0.82);
  axle(k, -1.5, 0.48, 0.82);
  k.box(4.6, 0.2, 0.9, -0.1, 0.72, 0, RUBBER);
  // A Ford bonnet in armour plate, then the tall body.
  k.hull([
    [2.4, 0.7, 0.42],
    [2.42, 1.3, 0.42],
    [0.95, 1.52, 0.66],
    [0.95, 0.7, 0.74],
  ]);
  k.hull([
    [1.0, 0.66, 0.86],
    [0.98, 1.5, 0.92],
    [0.62, 2.0, 0.76],
    [-1.55, 2.0, 0.78],
    [-2.35, 1.5, 0.84],
    [-2.4, 0.66, 0.78],
  ]);
  for (const s of both) {
    guard(k, 1.55, 0.52, s * 0.84, 0.34, 0.62);
    k.side(
      [
        [-0.85, 0.72],
        [-0.95, 1.06],
        [-2.1, 1.06],
        [-2.35, 0.72],
        [-2.2, 0.72],
        [-2.0, 0.98],
        [-1.05, 0.98],
        [-1.0, 0.72],
      ],
      s * 0.92 - 0.12,
      s * 0.92 + 0.12,
    );
    k.rod([2.3, 1.14, s * 0.58], [2.44, 1.14, s * 0.58], 0.11, 0.13, 7, "#d8d2b8", true);
  }
  k.box(0.06, 0.14, 0.8, 0.86, 1.74, 0, GLASS).box(0.1, 0.7, 0.6, 2.42, 1.0, 0, 0.7);
  k.box(0.5, 0.3, 1.2, -2.4, 1.1, 0, "#7a7250");
  return k;
}
function marmonTurret() {
  const k = new Kit(CAUNTER);
  k.loft(circle(0.66, 8, 0.5), [
    [0, 1],
    [0.48, 0.94],
  ]);
  k.loft(circle(0.5, 8, 0.5), [[0.49, 1]], RUBBER);
  k.rod([0.5, 0.34, 0.2], [1.15, 0.36, 0.2], 0.05, 0.05, 6, STEEL);
  k.slides = true;
  k.rod([0.5, 0.34, -0.12], [1.75, 0.38, -0.12], 0.035, 0.03, 5, STEEL);
  return k;
}

export const WHEELS = {
  opel: opel(),
  lancia: lancia(),
  cmp: cmp(),
  sdkfz222: sdkfz222(),
  sdkfz222Turret: sdkfz222Turret(),
  marmon: marmon(),
  marmonTurret: marmonTurret(),
};
export const CAR_MOUNTS: Record<string, Mount> = {
  sdkfz222: { x: -0.05, y: 1.48, muzzle: 1.75, rise: 0.36 },
  marmon: { x: -0.4, y: 1.98, muzzle: 1.75, rise: 0.38 },
};
