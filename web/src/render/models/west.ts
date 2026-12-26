// What fought in the west in 1944. Real sizes, long by wide by high: Panther G hull 6.87 x 3.27 x 2.99 m, Tiger II
// 7.38 x 3.76 x 3.09, StuG III G 5.4 x 2.95 x 2.16, Sherman Firefly 7.77 with its gun, Sd.Kfz. 251 D 5.98 x 2.1 x 1.75,
// jeep 3.36 x 1.57 x 1.32 with the windscreen down. Barrels: 8.8 cm Flak 36 4.94 m, 7.5 cm Pak 40 3.45, 6-pounder 2.85.
import { BLOTCH, GLASS, Kit, PLAIN, RUBBER, STEEL, WOOD, both, circle, mirror } from "./kit.ts";
import { shermanHull } from "./later.ts";
import { type Mount, shelf } from "./tanks.ts";

const OLIVE = "#5d5c3c";
const WEB = "#8b8458";

/** Big wheels that overlap, as the late German tanks have them. */
function overlapped(k: Kit, at: number[], r: number, z: number, wide: number, front: number, back: number) {
  for (const s of both) {
    k.track(
      [
        [front, 0.82, 0.36],
        [back, 0.7, 0.32],
        [at[0], r + 0.05, r],
        [at[at.length - 1], r + 0.05, r],
      ],
      s * z,
      wide,
      30,
    );
    at.forEach((x, i) =>
      k.wheel(x, r + 0.05, s * (z + (i % 2 ? -0.08 : 0.1)), r, wide * 0.5, s, 0.14, i % 2 ? 0.66 : 0.82),
    );
    k.wheel(front, 0.82, s * z, 0.34, wide * 0.6, s, 0.1).wheel(back, 0.7, s * z, 0.3, wide * 0.6, s, 0.12);
  }
}
/** A long barrel with a muzzle brake, from a turret's front at `x`. */
function longGun(k: Kit, x: number, y: number, long: number, r: number) {
  k.slides = true;
  k.rod([x, y, 0], [x + long * 0.5, y, 0], r * 1.25, r, 8, 0.85);
  k.rod([x + long * 0.5, y, 0], [x + long - 0.4, y, 0], r, r * 0.8, 8, 0.8);
  k.rod([x + long - 0.4, y, 0], [x + long, y, 0], r * 1.5, r * 1.35, 8, 0.7, true);
  k.slides = false;
}

export function panther() {
  const k = new Kit(BLOTCH);
  overlapped(k, [1.95, 1.4, 0.85, 0.3, -0.25, -0.8, -1.35, -1.9], 0.43, 1.3, 0.62, 2.75, -2.75);
  k.hull([
    [3.25, 1.0, 0.98],
    [2.6, 0.52, 0.98],
    [-2.9, 0.52, 0.98],
    [-3.4, 1.35, 0.98],
    [2.8, 1.3, 0.98],
  ]);
  // One sloped plate in front, and sides that lean in over the tracks.
  k.hull([
    [3.05, 1.22, 1.6],
    [1.75, 1.9, 1.3],
    [-3.1, 1.9, 1.3],
    [-3.45, 1.35, 1.55],
    [-3.3, 1.2, 1.6],
  ]);
  for (const s of both) {
    k.box(4.6, 0.36, 0.03, -0.3, 1.06, s * 1.64, 0.92);
    k.rod([-3.45, 1.4, s * 0.35], [-3.6, 2.05, s * 0.35], 0.09, 0.07, 6, "#6a4a38");
    k.box(0.36, 0.4, 0.5, -3.55, 1.42, s * 1.0, 0.86);
  }
  k.ball(2.42, 1.6, 0.6, 0.16).rod([2.5, 1.6, 0.6], [2.8, 1.58, 0.6], 0.035, 0.035, 5, STEEL);
  for (const s of both) k.rod([-2.2, 1.9, s * 0.8], [-2.2, 1.97, s * 0.8], 0.38, 0.36, 9, 0.7);
  k.rod([1.4, 1.5, 1.52], [-1.9, 1.5, 1.52], 0.06, 0.06, 5, WOOD);
  return k;
}
function pantherTurret() {
  const k = new Kit(BLOTCH);
  k.loft(
    mirror([
      [1.1, 0.72],
      [0.1, 1.12],
      [-1.15, 1.0],
      [-1.35, 0.7],
    ]),
    [
      [0, 1],
      [0.78, 0.78],
    ],
  );
  // The mantlet is a slice of a drum.
  k.rod([1.0, 0.38, -0.7], [1.0, 0.38, 0.7], 0.32, 0.32, 10, 0.94, true);
  k.loft(
    circle(0.36, 10),
    [
      [0.76, 1],
      [1.04, 0.95],
    ],
    0.92,
    [-0.55, -0.32],
  );
  k.loft(circle(0.26, 8), [[1.05, 1]], RUBBER, [-0.55, -0.32]);
  longGun(k, 1.25, 0.38, 3.6, 0.085);
  return k;
}
function tiger() {
  const k = new Kit(BLOTCH);
  overlapped(k, [2.3, 1.75, 1.2, 0.65, 0.1, -0.45, -1.0, -1.55, -2.1], 0.4, 1.42, 0.78, 3.0, -2.85);
  k.hull([
    [3.45, 0.98, 1.0],
    [2.85, 0.5, 1.0],
    [-3.1, 0.5, 1.0],
    [-3.6, 1.4, 1.0],
    [3.0, 1.35, 1.0],
  ]);
  k.hull([
    [3.35, 1.18, 1.8],
    [1.95, 1.95, 1.45],
    [-3.3, 1.95, 1.45],
    [-3.7, 1.35, 1.78],
    [-3.5, 1.18, 1.8],
  ]);
  for (const s of both) {
    k.box(5.4, 0.3, 0.03, -0.2, 1.08, s * 1.85, 0.92);
    k.rod([-3.68, 1.4, s * 0.4], [-3.85, 2.15, s * 0.4], 0.1, 0.08, 6, "#6a4a38");
    k.rod([-2.4, 1.95, s * 0.85], [-2.4, 2.02, s * 0.85], 0.42, 0.4, 9, 0.7);
  }
  k.ball(2.68, 1.62, 0.7, 0.17).rod([2.76, 1.62, 0.7], [3.05, 1.6, 0.7], 0.035, 0.035, 5, STEEL);
  return k;
}
function tigerTurret() {
  const k = new Kit(BLOTCH);
  // Long, narrow in front, with a bustle behind.
  k.loft(
    mirror([
      [1.35, 0.5],
      [0.2, 1.02],
      [-1.4, 1.02],
      [-1.95, 0.8],
    ]),
    [
      [0, 1],
      [0.82, 0.82],
    ],
  );
  k.rod([1.25, 0.42, 0], [1.75, 0.42, 0], 0.36, 0.17, 9, 0.92);
  k.loft(
    circle(0.38, 10),
    [
      [0.8, 1],
      [1.06, 0.95],
    ],
    0.92,
    [-0.45, -0.35],
  );
  longGun(k, 1.75, 0.42, 4.38, 0.1);
  return k;
}
function stug() {
  const k = new Kit(BLOTCH);
  for (const s of both) {
    const z = s * 1.25;
    k.track(
      [
        [2.22, 0.74, 0.36],
        [-2.3, 0.66, 0.34],
        [1.5, 0.33, 0.26],
        [-1.6, 0.33, 0.26],
        [0, 1.02, 0.08],
      ],
      z,
      0.4,
    );
    for (let i = 0; i < 6; i++) k.wheel(1.52 - i * 0.61, 0.34, z, 0.27, 0.32, s);
    k.wheel(2.22, 0.74, z, 0.33, 0.24, s, 0.1).wheel(-2.3, 0.66, z, 0.31, 0.24, s, 0.12);
    // Thin plates hung on the sides.
    k.box(1.55, 0.62, 0.03, 0.85, 1.12, s * 1.5, 0.9).box(1.55, 0.62, 0.03, -0.75, 1.12, s * 1.5, 0.96);
  }
  k.hull([
    [2.55, 0.85, 1.03],
    [2.3, 0.45, 1.03],
    [-2.3, 0.45, 1.03],
    [-2.68, 0.9, 1.03],
    [-2.5, 1.3, 1.03],
    [1.5, 1.28, 1.03],
    [2.5, 1.0, 1.03],
  ]);
  shelf(k, -2.65, 2.62, 1.14, 1.0, 1.45);
  k.hull([
    [1.5, 1.18, 1.3],
    [1.15, 1.75, 1.12],
    [0.2, 2.0, 1.02],
    [-1.05, 1.95, 1.05],
    [-1.3, 1.18, 1.3],
  ]);
  k.box(1.2, 0.3, 1.7, -1.9, 1.4, 0, 0.9).box(0.5, 0.05, 1.2, -1.9, 1.57, 0, 0.72);
  // The commander's cupola, and a machine gun behind its little shield.
  k.loft(
    circle(0.33, 9),
    [
      [1.9, 1],
      [2.14, 0.92],
    ],
    0.92,
    [-0.55, -0.5],
  );
  k.box(0.04, 0.34, 0.5, 0.1, 2.12, 0.42, 0.88).rod(
    [0.05, 2.14, 0.42],
    [0.62, 2.16, 0.42],
    0.03,
    0.03,
    5,
    STEEL,
  );
  k.rod([1.3, 1.45, 0], [1.75, 1.47, 0], 0.32, 0.2, 9, 0.94);
  longGun(k, 1.7, 1.47, 2.4, 0.085);
  return k;
}
function fireflyTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [0.98, 0.4],
      [0.6, 0.78],
      [-0.1, 0.92],
      [-0.75, 0.8],
      [-1.25, 0.46],
    ]),
    [
      [0, 0.92],
      [0.32, 1],
      [0.6, 0.93],
      [0.76, 0.72],
    ],
  );
  // The wireless went into a box behind, to make room for the bigger gun.
  k.box(0.62, 0.44, 0.92, -1.48, 0.42, 0, 0.94);
  k.box(0.34, 0.46, 0.9, 1.02, 0.36, 0, 0.93);
  k.loft(
    circle(0.34, 9),
    [
      [0.77, 1],
      [0.92, 0.94],
    ],
    0.9,
    [-0.15, 0.3],
  ).loft(circle(0.24, 8), [[0.93, 1]], RUBBER, [-0.15, 0.3]);
  longGun(k, 1.18, 0.36, 3.72, 0.075);
  return k;
}
function sdkfz251() {
  const k = new Kit(BLOTCH);
  for (const s of both) {
    const z = s * 0.84;
    k.track(
      [
        [0.75, 0.56, 0.28],
        [-2.5, 0.5, 0.28],
        [0.2, 0.36, 0.3],
        [-1.9, 0.36, 0.3],
      ],
      z,
      0.28,
      22,
    );
    for (let i = 0; i < 5; i++)
      k.wheel(0.22 - i * 0.53, 0.36, z + s * (i % 2 ? -0.04 : 0.06), 0.3, 0.18, s, 0.18, i % 2 ? 0.68 : 0.82);
    k.wheel(0.75, 0.56, z, 0.26, 0.2, s, 0.1);
    k.wheel(2.05, 0.42, s * 0.82, 0.42, 0.24, s, 0.36);
    k.box(0.95, 0.06, 0.34, 2.05, 0.92, s * 0.84, 0.92).box(1.9, 0.22, 0.24, -0.9, 0.95, s * 0.92, 0.88);
  }
  // Plates lean out to the waist and in above it, open on top.
  k.hull([
    [2.95, 0.72, 0.42],
    [2.85, 1.05, 0.5],
    [1.35, 1.4, 0.68],
    [1.35, 0.6, 0.62],
  ]);
  k.loft(
    [
      [1.4, 0.62],
      [1.4, -0.62],
      [-2.85, -0.62],
      [-2.85, 0.62],
    ],
    [
      [0.6, 0.94],
      [1.02, 1.26],
    ],
  );
  for (const s of both) {
    k.quad([1.4, 1.02, s * 0.9], [-2.9, 1.02, s * 0.9], [-2.7, 1.66, s * 0.66], [1.05, 1.72, s * 0.66], 0.96);
    k.quad([1.4, 1.02, s * 0.9], [1.05, 1.72, s * 0.66], [-2.7, 1.66, s * 0.66], [-2.9, 1.02, s * 0.9], 0.6);
  }
  k.quad([1.4, 1.02, 0.88], [1.05, 1.72, 0.66], [1.05, 1.72, -0.66], [1.4, 1.02, -0.88]);
  k.quad([1.4, 1.02, 0.88], [1.4, 1.02, -0.88], [1.05, 1.72, -0.66], [1.05, 1.72, 0.66], 0.6);
  k.box(1.0, 0.06, 1.34, 0.6, 1.7, 0, 0.9);
  for (const s of both) {
    k.box(2.4, 0.08, 0.3, -1.3, 1.1, s * 0.6, WOOD);
    for (const x of [-0.6, -1.3, -2.0]) k.ball(x, 1.58, s * 0.5, 0.14, "#59604c");
  }
  k.box(0.04, 0.4, 0.62, 0.35, 1.9, 0, 0.9).rod([0.3, 1.92, 0], [0.95, 1.95, 0], 0.03, 0.03, 5, STEEL);
  return k;
}
function jeep() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    for (const x of [1.0, -1.02]) k.wheel(x, 0.37, s * 0.66, 0.37, 0.18, s, 0.36);
    k.box(0.86, 0.05, 0.3, 1.02, 0.82, s * 0.62, 0.95);
    k.box(1.0, 0.36, 0.06, -1.1, 0.82, s * 0.74);
    k.rod([1.52, 0.72, s * 0.36], [1.58, 0.72, s * 0.36], 0.1, 0.1, 7, "#d8d2b8", true);
    k.box(0.42, 0.5, 0.42, -0.42, 0.88, s * 0.34, WEB);
  }
  k.box(3.1, 0.2, 1.05, -0.05, 0.5, 0, 0.8);
  k.hull([
    [1.52, 0.5, 0.42],
    [1.52, 0.94, 0.42],
    [0.5, 1.02, 0.5],
    [0.5, 0.5, 0.5],
  ]);
  k.box(0.04, 0.34, 0.6, 1.54, 0.72, 0, STEEL);
  k.box(0.08, 0.4, 1.4, 0.44, 0.86, 0, 0.95).box(1.2, 0.08, 1.4, -0.95, 0.62, 0, 0.85);
  // The windscreen lies flat on the bonnet.
  k.box(0.5, 0.05, 1.2, 0.78, 1.05, 0, 0.9).box(0.4, 0.06, 0.5, 0.78, 1.06, 0.3, GLASS);
  k.rod([0.32, 1.02, 0.34], [0.22, 1.08, 0.34], 0.19, 0.19, 8, RUBBER, true);
  k.box(0.06, 0.4, 1.5, -1.62, 0.82, 0);
  k.rod([-1.66, 0.88, 0.2], [-1.84, 0.88, 0.2], 0.34, 0.34, 9, RUBBER, true);
  k.box(0.5, 0.34, 0.9, -1.25, 0.86, 0, OLIVE);
  return k;
}

function gunWheels(k: Kit, r: number, z: number) {
  for (const s of both) k.wheel(0, r, s * z, r, 0.18, s, 0.34, 0.85);
}
function trails(k: Kit, long: number, spread: number, y: number) {
  for (const s of both) {
    k.rod([0, y, s * 0.28], [-long, 0.14, s * spread], 0.08, 0.06, 6, 0.85);
    k.box(0.12, 0.34, 0.42, -long, 0.17, s * spread, 0.7);
  }
}
/** A shield bent back at both sides, with its two faces. */
function shield(k: Kit, x: number, low: number, high: number, mid: number, wide: number) {
  for (const s of both) {
    const [a, b] = [x, x - 0.22];
    k.quad([a, low, 0], [a, low, s * mid], [b, high, s * mid], [b, high, 0]);
    k.quad([a, low, 0], [b, high, 0], [b, high, s * mid], [a, low, s * mid], 0.78);
    k.quad(
      [a, low, s * mid],
      [a - 0.35, low, s * wide],
      [b - 0.25, high - 0.08, s * wide],
      [b, high, s * mid],
      0.95,
    );
    k.quad(
      [a, low, s * mid],
      [b, high, s * mid],
      [b - 0.25, high - 0.08, s * wide],
      [a - 0.35, low, s * wide],
      0.75,
    );
  }
}
/** The British 6-pounder, which the Americans built as the 57 mm M1. */
function gun57() {
  const k = new Kit(PLAIN);
  gunWheels(k, 0.42, 0.78);
  k.box(0.4, 0.24, 1.3, 0, 0.5, 0, 0.8);
  trails(k, 2.4, 1.0, 0.42);
  shield(k, 0.5, 0.3, 1.2, 0.5, 0.86);
  k.slides = true;
  k.box(0.34, 0.26, 0.26, -0.5, 0.86, 0, STEEL);
  k.rod([-0.35, 0.87, 0], [0.9, 0.88, 0], 0.09, 0.075, 7, 0.8);
  k.rod([0.9, 0.88, 0], [2.4, 0.9, 0], 0.06, 0.05, 7, 0.75);
  return k;
}
function pak40() {
  const k = new Kit(BLOTCH);
  gunWheels(k, 0.46, 0.82);
  k.box(0.46, 0.28, 1.34, 0, 0.56, 0, 0.8);
  trails(k, 3.0, 1.2, 0.46);
  shield(k, 0.6, 0.32, 1.22, 0.52, 1.0);
  k.slides = true;
  k.box(0.42, 0.32, 0.32, -0.6, 0.92, 0, STEEL);
  k.rod([-0.4, 0.93, 0], [1.1, 0.94, 0], 0.12, 0.1, 7, 0.8);
  k.rod([1.1, 0.94, 0], [2.75, 0.95, 0], 0.075, 0.065, 7, 0.75);
  k.rod([2.75, 0.95, 0], [3.1, 0.95, 0], 0.13, 0.13, 7, 0.65, true);
  return k;
}
function flak88() {
  const k = new Kit(BLOTCH);
  // Off its wheels, on a cross with four feet.
  k.box(5.2, 0.24, 0.5, -0.1, 0.32, 0, 0.82);
  for (const s of both) {
    k.rod([0, 0.36, s * 0.2], [0, 0.26, s * 2.1], 0.14, 0.11, 6, 0.85);
    k.loft(
      circle(0.3, 8),
      [
        [0, 1],
        [0.12, 1],
      ],
      0.7,
      [0, s * 2.05],
    );
  }
  for (const x of [2.4, -2.6])
    k.loft(
      circle(0.3, 8),
      [
        [0, 1],
        [0.16, 1],
      ],
      0.7,
      [x, 0],
    );
  k.loft(circle(0.5, 9), [
    [0.4, 1],
    [1.25, 0.6],
  ]);
  shield(k, 0.95, 0.7, 2.1, 0.62, 1.05);
  const rise = 0.06;
  k.box(1.7, 0.34, 0.42, 0.2, 1.46, 0, 0.85);
  k.slides = true;
  k.box(0.5, 0.44, 0.44, -0.95, 1.62, 0, STEEL);
  k.rod([-0.8, 1.62, 0], [1.6, 1.62 + rise * 2, 0], 0.16, 0.13, 8, 0.82);
  k.rod([1.6, 1.62 + rise * 2, 0], [4.1, 1.62 + rise * 4, 0], 0.11, 0.08, 8, 0.78);
  k.slides = false;
  k.box(0.4, 0.4, 0.2, -0.3, 1.2, 0.62, 0.9).box(0.4, 0.4, 0.2, -0.3, 1.2, -0.62, 0.9);
  return k;
}
/** The 75 mm pack howitzer that came apart for parachutes. */
function pack75() {
  const k = new Kit(PLAIN);
  gunWheels(k, 0.38, 0.52);
  k.box(0.36, 0.24, 0.8, 0, 0.46, 0, 0.8);
  k.hull(
    [
      [0.1, 0.36, 0.2],
      [-2.0, 0.06, 0.12],
      [-2.05, 0.22, 0.12],
      [0.1, 0.62, 0.2],
    ],
    0.9,
  );
  k.box(1.2, 0.18, 0.24, 0.15, 0.66, 0, 0.85);
  k.slides = true;
  k.box(0.32, 0.28, 0.28, -0.45, 0.82, 0, STEEL);
  k.rod([-0.35, 0.82, 0], [0.85, 0.98, 0], 0.1, 0.085, 8, 0.75);
  return k;
}

export const WEST = {
  panther: panther(),
  pantherTurret: pantherTurret(),
  tiger: tiger(),
  tigerTurret: tigerTurret(),
  stug: stug(),
  firefly: shermanHull(PLAIN),
  fireflyTurret: fireflyTurret(),
  sdkfz251: sdkfz251(),
  jeep: jeep(),
  gun57: gun57(),
  pak40: pak40(),
  flak88: flak88(),
  pack75: pack75(),
};
export const WEST_MOUNTS: Record<string, Mount> = {
  panther: { x: 0.35, y: 1.9, muzzle: 4.85, rise: 0.38 },
  tiger: { x: 0.45, y: 1.95, muzzle: 6.13, rise: 0.42 },
  stug: { x: 0, y: 0, muzzle: 4.1, rise: 1.47 },
  firefly: { x: 0.25, y: 1.88, muzzle: 4.9, rise: 0.36 },
  gun57: { x: 0, y: 0, muzzle: 2.4, rise: 0.9 },
  pak40: { x: 0, y: 0, muzzle: 3.1, rise: 0.95 },
  flak88: { x: 0, y: 0, muzzle: 4.1, rise: 1.86 },
  pack75: { x: 0, y: 0, muzzle: 0.85, rise: 0.98 },
};
