// What came to the Rhine in 1945 and to none of the earlier campaigns. Real sizes, long by wide by high: Comet 6.55 x 3.0 x 2.67 m
// and 7.66 with its gun, Jagdpanther 9.87 with its gun x 3.42 x 2.71, and Me 262 10.6 long with 12.6 of span. The Pershing is that
// of olympic.ts.
import { BLOTCH, GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle, mirror } from "./kit.ts";
import { cross, onSides, onWings, panel } from "./planes.ts";
import type { Mount } from "./tanks.ts";
import { panther } from "./west.ts";

/** A long gun with a brake at its muzzle. */
function gun(k: Kit, x: number, y: number, long: number, r: number) {
  k.slides = true;
  k.rod([x, y, 0], [x + long - 0.42, y, 0], r * 1.25, r * 0.85, 8, 0.82);
  k.rod([x + long - 0.42, y, 0], [x + long, y, 0], r * 1.6, r * 1.45, 8, 0.68, true);
  k.slides = false;
}
function hatch(k: Kit, x: number, y: number, z: number, r = 0.32) {
  k.loft(
    circle(r, 9),
    [
      [y, 1],
      [y + 0.16, 0.93],
    ],
    0.9,
    [x, z],
  ).loft(circle(r * 0.68, 8), [[y + 0.17, 1]], RUBBER, [x, z]);
}

function comet() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 1.28;
    // The Cromwell's five wheels, and four rollers above them.
    k.track(
      [
        [-2.78, 0.68, 0.33],
        [2.78, 0.68, 0.31],
        [2.02, 0.46, 0.4],
        [-1.98, 0.46, 0.4],
        [1.4, 1.06, 0.09],
        [-1.5, 1.06, 0.09],
      ],
      z,
      0.46,
      32,
    );
    for (let i = 0; i < 5; i++) k.wheel(2.0 - i * 0.99, 0.47, z, 0.4, 0.36, s, 0.2);
    for (let i = 0; i < 4; i++) k.wheel(1.4 - i * 0.96, 1.05, z, 0.11, 0.3, s, 0.2);
    k.wheel(-2.78, 0.68, z, 0.3, 0.26, s, 0.1).wheel(2.78, 0.68, z, 0.28, 0.26, s, 0.12);
    k.box(5.9, 0.05, 0.56, -0.1, 1.2, z, 0.94);
    k.box(1.4, 0.26, 0.42, -1.7, 1.34, s * 1.28, 0.92).box(0.9, 0.24, 0.4, 2.0, 1.33, s * 1.28, 0.92);
  }
  k.hull([
    [3.0, 0.68, 1.02],
    [2.75, 0.42, 1.02],
    [-2.95, 0.42, 1.02],
    [-3.2, 0.95, 1.02],
    [-3.05, 1.36, 1.02],
    [1.5, 1.42, 1.02],
    [1.62, 1.04, 1.02],
    [2.85, 0.95, 1.02],
  ]);
  k.box(1.9, 0.46, 2.56, 0.62, 1.36, 0);
  k.box(0.05, 0.16, 0.5, 1.58, 1.42, 0.48, GLASS);
  k.ball(1.57, 1.4, -0.5, 0.15).rod([1.65, 1.4, -0.5], [2.02, 1.4, -0.5], 0.035, 0.035, 5, STEEL);
  k.box(2.1, 0.12, 1.75, -1.8, 1.42, 0, 0.88);
  k.box(0.4, 0.14, 1.3, -3.0, 1.46, 0, 0.74);
  return k;
}
function cometTurret() {
  const k = new Kit(PLAIN);
  // Welded plates, longer than the Cromwell's, with a box behind that balances the gun.
  k.loft(
    mirror([
      [0.95, 0.72],
      [0.4, 0.92],
      [-1.0, 0.95],
      [-1.75, 0.66],
    ]),
    [
      [0, 1],
      [0.74, 0.96],
    ],
  );
  k.box(0.26, 0.58, 1.1, 1.0, 0.4, 0, 0.84);
  k.box(0.5, 0.34, 1.0, -1.98, 0.42, 0, 0.9);
  hatch(k, -0.45, 0.74, 0.42);
  k.rod([-0.4, 0.75, -0.45], [-0.4, 0.81, -0.45], 0.24, 0.22, 8, 0.86);
  for (const s of both) k.box(0.36, 0.22, 0.12, 0.72, 0.5, s * 0.92, 0.8);
  gun(k, 1.1, 0.4, 3.35, 0.085);
  return k;
}
/** The chassis of the Panther, with one sloped box over the front half of it and the gun of the Tiger II in its middle. */
function jagdpanther() {
  const k = panther();
  k.hull([
    [2.45, 1.5, 1.45],
    [0.95, 2.6, 0.98],
    [-0.95, 2.66, 0.98],
    [-1.75, 1.88, 1.28],
  ]);
  k.box(1.1, 0.05, 1.5, 0.0, 2.64, 0, 0.9);
  k.rod([1.55, 1.98, 0], [2.3, 1.98, 0], 0.42, 0.24, 9, 0.9);
  hatch(k, -0.35, 2.62, -0.42, 0.24);
  k.rod([0.2, 2.62, 0.45], [0.2, 2.8, 0.45], 0.1, 0.09, 7, STEEL);
  gun(k, 2.2, 1.98, 4.22, 0.1);
  return k;
}

/** The first fighter with jet engines that went to war: a body like a shark, swept wings and an engine under each. */
function me262() {
  const k = new Kit(BLOTCH);
  k.tube(
    [
      [4.9, -0.12, 0.05, 0.05],
      [4.2, -0.08, 0.34, 0.3],
      [2.4, 0, 0.62, 0.52],
      [0.4, 0.04, 0.72, 0.6],
      [-1.6, 0.1, 0.56, 0.48],
      [-3.8, 0.24, 0.26, 0.24],
      [-5.6, 0.36, 0.06, 0.06],
    ],
    9,
  );
  k.hull(
    [
      [1.35, 0.6, 0.26],
      [0.7, 1.1, 0.24],
      [-0.4, 1.08, 0.24],
      [-1.2, 0.6, 0.2],
    ],
    GLASS,
  );
  const [a, b, c]: [number, number, number, number, number][] = [
    [1.15, -1.55, -0.35, 0.45, 0.36],
    [0.55, -1.25, -0.2, 2.1, 0.28],
    [-0.85, -1.75, 0.1, 6.25, 0.1],
  ];
  panel(k, a, b);
  panel(k, b, c);
  for (const s of both) {
    k.tube(
      [
        [2.1, -0.55, 0.3, 0.3],
        [1.5, -0.55, 0.44, 0.44],
        [-0.3, -0.55, 0.45, 0.45],
        [-1.7, -0.5, 0.27, 0.27],
      ],
      9,
      1,
      s * 2.1,
    );
    k.rod([2.1, -0.55, s * 2.1], [2.16, -0.55, s * 2.1], 0.24, 0.2, 9, "#2c2b29", true);
    k.rod([-1.7, -0.5, s * 2.1], [-1.86, -0.5, s * 2.1], 0.2, 0.08, 8, "#2c2b29", true);
  }
  panel(k, [-3.9, -5.0, 0.75, 0.05, 0.14], [-4.6, -5.15, 0.8, 1.95, 0.06]);
  k.side(
    [
      [-3.2, 0.42],
      [-4.55, 1.95],
      [-5.3, 1.95],
      [-5.75, 0.4],
    ],
    -0.05,
    0.05,
  );
  // The cross of the aircraft of all German campaigns here, and no other sign.
  onWings(k, b, c, cross(0.55, -0.75, 4.1));
  onSides(k, cross(0.4, -2.4, 0.2), 0.5, 0.1, -2.4);
  return k;
}

export const RHINE = {
  comet: comet(),
  cometTurret: cometTurret(),
  jagdpanther: jagdpanther(),
  me262: me262(),
};
export const RHINE_MOUNTS: Record<string, Mount> = {
  comet: { x: 0.4, y: 1.6, muzzle: 4.45, rise: 0.4 },
  jagdpanther: { x: 0, y: 0, muzzle: 6.42, rise: 1.98 },
};
