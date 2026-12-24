// What fought in the Winter War. Sizes are the real ones: T-28 7.44 x 2.87 x 2.82 m, Fokker D.XXI 8.2 m long with a span
// of 11, Tupolev SB 12.6 m and 20.3, Bristol Blenheim 13 m and 17.2 (after Wikipedia).
//
// The Finnish Air Force had a hakaristi on its wings from 1918 to 1945. It is left off here on purpose: its aircraft
// carry no mark at all. See data/errata.ts.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, WOOD, both, circle } from "./kit.ts";
import { blenheim, radial } from "./malaya.ts";
import { onSides, onWings, panel, redStar } from "./planes.ts";
import { horse } from "./soviet.ts";
import { type Mount, shelf } from "./tanks.ts";

type Edge = Parameters<typeof panel>[1];

/** Three turrets on one hull. The two small ones in front keep still. */
function t28() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 1.2;
    k.track(
      [
        [3.1, 0.82, 0.36],
        [-3.1, 0.7, 0.36],
        [2.4, 0.3, 0.2],
        [-2.5, 0.3, 0.2],
        [0, 1.02, 0.08],
      ],
      z,
      0.38,
      34,
    );
    for (let i = 0; i < 12; i++) k.wheel(2.35 - i * 0.43, 0.28, z, 0.18, 0.3, s, 0.2);
    k.wheel(3.1, 0.82, z, 0.33, 0.26, s, 0.12).wheel(-3.1, 0.7, z, 0.33, 0.26, s, 0.12);
    // Plates hide the springs.
    k.side(
      [
        [2.3, 0.42],
        [2.1, 0.86],
        [-2.4, 0.86],
        [-2.6, 0.42],
      ],
      z + (s > 0 ? 0.14 : -0.2),
      z + (s > 0 ? 0.2 : -0.14),
      0.88,
    );
  }
  k.hull([
    [3.3, 0.95, 0.96],
    [2.8, 0.45, 0.96],
    [-2.9, 0.45, 0.96],
    [-3.45, 0.95, 0.96],
    [-3.3, 1.42, 0.96],
    [1.2, 1.5, 0.96],
    [2.3, 1.34, 0.96],
  ]);
  shelf(k, -3.3, 3.2, 1.24, 0.96, 1.42);
  // The driver sits high between the two machine guns.
  k.hull([
    [2.75, 1.3, 0.34],
    [2.55, 1.86, 0.3],
    [1.5, 1.86, 0.34],
    [1.5, 1.3, 0.36],
  ]).box(0.05, 0.12, 0.34, 2.68, 1.66, 0, GLASS);
  for (const s of both) {
    k.loft(
      circle(0.4, 9),
      [
        [1.34, 1],
        [1.82, 0.94],
        [1.86, 0.5],
      ],
      0.96,
      [2.1, s * 0.72],
    );
    k.rod([2.44, 1.62, s * 0.72], [2.9, 1.62, s * 0.72], 0.04, 0.03, 5, STEEL);
  }
  // The ring of the great turret, and the fan behind.
  k.loft(
    circle(0.98, 12),
    [
      [1.44, 1],
      [1.86, 0.98],
    ],
    0.98,
    [0.35, 0],
  );
  k.rod([-2.1, 1.44, 0], [-2.1, 1.68, 0], 0.5, 0.5, 10, 0.86, true);
  k.rod([-1.1, 1.7, 0.86], [-2.4, 1.7, 0.86], 0.12, 0.12, 7, "#5b4a3c", true);
  return k;
}
function t28Turret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.86, 12), [
    [0, 1],
    [0.62, 0.95],
    [0.68, 0.8],
  ]);
  k.box(0.5, 0.42, 0.9, -0.95, 0.34, 0, 0.95);
  for (const s of both) k.box(0.42, 0.05, 0.36, -0.1, 0.7, s * 0.3, 0.86);
  // An aerial ran round it like a rail.
  for (const s of both) k.rod([0.5, 0.82, s * 0.62], [-0.9, 0.82, s * 0.62], 0.02, 0.02, 4, STEEL);
  k.rod([-0.9, 0.82, -0.62], [-0.9, 0.82, 0.62], 0.02, 0.02, 4, STEEL);
  k.box(0.28, 0.4, 0.56, 0.84, 0.34, 0, 0.9);
  k.slides = true;
  k.rod([0.95, 0.36, 0], [1.4, 0.36, 0], 0.13, 0.12, 8, 0.85).rod(
    [1.4, 0.36, 0],
    [2.0, 0.36, 0],
    0.075,
    0.07,
    7,
    0.75,
  );
  return k;
}

/** The Dutch fighter with wheels that stayed down, which did most of the fighting in the air. */
function fokker() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [3.55, 0, 0.6, 0.6],
      [3.35, 0, 0.72, 0.72],
      [2.4, 0, 0.72, 0.7],
      [1.0, 0.06, 0.68, 0.5],
      [-0.9, 0.14, 0.56, 0.38],
      [-3.0, 0.18, 0.3, 0.2],
      [-4.3, 0.22, 0.1, 0.06],
    ],
    10,
  );
  k.rod([3.55, 0, 0], [3.58, 0, 0], 0.5, 0.5, 9, RUBBER).rod([3.58, 0, 0], [4.0, 0, 0], 0.16, 0.05, 6, STEEL);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    k.rod([3.75, 0, 0], [3.73, Math.cos(a) * 1.5, Math.sin(a) * 1.5], 0.09, 0.05, 4, RUBBER);
  }
  // A long greenhouse in line with the back.
  k.hull(
    [
      [0.95, 0.66, 0.32],
      [0.55, 1.08, 0.22],
      [-0.7, 1.08, 0.22],
      [-1.5, 0.62, 0.24],
    ],
    GLASS,
  );
  for (const x of [0.2, -0.45]) k.box(0.05, 0.36, 0.5, x, 0.9, 0, 0.95);
  const [root, mid, tip]: Edge[] = [
    [1.7, -0.5, -0.46, 0.3, 0.42],
    [1.6, -0.45, -0.38, 1.6, 0.36],
    [1.05, -0.1, 0.06, 5.0, 0.12],
  ];
  panel(k, root, mid);
  panel(k, mid, tip);
  panel(k, tip, [0.75, 0.15, 0.1, 5.45, 0.05]);
  // Its legs stayed down, in trousers. In winter some flew on skis.
  for (const s of both) {
    k.side(
      [
        [1.7, -0.5],
        [1.0, -0.5],
        [0.95, -1.5],
        [1.75, -1.5],
      ],
      s * 1.35 - 0.12,
      s * 1.35 + 0.12,
      0.92,
    );
    k.rod([1.35, -1.62, s * 1.35 - 0.1], [1.35, -1.62, s * 1.35 + 0.1], 0.32, 0.32, 9, RUBBER, true);
  }
  panel(k, [-3.0, -4.1, 0.36, 0.08, 0.12], [-3.3, -4.0, 0.36, 1.7, 0.06]);
  k.side(
    [
      [-2.9, 0.4],
      [-3.6, 1.35],
      [-4.2, 1.35],
      [-4.5, 0.1],
    ],
    -0.05,
    0.05,
  );
  return k.own("#6d7565");
}

/** The fast bomber of the Red Air Force, which came over nearly every town of southern Finland. */
function sb2() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [4.3, -0.05, 0.7, 0.5],
      [2.6, 0, 0.8, 0.56],
      [0.2, 0.05, 0.76, 0.56],
      [-2.6, 0.14, 0.52, 0.38],
      [-6.6, 0.28, 0.12, 0.08],
    ],
    10,
  );
  k.tube(
    [
      [5.5, -0.16, 0.3, 0.24],
      [5.1, -0.1, 0.56, 0.42],
      [4.3, -0.05, 0.71, 0.51],
    ],
    9,
    GLASS,
  );
  k.hull(
    [
      [2.5, 0.72, 0.36],
      [2.0, 1.16, 0.26],
      [0.7, 1.12, 0.26],
      [0.2, 0.74, 0.34],
    ],
    GLASS,
  );
  k.hull(
    [
      [-1.5, 0.6, 0.32],
      [-1.8, 0.94, 0.24],
      [-2.7, 0.86, 0.22],
      [-3.0, 0.56, 0.28],
    ],
    GLASS,
  );
  const [root, mid, tip]: Edge[] = [
    [2.3, -1.3, -0.1, 0.4, 0.5],
    [2.1, -1.2, -0.08, 2.9, 0.44],
    [1.1, -0.7, 0.4, 9.4, 0.12],
  ];
  panel(k, root, mid);
  panel(k, mid, tip);
  panel(k, tip, [0.6, -0.4, 0.46, 10.1, 0.05]);
  // Flat radiators in front of the engines made them look like those of air-cooled ones.
  radial(k, 3.5, -0.12, 2.5, 0.6, 4.6, 1.6);
  onWings(k, mid, tip, redStar(1, 0.2, 6.4));
  onSides(k, redStar(0.46, -3.7, 0.16), 0.4, 0.06, -3.7);
  panel(k, [-5.0, -6.3, 0.4, 0.08, 0.16], [-5.4, -6.2, 0.4, 2.9, 0.07]);
  k.side(
    [
      [-4.8, 0.5],
      [-5.7, 1.8],
      [-6.5, 1.8],
      [-7.0, 0.2],
    ],
    -0.06,
    0.06,
  );
  return k.own("#a9b0a8");
}

/** A Finnish horse in front of a long sledge, with a man beside the load. */
function sledge() {
  const k = new Kit(PLAIN);
  horse(k, 1.75, 0, "#a9763f", 0.22);
  // The shafts are one with the runners, under a high bow of wood.
  for (const s of both) {
    k.rod([2.15, 1.1, s * 0.42], [0.1, 0.42, s * 0.42], 0.04, 0.045, 5, WOOD);
    k.rod([0.1, 0.42, s * 0.42], [-0.1, 0.1, s * 0.42], 0.05, 0.05, 5, WOOD);
    k.rod([-0.1, 0.08, s * 0.42], [-2.9, 0.08, s * 0.42], 0.05, 0.05, 5, WOOD, true);
    for (const x of [-0.6, -1.5, -2.4])
      k.rod([x, 0.08, s * 0.42], [x, 0.36, s * 0.42], 0.035, 0.035, 4, WOOD);
  }
  for (let i = 0; i < 6; i++) {
    const at = (n: number): [number, number, number] => {
      const a = (n / 6) * Math.PI;
      return [2.12, 1.16 + Math.sin(a) * 0.86, Math.cos(a) * 0.42];
    };
    k.rod(at(i), at(i + 1), 0.04, 0.04, 5, WOOD);
  }
  k.box(2.7, 0.07, 1.0, -1.55, 0.38, 0, "#8a6f4c");
  // Sacks and boxes under a white sheet.
  k.hull(
    [
      [-0.35, 0.42, 0.46],
      [-0.55, 0.94, 0.34],
      [-1.7, 1.02, 0.36],
      [-2.7, 0.88, 0.32],
      [-2.85, 0.42, 0.46],
    ],
    "#dfe2dd",
  );
  for (const x of [-0.95, -2.1]) k.box(0.05, 0.66, 0.96, x, 0.7, 0, "#6b5a42");
  return k;
}

export const FINLAND = {
  t28: t28(),
  t28Turret: t28Turret(),
  fokker: fokker(),
  blenheimBare: blenheim(false),
  sb2: sb2(),
  sledge: sledge(),
};
export const FINLAND_MOUNTS: Record<string, Mount> = {
  t28: { x: 0.35, y: 1.86, muzzle: 2.0, rise: 0.36 },
};
