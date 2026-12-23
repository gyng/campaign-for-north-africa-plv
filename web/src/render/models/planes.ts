// Aircraft that pass over a battle. Ju 87 B: 11 m long, 13.8 m span. Hurricane I: 9.6 m long, 12.2 m span.
// Bf 109 F: 8.9 and 9.9. Il-2: 11.6 and 14.6.
// A5M4: 7.56 m long, 11 m span. I-16: 6.07 m long, 9 m span.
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
/** Black and white crosses, or red stars, on top of both wings. */
function emblems(k: Kit, x: number, y: number, z: number, big: number, star: boolean) {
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
  emblems(k, 0.5, 0.07, 3.3, 0.9, false);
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
function polikarpov() {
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
  emblems(k, 0.2, 0.05, 2.9, 1.1, true);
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
  emblems(k, 0.6, 0.06, 4.7, 1.35, true);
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
/** `striped` is for Normandy and after. Nobody painted bands in Burma, or red on anything that flew there. */
function dakota(striped: boolean) {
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
  if (striped) {
    marks(k, 1.1, 0.0, 10.2, 0.95, false);
    bands(k, 1.3, 3.4, -0.42, 5.2, 0.55);
  } else
    for (const s of both) {
      k.rod([1.1, -0.06, s * 10.2], [1.1, 0.03, s * 10.2], 0.95, 0.95, 12, "#26406e");
      k.rod([1.1, 0.03, s * 10.2], [1.1, 0.06, s * 10.2], 0.45, 0.45, 9, "#9dc0d8");
    }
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
/** Bare metal, a round engine, and wheels that stay down in their spats. */
function a5m() {
  const k = new Kit(PLAIN);
  k.tube([
    [2.75, 0, 0.62, 0.62],
    [1.85, 0, 0.66, 0.66],
    [1.8, 0.02, 0.58, 0.54],
    [0.2, 0.1, 0.62, 0.48],
    [-1.6, 0.12, 0.4, 0.3],
    [-4.2, 0.16, 0.1, 0.06],
  ]);
  k.rod([2.76, 0, 0], [2.78, 0, 0], 0.52, 0.5, 12, "#2f2d2a").rod(
    [2.75, 0, 0],
    [3.1, 0, 0],
    0.2,
    0.05,
    8,
    "#a83226",
  );
  blades(k, 2.95, 0, 1.45);
  // The pilot sat in the open, with a fairing behind his head.
  k.hull([
    [0.1, 0.62, 0.2],
    [-0.1, 0.98, 0.16],
    [-1.6, 0.52, 0.12],
    [-1.6, 0.4, 0.16],
  ]);
  k.hull(
    [
      [0.95, 0.6, 0.22],
      [0.62, 0.94, 0.18],
      [0.5, 0.62, 0.22],
    ],
    GLASS,
  );
  panel(k, [1.5, -0.65, -0.3, 0.3, 0.32], [1.4, -0.6, -0.42, 1.7, 0.3]);
  panel(k, [1.4, -0.6, -0.42, 1.7, 0.3], [1.05, -0.45, -0.12, 4.2, 0.18]);
  panel(k, [1.05, -0.45, -0.12, 4.2, 0.18], [0.55, -0.15, 0.04, 5.5, 0.08]);
  for (const s of both) {
    k.tube(
      [
        [1.5, -1.25, 0.24, 0.12],
        [1.0, -1.1, 0.4, 0.15],
        [0.2, -1.15, 0.12, 0.05],
      ],
      7,
      0.92,
      s * 1.55,
    );
    k.rod([1.05, -0.4, s * 1.55], [1.05, -1.1, s * 1.55], 0.1, 0.12, 6, 0.9);
    k.rod([1.05, -1.5, s * 1.55 - 0.08], [1.05, -1.5, s * 1.55 + 0.08], 0.2, 0.2, 8, RUBBER, true);
    k.rod([0.35, -0.03, s * 3.9], [0.35, 0.04, s * 3.9], 0.6, 0.6, 12, "#b5321f");
    k.rod([-1.9, 0.14, s * 0.25], [-1.9, 0.14, s * 0.34], 0.26, 0.26, 10, "#b5321f");
  }
  panel(k, [-3.1, -4.1, 0.24, 0.08, 0.12], [-3.4, -4.0, 0.24, 1.6, 0.06], "#b5321f");
  k.side(
    [
      [-3.0, 0.3],
      [-3.6, 1.15],
      [-4.15, 1.1],
      [-4.4, 0.1],
    ],
    -0.04,
    0.04,
    "#b5321f",
  );
  return k.own("#c3c7c2");
}
/** Short and stout. Soviet and Chinese pilots flew it with the white sun on its wings. */
function i16() {
  const k = new Kit(PLAIN);
  k.tube([
    [2.35, 0, 0.66, 0.66],
    [1.4, 0, 0.7, 0.7],
    [0.2, 0.05, 0.68, 0.56],
    [-1.2, 0.08, 0.48, 0.38],
    [-3.3, 0.12, 0.1, 0.06],
  ]);
  k.rod([2.36, 0, 0], [2.38, 0, 0], 0.56, 0.54, 12, "#2f2d2a").rod(
    [2.35, 0, 0],
    [2.8, 0, 0],
    0.24,
    0.06,
    8,
    0.8,
  );
  blades(k, 2.55, 0, 1.4, 2);
  k.hull([
    [-0.35, 0.62, 0.24],
    [-0.5, 1.0, 0.18],
    [-1.8, 0.55, 0.12],
    [-1.8, 0.4, 0.16],
  ]);
  k.hull(
    [
      [0.55, 0.66, 0.26],
      [0.2, 1.0, 0.2],
      [0.02, 0.68, 0.24],
    ],
    GLASS,
  );
  panel(k, [1.25, -0.95, -0.28, 0.4, 0.34], [1.1, -0.8, -0.22, 2.2, 0.28]);
  panel(k, [1.1, -0.8, -0.22, 2.2, 0.28], [0.5, -0.45, -0.08, 4.5, 0.1]);
  for (const s of both) {
    const at = (x: number, y: number, z: number, r: number, wide: number, coat: string) =>
      k.rod([x, y, z], [x, y + wide, z], r, r, 12, coat);
    at(0.15, -0.14, s * 3.3, 0.52, 0.1, "#24477f");
    at(0.15, -0.03, s * 3.3, 0.3, 0.03, "#f1efe4");
  }
  panel(k, [-2.3, -3.15, 0.2, 0.08, 0.12], [-2.5, -3.05, 0.2, 1.4, 0.06]);
  // Blue and white bars on the rudder.
  k.side(
    [
      [-2.2, 0.3],
      [-2.6, 1.05],
      [-2.9, 1.1],
      [-2.95, 0.1],
    ],
    -0.05,
    0.05,
  );
  for (let i = 0; i < 6; i++) k.box(0.4, 0.16, 0.08, -3.1, 0.2 + i * 0.16, 0, i % 2 ? "#f1efe4" : "#24477f");
  return k.own("#66745a");
}
export const PLANES = {
  stuka: stuka(),
  hurricane: hurricane(),
  bomb: bomb(),
  typhoon: typhoon(),
  fw190: fw190(),
  dakota: dakota(true),
  dakotaEast: dakota(false),
  chute: chute(),
  a5m: a5m(),
  i16: i16(),
  bf109: bf109(),
  polikarpov: polikarpov(),
  il2: il2(),
};
