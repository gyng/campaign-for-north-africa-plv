// What fought in Malaya in 1941 and 1942, where it is not in japan.ts. Sizes are the real ones:
// Mitsubishi Ki-21-IIa 16.0 m long, 22.5 m span. Bristol Blenheim I 12.1 and 17.2. Vickers Vildebeest III 11.2 and 14.9.
// Universal carrier 3.66 x 2.06 x 1.57 m. Lanchester 6x4 armoured car 6.10 x 2.02 x 2.82 m.
import { Matrix4 } from "three";
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle } from "./kit.ts";
import {
  type Badge,
  blades,
  flank,
  flash,
  onSides,
  onWings,
  painted,
  panel,
  roundel,
  sun,
} from "./planes.ts";
import { type Mount, stowage } from "./tanks.ts";
import { axle, guard } from "./wheels.ts";

/** Dark earth over dark green, the two colours of the RAF. */
const EARTH = "#5d4a35";
/** An engine in the wing `z` out: a round cowl, its open front, and three blades. `x` is where it begins. */
export function radial(k: Kit, x: number, y: number, z: number, r: number, long: number, blade: number) {
  for (const s of both)
    k.placed(new Matrix4().makeTranslation(x, y, s * z), () => {
      k.tube(
        [
          [0, 0, r * 0.82, r * 0.82],
          [-0.35, 0, r, r],
          [-1.25, 0, r, r],
          [-1.35, 0, r * 0.88, r * 0.86],
          [-long * 0.6, -0.02, r * 0.78, r * 0.7],
          [-long, 0.02, r * 0.16, r * 0.16],
        ],
        9,
        0.94,
      );
      k.rod([0, 0, 0], [0.03, 0, 0], r * 0.68, r * 0.68, 9, RUBBER);
      k.rod([0.03, 0, 0], [0.5, 0, 0], r * 0.28, r * 0.08, 6, STEEL);
      blades(k, 0.28, 0, blade);
    });
}

/** The Army's heavy bomber, with the long greenhouse on its back that it had in 1941. */
function ki21() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [5.6, -0.05, 0.72, 0.6],
      [4.2, 0, 0.92, 0.72],
      [1.5, 0.02, 0.98, 0.76],
      [-2.0, 0.08, 0.88, 0.7],
      [-5.5, 0.22, 0.52, 0.42],
      [-8.9, 0.42, 0.14, 0.1],
    ],
    11,
  );
  // The bomb aimer sits in a cap of glass, the pilots in a step above him.
  k.tube(
    [
      [7.0, -0.15, 0.2, 0.18],
      [6.6, -0.12, 0.48, 0.42],
      [5.6, -0.05, 0.73, 0.61],
    ],
    9,
    GLASS,
  );
  for (const x of [6.62, 6.05])
    k.rod([x, -0.1, 0], [x + 0.07, -0.1, 0], x > 6.5 ? 0.5 : 0.64, undefined, 9, 1);
  k.hull(
    [
      [5.0, 0.62, 0.5],
      [4.45, 1.28, 0.36],
      [2.5, 1.34, 0.36],
      [2.0, 0.86, 0.5],
    ],
    GLASS,
  );
  for (const x of [4.0, 3.3, 2.6]) k.box(0.08, 0.5, 0.8, x, 1.12, 0, 0.92);
  k.hull(
    [
      [0.4, 0.92, 0.42],
      [0.1, 1.24, 0.3],
      [-3.6, 1.12, 0.26],
      [-4.4, 0.62, 0.3],
    ],
    GLASS,
  );
  for (const x of [-0.6, -1.4, -2.2, -3.0]) k.box(0.07, 0.42, 0.68, x, 0.98, 0, 0.92);
  k.rod([-3.7, 1.0, 0], [-4.7, 1.26, 0], 0.045, 0.03, 4, STEEL);
  panel(k, [2.4, -1.7, -0.22, 0.5, 0.6], [2.2, -1.55, -0.2, 3.0, 0.54]);
  panel(k, [2.2, -1.55, -0.2, 3.0, 0.54], [0.75, -0.55, 0.38, 10.6, 0.14]);
  panel(k, [0.75, -0.55, 0.38, 10.6, 0.14], [0.35, -0.3, 0.42, 11.25, 0.05]);
  radial(k, 3.9, -0.25, 2.75, 0.74, 5.4, 1.6);
  onWings(k, [2.2, -1.55, -0.2, 3.0, 0.54], [0.75, -0.55, 0.38, 10.6, 0.14], sun(0.82, 0.15, 8.3));
  // White round the body behind the wing, as at the front.
  k.tube(
    [
      [-5.0, 0.2, 0.6, 0.49],
      [-5.5, 0.22, 0.54, 0.44],
    ],
    11,
    "#e9e4d2",
  );
  panel(k, [-6.6, -8.5, 0.5, 0.1, 0.18], [-7.35, -8.45, 0.5, 4.2, 0.08]);
  k.side(
    [
      [-6.2, 0.6],
      [-7.3, 2.5],
      [-7.9, 2.9],
      [-8.6, 2.7],
      [-9.0, 0.4],
    ],
    -0.08,
    0.08,
  );
  return k.own("#5c6747");
}

/** The first Blenheim: all its crew behind one short nose of glass, hardly ahead of the engines. */
/** `marked` is with the roundels of the RAF. The Finns had bought theirs, and those fly without any mark here. */
export function blenheim(marked = true) {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [3.1, 0.02, 0.82, 0.62],
      [1.4, 0.06, 0.84, 0.62],
      [-1.4, 0.1, 0.72, 0.54],
      [-4.4, 0.2, 0.42, 0.3],
      [-7.4, 0.36, 0.12, 0.08],
    ],
    11,
  );
  k.tube(
    [
      [4.6, -0.18, 0.26, 0.24],
      [4.2, -0.08, 0.6, 0.48],
      [3.1, 0.02, 0.83, 0.63],
    ],
    9,
    GLASS,
  );
  k.rod([3.75, -0.03, 0], [3.82, -0.03, 0], 0.7, 0.68, 9, 1);
  k.box(1.6, 0.08, 0.12, 3.6, 0.66, 0, 0.95);
  k.hull(
    [
      [3.2, 0.74, 0.44],
      [2.9, 0.98, 0.34],
      [1.5, 0.98, 0.34],
      [0.9, 0.8, 0.42],
    ],
    GLASS,
  );
  for (const x of [2.7, 2.0]) k.box(0.07, 0.3, 0.76, x, 0.86, 0, 0.92);
  // The turret, half sunk into its back.
  k.rod([-1.7, 0.5, 0], [-1.7, 0.86, 0], 0.5, 0.52, 9, 0.9).ball(-1.7, 0.9, 0, 0.52, GLASS, 0.8);
  k.rod([-2.0, 1.02, 0.08], [-2.95, 1.28, 0.08], 0.04, 0.03, 4, STEEL);
  const [root, mid, tip]: Parameters<typeof panel>[1][] = [
    [2.0, -1.35, -0.12, 0.4, 0.56],
    [1.9, -1.2, -0.1, 2.6, 0.5],
    [0.9, -0.55, 0.36, 8.1, 0.12],
  ];
  panel(k, root, mid);
  panel(k, mid, tip);
  panel(k, tip, [0.5, -0.35, 0.4, 8.58, 0.05]);
  radial(k, 3.6, -0.16, 2.2, 0.68, 4.8, 1.6);
  const patch: Badge[number][0] = [
    [2.2, 2.9],
    [2.2, 4.1],
    [-1.3, 3.5],
    [-1.3, 2.6],
  ];
  for (const z of [0, 3.6])
    painted(
      k,
      mid,
      tip,
      patch.map(([x, w]) => [x, w + z]),
      EARTH,
      0.012,
    );
  onSides(
    k,
    [
      [
        [
          [-0.9, -0.3],
          [0.6, -0.3],
          [-0.1, 0.5],
          [-1.5, 0.5],
        ],
        EARTH,
      ],
    ],
    0.62,
    0.02,
  );
  if (marked) {
    onWings(k, mid, tip, roundel(0.85, 0.2, 5.6));
    onSides(k, flank(0.42, -3.6, 0.16), 0.38, 0.08, -3.6);
    flash(k, -6.35, 1.2, 0.09, 0.62);
  }
  panel(k, [-5.5, -7.1, 0.42, 0.08, 0.16], [-5.95, -6.95, 0.42, 2.85, 0.07]);
  k.side(
    [
      [-5.2, 0.5],
      [-6.1, 1.85],
      [-6.9, 1.9],
      [-7.5, 0.3],
    ],
    -0.06,
    0.06,
  );
  return k;
}

/** Two crates of wings and struts from 1933. Nearly all of them were lost at Endau. */
function vildebeest() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [4.0, 0, 0.6, 0.6],
      [3.2, 0, 0.66, 0.64],
      [3.1, 0, 0.6, 0.5],
      [0.2, 0.02, 0.72, 0.5],
      [-3.4, 0.16, 0.4, 0.28],
      [-6.6, 0.34, 0.16, 0.08],
    ],
    9,
  );
  k.rod([4.0, 0, 0], [4.04, 0, 0], 0.46, 0.46, 9, RUBBER);
  k.rod([4.04, 0, 0], [4.45, 0, 0], 0.16, 0.06, 6, STEEL);
  blades(k, 4.28, 0, 1.9, 2);
  // The pilot sits ahead of the wings, his gunner far behind.
  for (const [x, z] of [
    [2.1, 0.62],
    [-1.6, 0.6],
  ]) {
    k.box(0.8, 0.05, 0.5, x, z + 0.06, 0, RUBBER);
    k.ball(x, z + 0.24, 0, 0.17, "#5a4a3a");
  }
  k.box(0.05, 0.3, 0.5, 2.6, 0.84, 0, GLASS);
  k.rod([-1.9, 0.86, 0], [-2.8, 1.12, 0], 0.035, 0.03, 4, STEEL);
  const upper: Parameters<typeof panel>[1][] = [
    [1.2, -1.2, 1.5, 0.02, 0.2],
    [1.2, -1.2, 1.62, 7.1, 0.16],
    [0.8, -0.8, 1.64, 7.45, 0.06],
  ];
  const lower: Parameters<typeof panel>[1][] = [
    [1.2, -1.1, -0.66, 0.3, 0.2],
    [1.2, -1.1, -0.44, 7.1, 0.16],
    [0.8, -0.8, -0.42, 7.45, 0.06],
  ];
  for (const w of [upper, lower]) {
    panel(k, w[0], w[1]);
    panel(k, w[1], w[2]);
  }
  for (const s of both) {
    for (const [x, z] of [
      [0.9, 5.0],
      [-0.7, 5.0],
    ])
      k.rod([x, -0.5, s * z], [x, 1.58, s * z], 0.06, 0.06, 4, 0.75);
    for (const x of [0.9, -0.7]) k.rod([x, 0.5, s * 0.4], [x, 1.5, s * 0.75], 0.05, 0.05, 4, 0.75);
    k.rod([0.1, -0.5, s * 0.9], [0.1, 1.5, s * 4.9], 0.02, 0.02, 3, STEEL);
    k.rod([0.1, 1.5, s * 0.9], [0.1, -0.5, s * 4.9], 0.02, 0.02, 3, STEEL);
    // Wheels that never came up, each on legs of its own, to leave room for the torpedo.
    k.rod([1.7, -0.4, s * 0.9], [1.7, -1.7, s * 1.1], 0.1, 0.08, 5, 0.8);
    k.rod([0.2, -0.5, s * 0.6], [1.7, -1.7, s * 1.1], 0.06, 0.06, 4, 0.8);
    k.rod([1.7, -1.72, s * 1.02], [1.7, -1.72, s * 1.24], 0.46, 0.46, 9, RUBBER, true);
  }
  k.tube(
    [
      [2.9, -0.98, 0.08, 0.08],
      [2.6, -0.98, 0.23, 0.23],
      [-1.8, -0.98, 0.23, 0.23],
      [-2.5, -0.98, 0.05, 0.05],
    ],
    7,
    STEEL,
  );
  painted(
    k,
    upper[0],
    upper[1],
    [
      [1.3, 0.6],
      [1.3, 2.4],
      [-1.3, 1.6],
      [-1.3, 0.1],
    ],
    EARTH,
    0.012,
  );
  painted(
    k,
    upper[0],
    upper[1],
    [
      [1.3, 3.6],
      [1.3, 5.0],
      [-1.3, 4.3],
      [-1.3, 3.0],
    ],
    EARTH,
    0.012,
  );
  onWings(k, upper[0], upper[1], roundel(0.8, 0.05, 5.9));
  onSides(k, flank(0.36, -2.9, 0.14), 0.36, 0.06, -2.9);
  panel(k, [-5.1, -6.7, 0.5, 0.05, 0.12], [-5.4, -6.6, 0.5, 2.5, 0.07]);
  k.side(
    [
      [-5.2, 0.4],
      [-5.9, 1.7],
      [-6.7, 1.75],
      [-7.1, 0.2],
    ],
    -0.05,
    0.05,
  );
  flash(k, -6.1, 1.2, 0.07, 0.6);
  return k;
}

/** A tin with tracks and no lid: the Bren carrier, ten to a battalion. */
function carrier() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 0.88;
    k.track(
      [
        [1.5, 0.52, 0.22],
        [-1.45, 0.54, 0.25],
        [0.85, 0.27, 0.2],
        [-0.72, 0.27, 0.2],
      ],
      z,
      0.24,
      24,
    );
    k.wheel(1.5, 0.52, z, 0.21, 0.18, s, 0.12).wheel(-1.45, 0.54, z, 0.24, 0.18, s, 0.12);
    // Two wheels on one spring in front, and one alone behind.
    for (const x of [0.86, 0.28, -0.7]) k.wheel(x, 0.28, z, 0.24, 0.18, s, 0.24);
    k.rod([0.32, 0.62, s * 0.98], [0.82, 0.62, s * 0.98], 0.07, 0.07, 6, 0.8, true);
    k.rod([-0.92, 0.62, s * 0.98], [-0.5, 0.62, s * 0.98], 0.07, 0.07, 6, 0.8, true);
    // The walls lean out over the tracks.
    k.quad([0.5, 0.78, s * 1.0], [-1.7, 0.78, s * 1.0], [-1.68, 1.28, s * 0.98], [0.5, 1.28, s * 0.98]);
    k.quad([-1.7, 0.78, s * 1.0], [0.5, 0.78, s * 1.0], [0.5, 1.28, s * 0.93], [-1.68, 1.28, s * 0.93], 0.7);
    k.box(2.2, 0.05, 0.36, -0.6, 0.8, s * 0.84, 0.7);
    k.box(1.5, 0.05, 0.3, 0.98, 0.8, s * 0.88, 0.9);
  }
  k.hull([
    [1.72, 0.52, 0.72],
    [1.55, 0.34, 0.72],
    [-1.6, 0.34, 0.72],
    [-1.78, 0.6, 0.72],
    [-1.72, 0.82, 0.72],
    [1.6, 0.82, 0.72],
  ]);
  // The nose slopes up to the plate in front of the crew, which juts out for the gun.
  k.hull([
    [1.72, 0.66, 0.72],
    [1.0, 1.02, 0.76],
    [0.9, 0.8, 0.76],
    [1.6, 0.6, 0.72],
  ]);
  k.box(0.07, 0.62, 1.5, 0.92, 1.2, 0);
  k.box(0.5, 0.6, 0.62, 1.12, 1.18, -0.42);
  k.box(0.52, 0.03, 0.5, 1.1, 1.49, -0.42, RUBBER);
  k.box(0.04, 0.12, 0.4, 0.975, 1.36, 0.36, GLASS);
  for (const s of both) k.box(0.44, 0.5, 0.05, 0.7, 1.22, s * 0.84);
  k.rod([1.3, 1.36, -0.42], [1.95, 1.38, -0.42], 0.035, 0.028, 5, STEEL);
  // The engine stands in the middle of the crew.
  k.box(1.5, 0.52, 0.52, -0.62, 1.04, 0, 0.82);
  k.box(0.06, 0.5, 1.8, -1.7, 1.04, 0, 0.95);
  k.box(0.5, 0.26, 0.3, -1.25, 0.98, 0.66, "#7a7250").box(0.4, 0.22, 0.3, -0.55, 0.96, 0.66, "#6e6a4a");
  for (const s of both) k.rod([1.62, 0.9, s * 0.58], [1.74, 0.9, s * 0.58], 0.1, 0.11, 6, "#d8d2b8", true);
  for (const [x, z] of [
    [0.42, 0.38],
    [0.42, -0.42],
    [-1.0, -0.66],
  ]) {
    k.loft(
      circle(0.2, 6),
      [
        [0.84, 0.9],
        [1.28, 1],
        [1.4, 0.5],
      ],
      "#a08a5c",
      [x, z],
    );
    k.ball(x, 1.52, z, 0.12, "#b98a66");
    k.loft(
      circle(0.2, 8),
      [
        [1.57, 1],
        [1.65, 0.62],
        [1.7, 0.2],
      ],
      "#6b6a48",
      [x, z],
    );
  }
  return k;
}

/** Twelve years old, seven tons, and built like a Rolls: the Argylls and the Volunteers had what was left of them. */
function lanchester() {
  const k = new Kit(PLAIN);
  axle(k, 2.1, 0.45, 0.82);
  axle(k, -1.05, 0.45, 0.82);
  axle(k, -2.2, 0.45, 0.82);
  k.box(5.6, 0.2, 0.86, -0.2, 0.66, 0, RUBBER);
  k.hull([
    [2.72, 0.62, 0.4],
    [2.78, 1.34, 0.36],
    [2.5, 1.46, 0.36],
    [0.98, 1.56, 0.56],
    [0.98, 0.62, 0.62],
  ]);
  k.box(0.05, 0.62, 0.52, 2.79, 1.0, 0, 0.62);
  for (const x of [2.2, 1.8, 1.4]) k.box(0.05, 0.44, 1.06 - (x - 1.4) * 0.14, x, 1.12, 0, 0.72);
  // The fighting room, then a low flat deck with a locker.
  k.hull([
    [1.0, 0.62, 0.86],
    [0.94, 1.56, 0.88],
    [0.62, 1.94, 0.82],
    [-0.98, 1.94, 0.82],
    [-1.16, 1.5, 0.88],
    [-1.16, 0.62, 0.86],
  ]);
  k.box(0.05, 0.14, 0.34, 0.84, 1.74, 0.34, GLASS);
  k.box(1.9, 0.5, 1.5, -2.08, 1.04, 0, 0.95);
  stowage(k, -2.1, 1.28, 0, 1.2);
  for (const s of both) {
    guard(k, 2.1, 0.5, s * 0.84, 0.32, 0.6);
    k.side(
      [
        [-0.4, 0.74],
        [-0.55, 1.02],
        [-2.75, 1.02],
        [-2.95, 0.74],
        [-2.95, 0.68],
        [-2.7, 0.95],
        [-0.62, 0.95],
        [-0.48, 0.7],
      ],
      s * 0.88 - 0.14,
      s * 0.88 + 0.14,
      0.95,
    );
    k.box(1.7, 0.06, 0.24, 0.62, 0.62, s * 0.88, 0.85);
    k.rod([2.5, 1.12, s * 0.56], [2.68, 1.12, s * 0.56], 0.14, 0.16, 7, "#d8d2b8", true);
    // A spare wheel in the side of the bonnet.
    k.rod([1.32, 0.98, s * 0.62], [1.32, 0.98, s * 0.84], 0.43, 0.43, 10, RUBBER, true);
    k.rod([1.32, 0.98, s * 0.84], [1.32, 0.98, s * 0.87], 0.26, 0.2, 8, 0.8);
  }
  return k;
}
function lanchesterTurret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.74, 12), [
    [0, 1],
    [0.56, 0.97],
    [0.6, 0.86],
  ]);
  k.loft(
    circle(0.4, 9),
    [
      [0.58, 1],
      [0.84, 0.86],
      [0.88, 0.6],
    ],
    0.92,
    [-0.14, 0],
  );
  k.box(0.18, 0.3, 0.66, 0.68, 0.32, 0, 0.9);
  k.rod([0.72, 0.32, 0.2], [1.26, 0.32, 0.2], 0.07, 0.07, 7, STEEL);
  k.slides = true;
  k.rod([0.72, 0.32, -0.12], [1.6, 0.32, -0.12], 0.055, 0.045, 7, STEEL);
  return k;
}

export const MALAYA = {
  ki21: ki21(),
  blenheim: blenheim(),
  vildebeest: vildebeest(),
  carrier: carrier(),
  lanchester: lanchester(),
  lanchesterTurret: lanchesterTurret(),
};
export const MALAYA_MOUNTS: Record<string, Mount> = {
  lanchester: { x: -0.18, y: 1.92, muzzle: 1.6, rise: 0.32 },
};
