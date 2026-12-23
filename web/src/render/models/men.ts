// Soldiers: walking, kneeling to fire, and a machine-gun team. The helmet tells the armies apart.
import { Kit, PLAIN, STEEL, WOOD, circle } from "./kit.ts";

/** `cap` is the peaked cap of the Chinese army, `round` the Japanese helmet of 1932 with its star. */
type Helmet = "steel" | "bowl" | "cap" | "round";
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

function walker(helmet: Helmet, bare: boolean) {
  const k = new Kit(PLAIN);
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
function kneeler(helmet: Helmet, bare: boolean) {
  const k = new Kit(PLAIN);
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
export const MEN = {
  axisWalker: walker("steel", false),
  axisKneeler: kneeler("steel", false),
  axisTeam: team("steel", false),
  alliedWalker: walker("bowl", true),
  alliedKneeler: kneeler("bowl", true),
  alliedTeam: team("bowl", true),
  japaneseWalker: walker("round", false),
  japaneseKneeler: kneeler("round", false),
  japaneseTeam: team("round", false),
  chineseWalker: walker("cap", false),
  chineseKneeler: kneeler("cap", false),
  chineseTeam: team("cap", false),
};
