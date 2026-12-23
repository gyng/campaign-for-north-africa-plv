// The Japanese army of 1941, its Army fighter, and the Buffalo that met it over Malaya. Sizes are the real ones:
// Type 95 Ha-Go 4.38 x 2.06 x 2.28 m, Type 97 Chi-Ha 5.5 x 2.33 x 2.23, Type 94 tankette 3.08 x 1.62 x 1.62,
// Type 94 lorry 5.4 x 1.9 x 2.2, Type 38 field gun with a barrel of 2.29, Type 94 37 mm gun with one of 1.7.
// Ki-43 8.83 m long, 11.44 m span. Buffalo 8.03 m long, 10.67 m span.
import { walkers } from "./men.ts";
import { panel, blades } from "./planes.ts";
import { type Mount, shelf } from "./tanks.ts";
import { GLASS, Kit, PLAIN, RUBBER, STEEL, WAVES, WOOD, both, circle, mirror } from "./kit.ts";

const SUN = "#b3322a";
const KHAKI = "#8a8158";

/** Bell cranks: pairs of large wheels hung on a long bar, with the spring lying along the hull. */
function pairs(k: Kit, at: number[], z: number, r: number, wide: number) {
  for (const s of both) {
    for (const x of at) {
      for (const d of [-r * 1.08, r * 1.08]) k.wheel(x + d, r + 0.05, s * z, r, wide, s, 0.2);
      k.side(
        [
          [x - r * 1.15, r - 0.02],
          [x + r * 1.15, r - 0.02],
          [x + 0.08, r * 2.1],
          [x - 0.08, r * 2.1],
        ],
        s * z - 0.05 + s * 0.16,
        s * z + 0.05 + s * 0.16,
        0.82,
      );
    }
    k.rod([at[0], 0.86, s * (z - 0.1)], [at[at.length - 1], 0.86, s * (z - 0.1)], 0.09, 0.09, 7, 0.8, true);
  }
}

function hago() {
  const k = new Kit(WAVES);
  for (const s of both) {
    const z = s * 0.88;
    k.track(
      [
        [1.72, 0.72, 0.3],
        [-1.72, 0.56, 0.3],
        [1.0, 0.34, 0.27],
        [-1.05, 0.34, 0.27],
        [0, 0.96, 0.07],
      ],
      z,
      0.25,
    );
    k.wheel(1.72, 0.72, z, 0.28, 0.2, s, 0.1).wheel(-1.72, 0.56, z, 0.28, 0.2, s, 0.12);
    for (const x of [0.6, -0.6]) k.wheel(x, 0.93, z, 0.1, 0.18, s, 0.3);
  }
  pairs(k, [0.72, -0.76], 0.88, 0.28, 0.2);
  k.hull([
    [1.95, 0.72, 0.7],
    [1.7, 0.4, 0.7],
    [-1.75, 0.4, 0.7],
    [-2.05, 0.75, 0.7],
    [-1.95, 1.1, 0.7],
    [0.95, 1.14, 0.7],
    [1.85, 0.98, 0.7],
  ]);
  // The sides of the fighting room swell out over the tracks.
  k.loft(
    mirror([
      [1.0, 0.5],
      [0.72, 0.9],
      [-0.55, 0.98],
      [-1.0, 0.7],
    ]),
    [
      [1.06, 0.94],
      [1.3, 1],
      [1.62, 0.86],
    ],
  );
  k.hull([
    [-0.9, 1.08, 0.74],
    [-0.9, 1.5, 0.64],
    [-1.85, 1.32, 0.6],
    [-2.05, 1.06, 0.68],
  ]);
  shelf(k, -2.1, 2.1, 1.02, 0.72, 1.03);
  k.box(0.05, 0.16, 0.34, 0.95, 1.44, 0.28, GLASS).ball(0.94, 1.4, -0.34, 0.15);
  k.rod([1.02, 1.4, -0.34], [1.42, 1.4, -0.34], 0.035, 0.03, 5, STEEL);
  k.rod([-1.1, 1.16, 0.86], [-2.0, 1.16, 0.86], 0.09, 0.09, 7, "#7b5a45", true);
  return k;
}
function hagoTurret() {
  const k = new Kit(WAVES);
  k.loft(circle(0.55, 10), [
    [0, 1],
    [0.5, 0.88],
    [0.56, 0.7],
  ]);
  k.loft(
    circle(0.27, 8),
    [
      [0.54, 1],
      [0.74, 0.92],
    ],
    0.92,
    [-0.12, 0.08],
  );
  // A second machine gun looks out of the back of the turret.
  k.ball(-0.4, 0.28, 0.3, 0.12).rod([-0.46, 0.28, 0.34], [-0.82, 0.28, 0.5], 0.03, 0.028, 5, STEEL);
  k.box(0.2, 0.28, 0.32, 0.52, 0.28, 0, 0.9);
  k.slides = true;
  k.rod([0.58, 0.28, 0], [0.85, 0.28, 0], 0.075, 0.06, 7, 0.85).rod(
    [0.85, 0.28, 0],
    [1.55, 0.28, 0],
    0.045,
    0.038,
    6,
    0.75,
  );
  return k;
}
function chiha() {
  const k = new Kit(WAVES);
  for (const s of both) {
    const z = s * 1.0;
    k.track(
      [
        [2.2, 0.72, 0.32],
        [-2.2, 0.62, 0.3],
        [1.5, 0.32, 0.25],
        [-1.55, 0.32, 0.25],
        [0, 0.98, 0.07],
      ],
      z,
      0.33,
      28,
    );
    k.wheel(2.2, 0.72, z, 0.3, 0.24, s, 0.1).wheel(-2.2, 0.62, z, 0.28, 0.24, s, 0.12);
    for (const x of [1.2, 0, -1.2]) k.wheel(x, 0.95, z, 0.1, 0.22, s, 0.3);
    for (const x of [1.62, -1.68]) k.wheel(x, 0.31, z, 0.26, 0.26, s, 0.2);
  }
  pairs(k, [0.56, -0.6], 1.0, 0.26, 0.26);
  k.hull([
    [2.45, 0.74, 0.8],
    [2.15, 0.42, 0.8],
    [-2.25, 0.42, 0.8],
    [-2.6, 0.8, 0.8],
    [-2.5, 1.1, 0.8],
    [1.3, 1.18, 0.8],
    [2.35, 0.98, 0.8],
  ]);
  shelf(k, -2.6, 2.6, 1.06, 0.82, 1.17);
  k.hull([
    [1.3, 1.1, 0.96],
    [1.05, 1.54, 0.9],
    [-0.95, 1.54, 0.9],
    [-1.05, 1.1, 1.0],
  ]);
  k.hull([
    [-1.0, 1.1, 0.92],
    [-1.0, 1.48, 0.78],
    [-2.3, 1.3, 0.74],
    [-2.55, 1.08, 0.86],
  ]);
  k.box(0.05, 0.16, 0.4, 1.2, 1.36, 0.36, GLASS).ball(1.2, 1.34, -0.4, 0.16);
  k.rod([1.3, 1.34, -0.4], [1.7, 1.34, -0.4], 0.035, 0.03, 5, STEEL);
  for (const s of both) k.rod([-1.4, 1.2, s * 1.02], [-2.4, 1.2, s * 1.02], 0.1, 0.1, 7, "#7b5a45", true);
  for (const x of [-1.35, -1.8]) k.box(0.34, 0.05, 1.0, x, 1.47 - (-x - 1.35) * 0.14, 0, 0.75);
  return k;
}
function chihaTurret() {
  const k = new Kit(WAVES);
  k.loft(
    mirror([
      [0.72, 0.36],
      [0.36, 0.68],
      [-0.45, 0.7],
      [-0.85, 0.42],
    ]),
    [
      [0, 1],
      [0.46, 0.92],
      [0.54, 0.78],
    ],
  );
  k.loft(
    circle(0.3, 9),
    [
      [0.52, 1],
      [0.74, 0.94],
    ],
    0.92,
    [-0.2, 0.18],
  );
  // The aerial goes round the turret like a rail.
  const rail = Array.from({ length: 9 }, (_, i): [number, number, number] => {
    const t = 0.7 + (i / 8) * (Math.PI * 2 - 1.4);
    return [-0.08 + Math.cos(t) * 0.86, 0.66, Math.sin(t) * 0.8];
  });
  for (let i = 1; i < rail.length; i++) k.rod(rail[i - 1], rail[i], 0.025, 0.025, 4, STEEL);
  for (const [x, , z] of [rail[1], rail[4], rail[7]])
    k.rod([x * 0.8, 0.4, z * 0.8], [x, 0.66, z], 0.02, 0.02, 4, STEEL);
  k.box(0.22, 0.32, 0.36, 0.72, 0.28, 0, 0.9);
  k.slides = true;
  k.rod([0.8, 0.28, 0], [1.05, 0.28, 0], 0.11, 0.1, 8, 0.86).rod(
    [1.05, 0.28, 0],
    [1.5, 0.28, 0],
    0.08,
    0.072,
    8,
    0.75,
  );
  return k;
}
/** No bigger than a car, with one machine gun in a tiny turret. */
function tankette() {
  const k = new Kit(WAVES);
  for (const s of both) {
    const z = s * 0.68;
    k.track(
      [
        [1.2, 0.56, 0.24],
        [-1.25, 0.34, 0.27],
        [0.65, 0.27, 0.2],
        [-0.4, 0.27, 0.2],
      ],
      z,
      0.2,
      22,
    );
    k.wheel(1.2, 0.56, z, 0.23, 0.16, s, 0.1).wheel(-1.25, 0.34, z, 0.25, 0.16, s, 0.14);
    for (const x of [0.75, 0.32, -0.12, -0.56]) k.wheel(x, 0.27, z, 0.19, 0.16, s, 0.2);
  }
  k.hull([
    [1.45, 0.6, 0.54],
    [1.2, 0.34, 0.54],
    [-1.4, 0.34, 0.54],
    [-1.52, 0.8, 0.54],
    [0.7, 0.9, 0.54],
    [1.4, 0.76, 0.54],
  ]);
  k.hull([
    [0.62, 0.84, 0.72],
    [0.42, 1.2, 0.62],
    [-1.3, 1.18, 0.62],
    [-1.52, 0.8, 0.72],
  ]);
  k.box(0.05, 0.13, 0.3, 0.55, 1.08, 0.2, GLASS);
  return k;
}
function tanketteTurret() {
  const k = new Kit(WAVES);
  k.loft(circle(0.34, 9), [
    [0, 1],
    [0.4, 0.84],
    [0.45, 0.6],
  ]);
  k.slides = true;
  k.ball(0.32, 0.22, 0, 0.1).rod([0.36, 0.22, 0], [0.86, 0.23, 0], 0.035, 0.028, 5, STEEL);
  return k;
}

/** The Isuzu six-wheeler, with a canvas hood instead of a cab. */
function type94() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.wheel(1.72, 0.43, s * 0.76, 0.43, 0.2, s, 0.3, 0.8);
    for (const x of [-0.95, -1.9]) k.wheel(x, 0.43, s * 0.74, 0.43, 0.36, s, 0.3, 0.8);
    // A long flat wing over the front wheel, down to the step.
    k.side(
      [
        [2.3, 0.72],
        [2.0, 0.98],
        [1.5, 0.98],
        [1.0, 0.62],
        [0.3, 0.6],
        [0.3, 0.55],
        [1.04, 0.56],
        [1.54, 0.91],
        [1.96, 0.91],
        [2.22, 0.7],
      ],
      s * 0.78 - 0.15,
      s * 0.78 + 0.15,
      0.92,
    );
    k.rod([2.2, 1.1, s * 0.5], [2.34, 1.1, s * 0.5], 0.1, 0.12, 7, "#d8d2b8", true);
  }
  k.box(4.9, 0.18, 0.7, -0.1, 0.68, 0, RUBBER);
  k.hull([
    [2.3, 0.72, 0.32],
    [2.3, 1.36, 0.32],
    [1.05, 1.44, 0.48],
    [1.05, 0.72, 0.5],
  ]);
  k.box(0.06, 0.6, 0.52, 2.32, 1.04, 0, STEEL).box(0.1, 0.14, 1.6, 2.55, 0.62, 0, 0.8);
  k.hull([
    [1.1, 0.72, 0.8],
    [1.1, 1.44, 0.78],
    [0.8, 1.44, 0.8],
    [0.7, 1.1, 0.8],
    [0.2, 1.1, 0.8],
    [0.15, 1.5, 0.8],
    [0.02, 1.5, 0.8],
    [0.02, 0.72, 0.8],
  ]);
  k.hull(
    [
      [1.1, 1.44, 0.74],
      [0.98, 1.98, 0.72],
      [0.93, 1.98, 0.72],
      [1.05, 1.44, 0.74],
    ],
    GLASS,
  );
  k.hull(
    [
      [1.05, 1.96, 0.8],
      [0.7, 2.1, 0.76],
      [0.0, 2.08, 0.78],
      [-0.08, 1.5, 0.8],
      [0.02, 1.5, 0.8],
      [0.08, 1.94, 0.79],
    ],
    KHAKI,
  );
  k.box(2.75, 0.12, 1.84, -1.45, 0.98, 0, 0.8);
  for (const s of both) k.box(2.75, 0.42, 0.06, -1.45, 1.24, s * 0.9);
  k.box(0.06, 0.42, 1.84, -2.8, 1.24, 0).box(0.06, 0.6, 1.84, -0.1, 1.3, 0);
  // Sacks and boxes under a sheet.
  k.hull(
    [
      [-0.2, 1.05, 0.82],
      [-0.3, 1.72, 0.7],
      [-1.2, 1.86, 0.66],
      [-1.9, 1.62, 0.7],
      [-2.65, 1.66, 0.68],
      [-2.75, 1.05, 0.82],
    ],
    KHAKI,
  );
  return k;
}

function spokes(k: Kit, r: number, z: number, count: number) {
  for (const s of both) {
    k.wheel(0, r, s * z, r, 0.09, s, 0.12, WOOD);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI;
      const [c, h] = [Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86];
      k.rod([-c, r - h, s * (z + 0.07)], [c, r + h, s * (z + 0.07)], 0.03, 0.03, 4, 0.7);
    }
  }
}
function type38() {
  const k = new Kit(PLAIN);
  spokes(k, 0.7, 0.76, 5);
  k.box(0.2, 0.18, 1.5, 0, 0.72, 0, 0.8);
  // An open box trail, so that the gun can point up between its sides.
  for (const s of both)
    k.hull(
      [
        [0.1, 0.62, 0.06],
        [-1.3, 0.5, 0.06],
        [-2.6, 0.08, 0.06],
        [-2.7, 0.24, 0.06],
        [-1.4, 0.74, 0.06],
        [0.1, 0.84, 0.06],
      ],
      0.85,
      s * 0.24,
    );
  k.box(0.14, 0.4, 0.6, -2.68, 0.18, 0, 0.7);
  for (const s of both) {
    k.quad([0.3, 0.42, 0], [0.3, 0.42, s * 0.66], [0.16, 1.42, s * 0.6], [0.16, 1.42, 0]);
    k.quad([0.3, 0.42, 0], [0.16, 1.42, 0], [0.16, 1.42, s * 0.6], [0.3, 0.42, s * 0.66], 0.78);
  }
  const [c, h] = [Math.cos(0.3), Math.sin(0.3)];
  k.box(1.3, 0.16, 0.22, 0.35, 0.94, 0, 0.8);
  k.slides = true;
  k.box(0.32, 0.26, 0.26, -0.5 * c, 1.04 - 0.5 * h, 0, STEEL);
  k.rod([-0.45 * c, 1.06 - 0.45 * h, 0], [1.75 * c, 1.06 + 1.75 * h, 0], 0.09, 0.062, 8, 0.75);
  return k;
}
/** The quick-firing infantry gun: a man could look over it only by kneeling. */
function type94Gun() {
  const k = new Kit(PLAIN);
  spokes(k, 0.42, 0.52, 4);
  k.box(0.3, 0.16, 0.9, 0, 0.42, 0, 0.8);
  for (const s of both) {
    k.rod([0, 0.4, s * 0.18], [-1.75, 0.1, s * 0.72], 0.055, 0.045, 6, 0.85);
    k.box(0.1, 0.26, 0.24, -1.75, 0.12, s * 0.72, 0.7);
    k.quad([0.36, 0.26, 0], [0.32, 0.26, s * 0.58], [0.12, 0.9, s * 0.5], [0.16, 0.92, 0]);
    k.quad([0.36, 0.26, 0], [0.16, 0.92, 0], [0.12, 0.9, s * 0.5], [0.32, 0.26, s * 0.58], 0.78);
  }
  k.slides = true;
  k.box(0.28, 0.16, 0.16, -0.3, 0.62, 0, STEEL);
  k.rod([-0.2, 0.62, 0], [0.5, 0.64, 0], 0.06, 0.05, 7, 0.8).rod(
    [0.5, 0.64, 0],
    [1.4, 0.66, 0],
    0.036,
    0.03,
    6,
    0.75,
  );
  return k;
}

/** The sun on both wings and the body. */
function suns(k: Kit, x: number, y: number, z: number, r: number, body: [number, number, number] | null) {
  for (const s of both) {
    k.rod([x, y - 0.12, s * z], [x, y + 0.03, s * z], r, r, 12, SUN, true);
    if (body)
      k.rod([body[0], body[1], s * body[2]], [body[0], body[1], s * (body[2] + 0.04)], 0.36, 0.36, 10, SUN);
  }
}
function ki43() {
  const k = new Kit(PLAIN);
  // A round engine, then a body as thin as a pencil.
  k.tube([
    [3.55, 0, 0.36, 0.36],
    [3.4, 0, 0.55, 0.55],
    [2.3, 0, 0.6, 0.58],
    [1.2, 0.06, 0.62, 0.46],
    [-0.6, 0.12, 0.6, 0.4],
    [-2.8, 0.14, 0.34, 0.24],
    [-4.9, 0.2, 0.1, 0.06],
  ]);
  k.tube(
    [
      [3.58, 0, 0.3, 0.3],
      [3.56, 0, 0.3, 0.3],
    ],
    8,
    RUBBER,
  );
  k.rod([3.5, 0, 0], [4.0, 0, 0], 0.2, 0.05, 8, STEEL);
  blades(k, 3.75, 0, 1.45, 2);
  k.hull(
    [
      [1.3, 0.62, 0.32],
      [0.8, 1.08, 0.24],
      [-0.5, 1.08, 0.24],
      [-1.4, 0.62, 0.3],
    ],
    GLASS,
  );
  panel(k, [1.75, -0.65, -0.34, 0.3, 0.36], [1.62, -0.6, -0.26, 2.0, 0.32]);
  panel(k, [1.62, -0.6, -0.26, 2.0, 0.32], [0.95, 0.05, 0.06, 5.7, 0.1]);
  panel(k, [-3.6, -4.55, 0.26, 0.06, 0.12], [-3.85, -4.5, 0.26, 1.75, 0.06]);
  k.side(
    [
      [-3.5, 0.3],
      [-4.2, 1.3],
      [-4.7, 1.3],
      [-4.95, 0.1],
    ],
    -0.05,
    0.05,
  );
  suns(k, 0.62, 0.06, 4.3, 0.5, null);
  // The white band of the front line.
  k.tube(
    [
      [-2.5, 0.14, 0.4, 0.3],
      [-2.9, 0.14, 0.36, 0.27],
    ],
    10,
    "#e9e4d2",
  );
  return k;
}
/** Short, round and deep: its crews called it a barrel. */
function buffalo() {
  const k = new Kit(PLAIN);
  k.tube([
    [3.3, 0, 0.46, 0.46],
    [3.1, 0, 0.68, 0.68],
    [2.0, 0, 0.78, 0.74],
    [0.4, 0.04, 0.86, 0.66],
    [-1.4, 0.16, 0.72, 0.46],
    [-3.2, 0.3, 0.36, 0.22],
    [-4.4, 0.34, 0.14, 0.08],
  ]);
  k.tube(
    [
      [3.34, 0, 0.38, 0.38],
      [3.32, 0, 0.38, 0.38],
    ],
    8,
    RUBBER,
  );
  k.rod([3.25, 0, 0], [3.75, 0, 0], 0.2, 0.08, 8, STEEL);
  blades(k, 3.5, 0, 1.5);
  k.hull(
    [
      [1.35, 0.8, 0.36],
      [0.85, 1.3, 0.28],
      [-0.9, 1.26, 0.28],
      [-2.2, 0.66, 0.26],
    ],
    GLASS,
  );
  panel(k, [1.75, -0.6, -0.1, 0.4, 0.42], [1.65, -0.55, -0.06, 2.2, 0.38]);
  panel(k, [1.65, -0.55, -0.06, 2.2, 0.38], [0.95, -0.2, 0.14, 5.3, 0.12]);
  for (const s of both) {
    k.rod([0.5, 0.0, s * 3.9], [0.5, 0.2, s * 3.9], 0.55, 0.55, 12, "#2f4468").rod(
      [0.5, 0.2, s * 3.9],
      [0.5, 0.23, s * 3.9],
      0.25,
      0.25,
      9,
      "#a83226",
    );
    k.rod([-1.9, 0.24, s * 0.38], [-1.9, 0.24, s * 0.44], 0.36, 0.34, 10, "#e9e4d2").rod(
      [-1.9, 0.24, s * 0.44],
      [-1.9, 0.24, s * 0.46],
      0.16,
      0.16,
      8,
      "#a83226",
    );
  }
  panel(k, [-3.0, -4.1, 0.42, 0.08, 0.14], [-3.2, -4.0, 0.42, 1.8, 0.07]);
  k.side(
    [
      [-2.9, 0.5],
      [-3.5, 1.55],
      [-4.1, 1.5],
      [-4.45, 0.2],
    ],
    -0.05,
    0.05,
  );
  return k;
}

export const JAPAN = {
  hago: hago(),
  hagoTurret: hagoTurret(),
  chiha: chiha(),
  chihaTurret: chihaTurret(),
  tankette: tankette(),
  tanketteTurret: tanketteTurret(),
  type94: type94(),
  type38: type38(),
  type94Gun: type94Gun(),
  ...walkers("japanese", "round"),
  ki43: ki43(),
  buffalo: buffalo(),
};
export const JAPAN_MOUNTS: Record<string, Mount> = {
  hago: { x: 0.12, y: 1.6, muzzle: 1.55, rise: 0.28 },
  chiha: { x: 0.18, y: 1.53, muzzle: 1.5, rise: 0.28 },
  tankette: { x: -0.5, y: 1.17, muzzle: 0.86, rise: 0.23 },
  type38: { x: 0, y: 1.06, muzzle: 1.7, rise: 0.52 },
  type94Gun: { x: 0, y: 0, muzzle: 1.4, rise: 0.66 },
};
