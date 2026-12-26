// Soldiers: walking, kneeling to fire, and a machine-gun team. The helmet tells the armies apart.
import { Kit, PLAIN, STEEL, WOOD, circle } from "./kit.ts";
import { horse } from "./soviet.ts";

/** `cap` is the peaked cap of the Chinese army, `round` the Japanese helmet of 1932, `dome` that of
 * the paratroops, `pot` the Soviet one of 1940, `slouch` the felt hat of Gurkhas and Chindits, and `fur` the padded cap
 * of the Chinese with its flaps down. `pith` is the sun helmet of North Vietnam, `bush` the soft hat with a brim of the men
 * from the South who fought beside it, and `m1` the American helmet in its cloth cover.
 * `hood` is that of a white snow smock, and `point` the cloth cap of the Red Army with its
 * spike, which most of its men still wore in the winter of 1939. `beret` is the green one of the Royal Marines, and `turban` that of the
 * Moroccan Goums. `cover` is the American helmet under the spotted cloth of the Marines. `berg` is the cap of the German mountain troops, and
 * `pakol` the round woollen hat of the Hindu Kush with its rolled rim, worn with a long shirt. */
type Helmet =
  | "steel"
  | "bowl"
  | "round"
  | "dome"
  | "cap"
  | "pot"
  | "slouch"
  | "fur"
  | "pith"
  | "bush"
  | "m1"
  | "hood"
  | "point"
  | "beret"
  | "turban"
  | "berg"
  | "pakol"
  | "cover";
const SKIN = "#b98563";
const BOOT = "#3a2f26";
const WEB = "#a89a74";

/** Head and helmet, with the chin at `y`. */
function head(k: Kit, x: number, y: number, z: number, helmet: Helmet) {
  k.ball(x, y + 0.11, z, 0.1, SKIN, 1.15);
  if (helmet === "bowl") {
    // The flat British soup plate.
    k.loft(
      circle(0.2, 9),
      [
        [y + 0.17, 1],
        [y + 0.21, 0.74],
        [y + 0.29, 0.5],
        [y + 0.31, 0.2],
      ],
      0.85,
      [x, z],
    );
  } else if (helmet === "round") {
    // A plain dome, a little wider at the rim, and a cloth down the neck.
    k.loft(
      circle(0.15, 9),
      [
        [y + 0.14, 1.12],
        [y + 0.18, 1.02],
        [y + 0.28, 0.76],
        [y + 0.32, 0.3],
      ],
      0.72,
      [x, z],
    );
    k.box(0.03, 0.05, 0.05, x + 0.14, y + 0.22, z, "#c9a23c");
    k.box(0.05, 0.16, 0.22, x - 0.14, y + 0.06, z, 0.9);
  } else if (helmet === "pith") {
    // Pressed paper under green cloth: a steep crown over a brim that slopes down all round, longest at the back.
    k.loft(
      circle(0.21, 10),
      [
        [y + 0.15, 1.02, -0.02],
        [y + 0.2, 0.72, -0.01],
        [y + 0.29, 0.6],
        [y + 0.35, 0.3],
      ],
      0.82,
      [x, z],
    );
  } else if (helmet === "bush") {
    k.loft(
      circle(0.2, 9),
      [
        [y + 0.17, 1],
        [y + 0.19, 0.62],
        [y + 0.27, 0.58],
        [y + 0.29, 0.34],
      ],
      0.78,
      [x, z],
    );
  } else if (helmet === "dome" || helmet === "m1") {
    // The American helmet, and the rimless one of the British paratroops, as one dome.
    k.loft(
      circle(0.16, 9),
      [
        [y + 0.13, 1.06],
        [y + 0.22, 1],
        [y + 0.31, 0.72],
        [y + 0.35, 0.3],
      ],
      0.78,
      [x, z],
    );
  } else if (helmet === "cover") {
    // The same helmet, in green cloth with brown spots.
    k.loft(
      circle(0.162, 9),
      [
        [y + 0.13, 1.06],
        [y + 0.22, 1],
        [y + 0.31, 0.72],
        [y + 0.35, 0.3],
      ],
      "#7d8155",
      [x, z],
    );
    for (const [a, up, r] of [
      [0.3, 0.2, 0.15],
      [1.7, 0.24, 0.135],
      [2.9, 0.18, 0.15],
      [4.2, 0.25, 0.13],
      [5.4, 0.19, 0.15],
    ])
      k.ball(x + Math.cos(a) * r, y + up, z + Math.sin(a) * r, 0.05, a > 3 ? "#5a4a30" : "#4c5a35", 0.7);
  } else if (helmet === "turban") {
    // Wool wound round the head in a thick ring, with an end that hangs down.
    k.loft(
      circle(0.15, 9),
      [
        [y + 0.14, 0.9],
        [y + 0.18, 1.12],
        [y + 0.25, 1.06],
        [y + 0.29, 0.5],
      ],
      "#6f5a40",
      [x, z],
    );
    k.box(0.04, 0.2, 0.08, x - 0.13, y + 0.02, z, "#6f5a40");
  } else if (helmet === "pakol") {
    k.loft(
      circle(0.13, 10),
      [
        [y + 0.15, 1],
        [y + 0.175, 1.24],
        [y + 0.215, 1.22],
        [y + 0.235, 0.98],
        [y + 0.25, 0.5],
      ],
      "#7a6247",
      [x, z],
    );
    k.box(0.07, 0.09, 0.13, x + 0.075, y + 0.02, z, "#2c241d");
  } else if (helmet === "berg") {
    // Low and soft, with a short peak.
    k.loft(
      circle(0.125, 8),
      [
        [y + 0.15, 1.02],
        [y + 0.23, 1.04, -0.01],
        [y + 0.27, 0.7, -0.02],
      ],
      0.7,
      [x, z],
    );
    k.box(0.09, 0.02, 0.17, x + 0.15, y + 0.16, z, 0.55);
  } else if (helmet === "cap") {
    // Soft and high, with a short peak and two buttons over it.
    k.loft(
      circle(0.12, 8),
      [
        [y + 0.15, 1.02],
        [y + 0.24, 1.06, -0.01],
        [y + 0.27, 0.8, -0.02],
      ],
      0.82,
      [x, z],
    );
    k.box(0.1, 0.02, 0.18, x + 0.15, y + 0.16, z, 0.62).box(
      0.02,
      0.05,
      0.05,
      x + 0.125,
      y + 0.21,
      z,
      "#e8e6da",
    );
  } else if (helmet === "pot") {
    // The round Soviet helmet of 1940.
    k.loft(
      circle(0.155, 9),
      [
        [y + 0.12, 1.14],
        [y + 0.17, 1.02],
        [y + 0.27, 0.84],
        [y + 0.33, 0.4],
      ],
      0.75,
      [x, z],
    );
  } else if (helmet === "fur") {
    k.loft(
      circle(0.135, 9),
      [
        [y + 0.12, 1.1],
        [y + 0.22, 1.12],
        [y + 0.3, 0.7],
      ],
      0.9,
      [x, z],
    );
    for (const s of [-1, 1]) k.box(0.12, 0.2, 0.04, x - 0.01, y + 0.06, z + s * 0.12, "#6d5a43");
    k.box(0.05, 0.09, 0.2, x + 0.13, y + 0.23, z, "#6d5a43");
  } else if (helmet === "hood") {
    k.loft(
      circle(0.15, 9),
      [
        [y - 0.04, 1.2, -0.03],
        [y + 0.1, 1.06, -0.03],
        [y + 0.22, 1, -0.02],
        [y + 0.29, 0.66, -0.03],
        [y + 0.31, 0.2, -0.03],
      ],
      1.04,
      [x, z],
    );
    k.box(0.05, 0.13, 0.16, x + 0.115, y + 0.11, z, SKIN);
  } else if (helmet === "point") {
    k.loft(
      circle(0.13, 9),
      [
        [y + 0.05, 1.08, -0.02],
        [y + 0.16, 1.1, -0.01],
        [y + 0.25, 0.8, -0.01],
        [y + 0.32, 0.26, -0.01],
        [y + 0.4, 0.08, -0.01],
      ],
      0.86,
      [x, z],
    );
    k.box(0.05, 0.08, 0.16, x + 0.125, y + 0.12, z, SKIN).box(
      0.03,
      0.06,
      0.06,
      x + 0.125,
      y + 0.2,
      z,
      "#a8342a",
    );
  } else if (helmet === "beret") {
    // Pulled down to the right, with a badge over the left eye.
    k.loft(
      circle(0.125, 9),
      [
        [y + 0.15, 1],
        [y + 0.19, 1.24, -0.01],
        [y + 0.24, 0.9, -0.02],
      ],
      "#33513b",
      [x, z],
    );
    k.box(0.12, 0.04, 0.1, x, y + 0.19, z + 0.13, "#33513b").box(
      0.03,
      0.05,
      0.04,
      x + 0.12,
      y + 0.2,
      z - 0.06,
      "#c9b26a",
    );
  } else if (helmet === "slouch") {
    // A wide brim, turned up on the left, and a dent along the crown.
    k.loft(
      circle(0.23, 9),
      [
        [y + 0.19, 1],
        [y + 0.21, 0.6],
        [y + 0.31, 0.52],
        [y + 0.34, 0.3],
      ],
      "#8b7a55",
      [x, z],
    );
    k.box(0.24, 0.12, 0.03, x, y + 0.25, z - 0.16, "#7b6b49");
  } else {
    // Deep at the neck and ears.
    k.loft(
      circle(0.155, 9),
      [
        [y + 0.1, 1.12, -0.03],
        [y + 0.18, 1, -0.01],
        [y + 0.28, 0.8],
        [y + 0.33, 0.35],
      ],
      0.7,
      [x, z],
    );
  }
}
/** The long shirt over wide trousers, and a blanket on one shoulder. */
function kameez(k: Kit, x: number, y: number, dx: number, low: number) {
  k.loft(
    circle(0.2, 7),
    [
      [y - low, 1.12, -0.02],
      [y + 0.2, 0.95, dx * 0.4],
    ],
    0.97,
    [x, 0],
  );
  k.rod([x - 0.06, y + 0.55, -0.2], [x + 0.02, y + 0.02, 0.2], 0.075, 0.06, 5, "#6d5a45");
}
/** A body from the hips up to the neck, leaning by `dx`. */
function trunk(k: Kit, x: number, y: number, z: number, dx: number, high = 0.56) {
  k.loft(
    [
      [0.12, 0.1],
      [0.12, -0.1],
      [0, -0.2],
      [-0.12, -0.1],
      [-0.12, 0.1],
      [0, 0.2],
    ],
    [
      [y, 0.85],
      [y + high * 0.75, 1.08, dx * 0.75],
      [y + high, 0.6, dx],
    ],
    1,
    [x, z],
  );
  k.loft(
    circle(0.17, 6),
    [
      [y + 0.04, 1.05, dx * 0.1],
      [y + 0.11, 1.05, dx * 0.15],
    ],
    WEB,
    [x, z],
  );
  k.box(0.14, 0.24, 0.26, x - 0.16 + dx * 0.5, y + high * 0.55, z, WEB);
}
function leg(
  k: Kit,
  hip: [number, number, number],
  knee: [number, number, number],
  foot: [number, number, number],
  bare: boolean,
) {
  k.rod(hip, knee, 0.1, 0.075, 5, bare ? 0.95 : 0.9);
  k.rod(knee, foot, 0.062, 0.05, 5, bare ? SKIN : 0.9);
  k.box(0.26, 0.1, 0.1, foot[0] + 0.05, foot[1], foot[2], BOOT);
}
function arm(
  k: Kit,
  from: [number, number, number],
  elbow: [number, number, number],
  hand: [number, number, number],
) {
  k.rod(from, elbow, 0.062, 0.052, 5, 0.95).rod(elbow, hand, 0.048, 0.042, 5, SKIN);
}

/** The greatcoat, rolled and worn over the left shoulder. */
function blanket(k: Kit, x: number, y: number, z: number) {
  const at = (i: number): [number, number, number] => {
    const a = (i / 8) * Math.PI * 2;
    return [x + Math.sin(a) * 0.19, y + 0.24 + Math.cos(a) * 0.3, z - Math.cos(a) * 0.17];
  };
  for (let i = 0; i < 8; i++) k.rod(at(i), at(i + 1), 0.06, 0.06, 5, "#7d735c");
}
function walker(helmet: Helmet, bare: boolean, roll = false) {
  const k = new Kit(PLAIN);
  if (roll) blanket(k, 0.03, 0.9, 0);
  if (helmet === "pakol") kameez(k, 0, 0.84, 0.06, 0.32);
  leg(k, [0, 0.88, 0.1], [0.2, 0.52, 0.11], [0.24, 0.06, 0.11], bare);
  leg(k, [0, 0.88, -0.1], [-0.04, 0.48, -0.11], [-0.3, 0.1, -0.11], bare);
  trunk(k, 0, 0.84, 0, 0.06);
  head(k, 0.09, 1.42, 0, helmet);
  // Rifle across the body.
  arm(k, [0.04, 1.32, 0.2], [0.06, 1.06, 0.28], [0.26, 1.02, 0.14]);
  arm(k, [0.04, 1.32, -0.2], [0.14, 1.08, -0.28], [0.32, 1.2, -0.14]);
  k.rod([0.18, 0.9, 0.3], [0.32, 1.22, -0.18], 0.035, 0.03, 4, WOOD).rod(
    [0.32, 1.22, -0.18],
    [0.4, 1.4, -0.46],
    0.02,
    0.018,
    4,
    STEEL,
  );
  return k;
}
function kneeler(helmet: Helmet, bare: boolean, roll = false) {
  const k = new Kit(PLAIN);
  if (roll) blanket(k, -0.05, 0.5, 0);
  if (helmet === "pakol") kameez(k, -0.1, 0.44, 0.1, 0.2);
  leg(k, [-0.1, 0.5, -0.1], [0.3, 0.5, -0.12], [0.3, 0.06, -0.12], bare);
  leg(k, [-0.1, 0.5, 0.1], [0.02, 0.08, 0.14], [-0.4, 0.07, 0.14], bare);
  trunk(k, -0.1, 0.44, 0, 0.1);
  head(k, 0.05, 1.0, 0.02, helmet);
  arm(k, [-0.02, 0.9, 0.2], [0.1, 0.78, 0.28], [0.22, 0.98, 0.08]);
  arm(k, [-0.02, 0.9, -0.2], [0.28, 0.76, -0.14], [0.5, 1.0, 0.04]);
  k.rod([-0.02, 0.98, 0.1], [0.6, 1.06, 0.06], 0.04, 0.03, 4, WOOD).rod(
    [0.6, 1.06, 0.06],
    [1.0, 1.1, 0.05],
    0.02,
    0.018,
    4,
    STEEL,
  );
  return k;
}
/** On skis, in a white smock, his rifle on his back and a stick in each hand. */
function skier() {
  const k = new Kit(PLAIN);
  for (const [x, z] of [
    [0.34, 0.12],
    [-0.16, -0.12],
  ]) {
    k.box(2.0, 0.035, 0.09, x, 0.03, z, "#c9a56a");
    k.rod([x + 1.0, 0.035, z], [x + 1.22, 0.14, z], 0.035, 0.02, 4, "#c9a56a");
  }
  leg(k, [0, 0.88, 0.1], [0.34, 0.54, 0.12], [0.3, 0.1, 0.12], false);
  leg(k, [0, 0.88, -0.1], [-0.06, 0.48, -0.12], [-0.34, 0.12, -0.12], false);
  trunk(k, 0, 0.84, 0, 0.16);
  // The smock hangs down over the hips.
  k.loft(
    circle(0.2, 7),
    [
      [0.66, 1.14],
      [0.98, 1, 0.02],
    ],
    1,
  );
  head(k, 0.19, 1.4, 0, "hood");
  arm(k, [0.12, 1.3, 0.2], [0.28, 1.06, 0.3], [0.52, 1.12, 0.3]);
  arm(k, [0.12, 1.3, -0.2], [-0.06, 1.06, -0.3], [0.02, 0.86, -0.32]);
  for (const [a, b] of [
    [
      [0.52, 1.18, 0.3],
      [0.3, 0.02, 0.36],
    ],
    [
      [0.04, 0.94, -0.32],
      [-0.6, 0.06, -0.38],
    ],
  ] as [[number, number, number], [number, number, number]][]) {
    k.rod(a, b, 0.016, 0.014, 4, "#c9a56a");
    k.rod([b[0], b[1] + 0.05, b[2]], [b[0], b[1] + 0.06, b[2]], 0.08, 0.08, 6, "#8a6f4c", true);
  }
  k.rod([-0.16, 0.8, 0.16], [0.02, 1.62, -0.16], 0.035, 0.02, 4, WOOD);
  return k;
}
/** A gunner lying behind the gun, and his mate kneeling with the belt. */
function team(helmet: Helmet, bare: boolean) {
  const k = new Kit(PLAIN);
  k.rod([-0.95, 0.17, 0.02], [-0.3, 0.24, 0], 0.13, 0.17, 6, 1, true);
  for (const z of [0.12, -0.14]) {
    k.rod([-0.9, 0.16, z * 0.6], [-1.3, 0.1, z * 1.3], 0.09, 0.07, 5, 0.9);
    k.rod([-1.3, 0.1, z * 1.3], [-1.72, 0.07, z * 1.6], 0.06, 0.05, 5, bare ? SKIN : 0.9);
    k.box(0.12, 0.12, 0.12, -1.78, 0.08, z * 1.6, BOOT);
  }
  head(k, -0.14, 0.26, 0, helmet);
  arm(k, [-0.34, 0.26, 0.18], [-0.12, 0.1, 0.26], [0.12, 0.3, 0.05]);
  arm(k, [-0.34, 0.26, -0.18], [-0.1, 0.1, -0.24], [0.1, 0.28, -0.04]);
  // The flat pan of a Degtyaryov lies on top.
  if (helmet === "dome") k.rod([0.28, 0.41, 0], [0.28, 0.46, 0], 0.16, 0.16, 9, "#2f302c", true);
  k.box(0.5, 0.1, 0.08, 0.2, 0.36, 0, STEEL).rod([0.4, 0.37, 0], [1.15, 0.4, 0], 0.035, 0.03, 5, STEEL);
  for (const s of [0.16, -0.16]) k.rod([0.72, 0.38, 0], [0.8, 0.03, s], 0.02, 0.02, 4, STEEL);
  // The mate.
  leg(k, [-0.5, 0.42, -0.62], [-0.16, 0.44, -0.7], [-0.14, 0.06, -0.7], bare);
  leg(k, [-0.5, 0.42, -0.42], [-0.4, 0.08, -0.4], [-0.84, 0.07, -0.4], bare);
  trunk(k, -0.5, 0.36, -0.52, 0.14, 0.5);
  head(k, -0.32, 0.86, -0.5, helmet);
  arm(k, [-0.36, 0.76, -0.34], [-0.14, 0.58, -0.3], [0.08, 0.42, -0.1]);
  k.box(0.32, 0.22, 0.14, 0.12, 0.12, -0.42, "#5c5f45");
  return k;
}
/** On a horse, with his rifle in its boot beside the saddle. */
export function mounted(helmet: Helmet) {
  const k = new Kit(PLAIN);
  horse(k, 0, 0, "#63452f", 0.22);
  k.box(0.6, 0.1, 0.62, -0.08, 1.5, 0, WEB).box(0.44, 0.1, 0.36, -0.06, 1.58, 0, "#5b3d28");
  k.box(0.2, 0.2, 0.7, -0.5, 1.5, 0, WEB);
  for (const s of [1, -1]) {
    leg(k, [-0.06, 1.62, s * 0.14], [0.2, 1.3, s * 0.34], [0.08, 0.86, s * 0.36], false);
    k.rod([0.12, 1.24, s * 0.35], [0.08, 0.9, s * 0.36], 0.07, 0.06, 5, BOOT);
  }
  trunk(k, -0.06, 1.6, 0, 0.06);
  head(k, 0.03, 2.18, 0, helmet);
  arm(k, [0, 2.06, 0.2], [0.12, 1.82, 0.26], [0.4, 1.78, 0.08]);
  arm(k, [0, 2.06, -0.2], [0.08, 1.8, -0.27], [0.36, 1.78, -0.06]);
  k.rod([0.4, 1.78, 0], [1.22, 1.66, 0.08], 0.015, 0.015, 3, BOOT);
  k.rod([-0.55, 1.1, 0.38], [0.5, 1.46, 0.36], 0.05, 0.035, 5, WOOD);
  return k;
}
/** On a bicycle, with his rifle and his pack on it. */
function rider(helmet: Helmet) {
  const k = new Kit(PLAIN);
  const [back, front, r] = [-0.52, 0.56, 0.33];
  for (const x of [back, front]) {
    // Two thin rings of rubber, and a few spokes.
    for (let i = 0; i < 10; i++) {
      const [a, b] = [(i / 10) * Math.PI * 2, ((i + 1) / 10) * Math.PI * 2];
      k.rod(
        [x + Math.cos(a) * r, r + Math.sin(a) * r, 0],
        [x + Math.cos(b) * r, r + Math.sin(b) * r, 0],
        0.028,
        0.028,
        4,
        BOOT,
      );
    }
    for (const a of [0.4, 1.97]) {
      const [c, h] = [Math.cos(a) * r, Math.sin(a) * r];
      k.rod([x - c, r - h, 0], [x + c, r + h, 0], 0.012, 0.012, 3, STEEL);
    }
  }
  for (const [a, b] of [
    [
      [back, r, 0],
      [-0.08, 0.3, 0],
    ],
    [
      [-0.08, 0.3, 0],
      [-0.22, 0.86, 0],
    ],
    [
      [-0.2, 0.78, 0],
      [0.4, 0.84, 0],
    ],
    [
      [-0.08, 0.3, 0],
      [0.42, 0.76, 0],
    ],
    [
      [0.38, 0.96, 0],
      [front, r, 0],
    ],
    [
      [back, r, 0],
      [-0.2, 0.78, 0],
    ],
    [
      [0.36, 0.98, -0.24],
      [0.36, 0.98, 0.24],
    ],
  ] as [[number, number, number], [number, number, number]][])
    k.rod(a, b, 0.022, 0.022, 4, STEEL);
  k.box(0.24, 0.06, 0.14, -0.24, 0.9, 0, BOOT);
  leg(k, [-0.2, 0.96, 0.09], [0.16, 0.8, 0.11], [-0.02, 0.42, 0.11], false);
  leg(k, [-0.2, 0.96, -0.09], [0.12, 0.62, -0.11], [-0.12, 0.2, -0.11], false);
  trunk(k, -0.2, 0.92, 0, 0.2);
  head(k, 0.04, 1.5, 0, helmet);
  arm(k, [-0.02, 1.38, 0.2], [0.14, 1.12, 0.25], [0.36, 1.02, 0.22]);
  arm(k, [-0.02, 1.38, -0.2], [0.14, 1.12, -0.25], [0.36, 1.02, -0.22]);
  // The rifle lies along the frame, and a bundle rides behind.
  k.rod([-0.5, 0.66, 0.06], [0.5, 0.88, 0.06], 0.026, 0.018, 4, WOOD);
  k.box(0.34, 0.22, 0.36, back - 0.04, 0.84, 0, WEB);
  return k;
}
/** An army's men in its own helmet, and those of them who ride. */
export const walkers = <N extends string>(name: N, helmet: Helmet) =>
  ({
    [`${name}Walker`]: walker(helmet, false),
    [`${name}Kneeler`]: kneeler(helmet, false),
    [`${name}Team`]: team(helmet, false),
    [`${name}Rider`]: rider(helmet),
  }) as Record<`${N}${"Walker" | "Kneeler" | "Team" | "Rider"}`, Kit>;
export const MEN = {
  axisWalker: walker("steel", false),
  axisKneeler: kneeler("steel", false),
  axisTeam: team("steel", false),
  alliedWalker: walker("bowl", true),
  alliedKneeler: kneeler("bowl", true),
  alliedTeam: team("bowl", true),
  // In battledress, for colder countries.
  tommyWalker: walker("bowl", false),
  tommyKneeler: kneeler("bowl", false),
  tommyTeam: team("bowl", false),
  slouchWalker: walker("slouch", false),
  slouchKneeler: kneeler("slouch", false),
  slouchTeam: team("slouch", false),
  paraWalker: walker("dome", false),
  paraKneeler: kneeler("dome", false),
  paraTeam: team("dome", false),
  chineseWalker: walker("cap", false),
  chineseKneeler: kneeler("cap", false),
  chineseTeam: team("cap", false),
  sovietWalker: walker("pot", false, true),
  sovietKneeler: kneeler("pot", false, true),
  sovietTeam: team("pot", false),
  finnWalker: skier(),
  finnKneeler: kneeler("hood", false),
  finnTeam: team("hood", false),
  winterWalker: walker("point", false, true),
  winterKneeler: kneeler("point", false, true),
  winterTeam: team("point", false),
};
