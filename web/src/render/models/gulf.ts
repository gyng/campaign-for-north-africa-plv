// The Gulf in 1991. Real sizes, after Wikipedia: M1A1 hull 7.93 m and 9.83 with its gun x 3.66 x 2.44; Bradley 6.55 x 3.6 x 2.98;
// Challenger 1 11.56 with its gun x 3.51 x 2.95; Warrior 6.3 x 3.03 x 2.8; T-72 9.53 with its gun x 3.59 x 2.23; T-62 9.34 x 3.3 x 2.4;
// BMP-1 6.74 x 2.94 x 2.07; M270 6.85 x 2.97 x 2.59; AMX-10 RC 9.15 x 2.95 x 2.6; M109 9.1 x 3.15 x 3.25; HMMWV 4.57 x 2.16 x 1.83;
// HEMTT 10.17 x 2.44 x 2.85. Apache 15.06 long under a rotor of 14.63, Black Hawk 15.27 and 16.36; A-10 16.26 long and 17.53
// span, F-15E 19.43 and 13.05.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { walkers } from "./men.ts";
import { onWings, onSides, panel, starBar } from "./planes.ts";
import { type Mount, stowage } from "./tanks.ts";
import { stratofortress } from "./vietnam.ts";
import { axle, bed, guard, tilt } from "./wheels.ts";

type Edge = Parameters<typeof panel>[1];
type Spot = [x: number, y: number];
const [GREY, LIGHT, DARK, OLIVE, LAMP] = ["#7d868c", "#99a2a6", "#474d51", "#4d5340", "#d8d2b8"];

/** Wheels of one size with a sprocket and an idler, the belt, and the plates that hang before them. */
export function runs(
  k: Kit,
  at: number[],
  r: number,
  z: number,
  wide: number,
  ends: [Spot, Spot],
  big = 0.28,
) {
  const [first, last] = [at[0], at[at.length - 1]];
  for (const s of both) {
    k.track(
      [...ends.map(([x, y]): [number, number, number] => [x, y, big]), [first, r, r], [last, r, r]],
      s * z,
      wide,
      28,
    );
    for (const x of at) k.wheel(x, r, s * z, r - 0.03, wide * 0.7, s, 0.18);
    for (const [x, y] of ends) k.wheel(x, y, s * z, big - 0.03, wide * 0.5, s, 0.1);
  }
}
/** Armour plates along the upper half of the track, with a gap between each two. */
export function skirts(k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, count: number) {
  const long = (x1 - x0) / count;
  for (const s of both)
    for (let i = 0; i < count; i++)
      k.box(long - 0.04, y1 - y0, 0.07, x0 + long * (i + 0.5), (y0 + y1) / 2, s * z, i % 2 ? 0.95 : 1);
}
/** A long gun with a sleeve, and the fat ring that draws the smoke out of it. */
export function gun(k: Kit, x: number, y: number, end: number, r: number, ring: number) {
  k.slides = true;
  k.rod([x, y, 0], [end, y, 0], r, r * 0.82, 8, 0.84, true);
  k.rod([ring - 0.42, y, 0], [ring + 0.42, y, 0], r * 1.5, r * 1.5, 8, 0.78, true);
  k.slides = false;
}
/** A low ring with a lid, and a machine gun on it. */
export function hatch(k: Kit, x: number, y: number, z: number, r = 0.34, armed = true) {
  k.loft(
    circle(r, 8),
    [
      [y, 1],
      [y + 0.2, 0.92],
    ],
    0.88,
    [x, z],
  );
  if (!armed) return;
  k.rod([x + 0.1, y + 0.2, z], [x + 0.16, y + 0.42, z], 0.04, 0.04, 4, STEEL);
  k.box(0.4, 0.13, 0.1, x + 0.25, y + 0.46, z, STEEL).rod(
    [x + 0.4, y + 0.48, z],
    [x + 1.35, y + 0.52, z],
    0.035,
    0.028,
    5,
    STEEL,
  );
}

/** Long and flat, with a turret of slabs. The engine is a turbine, and it glows at the back. */
function abrams() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [2.62, 1.75, 0.98, 0.2, -0.58, -1.36, -2.14],
    0.35,
    1.42,
    0.6,
    [
      [3.3, 0.76],
      [-3.15, 0.78],
    ],
    0.32,
  );
  k.hull([
    [3.95, 0.92, 1.08],
    [3.3, 0.48, 1.08],
    [-3.3, 0.48, 1.08],
    [-3.9, 0.94, 1.08],
    [-3.85, 1.5, 1.08],
    [-1.5, 1.52, 1.08],
    [1.75, 1.38, 1.08],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.6, 1.05],
        [1.75, 1.37],
        [-1.5, 1.5],
        [-3.85, 1.46],
        [-3.85, 1.12],
        [3.55, 1.0],
      ],
      s > 0 ? 1.0 : -1.8,
      s > 0 ? 1.8 : -1.0,
      0.98,
    );
    k.box(0.12, 0.16, 0.26, 3.45, 1.16, s * 1.25, LAMP);
  }
  skirts(k, -2.55, 3.55, 0.62, 1.12, 1.8, 7);
  // The grille at the back, and the lids of the engine.
  k.box(0.06, 0.4, 2.0, -3.9, 1.24, 0, "#3a3733").box(1.7, 0.05, 2.0, -2.75, 1.52, 0, 0.8);
  return k;
}
function abramsTurret() {
  const k = new Kit(PLAIN);
  // Its cheeks lean back, and the bustle behind holds the shells.
  k.loft(
    mirror([
      [1.45, 0.62],
      [0.7, 1.5],
      [-1.0, 1.62],
      [-2.35, 1.3],
    ]),
    [
      [0, 1.02],
      [0.12, 1.04],
      [0.72, 0.92],
      [0.8, 0.84],
    ],
  );
  k.box(0.5, 0.42, 0.8, 1.3, 0.38, 0, 0.92);
  // The box of the gunner's sight, that of the wind at the back, and the rack with everybody's kit.
  k.box(0.6, 0.26, 0.5, 0.55, 0.9, 0.72, 0.9).box(0.04, 0.16, 0.34, 0.86, 0.9, 0.72, GLASS);
  hatch(k, -0.35, 0.78, 0.62, 0.42);
  hatch(k, -0.35, 0.78, -0.6, 0.38);
  k.rod([-2.2, 0.8, -0.2], [-2.25, 1.35, -0.2], 0.04, 0.04, 4, STEEL);
  k.box(0.42, 0.3, 2.3, -2.55, 0.42, 0, "#8a7d5c");
  stowage(k, -2.5, 0.52, 0, 1.6);
  gun(k, 1.35, 0.38, 5.9, 0.105, 3.7);
  return k;
}
function challenger() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [2.5, 1.55, 0.6, -0.35, -1.3, -2.25],
    0.4,
    1.38,
    0.62,
    [
      [3.35, 0.74],
      [-3.3, 0.78],
    ],
    0.32,
  );
  k.hull([
    [4.0, 1.0, 1.05],
    [3.4, 0.5, 1.05],
    [-3.5, 0.5, 1.05],
    [-3.95, 1.0, 1.05],
    [-3.9, 1.5, 1.05],
    [-1.5, 1.55, 1.05],
    [1.6, 1.42, 1.05],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.7, 1.02],
        [1.6, 1.4],
        [-1.5, 1.53],
        [-3.9, 1.48],
        [-3.9, 1.08],
      ],
      s > 0 ? 1.0 : -1.7,
      s > 0 ? 1.7 : -1.0,
      0.97,
    );
    k.box(1.7, 0.2, 0.44, -2.0, 1.6, s * 1.42, 0.92);
    // Drums on the tail, for the long way round.
    k.rod([-4.1, 1.42, s * 0.2], [-4.1, 1.42, s * 1.15], 0.29, 0.29, 8, 0.84, true);
  }
  // Blocks of extra armour along the sides and on the bow, bolted on in the desert.
  skirts(k, -3.1, 3.4, 0.58, 1.14, 1.72, 8);
  k.box(0.2, 0.36, 2.0, 3.35, 1.14, 0, 0.86);
  k.box(1.9, 0.05, 1.9, -2.6, 1.55, 0, 0.78);
  return k;
}
function challengerTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.75, 0.5],
      [0.55, 1.38],
      [-1.1, 1.5],
      [-1.9, 1.2],
    ]),
    [
      [0, 0.98],
      [0.2, 1.03],
      [0.8, 0.86],
      [0.88, 0.76],
    ],
  );
  // The sight in its box on the right side, unlike any other tank.
  k.box(1.0, 0.44, 0.34, 0.1, 0.64, 1.4, 0.88).box(0.04, 0.3, 0.24, 0.62, 0.64, 1.4, GLASS);
  hatch(k, -0.35, 0.86, 0.55, 0.42);
  hatch(k, -0.35, 0.86, -0.55, 0.36, false);
  for (const s of both) k.box(0.7, 0.36, 0.44, -1.95, 0.5, s * 0.72, 0.86);
  stowage(k, -2.0, 0.66, 0, 1.4);
  k.box(0.36, 0.4, 0.6, 1.6, 0.4, 0, 0.92);
  gun(k, 1.7, 0.4, 7.2, 0.11, 4.4);
  return k;
}
/** The hull of the T-72: six big wheels, and the rubber skirts of the late ones. */
function t72() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [2.35, 1.48, 0.61, -0.26, -1.13, -2.0],
    0.37,
    1.38,
    0.56,
    [
      [3.0, 0.72],
      [-2.9, 0.72],
    ],
    0.27,
  );
  k.hull([
    [3.45, 0.92, 1.05],
    [2.9, 0.42, 1.05],
    [-2.9, 0.42, 1.05],
    [-3.4, 0.9, 1.05],
    [-3.35, 1.3, 1.05],
    [1.75, 1.32, 1.05],
  ]);
  for (const s of both) {
    k.box(5.9, 0.26, 0.68, -0.3, 1.18, s * 1.42, 0.95);
    k.box(5.6, 0.34, 0.04, -0.3, 0.92, s * 1.78, 0.78);
    k.rod([-3.5, 1.36, s * 0.14], [-3.5, 1.36, s * 1.05], 0.28, 0.28, 8, 0.8, true);
    k.rod([2.55, 1.2, s * 0.8], [2.7, 1.2, s * 0.8], 0.12, 0.13, 7, LAMP, true);
  }
  // A log, to get out of the sand.
  k.rod([-3.45, 0.95, -1.3], [-3.45, 0.95, 1.3], 0.11, 0.11, 6, "#7d6244", true);
  k.box(1.3, 0.05, 1.8, -2.2, 1.33, 0, 0.76);
  return k;
}
/** A pan turned upside down, thick in front. */
function t72Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.55, 0.35],
      [1.05, 1.0],
      [0.1, 1.24],
      [-0.85, 1.0],
      [-1.25, 0.4],
    ]),
    [
      [0, 0.96],
      [0.2, 1],
      [0.5, 0.8],
      [0.66, 0.5],
    ],
  );
  hatch(k, -0.3, 0.6, -0.48, 0.34);
  hatch(k, -0.3, 0.58, 0.5, 0.3, false);
  // Its night eye beside the gun, and the smoke pots along the front.
  k.rod([1.25, 0.5, 0.52], [1.45, 0.5, 0.52], 0.18, 0.19, 9, "#4d2f2b", true);
  for (const s of both)
    for (let i = 0; i < 4; i++)
      k.rod(
        [1.05 - i * 0.2, 0.42, s * (0.86 + i * 0.09)],
        [1.3 - i * 0.2, 0.5, s * (0.95 + i * 0.09)],
        0.05,
        0.05,
        5,
        0.7,
        true,
      );
  k.box(0.5, 0.3, 1.0, -1.4, 0.3, 0, 0.84);
  gun(k, 1.35, 0.32, 6.0, 0.1, 4.2);
  return k;
}
/** Longer than the T-55, with the gaps between its wheels at the back and not the front. */
function t62() {
  const k = new Kit(PLAIN);
  runs(k, [2.3, 1.45, 0.6, -0.45, -1.75], 0.41, 1.32, 0.56, [
    [2.95, 0.72],
    [-2.8, 0.66],
  ]);
  k.hull([
    [3.3, 0.88, 1.02],
    [2.8, 0.43, 1.02],
    [-2.75, 0.43, 1.02],
    [-3.2, 0.84, 1.02],
    [-3.15, 1.28, 1.02],
    [2.1, 1.36, 1.02],
  ]);
  for (const s of both) {
    k.box(6.0, 0.06, 0.62, 0, 1.05, s * 1.34, 0.93);
    for (const x of [1.1, -0.1, -1.3]) k.box(1.05, 0.22, 0.46, x, 1.2, s * 1.36, 0.92);
    k.rod([-3.3, 1.32, s * 0.12], [-3.3, 1.32, s * 0.95], 0.27, 0.27, 8, 0.8, true);
  }
  k.rod([2.6, 1.3, 0.82], [2.74, 1.3, 0.82], 0.11, 0.12, 7, LAMP, true);
  k.box(1.1, 0.06, 1.6, -2.2, 1.33, 0, 0.74);
  return k;
}
function t62Turret() {
  const k = new Kit(PLAIN);
  // Rounder than the one of the T-55, like a bowl.
  k.loft(circle(1.24, 14), [
    [0, 1.0],
    [0.22, 1.0],
    [0.52, 0.8],
    [0.74, 0.46, -0.04],
    [0.8, 0.24, -0.06],
  ]);
  hatch(k, -0.22, 0.66, -0.42, 0.3, false);
  hatch(k, -0.22, 0.66, 0.42, 0.28);
  k.rod([1.12, 0.52, 0.44], [1.28, 0.52, 0.44], 0.15, 0.16, 8, LAMP, true);
  for (const s of both) k.rod([0.3, 0.42, s * 1.12], [-0.5, 0.42, s * 1.12], 0.025, 0.025, 4, STEEL);
  gun(k, 1.0, 0.36, 5.6, 0.1, 3.7);
  return k;
}

/** The carrier that fights: a tall box with a small turret, and two missiles in a case at its side. */
function bradley() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [2.1, 1.35, 0.6, -0.15, -0.9, -1.65],
    0.31,
    1.36,
    0.5,
    [
      [2.75, 0.78],
      [-2.6, 0.66],
    ],
    0.27,
  );
  k.hull([
    [3.25, 1.0, 1.1],
    [2.7, 0.46, 1.1],
    [-2.95, 0.46, 1.1],
    [-3.2, 0.9, 1.1],
    [-3.1, 2.05, 1.05],
    [0.75, 2.05, 1.05],
    [2.1, 1.62, 1.1],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.0, 1.1],
        [2.0, 1.62],
        [0.7, 2.0],
        [-3.05, 2.0],
        [-3.05, 1.05],
      ],
      s > 0 ? 1.0 : -1.72,
      s > 0 ? 1.72 : -1.0,
      0.97,
    );
    k.box(0.1, 0.16, 0.24, 2.98, 1.3, s * 1.3, LAMP);
    stowage(k, -2.6, 2.02, s * 0.9, 0.8);
  }
  skirts(k, -2.95, 2.75, 0.62, 1.1, 1.76, 6);
  k.box(0.08, 1.2, 1.6, -3.18, 1.36, 0, 0.84);
  return k;
}
function bradleyTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.0, 0.42],
      [0.5, 0.86],
      [-0.7, 0.88],
      [-1.0, 0.6],
    ]),
    [
      [0, 1.06],
      [0.46, 0.96],
      [0.62, 0.84],
    ],
  );
  k.box(1.25, 0.36, 0.44, -0.15, 0.5, -1.12, 0.88).box(0.05, 0.26, 0.36, 0.49, 0.5, -1.12, "#33312c");
  k.box(0.4, 0.24, 0.36, 0.35, 0.72, 0.42, 0.86).box(0.04, 0.14, 0.26, 0.57, 0.73, 0.42, GLASS);
  hatch(k, -0.35, 0.6, 0.4, 0.3, false);
  k.box(0.3, 0.3, 1.3, -1.12, 0.32, 0, "#8a7d5c");
  k.slides = true;
  k.rod([0.9, 0.34, 0.06], [2.75, 0.36, 0.06], 0.07, 0.045, 6, STEEL, true);
  k.slides = false;
  k.rod([0.9, 0.34, 0.28], [1.4, 0.35, 0.28], 0.035, 0.03, 5, STEEL);
  return k;
}
/** The British carrier. Plates of extra armour stood out from its sides, and it wore a black arrowhead there. */
function warrior() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [2.0, 1.2, 0.4, -0.4, -1.2, -2.0],
    0.32,
    1.24,
    0.46,
    [
      [2.65, 0.74],
      [-2.65, 0.7],
    ],
    0.27,
  );
  k.hull([
    [3.1, 0.98, 1.05],
    [2.5, 0.48, 1.05],
    [-2.9, 0.48, 1.05],
    [-3.1, 0.9, 1.05],
    [-3.05, 1.95, 1.02],
    [0.9, 1.95, 1.02],
    [2.0, 1.6, 1.05],
  ]);
  for (const s of both) {
    k.box(4.9, 0.94, 0.42, -0.6, 1.46, s * 1.22, 0.97);
    k.side(
      [
        [2.9, 1.05],
        [1.85, 1.6],
        [1.85, 0.98],
      ],
      s > 0 ? 1.0 : -1.43,
      s > 0 ? 1.43 : -1.0,
      0.92,
    );
    // The arrowhead, which every Coalition vehicle had, so that nobody shot at a friend. It did not always help.
    for (const d of [1, -1])
      k.quad(
        s * d > 0 ? [-0.6, 1.72, s * 1.445] : [-0.6, 1.62, s * 1.445],
        s * d > 0 ? [-0.6, 1.62, s * 1.445] : [-0.6, 1.72, s * 1.445],
        [-0.6 + d * 0.34, s * d > 0 ? 1.18 : 1.28, s * 1.445],
        [-0.6 + d * 0.34, s * d > 0 ? 1.28 : 1.18, s * 1.445],
        "#24221f",
      );
    stowage(k, -2.4, 1.95, s * 0.7, 0.9);
  }
  k.box(0.4, 0.8, 1.7, -3.2, 1.3, 0, 0.86);
  return k;
}
function warriorTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [0.95, 0.44],
      [0.5, 0.84],
      [-0.65, 0.84],
      [-0.95, 0.5],
    ]),
    [
      [0, 1.04],
      [0.5, 0.92],
      [0.64, 0.78],
    ],
  );
  hatch(k, -0.2, 0.62, 0.36, 0.3, false);
  hatch(k, -0.2, 0.62, -0.36, 0.3, false);
  k.box(0.3, 0.3, 1.1, -1.05, 0.34, 0, 0.84);
  k.slides = true;
  k.rod([0.85, 0.36, 0], [2.75, 0.38, 0], 0.065, 0.045, 6, STEEL, true);
  return k;
}
/** Flat as a wedge. The men sat back to back behind the turret, and a missile lay on the gun. */
function bmp1() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [1.85, 1.1, 0.35, -0.4, -1.15, -1.9],
    0.32,
    1.22,
    0.32,
    [
      [2.55, 0.78],
      [-2.55, 0.68],
    ],
    0.26,
  );
  k.hull([
    [3.35, 1.05, 0.96],
    [2.45, 0.45, 0.96],
    [-2.9, 0.45, 0.96],
    [-3.3, 0.85, 0.96],
    [-3.2, 1.5, 0.9],
    [0.7, 1.5, 0.96],
  ]);
  for (const s of both) {
    k.side(
      [
        [3.2, 1.04],
        [0.7, 1.46],
        [-3.1, 1.46],
        [-3.2, 1.0],
      ],
      s > 0 ? 0.9 : -1.44,
      s > 0 ? 1.44 : -0.9,
      0.95,
    );
    // Holes for the rifles of the men inside.
    for (const x of [-0.7, -1.4, -2.1]) k.box(0.18, 0.14, 0.05, x, 1.24, s * 1.45, 0.7);
    k.box(0.08, 0.8, 0.66, -3.3, 1.12, s * 0.4, 0.86);
  }
  for (let i = 0; i < 5; i++) k.box(0.06, 0.05, 1.6, 2.6 - i * 0.28, 1.17 + i * 0.05, 0, 0.8);
  return k;
}
function bmp1Turret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.86, 10), [
    [0, 1.0],
    [0.38, 0.62],
    [0.44, 0.5],
  ]);
  hatch(k, -0.12, 0.42, -0.25, 0.26, false);
  k.slides = true;
  k.rod([0.55, 0.26, 0], [1.75, 0.28, 0], 0.075, 0.065, 7, 0.76, true);
  k.slides = false;
  k.rod([0.55, 0.5, 0], [1.35, 0.52, 0], 0.07, 0.06, 6, OLIVE, true);
  for (const s of both) k.box(0.3, 0.02, 0.2, 0.65, 0.5, s * 0.13, OLIVE);
  return k;
}
/** Twelve rockets in a box that turns. Its crew could empty it in less than a minute and be gone. */
function m270() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [2.1, 1.35, 0.6, -0.15, -0.9, -1.65],
    0.31,
    1.22,
    0.5,
    [
      [2.75, 0.78],
      [-2.6, 0.66],
    ],
    0.27,
  );
  k.hull([
    [3.3, 1.0, 1.0],
    [2.7, 0.46, 1.0],
    [-3.1, 0.46, 1.0],
    [-3.35, 0.9, 1.0],
    [-3.3, 1.2, 1.0],
    [3.25, 1.2, 1.0],
  ]);
  k.box(6.4, 0.14, 2.94, 0, 1.12, 0, 0.94);
  // The cabin, with its slats before the glass.
  k.hull([
    [3.3, 1.2, 1.38],
    [2.95, 2.45, 1.3],
    [1.45, 2.5, 1.3],
    [1.35, 1.2, 1.38],
  ]);
  k.box(0.08, 0.5, 2.2, 3.12, 2.0, 0, GLASS).box(0.6, 0.45, 2.7, 2.4, 2.0, 0, GLASS);
  k.slides = true;
  const tip = -0.24;
  const up = (x: number, y: number): [number, number] => [x, y + (x + 3) * -tip];
  k.side([up(-3.2, 1.3), up(0.95, 1.3), up(0.95, 2.3), up(-3.2, 2.3)], -1.42, 1.42, 0.98);
  for (const s of both)
    for (const z of [0.3, 0.74, 1.16])
      for (const y of [1.55, 2.02]) {
        const [x, h] = up(0.95, y);
        k.rod([x - 0.04, h, s * z], [x + 0.03, h + 0.01, s * z], 0.17, 0.17, 7, "#35332e", true);
      }
  return k;
}
/** A gun of 155 mm in a big closed turret, on tracks. Americans, British, Egyptians and Saudis all had it. */
function m109() {
  const k = new Kit(PLAIN);
  runs(
    k,
    [2.05, 1.35, 0.65, -0.05, -0.75, -1.45, -2.15],
    0.3,
    1.32,
    0.38,
    [
      [2.8, 0.74],
      [-2.75, 0.62],
    ],
    0.26,
  );
  k.hull([
    [3.15, 0.98, 1.12],
    [2.7, 0.44, 1.12],
    [-2.9, 0.44, 1.12],
    [-3.05, 1.2, 1.12],
    [0.95, 1.6, 1.12],
    [1.5, 1.62, 1.12],
  ]);
  for (const s of both) k.box(5.7, 0.5, 0.4, -0.15, 1.16, s * 1.34, 0.95);
  k.slides = true;
  k.rod([0.7, 2.2, 0], [1.6, 2.5, 0], 0.22, 0.2, 8, 0.84);
  k.rod([1.6, 2.5, 0], [5.0, 3.62, 0], 0.13, 0.11, 8, 0.8, true);
  k.rod([3.5, 3.12, 0], [4.0, 3.29, 0], 0.19, 0.19, 8, 0.76, true);
  k.rod([4.8, 3.55, 0], [5.25, 3.7, 0], 0.18, 0.18, 7, 0.68, true);
  k.slides = false;
  k.loft(
    mirror([
      [1.1, 0.8],
      [0.6, 1.5],
      [-2.4, 1.5],
      [-2.75, 1.2],
    ]),
    [
      [1.45, 1],
      [2.5, 0.96],
      [2.7, 0.86],
    ],
  );
  hatch(k, -0.6, 2.68, 0.7, 0.36);
  for (const s of both) k.box(0.9, 0.7, 0.05, -1.2, 2.05, s * 1.5, 0.88);
  k.box(0.4, 0.7, 2.0, -2.95, 2.0, 0, 0.84);
  return k;
}
/** The towed gun of 155 mm, long and thin, on two spread legs. */
function m198() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.wheel(0.1, 0.54, s * 1.1, 0.54, 0.3, s, 0.34);
    k.rod([-0.2, 0.6, s * 0.3], [-5.0, 0.18, s * 1.6], 0.14, 0.1, 6, 0.86);
    k.box(0.12, 0.5, 0.8, -5.05, 0.24, s * 1.6, 0.72);
  }
  k.box(1.4, 0.3, 1.7, 0.1, 0.66, 0, 0.82).rod([0.6, 0.02, 0], [0.6, 0.5, 0], 0.5, 0.3, 9, 0.8);
  k.box(0.9, 0.8, 0.5, -0.4, 1.1, 0, 0.86);
  k.slides = true;
  k.box(0.6, 0.4, 0.4, -1.5, 1.2, 0, STEEL);
  k.rod([-1.4, 1.2, 0], [1.4, 1.95, 0], 0.18, 0.16, 8, 0.82);
  k.rod([1.4, 1.95, 0], [5.2, 2.97, 0], 0.12, 0.1, 8, 0.78);
  k.box(0.6, 0.24, 0.34, 5.3, 3.0, 0, 0.66);
  return k;
}
/** French, on six wheels that steer like tracks. */
function amx10() {
  const k = new Kit(PLAIN);
  for (const x of [2.0, 0.1, -1.6]) axle(k, x, 0.58, 1.22);
  k.hull([
    [3.15, 0.98, 1.1],
    [2.6, 0.5, 1.1],
    [-2.8, 0.5, 1.1],
    [-3.1, 1.0, 1.1],
    [-3.05, 1.55, 1.2],
    [1.55, 1.6, 1.2],
  ]);
  for (const s of both) {
    k.box(4.9, 0.32, 0.3, -0.55, 1.32, s * 1.3, 0.95);
    k.rod([2.55, 1.28, s * 0.85], [2.7, 1.26, s * 0.85], 0.11, 0.12, 7, LAMP, true);
  }
  return k;
}
function amx10Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [1.35, 0.35],
      [0.7, 0.96],
      [-0.9, 1.05],
      [-1.5, 0.75],
    ]),
    [
      [0, 1.02],
      [0.55, 0.92],
      [0.68, 0.76],
    ],
  );
  hatch(k, -0.3, 0.66, 0.42, 0.34);
  k.box(0.4, 0.3, 0.4, 0.45, 0.78, 0.5, 0.86).box(0.04, 0.18, 0.28, 0.67, 0.78, 0.5, GLASS);
  k.box(0.4, 0.3, 1.4, -1.6, 0.36, 0, "#8a7d5c");
  k.slides = true;
  k.rod([1.2, 0.36, 0], [5.4, 0.36, 0], 0.09, 0.075, 8, 0.8, true);
  k.box(0.34, 0.18, 0.28, 5.45, 0.36, 0, 0.66);
  return k;
}

/** The low, wide car that came after the jeep. */
function humvee(armed = false) {
  const k = new Kit(PLAIN);
  axle(k, 1.55, 0.46, 0.92);
  axle(k, -1.75, 0.46, 0.92);
  k.box(4.4, 0.26, 1.7, -0.1, 0.74, 0, 0.7);
  k.hull([
    [2.25, 0.7, 0.86],
    [2.3, 1.08, 0.9],
    [0.7, 1.28, 0.98],
    [0.7, 0.7, 0.98],
  ]);
  k.box(0.05, 0.28, 1.0, 2.3, 0.95, 0, "#3a3833");
  for (const s of both) {
    guard(k, 1.55, 0.6, s * 0.92, 0.34, 0.6);
    guard(k, -1.75, 0.6, s * 0.92, 0.34, 0.6);
    k.rod([2.28, 1.0, s * 0.68], [2.34, 1.0, s * 0.68], 0.1, 0.1, 7, LAMP, true);
  }
  // Doors, a sloping back, and the strip of cloth in a bright colour that pilots looked for.
  k.box(1.9, 0.5, 2.1, -0.25, 0.98, 0);
  k.hull([
    [0.72, 1.22, 1.0],
    [0.4, 1.8, 0.88],
    [-1.2, 1.82, 0.88],
    [-2.35, 1.2, 0.98],
  ]);
  k.box(0.06, 0.34, 1.6, 0.6, 1.5, 0, GLASS).box(1.2, 0.3, 1.86, -0.35, 1.5, 0, GLASS);
  k.box(0.8, 0.02, 0.9, 1.5, 1.21, 0, "#d9722f");
  if (armed) {
    k.loft(
      circle(0.42, 8),
      [
        [1.8, 1],
        [1.92, 0.94],
      ],
      0.84,
      [-0.4, 0],
    );
    k.rod([-0.4, 1.9, 0], [-0.4, 2.25, 0], 0.07, 0.06, 5, STEEL);
    k.slides = true;
    k.rod([-1.15, 2.36, 0], [0.75, 2.4, 0], 0.13, 0.13, 8, OLIVE, true);
    k.box(0.44, 0.34, 0.3, -0.3, 2.36, -0.24, STEEL);
  }
  return k;
}
/** Eight wheels and ten tons, over any ground. The tanks went as far as these could follow. */
function hemtt(fuel = false) {
  const k = new Kit(PLAIN);
  for (const x of [3.35, 1.9, -2.0, -3.4]) axle(k, x, 0.66, 0.96);
  k.box(9.6, 0.3, 0.9, -0.2, 0.98, 0, RUBBER);
  k.hull([
    [5.05, 0.9, 1.12],
    [5.05, 1.55, 1.18],
    [4.75, 2.55, 1.12],
    [3.2, 2.6, 1.12],
    [3.1, 0.9, 1.18],
  ]);
  k.box(0.06, 0.62, 1.9, 4.9, 2.05, 0, GLASS).box(0.8, 0.5, 2.3, 4.2, 2.08, 0, GLASS);
  k.box(1.4, 1.1, 2.2, 2.3, 1.55, 0, 0.9);
  for (const s of both) {
    k.box(1.1, 0.5, 0.4, 0.4, 0.95, s * 0.95, 0.82);
    k.rod([5.05, 1.2, s * 0.85], [5.1, 1.2, s * 0.85], 0.11, 0.11, 7, LAMP, true);
  }
  if (fuel) {
    k.tube(
      [
        [1.4, 2.0, 0.78, 1.1],
        [-4.9, 2.0, 0.78, 1.1],
      ],
      12,
      0.96,
    );
    k.box(3.2, 0.06, 0.5, -1.8, 2.8, 0, 0.76);
  } else {
    bed(k, -4.95, 1.45, 1.4, 1.16);
    tilt(k, -4.85, 1.35, 1.5, 2.95, 1.12, "#a9966c", "#7d6e4c");
  }
  return k;
}
/** The lorry of the Iraqi army, with the round nose of a Ural. */
function ural() {
  const k = new Kit(PLAIN);
  axle(k, 2.3, 0.6, 0.92);
  for (const x of [-1.3, -2.6]) axle(k, x, 0.6, 0.92);
  k.box(6.7, 0.2, 0.76, -0.2, 0.94, 0, RUBBER);
  k.hull([
    [3.25, 0.92, 0.5],
    [3.3, 1.45, 0.52],
    [1.75, 1.72, 0.66],
    [1.75, 0.92, 0.66],
  ]);
  k.box(0.05, 0.46, 0.8, 3.3, 1.2, 0, STEEL).box(0.12, 0.22, 2.1, 3.55, 0.88, 0, 0.82);
  for (const s of both) {
    guard(k, 2.3, 0.72, s * 0.94, 0.42, 0.72);
    k.rod([3.1, 1.36, s * 0.84], [3.2, 1.36, s * 0.84], 0.12, 0.13, 7, LAMP, true);
  }
  k.hull([
    [1.8, 0.92, 1.0],
    [1.72, 1.72, 1.0],
    [1.5, 2.45, 0.92],
    [0.55, 2.48, 0.92],
    [0.5, 0.92, 1.0],
  ]);
  k.box(0.06, 0.44, 1.6, 1.64, 2.06, 0, GLASS).box(0.55, 0.42, 1.96, 1.1, 2.05, 0, GLASS);
  bed(k, -3.7, 0.4, 1.28, 1.18);
  tilt(k, -3.65, 0.35, 1.4, 2.95, 1.16, "#9b8a63", "#75684a");
  return k;
}

/** A wing or a tail that stands up. */
export function fin(k: Kit, outline: Spot[], coat: string | number, z = 0, thick = 0.1) {
  k.side(outline, z - thick / 2, z + thick / 2, coat);
}
/** Straight wings, two engines on its back, and a gun as long as a car. It flew slowly and could be hit a great deal. */
function warthog() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.9, -0.1, 0.25, 0.25],
      [7.0, 0.0, 0.56, 0.46],
      [4.6, 0.12, 0.8, 0.6],
      [-1.0, 0.12, 0.78, 0.6],
      [-5.6, 0.34, 0.42, 0.36],
      [-8.0, 0.5, 0.16, 0.14],
    ],
    10,
    GREY,
  );
  k.rod([7.6, -0.24, 0.1], [8.4, -0.26, 0.1], 0.16, 0.14, 8, "#2f3133", true);
  k.hull(
    [
      [6.5, 0.56, 0.32],
      [5.7, 1.28, 0.34],
      [4.4, 1.3, 0.34],
      [3.5, 0.84, 0.3],
    ],
    GLASS,
  );
  const [a, m, b]: Edge[] = [
    [1.9, -1.3, -0.42, 0.4, 0.5],
    [1.9, -1.3, -0.42, 3.5, 0.44],
    [1.2, -0.9, 0.1, 8.7, 0.24],
  ];
  panel(k, a, m, GREY);
  panel(k, m, b, LIGHT);
  for (const s of both) {
    // The pods of the wheels, the bombs between them, and the engines, which stand clear of the body.
    k.tube(
      [
        [2.6, -0.75, 0.1, 0.1],
        [1.8, -0.75, 0.34, 0.3],
        [-0.4, -0.75, 0.3, 0.28],
        [-1.3, -0.72, 0.08, 0.08],
      ],
      7,
      DARK,
      s * 2.7,
    );
    for (const z of [1.2, 4.0, 5.2])
      k.rod([1.1, -0.85, s * z], [-0.9, -0.85, s * z], 0.2, 0.14, 6, OLIVE, true);
    k.tube(
      [
        [-1.5, 1.35, 0.7, 0.7],
        [-2.2, 1.35, 0.78, 0.78],
        [-3.6, 1.35, 0.7, 0.7],
        [-4.8, 1.4, 0.46, 0.46],
      ],
      10,
      GREY,
      s * 1.3,
    );
    k.rod([-1.48, 1.35, s * 1.3], [-1.46, 1.35, s * 1.3], 0.58, 0.58, 10, "#26282a", true);
    k.box(1.6, 0.5, 0.5, -3.0, 0.9, s * 0.75, GREY);
    fin(
      k,
      [
        [-6.3, 0.2],
        [-6.9, 2.5],
        [-8.1, 2.5],
        [-8.3, 0.2],
      ],
      LIGHT,
      s * 2.85,
    );
  }
  panel(k, [-6.5, -8.0, 0.55, 0.1, 0.16], [-6.6, -8.0, 0.55, 2.85, 0.14], GREY);
  onWings(k, m, b, starBar(0.42, 0.2, 6.4, false), [-1]);
  onSides(k, starBar(0.3, -3.6, 0.05, true), 0.5, 0.09, -3.6);
  return k;
}
/** Two tails and two engines, dark all over, for the night. */
function strikeEagle() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [9.7, -0.1, 0.05, 0.05],
      [8.4, -0.05, 0.42, 0.4],
      [6.2, 0.1, 0.72, 0.62],
      [3.0, 0.15, 0.8, 0.8],
      [-3.0, 0.1, 0.6, 0.9],
      [-7.0, 0.1, 0.4, 0.8],
    ],
    10,
    DARK,
  );
  k.hull(
    [
      [7.0, 0.55, 0.36],
      [6.0, 1.3, 0.4],
      [3.9, 1.4, 0.4],
      [2.6, 0.85, 0.36],
    ],
    GLASS,
  );
  for (const s of both) {
    // Tall, square mouths, and tanks that lie along the body.
    k.hull(
      [
        [4.0, 0.72, 0.4],
        [3.2, -0.72, 0.4],
        [-6.4, -0.42, 0.52],
        [-6.4, 0.5, 0.52],
      ],
      DARK,
      s * 1.18,
    );
    k.box(0.05, 1.0, 0.6, 3.62, 0, s * 1.18, "#1d1f21");
    k.rod([-6.4, 0.05, s * 0.75], [-7.6, 0.05, s * 0.75], 0.55, 0.42, 9, "#35332f", true);
    fin(
      k,
      [
        [-4.6, 0.5],
        [-7.0, 3.3],
        [-8.3, 3.3],
        [-8.0, 0.4],
      ],
      DARK,
      s * 1.72,
    );
    for (const z of [2.0, 3.3]) k.rod([0.6, -0.72, s * z], [-1.8, -0.72, s * z], 0.22, 0.16, 6, OLIVE, true);
  }
  const [a, b]: Edge[] = [
    [2.6, -4.2, 0.36, 1.3, 0.36],
    [-2.4, -4.2, 0.36, 6.5, 0.12],
  ];
  panel(k, a, b, "#50565b");
  panel(k, [-6.0, -8.6, 0.1, 1.4, 0.14], [-7.6, -9.1, 0.1, 4.2, 0.06], DARK);
  onWings(k, a, b, starBar(0.44, -2.6, 4.6, false), [-1]);
  onSides(k, starBar(0.32, 5.4, 0.1, true), 0.72, 0.06, 5.4);
  return k;
}
/** Wheels on short legs, a tail wheel, and the blades of the tail. */
export function legs(k: Kit, x: number, z: number, y: number) {
  for (const s of both) {
    k.rod([x, y, s * z * 0.6], [x - 0.3, 0.34, s * z], 0.07, 0.06, 5, STEEL);
    k.wheel(x - 0.3, 0.32, s * z, 0.32, 0.22, s, 0.3);
  }
}
export function tailRotor(k: Kit, x: number, y: number, z: number, r: number, count: number) {
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI + 0.4;
    const [c, s] = [Math.cos(t) * r, Math.sin(t) * r];
    k.rod([x - c, y - s, z], [x + c, y + s, z], 0.07, 0.07, 4, RUBBER);
  }
}
/** Narrow, with one man behind and above the other. Its missiles hang from two short wings. */
function apache() {
  const k = new Kit(PLAIN);
  k.hull(
    [
      [6.0, 1.0, 0.3],
      [5.9, 1.7, 0.36],
      [4.4, 2.1, 0.5],
      [-1.4, 2.6, 0.56],
      [-3.0, 2.1, 0.4],
      [-2.6, 1.2, 0.4],
      [3.6, 0.72, 0.5],
    ],
    OLIVE,
  );
  k.hull(
    [
      [5.2, 1.85, 0.4],
      [4.3, 2.55, 0.42],
      [3.6, 2.6, 0.44],
      [3.1, 3.1, 0.44],
      [1.9, 3.12, 0.44],
      [1.5, 2.3, 0.46],
    ],
    GLASS,
  );
  k.tube(
    [
      [-2.4, 1.8, 0.55, 0.42],
      [-6.0, 1.95, 0.34, 0.24],
      [-8.6, 2.15, 0.22, 0.16],
    ],
    8,
    OLIVE,
  );
  fin(
    k,
    [
      [-7.7, 2.1],
      [-8.6, 4.0],
      [-9.4, 4.0],
      [-9.1, 2.0],
    ],
    OLIVE,
    0,
    0.2,
  );
  k.box(0.9, 0.08, 3.2, -8.7, 2.15, 0, OLIVE);
  tailRotor(k, -8.9, 3.4, -0.3, 1.35, 2);
  k.hull(
    [
      [1.4, 2.4, 0.5],
      [1.0, 3.2, 0.36],
      [-1.0, 3.2, 0.34],
      [-2.0, 2.4, 0.3],
    ],
    OLIVE,
  );
  k.rod([0.2, 3.2, 0], [0.2, 3.75, 0], 0.14, 0.12, 7, STEEL, true);
  for (const s of both) {
    k.rod([1.1, 2.45, s * 0.86], [-1.6, 2.45, s * 0.86], 0.4, 0.34, 8, "#3f4535", true);
    k.box(1.0, 0.14, 1.9, 0.2, 1.62, s * 1.4, OLIVE);
    k.rod([1.0, 1.2, s * 2.0], [-0.9, 1.2, s * 2.0], 0.24, 0.24, 8, "#5d6248", true);
    for (const [y, z] of [
      [1.42, 1.2],
      [1.42, 1.5],
      [1.1, 1.2],
      [1.1, 1.5],
    ])
      k.rod([1.05, y, s * z], [-0.6, y, s * z], 0.09, 0.09, 6, "#33352d", true);
  }
  // The eye on its nose, and the gun under its chin, which turned with the head of the gunner.
  k.rod([5.9, 1.5, 0], [6.4, 1.5, 0], 0.3, 0.28, 8, "#2f3329", true);
  k.rod([4.0, 0.72, 0], [5.4, 0.55, 0], 0.07, 0.05, 6, STEEL, true).box(0.6, 0.26, 0.3, 4.0, 0.68, 0, STEEL);
  legs(k, 2.9, 1.05, 1.0);
  return k;
}
/** It carried eleven men with their kit, or a gun under it. */
function blackHawk() {
  const k = new Kit(PLAIN);
  k.hull(
    [
      [6.1, 0.72, 0.5],
      [6.35, 1.2, 0.62],
      [5.0, 1.9, 0.92],
      [4.0, 2.42, 1.02],
      [-1.9, 2.42, 1.08],
      [-3.0, 2.1, 0.7],
      [-1.9, 0.62, 1.0],
      [5.0, 0.5, 0.92],
    ],
    OLIVE,
  );
  k.hull(
    [
      [6.0, 1.42, 0.68],
      [5.0, 1.98, 0.9],
      [4.1, 2.36, 0.98],
      [3.9, 1.4, 1.06],
    ],
    GLASS,
  );
  k.tube(
    [
      [-2.0, 1.6, 0.72, 0.62],
      [-6.0, 1.75, 0.4, 0.3],
      [-8.3, 1.9, 0.28, 0.2],
    ],
    8,
    OLIVE,
  );
  fin(
    k,
    [
      [-7.4, 1.8],
      [-8.7, 3.9],
      [-9.6, 3.9],
      [-8.8, 1.7],
    ],
    OLIVE,
    0,
    0.22,
  );
  k.box(1.0, 0.08, 4.3, -8.6, 1.95, 0, OLIVE);
  tailRotor(k, -9.1, 3.6, 0.32, 1.65, 2);
  k.hull(
    [
      [2.6, 2.4, 0.8],
      [2.0, 3.0, 0.66],
      [-1.0, 3.0, 0.6],
      [-2.4, 2.4, 0.5],
    ],
    OLIVE,
  );
  k.rod([0.6, 3.0, 0], [0.6, 3.6, 0], 0.17, 0.15, 7, STEEL, true);
  for (const s of both) {
    k.rod([0.2, 2.72, s * 0.8], [-1.7, 2.72, s * 0.86], 0.32, 0.3, 8, "#3f4535", true);
    k.box(1.7, 1.4, 0.03, 0.3, 1.45, s * 1.09, "#33382a");
    for (const x of [0.0, 0.75]) k.box(0.5, 0.5, 0.05, x, 1.75, s * 1.09, GLASS);
    k.box(0.7, 0.6, 0.04, 2.5, 1.72, s * 1.05, GLASS);
  }
  legs(k, 3.4, 1.35, 0.9);
  k.wheel(-8.2, 0.3, 0, 0.26, 0.18, 1, 0.3).rod([-8.0, 1.6, 0], [-8.2, 0.3, 0], 0.07, 0.06, 5, STEEL);
  return k;
}

export const GULF = {
  abrams: abrams(),
  abramsTurret: abramsTurret(),
  challenger: challenger(),
  challengerTurret: challengerTurret(),
  t72: t72(),
  t72Turret: t72Turret(),
  t62: t62(),
  t62Turret: t62Turret(),
  bradley: bradley(),
  bradleyTurret: bradleyTurret(),
  warrior: warrior(),
  warriorTurret: warriorTurret(),
  bmp1: bmp1(),
  bmp1Turret: bmp1Turret(),
  m270: m270(),
  m109: m109(),
  m198: m198(),
  amx10: amx10(),
  amx10Turret: amx10Turret(),
  humvee: humvee(),
  humveeTow: humvee(true),
  hemtt: hemtt(),
  hemttFuel: hemtt(true),
  ural: ural(),
  warthog: warthog(),
  strikeEagle: strikeEagle(),
  // The B-52s had been painted dark grey since the 1980s.
  greyFortress: stratofortress("#4c5356", "#555c5f", "#454b4e"),
  apache: apache(),
  blackHawk: blackHawk(),
  // The American helmet of the time comes down over the ears.
  ...walkers("kevlar", "steel"),
};
export const GULF_MOUNTS: Record<string, Mount> = {
  abrams: { x: 0.1, y: 1.46, muzzle: 5.9, rise: 0.38 },
  challenger: { x: 0.2, y: 1.5, muzzle: 7.2, rise: 0.4 },
  t72: { x: 0.2, y: 1.3, muzzle: 6.0, rise: 0.32 },
  t62: { x: 0.25, y: 1.34, muzzle: 5.6, rise: 0.36 },
  bradley: { x: -0.3, y: 2.02, muzzle: 2.75, rise: 0.36 },
  warrior: { x: 0.0, y: 1.93, muzzle: 2.75, rise: 0.38 },
  bmp1: { x: -0.1, y: 1.46, muzzle: 1.75, rise: 0.28 },
  amx10: { x: 0.1, y: 1.56, muzzle: 5.6, rise: 0.36 },
  m270: { x: 0, y: 0, muzzle: 1.0, rise: 2.7 },
  m109: { x: 0, y: 0, muzzle: 5.25, rise: 3.7 },
  m198: { x: 0, y: 0, muzzle: 5.6, rise: 3.0 },
  humveeTow: { x: 0, y: 0, muzzle: 0.75, rise: 2.4 },
};
/** Where their rotors sit. */
export const GULF_ROTORS = {
  apache: [["rotor4", 0.2, 3.72]],
  blackHawk: [["rotor4", 0.6, 3.58]],
} as const;
