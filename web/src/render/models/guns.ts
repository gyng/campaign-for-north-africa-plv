// Guns ready to fire, on their wheels. The muzzle is at +x and the trail behind.
// 10.5 cm leFH 18: barrel 2.94 m. 25-pounder: 4.6 m long, 2.13 wide, trunnions at 1.16. 5 cm Pak 38: 4.75 m long,
// 1.85 wide, only 1.05 high. 2-pounder: barrel 2.08 m, 1.4 high, on a low round mount. Italian 47/32: no shield.
import { BLOTCH, CAUNTER, DUSTED, Kit, STEEL, both, circle } from "./kit.ts";
import type { Mount } from "./tanks.ts";

const lean = (long: number, up: number): [number, number] => [Math.cos(up) * long, Math.sin(up) * long];

/** Two legs spread behind the gun, with spades. */
function legs(k: Kit, long: number, spread: number, y: number) {
  for (const s of both) {
    k.rod([0, y, s * 0.3], [-long, 0.16, s * spread], 0.1, 0.07, 6, 0.85);
    k.box(0.14, 0.36, 0.5, -long, 0.18, s * spread, 0.7);
  }
}
function wheels(k: Kit, r: number, z: number, tyre: number) {
  for (const s of both) {
    k.wheel(0, r, s * z, r, 0.17, s, tyre, 0.85);
    for (let i = 0; i < 4; i++) {
      const [c, h] = lean(r * 0.72, (i / 4) * Math.PI);
      k.rod([-c, r - h, s * (z + 0.12)], [c, r + h, s * (z + 0.12)], 0.04, 0.04, 4, 0.6);
    }
  }
}
function field(pattern: number) {
  const k = new Kit(pattern);
  wheels(k, 0.65, 0.92, 0.14);
  k.box(0.5, 0.34, 1.5, 0, 0.66, 0, 0.8);
  legs(k, 3.2, 1.25, 0.6);
  // The shield: a flat middle and wings swept back.
  for (const s of both) {
    k.quad([0.5, 0.45, 0], [0.5, 0.45, s * 0.6], [0.32, 1.72, s * 0.6], [0.32, 1.72, 0]);
    k.quad([0.5, 0.45, 0], [0.32, 1.72, 0], [0.32, 1.72, s * 0.6], [0.5, 0.45, s * 0.6], 0.8);
    k.quad([0.5, 0.45, s * 0.6], [0.2, 0.45, s * 1.0], [0.05, 1.6, s * 1.0], [0.32, 1.72, s * 0.6], 0.95);
    k.quad([0.5, 0.45, s * 0.6], [0.32, 1.72, s * 0.6], [0.05, 1.6, s * 1.0], [0.2, 0.45, s * 1.0], 0.75);
  }
  const [c, h] = lean(1, 0.42);
  k.rod([-0.7 * c, 1.12 - 0.7 * h, 0], [1.05 * c, 1.12 + 1.05 * h, 0], 0.13, 0.13, 7, 0.8, true);
  k.rod([-0.3 * c, 1.5 - 0.3 * h, 0], [0.95 * c, 1.5 + 0.95 * h, 0], 0.09, 0.09, 6, 0.85, true);
  k.slides = true;
  k.box(0.42, 0.36, 0.36, -0.75 * c, 1.28 - 0.75 * h, 0, STEEL);
  k.rod([-0.6 * c, 1.3 - 0.6 * h, 0], [2.3 * c, 1.3 + 2.3 * h, 0], 0.13, 0.095, 8, 0.75);
  return k;
}
function pounder25() {
  const k = new Kit(CAUNTER);
  // It stands on a round platform, so it can turn right about.
  k.loft(
    circle(1.15, 14),
    [
      [0.02, 1],
      [0.09, 1],
    ],
    0.7,
  );
  k.loft(circle(0.8, 12), [[0.095, 1]], "#a88f63");
  wheels(k, 0.62, 0.86, 0.24);
  k.box(0.5, 0.36, 1.4, 0, 0.72, 0, 0.8);
  // The humped box trail.
  k.hull(
    [
      [0.1, 0.55, 0.42],
      [-1.2, 0.34, 0.4],
      [-3.0, 0.08, 0.2],
      [-3.2, 0.12, 0.18],
      [-2.9, 0.42, 0.2],
      [-1.4, 0.78, 0.38],
      [0.1, 0.86, 0.42],
    ],
    0.9,
  );
  for (const s of both) {
    k.quad([0.42, 0.5, 0], [0.42, 0.5, s * 0.9], [0.18, 1.5, s * 0.8], [0.18, 1.5, 0]);
    k.quad([0.42, 0.5, 0], [0.18, 1.5, 0], [0.18, 1.5, s * 0.8], [0.42, 0.5, s * 0.9], 0.78);
  }
  const [c, h] = lean(1, 0.36);
  k.box(1.5, 0.24, 0.3, 0.4, 1.12, 0, 0.8);
  k.slides = true;
  k.box(0.4, 0.34, 0.34, -0.6 * c, 1.2 - 0.6 * h, 0, STEEL);
  k.rod([-0.5 * c, 1.24 - 0.5 * h, 0], [2.0 * c, 1.24 + 2.0 * h, 0], 0.12, 0.085, 8, 0.75);
  k.rod([2.0 * c, 1.24 + 2.0 * h, 0], [2.28 * c, 1.24 + 2.28 * h, 0], 0.12, 0.12, 7, 0.65, true);
  return k;
}
function pak38() {
  const k = new Kit(DUSTED);
  wheels(k, 0.44, 0.74, 0.3);
  k.box(0.4, 0.26, 1.2, 0, 0.5, 0, 0.8);
  legs(k, 2.7, 1.1, 0.42);
  for (const s of both) {
    k.quad([0.52, 0.3, 0], [0.5, 0.3, s * 0.5], [0.24, 1.05, s * 0.5], [0.26, 1.05, 0]);
    k.quad([0.52, 0.3, 0], [0.26, 1.05, 0], [0.24, 1.05, s * 0.5], [0.5, 0.3, s * 0.5], 0.78);
    k.quad([0.5, 0.3, s * 0.5], [0.15, 0.3, s * 0.94], [0.0, 0.98, s * 0.9], [0.24, 1.05, s * 0.5], 0.95);
    k.quad([0.5, 0.3, s * 0.5], [0.24, 1.05, s * 0.5], [0.0, 0.98, s * 0.9], [0.15, 0.3, s * 0.94], 0.75);
  }
  k.slides = true;
  k.box(0.36, 0.26, 0.26, -0.55, 0.78, 0, STEEL);
  k.rod([-0.4, 0.79, 0], [1.2, 0.81, 0], 0.09, 0.075, 7, 0.8);
  k.rod([1.2, 0.81, 0], [2.4, 0.83, 0], 0.062, 0.055, 7, 0.75);
  k.rod([2.4, 0.83, 0], [2.66, 0.83, 0], 0.1, 0.1, 7, 0.65, true);
  return k;
}
function pounder2() {
  const k = new Kit(CAUNTER);
  // Off its wheels, on three legs.
  for (const a of [0, 2.09, 4.19])
    k.rod([0, 0.34, 0], [Math.cos(a) * 1.35, 0.06, Math.sin(a) * 1.35], 0.1, 0.07, 6, 0.85);
  k.loft(
    circle(0.4, 9),
    [
      [0.1, 1],
      [0.55, 0.6],
    ],
    0.8,
  );
  // A tall shield for a small gun.
  for (const s of both) {
    k.quad([0.4, 0.32, 0], [0.4, 0.32, s * 0.6], [0.3, 1.4, s * 0.55], [0.3, 1.4, 0]);
    k.quad([0.4, 0.32, 0], [0.3, 1.4, 0], [0.3, 1.4, s * 0.55], [0.4, 0.32, s * 0.6], 0.78);
    k.quad([0.4, 0.32, s * 0.6], [-0.2, 0.32, s * 0.76], [-0.2, 1.24, s * 0.72], [0.3, 1.4, s * 0.55], 0.95);
    k.quad([0.4, 0.32, s * 0.6], [0.3, 1.4, s * 0.55], [-0.2, 1.24, s * 0.72], [-0.2, 0.32, s * 0.76], 0.75);
  }
  k.slides = true;
  k.box(0.34, 0.24, 0.24, -0.45, 0.84, 0, STEEL);
  k.rod([-0.35, 0.86, 0], [0.9, 0.87, 0], 0.09, 0.07, 7, 0.8).rod(
    [0.9, 0.87, 0],
    [1.95, 0.88, 0],
    0.055,
    0.05,
    6,
    0.75,
  );
  return k;
}
function gun47() {
  const k = new Kit(BLOTCH);
  wheels(k, 0.36, 0.5, 0.2);
  k.box(0.4, 0.2, 0.8, 0, 0.4, 0, 0.8);
  legs(k, 1.7, 0.85, 0.34);
  k.slides = true;
  k.box(0.4, 0.24, 0.24, -0.4, 0.62, 0, STEEL);
  k.rod([-0.3, 0.63, 0], [0.6, 0.65, 0], 0.085, 0.075, 7, 0.8).rod(
    [0.6, 0.65, 0],
    [1.35, 0.66, 0],
    0.055,
    0.05,
    6,
    0.75,
  );
  return k;
}
export const GUNS = {
  lefh18: field(DUSTED),
  lefh18Italian: field(BLOTCH),
  pounder25: pounder25(),
  pak38: pak38(),
  gun47: gun47(),
  pounder2: pounder2(),
};
export const GUN_MOUNTS: Record<string, Mount> = {
  lefh18: { x: 0, y: 1.3, muzzle: 2.1, rise: 0.94 },
  lefh18Italian: { x: 0, y: 1.3, muzzle: 2.1, rise: 0.94 },
  pounder25: { x: 0, y: 1.24, muzzle: 2.1, rise: 0.8 },
  pak38: { x: 0, y: 0, muzzle: 2.66, rise: 0.83 },
  gun47: { x: 0, y: 0, muzzle: 1.35, rise: 0.66 },
  pounder2: { x: 0, y: 0, muzzle: 1.95, rise: 0.88 },
};
