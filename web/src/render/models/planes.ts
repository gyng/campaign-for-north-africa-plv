// Aircraft that pass over a battle. Ju 87 B: 11 m long, 13.8 m span. Hurricane I: 9.6 m long, 12.2 m span.
// Bf 109 F: 8.9 and 9.9. I-16: 6.1 and 9.0. Il-2: 11.6 and 14.6.
import { DUSTED, GLASS, Kit, PLAIN, RUBBER, STEEL, both } from "./kit.ts";

type Edge = [front: number, back: number, y: number, z: number, thick: number];
/** A wing panel between two cuts. */
function panel(k: Kit, a: Edge, b: Edge, coat: string | number = 1) {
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
function blades(k: Kit, x: number, y: number, long: number) {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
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
/** Black and white crosses, or red stars, on top of both wings. */
function marks(k: Kit, x: number, y: number, z: number, big: number, star: boolean) {
  for (const s of both) {
    if (star) {
      const point = (i: number): [number, number, number] => {
        const r = i % 2 ? big * 0.2 : big * 0.52;
        const a = (i / 10) * Math.PI * 2;
        return [x + Math.cos(a) * r, y, s * z + Math.sin(a) * r];
      };
      for (let i = 0; i < 10; i++) k.tri([x, y, s * z], point(i + 1), point(i), "#b3261c");
      continue;
    }
    k.box(big, 0.03, big, x, y, s * z, "#e9e4d2");
    k.box(big * 1.05, 0.05, big * 0.34, x, y, s * z, "#1e1d1b").box(
      big * 0.34,
      0.05,
      big * 1.05,
      x,
      y,
      s * z,
      "#1e1d1b",
    );
  }
}
/** The Friedrich of 1941, with round wing tips and a round nose. */
function bf109() {
  const k = new Kit(DUSTED);
  k.tube([
    [3.35, 0.0, 0.34, 0.32],
    [2.6, 0.02, 0.5, 0.42],
    [1.1, 0.1, 0.64, 0.42],
    [-0.4, 0.16, 0.66, 0.4],
    [-2.4, 0.2, 0.36, 0.24],
    [-4.7, 0.3, 0.1, 0.06],
  ]);
  k.rod([3.35, 0, 0], [4.05, 0, 0], 0.33, 0.06, 8, "#4c5a3c");
  blades(k, 3.55, 0, 1.45);
  // The yellow under the engine and round the tail, so that the troops below knew them.
  k.hull(
    [
      [3.2, -0.18, 0.28],
      [2.4, -0.5, 0.24],
      [1.4, -0.56, 0.22],
      [1.4, -0.3, 0.36],
    ],
    "#d0a531",
  );
  k.box(0.5, 0.62, 0.44, -2.6, 0.2, 0, "#d0a531");
  k.hull(
    [
      [0.9, 0.7, 0.3],
      [0.4, 1.1, 0.22],
      [-0.6, 1.14, 0.22],
      [-1.5, 0.66, 0.24],
    ],
    GLASS,
  );
  panel(k, [1.5, -0.55, -0.38, 0.3, 0.3], [1.42, -0.42, -0.28, 1.6, 0.26]);
  panel(k, [1.42, -0.42, -0.28, 1.6, 0.26], [1.05, -0.12, 0.0, 4.4, 0.12]);
  panel(k, [1.05, -0.12, 0.0, 4.4, 0.12], [0.62, 0.2, 0.04, 4.92, 0.05]);
  marks(k, 0.5, 0.07, 3.3, 0.9, false);
  panel(k, [-3.7, -4.6, 0.5, 0.08, 0.1], [-3.95, -4.55, 0.5, 1.5, 0.05]);
  k.side(
    [
      [-3.5, 0.42],
      [-4.2, 1.36],
      [-4.7, 1.36],
      [-4.95, 0.3],
    ],
    -0.05,
    0.05,
  );
  return k;
}
/** Short, stubby and round: the Soviet fighter of the first summer. */
function i16() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [2.5, 0, 0.5, 0.5],
      [2.3, 0, 0.66, 0.66],
      [1.1, 0, 0.7, 0.68],
      [0.0, 0.08, 0.66, 0.56],
      [-1.6, 0.12, 0.42, 0.32],
      [-3.4, 0.16, 0.12, 0.08],
    ],
    10,
  );
  k.rod([2.5, 0, 0], [2.95, 0, 0], 0.22, 0.05, 8, 0.8);
  for (const a of [0.6, 0.6 + Math.PI])
    k.rod([2.68, 0, 0], [2.66, Math.cos(a) * 1.4, Math.sin(a) * 1.4], 0.1, 0.05, 4, RUBBER);
  // An open cockpit behind a small windscreen.
  k.hull(
    [
      [0.35, 0.6, 0.26],
      [0.05, 0.96, 0.16],
      [-0.1, 0.96, 0.16],
      [-0.1, 0.6, 0.26],
    ],
    GLASS,
  );
  k.box(0.6, 0.04, 0.36, -0.42, 0.68, 0, RUBBER).ball(-0.4, 0.82, 0, 0.14, "#5a4a3a");
  k.hull([
    [-0.72, 0.6, 0.2],
    [-0.76, 0.94, 0.12],
    [-2.4, 0.46, 0.1],
  ]);
  panel(k, [1.35, -0.75, -0.32, 0.4, 0.34], [1.2, -0.72, -0.24, 1.5, 0.28]);
  panel(k, [1.2, -0.72, -0.24, 1.5, 0.28], [0.82, -0.5, 0.0, 4.0, 0.1]);
  panel(k, [0.82, -0.5, 0.0, 4.0, 0.1], [0.35, -0.2, 0.04, 4.5, 0.04]);
  marks(k, 0.2, 0.05, 2.9, 1.1, true);
  panel(k, [-2.4, -3.3, 0.24, 0.08, 0.1], [-2.65, -3.2, 0.24, 1.6, 0.05]);
  k.side(
    [
      [-2.3, 0.3],
      [-2.85, 1.2],
      [-3.3, 1.2],
      [-3.6, 0.1],
    ],
    -0.05,
    0.05,
  );
  return k;
}
/** The armoured attack aircraft, still with one seat in 1941. */
function il2() {
  const k = new Kit(PLAIN);
  k.tube([
    [5.0, 0.0, 0.42, 0.38],
    [4.1, 0.0, 0.66, 0.5],
    [1.8, 0.08, 0.84, 0.58],
    [-0.3, 0.1, 0.8, 0.54],
    [-3.2, 0.16, 0.46, 0.32],
    [-6.1, 0.24, 0.13, 0.08],
  ]);
  k.rod([5.0, 0, 0], [5.6, 0, 0], 0.36, 0.06, 8, 0.8);
  blades(k, 5.2, 0, 1.6);
  k.box(0.9, 0.24, 0.42, 2.7, 0.72, 0, 0.9);
  k.hull(
    [
      [1.5, 0.82, 0.34],
      [0.95, 1.28, 0.24],
      [0.0, 1.3, 0.24],
      [-1.7, 0.72, 0.26],
    ],
    GLASS,
  );
  panel(k, [2.3, -0.6, -0.5, 0.4, 0.42], [2.15, -0.5, -0.46, 2.3, 0.38]);
  panel(k, [2.15, -0.5, -0.46, 2.3, 0.38], [1.2, -0.45, 0.02, 7.0, 0.14]);
  for (const s of both) {
    // Pods for the wheels, and the barrels of two guns.
    k.tube(
      [
        [2.8, -0.72, 0.12, 0.1],
        [2.1, -0.72, 0.34, 0.24],
        [0.2, -0.7, 0.3, 0.22],
        [-0.7, -0.62, 0.06, 0.05],
      ],
      7,
      0.92,
      s * 2.3,
    );
    k.rod([1.9, -0.36, s * 2.95], [3.1, -0.36, s * 2.95], 0.05, 0.04, 5, STEEL);
  }
  marks(k, 0.6, 0.06, 4.7, 1.35, true);
  panel(k, [-4.5, -5.8, 0.4, 0.1, 0.14], [-4.8, -5.7, 0.4, 2.4, 0.07]);
  k.side(
    [
      [-4.4, 0.4],
      [-5.2, 1.6],
      [-5.9, 1.55],
      [-6.25, 0.2],
    ],
    -0.06,
    0.06,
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
export const PLANES = {
  stuka: stuka(),
  hurricane: hurricane(),
  bomb: bomb(),
  bf109: bf109(),
  i16: i16(),
  il2: il2(),
};
