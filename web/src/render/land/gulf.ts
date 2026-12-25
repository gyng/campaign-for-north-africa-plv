// Kuwait and the south of Iraq in 1991. A house is about one wide, with its door to the south, and white takes the colour of
// the copy. The Kuwait Towers opened in 1979: the tallest is 187 metres high with two globes on it, the second 147 with one, and
// the third 113 with none. The telecommunications tower was a bare shaft of concrete with a crane when Iraq came, and nobody
// worked on it until the war was over. The ziggurat of Ur is 64 by 45 metres at its foot, and its lowest step was rebuilt in
// the 1980s. All after their articles in Wikipedia.
import * as THREE from "three";
import type { Dyes } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [CONCRETE, PALE, TAR, STEEL, SAND] = ["#c9c1ae", "#e6dfcd", "#6f6c66", "#a9aca8", "#d8bf8f"];
const [BLUE, TEAL] = ["#4f8fa8", "#6fa79c"];

/** A globe covered in enamelled plates, blue, green and grey, in rings. */
function globe(kit: Kit, r: number, x: number, y: number, z: number) {
  const rings = [BLUE, "#7fa9b2", TEAL, "#5b97ad", "#8bb3ae", BLUE];
  rings.forEach((colour, i) => {
    const [a, b] = [i, i + 1].map((k) => (k / rings.length) * Math.PI);
    const g = new THREE.SphereGeometry(r, 14, 2, 0, Math.PI * 2, a, b - a);
    kit.put(g.translate(x, y, z), colour, 0.9, true);
  });
}

export const GULF_HOUSES = {
  /** Flats of concrete, five floors, with a balcony for each. */
  estate: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([1.0, 1.9, 0.7], [0, 0, 0]).box([0.88, 0.02, 0.58], [0, 1.9, 0], CONCRETE);
    for (let y = 0; y < 5; y++)
      for (const s of [-1, 1]) {
        kit.box([0.86, 0.15, 0.02], [0, 0.14 + y * 0.36, s * 0.351], shade);
        kit.box([0.9, 0.05, 0.1], [0, 0.05 + y * 0.36, s * 0.38], PALE);
      }
    kit.box([0.22, 0.2, 0.22], [-0.25, 1.9, 0.05]).drum(0.09, 0.09, 0.16, [0.3, 1.92, -0.1], STEEL, 8);
    return kit.done();
  },
  /** A house behind its wall, as the well-to-do of Kuwait built them. */
  walled: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.8, 0.85, 0.64], [0, 0, -0.1]).box([0.7, 0.02, 0.54], [0, 0.85, -0.1], CONCRETE);
    for (const y of [0.18, 0.58])
      for (const x of [-0.24, 0, 0.24]) kit.box([0.11, 0.2, 0.02], [x, y, 0.225], shade);
    for (const x of [-0.3, 0.3]) kit.box([0.06, 0.86, 0.06], [x, 0, 0.3]);
    kit.box([0.72, 0.05, 0.16], [0, 0.82, 0.28]);
    for (const s of [-1, 1]) kit.box([0.04, 0.24, 1.16], [s * 0.6, 0, 0]);
    kit.box([1.24, 0.24, 0.04], [0, 0, -0.58]).box([0.46, 0.24, 0.04], [-0.38, 0, 0.58]);
    kit.box([0.46, 0.24, 0.04], [0.38, 0, 0.58]);
    return kit.done();
  },
  /** A shelter for one aircraft, thick enough for most bombs. The new ones went through it. */
  shelter: () => {
    const kit = new Kit();
    const arch = [0, 1, 2, 3, 4, 5, 6].map((i): [number, number] => {
      const t = (i / 6) * Math.PI;
      return [Math.cos(t) * 0.5, Math.sin(t) * 0.42];
    });
    for (let i = 0; i < 6; i++) {
      const [[a, y0], [b, y1]] = [arch[i], arch[i + 1]];
      kit.face([a, y0, 0.6], [a, y0, -0.6], [b, y1, -0.6], CONCRETE);
      kit.face([a, y0, 0.6], [b, y1, -0.6], [b, y1, 0.6], CONCRETE);
      kit.face([0, 0, 0.6], [a, y0, 0.6], [b, y1, 0.6], "#4a4741");
      kit.face([0, 0, -0.6], [b, y1, -0.6], [a, y0, -0.6], CONCRETE);
    }
    kit.box([1.2, 0.03, 0.5], [0, 0, 0.85], TAR);
    return kit.done();
  },
  /** One runway, a way beside it, and a tower. */
  runway: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([5.2, 0.012, 0.42], [0, 0, 0], TAR).box([4.4, 0.01, 0.2], [0, 0, 0.85], TAR);
    for (const x of [-2.1, 0, 2.1]) kit.box([0.18, 0.011, 0.9], [x, 0, 0.42], TAR);
    for (let k = -6; k <= 6; k++) kit.box([0.2, 0.016, 0.025], [k * 0.38, 0, 0], PALE);
    // Holes that bombs had made in it, and the earth thrown up round them.
    for (const [x, z] of [
      [-1.25, 0.05],
      [0.75, -0.08],
      [1.6, 0.1],
    ])
      kit.drum(0.06, 0.15, 0.03, [x, 0.004, z], SAND, 9).drum(0.05, 0.06, 0.004, [x, 0.032, z], "#54493a", 8);
    kit.box([0.16, 0.5, 0.16], [0.5, 0, 1.4], PALE).box([0.26, 0.12, 0.26], [0.5, 0.5, 1.4], shade);
    kit.box([0.7, 0.18, 0.3], [0.05, 0, 1.42], PALE);
    return kit.done();
  },
  /** Tanks for oil, each in a low bank of earth that would hold what ran out. */
  tankfarm: () => {
    const kit = new Kit();
    for (const [i, x] of [-0.62, 0, 0.62].entries())
      for (const [j, z] of [-0.34, 0.34].entries()) {
        kit.drum(0.3, 0.34, 0.05, [x, 0, z], SAND, 10);
        // One is burnt out.
        const lost = i === 2 && j === 0;
        kit.drum(0.23, 0.23, lost ? 0.13 : 0.24, [x, 0.03, z], lost ? "#4a4038" : PALE, 12);
        if (!lost) kit.drum(0.05, 0.23, 0.03, [x, 0.27, z], STEEL, 12);
      }
    for (const z of [-0.02, 0.03]) kit.box([1.9, 0.03, 0.02], [0, 0.03, z], STEEL);
    return kit.done();
  },
  /** Where the oil and the gas of many wells are parted. */
  gathering: ({ iron }: Dyes) => {
    const kit = new Kit();
    for (const x of [-0.4, -0.1, 0.2]) {
      kit.put(
        new THREE.CylinderGeometry(0.09, 0.09, 0.62, 10).rotateX(Math.PI / 2).translate(x, 0.16, 0),
        PALE,
      );
      kit.box([0.05, 0.1, 0.4], [x, 0, 0], iron);
    }
    kit.drum(0.13, 0.13, 0.26, [0.55, 0, -0.2], PALE, 10).drum(0.13, 0.13, 0.26, [0.55, 0, 0.16], PALE, 10);
    for (const z of [-0.36, 0.36]) kit.box([1.3, 0.03, 0.03], [0, 0.05, z], STEEL);
    kit.drum(0.015, 0.03, 0.95, [-0.72, 0, 0], iron, 5);
    return kit.done();
  },
  /** Reeds bent over and tied, the house of the people of the marshes. It has looked like this for five thousand years. */
  mudhif: () => {
    const kit = new Kit();
    const [REED, ROPE] = ["#c9ac68", "#a58748"];
    const arch = [0, 1, 2, 3, 4, 5, 6].map((i): [number, number] => {
      const t = (i / 6) * Math.PI;
      return [Math.cos(t) * 0.32, Math.sin(t) * 0.46];
    });
    for (let i = 0; i < 6; i++) {
      const [[a, y0], [b, y1]] = [arch[i], arch[i + 1]];
      kit.face([0.75, y0, a], [0.75, y1, b], [-0.75, y1, b], REED);
      kit.face([0.75, y0, a], [-0.75, y1, b], [-0.75, y0, a], REED);
      kit.face([0.75, 0, 0], [0.75, y1, b], [0.75, y0, a], "#b5975a");
      kit.face([-0.75, 0, 0], [-0.75, y0, a], [-0.75, y1, b], "#b5975a");
      for (let k = 0; k < 6; k++) {
        const x = -0.72 + k * 0.288;
        kit.face(
          [x + 0.03, y0 * 1.05, a * 1.06],
          [x + 0.03, y1 * 1.05, b * 1.06],
          [x - 0.03, y1 * 1.05, b * 1.06],
          ROPE,
        );
        kit.face(
          [x + 0.03, y0 * 1.05, a * 1.06],
          [x - 0.03, y1 * 1.05, b * 1.06],
          [x - 0.03, y0 * 1.05, a * 1.06],
          ROPE,
        );
      }
    }
    for (const z of [-0.33, 0.33]) kit.drum(0.02, 0.05, 0.62, [0.78, 0, z], ROPE, 6);
    return kit.done();
  },
};
export const GULF_MONUMENTS = {
  /** Three spikes on a point of land in the bay. Iraqi soldiers had smashed what was inside. */
  towers: () => {
    const kit = new Kit();
    kit.drum(1.0, 1.06, 0.04, [0, 0, 0], "#c7bda2", 20);
    kit.drum(0.02, 0.15, 1.87, [-0.3, 0.02, 0], PALE, 12);
    globe(kit, 0.24, -0.3, 0.68, 0);
    globe(kit, 0.12, -0.3, 1.2, 0);
    kit.drum(0.02, 0.13, 1.47, [0.32, 0.02, 0.22], PALE, 12);
    globe(kit, 0.22, 0.32, 0.72, 0.22);
    kit.drum(0.012, 0.08, 1.13, [0.22, 0.02, -0.42], PALE, 10);
    return kit.done();
  },
  /** A shaft of concrete with a crane on top, where work had stopped in August 1990. */
  shaft: () => {
    const kit = new Kit();
    kit.box([0.9, 0.1, 0.7], [0, 0, 0], CONCRETE);
    kit.drum(0.1, 0.16, 1.7, [0, 0.05, 0], CONCRETE, 12).drum(0.12, 0.12, 0.05, [0, 1.75, 0], STEEL, 12);
    for (const a of [0, 2.1, 4.2])
      kit.box([0.05, 0.5, 0.2], [Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15], CONCRETE, -a);
    kit.box([0.04, 0.4, 0.04], [0, 1.8, 0], "#c98f34").box([1.0, 0.035, 0.035], [0.25, 2.16, 0], "#c98f34");
    kit.box([0.12, 0.09, 0.07], [-0.2, 2.1, 0], TAR);
    return kit.done();
  },
  /** The step pyramid of Ur, four thousand years old, with one long stair in front and two at its sides. */
  ziggurat: () => {
    const kit = new Kit();
    const [BRICK, WORN] = ["#c39a66", "#b08a5c"];
    const step = (w: number, d: number, y: number, h: number, colour: string) => {
      const g = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.94, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);
      kit.put(g.scale(w, h, d).translate(0, y + h / 2, 0), colour, 0.9);
    };
    step(1.5, 1.05, 0, 0.42, BRICK);
    // The upper steps have crumbled.
    step(1.0, 0.7, 0.42, 0.16, WORN);
    step(0.62, 0.42, 0.56, 0.1, WORN);
    for (let k = 0; k < 7; k++) {
      kit.box([0.2, 0.06 * (7 - k), 0.075], [0, 0, 0.53 + k * 0.075], "#d1ad79");
      for (const s of [-1, 1])
        kit.box([0.075, 0.06 * (7 - k), 0.14], [s * (0.13 + k * 0.075), 0, 0.57], "#d1ad79");
    }
    return kit.done();
  },
  /** A refinery by the sea, with its flare, and a pier for tankers. */
  refinery: ({ iron }: Dyes) => {
    const kit = new Kit();
    for (const [x, h] of [
      [-0.6, 0.9],
      [-0.42, 1.15],
      [-0.2, 0.75],
    ])
      kit.drum(0.05, 0.06, h, [x, 0, -0.1], STEEL, 9).drum(0.07, 0.07, 0.03, [x, h * 0.6, -0.1], iron, 9);
    kit.box([0.6, 0.3, 0.16], [-0.4, 0, 0.2], iron).box([0.62, 0.02, 0.2], [-0.4, 0.3, 0.2], STEEL);
    for (const x of [0.15, 0.5, 0.85])
      for (const z of [-0.2, 0.18]) kit.drum(0.15, 0.15, 0.17, [x, 0, z], PALE, 12);
    kit.drum(0.012, 0.03, 1.3, [1.15, 0, -0.1], iron, 5);
    return kit.done();
  },
};
