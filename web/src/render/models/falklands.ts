// The Falklands in 1982. Real sizes, after Wikipedia: Sea Harrier FRS.1 14.5 m long with a span of 7.6, A-4 Skyhawk 12.2 and 8.4,
// Dagger 15.65 and 8.2, Pucará 14.25 and 14.5; Sea King 17 m without its rotors, which are 18.9 across, Wessex 14.7 and 17.1,
// Chinook 15.5 and twice 18.3; Scorpion 4.8 x 2.35 x 2.1, Panhard AML 3.8 without its gun x 1.97 x 2.07, Bv 202 6.2 x 1.76 x 2.2.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, both, circle } from "./kit.ts";
import { walkers } from "./men.ts";
import { type Badge, onSides, onWings, panel } from "./planes.ts";
import type { Mount } from "./tanks.ts";
import { axle, tilt } from "./wheels.ts";

type Edge = Parameters<typeof panel>[1];
type Spot = [x: number, y: number];
const [SEA, UNDER, OLIVE, SAND, EARTH, WHITE] = [
  "#4b5560",
  "#8b979d",
  "#5a6444",
  "#b09a6e",
  "#6a5a3e",
  "#dfe3e2",
];
const [SKY, SUN] = ["#7fb2d9", "#d8b04a"];

const disc = (r: number, x: number, y: number): Spot[] =>
  Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
/** Blue with a red middle: British aircraft in this war had the white painted out. */
const roundel = (r: number, x: number, y: number): Badge => [
  [disc(r, x, y), "#2c3d5e"],
  [disc(r * 0.45, x, y), "#93302a"],
];
/** Light blue, white and light blue. */
const cockade = (r: number, x: number, y: number): Badge => [
  [disc(r, x, y), SKY],
  [disc(r * 0.66, x, y), "#eef2f3"],
  [disc(r * 0.32, x, y), SKY],
];
const patch = (x: number, z: number, long: number, wide: number, coat: string): Badge => [
  [
    [
      [x + long, z - wide * 0.2],
      [x + long * 0.5, z + wide],
      [x - long * 0.6, z + wide * 0.8],
      [x - long, z - wide * 0.4],
      [x, z - wide],
    ],
    coat,
  ],
];
function fin(k: Kit, outline: Spot[], coat: string | number, z = 0, thick = 0.08) {
  k.side(outline, z - thick / 2, z + thick / 2, coat);
}
/** The blue and white stripes on the rudders of Argentine aircraft, with the sun between them. */
function stripes(k: Kit, x: number, y: number, long: number, high: number, z = 0.06) {
  [SKY, "#eef2f3", SKY].forEach((coat, i) => {
    const y1 = y + high * (1 - i);
    onSides(
      k,
      [
        [
          [
            [x, y1],
            [x + long, y1],
            [x + long, y1 + high],
            [x, y1 + high],
          ],
          coat,
        ],
      ],
      z,
    );
  });
  onSides(k, [[disc(high * 0.36, x + long / 2, y + high / 2), SUN]], z + 0.012);
}

/** The jump jet of the Navy, dark grey all over: great round intakes, four nozzles, and a small high wing that hangs down. */
function harrier() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.2, 0.0, 0.05, 0.05],
      [6.3, 0.05, 0.4, 0.36],
      [4.6, 0.12, 0.7, 0.56],
      [2.8, 0.1, 0.86, 0.72],
      [-1.0, 0.1, 0.84, 0.76],
      [-4.0, 0.3, 0.52, 0.42],
      [-7.2, 0.46, 0.14, 0.12],
    ],
    11,
    SEA,
  );
  k.hull(
    [
      [5.5, 0.6, 0.32],
      [4.6, 1.3, 0.3],
      [3.5, 1.36, 0.3],
      [2.7, 0.9, 0.3],
    ],
    GLASS,
  );
  for (const s of both) {
    k.rod([3.1, 0.05, s * 0.78], [0.2, 0.02, s * 0.82], 0.64, 0.5, 10, SEA, true);
    k.rod([3.11, 0.05, s * 0.8], [3.14, 0.05, s * 0.8], 0.5, 0.5, 10, "#1d1f20");
    for (const x of [1.4, -0.9]) {
      k.rod([x, -0.18, s * 1.0], [x - 0.75, -0.42, s * 1.2], 0.3, 0.26, 7, "#3a3c3b", true);
    }
    // Drop tanks inside, and a Sidewinder on a rail at the outer pylon.
    k.tube(
      [
        [1.6, -0.55, 0.04, 0.04],
        [0.6, -0.55, 0.27, 0.27],
        [-1.6, -0.55, 0.25, 0.25],
        [-2.5, -0.55, 0.05, 0.05],
      ],
      7,
      SEA,
      s * 1.75,
    );
    k.rod([0.7, -0.4, s * 2.7], [-2.1, -0.4, s * 2.7], 0.075, 0.065, 5, WHITE, true);
    k.box(0.3, 0.4, 0.03, -1.9, -0.4, s * 2.7, "#c9cdca").box(0.22, 0.3, 0.03, 0.4, -0.4, s * 2.7, "#c9cdca");
  }
  const [a, b]: Edge[] = [
    [1.4, -2.4, 0.86, 0.4, 0.34],
    [-1.9, -3.2, 0.24, 3.8, 0.12],
  ];
  panel(k, a, b, SEA);
  onWings(k, a, b, roundel(0.42, -1.75, 2.6), both);
  panel(k, [-5.2, -6.6, 0.5, 0.15, 0.12], [-6.4, -7.1, 0.12, 2.1, 0.06], SEA);
  fin(
    k,
    [
      [-4.2, 0.6],
      [-6.0, 2.35],
      [-7.2, 2.4],
      [-7.0, 0.5],
    ],
    SEA,
  );
  onSides(k, roundel(0.32, 4.1, 0.05), 0.68, -0.04, 4.1);
  return k;
}

/** Small, with a delta wing and a hump behind the pilot. The navy's were grey, the air force's green and brown. */
function skyhawk() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [6.1, -0.1, 0.06, 0.06],
      [5.2, -0.04, 0.36, 0.32],
      [3.4, 0.08, 0.68, 0.52],
      [1.5, 0.15, 0.78, 0.62],
      [-1.5, 0.16, 0.76, 0.64],
      [-4.4, 0.24, 0.5, 0.46],
      [-5.6, 0.26, 0.4, 0.38],
    ],
    11,
    SAND,
  );
  k.rod([-5.6, 0.26, 0], [-5.72, 0.26, 0], 0.32, 0.3, 8, "#26241f", true);
  k.hull(
    [
      [4.3, 0.5, 0.3],
      [3.5, 1.14, 0.28],
      [2.5, 1.14, 0.28],
      [2.0, 0.8, 0.28],
    ],
    GLASS,
  );
  k.hull(
    [
      [2.2, 0.7, 0.3],
      [1.7, 1.08, 0.26],
      [-2.4, 0.98, 0.22],
      [-3.2, 0.66, 0.2],
    ],
    EARTH,
  );
  for (const s of both) {
    k.rod([2.1, 0.44, s * 0.68], [0.3, 0.36, s * 0.62], 0.36, 0.22, 8, SAND, true);
    k.rod([2.11, 0.44, s * 0.68], [2.13, 0.44, s * 0.68], 0.28, 0.28, 8, "#1f1e1b");
    k.tube(
      [
        [2.0, -0.85, 0.04, 0.04],
        [0.8, -0.85, 0.28, 0.28],
        [-1.4, -0.85, 0.28, 0.28],
        [-2.6, -0.85, 0.05, 0.05],
      ],
      7,
      UNDER,
      s * 1.75,
    );
  }
  // The bomb under its belly, which came from Britain too.
  k.tube(
    [
      [1.5, -0.95, 0.05, 0.05],
      [0.9, -0.95, 0.21, 0.21],
      [-0.6, -0.95, 0.21, 0.21],
      [-1.3, -0.95, 0.07, 0.07],
    ],
    7,
    OLIVE,
  );
  k.rod([5.2, -0.1, 0.4], [7.0, -0.1, 0.42], 0.045, 0.03, 5, "#c9cdc6");
  const [a, b]: Edge[] = [
    [2.1, -2.8, -0.42, 0.4, 0.32],
    [-1.9, -2.9, -0.2, 4.18, 0.08],
  ];
  panel(k, a, b, SAND);
  onWings(k, a, b, [...patch(-0.7, 1.5, 0.9, 0.7, EARTH), ...patch(-2.0, 2.9, 0.5, 0.5, OLIVE)]);
  onWings(k, a, b, cockade(0.36, -1.85, 3.0), [-1]);
  panel(k, [-4.2, -5.6, 0.66, 0.2, 0.1], [-5.4, -6.0, 0.72, 1.7, 0.05], SAND);
  fin(
    k,
    [
      [-3.0, 0.7],
      [-5.0, 2.95],
      [-5.9, 2.95],
      [-5.6, 0.6],
    ],
    EARTH,
  );
  stripes(k, -5.75, 1.7, 0.6, 0.3);
  onSides(k, cockade(0.3, -2.6, 0.2), 0.66, 0.05, -2.6);
  return k;
}

/** Israel's copy of the Mirage 5: a needle on a delta, with no tailplane. */
function dagger() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [7.8, 0, 0.04, 0.04],
      [6.4, 0, 0.3, 0.28],
      [4.4, 0.08, 0.56, 0.48],
      [2.4, 0.1, 0.66, 0.74],
      [-1.5, 0.1, 0.66, 0.7],
      [-5.6, 0.12, 0.56, 0.56],
    ],
    11,
    SAND,
  );
  k.rod([-5.6, 0.12, 0], [-6.3, 0.12, 0], 0.5, 0.42, 9, "#45423b", true);
  k.hull(
    [
      [5.0, 0.5, 0.28],
      [4.2, 0.98, 0.26],
      [3.2, 0.98, 0.26],
      [1.6, 0.68, 0.24],
    ],
    GLASS,
  );
  for (const s of both) {
    k.hull(
      [
        [2.9, -0.36, 0.16],
        [2.7, 0.58, 0.16],
        [-1.4, 0.5, 0.1],
        [-1.4, -0.4, 0.1],
      ],
      SAND,
      s * 0.76,
    );
    k.box(0.04, 0.72, 0.24, 2.86, 0.1, s * 0.78, "#22211d");
    k.tube(
      [
        [2.4, -0.85, 0.04, 0.04],
        [1.2, -0.85, 0.32, 0.32],
        [-1.8, -0.85, 0.32, 0.32],
        [-3.0, -0.85, 0.05, 0.05],
      ],
      7,
      UNDER,
      s * 1.7,
    );
  }
  const [a, b]: Edge[] = [
    [2.0, -4.7, -0.38, 0.45, 0.3],
    [-3.9, -4.8, -0.44, 4.1, 0.06],
  ];
  panel(k, a, b, SAND);
  onWings(k, a, b, [...patch(-1.7, 1.4, 1.2, 0.6, OLIVE), ...patch(-3.4, 2.5, 0.8, 0.5, EARTH)]);
  onWings(k, a, b, cockade(0.38, -3.7, 3.0), [-1]);
  fin(
    k,
    [
      [-1.9, 0.6],
      [-5.0, 2.95],
      [-6.3, 2.95],
      [-5.9, 0.5],
    ],
    OLIVE,
  );
  stripes(k, -6.05, 1.75, 0.65, 0.28);
  onSides(k, cockade(0.26, 3.6, 0), 0.62, -0.08, 3.6);
  // Yellow bands, so that their own gunners would know them.
  onWings(k, a, b, [
    [
      [
        [-2.3, 3.1],
        [-2.3, 3.5],
        [-4.7, 3.5],
        [-4.7, 3.1],
      ],
      "#d9b23c",
    ],
  ]);
  return k;
}

/** Built in Argentina for wars against small bands: two propellers, a straight wing, and a tail like a T. It flew from grass. */
function pucara() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [6.9, -0.1, 0.1, 0.1],
      [6.2, -0.05, 0.42, 0.34],
      [4.4, 0.1, 0.72, 0.5],
      [1.5, 0.12, 0.78, 0.54],
      [-2.5, 0.2, 0.6, 0.42],
      [-6.6, 0.42, 0.2, 0.14],
    ],
    10,
    EARTH,
  );
  k.hull(
    [
      [5.3, 0.5, 0.36],
      [4.5, 1.26, 0.32],
      [1.6, 1.36, 0.32],
      [0.6, 0.76, 0.3],
    ],
    GLASS,
  );
  k.box(0.08, 0.9, 0.7, 3.1, 0.92, 0, EARTH);
  const [a, m, b]: Edge[] = [
    [1.6, -0.9, -0.42, 0.4, 0.34],
    [1.6, -0.9, -0.38, 2.6, 0.3],
    [1.0, -0.5, 0.3, 7.2, 0.14],
  ];
  panel(k, a, m, EARTH);
  panel(k, m, b, OLIVE);
  onWings(k, m, b, patch(0.3, 4.2, 0.7, 0.9, SAND));
  onWings(k, m, b, cockade(0.4, 0.2, 5.9), [-1]);
  for (const s of both) {
    k.tube(
      [
        [3.7, -0.02, 0.2, 0.2],
        [3.2, -0.02, 0.4, 0.38],
        [0.8, 0, 0.48, 0.42],
        [-1.9, 0.05, 0.16, 0.14],
      ],
      8,
      OLIVE,
      s * 2.1,
    );
    k.rod([3.7, -0.02, s * 2.1], [4.1, -0.02, s * 2.1], 0.2, 0.05, 6, STEEL);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * Math.PI * 2 + 0.5;
      k.rod(
        [3.85, -0.02, s * 2.1],
        [3.83, -0.02 + Math.cos(t) * 1.25, s * 2.1 + Math.sin(t) * 1.25],
        0.1,
        0.06,
        4,
        RUBBER,
      );
    }
    k.rod([1.6, -0.75, s * 3.6], [-0.4, -0.75, s * 3.6], 0.2, 0.2, 7, "#6d7066", true);
  }
  fin(
    k,
    [
      [-4.6, 0.5],
      [-6.0, 3.1],
      [-7.2, 3.1],
      [-6.7, 0.4],
    ],
    EARTH,
  );
  panel(k, [-5.9, -7.1, 3.05, 0.05, 0.1], [-6.2, -7.0, 3.05, 2.3, 0.06], OLIVE);
  stripes(k, -6.95, 1.7, 0.6, 0.3);
  onSides(k, cockade(0.3, -3.4, 0.24), 0.48, 0.06, -3.4);
  return k;
}

/** The wheels of a helicopter on both sides: a strut, and a tyre. */
function legs(k: Kit, x: number, y: number, z: number, r: number, twin = false) {
  for (const s of both) {
    k.rod([x, y + 0.6, s * z * 0.75], [x, y, s * z], 0.07, 0.06, 5, STEEL);
    for (const o of twin ? [-0.14, 0.14] : [0]) k.wheel(x, y, s * z + o, r, 0.2, s, 0.3);
  }
}
/** Four tons from ship to shore, 28 times a day and more. The hull is that of a boat, and the wheels fold into floats. */
function seaking() {
  const k = new Kit(PLAIN);
  k.hull(
    [
      [6.6, 0.55, 0.5],
      [6.9, 1.2, 0.7],
      [6.3, 1.9, 0.86],
      [5.2, 2.5, 0.92],
      [-2.4, 2.5, 0.98],
      [-3.6, 2.3, 0.6],
      [-3.2, 1.2, 0.6],
      [-2.2, 0.42, 0.8],
      [5.4, 0.32, 0.8],
    ],
    OLIVE,
  );
  // The boom, the fin that leans up from it, and one tailplane on the right.
  k.tube(
    [
      [-2.2, 1.9, 0.62, 0.62],
      [-6.0, 2.1, 0.36, 0.3],
      [-8.6, 2.3, 0.26, 0.2],
    ],
    8,
    OLIVE,
  );
  fin(
    k,
    [
      [-7.6, 2.3],
      [-9.0, 4.3],
      [-9.9, 4.3],
      [-9.0, 2.1],
    ],
    OLIVE,
    0,
    0.24,
  );
  k.box(0.9, 0.07, 1.9, -9.2, 4.0, 1.0, OLIVE);
  for (let i = 0; i < 3; i++) {
    const t = i * 1.05;
    k.rod(
      [-9.4 - Math.cos(t) * 1.4, 4.1 - Math.sin(t) * 1.4, -0.32],
      [-9.4 + Math.cos(t) * 1.4, 4.1 + Math.sin(t) * 1.4, -0.32],
      0.07,
      0.07,
      4,
      RUBBER,
    );
  }
  // Two engines side by side over the cabin, and the tower of the rotor behind them.
  for (const s of both) k.rod([4.1, 2.78, s * 0.4], [1.2, 2.86, s * 0.42], 0.34, 0.4, 8, "#444c34", true);
  k.hull(
    [
      [1.8, 2.45, 0.7],
      [1.4, 3.35, 0.5],
      [-1.0, 3.35, 0.45],
      [-2.6, 2.45, 0.4],
    ],
    OLIVE,
  );
  k.rod([0.4, 3.3, 0], [0.4, 3.95, 0], 0.18, 0.16, 7, STEEL, true);
  k.hull(
    [
      [6.75, 1.45, 0.72],
      [6.25, 1.98, 0.84],
      [5.5, 2.3, 0.9],
      [5.5, 1.5, 0.94],
    ],
    GLASS,
  );
  for (const s of both) {
    for (const x of [3.6, 2.5, -0.4, -1.5]) k.box(0.42, 0.42, 0.04, x, 1.75, s * 0.965, GLASS);
    k.tube(
      [
        [2.9, 0.62, 0.05, 0.05],
        [2.4, 0.62, 0.32, 0.26],
        [0.9, 0.62, 0.32, 0.26],
        [0.4, 0.66, 0.08, 0.08],
      ],
      8,
      OLIVE,
      s * 1.75,
    );
    k.box(0.5, 0.08, 0.9, 1.7, 0.86, s * 1.3, OLIVE);
  }
  k.box(1.5, 1.5, 0.03, -0.9, 1.35, 0.99, "#2f3524");
  onSides(k, roundel(0.34, -4.4, 2.0), 0.46, 0.06, -4.4);
  return k;
}
/** Its nose hangs down like a chin with the engine in it, and the crew sit high above. The oldest of the three. */
function wessex() {
  const k = new Kit(PLAIN);
  k.hull(
    [
      [6.0, 0.7, 0.4],
      [6.2, 1.6, 0.5],
      [5.0, 2.05, 0.7],
      [4.0, 3.0, 0.7],
      [2.2, 3.1, 0.76],
      [-1.4, 2.7, 0.8],
      [-2.4, 2.4, 0.56],
      [-1.8, 0.62, 0.66],
      [4.4, 0.5, 0.76],
    ],
    OLIVE,
  );
  k.hull(
    [
      [4.95, 2.08, 0.68],
      [4.3, 2.9, 0.66],
      [2.9, 2.95, 0.7],
      [2.9, 2.2, 0.74],
    ],
    GLASS,
  );
  k.tube(
    [
      [-1.4, 1.8, 0.8, 0.62],
      [-5.0, 2.2, 0.42, 0.32],
      [-7.6, 2.5, 0.24, 0.18],
    ],
    8,
    OLIVE,
  );
  fin(
    k,
    [
      [-6.8, 2.4],
      [-8.0, 4.0],
      [-8.8, 4.0],
      [-8.2, 2.3],
    ],
    OLIVE,
    0,
    0.2,
  );
  k.box(0.7, 0.06, 2.6, -7.4, 2.75, 0, OLIVE);
  for (let i = 0; i < 2; i++) {
    const t = i * 1.57 + 0.5;
    k.rod(
      [-8.35 - Math.cos(t) * 1.3, 3.8 - Math.sin(t) * 1.3, -0.26],
      [-8.35 + Math.cos(t) * 1.3, 3.8 + Math.sin(t) * 1.3, -0.26],
      0.07,
      0.07,
      4,
      RUBBER,
    );
  }
  k.hull(
    [
      [2.3, 3.0, 0.5],
      [1.7, 3.5, 0.36],
      [0.0, 3.5, 0.34],
      [-1.4, 2.7, 0.3],
    ],
    OLIVE,
  );
  k.rod([1.0, 3.45, 0], [1.0, 3.95, 0], 0.16, 0.14, 7, STEEL, true);
  for (const s of both) {
    // Two short pipes on each side of the nose.
    k.rod([4.6, 1.3, s * 0.66], [4.2, 1.1, s * 1.0], 0.17, 0.17, 6, "#36342e", true);
    k.box(1.3, 1.25, 0.03, 1.6, 1.4, s * 0.79, "#2f3524");
    for (const x of [0.3, -0.7]) k.box(0.4, 0.4, 0.03, x, 1.8, s * 0.79, GLASS);
    k.rod([3.4, 1.0, s * 0.7], [3.1, 0.34, s * 1.5], 0.07, 0.07, 5, STEEL);
  }
  legs(k, 3.1, 0.34, 1.5, 0.34);
  k.wheel(-6.6, 1.0, 0, 0.24, 0.16, 1, 0.3).rod([-6.6, 1.0, 0], [-6.4, 2.3, 0], 0.06, 0.06, 5, STEEL);
  onSides(k, roundel(0.3, -3.6, 2.05), 0.5, 0.06, -3.6);
  return k;
}
/** A bus with a rotor at each end, which lifts ten tons. Four of them were on the way and one came through. */
function chinook() {
  const k = new Kit(PLAIN);
  const GREEN = "#566042";
  k.hull(
    [
      [7.4, 0.9, 0.8],
      [7.6, 1.6, 0.98],
      [6.9, 2.5, 1.14],
      [6.0, 2.9, 1.14],
      [-7.0, 2.9, 1.14],
      [-7.6, 2.6, 1.1],
      [-5.0, 0.6, 1.14],
      [6.6, 0.55, 1.1],
    ],
    GREEN,
  );
  k.hull(
    [
      [7.5, 1.6, 0.96],
      [6.95, 2.48, 1.04],
      [6.1, 2.7, 1.12],
      [6.1, 1.7, 1.16],
    ],
    GLASS,
  );
  // The low pylon in front and the high one behind, with an engine on each side of it.
  k.hull(
    [
      [6.4, 2.8, 0.7],
      [5.7, 3.7, 0.46],
      [4.4, 3.7, 0.42],
      [2.6, 2.85, 0.6],
    ],
    GREEN,
  );
  k.hull(
    [
      [-3.0, 2.8, 0.5],
      [-5.0, 4.9, 0.34],
      [-7.2, 5.0, 0.3],
      [-7.9, 2.7, 0.44],
    ],
    GREEN,
  );
  k.box(9.4, 0.4, 0.5, -0.4, 3.0, 0, "#434c33");
  k.rod([5.1, 3.65, 0], [5.1, 4.25, 0], 0.17, 0.15, 7, STEEL, true);
  k.rod([-6.1, 4.9, 0], [-6.1, 5.5, 0], 0.17, 0.15, 7, STEEL, true);
  for (const s of both) {
    k.rod([-4.6, 3.3, s * 1.05], [-7.4, 3.3, s * 1.05], 0.42, 0.36, 9, "#3c4230", true);
    k.rod([-4.58, 3.3, s * 1.05], [-4.54, 3.3, s * 1.05], 0.3, 0.3, 8, "#1f211a");
    // Fuel in long blisters along the floor.
    k.hull(
      [
        [4.2, 0.6, 0.1],
        [3.7, 1.35, 0.24],
        [-3.9, 1.35, 0.24],
        [-4.4, 0.6, 0.1],
      ],
      GREEN,
      s * 1.3,
    );
    for (const x of [3.9, 2.4, 0.9, -0.6, -2.1])
      k.rod([x, 2.05, s * 1.12], [x, 2.05, s * 1.17], 0.23, 0.23, 9, GLASS);
  }
  k.box(0.04, 1.6, 1.8, -6.6, 1.75, 0, "#2c3222");
  legs(k, 3.6, 0.34, 1.35, 0.34, true);
  legs(k, -4.2, 0.34, 1.4, 0.34);
  onSides(k, roundel(0.4, -1.4, 2.5), 1.16);
  return k;
}
/** Blades by themselves, because they turn. The hub is at the middle and the height is 0. */
export function rotor(count: number, r: number, wide: number) {
  const k = new Kit(PLAIN);
  k.rod([0, -0.08, 0], [0, 0.12, 0], 0.34, 0.26, 8, STEEL, true);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (u: number, v: number, y: number): [number, number, number] => [
      c * u - s * v,
      y,
      s * u + c * v,
    ];
    // They bend up a little under the load.
    const [p, q, m, n] = [at(0.3, -wide, 0), at(0.3, wide, 0), at(r, wide, 0.34), at(r, -wide, 0.34)];
    k.quad(p, q, m, n, "#33352f");
    k.quad(n, m, q, p, "#33352f");
    const [e, f] = [at(r * 0.95, wide, 0.33), at(r * 0.95, -wide, 0.33)];
    k.quad(f, e, at(r, wide, 0.355), at(r, -wide, 0.355), "#c9b23c");
  }
  return k;
}
/** What hangs under a helicopter: boxes of shells in a net, on a strop. */
function sling() {
  const k = new Kit(PLAIN);
  k.box(1.5, 0.7, 1.3, 0, 0.35, 0, "#5c5f45").box(1.1, 0.5, 1.0, 0.1, 0.95, 0, "#7a6d4c");
  for (const x of [-0.75, 0.75])
    for (const z of [-0.65, 0.65]) k.rod([x, 0.7, z], [0, 2.2, 0], 0.025, 0.025, 3, "#3a372e");
  k.rod([0, 2.2, 0], [0, 6, 0], 0.03, 0.03, 3, "#3a372e");
  return k;
}

/** Eight tons on tracks so wide that they pressed on the ground less than a man's boots do. */
function scorpion() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.track(
      [
        [1.95, 0.62, 0.26],
        [-1.85, 0.56, 0.24],
        [1.35, 0.3, 0.27],
        [-1.4, 0.3, 0.27],
        [0, 0.86, 0.05],
      ],
      s * 0.92,
      0.44,
      26,
    );
    for (let i = 0; i < 5; i++) k.wheel(1.35 - i * 0.69, 0.3, s * 0.92, 0.27, 0.32, s, 0.26);
    k.wheel(1.95, 0.62, s * 0.92, 0.23, 0.28, s, 0.12).wheel(-1.85, 0.56, s * 0.92, 0.22, 0.28, s, 0.12);
  }
  k.hull([
    [2.3, 0.72, 0.68],
    [2.0, 0.42, 0.68],
    [-1.95, 0.42, 0.68],
    [-2.2, 0.74, 0.68],
    [-2.2, 1.26, 0.68],
    [0.95, 1.26, 0.68],
  ]);
  for (const s of both) k.box(3.9, 0.3, 0.46, -0.18, 1.1, s * 0.9, 0.96);
  k.box(0.9, 0.05, 0.6, 1.2, 1.12, 0.35, 0.8).box(0.5, 0.3, 1.5, -2.35, 0.98, 0, "#5a5d45");
  for (const s of both) k.rod([2.1, 0.92, s * 0.7], [2.2, 0.92, s * 0.7], 0.1, 0.11, 7, "#d8d2b8", true);
  return k;
}
function scorpionTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    [
      [0.95, 0.4],
      [0.6, 0.78],
      [-0.85, 0.8],
      [-1.05, 0.5],
      [-1.05, -0.5],
      [-0.85, -0.8],
      [0.6, -0.78],
      [0.95, -0.4],
    ],
    [
      [0, 1],
      [0.62, 0.86],
    ],
  );
  k.rod([-0.2, 0.62, 0.36], [-0.2, 0.74, 0.36], 0.26, 0.24, 8, 0.86).box(
    0.3,
    0.16,
    0.24,
    0.3,
    0.7,
    -0.3,
    0.8,
  );
  for (const s of both) k.box(0.2, 0.18, 0.24, 0.5, 0.5, s * 0.84, STEEL);
  k.rod([-0.8, 0.62, -0.5], [-0.95, 2.1, -0.5], 0.015, 0.01, 3, STEEL);
  k.slides = true;
  k.rod([0.8, 0.32, 0], [1.3, 0.33, 0], 0.13, 0.1, 8, 0.85).rod(
    [1.3, 0.33, 0],
    [2.3, 0.35, 0],
    0.06,
    0.055,
    7,
    0.7,
  );
  return k;
}
/** Four wheels and a gun of 90 mm. On the peat it could not leave the streets of Stanley. */
function aml() {
  const k = new Kit(PLAIN);
  axle(k, 1.25, 0.5, 0.76);
  axle(k, -1.25, 0.5, 0.76);
  k.hull([
    [2.0, 0.7, 0.42],
    [1.75, 0.48, 0.5],
    [-1.7, 0.48, 0.5],
    [-1.9, 0.8, 0.52],
    [-1.6, 1.36, 0.5],
    [0.9, 1.4, 0.56],
    [1.55, 1.16, 0.5],
  ]);
  for (const s of both) {
    k.box(1.1, 0.7, 0.3, 0, 0.94, s * 0.66, 0.94);
    for (const x of [1.25, -1.25]) k.box(1.15, 0.06, 0.34, x, 1.08, s * 0.76, 0.9);
    k.rod([1.7, 0.98, s * 0.44], [1.82, 0.96, s * 0.44], 0.09, 0.1, 7, "#d8d2b8", true);
  }
  k.box(0.05, 0.1, 0.5, 1.28, 1.3, 0, GLASS);
  return k;
}
function amlTurret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.66, 9, 0.5), [
    [0, 1],
    [0.36, 0.96],
    [0.62, 0.66],
  ]);
  k.box(0.5, 0.24, 0.62, -0.62, 0.22, 0, 0.9).rod(
    [-0.1, 0.6, 0.24],
    [-0.1, 0.7, 0.24],
    0.2,
    0.18,
    7,
    0.82,
    true,
  );
  for (const s of both)
    for (const z of [0.52, 0.66]) k.rod([-0.05, 0.3, s * z], [0.3, 0.42, s * z], 0.05, 0.05, 5, STEEL);
  k.slides = true;
  k.rod([0.5, 0.3, 0], [0.95, 0.31, 0], 0.14, 0.1, 8, 0.85).rod(
    [0.95, 0.31, 0],
    [2.6, 0.34, 0],
    0.065,
    0.06,
    7,
    0.72,
  );
  k.rod([2.6, 0.34, 0], [2.85, 0.35, 0], 0.095, 0.095, 7, 0.65, true);
  return k;
}
/** The Swedish snow tractor, two cars on wide belts: the only thing with an engine that could cross the peat with a load. */
function bv202() {
  const k = new Kit(PLAIN);
  for (const [x, long] of [
    [1.75, 1.05],
    [-1.55, 1.2],
  ]) {
    for (const s of both) {
      k.track(
        [
          [x + long, 0.5, 0.2],
          [x - long, 0.44, 0.2],
          [x + long * 0.6, 0.26, 0.24],
          [x - long * 0.6, 0.26, 0.24],
        ],
        s * 0.56,
        0.56,
        18,
      );
      for (const o of [-0.6, -0.2, 0.2, 0.6]) k.wheel(x + o * long, 0.27, s * 0.56, 0.22, 0.4, s, 0.3);
    }
    k.box(long * 1.9, 0.26, 1.7, x, 0.78, 0, 0.92);
  }
  k.hull([
    [2.95, 0.86, 0.66],
    [2.9, 1.3, 0.62],
    [2.1, 1.42, 0.74],
    [1.75, 2.1, 0.7],
    [0.85, 2.1, 0.7],
    [0.8, 0.86, 0.76],
  ]);
  k.hull(
    [
      [2.12, 1.46, 0.7],
      [1.85, 2.0, 0.68],
      [1.76, 2.0, 0.68],
      [2.02, 1.46, 0.7],
    ],
    GLASS,
  );
  for (const s of both) k.box(0.7, 0.42, 0.03, 1.4, 1.74, s * 0.74, GLASS);
  k.rod([0.75, 0.75, 0], [-0.35, 0.75, 0], 0.08, 0.08, 5, STEEL);
  tilt(k, -2.7, -0.45, 0.92, 2.15, 0.82, "#5f6546", "#4c5239");
  return k;
}
/** The Royal Artillery's light gun, on a bow that swings right round behind it. It flew under a Sea King in one lift. */
function lightgun() {
  const k = new Kit(PLAIN);
  for (const s of both) k.wheel(0, 0.42, s * 0.72, 0.42, 0.2, s, 0.32);
  k.rod([0, 0.42, -0.72], [0, 0.42, 0.72], 0.07, 0.07, 6, 0.8);
  const bow = (s: number, t: number): [number, number, number] => [
    -0.1 - t * 3.0,
    0.36 - t * 0.2,
    s * (0.56 * Math.sin(Math.min(t * 3.4, 1.57)) + 0.02),
  ];
  for (const s of both) {
    const line = [0, 0.18, 0.42, 0.72].map((t) => bow(s, t));
    line.push([-2.75, 0.14, s * 0.12]);
    for (let i = 1; i < line.length; i++) k.rod(line[i - 1], line[i], 0.06, 0.06, 5, 0.86);
  }
  k.box(0.34, 0.1, 0.5, -2.85, 0.12, 0, 0.74);
  for (const s of both)
    k.side(
      [
        [-0.35, 0.5],
        [0.2, 0.5],
        [0.05, 1.02],
        [-0.3, 1.02],
      ],
      s * 0.2 - 0.04,
      s * 0.2 + 0.04,
      0.9,
    );
  k.slides = true;
  k.box(0.42, 0.24, 0.26, -0.5, 0.96, 0, STEEL).rod([-0.3, 0.84, 0], [1.1, 0.98, 0], 0.07, 0.06, 6, 0.8);
  k.rod([-0.3, 1.0, 0], [2.5, 1.32, 0], 0.085, 0.065, 8, 0.88).rod(
    [2.5, 1.32, 0],
    [2.86, 1.36, 0],
    0.11,
    0.11,
    7,
    0.7,
    true,
  );
  return k;
}
/** Italy's howitzer for mountain troops, which comes apart in twelve pieces. Both armies had fired it in training. */
function mod56() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    k.wheel(0.1, 0.44, s * 0.62, 0.44, 0.18, s, 0.34);
    k.rod([0, 0.44, s * 0.3], [-1.5, 0.3, s * 0.5], 0.07, 0.06, 5, 0.86).rod(
      [-1.5, 0.3, s * 0.5],
      [-2.5, 0.08, s * 0.78],
      0.06,
      0.06,
      5,
      0.84,
    );
    k.box(0.2, 0.26, 0.1, -2.55, 0.12, s * 0.8, 0.72);
    k.quad([0.36, 0.42, 0], [0.36, 0.42, s * 0.62], [0.16, 1.26, s * 0.58], [0.16, 1.26, 0]);
    k.quad([0.36, 0.42, 0], [0.16, 1.26, 0], [0.16, 1.26, s * 0.58], [0.36, 0.42, s * 0.62], 0.76);
  }
  k.slides = true;
  k.box(0.36, 0.26, 0.28, -0.6, 0.78, 0, STEEL).rod([-0.4, 0.66, 0], [0.7, 0.76, 0], 0.08, 0.07, 6, 0.8);
  k.rod([-0.4, 0.8, 0], [0.92, 0.94, 0], 0.09, 0.075, 8, 0.86).rod(
    [0.92, 0.94, 0],
    [1.14, 0.965, 0],
    0.11,
    0.11,
    7,
    0.66,
    true,
  );
  return k;
}

/** An Argentine recoilless gun: a long tube on two wheels, open at the back, which only leaked its blast forward a little. */
function recoilless() {
  const k = new Kit(PLAIN);
  for (const s of both) k.wheel(0, 0.36, s * 0.5, 0.36, 0.14, s, 0.32);
  k.rod([0, 0.36, -0.5], [0, 0.36, 0.5], 0.05, 0.05, 6, 0.8);
  k.rod([0.1, 0.36, 0], [0.95, 0.06, 0], 0.05, 0.05, 5, 0.84);
  k.box(0.22, 0.4, 0.2, 0, 0.62, 0, 0.86);
  k.slides = true;
  k.rod([-1.15, 0.86, 0], [2.0, 0.9, 0], 0.07, 0.07, 8, 0.88);
  k.rod([-0.62, 0.865, 0], [-0.1, 0.87, 0], 0.12, 0.12, 8, 0.8, true).rod(
    [-1.4, 0.86, 0],
    [-1.15, 0.86, 0],
    0.14,
    0.08,
    8,
    0.74,
    true,
  );
  k.rod([0.05, 1.02, 0], [0.75, 1.03, 0], 0.035, 0.035, 5, STEEL);
  return k;
}
/** The Milan of the British: a guided missile in its tube on three low legs. They used it against bunkers. */
function milan() {
  const k = new Kit(PLAIN);
  for (const a of [0, 2.2, 4.08])
    k.rod([0, 0.4, 0], [Math.cos(a) * 0.62, 0.04, Math.sin(a) * 0.62], 0.035, 0.03, 5, STEEL);
  k.box(0.34, 0.3, 0.26, 0, 0.52, 0, 0.8).box(0.2, 0.22, 0.16, 0.05, 0.74, 0.16, STEEL);
  k.slides = true;
  k.rod([-0.62, 0.82, 0], [0.72, 0.84, 0], 0.085, 0.085, 9, "#5b6143", true).rod(
    [0.7, 0.84, 0],
    [0.76, 0.84, 0],
    0.11,
    0.11,
    9,
    "#35382b",
    true,
  );
  return k;
}

export const FALKLANDS = {
  harrier: harrier(),
  skyhawk: skyhawk(),
  dagger: dagger(),
  pucara: pucara(),
  seaking: seaking(),
  wessex: wessex(),
  chinook: chinook(),
  rotor5: rotor(5, 9.4, 0.2),
  rotor4: rotor(4, 8.5, 0.2),
  rotor3: rotor(3, 9.1, 0.3),
  sling: sling(),
  scorpion: scorpion(),
  scorpionTurret: scorpionTurret(),
  aml: aml(),
  amlTurret: amlTurret(),
  bv202: bv202(),
  lightgun: lightgun(),
  mod56: mod56(),
  recoilless: recoilless(),
  milan: milan(),
  ...walkers("marine", "beret"),
  ...walkers("soldado", "m1"),
};
export const FALKLANDS_MOUNTS: Record<string, Mount> = {
  scorpion: { x: -0.35, y: 1.26, muzzle: 2.3, rise: 0.35 },
  aml: { x: -0.1, y: 1.4, muzzle: 2.85, rise: 0.35 },
  lightgun: { x: 0, y: 0, muzzle: 2.86, rise: 1.36 },
  mod56: { x: 0, y: 0, muzzle: 1.14, rise: 0.96 },
  recoilless: { x: 0, y: 0, muzzle: 2.0, rise: 0.9 },
  milan: { x: 0, y: 0, muzzle: 0.76, rise: 0.84 },
};
/** Where the rotors of a helicopter sit, and which blades it has. */
export const ROTORS = {
  seaking: [["rotor5", 0.4, 3.98]],
  wessex: [["rotor4", 1.0, 3.98]],
  chinook: [
    ["rotor3", 5.1, 4.28],
    ["rotor3", -6.1, 5.54],
  ],
} as const;
