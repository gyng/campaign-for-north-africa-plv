// What fought for Monte Cassino and nowhere else in the game. Real sizes: the 15 cm Nebelwerfer 41 had six tubes 1.3 m long on the
// carriage of the 3.7 cm Pak 36, and the B-17G was 22.7 m long with a span of 31.6. The men in turbans are the Moroccan
// Goums, who wore a turban of brown wool and a striped cloak.
import { BLOTCH, GLASS, Kit, PLAIN, RUBBER, STEEL, both } from "./kit.ts";
import { walkers } from "./men.ts";
import { panel } from "./planes.ts";
import type { Mount } from "./tanks.ts";

type Edge = Parameters<typeof panel>[1];

function nebelwerfer() {
  const k = new Kit(BLOTCH);
  for (const s of both) k.wheel(0, 0.42, s * 0.72, 0.42, 0.18, s, 0.1);
  k.box(0.3, 0.16, 1.3, 0, 0.36, 0, 0.8);
  // Two legs behind, and a foot in front that takes the weight when it fires.
  for (const s of both) k.rod([-0.1, 0.46, s * 0.2], [-1.75, 0.08, s * 0.62], 0.06, 0.045, 6, 0.85);
  k.rod([0.2, 0.5, 0], [0.75, 0.05, 0], 0.045, 0.05, 6, 0.8);
  k.box(0.5, 0.5, 0.3, -0.05, 0.5, 0, 0.78);
  // Six tubes in a ring, pointing up.
  const [long, up] = [1.3, 0.5];
  const [cos, sin] = [Math.cos(up), Math.sin(up)];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const [y, z] = [Math.cos(a) * 0.17, Math.sin(a) * 0.17];
    const at = (t: number): [number, number, number] => [t * cos - y * sin, 1.12 + t * sin + y * cos, z];
    k.rod(at(-0.55), at(long - 0.55), 0.082, 0.082, 8, 0.95, true);
  }
  k.rod([-0.12, 1.06, 0], [0.12, 1.19, 0], 0.27, 0.27, 10, 0.75);
  return k;
}

/** Star and bars on olive paint have no room here: seen from above it is a dark cross with four engines. */
function b17() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [9.6, -0.1, 0.35, 0.35],
      [8.9, 0, 0.95, 0.9],
      [6.0, 0.1, 1.15, 1.05],
      [0.0, 0.1, 1.15, 1.05],
      [-6.0, 0.35, 0.75, 0.6],
      [-12.6, 0.7, 0.3, 0.22],
    ],
    10,
    0.95,
  );
  k.tube(
    [
      [9.66, -0.1, 0.34, 0.34],
      [9.0, 0, 0.92, 0.87],
    ],
    10,
    GLASS,
  );
  k.box(1.7, 0.5, 1.1, 5.6, 1.0, 0, GLASS);
  // The low wing, broad at the root.
  const [a, b]: [Edge, Edge] = [
    [4.4, -1.3, -0.45, 0.9, 0.8],
    [2.1, -0.5, 0.75, 15.8, 0.2],
  ];
  panel(k, a, b, 0.92);
  for (const [z, x, y] of [
    [3.5, 5.5, -0.15],
    [7.1, 5.0, 0.12],
  ])
    for (const s of both) {
      k.tube(
        [
          [x, y, 0.66, 0.66],
          [x - 0.9, y, 0.72, 0.72],
          [x - 3.4, y, 0.3, 0.3],
        ],
        8,
        0.85,
        s * z,
      );
      k.rod([x + 0.02, y, s * z], [x + 0.05, y, s * z], 0.48, 0.48, 8, RUBBER);
      for (let i = 0; i < 3; i++) {
        const t = (i / 3) * Math.PI * 2 + 0.3;
        k.rod(
          [x + 0.3, y, s * z],
          [x + 0.28, y + Math.cos(t) * 1.75, s * z + Math.sin(t) * 1.75],
          0.13,
          0.06,
          4,
          RUBBER,
        );
      }
    }
  panel(k, [-9.3, -12.2, 0.7, 0.2, 0.24], [-10.4, -12.2, 0.7, 6.5, 0.1], 0.92);
  // The big fin that begins half way along the back.
  k.side(
    [
      [-3.6, 0.9],
      [-8.2, 1.7],
      [-10.6, 4.6],
      [-12.0, 4.6],
      [-12.6, 0.8],
    ],
    -0.09,
    0.09,
    0.92,
  );
  // Turrets above and below.
  k.ball(3.9, 1.2, 0, 0.55, STEEL, 0.6).ball(-1.6, -0.95, 0, 0.55, STEEL, 0.9);
  return k;
}

export const CASSINO = { nebelwerfer: nebelwerfer(), b17: b17(), ...walkers("goum", "turban") };
export const CASSINO_MOUNTS: Record<string, Mount> = { nebelwerfer: { x: 0, y: 0, muzzle: 0.75, rise: 1.5 } };
