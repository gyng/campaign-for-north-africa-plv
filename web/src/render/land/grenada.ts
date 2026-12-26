// Grenada in 1983. Small houses of painted boards on short posts, shops of brick and plaster under red roofs in St George's, the
// forts of the 18th century on the hills over the harbour, and the long runway that was not finished. White takes the colour of
// the copy, and here that is the wall. After photographs of St George's and of the airfield on Wikimedia Commons, and the
// articles on Fort George, Fort Frederick and Maurice Bishop International Airport in Wikipedia.
import { type Dyes, WHITE, gable, hip } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [STONE, OLD, EARTH, TAR, PALE, TRIM] = [
  "#8d8778",
  "#6f6a5e",
  "#b08a62",
  "#5d5b57",
  "#cfc7b4",
  "#f2efe4",
];
const IRON = "#a9492f";

export const GRENADA_HOUSES = {
  /** Boards on posts, two rooms, a step before the door. */
  chattel: ({ shade }: Dyes) => {
    const kit = new Kit();
    for (const x of [-0.36, 0, 0.36])
      for (const z of [-0.2, 0.2]) kit.box([0.06, 0.12, 0.06], [x, 0, z], OLD);
    kit.box([0.88, 0.4, 0.52], [0, 0.1, 0]);
    gable(kit, 0.88, 0.52, [0, 0.5, 0], 0.3, IRON, 0.07, WHITE);
    kit.box([0.14, 0.27, 0.02], [0, 0.12, 0.265], shade).box([0.2, 0.08, 0.16], [0, 0, 0.36], PALE);
    for (const x of [-0.28, 0.28])
      for (const z of [-0.265, 0.265]) kit.box([0.13, 0.15, 0.02], [x, 0.24, z], shade);
    return kit.done();
  },
  /** A bigger one with a gallery along its front. */
  gallery: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.1, 0.14, 0.7], [0, 0, 0], PALE).box([1.08, 0.46, 0.5], [0, 0.14, -0.08]);
    hip(kit, 1.24, 0.86, [0, 0.6, 0.02], 0.34, tile, 0.5);
    for (const x of [-0.5, -0.17, 0.17, 0.5]) kit.box([0.04, 0.46, 0.04], [x, 0.14, 0.34], TRIM);
    kit.box([1.04, 0.03, 0.03], [0, 0.3, 0.34], TRIM);
    for (const x of [-0.36, 0, 0.36]) kit.box([0.15, 0.26, 0.02], [x, 0.2, 0.175], shade);
    for (const x of [-0.36, 0.36]) kit.box([0.15, 0.17, 0.02], [x, 0.3, -0.335], shade);
    return kit.done();
  },
  /** A shop or a store of two floors by the harbour, with shutters. */
  carenage: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.box([0.92, 0.92, 0.62], [0, 0, 0]);
    kit.box([0.96, 0.04, 0.66], [0, 0.46, 0], TRIM).box([0.96, 0.05, 0.66], [0, 0.9, 0], TRIM);
    hip(kit, 1.02, 0.72, [0, 0.95, 0], 0.32, tile, 0.42);
    for (const x of [-0.3, 0, 0.3])
      for (const s of [-1, 1]) {
        kit.box([0.13, 0.22, 0.02], [x, 0.58, s * 0.315], shade);
        kit.box([0.17, 0.3, 0.02], [x, 0.04, s * 0.315], x ? shade : "#6c4a35");
      }
    return kit.done();
  },
  /** A stone church with its tower at the west end. */
  anglican: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.4, 0.6, 0.62], [0.2, 0, 0], "#a58f7a");
    gable(kit, 1.4, 0.62, [0.2, 0.6, 0], 0.42, tile, 0.05, "#a58f7a");
    kit.box([0.44, 1.35, 0.44], [-0.68, 0, 0], "#ab9680");
    for (const [x, z] of [
      [-0.87, -0.19],
      [-0.87, 0.19],
      [-0.49, -0.19],
      [-0.49, 0.19],
    ])
      kit.box([0.08, 0.14, 0.08], [x, 1.35, z], TRIM);
    for (const s of [-1, 1]) {
      kit.box([0.2, 0.2, 0.02], [-0.68, 1.04, s * 0.225], TRIM);
      for (const x of [-0.2, 0.2, 0.6]) kit.box([0.1, 0.3, 0.02], [x, 0.16, s * 0.315], shade);
    }
    return kit.done();
  },
};

/** A wall of old stone with a lip, from one corner to the next. */
function wall(kit: Kit, [ax, az]: [number, number], [bx, bz]: [number, number], high: number) {
  const [dx, dz] = [bx - ax, bz - az];
  const long = Math.hypot(dx, dz);
  const turn = -Math.atan2(dz, dx);
  kit.box([long + 0.08, high, 0.1], [(ax + bx) / 2, 0, (az + bz) / 2], STONE, turn);
  kit.box([long + 0.1, 0.03, 0.13], [(ax + bx) / 2, high, (az + bz) / 2], OLD, turn);
}
function fortress(points: [number, number][], high: number, inside: (kit: Kit) => void) {
  const kit = new Kit();
  points.forEach((p, i) => wall(kit, p, points[(i + 1) % points.length], high));
  inside(kit);
  return kit.done();
}

export const GRENADA_MONUMENTS = {
  /** Fort Rupert, which was Fort George before 1979 and is again: points of stone over the mouth of the harbour. */
  fortrupert: ({ tile, shade }: Dyes) =>
    fortress(
      [
        [-0.9, -0.3],
        [-0.35, -0.62],
        [0.3, -0.45],
        [0.85, -0.6],
        [0.75, 0.05],
        [0.95, 0.5],
        [0.2, 0.42],
        [-0.45, 0.62],
      ],
      0.3,
      (kit) => {
        kit.box([0.62, 0.42, 0.26], [-0.1, 0, -0.18], "#d9cfb4");
        hip(kit, 0.7, 0.34, [-0.1, 0.42, -0.18], 0.18, tile, 0.3);
        kit.box([0.26, 0.3, 0.42], [0.45, 0, 0.1], "#cdbf9f");
        for (const x of [-0.3, -0.1, 0.1]) kit.box([0.08, 0.14, 0.02], [x, 0.18, -0.045], shade);
        for (const x of [-0.6, -0.4]) kit.box([0.22, 0.05, 0.05], [x, 0.3, 0.42], "#2f2f2c");
        kit.drum(0.012, 0.012, 0.6, [0.1, 0.3, 0.2], TRIM, 5);
      },
    ),
  /** Fort Frederick, built by the French on the ridge behind the town, with its guns turned inland. */
  fortfrederick: ({ shade }: Dyes) =>
    fortress(
      [
        [-0.8, -0.35],
        [0.1, -0.55],
        [0.8, -0.3],
        [0.62, 0.42],
        [-0.55, 0.5],
      ],
      0.36,
      (kit) => {
        kit.box([0.6, 0.24, 0.3], [0.05, 0, 0.05], STONE).box([0.64, 0.03, 0.34], [0.05, 0.24, 0.05], OLD);
        kit.box([0.12, 0.18, 0.02], [0.05, 0, 0.205], shade);
        kit.drum(0.14, 0.16, 0.1, [-0.5, 0.0, 0.1], EARTH, 8);
      },
    ),
  /** Government House: two floors with verandas, on a lawn. */
  governor: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.9, 0.012, 1.3], [0, 0, 0.05], "#7f9a55");
    kit.box([1.05, 0.66, 0.5], [0, 0, 0], "#efe8d4").box([0.5, 0.5, 0.3], [0.6, 0, -0.18], "#efe8d4");
    hip(kit, 1.18, 0.62, [0, 0.66, 0], 0.26, tile, 0.6);
    hip(kit, 0.56, 0.36, [0.6, 0.5, -0.18], 0.14, tile, 0.2);
    kit.box([1.1, 0.03, 0.16], [0, 0.34, 0.32], TRIM);
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) {
      kit.box([0.035, 0.66, 0.035], [x, 0, 0.38], TRIM);
      if (x < 0.5) kit.box([0.1, 0.2, 0.02], [x + 0.125, 0.4, 0.255], shade);
    }
    return kit.done();
  },
  /** The runway at Point Salines, one end of it still bare earth, with lorries and drums left on it, and the new terminal. */
  salines: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([6.4, 0.01, 0.5], [0, 0, 0], EARTH).box([4.4, 0.012, 0.3], [-0.7, 0.004, 0], TAR);
    kit.box([0.2, 0.011, 0.7], [-0.4, 0, -0.5], TAR).box([1.2, 0.012, 0.42], [-0.4, 0, -0.95], PALE);
    // The terminal had walls and no windows.
    kit.box([0.9, 0.2, 0.2], [-0.4, 0, -1.2], "#d8cfb8").box([0.34, 0.3, 0.22], [-0.4, 0, -1.2], "#c9c0a8");
    for (const x of [-0.75, -0.62, -0.18, -0.05]) kit.box([0.07, 0.09, 0.02], [x, 0.06, -1.095], shade);
    kit.box([0.12, 0.42, 0.12], [0.34, 0, -1.16], PALE).box([0.17, 0.08, 0.17], [0.34, 0.42, -1.16], shade);
    for (const [x, z, turn] of [
      [-1.9, 0.05, 0.6],
      [-1.0, -0.06, 1.9],
      [0.2, 0.07, 0.2],
      [1.1, -0.04, 1.2],
      [1.9, 0.08, 2.4],
    ] as const)
      kit
        .box([0.13, 0.05, 0.05], [x, 0.015, z], "#c79a35", turn)
        .box([0.04, 0.03, 0.05], [x, 0.06, z], IRON, turn);
    for (let k = 0; k < 7; k++)
      kit.drum(0.014, 0.014, 0.03, [2.0 + k * 0.12, 0.01, 0.12 - (k % 3) * 0.1], IRON, 6);
    kit.drum(0.05, 0.16, 0.1, [2.9, 0, 0.12], EARTH, 8).drum(0.05, 0.2, 0.12, [2.6, 0, -0.3], EARTH, 8);
    return kit.done();
  },
  /** The long low wards on the hill beside the fort. */
  wards: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    for (const z of [-0.26, 0.26]) {
      kit.box([1.1, 0.3, 0.28], [0, 0, z], "#e6e0cf");
      hip(kit, 1.18, 0.36, [0, 0.3, z], 0.16, tile, 0.8);
      for (let k = 0; k < 5; k++) kit.box([0.08, 0.12, 0.02], [-0.4 + k * 0.2, 0.1, z + 0.145], shade);
    }
    kit.box([0.14, 0.22, 0.3], [0, 0, 0], "#e6e0cf");
    return kit.done();
  },
  /** Low teaching halls by the sea, with lawns between them. */
  campus: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.7, 0.012, 1.1], [0, 0, 0], "#86a05a");
    for (const [x, z, w] of [
      [-0.45, -0.3, 0.66],
      [0.42, -0.3, 0.6],
      [-0.42, 0.28, 0.6],
      [0.45, 0.28, 0.66],
    ]) {
      kit.box([w, 0.24, 0.26], [x, 0, z], "#efe9d8");
      hip(kit, w + 0.1, 0.36, [x, 0.24, z], 0.13, tile, w * 0.6);
      for (let k = 0; k < 4; k++) kit.box([0.06, 0.1, 0.02], [x + (k - 1.5) * 0.14, 0.08, z + 0.135], shade);
    }
    return kit.done();
  },
};
