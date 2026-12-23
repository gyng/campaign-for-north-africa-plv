// What fought on the Yangtze in 1938. Sizes are the real ones: Type 89 I-Go 5.73 x 2.18 x 2.56 m, Type 94 tankette
// 3.08 x 1.62 x 1.62, T-26 of 1933 4.62 x 2.44 x 2.24, Type 94 six-wheeled lorry 5.4 x 1.9, GAZ-AA 5.34 x 2.04.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, TRACK, WOOD, both, circle, mirror } from "./kit.ts";
import { type Mount, shelf, stowage } from "./tanks.ts";
import { axle, bed, guard, tilt } from "./wheels.ts";

function type89() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 0.92;
    k.track(
      [
        [2.15, 0.78, 0.34],
        [-2.2, 0.72, 0.34],
        [1.7, 0.26, 0.18],
        [-1.75, 0.26, 0.18],
        [0, 1.06, 0.07],
      ],
      z,
      0.3,
      28,
    );
    // Nine small wheels behind a girder.
    for (let i = 0; i < 9; i++) k.wheel(1.72 - i * 0.43, 0.25, z, 0.17, 0.24, s, 0.2);
    k.side(
      [
        [1.75, 0.38],
        [1.55, 0.62],
        [-1.6, 0.62],
        [-1.8, 0.38],
      ],
      z + (s > 0 ? 0.1 : -0.16),
      z + (s > 0 ? 0.16 : -0.1),
      0.86,
    );
    k.wheel(2.15, 0.78, z, 0.31, 0.22, s, 0.1).wheel(-2.2, 0.72, z, 0.31, 0.22, s, 0.1);
    for (const x of [1.2, 0.4, -0.4, -1.2]) k.wheel(x, 0.99, z, 0.09, 0.2, s);
    k.rod([-0.4, 1.36, s * 0.98], [-1.7, 1.36, s * 0.98], 0.09, 0.09, 7, "#7b5a45", true);
  }
  k.hull([
    [2.3, 0.62, 0.74],
    [1.95, 0.42, 0.74],
    [-2.0, 0.42, 0.74],
    [-2.4, 0.8, 0.74],
    [-2.35, 1.18, 0.74],
    [1.4, 1.22, 0.74],
    [2.35, 0.95, 0.74],
  ]);
  shelf(k, -2.3, 2.3, 1.18, 0.7, 1.08);
  // The tall fighting compartment, with an upright front.
  k.hull([
    [1.3, 1.18, 0.98],
    [1.22, 1.74, 0.92],
    [-0.75, 1.74, 0.92],
    [-0.85, 1.18, 0.98],
  ]);
  k.hull([
    [-0.8, 1.18, 0.8],
    [-0.8, 1.55, 0.74],
    [-2.1, 1.42, 0.7],
    [-2.3, 1.18, 0.76],
  ]);
  k.box(0.05, 0.16, 0.4, 1.28, 1.52, 0.4, GLASS).ball(1.27, 1.46, -0.42, 0.14);
  k.rod([1.34, 1.46, -0.42], [1.72, 1.46, -0.42], 0.035, 0.03, 5, STEEL);
  // The tail that carried it over trenches.
  for (const s of both)
    k.rod([-2.2, 0.95, s * 0.4], [-2.85, 0.62, s * 0.4], 0.05, 0.05, 5, STEEL).rod(
      [-2.2, 0.55, s * 0.4],
      [-2.85, 0.62, s * 0.4],
      0.05,
      0.05,
      5,
      STEEL,
    );
  k.rod([-2.85, 0.62, -0.45], [-2.85, 0.62, 0.45], 0.08, 0.08, 6, STEEL, true);
  return k;
}
function type89Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [0.78, 0.36],
      [0.3, 0.74],
      [-0.4, 0.74],
      [-0.85, 0.42],
    ]),
    [
      [0, 1],
      [0.56, 0.82],
    ],
  );
  k.loft(
    circle(0.3, 9),
    [
      [0.55, 1],
      [0.82, 0.9],
    ],
    0.92,
    [-0.2, 0.18],
  );
  k.box(0.2, 0.3, 0.42, 0.74, 0.3, 0, 0.9);
  // A machine gun looks out behind.
  k.rod([-0.75, 0.32, -0.2], [-1.2, 0.34, -0.24], 0.035, 0.03, 5, STEEL);
  k.slides = true;
  k.rod([0.8, 0.3, 0], [1.12, 0.3, 0], 0.11, 0.095, 8, 0.85).rod(
    [1.12, 0.3, 0],
    [1.5, 0.3, 0],
    0.07,
    0.065,
    7,
    0.72,
  );
  return k;
}
function type94tk() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 0.68;
    k.track(
      [
        [1.18, 0.52, 0.25],
        [-1.2, 0.46, 0.24],
        [0.72, 0.26, 0.18],
        [-0.78, 0.26, 0.18],
        [0, 0.78, 0.06],
      ],
      z,
      0.2,
      22,
    );
    for (const x of [0.74, 0.32, -0.36, -0.78]) k.wheel(x, 0.27, z, 0.19, 0.17, s, 0.24);
    for (const x of [0.53, -0.57]) k.box(0.62, 0.08, 0.06, x, 0.4, z + s * 0.11, 0.85);
    k.wheel(1.18, 0.52, z, 0.23, 0.15, s, 0.1).wheel(-1.2, 0.46, z, 0.22, 0.15, s, 0.12);
  }
  k.hull([
    [1.42, 0.5, 0.56],
    [1.2, 0.3, 0.56],
    [-1.3, 0.3, 0.56],
    [-1.46, 0.6, 0.56],
    [-1.4, 0.86, 0.56],
    [0.5, 0.9, 0.56],
    [1.4, 0.7, 0.56],
  ]);
  shelf(k, -1.45, 1.4, 0.84, 0.54, 0.79);
  k.hull([
    [0.62, 0.84, 0.6],
    [0.42, 1.2, 0.54],
    [-1.05, 1.2, 0.54],
    [-1.3, 0.84, 0.62],
  ]);
  k.box(0.04, 0.12, 0.3, 0.54, 1.06, 0.24, GLASS);
  k.rod([0.2, 0.98, -0.64], [-0.9, 0.98, -0.64], 0.07, 0.07, 6, "#7b5a45", true);
  return k;
}
function type94tkTurret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.42, 9), [
    [0, 1],
    [0.36, 0.8],
  ]);
  k.box(0.12, 0.18, 0.2, 0.4, 0.2, 0, 0.88);
  k.slides = true;
  k.rod([0.4, 0.2, 0], [0.95, 0.21, 0], 0.035, 0.028, 5, STEEL);
  return k;
}
function t26() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 1.02;
    k.track(
      [
        [1.95, 0.72, 0.32],
        [-1.95, 0.6, 0.27],
        [1.35, 0.25, 0.17],
        [-1.45, 0.25, 0.17],
        [0, 0.98, 0.07],
      ],
      z,
      0.28,
    );
    // Four pairs of wheels on leaf springs, as on the Vickers that it was copied from.
    for (const x of [1.36, 1.0, 0.5, 0.14, -0.38, -0.74, -1.12, -1.48])
      k.wheel(x, 0.25, z, 0.16, 0.24, s, 0.2);
    for (const x of [0.76, -0.94])
      k.side(
        [
          [x - 0.6, 0.38],
          [x + 0.6, 0.38],
          [x + 0.1, 0.62],
          [x - 0.1, 0.62],
        ],
        z - 0.08,
        z + 0.08,
        0.84,
      );
    k.wheel(1.95, 0.72, z, 0.3, 0.2, s, 0.08).wheel(-1.95, 0.6, z, 0.25, 0.2, s, 0.1);
    for (const x of [1.0, 0.3, -0.45, -1.15]) k.wheel(x, 0.92, z, 0.1, 0.2, s);
  }
  k.hull([
    [2.15, 0.62, 0.8],
    [1.9, 0.4, 0.8],
    [-2.0, 0.4, 0.8],
    [-2.3, 0.75, 0.8],
    [-2.2, 1.05, 0.8],
    [1.2, 1.1, 0.8],
    [2.1, 0.86, 0.8],
  ]);
  shelf(k, -2.28, 2.2, 1.08, 0.78, 1.2);
  k.hull([
    [1.05, 1.06, 0.98],
    [0.95, 1.5, 0.96],
    [-0.6, 1.5, 0.96],
    [-0.6, 1.06, 0.98],
  ]);
  k.hull([
    [-0.6, 1.06, 0.86],
    [-0.6, 1.36, 0.78],
    [-1.95, 1.26, 0.74],
    [-2.25, 1.06, 0.8],
  ]);
  // The driver looks out on the right, beside the turret.
  k.hull(
    [
      [1.5, 0.95, 0.3],
      [1.35, 1.4, 0.28],
      [0.9, 1.45, 0.28],
      [0.9, 0.95, 0.3],
    ],
    1,
    0.4,
  );
  k.box(0.04, 0.12, 0.36, 1.44, 1.26, 0.4, GLASS);
  for (const x of [-1.0, -1.5]) k.box(0.34, 0.05, 1.1, x, 1.36, 0, 0.75);
  stowage(k, -1.9, 1.24, 0, 1.0);
  return k;
}
function t26Turret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.68, 12), [
    [0, 1],
    [0.56, 0.99],
    [0.64, 0.9],
  ]);
  // The bustle, for the wireless and more shells.
  k.hull([
    [-0.4, 0.08, 0.44],
    [-1.05, 0.14, 0.4],
    [-1.05, 0.56, 0.4],
    [-0.4, 0.62, 0.44],
  ]);
  k.box(0.18, 0.34, 0.56, 0.68, 0.32, 0, 0.9);
  k.slides = true;
  k.rod([0.75, 0.32, 0], [1.1, 0.32, 0], 0.09, 0.075, 8, 0.85).rod(
    [1.1, 0.32, 0],
    [2.35, 0.32, 0],
    0.052,
    0.044,
    7,
    0.75,
  );
  return k;
}

/** Wooden wheels with spokes, as horse artillery had. */
function spokes(k: Kit, r: number, z: number) {
  for (const s of both) {
    const [n, w] = [12, 0.05];
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      k.rod(
        [Math.cos(a) * r * 0.95, r + Math.sin(a) * r * 0.95, s * z],
        [Math.cos(b) * r * 0.95, r + Math.sin(b) * r * 0.95, s * z],
        w,
        w,
        4,
        TRACK,
      );
      if (i % 2)
        k.rod([0, r, s * z], [Math.cos(a) * r * 0.9, r + Math.sin(a) * r * 0.9, s * z], 0.03, 0.03, 4, WOOD);
    }
    k.rod([0, r, s * (z - 0.1)], [0, r, s * (z + 0.12)], 0.1, 0.08, 7, STEEL);
  }
}
/** The Type 41 mountain gun: barrel 1.3 m, on wheels a metre high. Horses carried it in pieces. */
function mountain75() {
  const k = new Kit(PLAIN);
  spokes(k, 0.5, 0.56);
  k.box(0.3, 0.2, 1.0, 0, 0.5, 0, 0.8);
  k.rod([0.05, 0.5, -0.16], [-1.95, 0.12, -0.05], 0.06, 0.05, 5, 0.85);
  k.rod([0.05, 0.5, 0.16], [-1.95, 0.12, 0.05], 0.06, 0.05, 5, 0.85);
  k.box(0.1, 0.34, 0.42, -1.96, 0.16, 0, 0.7);
  for (const s of both) {
    k.quad([0.34, 0.34, 0], [0.34, 0.34, s * 0.52], [0.24, 1.14, s * 0.5], [0.24, 1.14, 0]);
    k.quad([0.34, 0.34, 0], [0.24, 1.14, 0], [0.24, 1.14, s * 0.5], [0.34, 0.34, s * 0.52], 0.78);
  }
  k.rod([-0.45, 0.68, 0], [0.72, 0.86, 0], 0.08, 0.08, 6, 0.85, true);
  k.slides = true;
  k.box(0.26, 0.22, 0.22, -0.5, 0.84, 0, STEEL);
  k.rod([-0.42, 0.84, 0], [0.86, 1.04, 0], 0.085, 0.065, 8, 0.75, true);
  return k;
}
/** The 3.7 cm Pak 36: 1.17 m high and 1.65 wide. The Japanese 37 mm Type 94 was much like it. */
function pak36() {
  const k = new Kit(PLAIN);
  for (const s of both) k.wheel(0, 0.42, s * 0.62, 0.42, 0.14, s, 0.22, 0.85);
  k.box(0.32, 0.2, 1.05, 0, 0.42, 0, 0.8);
  for (const s of both) {
    k.rod([0, 0.4, s * 0.22], [-2.0, 0.14, s * 0.85], 0.06, 0.05, 6, 0.85);
    k.box(0.12, 0.3, 0.3, -2.0, 0.15, s * 0.85, 0.7);
    // The shield leans well back.
    k.quad([0.46, 0.34, 0], [0.46, 0.34, s * 0.54], [0.06, 1.12, s * 0.5], [0.06, 1.12, 0]);
    k.quad([0.46, 0.34, 0], [0.06, 1.12, 0], [0.06, 1.12, s * 0.5], [0.46, 0.34, s * 0.54], 0.78);
    k.quad([0.46, 0.34, s * 0.54], [0.2, 0.34, s * 0.8], [-0.1, 0.98, s * 0.74], [0.06, 1.12, s * 0.5], 0.94);
    k.quad([0.46, 0.34, s * 0.54], [0.06, 1.12, s * 0.5], [-0.1, 0.98, s * 0.74], [0.2, 0.34, s * 0.8], 0.75);
  }
  k.slides = true;
  k.box(0.28, 0.18, 0.18, -0.4, 0.7, 0, STEEL);
  k.rod([-0.3, 0.71, 0], [0.6, 0.72, 0], 0.07, 0.06, 7, 0.8).rod(
    [0.6, 0.72, 0],
    [1.4, 0.73, 0],
    0.036,
    0.032,
    6,
    0.75,
  );
  return k;
}

function type94truck() {
  const k = new Kit(PLAIN);
  axle(k, 1.75, 0.43, 0.74);
  axle(k, -1.0, 0.43, 0.72, true);
  axle(k, -1.98, 0.43, 0.72, true);
  k.box(5.0, 0.18, 0.7, -0.1, 0.72, 0, RUBBER);
  // A tall square radiator and a long bonnet, then an open cab under canvas.
  k.hull([
    [2.45, 0.72, 0.36],
    [2.45, 1.5, 0.36],
    [1.15, 1.56, 0.46],
    [1.15, 0.72, 0.48],
  ]);
  k.box(0.07, 0.68, 0.58, 2.47, 1.1, 0, STEEL).box(0.1, 0.14, 1.6, 2.66, 0.66, 0, 0.8);
  for (const s of both) {
    guard(k, 1.75, 0.46, s * 0.75, 0.3, 0.58);
    k.rod([2.4, 1.14, s * 0.56], [2.54, 1.14, s * 0.56], 0.1, 0.12, 7, "#d8d2b8", true);
  }
  k.hull([
    [1.18, 0.72, 0.84],
    [1.18, 1.52, 0.84],
    [0.2, 1.42, 0.84],
    [0.2, 0.72, 0.84],
  ]);
  k.hull(
    [
      [1.16, 1.52, 0.76],
      [1.02, 2.04, 0.72],
      [0.95, 2.04, 0.72],
      [1.08, 1.52, 0.76],
    ],
    GLASS,
  );
  k.hull(
    [
      [1.12, 2.02, 0.8],
      [0.95, 2.14, 0.74],
      [0.2, 2.16, 0.74],
      [0.14, 2.0, 0.8],
      [0.14, 1.42, 0.8],
      [0.22, 1.42, 0.8],
      [0.24, 1.98, 0.8],
    ],
    "#7d7a58",
  );
  bed(k, -2.72, 0.1, 1.0, 0.94);
  tilt(k, -2.68, 0.06, 1.28, 2.56, 0.92, "#8c8860", "#74704e");
  return k;
}
function gaz() {
  const k = new Kit(PLAIN);
  axle(k, 1.72, 0.42, 0.74);
  axle(k, -1.6, 0.42, 0.74, true);
  k.box(4.8, 0.16, 0.66, -0.1, 0.68, 0, RUBBER);
  // The Ford of 1930, built at Gorky.
  k.hull([
    [2.3, 0.7, 0.33],
    [2.32, 1.3, 0.35],
    [1.2, 1.44, 0.5],
    [1.2, 0.7, 0.52],
  ]);
  k.box(0.06, 0.54, 0.54, 2.33, 1.02, 0, STEEL).box(0.08, 0.1, 1.5, 2.6, 0.62, 0, 0.8);
  for (const s of both) {
    guard(k, 1.72, 0.46, s * 0.76, 0.3, 0.56);
    k.rod([2.26, 1.1, s * 0.5], [2.4, 1.1, s * 0.5], 0.09, 0.12, 7, "#d8d2b8", true);
  }
  k.hull([
    [1.22, 0.7, 0.72],
    [1.22, 1.42, 0.72],
    [1.06, 1.94, 0.68],
    [0.3, 1.98, 0.68],
    [0.22, 1.86, 0.7],
    [0.22, 0.7, 0.72],
  ]);
  k.hull(
    [
      [1.25, 1.46, 0.58],
      [1.12, 1.86, 0.54],
      [0.95, 1.86, 0.54],
      [0.95, 1.46, 0.58],
    ],
    GLASS,
  );
  k.box(0.42, 0.34, 1.46, 0.66, 1.64, 0, GLASS);
  // An open bed of planks, with sacks and boxes under a sheet.
  bed(k, -2.6, 0.12, 0.96, 0.98);
  k.box(1.1, 0.42, 1.5, -0.7, 1.42, 0, "#8f8763").box(0.9, 0.34, 1.4, -1.85, 1.36, 0, "#7a6a4a");
  return k;
}

export const CHINA = {
  type89: type89(),
  type89Turret: type89Turret(),
  type94tk: type94tk(),
  type94tkTurret: type94tkTurret(),
  t26: t26(),
  t26Turret: t26Turret(),
  mountain75: mountain75(),
  pak36: pak36(),
  type94truck: type94truck(),
  gaz: gaz(),
};
export const CHINA_MOUNTS: Record<string, Mount> = {
  type89: { x: 0.25, y: 1.74, muzzle: 1.5, rise: 0.3 },
  type94tk: { x: -0.55, y: 1.2, muzzle: 0.95, rise: 0.21 },
  t26: { x: 0.2, y: 1.5, muzzle: 2.35, rise: 0.32 },
  mountain75: { x: 0, y: 0, muzzle: 0.86, rise: 1.04 },
  pak36: { x: 0, y: 0, muzzle: 1.4, rise: 0.73 },
};
