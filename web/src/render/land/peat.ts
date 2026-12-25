// The houses of the Falkland Islands. A house is about one wide, with its door to the south. White takes the colour of the
// copy, and here that is the roof: nearly every house had white boards or tin on its walls, and a roof of corrugated iron in
// red, green, blue or grey, which could be seen for miles across the grass. A settlement was a big house, a dozen small ones,
// the shearing shed and a jetty (after the articles on Wikipedia about Stanley and the settlements).
import * as THREE from "three";
import { type Dyes, WHITE, gable, hip, type Spot } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [BOARD, CREAM, STONE] = ["#efece2", "#e2dcc6", "#a39e92"];
const [PEAT, POST, BONE] = ["#4a3829", "#7d7362", "#e9e3cf"];

/** Seams of corrugated iron down both sides of a roof with its ridge along x. */
function ribs(kit: Kit, w: number, d: number, [x, y, z]: Spot, up: number, n: number) {
  const long = Math.hypot(d / 2 + 0.06, up);
  for (let k = 0; k <= n; k++)
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.012, 0.012, long).rotateX(s * Math.atan2(up, d / 2 + 0.06));
      kit.put(
        g.translate(x + (k / n - 0.5) * (w + 0.1), y + up / 2 + 0.006, z + s * (d / 4 + 0.03)),
        "#d8d8d8",
      );
    }
}
function glass(kit: Kit, xs: number[], y: number, z: number, shade: string) {
  for (const x of xs)
    kit.box([0.15, 0.17, 0.02], [x, y, z], "#ffffff").box([0.11, 0.13, 0.026], [x, y + 0.02, z], shade);
}

export const PEAT_HOUSES = {
  /** A house of one floor and rooms under the roof, with a porch of glass where it is out of the wind. */
  tinhouse: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.04, 0.06, 0.62], [0, 0, 0], STONE).box([1.02, 0.36, 0.58], [0, 0.05, 0], BOARD);
    gable(kit, 1.02, 0.58, [0, 0.41, 0], 0.32, WHITE, 0.05, BOARD);
    ribs(kit, 1.02, 0.58, [0, 0.41, 0], 0.32, 12);
    glass(kit, [-0.36, 0.38], 0.15, 0.295, shade);
    glass(kit, [-0.36, 0, 0.36], 0.15, -0.295, shade);
    kit.box([0.34, 0.26, 0.18], [0.02, 0.03, 0.37], "#aebfc2");
    kit.box([0.38, 0.03, 0.22], [0.02, 0.29, 0.37], WHITE).box([0.09, 0.2, 0.02], [0.02, 0.04, 0.465], shade);
    // Two chimneys, for stoves that burnt peat.
    for (const x of [-0.42, 0.42]) kit.box([0.1, 0.2, 0.1], [x, 0.64, 0], "#9a5b48");
    return kit.done();
  },
  /** The same for two families, with a dormer each, and the peat that has to dry for a year beside it. */
  cottage: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.24, 0.4, 0.5], [0, 0, 0], CREAM);
    gable(kit, 1.24, 0.5, [0, 0.4, 0], 0.3, WHITE, 0.05, CREAM);
    ribs(kit, 1.24, 0.5, [0, 0.4, 0], 0.3, 14);
    for (const x of [-0.32, 0.32]) {
      kit.box([0.2, 0.17, 0.2], [x, 0.46, 0.14], CREAM).box([0.24, 0.03, 0.24], [x, 0.63, 0.14], WHITE);
      kit.box([0.12, 0.11, 0.02], [x, 0.49, 0.245], shade);
    }
    glass(kit, [-0.48, -0.16, 0.16, 0.48], 0.14, 0.255, shade);
    kit.box([0.12, 0.2, 0.12], [0, 0.62, 0], "#9a5b48");
    kit.box([0.3, 0.16, 0.18], [0.45, 0, -0.42], PEAT).box([0.2, 0.08, 0.12], [0.45, 0.16, -0.42], PEAT);
    return kit.done();
  },
  /** The shearing shed on posts, long and low, with pens for the sheep. */
  woolshed: ({ shade }: Dyes) => {
    const kit = new Kit();
    for (const x of [-0.7, -0.25, 0.25, 0.7])
      for (const z of [-0.26, 0.26]) kit.box([0.05, 0.1, 0.05], [x, 0, z], POST);
    kit.box([1.7, 0.36, 0.66], [0, 0.08, 0], "#b9b8ae");
    gable(kit, 1.7, 0.66, [0, 0.44, 0], 0.24, WHITE, 0.04, "#b9b8ae");
    ribs(kit, 1.7, 0.66, [0, 0.44, 0], 0.24, 18);
    kit.box([0.3, 0.28, 0.02], [-0.45, 0.1, 0.335], "#5b5145");
    for (const x of [0, 0.3, 0.6]) kit.box([0.12, 0.1, 0.02], [x, 0.26, 0.335], shade);
    for (const z of [0.5, 0.72])
      kit.box([1.1, 0.025, 0.02], [0.3, 0.12, z], POST).box([1.1, 0.025, 0.02], [0.3, 0.05, z], POST);
    for (let k = 0; k < 6; k++) kit.box([0.02, 0.16, 0.24], [-0.25 + k * 0.22, 0, 0.61], POST);
    return kit.done();
  },
  /** A small hall, which was chapel and school too. */
  hall1: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.86, 0.44, 0.5], [0, 0, 0], BOARD);
    gable(kit, 0.86, 0.5, [0, 0.44, 0], 0.36, WHITE, 0.05, BOARD);
    ribs(kit, 0.86, 0.5, [0, 0.44, 0], 0.36, 10);
    for (const x of [-0.24, 0, 0.24])
      for (const z of [-0.255, 0.255]) kit.box([0.1, 0.22, 0.02], [x, 0.14, z], shade);
    kit.box([0.2, 0.3, 0.26], [0.52, 0, 0], BOARD).box([0.24, 0.03, 0.3], [0.52, 0.3, 0], WHITE);
    kit.box([0.11, 0.18, 0.11], [0.3, 0.74, 0], BOARD);
    hip(kit, 0.13, 0.13, [0.3, 0.92, 0], 0.12, WHITE, 0.03);
    return kit.done();
  },
  /** Planks on posts out over the water, with a shed at the end. Runs along x, and x = 0 is on the beach. */
  jetty: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([2.2, 0.04, 0.2], [1.0, 0.16, 0], POST).box([0.5, 0.04, 0.5], [2.2, 0.16, 0], POST);
    for (let k = 0; k < 9; k++)
      for (const z of [-0.09, 0.09]) kit.box([0.035, 0.5, 0.035], [0.1 + k * 0.24, -0.33, z], "#5d5548");
    for (const x of [2.0, 2.42])
      for (const z of [-0.22, 0.22]) kit.box([0.04, 0.55, 0.04], [x, -0.33, z], "#5d5548");
    kit.box([0.24, 0.2, 0.22], [2.22, 0.2, -0.1], BOARD);
    gable(kit, 0.24, 0.22, [2.22, 0.4, -0.1], 0.1, WHITE, 0.03, BOARD);
    kit.box([0.08, 0.13, 0.02], [2.22, 0.2, 0.015], shade);
    return kit.done();
  },
  /** The top of a hill that was fought for: grey crags, and shelters of piled stones between them. */
  crag: ({ shade }: Dyes) => {
    const kit = new Kit();
    const rocks: [number, number, number, number, number][] = [
      [-0.7, 0, 0.34, 0.62, 0.3],
      [-0.42, 0.06, 0.3, 0.86, 0.8],
      [-0.12, -0.05, 0.36, 0.7, 0.1],
      [0.2, 0.04, 0.3, 0.94, 0.5],
      [0.5, -0.03, 0.32, 0.56, 1.1],
      [0.78, 0.08, 0.26, 0.4, 0.2],
    ];
    for (const [x, z, r, tall, turn] of rocks) {
      const g = new THREE.CylinderGeometry(r * 0.32, r, tall, 5).rotateY(turn).rotateZ(0.16);
      kit.put(g.translate(x, tall / 2 - 0.08, z), "#a5a298", 0.66);
      kit.put(
        new THREE.ConeGeometry(r * 0.5, tall * 0.7, 4)
          .rotateY(turn + 0.6)
          .rotateZ(0.2)
          .translate(x + 0.13, tall * 0.3, z + 0.17),
        "#8d8b83",
        0.7,
      );
    }
    for (const [x, z] of [
      [-0.35, 0.55],
      [0.4, 0.5],
      [0.05, -0.5],
    ] as const) {
      for (let k = 0; k < 7; k++) {
        const a = (k / 8) * Math.PI * 2;
        kit.box([0.1, 0.1, 0.08], [x + Math.cos(a) * 0.15, 0, z + Math.sin(a) * 0.15], "#99958a", -a);
      }
      kit.box([0.22, 0.015, 0.16], [x, 0.09, z], shade);
    }
    return kit.done();
  },
};

export const PEAT_MONUMENTS = {
  /**
   * Christ Church Cathedral in Stanley, of 1892: grey stone with red brick at the corners, a low square tower, and a roof of
   * painted iron. Before it stands an arch of the jaws of two blue whales.
   */
  whalebone: ({ shade }: Dyes) => {
    const kit = new Kit();
    const [red, brick] = ["#a4483a", "#a9604a"];
    kit.box([1.2, 0.42, 0.44], [0.2, 0, 0], STONE);
    gable(kit, 1.2, 0.44, [0.2, 0.42, 0], 0.4, red, 0.04, STONE);
    for (let k = 0; k < 6; k++)
      for (const z of [-1, 1]) {
        const x = -0.3 + k * 0.21;
        kit.box([0.05, 0.36, 0.05], [x, 0, z * 0.235], brick);
        if (k < 5) kit.box([0.08, 0.22, 0.02], [x + 0.105, 0.12, z * 0.225], shade);
      }
    kit.box([0.02, 0.32, 0.2], [0.805, 0.18, 0], shade);
    // The tower, with teeth on top and brick at its corners.
    kit.box([0.36, 1.02, 0.36], [-0.56, 0, 0], STONE);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        kit.box([0.07, 1.06, 0.07], [-0.56 + a * 0.165, 0, b * 0.165], brick);
        kit.box([0.08, 0.1, 0.08], [-0.56 + a * 0.16, 1.06, b * 0.16], brick);
      }
    for (const y of [0.42, 0.78]) kit.box([0.38, 0.03, 0.38], [-0.56, y, 0], brick);
    kit.box([0.1, 0.2, 0.38], [-0.56, 0.52, 0], shade).box([0.38, 0.2, 0.1], [-0.56, 0.52, 0], shade);
    kit.put(new THREE.ConeGeometry(0.2, 0.2, 4).rotateY(Math.PI / 4).translate(-0.56, 1.12, 0), red, 0.85);
    kit.box([0.02, 0.24, 0.02], [-0.56, 1.2, 0], shade);
    kit.box([0.12, 0.22, 0.02], [-0.56, 0, 0.185], "#5b4632");
    // Four jawbones that lean together over the path.
    const [cx, cz, foot, tall] = [-0.05, 0.62, 0.23, 0.56];
    for (const [a, b] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(cx + a * foot, 0, cz + b * foot * 0.7),
        new THREE.Vector3(cx + a * foot * 1.05, tall * 0.78, cz + b * foot * 0.72),
        new THREE.Vector3(cx, tall, cz),
      );
      kit.put(new THREE.TubeGeometry(curve, 7, 0.026, 5), BONE, 0.86, true);
    }
    return kit.done();
  },
  /** The light on Cape Pembroke: a round iron tower 18 metres high, black with a white band. */
  pembroke: ({ shade }: Dyes) => {
    const kit = new Kit();
    const black = "#2f302f";
    kit.drum(0.34, 0.38, 0.08, [0, 0, 0], STONE, 12);
    kit.drum(0.2, 0.26, 0.5, [0, 0.06, 0], black, 12).drum(0.175, 0.2, 0.3, [0, 0.56, 0], BOARD, 12);
    kit.drum(0.15, 0.175, 0.36, [0, 0.86, 0], black, 12).drum(0.25, 0.2, 0.05, [0, 1.22, 0], black, 12);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      kit.box([0.012, 0.1, 0.012], [Math.cos(a) * 0.235, 1.27, Math.sin(a) * 0.235], shade);
    }
    kit.drum(0.13, 0.13, 0.2, [0, 1.27, 0], "#dfe7d8", 10).drum(0.06, 0.06, 0.18, [0, 1.28, 0], "#ffd980", 6);
    kit.dome(0.16, [0, 1.47, 0], black, 10).drum(0.012, 0.012, 0.14, [0, 1.6, 0], black, 4);
    return kit.done();
  },
};
