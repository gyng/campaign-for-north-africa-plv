// The shapes of real places that everybody knows, and of what gives a town its middle. All stood in the year of their
// campaign. They are much too big beside the land, as the houses are. See also `LANDMARKS`.
import * as THREE from "three";
import { type Dyes, gable, hip, onion, type Spot, WHITE } from "./buildings.ts";
import { Kit } from "./kit.ts";
import type { NORTH_HOUSES, NORTH_MONUMENTS } from "./north.ts";
import { VIETNAM } from "./vietnam.ts";
import type { BOCAGE_MONUMENTS } from "./bocage.ts";
import type { GRENADA_MONUMENTS } from "./grenada.ts";
import type { IWO_MONUMENTS } from "./iwo.ts";
import type { HINDUKUSH_MONUMENTS } from "./hindukush.ts";
import type { GULF_MONUMENTS } from "./gulf.ts";
import type { ISLAND_MONUMENTS } from "./singapore.ts";
import type { RHINELAND_MONUMENTS } from "./rhineland.ts";
import type { UPLAND_MONUMENTS } from "./upland.ts";
import type { STONY_MONUMENTS } from "./cassino.ts";
import type { AEGEAN_MONUMENTS } from "./aegean.ts";
import type { PEAT_MONUMENTS } from "./peat.ts";
import type { TAIGA_MONUMENTS } from "./taiga.ts";

const GOLD = "#dba83a";
const BRICK = "#8c5343";
const STONE = "#c9b389";

/** Walls round a yard with a tower at each corner. */
function walls(
  kit: Kit,
  [w, d]: [number, number],
  tall: number,
  colour: string,
  tower: (x: number, z: number) => void,
) {
  for (const s of [-1, 1]) {
    kit.box([w, tall, 0.07], [0, 0, (s * d) / 2], colour);
    kit.box([0.07, tall, d], [(s * w) / 2, 0, 0], colour);
    // The teeth on top of the wall, seen as a broken line.
    for (let k = -4; k <= 4; k++) {
      kit.box([w * 0.05, 0.04, 0.075], [(k * w) / 9, tall, (s * d) / 2], colour);
      kit.box([0.075, 0.04, d * 0.05], [(s * w) / 2, tall, (k * d) / 9], colour);
    }
    for (const t of [-1, 1]) tower((s * w) / 2, (t * d) / 2);
  }
}
/** A slim round tower with balconies and a pointed cap. */
function minaret(kit: Kit, x: number, z: number, tall: number, r: number, wall: string, cap: string) {
  kit.drum(r * 0.8, r, tall, [x, 0, z], wall, 8);
  for (const y of [0.55, 0.82]) kit.drum(r * 1.45, r * 1.1, 0.03, [x, tall * y, z], wall, 8);
  kit.drum(0, r * 0.95, tall * 0.2, [x, tall, z], cap, 8);
}
/** A bell-shaped stupa that ends in a spire. */
function stupa(kit: Kit, r: number, [x, y, z]: Spot, colour: string) {
  const bell = [
    [1, 0],
    [0.86, 0.12],
    [0.84, 0.24],
    [0.66, 0.34],
    [0.52, 0.62],
    [0.4, 0.86],
    [0.22, 1.05],
    [0.17, 1.35],
    [0.07, 1.65],
    [0, 2.15],
  ].map(([a, b]) => new THREE.Vector2(a * r, b * r));
  kit.put(new THREE.LatheGeometry(bell, 14).translate(x, y, z), colour, 0.82, true);
}
/** Rows of windows on the long sides. */
function windows(kit: Kit, w: number, d: number, ys: number[], n: number, colour: string, z = 0) {
  for (const y of ys)
    for (const s of [-1, 1])
      for (let k = 0; k < n; k++)
        kit.box([(w / n) * 0.42, 0.11, 0.02], [((k + 0.5) / n - 0.5) * w * 0.94, y, z + (s * d) / 2], colour);
}

export const MONUMENTS = {
  // What makes a town a town.
  /** A block of flats, four floors high, with shops below. */
  flats: ({ roof, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.1, 1.3, 0.85], [0, 0, 0]);
    kit.box([1.16, 0.05, 0.92], [0, 0.32, 0], "#e8dcc0");
    kit.box([1.16, 0.06, 0.92], [0, 1.27, 0], "#e8dcc0");
    kit.box([0.96, 0.015, 0.72], [0, 1.33, 0], roof);
    windows(kit, 1.1, 0.85, [0.44, 0.72, 1], 5, shade);
    kit.box([0.95, 0.22, 0.02], [0, 0.03, 0.43], shade);
    kit.box([0.26, 0.2, 0.24], [0.25, 1.33, -0.12]);
    return kit.done();
  },
  /** Stalls under coloured cloth. */
  market: ({ shade }: Dyes) => {
    const kit = new Kit();
    const cloth = ["#b4553c", "#d9c48c", "#4f7a78", "#c99a3f", "#e6dcc4", "#8a4a3f"];
    for (let i = 0; i < 6; i++) {
      const [x, z] = [((i % 3) - 1) * 0.42, i < 3 ? -0.24 : 0.24];
      kit.box([0.3, 0.09, 0.2], [x, 0, z], shade);
      const [a, b] = [x - 0.18, x + 0.18];
      kit.face([a, 0.2, z + 0.17], [b, 0.2, z + 0.17], [b, 0.28, z - 0.15], cloth[i]);
      kit.face([a, 0.2, z + 0.17], [b, 0.28, z - 0.15], [a, 0.28, z - 0.15], cloth[i]);
    }
    return kit.done();
  },
  /** Long sheds by the quay. */
  shed: ({ iron, shade }: Dyes) => {
    const kit = new Kit();
    for (const z of [-0.27, 0.27]) {
      kit.box([1.7, 0.34, 0.5], [0, 0, z]);
      gable(kit, 1.7, 0.5, [0, 0.34, z], 0.16, "#8d8f8a", 0.03);
    }
    for (const x of [-0.6, -0.2, 0.2, 0.6]) kit.box([0.2, 0.24, 0.02], [x, 0, 0.53], shade);
    kit.box([1.7, 0.02, 0.03], [0, 0.34, 0], iron);
    return kit.done();
  },
  /** A water tower. */
  tower: ({ iron, tile }: Dyes) => {
    const kit = new Kit();
    for (const x of [-0.14, 0.14])
      for (const z of [-0.14, 0.14]) kit.box([0.05, 0.95, 0.05], [x, 0, z], iron);
    kit.drum(0.27, 0.24, 0.36, [0, 0.92, 0], WHITE, 10);
    kit.drum(0, 0.31, 0.16, [0, 1.28, 0], tile, 10);
    return kit.done();
  },
  /** A length of a Chinese city wall, one long, laid along x, and a gate with its tower. */
  rampart: () => {
    const kit = new Kit();
    kit.box([1.04, 0.62, 0.34], [0, -0.1, 0], "#85807a");
    for (let k = 0; k < 6; k++) kit.box([0.1, 0.1, 0.06], [(k - 2.5) / 6, 0.52, 0.14], "#85807a");
    return kit.done();
  },
  gate: ({ tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.1, 0.68, 0.6], [0, 0, 0], "#85807a");
    for (const z of [-0.31, 0.31]) kit.box([0.3, 0.42, 0.02], [0, 0, z], "#2e2a26");
    kit.box([0.76, 0.24, 0.36], [0, 0.68, 0], "#8e4634");
    hip(kit, 1.06, 0.62, [0, 0.9, 0], 0.16, tile, 0.6);
    kit.box([0.5, 0.18, 0.26], [0, 1, 0], "#8e4634");
    hip(kit, 0.78, 0.5, [0, 1.17, 0], 0.22, tile, 0.42);
    return kit.done();
  },
  /** Korea: a gate of a walled town, a pavilion of painted wood on an arch of stone. */
  gatehouse: ({ tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.0, 0.34, 0.5], [0, 0, 0], "#b0a58f");
    for (const z of [-0.26, 0.26]) kit.box([0.26, 0.24, 0.02], [0, 0, z], "#2e2a26");
    for (const x of [-0.36, -0.12, 0.12, 0.36])
      for (const z of [-0.15, 0.15]) kit.box([0.04, 0.24, 0.04], [x, 0.34, z], "#8c3b2e");
    kit.box([0.84, 0.05, 0.42], [0, 0.56, 0], "#4d7566");
    hip(kit, 1.16, 0.72, [0, 0.61, 0], 0.13, tile, 0.86);
    gable(kit, 0.8, 0.34, [0, 0.7, 0], 0.16, tile, 0.05, "#8c3b2e");
    return kit.done();
  },
  /** The South Gate of Seoul: two roofs on a base of big stones. */
  namdaemun: ({ tile }: Dyes) => {
    const kit = new Kit();
    const [stone, red, green] = ["#b8ad97", "#8c3b2e", "#4d7566"];
    kit.box([1.9, 0.52, 0.92], [0, 0, 0], stone);
    for (const z of [-0.47, 0.47]) kit.box([0.36, 0.4, 0.02], [0, 0, z], "#2a2622");
    kit.box([1.9, 0.09, 0.06], [0, 0.52, 0.43], stone).box([1.9, 0.09, 0.06], [0, 0.52, -0.43], stone);
    for (const x of [-0.92, 0.92]) kit.box([0.06, 0.09, 0.92], [x, 0.52, 0], stone);
    kit.box([1.3, 0.28, 0.5], [0, 0.52, 0], red);
    kit.box([1.38, 0.06, 0.58], [0, 0.78, 0], green);
    hip(kit, 1.86, 1.02, [0, 0.83, 0], 0.17, tile, 1.2);
    kit.box([1.18, 0.2, 0.4], [0, 0.97, 0], red);
    kit.box([1.26, 0.06, 0.48], [0, 1.15, 0], green);
    hip(kit, 1.7, 0.86, [0, 1.2, 0], 0.13, tile, 1.24);
    gable(kit, 1.16, 0.4, [0, 1.3, 0], 0.2, tile, 0.05, red);
    return kit.done();
  },
  /** The Capitol in Seoul: granite, with a green dome over the middle. Japan built it as the seat of its governor. */
  capitol: ({ shade }: Dyes) => {
    const kit = new Kit();
    const pale = "#d5cfc0";
    kit.box([2.2, 0.62, 0.9], [0, 0, 0], pale);
    kit.box([2.28, 0.05, 0.98], [0, 0.6, 0], "#e6e1d3");
    for (const x of [-0.98, 0.98]) kit.box([0.36, 0.72, 1.02], [x, 0, 0], pale);
    kit.box([0.6, 0.76, 1.06], [0, 0, 0], pale);
    for (let i = 0; i < 6; i++) kit.drum(0.028, 0.03, 0.5, [-0.25 + i * 0.1, 0.1, 0.56], "#e6e1d3", 6);
    windows(kit, 2.0, 0.92, [0.12, 0.38], 11, shade);
    kit.drum(0.24, 0.27, 0.2, [0, 0.76, 0], pale, 12);
    kit.dome(0.25, [0, 0.95, 0], "#6f9184", 12);
    kit.drum(0.04, 0.05, 0.14, [0, 1.18, 0], "#6f9184", 6);
    return kit.done();
  },
  /** Suwon: a wall of stone and brick round a town, with a gate. */
  hwaseong: ({ tile }: Dyes) => {
    const kit = new Kit();
    const stone = "#ada28c";
    walls(kit, [1.7, 1.5], 0.2, stone, (x, z) => {
      kit.box([0.2, 0.28, 0.2], [x, 0, z], stone);
      hip(kit, 0.34, 0.34, [x, 0.36, z], 0.12, tile, 0.1);
      kit.box([0.16, 0.1, 0.16], [x, 0.28, z], "#8c3b2e");
    });
    for (const z of [-0.75, 0.75]) {
      kit.box([0.5, 0.3, 0.26], [0, 0, z], stone);
      kit.box([0.14, 0.2, 0.28], [0, 0, z], "#2a2622");
      kit.box([0.36, 0.14, 0.16], [0, 0.3, z], "#8c3b2e");
      hip(kit, 0.6, 0.36, [0, 0.43, z], 0.16, tile, 0.36);
    }
    return kit.done();
  },
  /** A temple in the hills: halls on terraces, and two small pagodas of stone. */
  sachal: ({ tile }: Dyes) => {
    const kit = new Kit();
    const [stone, red] = ["#b0a58f", "#8c3b2e"];
    kit.box([1.7, 0.1, 1.3], [0, 0, 0], stone).box([1.4, 0.1, 0.6], [0, 0.1, -0.3], stone);
    for (const [x, z, w, y] of [
      [0, -0.32, 0.72, 0.2],
      [-0.6, 0.22, 0.4, 0.1],
      [0.6, 0.22, 0.4, 0.1],
    ]) {
      kit.box([w, 0.24, 0.34], [x, y, z], red);
      hip(kit, w + 0.26, 0.6, [x, y + 0.24, z], 0.12, tile, w);
      gable(kit, w * 0.85, 0.34, [x, y + 0.31, z], 0.15, tile, 0.05, red);
    }
    for (const x of [-0.22, 0.22])
      for (let i = 0; i < 3; i++) {
        kit.box([0.12 - i * 0.025, 0.09, 0.12 - i * 0.025], [x, 0.1 + i * 0.12, 0.3], "#cfc6b1");
        kit.box([0.18 - i * 0.03, 0.025, 0.18 - i * 0.03], [x, 0.19 + i * 0.12, 0.3], "#cfc6b1");
      }
    return kit.done();
  },
  /** Burma: a small white pagoda with a gold top. */
  zedi: () => {
    const kit = new Kit();
    kit.box([0.8, 0.14, 0.8], [0, 0, 0], "#efe8d8");
    kit.box([0.6, 0.12, 0.6], [0, 0.14, 0], "#efe8d8");
    stupa(kit, 0.3, [0, 0.26, 0], "#f1ead8");
    kit.drum(0, 0.09, 0.42, [0, 0.62, 0], GOLD, 8);
    return kit.done();
  },

  // Africa.
  /** The three great pyramids, the small ones of the queens, and the Sphinx. */
  pyramids: () => {
    const kit = new Kit();
    const sand = "#d8b983";
    const one = (r: number, tall: number, x: number, z: number) => {
      // Courses of stone, seen as steps in the light.
      const steps = 7;
      for (let k = 0; k < steps; k++) {
        const [a, b] = [r * (1 - k / steps), r * (1 - (k + 1) / steps)];
        const g = new THREE.CylinderGeometry(b * Math.SQRT2, a * Math.SQRT2, tall / steps, 4, 1, true);
        g.rotateY(Math.PI / 4).translate(x, ((k + 0.5) * tall) / steps, z);
        kit.put(g, sand, k % 2 ? 0.94 : 1);
      }
    };
    one(0.5, 0.66, 0.55, -0.5);
    one(0.47, 0.64, -0.2, 0.12);
    // The middle one has kept some of its smooth coat at the top.
    kit.put(
      new THREE.ConeGeometry(0.15 * Math.SQRT2, 0.2, 4).rotateY(Math.PI / 4).translate(-0.2, 0.55, 0.12),
      "#efe0bd",
    );
    one(0.25, 0.33, -0.75, 0.62);
    for (const x of [-0.95, -0.75, -0.55]) one(0.07, 0.1, x, 0.98);
    for (const z of [-0.75, -0.55, -0.35]) one(0.07, 0.09, 1.2, z);
    // The Sphinx looks east.
    kit.box([0.42, 0.1, 0.12], [0.85, 0, 0.35], "#c9a872");
    kit.box([0.2, 0.05, 0.16], [1.1, 0, 0.35], "#c9a872");
    kit.box([0.11, 0.13, 0.11], [1.02, 0.1, 0.35], "#c9a872");
    kit.box([0.08, 0.1, 0.17], [1, 0.1, 0.35], "#bb9862");
    return kit.done();
  },
  /** The citadel of Cairo, with the mosque of Muhammad Ali. */
  citadel: () => {
    const kit = new Kit();
    kit.drum(1.02, 1.15, 0.22, [0, 0, 0], "#c7a673", 10);
    walls(kit, [1.5, 1.2], 0.42, STONE, (x, z) => kit.drum(0.13, 0.15, 0.52, [x, 0, z], STONE, 8));
    kit.box([0.72, 0.36, 0.66], [0, 0.2, 0], "#e6d9ba");
    kit.dome(0.27, [0, 0.62, 0], "#aeb6b2", 12);
    kit.drum(0.27, 0.27, 0.08, [0, 0.55, 0], "#e6d9ba", 12);
    for (const x of [-0.27, 0.27]) for (const z of [-0.25, 0.25]) kit.dome(0.1, [x, 0.56, z], "#aeb6b2", 8);
    for (const x of [-0.3, 0.3]) minaret(kit, x, 0.36, 1.5, 0.04, "#efe4c8", "#8d9793");
    return kit.done();
  },
  /** A square fort by the sea. */
  keep: () => {
    const kit = new Kit();
    walls(kit, [1.7, 1.5], 0.26, "#dccba2", (x, z) => kit.drum(0.14, 0.15, 0.32, [x, 0, z], "#dccba2", 8));
    kit.box([0.72, 0.72, 0.72], [0, 0, -0.2], "#e8dab5");
    for (const x of [-0.36, 0.36])
      for (const z of [-0.56, 0.16]) kit.drum(0.11, 0.12, 0.84, [x, 0, z], "#e8dab5", 9);
    kit.box([0.16, 0.3, 0.02], [0, 0, 0.17], "#4c3f33");
    return kit.done();
  },
  /** The arch over the coast road between the two halves of Libya. It is open along z. */
  arch: () => {
    const kit = new Kit();
    const pale = "#ece2cc";
    for (const x of [-0.36, 0.36]) {
      kit.box([0.34, 0.85, 0.4], [x, 0, 0], pale);
      kit.box([0.42, 0.1, 0.48], [x, 0, 0], pale);
    }
    kit.box([1.06, 0.3, 0.42], [0, 0.85, 0], pale);
    // Four courses that step inwards, as an altar.
    for (let k = 0; k < 4; k++)
      kit.box([0.8 - k * 0.16, 0.14, 0.38 - k * 0.05], [0, 1.15 + k * 0.14, 0], pale);
    for (const s of [-1, 1]) kit.box([0.36, 0.07, 0.03], [0, 0.97, s * 0.215], "#8b7a5c");
    return kit.done();
  },
  /** A Greek temple with half of its columns down. */
  temple: () => {
    const kit = new Kit();
    const old = "#d9c49a";
    kit.box([1.7, 0.07, 0.95], [0, 0, 0], old);
    kit.box([1.56, 0.06, 0.82], [0, 0.07, 0], old);
    for (let k = 0; k < 8; k++)
      for (const s of [-1, 1]) {
        const tall = [0.6, 0.6, 0.6, 0.6, 0.36, 0.6, 0.16, 0.24][(k + (s > 0 ? 0 : 3)) % 8];
        kit.drum(0.05, 0.06, tall, [-0.7 + k * 0.2, 0.13, s * 0.33], old, 7);
      }
    kit.box([0.86, 0.09, 0.13], [-0.4, 0.73, 0.33], old);
    kit.box([0.46, 0.09, 0.13], [-0.2, 0.73, -0.33], old);
    for (const [x, z, turn] of [
      [0.95, 0.3, 0.4],
      [1, -0.2, 1.2],
      [0.3, 0.62, 0.1],
    ])
      kit.box([0.3, 0.09, 0.09], [x, 0, z], old, turn);
    return kit.done();
  },
  /** The cathedral of Benghazi with its two domes. */
  duomo: ({ shade }: Dyes) => {
    const kit = new Kit();
    const pale = "#efe3c8";
    kit.box([1.5, 0.55, 0.7], [0, 0, 0], pale);
    kit.box([0.3, 0.42, 1], [0.1, 0, 0], pale);
    for (const x of [-0.32, 0.36]) {
      kit.drum(0.31, 0.32, 0.18, [x, 0.55, 0], pale, 14);
      kit.dome(0.32, [x, 0.73, 0], "#6f9184", 14);
      kit.drum(0.05, 0.05, 0.12, [x, 1.03, 0], pale, 6);
    }
    for (let k = 0; k < 6; k++) kit.box([0.04, 0.42, 0.05], [-0.78, 0, -0.28 + k * 0.112], pale);
    kit.box([0.1, 0.1, 0.72], [-0.79, 0.42, 0], pale);
    windows(kit, 1.5, 0.7, [0.24], 7, shade);
    return kit.done();
  },
  /** The old mud town on its rock at Siwa, melted by the rain of 1926. */
  shali: () => {
    const kit = new Kit();
    const mud = "#b98f5e";
    kit.drum(0.75, 1, 0.24, [0, 0, 0], mud, 9);
    for (let k = 0; k < 26; k++) {
      const [a, r] = [k * 2.4, 0.13 * Math.sqrt(k)];
      const tall = 0.2 + 0.5 * (1 - r / 0.75) + ((k * 7) % 5) * 0.05;
      const [w, d] = [0.13 + ((k * 3) % 4) * 0.03, 0.12 + ((k * 5) % 3) * 0.04];
      kit.box([w, tall, d], [Math.cos(a) * r, 0.2, Math.sin(a) * r], k % 3 ? mud : "#a67d4e", a);
    }
    kit.drum(0.05, 0.1, 0.6, [0.12, 0.7, 0.05], mud, 7);
    return kit.done();
  },

  // Burma and Malaya.
  /** The Shwedagon: gold, on its terrace, among small ones. */
  shwedagon: () => {
    const kit = new Kit();
    kit.drum(1.05, 1.15, 0.16, [0, 0, 0], "#e9dfc8", 8);
    kit.drum(0.72, 0.8, 0.12, [0, 0.16, 0], "#e9dfc8", 8);
    stupa(kit, 0.62, [0, 0.28, 0], GOLD);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      stupa(kit, k % 4 ? 0.07 : 0.12, [Math.cos(a) * 0.82, 0.18, Math.sin(a) * 0.82], GOLD);
    }
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const [x, z] = [Math.cos(a) * 1.05, Math.sin(a) * 1.05];
      kit.box([0.22, 0.2, 0.22], [x, 0.1, z], "#a34a34");
      hip(kit, 0.34, 0.34, [x, 0.3, z], 0.3, GOLD, 0.01);
    }
    return kit.done();
  },
  /** The palace of Mandalay: a square of red walls in a moat, with gate towers, and the gold spire within. */
  palace: () => {
    const kit = new Kit();
    kit.box([2.5, 0.015, 2.5], [0, 0, 0], "#4f7f86");
    kit.box([2.16, 0.03, 2.16], [0, 0, 0], "#8c9a5c");
    walls(kit, [2, 2], 0.18, "#a5523c", (x, z) => {
      kit.box([0.14, 0.24, 0.14], [x, 0, z], "#8a4433");
      hip(kit, 0.22, 0.22, [x, 0.24, z], 0.24, "#6b3a2e", 0.01);
    });
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      kit.box([0.2, 0.26, 0.2], [x, 0, z], "#8a4433");
      hip(kit, 0.3, 0.3, [x, 0.26, z], 0.34, "#6b3a2e", 0.01);
      kit.box([0.45, 0.03, 0.09], [x * 1.12, 0.01, z * 1.12], "#d8cdb0", a);
    }
    for (const [x, z, w] of [
      [0, 0, 0.5],
      [0.5, 0.05, 0.34],
      [-0.45, 0.2, 0.3],
      [-0.4, -0.3, 0.3],
      [0.1, 0.45, 0.32],
      [0.2, -0.45, 0.3],
    ]) {
      kit.box([w, 0.16, 0.24], [x, 0.03, z], "#9a5a3a");
      gable(kit, w, 0.24, [x, 0.19, z], 0.16, "#7a3f2f", 0.04);
    }
    for (let k = 0; k < 5; k++)
      hip(kit, 0.34 - k * 0.06, 0.34 - k * 0.06, [0, 0.3 + k * 0.13, 0], 0.16, GOLD, 0.01);
    return kit.done();
  },
  /** A white temple of Pagan under a gold spire. */
  ananda: () => {
    const kit = new Kit();
    const pale = "#ece3cd";
    kit.box([0.9, 0.36, 0.9], [0, 0, 0], pale);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const [x, z] = [Math.cos(a) * 0.62, Math.sin(a) * 0.62];
      kit.box([0.4, 0.28, 0.4], [x, 0, z], pale);
      hip(kit, 0.4, 0.4, [x, 0.28, z], 0.16, pale, 0.01);
      kit.box([0.12, 0.18, 0.42], [x, 0, z], "#6b5440", a);
    }
    for (let k = 0; k < 4; k++)
      kit.box([0.74 - k * 0.15, 0.09, 0.74 - k * 0.15], [0, 0.36 + k * 0.09, 0], pale);
    kit.drum(0.05, 0.16, 0.42, [0, 0.72, 0], GOLD, 8);
    kit.drum(0, 0.05, 0.34, [0, 1.14, 0], GOLD, 8);
    for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) stupa(kit, 0.07, [x, 0.36, z], pale);
    return kit.done();
  },
  /** One great white dome. */
  dome: () => {
    const kit = new Kit();
    for (let k = 0; k < 3; k++)
      kit.drum(0.82 - k * 0.07, 0.85 - k * 0.07, 0.07, [0, k * 0.07, 0], "#ece4d0", 16);
    kit.dome(0.62, [0, 0.21, 0], "#f3ecda", 16);
    kit.drum(0, 0.09, 0.3, [0, 0.8, 0], GOLD, 8);
    return kit.done();
  },
  /** Arcades of brick and white stone, copper domes and a clock tower: the government offices of Kuala Lumpur. */
  moorish: () => {
    const kit = new Kit();
    const copper = "#a86d43";
    kit.box([2.2, 0.42, 0.42], [0, 0, 0], "#b0644a");
    for (const y of [0.02, 0.21])
      for (let k = 0; k < 15; k++) {
        kit.box([0.08, 0.13, 0.03], [-1.02 + k * 0.146, y, 0.21], "#47352c");
        kit.box([0.03, 0.17, 0.05], [-1.09 + k * 0.146, y, 0.21], "#efe4cd");
      }
    kit.box([2.24, 0.03, 0.46], [0, 0.4, 0], "#efe4cd");
    kit.box([0.26, 1.02, 0.26], [0, 0, 0.12], "#b0644a");
    kit.box([0.14, 0.14, 0.28], [0, 0.8, 0.12], "#f5efdc");
    kit.box([0.3, 0.04, 0.3], [0, 1, 0.12], "#efe4cd");
    onion(kit, 0.13, [0, 1.04, 0.12], copper);
    for (const x of [-0.42, 0.42]) {
      kit.drum(0.13, 0.13, 0.62, [x, 0, 0.16], "#b0644a", 8);
      onion(kit, 0.13, [x, 0.62, 0.16], copper);
    }
    return kit.done();
  },
  /** The pagoda of Kek Lok Si: Chinese below, Siamese in the middle and Burmese on top. */
  keklok: ({ tile }: Dyes) => {
    const kit = new Kit();
    for (const [x, z, w] of [
      [-0.6, 0.35, 0.6],
      [0.5, 0.45, 0.7],
      [-0.65, -0.3, 0.5],
    ]) {
      kit.box([w, 0.24, 0.3], [x, 0, z], "#d9b48a");
      hip(kit, w + 0.14, 0.44, [x, 0.24, z], 0.18, tile, w * 0.6);
    }
    for (let k = 0; k < 6; k++) {
      kit.drum(0.27 - k * 0.025, 0.28 - k * 0.025, 0.2, [0, k * 0.22, -0.1], "#f0e6cc", 8);
      kit.drum(0.2 - k * 0.02, 0.34 - k * 0.027, 0.05, [0, 0.19 + k * 0.22, -0.1], "#c98a3a", 8);
    }
    stupa(kit, 0.14, [0, 1.32, -0.1], GOLD);
    return kit.done();
  },
  /** A mosque with onion domes and slim towers at its corners. */
  onions: ({ shade }: Dyes) => {
    const kit = new Kit();
    const pale = "#f2ecdd";
    kit.box([0.86, 0.36, 0.86], [0, 0, 0], pale);
    kit.drum(0.26, 0.27, 0.22, [0, 0.36, 0], pale, 12);
    onion(kit, 0.3, [0, 0.56, 0], GOLD);
    for (const x of [-0.4, 0.4])
      for (const z of [-0.4, 0.4]) {
        kit.drum(0.06, 0.07, 0.8, [x, 0, z], pale, 8);
        onion(kit, 0.085, [x, 0.8, z], GOLD);
      }
    for (const s of [-1, 1]) kit.box([0.18, 0.24, 0.02], [0, 0, s * 0.435], shade);
    return kit.done();
  },
  /** The same with black domes and a wide porch. */
  zahir: ({ shade }: Dyes) => {
    const kit = new Kit();
    const [pale, dark] = ["#f0e9d8", "#3a3d40"];
    kit.box([0.8, 0.36, 0.8], [0, 0, 0], pale);
    kit.box([1.35, 0.26, 0.5], [0, 0, 0.1], pale);
    onion(kit, 0.24, [0, 0.42, 0], dark);
    kit.drum(0.22, 0.22, 0.1, [0, 0.36, 0], pale, 12);
    for (const [x, z] of [
      [-0.58, 0.1],
      [0.58, 0.1],
      [0, 0.44],
      [0, -0.34],
    ]) {
      kit.drum(0.1, 0.1, 0.42, [x, 0, z], pale, 8);
      onion(kit, 0.12, [x, 0.42, z], dark);
    }
    minaret(kit, 0.42, -0.42, 1.05, 0.05, pale, dark);
    windows(kit, 1.35, 0.5, [0.06], 7, shade, 0.1);
    return kit.done();
  },
  /** A mosque built like a town hall of the time of Queen Victoria. */
  victorian: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    const pale = "#f1ead8";
    kit.box([1.2, 0.42, 0.7], [0, 0, 0], pale);
    hip(kit, 1.24, 0.74, [0, 0.42, 0], 0.18, tile, 0.6);
    for (const x of [-0.62, 0.62])
      for (const z of [-0.37, 0.37]) {
        kit.box([0.17, 0.62, 0.17], [x, 0, z], pale);
        kit.drum(0.07, 0.08, 0.14, [x, 0.62, z], pale, 8);
        kit.dome(0.08, [x, 0.76, z], "#7f8f9a", 8);
      }
    windows(kit, 1.2, 0.7, [0.14], 6, shade);
    return kit.done();
  },
  /** The red Dutch church of Malacca. */
  redchurch: ({ tile }: Dyes) => {
    const kit = new Kit();
    kit.box([0.55, 0.42, 1], [0, 0, 0], "#a8452f");
    const g = new Kit();
    gable(g, 1, 0.55, [0, 0, 0], 0.28, tile, 0.02, "#a8452f");
    kit.put(
      g
        .done()
        .rotateY(Math.PI / 2)
        .translate(0, 0.42, 0),
      "#a2583f",
    );
    kit.box([0.6, 0.52, 0.12], [0, 0, 0.52], "#a8452f");
    kit.box([0.16, 0.2, 0.1], [0, 0.6, 0.52], "#a8452f");
    kit.box([0.03, 0.18, 0.03], [0, 0.84, 0.52], "#f4eddb");
    kit.box([0.14, 0.26, 0.02], [0, 0, 0.585], "#f4eddb");
    return kit.done();
  },
  /** A great office of the thirties by the water, grey, with columns. */
  bank: ({ shade }: Dyes) => {
    const kit = new Kit();
    const grey = "#cfc6b2";
    kit.box([1.5, 0.95, 0.85], [0, 0, 0], grey);
    kit.box([1.58, 0.06, 0.93], [0, 0.86, 0], "#e4dcc8");
    kit.box([1.24, 0.14, 0.6], [0, 0.95, 0], grey);
    windows(kit, 1.5, 0.85, [0.12, 0.34, 0.56], 9, shade);
    for (let k = 0; k < 10; k++)
      for (const z of [-0.45, 0.45]) kit.box([0.045, 0.56, 0.05], [-0.68 + k * 0.151, 0.27, z], "#e4dcc8");
    return kit.done();
  },

  // Singapore.
  /** The Padang: a lawn by the sea, with the columns of the Municipal Building and the dome of the Supreme Court behind. */
  padang: ({ shade }: Dyes) => {
    const kit = new Kit();
    const [stone, pale, copper] = ["#c9c1ae", "#e6decb", "#6fa08c"];
    kit.box([2.3, 0.03, 1.05], [0, 0, 0.45], "#7f9a4a");
    kit.box([2.3, 0.035, 0.05], [0, 0, 0.98], pale);
    for (const [x, w] of [
      [-0.62, 1.06],
      [0.62, 0.98],
    ]) {
      kit.box([w, 0.42, 0.5], [x, 0, -0.42], stone);
      kit.box([w + 0.05, 0.05, 0.55], [x, 0.4, -0.42], pale);
      windows(kit, w, 0.5, [0.08, 0.25], 8, shade, -0.42);
      const n = 10;
      for (let k = 0; k < n; k++)
        kit.drum(0.018, 0.02, 0.32, [x + ((k + 0.5) / n - 0.5) * w * 0.8, 0.06, -0.14], pale, 6);
      kit.box([w * 0.84, 0.05, 0.1], [x, 0.38, -0.15], pale);
    }
    gable(kit, 0.4, 0.16, [0.62, 0.43, -0.16], 0.09, pale, 0.01, pale);
    kit.drum(0.17, 0.18, 0.16, [0.62, 0.45, -0.42], pale, 12);
    onion(kit, 0.19, [0.62, 0.58, -0.42], copper);
    return kit.done();
  },
  /** St. Andrew's: a white church with a thin spire. */
  whitechurch: () => {
    const kit = new Kit();
    const [wall, slate] = ["#f3efe4", "#8b8f8c"];
    kit.box([1.3, 0.26, 0.7], [0.15, 0, 0], wall);
    kit.box([1.3, 0.5, 0.36], [0.15, 0, 0], wall);
    gable(kit, 1.3, 0.36, [0.15, 0.5, 0], 0.24, slate, 0.03, wall);
    kit.box([0.28, 0.46, 0.84], [0.3, 0, 0], wall);
    for (let k = 0; k < 6; k++)
      for (const s of [-1, 1]) {
        kit.box([0.07, 0.15, 0.02], [-0.4 + k * 0.22, 0.05, s * 0.35], "#6d7a7c");
        kit.drum(0, 0.025, 0.1, [-0.29 + k * 0.22, 0.26, s * 0.34], wall, 4);
      }
    kit.box([0.32, 0.9, 0.32], [-0.62, 0, 0], wall);
    for (const x of [-0.76, -0.48])
      for (const z of [-0.14, 0.14]) kit.drum(0, 0.035, 0.2, [x, 0.9, z], wall, 4);
    kit.drum(0, 0.15, 0.85, [-0.62, 0.9, 0], wall, 8);
    return kit.done();
  },
  /** The Cathay Building of 1939, the first tower in Singapore. */
  cathay: ({ shade }: Dyes) => {
    const kit = new Kit();
    const [wall, band] = ["#d8c6a6", "#efe5cf"];
    kit.box([1, 0.42, 0.8], [0, 0, 0], wall);
    kit.box([1.04, 0.05, 0.84], [0, 0.4, 0], band);
    kit.box([0.62, 1.7, 0.46], [0.05, 0, -0.08], wall);
    kit.box([0.22, 1.95, 0.5], [-0.3, 0, -0.08], band);
    windows(kit, 0.6, 0.46, [0.52, 0.74, 0.96, 1.18, 1.4], 5, shade, -0.08);
    kit.box([0.3, 0.2, 0.3], [0.1, 1.7, -0.08], wall);
    kit.box([0.5, 0.12, 0.03], [0.1, 0.24, 0.41], "#a8483a");
    return kit.done();
  },
  /** Kallang Airport of 1937: a round grass field by the sea, a white terminal with a glass drum, and a hangar. */
  airfield: ({ iron }: Dyes) => {
    const kit = new Kit();
    const wall = "#efe8d6";
    kit.drum(1.1, 1.14, 0.03, [0, 0, 0], "#86a052", 24);
    kit.box([1.7, 0.006, 0.12], [0, 0.03, 0.1], "#a9b070");
    kit.box([0.12, 0.006, 1.7], [0, 0.03, 0.1], "#a9b070");
    kit.box([0.95, 0.15, 0.2], [0, 0.03, -0.82], wall);
    kit.drum(0.14, 0.14, 0.34, [0, 0.03, -0.8], wall, 12);
    kit.drum(0.11, 0.11, 0.08, [0, 0.37, -0.8], "#6d8b90", 12);
    kit.drum(0.13, 0.13, 0.02, [0, 0.45, -0.8], wall, 12);
    kit.box([0.5, 0.22, 0.34], [0.82, 0.03, -0.62], "#c9c1ae", -0.6);
    kit.box([0.52, 0.03, 0.36], [0.82, 0.25, -0.62], iron, -0.6);
    return kit.done();
  },
  /** A green hill with a gate, barracks, a flagstaff and a light. */
  hillfort: ({ roof }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.85, 1.15, 0.16, [0, 0, 0], "#74884a", 12);
    kit.drum(0.5, 0.85, 0.14, [0, 0.16, 0], "#7d9150", 12);
    for (const s of [-0.14, 0.14]) kit.box([0.12, 0.26, 0.16], [s, 0.14, 0.72], "#e9e2cf");
    kit.box([0.42, 0.07, 0.17], [0, 0.36, 0.72], "#e9e2cf");
    kit.box([0.5, 0.17, 0.2], [-0.12, 0.3, -0.12], "#e9e2cf");
    hip(kit, 0.58, 0.28, [-0.12, 0.47, -0.12], 0.11, roof, 0.34);
    kit.drum(0.04, 0.055, 0.4, [0.27, 0.3, 0.1], WHITE, 8);
    kit.drum(0, 0.06, 0.08, [0.27, 0.7, 0.1], "#8a3b2e", 8);
    return kit.done();
  },
  /** The naval base at Sembawang: a dry dock, a great crane, workshops and oil tanks. */
  navalbase: ({ iron, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([2.5, 0.05, 1.5], [0, 0, 0], "#bdb5a2");
    kit.box([1.7, 0.012, 0.4], [-0.2, 0.05, 0.42], "#2f4a50");
    for (const z of [0.2, 0.64]) kit.box([1.78, 0.05, 0.05], [-0.2, 0.05, z], "#d6cfbd");
    kit.box([0.06, 0.09, 0.42], [0.67, 0.05, 0.42], "#5b4a3f");
    kit.box([0.14, 0.75, 0.14], [0.95, 0.05, 0.1], iron);
    kit.box([1.05, 0.09, 0.12], [0.85, 0.8, 0.1], iron);
    kit.box([0.18, 0.14, 0.16], [1.28, 0.7, 0.1], shade);
    for (const [x, w] of [
      [-0.85, 0.62],
      [-0.12, 0.7],
    ]) {
      kit.box([w, 0.24, 0.42], [x, 0.05, -0.4], "#cfc4ad");
      for (const s of [-0.1, 0.1]) gable(kit, w, 0.21, [x, 0.29, -0.4 + s], 0.1, iron, 0.01, "#cfc4ad");
    }
    for (let k = 0; k < 4; k++)
      kit.drum(0.14, 0.14, 0.17, [0.55 + (k % 2) * 0.34, 0.05, -0.55 + (k >> 1) * 0.33], "#d9d3c4", 12);
    return kit.done();
  },
  /** Two 15-inch guns in their pits. They could turn to the land, but had few shells for that. */
  bigguns: () => {
    const kit = new Kit();
    for (const x of [-0.55, 0.55]) {
      kit.drum(0.46, 0.5, 0.06, [x, 0, 0], "#b9b19d", 14);
      kit.drum(0.34, 0.34, 0.07, [x, 0.02, 0], "#8f8a78", 14);
      kit.box([0.36, 0.2, 0.42], [x, 0.09, -0.06], "#68705a");
      kit.put(
        new THREE.CylinderGeometry(0.028, 0.05, 0.85, 8).rotateX(Math.PI / 2 - 0.16).translate(x, 0.28, 0.5),
        "#59604d",
      );
    }
    kit.box([0.34, 0.14, 0.26], [0, 0, -0.5], "#b9b19d");
    return kit.done();
  },

  // China.
  /** The Bund: the Customs House with its clock, the bank with its dome, and their neighbours. */
  bund: ({ shade }: Dyes) => {
    const kit = new Kit();
    const row: [w: number, tall: number, colour: string][] = [
      [0.42, 0.6, "#c9bda3"],
      [0.56, 0.7, "#d6ccb4"],
      [0.44, 0.78, "#bfb39a"],
      [0.36, 0.56, "#a9765c"],
      [0.4, 0.86, "#cbc0a8"],
    ];
    let x = -1.1;
    for (const [i, [w, tall, colour]] of row.entries()) {
      const at = x + w / 2;
      kit.box([w, tall, 0.5], [at, 0, 0], colour);
      kit.box([w + 0.02, 0.03, 0.53], [at, tall - 0.04, 0], "#e6ddc8");
      for (const y of [0.1, 0.27, 0.44])
        for (let k = 0; k < 4; k++)
          for (const s of [-1, 1])
            kit.box([w * 0.12, 0.1, 0.02], [at + ((k + 0.5) / 4 - 0.5) * w * 0.9, y, s * 0.25], shade);
      if (i === 1) {
        kit.drum(0.13, 0.14, 0.1, [at, tall, 0], colour, 12);
        kit.dome(0.14, [at, tall + 0.1, 0], "#b9ad94", 12);
      }
      if (i === 2) {
        kit.box([0.2, 0.5, 0.2], [at, tall, 0], colour);
        kit.box([0.12, 0.12, 0.22], [at, tall + 0.3, 0], "#f6f0de");
        kit.box([0.13, 0.12, 0.13], [at, tall + 0.5, 0], colour);
      }
      if (i === 4) hip(kit, 0.36, 0.36, [at, tall, 0], 0.4, "#4f7d6c", 0.01);
      x += w + 0.02;
    }
    return kit.done();
  },
  /** One customs house with a clock tower. */
  customs: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.1, 0.72, 0.7], [0, 0, 0], "#c9bfa8");
    kit.box([1.16, 0.05, 0.76], [0, 0.69, 0], "#e6ddc8");
    windows(kit, 1.1, 0.7, [0.1, 0.3, 0.5], 7, shade);
    kit.box([0.28, 0.48, 0.28], [0, 0.72, 0], "#c9bfa8");
    kit.box([0.17, 0.17, 0.3], [0, 0.96, 0], "#f6f0de");
    kit.drum(0.1, 0.12, 0.12, [0, 1.2, 0], "#c9bfa8", 8);
    kit.dome(0.12, [0, 1.32, 0], "#7d8f86", 8);
    return kit.done();
  },
  /** The tomb of Sun Yat-sen: white stairs up to a hall under blue tiles. */
  mausoleum: () => {
    const kit = new Kit();
    const [pale, blue] = ["#eeeae0", "#2f5f96"];
    for (let k = 0; k < 8; k++)
      kit.box([0.5 + k * 0.05, 0.05 * (k + 1), 0.14], [0, 0, 0.95 - k * 0.14], pale);
    kit.box([1.15, 0.4, 0.75], [0, 0, -0.42], pale);
    kit.box([0.72, 0.34, 0.42], [0, 0.4, -0.45], pale);
    for (const x of [-0.18, 0, 0.18]) kit.box([0.08, 0.2, 0.02], [x, 0.4, -0.235], "#4a3f36");
    hip(kit, 0.94, 0.62, [0, 0.72, -0.45], 0.16, blue, 0.5);
    kit.box([0.5, 0.12, 0.26], [0, 0.82, -0.45], pale);
    hip(kit, 0.74, 0.46, [0, 0.93, -0.45], 0.22, blue, 0.42);
    kit.box([0.3, 0.24, 0.16], [0, 0, 1.2], pale);
    hip(kit, 0.44, 0.28, [0, 0.24, 1.2], 0.1, blue, 0.2);
    return kit.done();
  },
  /** A tower of three floors with yellow roofs, as at Yochow. */
  pavilion: () => {
    const kit = new Kit();
    kit.box([1.2, 0.26, 0.9], [0, 0, 0], "#8b857b");
    for (let k = 0; k < 3; k++) {
      const w = 0.74 - k * 0.15;
      kit.box([w, 0.22, w * 0.8], [0, 0.26 + k * 0.3, 0], "#9a4a34");
      hip(
        kit,
        w + 0.3,
        w * 0.8 + 0.3,
        [0, 0.46 + k * 0.3, 0],
        k > 1 ? 0.3 : 0.14,
        "#c2963c",
        k > 1 ? 0.12 : w,
      );
    }
    return kit.done();
  },

  // Holland.
  /** The arch of a great road bridge over its deck. One long, laid along x. */
  bigarch: ({ mole }: Dyes) => {
    const kit = new Kit();
    const steel = "#6f7f78";
    const n = 12;
    for (const z of [-0.12, 0.12]) {
      let was: [number, number] | null = null;
      for (let k = 0; k <= n; k++) {
        const t = (k / n) * 2 - 1;
        const at: [number, number] = [t * 0.4, 0.26 * (1 - t * t) + 0.01];
        if (was) {
          const [dx, dy] = [at[0] - was[0], at[1] - was[1]];
          const g = new THREE.BoxGeometry(Math.hypot(dx, dy) * 1.06, 0.022, 0.022).rotateZ(
            Math.atan2(dy, dx),
          );
          kit.put(g.translate((at[0] + was[0]) / 2, (at[1] + was[1]) / 2, z), steel);
        }
        if (k % 2 === 0) kit.box([0.007, at[1], 0.007], [at[0], 0, z], steel);
        was = at;
      }
    }
    for (const x of [-0.18, 0, 0.18])
      kit.box([0.014, 0.014, 0.25], [x, 0.26 * (1 - (x / 0.4) ** 2), 0], steel);
    for (const x of [-0.43, 0.43])
      for (const z of [-0.13, 0.13]) kit.box([0.06, 0.24, 0.06], [x, -0.16, z], mole);
    return kit.done();
  },
  /** A great church of the Middle Ages: a tall nave, buttresses and a tower at the west. */
  gothic: () => {
    const kit = new Kit();
    const [wall, slate] = ["#b5a88e", "#5d666b"];
    kit.box([1.35, 0.3, 0.74], [0.2, 0, 0], wall);
    kit.box([1.3, 0.62, 0.36], [0.2, 0, 0], wall);
    gable(kit, 1.3, 0.36, [0.2, 0.62, 0], 0.3, slate, 0.03, wall);
    kit.box([0.32, 0.6, 0.86], [0.42, 0, 0], wall);
    for (let k = 0; k < 6; k++)
      for (const s of [-1, 1]) {
        const x = -0.36 + k * 0.23;
        kit.box([0.05, 0.42, 0.06], [x, 0, s * 0.39], wall);
        kit.drum(0, 0.03, 0.12, [x, 0.42, s * 0.39], wall, 4);
        kit.box([0.08, 0.26, 0.37], [x + 0.1, 0.32, 0], "#4b5357");
      }
    kit.box([0.4, 1.15, 0.4], [-0.62, 0, 0], wall);
    kit.box([0.13, 0.34, 0.42], [-0.62, 0.72, 0], "#4b5357");
    for (const x of [-0.8, -0.44])
      for (const z of [-0.18, 0.18]) kit.drum(0, 0.045, 0.22, [x, 1.15, z], wall, 4);
    kit.drum(0.13, 0.15, 0.26, [-0.62, 1.15, 0], wall, 8);
    kit.drum(0, 0.15, 0.3, [-0.62, 1.41, 0], slate, 8);
    return kit.done();
  },

  // Russia and its neighbours.
  /** The Kremlin: red walls with green spires, white churches with gold domes, and the tall bell tower. */
  kremlin: () => {
    const kit = new Kit();
    const spire = (x: number, z: number, tall: number) => {
      kit.box([0.17, tall, 0.17], [x, 0, z], BRICK);
      kit.box([0.12, 0.14, 0.12], [x, tall, z], BRICK);
      hip(kit, 0.18, 0.18, [x, tall + 0.14, z], 0.32, "#4f7a62", 0.01);
    };
    walls(kit, [2, 1.6], 0.2, BRICK, (x, z) => spire(x, z, 0.34));
    for (const [x, z] of [
      [1, 0.1],
      [-1, -0.1],
      [-0.3, 0.8],
      [0.4, 0.8],
      [0.1, -0.8],
    ])
      spire(x, z, x === 1 ? 0.52 : 0.3);
    // Senate and Great Palace.
    kit.box([0.6, 0.3, 0.36], [0.45, 0, -0.35], "#d9b75f");
    kit.dome(0.13, [0.45, 0.3, -0.35], "#6b9a7a", 10);
    kit.box([0.85, 0.28, 0.26], [-0.45, 0, 0.45], "#e0bb68");
    hip(kit, 0.9, 0.3, [-0.45, 0.28, 0.45], 0.1, "#6b9a7a", 0.7);
    for (const [x, z] of [
      [-0.1, 0],
      [-0.42, 0.02],
      [-0.2, -0.36],
    ]) {
      kit.box([0.26, 0.32, 0.24], [x, 0, z], "#f4efe2");
      onion(kit, 0.08, [x, 0.36, z], GOLD);
      for (const dx of [-0.09, 0.09])
        for (const dz of [-0.08, 0.08]) onion(kit, 0.045, [x + dx, 0.32, z + dz], GOLD);
    }
    kit.drum(0.08, 0.1, 0.72, [0.16, 0, 0.06], "#f4efe2", 8);
    onion(kit, 0.09, [0.16, 0.72, 0.06], GOLD);
    return kit.done();
  },
  /** St. Basil's: a tent of brick among domes that are all different. */
  basil: () => {
    const kit = new Kit();
    kit.box([0.95, 0.16, 0.95], [0, 0, 0], "#efe6d6");
    kit.drum(0.16, 0.2, 0.62, [0, 0.1, 0], BRICK, 8);
    kit.drum(0.05, 0.17, 0.5, [0, 0.72, 0], "#b0674c", 8);
    onion(kit, 0.07, [0, 1.2, 0], GOLD);
    const dyes = ["#3f7f5a", "#b8453a", "#3f6fa0", "#c79a3a", "#5f8f3f", "#a8433c", "#466f9c", "#d0a03c"];
    dyes.forEach((colour, k) => {
      const a = (k / 8) * Math.PI * 2;
      const tall = k % 2 ? 0.36 : 0.56;
      const r = k % 2 ? 0.1 : 0.125;
      const [x, z] = [Math.cos(a) * 0.36, Math.sin(a) * 0.36];
      kit.drum(r * 0.75, r, tall, [x, 0.1, z], k % 2 ? "#efe6d6" : BRICK, 8);
      onion(kit, r, [x, 0.1 + tall, z], colour);
    });
    return kit.done();
  },
  /** A walled fort of brick with towers and one cathedral, as at Tula and Smolensk. */
  oldfort: () => {
    const kit = new Kit();
    walls(kit, [1.8, 1.3], 0.24, BRICK, (x, z) => {
      kit.drum(0.13, 0.14, 0.36, [x, 0, z], BRICK, 9);
      kit.drum(0, 0.17, 0.26, [x, 0.36, z], "#7b6a55", 9);
    });
    for (const s of [-1, 1]) {
      kit.box([0.22, 0.4, 0.22], [0, 0, s * 0.65], BRICK);
      hip(kit, 0.28, 0.28, [0, 0.4, s * 0.65], 0.24, "#7b6a55", 0.01);
    }
    kit.box([0.5, 0.46, 0.4], [0, 0, 0], "#dfe6dc");
    onion(kit, 0.13, [0, 0.54, 0], GOLD);
    kit.drum(0.1, 0.1, 0.1, [0, 0.45, 0], "#dfe6dc", 8);
    for (const x of [-0.17, 0.17]) for (const z of [-0.13, 0.13]) onion(kit, 0.07, [x, 0.46, z], "#4d5a63");
    return kit.done();
  },
  /** The fortress of Brest: brick barracks in a ring on an island, and outworks round it. */
  starfort: () => {
    const kit = new Kit();
    const red = "#a65a42";
    kit.drum(1.12, 1.2, 0.05, [0, 0, 0], "#6f8f8c", 8);
    kit.drum(0.88, 0.95, 0.09, [0, 0, 0], "#8d8f58", 8);
    for (let k = 0; k < 14; k++) {
      if (k === 3 || k === 10) continue;
      const a = (k / 14) * Math.PI * 2;
      kit.box([0.1, 0.24, 0.3], [Math.cos(a) * 0.66, 0.08, Math.sin(a) * 0.66], red, -a);
      kit.box([0.12, 0.03, 0.31], [Math.cos(a) * 0.66, 0.32, Math.sin(a) * 0.66], "#6b5c50", -a);
    }
    for (const k of [3, 10]) {
      const a = (k / 14) * Math.PI * 2;
      for (const s of [-0.16, 0.16])
        kit.drum(0.06, 0.07, 0.44, [Math.cos(a + s) * 0.66, 0.08, Math.sin(a + s) * 0.66], red, 8);
    }
    kit.box([0.4, 0.3, 0.3], [0.05, 0.08, 0], "#e2d3b0");
    kit.dome(0.12, [0.05, 0.38, 0], "#6f8f7a", 10);
    return kit.done();
  },
  /** A brick church with a very tall spire in three steps, as at Riga. */
  spire: () => {
    const kit = new Kit();
    kit.box([1, 0.46, 0.52], [0.25, 0, 0], BRICK);
    gable(kit, 1, 0.52, [0.25, 0.46, 0], 0.4, "#8a5140", 0.03, BRICK);
    kit.box([0.36, 0.95, 0.36], [-0.42, 0, 0], BRICK);
    let y = 0.95;
    for (const r of [0.18, 0.13, 0.085]) {
      kit.drum(r * 0.7, r, 0.12, [-0.42, y, 0], "#5f7f74", 8);
      kit.drum(r * 0.55, r * 0.55, 0.14, [-0.42, y + 0.12, 0], "#5a5148", 8);
      y += 0.26;
    }
    kit.drum(0, 0.07, 0.42, [-0.42, y, 0], "#5f7f74", 8);
    return kit.done();
  },
  /** A round tower on its green hill, as at Vilnius. */
  hilltower: () => {
    const kit = new Kit();
    kit.drum(0.3, 0.85, 0.42, [0, 0, 0], "#7c8a4a", 12);
    kit.drum(0.17, 0.2, 0.46, [0, 0.4, 0], BRICK, 8);
    kit.drum(0.19, 0.19, 0.05, [0, 0.84, 0], BRICK, 8);
    kit.box([0.012, 0.3, 0.012], [0, 0.89, 0], "#4b4d4e");
    return kit.done();
  },

  // Kyushu.
  /** The stone walls of Kumamoto. The great keep burned in 1877, and one turret was left. */
  castle: ({ tile }: Dyes) => {
    const kit = new Kit();
    const stone = "#7d7a72";
    const tier = (r: number, foot: number, tall: number, x: number, z: number, y = 0) => {
      const g = new THREE.CylinderGeometry(r * Math.SQRT2, foot * Math.SQRT2, tall, 4).rotateY(Math.PI / 4);
      kit.put(g.translate(x, y + tall / 2, z), stone, 0.85);
    };
    tier(0.86, 0.98, 0.24, 0, 0);
    tier(0.44, 0.54, 0.24, 0.24, 0.18, 0.24);
    tier(0.24, 0.3, 0.2, -0.5, -0.46, 0.24);
    for (let k = 0; k < 3; k++) {
      const w = 0.42 - k * 0.1;
      kit.box([w, 0.15, w * 0.9], [-0.5, 0.44 + k * 0.19, -0.46], k ? "#efe9db" : "#4a4038");
      hip(kit, w + 0.16, w * 0.9 + 0.16, [-0.5, 0.57 + k * 0.19, -0.46], k > 1 ? 0.2 : 0.09, tile, w * 0.8);
    }
    return kit.done();
  },
  /** A shrine behind its red gate. */
  shrine: () => {
    const kit = new Kit();
    const [red, bark] = ["#c2452c", "#6a5745"];
    for (const x of [-0.27, 0.27]) kit.drum(0.032, 0.042, 0.62, [x, 0, 0.72], red, 8);
    kit.box([0.82, 0.055, 0.075], [0, 0.62, 0.72], red);
    kit.box([0.88, 0.03, 0.1], [0, 0.67, 0.72], "#3c3632");
    kit.box([0.64, 0.045, 0.05], [0, 0.47, 0.72], red);
    kit.box([0.3, 0.012, 0.8], [0, 0, 0.35], "#cfc7b4");
    for (const [w, z, tall] of [
      [0.8, -0.05, 0.24],
      [0.55, -0.5, 0.3],
    ]) {
      kit.box([w, 0.07, 0.42], [0, 0, z], "#a39c8c");
      kit.box([w * 0.88, tall, 0.32], [0, 0.07, z], red);
      gable(kit, w * 0.9, 0.36, [0, 0.07 + tall, z], 0.26, bark, 0.12, red);
      for (const x of [-1, 1]) kit.box([0.02, 0.18, 0.02], [x * w * 0.47, 0.32 + tall, z], "#d6b04c");
    }
    return kit.done();
  },
  /** The wooden church of Oura at Nagasaki. */
  oura: () => {
    const kit = new Kit();
    const pale = "#efe9da";
    kit.box([1, 0.4, 0.5], [0.12, 0, 0], pale);
    gable(kit, 1, 0.5, [0.12, 0.4, 0], 0.32, "#55595c", 0.04, pale);
    kit.box([0.3, 0.72, 0.56], [-0.45, 0, 0], pale);
    hip(kit, 0.34, 0.34, [-0.45, 0.72, 0], 0.6, "#55595c", 0.01);
    for (let k = 0; k < 5; k++) kit.box([0.07, 0.24, 0.52], [-0.15 + k * 0.17, 0.1, 0], "#5d7f9c");
    return kit.done();
  },

  // Luzon.
  /** Intramuros, the old Spanish city: low thick walls with a bastion at each corner, and red roofs inside. */
  intramuros: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    const wall = "#8d8672";
    walls(kit, [1.7, 1.15], 0.2, wall, (x, z) => {
      kit.drum(0.19, 0.23, 0.2, [x, 0, z], wall, 5);
    });
    for (const s of [-1, 1]) {
      kit.box([0.3, 0.3, 0.12], [0, 0, s * 0.58], "#a59c84");
      kit.box([0.12, 0.18, 0.13], [0, 0, s * 0.585], shade);
    }
    for (const z of [-0.28, 0.02, 0.32])
      for (const x of [-0.5, 0, 0.5]) {
        if (x === 0 && z > 0) continue;
        kit.box([0.36, 0.2, 0.17], [x, 0, z], "#e2d5b8");
        hip(kit, 0.4, 0.21, [x, 0.2, z], 0.1, tile, 0.2);
      }
    // One of its seven churches: San Agustin, which stands today.
    kit.box([0.22, 0.32, 0.4], [0, 0, 0.24], "#cfbf9f");
    gable(kit, 0.4, 0.22, [0, 0.32, 0.24], 0.12, tile, 0.02, "#cfbf9f");
    kit.box([0.1, 0.5, 0.1], [0.14, 0, 0.42], "#d9cbaa");
    return kit.done();
  },
  /** Manila Cathedral as it stood from 1879 to 1945: a long stone church with a dome over the crossing. */
  manilacathedral: ({ shade }: Dyes) => {
    const kit = new Kit();
    const [wall, lead] = ["#d3c4a3", "#8d9a94"];
    kit.box([1.4, 0.5, 0.62], [0, 0, 0], wall);
    gable(kit, 1.4, 0.4, [0, 0.5, 0], 0.22, "#a9654a", 0.02, wall);
    kit.box([0.36, 0.62, 0.92], [0.3, 0, 0], wall);
    kit.box([0.1, 0.72, 0.66], [-0.7, 0, 0], "#e4d8bb");
    kit.drum(0, 0.2, 0.16, [-0.7, 0.72, 0], "#e4d8bb", 4);
    for (const z of [-0.2, 0, 0.2]) kit.box([0.02, 0.3, 0.12], [-0.76, 0, z], shade);
    kit.drum(0.19, 0.19, 0.2, [0.3, 0.68, 0], wall, 8);
    onion(kit, 0.21, [0.3, 0.88, 0], lead);
    return kit.done();
  },
  /** Malinta Hill on Corregidor, with the mouth of the tunnel and the tram line that ran through it. */
  malinta: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.42, 0.95, 0.5, [0, 0, 0], "#66753f", 9);
    kit.drum(0.12, 0.42, 0.16, [0, 0.5, 0], "#728248", 9);
    kit.box([0.5, 0.32, 0.4], [0, 0, 0.72], "#bdb5a0");
    kit.box([0.56, 0.06, 0.44], [0, 0.32, 0.72], "#d2cab4");
    kit.box([0.26, 0.24, 0.02], [0, 0, 0.93], shade);
    for (const x of [-0.05, 0.05]) kit.box([0.02, 0.012, 0.5], [x, 0, 1.15], "#5d5a52");
    return kit.done();
  },
};

/** Which shape stands for a name on the map (see `name` in data/<theatre>/map.toml), how big it is, and the way it faces.
 * `bridge` lays it over the nearest road
 * bridge, `apart` keeps the houses that far away, and `town` puts it in a town that does not lie
 * where it should, because it had to be by the sea, or whose map is too small for all it has. */
type Landmark = {
  shape:
    | keyof typeof MONUMENTS
    | keyof typeof NORTH_MONUMENTS
    | keyof typeof NORTH_HOUSES
    | keyof typeof VIETNAM
    | keyof typeof TAIGA_MONUMENTS
    | keyof typeof PEAT_MONUMENTS
    | keyof typeof BOCAGE_MONUMENTS
    | keyof typeof GULF_MONUMENTS
    | keyof typeof GRENADA_MONUMENTS
    | keyof typeof IWO_MONUMENTS
    | keyof typeof HINDUKUSH_MONUMENTS
    | keyof typeof ISLAND_MONUMENTS
    | keyof typeof UPLAND_MONUMENTS
    | keyof typeof RHINELAND_MONUMENTS
    | keyof typeof STONY_MONUMENTS
    | keyof typeof AEGEAN_MONUMENTS
    | "pagoda"
    | "domes";
  size: number;
  turn?: number;
  bridge?: true;
  apart?: number;
  town?: string;
  /** What takes its place once half of its quarter lies in ruins. */
  ruin?: keyof typeof STONY_MONUMENTS;
  /** From the middle of that town, in hexes. */
  off?: [east: number, south: number];
};
export const LANDMARKS: Record<string, Landmark> = {
  "Cologne Cathedral": { shape: "koelnerdom", size: 0.24, town: "Cologne", off: [-0.75, 0.05] },
  "Ludendorff Bridge": { shape: "ludendorff", size: 1, bridge: true },
  "Krupp works": { shape: "kruppwerk", size: 0.19, town: "Essen", off: [-0.42, 0.04] },
  Zollverein: { shape: "zollverein", size: 0.19, town: "Essen", off: [0.34, -0.4], turn: 0.3 },
  "Monument to the Battle of the Nations": { shape: "voelki", size: 0.2, town: "Leipzig", off: [0.42, 0.45] },
  "Mental hospital": { shape: "wards", size: 0.15, turn: 0.5 },
  "Point Alpha": { shape: "alpha", size: 0.13, turn: 0.2 },
  Wartburg: { shape: "wartburg", size: 0.17, turn: -0.4 },
  "Fulda Cathedral": { shape: "fuldadom", size: 0.17, town: "Fulda", off: [-0.12, -0.12] },
  "Frankfurt towers": { shape: "banken", size: 0.2, town: "Frankfurt", off: [-0.16, 0.02] },
  Marienberg: { shape: "marienberg", size: 0.17, town: "Würzburg", off: [-0.42, 0.12] },
  "Deutsches Eck": { shape: "eck", size: 0.13, town: "Koblenz", off: [0.16, -0.12] },
  "Bala Hissar": { shape: "balahissar", size: 0.17, town: "Kabul", off: [0.16, 0.16], turn: 0.3 },
  "Tajbeg Palace": { shape: "tajbeg", size: 0.12, town: "Kabul", off: [-0.42, 0.42] },
  "Citadel of Herat": { shape: "ikhtiyar", size: 0.16, town: "Herat", off: [-0.06, -0.14] },
  "Musalla of Herat": { shape: "musalla", size: 0.15, town: "Herat", off: [-0.12, -0.5] },
  "Blue Mosque": { shape: "blueshrine", size: 0.17, town: "Mazar-i-Sharif", off: [0.02, 0.02] },
  "Salang Tunnel": { shape: "tunnel", size: 0.24, apart: 0.04 },
  "Buddhas of Bamyan": { shape: "bamyancliff", size: 0.2, apart: 0.05 },
  "Kuwait Towers": { shape: "towers", size: 0.2, apart: 0.06 },
  "Telecom tower": { shape: "shaft", size: 0.17 },
  "Ziggurat of Ur": { shape: "ziggurat", size: 0.24, turn: 0.7 },
  "Mina al Ahmadi": { shape: "refinery", size: 0.2, apart: 0.05 },
  "Pyramids of Giza": { shape: "pyramids", size: 0.4, apart: 0.14 },
  "Cairo Citadel": { shape: "citadel", size: 0.2 },
  "Fort Qaitbay": { shape: "keep", size: 0.15 },
  "Marble Arch": { shape: "arch", size: 0.24, turn: 0.7 },
  "Ruins of Cyrene": { shape: "temple", size: 0.19, turn: 0.3 },
  "Benghazi Cathedral": { shape: "duomo", size: 0.17 },
  Shali: { shape: "shali", size: 0.24 },
  "Shwedagon Pagoda": { shape: "shwedagon", size: 0.25 },
  "Mandalay Palace": { shape: "palace", size: 0.24 },
  "Temples of Pagan": { shape: "ananda", size: 0.24 },
  "Kaunghmudaw Pagoda": { shape: "dome", size: 0.2 },
  "Shwesandaw Pagoda": { shape: "shwedagon", size: 0.14 },
  "Government Offices": { shape: "moorish", size: 0.18 },
  "Kek Lok Si": { shape: "keklok", size: 0.19 },
  "Zahir Mosque": { shape: "zahir", size: 0.19 },
  "Ubudiah Mosque": { shape: "onions", size: 0.18 },
  "Christ Church": { shape: "redchurch", size: 0.17 },
  "Fullerton Building": { shape: "bank", size: 0.13, town: "Singapore", off: [0.36, 0.44], turn: 0.5 },
  "The Padang": { shape: "padang", size: 0.2, town: "Singapore", off: [0.5, 0.2], turn: 0.8 },
  "St. Andrew's Cathedral": {
    shape: "whitechurch",
    size: 0.13,
    town: "Singapore",
    off: [0.3, -0.05],
    turn: 0.8,
  },
  "Cathay Building": { shape: "cathay", size: 0.13, town: "Singapore", off: [0.05, -0.4] },
  "Fort Canning": { shape: "hillfort", size: 0.17, town: "Singapore", off: [-0.62, -0.08] },
  "Kallang Airport": { shape: "airfield", size: 0.17, town: "Singapore", off: [1.0, -0.3], turn: 0.4 },
  "Naval Base": { shape: "navalbase", size: 0.24, turn: Math.PI },
  "Admiralty oil tanks": { shape: "oiltanks", size: 0.24, turn: 0.3 },
  "Kranji oil tanks": { shape: "oiltanks", size: 0.2, turn: -0.5 },
  "Normanton oil tanks": { shape: "oiltanks", size: 0.2, turn: 0.9 },
  "Pulau Bukum": { shape: "oiltanks", size: 0.24 },
  "Ford Factory": { shape: "fordworks", size: 0.17, turn: -0.3 },
  "Johore Battery": { shape: "bigguns", size: 0.2, turn: 1.2 },
  "Buona Vista Battery": { shape: "bigguns", size: 0.18, turn: -0.3 },
  "Abu Bakar Mosque": { shape: "victorian", size: 0.15 },
  "Arnhem Bridge": { shape: "bigarch", size: 1, bridge: true },
  "Nijmegen Bridge": { shape: "bigarch", size: 1, bridge: true },
  "St. Eusebius": { shape: "gothic", size: 0.17 },
  "St. John's Cathedral": { shape: "gothic", size: 0.19 },
  "The Bund": { shape: "bund", size: 0.2, town: "Shanghai" },
  "Hankow Customs House": { shape: "customs", size: 0.16, town: "Hankow" },
  "Sun Yat-sen Mausoleum": { shape: "mausoleum", size: 0.2 },
  "Six Harmonies Pagoda": { shape: "pagoda", size: 0.19 },
  "Tiger Hill Pagoda": { shape: "pagoda", size: 0.16 },
  "Zhenfeng Pagoda": { shape: "pagoda", size: 0.18 },
  "Yochow Tower": { shape: "pavilion", size: 0.18 },
  Kremlin: { shape: "kremlin", size: 0.26 },
  "St. Basil's": { shape: "basil", size: 0.18 },
  "Smolensk Fortress": { shape: "oldfort", size: 0.2 },
  "Tula Kremlin": { shape: "oldfort", size: 0.17 },
  "Brest Fortress": { shape: "starfort", size: 0.26 },
  "Gediminas Tower": { shape: "hilltower", size: 0.2 },
  "St. Peter's Church": { shape: "spire", size: 0.19 },
  "St. Sophia's": { shape: "domes", size: 0.16 },
  "Assumption Cathedral": { shape: "domes", size: 0.16 },
  "Kumamoto Castle": { shape: "castle", size: 0.22 },
  "Oura Church": { shape: "oura", size: 0.15 },
  "Kirishima Shrine": { shape: "shrine", size: 0.2 },
  "Aoshima Shrine": { shape: "shrine", size: 0.17 },
  "Udo Shrine": { shape: "shrine", size: 0.17 },
  "Takachiho Shrine": { shape: "shrine", size: 0.17 },
  "Usa Shrine": { shape: "shrine", size: 0.2 },
  "Dazaifu Shrine": { shape: "shrine", size: 0.17 },
  "South Gate": { shape: "namdaemun", size: 0.17 },
  Capitol: { shape: "capitol", size: 0.17 },
  "Suwon Fortress": { shape: "hwaseong", size: 0.2 },
  "Taedong Gate": { shape: "gatehouse", size: 0.2 },
  "Pulguk Temple": { shape: "sachal", size: 0.2 },
  "Haein Temple": { shape: "sachal", size: 0.2 },
  "Chateau Frontenac": { shape: "frontenac", size: 0.2 },
  "Citadelle of Quebec": { shape: "citadelle", size: 0.16 },
  "Quebec Bridge": { shape: "cantilever", size: 1, bridge: true },
  "Parliament Hill": { shape: "parliament", size: 0.19 },
  "Horseshoe Falls": { shape: "falls", size: 0.17, turn: 3.6 },
  "Halifax Citadel": { shape: "halifaxCitadel", size: 0.13 },
  "Notre-Dame Church": { shape: "twintowers", size: 0.18 },
  "Fort Henry": { shape: "citadelle", size: 0.11 },
  "Fort Ticonderoga": { shape: "citadelle", size: 0.12 },
  "Massachusetts State House": { shape: "statehouse", size: 0.18 },
  "Copper Cliff Smelter": { shape: "smelter", size: 0.17 },
  "Hue Citadel": { shape: "huecitadel", size: 0.26, apart: 0.04 },
  "Quang Tri Citadel": { shape: "qtcitadel", size: 0.26, apart: 0.03 },
  "Thien Mu Pagoda": { shape: "thienmu", size: 0.15 },
  "My Son Temples": { shape: "myson", size: 0.2 },
  "Po Nagar Towers": { shape: "cham", size: 0.17 },
  "Banh It Towers": { shape: "cham", size: 0.18 },
  "Saigon Cathedral": { shape: "notredame", size: 0.13, town: "Saigon", off: [0.02, -0.3] },
  "Independence Palace": {
    shape: "palace66",
    size: 0.13,
    town: "Saigon",
    off: [-0.36, -0.12],
    turn: Math.PI / 2,
  },
  "Cao Dai Temple": { shape: "caodai", size: 0.17, turn: 0.4 },
  "Kontum Cathedral": { shape: "woodchurch", size: 0.12 },
  "Rong House": { shape: "rong", size: 0.13 },
  "Viipuri Castle": { shape: "viipuriCastle", size: 0.17 },
  Olavinlinna: { shape: "olavinlinna", size: 0.16 },
  "Helsinki Cathedral": { shape: "suurkirkko", size: 0.17 },
  "St. Isaac's Cathedral": { shape: "isaac", size: 0.18 },
  "Valaam Monastery": { shape: "valaam", size: 0.17 },
  Intramuros: { shape: "intramuros", size: 0.2, town: "Manila", off: [-0.02, 0.12], turn: 0.35 },
  "Manila Cathedral": { shape: "manilacathedral", size: 0.13, town: "Manila", off: [0.3, -0.35] },
  "Malinta Tunnel": { shape: "malinta", size: 0.13 },
  Topside: { shape: "bigguns", size: 0.13, turn: 0.4 },
  "Clark Field": { shape: "airfield", size: 0.2, turn: 0.5 },
  "Fort McKinley": { shape: "hillfort", size: 0.15 },
  "Christ Church Cathedral": { shape: "whalebone", size: 0.13, town: "Stanley", off: [0.05, -0.2] },
  "Cape Pembroke Light": { shape: "pembroke", size: 0.15 },
  "Mont-Saint-Michel": { shape: "michel", size: 0.2, turn: 0.2 },
  "Pointe du Hoc": { shape: "hoc", size: 0.17 },
  "Abbaye aux Hommes": { shape: "hommes", size: 0.17, town: "Caen", off: [-0.42, 0.05] },
  "Bayeux Cathedral": { shape: "bayeux", size: 0.17, town: "Bayeux", off: [0.1, 0.14] },
  Badia: { shape: "abbazia", ruin: "macerie", size: 0.3, town: "Abbey of Monte Cassino", off: [0, 0] },
  "Rocca Janula": { shape: "rocca", ruin: "roccarotta", size: 0.17, town: "Castle Hill", off: [0, 0] },
  "Pegasus Bridge": { shape: "pegasus", size: 0.2, bridge: true },
  "Harbour lighthouse": { shape: "faros", size: 0.17, town: "Chania", off: [0.02, -0.3], turn: 0.2 },
  Koules: { shape: "koules", size: 0.15, town: "Heraklion", off: [0.1, -0.34], turn: 0.1 },
  Fortezza: { shape: "fortezza", size: 0.2, town: "Rethymno", off: [-0.22, -0.2], turn: 0.15 },
  "Arkadi Monastery": { shape: "arkadi", size: 0.18, town: "Arkadi", off: [0.2, 0.1] },
  "Agia Prison": { shape: "fylaki", size: 0.17, town: "Agia prison", off: [0.1, 0.05], turn: 0.4 },
  "Palace of Knossos": { shape: "knossos", size: 0.2, town: "Knossos", off: [0.16, 0.1], turn: 0.1 },
  "Olive oil factory": { shape: "factory", size: 0.16, town: "Stavromenos", off: [0.1, 0.05] },
  "Glider landing": { shape: "gliders", size: 0.3, apart: 0.04, turn: 0.5 },
};
