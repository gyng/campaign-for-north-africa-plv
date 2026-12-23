// Aircraft that pass over a battle. Ju 87 B: 11 m long, 13.8 m span. Hurricane I: 9.6 m long, 12.2 m span.
import { DUSTED, GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle } from "./kit.ts";

type Edge = [front: number, back: number, y: number, z: number, thick: number];
/** A wing panel between two cuts. */
export function panel(k: Kit, a: Edge, b: Edge, coat: string | number = 1) {
  for (const s of both) {
    const cut = ([front, back, y, z, t]: Edge) => {
      const mid = front - (front - back) * 0.3;
      return [
        [front, y, s * z],
        [mid, y + t / 2, s * z],
        [back, y, s * z],
        [mid, y - t / 2, s * z],
      ] as [number, number, number][];
    };
    const [p, q] = s > 0 ? [cut(a), cut(b)] : [cut(b), cut(a)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const low = i > 1 && coat === 1 ? "#9fb0b5" : coat;
      k.quad(p[i], p[j], q[j], q[i], low);
    }
    k.quad(q[0], q[1], q[2], q[3], coat);
  }
}
export function blades(k: Kit, x: number, y: number, long: number, count = 3) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.4;
    k.rod([x, y, 0], [x - 0.02, y + Math.cos(a) * long, Math.sin(a) * long], 0.1, 0.05, 4, RUBBER);
  }
}
function stuka() {
  const k = new Kit(DUSTED);
  k.tube([
    [5.0, 0.0, 0.42, 0.34],
    [4.2, 0.0, 0.72, 0.5],
    [2.0, 0.1, 0.82, 0.56],
    [-0.5, 0.1, 0.78, 0.54],
    [-3.5, 0.18, 0.46, 0.34],
    [-5.6, 0.28, 0.16, 0.1],
  ]);
  k.box(1.2, 0.5, 0.5, 4.0, -0.7, 0, 0.8);
  k.rod([5.0, 0, 0], [5.6, 0, 0], 0.32, 0.06, 8, "#e6e0cc");
  blades(k, 5.25, 0, 1.7);
  // The long greenhouse, and a gun pointing back out of it.
  k.hull(
    [
      [1.9, 0.75, 0.42],
      [1.3, 1.28, 0.3],
      [-0.9, 1.32, 0.28],
      [-1.9, 0.75, 0.36],
    ],
    GLASS,
  );
  k.rod([-1.4, 1.1, 0], [-2.3, 1.4, 0], 0.04, 0.03, 4, STEEL);
  // The bent wing: down to the wheels, then up again.
  panel(k, [2.1, -1.2, -0.35, 0.4, 0.5], [2.0, -1.1, -0.95, 2.3, 0.44]);
  panel(k, [2.0, -1.1, -0.95, 2.3, 0.44], [1.1, -0.7, -0.1, 6.9, 0.14]);
  for (const s of both) {
    k.tube(
      [
        [2.3, -1.9, 0.3, 0.16],
        [1.6, -1.75, 0.62, 0.24],
        [0.6, -1.8, 0.5, 0.2],
        [-0.3, -1.9, 0.12, 0.06],
      ],
      7,
      0.92,
      s * 2.3,
    );
    k.rod([1.35, -1.2, s * 2.3], [1.35, -2.42, s * 2.3], 0.3, 0.3, 7, RUBBER);
    // Crosses on the wings, a square white band and a black middle.
    k.box(1.2, 0.03, 1.2, 0.35, -0.23, s * 5.1, "#e9e4d2").box(
      1.3,
      0.05,
      0.42,
      0.35,
      -0.22,
      s * 5.1,
      "#1e1d1b",
    );
    k.box(0.42, 0.05, 1.3, 0.35, -0.22, s * 5.1, "#1e1d1b");
  }
  panel(k, [-4.1, -5.5, 0.42, 0.1, 0.16], [-4.3, -5.4, 0.42, 2.5, 0.08]);
  k.side(
    [
      [-4.2, 0.4],
      [-4.9, 1.7],
      [-5.6, 1.7],
      [-5.9, 0.2],
    ],
    -0.06,
    0.06,
  );
  k.side(
    [
      [-3.0, 0.62],
      [-3.0, -0.35],
      [-3.5, -0.3],
      [-3.5, 0.6],
    ],
    -0.4,
    0.4,
    "#e9e4d2",
  );
  k.tube(
    [
      [2.6, -1.1, 0.06, 0.06],
      [2.0, -1.1, 0.26, 0.26],
      [0.6, -1.1, 0.24, 0.24],
      [-0.2, -1.1, 0.05, 0.05],
    ],
    7,
    "#55584c",
  );
  return k;
}
function hurricane() {
  const k = new Kit(PLAIN);
  k.tube([
    [4.2, 0, 0.42, 0.36],
    [3.4, 0.02, 0.62, 0.46],
    [1.2, 0.1, 0.78, 0.5],
    [-0.6, 0.18, 0.82, 0.48],
    [-3.0, 0.16, 0.5, 0.3],
    [-5.1, 0.2, 0.14, 0.08],
  ]);
  k.rod([4.2, 0, 0], [4.9, 0, 0], 0.34, 0.05, 8, "#a3402f");
  blades(k, 4.45, 0, 1.65);
  k.hull(
    [
      [1.2, 0.8, 0.34],
      [0.7, 1.24, 0.24],
      [-0.3, 1.26, 0.24],
      [-0.9, 0.95, 0.28],
    ],
    GLASS,
  );
  // The belly radiator, and the deep Hawker wing.
  k.box(1.5, 0.45, 0.6, -0.3, -0.85, 0, 0.8);
  panel(k, [2.2, -0.5, -0.4, 0.3, 0.44], [1.9, -0.45, -0.36, 2.2, 0.4]);
  panel(k, [1.9, -0.45, -0.36, 2.2, 0.4], [1.15, -0.2, 0.0, 5.9, 0.14]);
  for (const s of both) {
    k.rod([0.55, -0.1, s * 4.4], [0.55, 0.0, s * 4.4], 0.72, 0.72, 12, "#2f4468").rod(
      [0.55, 0, s * 4.4],
      [0.55, 0.04, s * 4.4],
      0.32,
      0.32,
      9,
      "#a83226",
    );
    k.rod([-2.4, 0.22, s * 0.3], [-2.4, 0.22, s * 0.44], 0.44, 0.42, 10, "#e9e4d2").rod(
      [-2.4, 0.22, s * 0.44],
      [-2.4, 0.22, s * 0.46],
      0.2,
      0.2,
      8,
      "#a83226",
    );
    // Brown patches over the paint.
    k.box(0.9, 0.03, 1.1, 0.9, -0.04, s * 2.6, "#6c5438").box(1.0, 0.03, 0.9, 0.2, 0.02, s * 3.4, "#6c5438");
  }
  panel(k, [-3.7, -5.0, 0.3, 0.08, 0.14], [-3.95, -4.9, 0.3, 1.7, 0.07]);
  k.side(
    [
      [-3.6, 0.4],
      [-4.4, 1.5],
      [-5.0, 1.45],
      [-5.35, 0.1],
    ],
    -0.05,
    0.05,
  );
  return k;
}
function bomb() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [0.8, 0, 0.05, 0.05],
      [0.4, 0, 0.24, 0.24],
      [-0.4, 0, 0.22, 0.22],
      [-1, 0, 0.05, 0.05],
    ],
    7,
    "#3f4238",
  );
  k.box(0.5, 0.5, 0.04, -0.9, 0, 0, "#3f4238").box(0.5, 0.04, 0.5, -0.9, 0, 0, "#3f4238");
  return k;
}
/** Round marks on the wings of the Allies, or crosses on those of the others. */
function marks(k: Kit, x: number, y: number, z: number, r: number, cross: boolean) {
  for (const s of both) {
    if (cross) {
      k.box(r * 2, 0.03, r * 0.8, x, y, s * z, "#e9e4d2").box(r * 0.8, 0.04, r * 2, x, y, s * z, "#e9e4d2");
      k.box(r * 1.7, 0.06, r * 0.4, x, y, s * z, "#1e1d1b").box(
        r * 0.4,
        0.07,
        r * 1.7,
        x,
        y,
        s * z,
        "#1e1d1b",
      );
    } else {
      k.rod([x, y - 0.06, s * z], [x, y + 0.03, s * z], r, r, 12, "#2f4468");
      k.rod([x, y + 0.03, s * z], [x, y + 0.06, s * z], r * 0.45, r * 0.45, 9, "#a83226");
    }
  }
}
/** Black and white bands that Allied aircraft had since the landing in Normandy. */
function bands(k: Kit, x: number, long: number, y: number, z: number, wide: number) {
  for (const s of both)
    for (let i = 0; i < 5; i++)
      k.box(long, 0.03, wide, x, y, s * (z + i * wide), i % 2 ? "#23221f" : "#e9e4d2");
}
// Hawker Typhoon IB: 9.73 m long, 12.67 span, with four rockets under each wing.
function typhoon() {
  const k = new Kit(PLAIN);
  k.tube([
    [4.5, -0.05, 0.5, 0.44],
    [3.6, -0.05, 0.76, 0.54],
    [1.4, 0.08, 0.84, 0.56],
    [-0.8, 0.16, 0.78, 0.5],
    [-3.2, 0.18, 0.48, 0.3],
    [-5.1, 0.22, 0.14, 0.08],
  ]);
  k.rod([4.5, 0, 0], [5.2, 0, 0], 0.4, 0.06, 8, "#23221f");
  blades(k, 4.75, 0, 2.0);
  // The deep chin radiator that everybody knew it by.
  k.tube(
    [
      [4.3, -0.78, 0.42, 0.42],
      [3.2, -0.82, 0.5, 0.48],
      [1.8, -0.6, 0.3, 0.4],
    ],
    8,
    0.82,
  );
  k.rod([4.3, -0.78, 0], [4.34, -0.78, 0], 0.34, 0.34, 8, RUBBER);
  k.hull(
    [
      [1.1, 0.82, 0.32],
      [0.6, 1.26, 0.26],
      [-0.4, 1.24, 0.26],
      [-1.3, 0.86, 0.24],
    ],
    GLASS,
  );
  panel(k, [2.3, -0.6, -0.4, 0.3, 0.5], [2.1, -0.5, -0.46, 2.3, 0.44]);
  panel(k, [2.1, -0.5, -0.46, 2.3, 0.44], [1.1, -0.2, -0.05, 6.3, 0.14]);
  marks(k, 0.7, 0.02, 4.7, 0.66, false);
  bands(k, 0.75, 2.0, -0.12, 2.7, 0.28);
  for (const s of both)
    for (const z of [2.5, 2.9, 3.3, 3.7]) {
      k.rod([1.5, -0.72, s * z], [-0.1, -0.72, s * z], 0.05, 0.05, 5, STEEL);
      k.rod([1.5, -0.72, s * z], [1.9, -0.72, s * z], 0.09, 0.03, 6, "#3f4238");
    }
  panel(k, [-3.7, -4.95, 0.32, 0.08, 0.16], [-3.95, -4.85, 0.32, 1.95, 0.08]);
  k.side(
    [
      [-3.5, 0.4],
      [-4.3, 1.75],
      [-5.0, 1.7],
      [-5.35, 0.1],
    ],
    -0.05,
    0.05,
  );
  return k;
}
// Focke-Wulf Fw 190 A: 8.95 m long, 10.51 span, with its blunt radial engine.
function fw190() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [4.1, 0, 0.56, 0.56],
      [3.7, 0, 0.66, 0.66],
      [2.2, 0, 0.68, 0.64],
      [0.6, 0.1, 0.7, 0.5],
      [-1.4, 0.16, 0.56, 0.36],
      [-4.4, 0.24, 0.2, 0.12],
    ],
    11,
  );
  k.rod([4.1, 0, 0], [4.14, 0, 0], 0.46, 0.46, 9, RUBBER).rod(
    [4.14, 0, 0],
    [4.8, 0, 0],
    0.3,
    0.05,
    8,
    "#2b2b28",
  );
  blades(k, 4.3, 0, 1.65);
  k.hull(
    [
      [1.1, 0.74, 0.32],
      [0.5, 1.14, 0.22],
      [-0.6, 1.08, 0.24],
      [-1.7, 0.66, 0.2],
    ],
    GLASS,
  );
  panel(k, [2.0, -0.6, -0.36, 0.3, 0.42], [1.05, -0.5, 0.05, 5.2, 0.12]);
  marks(k, 0.4, 0.14, 3.9, 0.52, true);
  panel(k, [-3.2, -4.2, 0.36, 0.08, 0.14], [-3.45, -4.15, 0.36, 1.82, 0.06]);
  k.side(
    [
      [-3.0, 0.4],
      [-3.9, 1.6],
      [-4.5, 1.6],
      [-4.7, 0.1],
    ],
    -0.05,
    0.05,
  );
  return k;
}
// Douglas C-47: 19.4 m long, 29.0 span. The British called it the Dakota.
function dakota() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [8.9, -0.35, 0.3, 0.3],
      [8.0, -0.15, 0.95, 0.9],
      [6.0, 0, 1.3, 1.2],
      [0, 0, 1.32, 1.24],
      [-4.5, 0.2, 0.95, 0.85],
      [-10.0, 0.7, 0.2, 0.14],
    ],
    12,
  );
  k.hull(
    [
      [7.5, 0.62, 0.72],
      [6.6, 1.28, 0.62],
      [6.0, 1.28, 0.62],
      [6.0, 0.7, 0.9],
    ],
    GLASS,
  );
  for (const s of both)
    for (let i = 0; i < 6; i++) k.box(0.42, 0.34, 0.05, 3.6 - i * 1.25, 0.32, s * 1.2, GLASS);
  panel(k, [3.6, -1.1, -0.85, 0.6, 0.8], [3.5, -1.0, -0.8, 4.2, 0.66]);
  panel(k, [3.5, -1.0, -0.8, 4.2, 0.66], [0.4, -0.75, 0.25, 14.4, 0.16]);
  for (const s of both) {
    k.tube(
      [
        [5.0, -0.7, 0.62, 0.62],
        [4.4, -0.7, 0.78, 0.76],
        [2.6, -0.7, 0.72, 0.66],
        [-0.6, -0.75, 0.2, 0.2],
      ],
      9,
      0.92,
      s * 2.85,
    );
    k.rod([5.0, -0.7, s * 2.85], [5.04, -0.7, s * 2.85], 0.5, 0.5, 9, RUBBER);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      k.rod(
        [5.2, -0.7, s * 2.85],
        [5.18, -0.7 + Math.cos(a) * 1.7, s * 2.85 + Math.sin(a) * 1.7],
        0.11,
        0.05,
        4,
        RUBBER,
      );
    }
  }
  marks(k, 1.1, 0.0, 10.2, 0.95, false);
  bands(k, 1.3, 3.4, -0.42, 5.2, 0.55);
  panel(k, [-7.6, -9.6, 0.75, 0.1, 0.2], [-8.4, -9.5, 0.75, 4.0, 0.1]);
  k.side(
    [
      [-6.6, 0.9],
      [-8.4, 3.4],
      [-9.6, 3.4],
      [-10.3, 0.6],
    ],
    -0.08,
    0.08,
  );
  return k;
}
/** A canopy with its load. */
function chute() {
  const k = new Kit(PLAIN);
  k.loft(
    circle(2.6, 10),
    [
      [5.2, 1],
      [6.1, 0.86],
      [6.8, 0.5],
      [7.0, 0.12],
    ],
    "#ded8c0",
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    k.rod([0, 0.9, 0], [Math.cos(a) * 2.5, 5.2, Math.sin(a) * 2.5], 0.03, 0.03, 3, "#cfc9b0");
  }
  k.rod([0, -0.6, 0], [0, 0.9, 0], 0.26, 0.26, 7, "#4c5138", true);
  return k;
}
export const PLANES = {
  stuka: stuka(),
  hurricane: hurricane(),
  bomb: bomb(),
  typhoon: typhoon(),
  fw190: fw190(),
  dakota: dakota(),
  chute: chute(),
};
