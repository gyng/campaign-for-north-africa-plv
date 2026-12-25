// The houses of Hesse and Thuringia in 1985, and what everybody knows there. A house is about one wide, with its door to the south,
// and white takes the colour of the copy. Villages were of timber frames filled with clay, painted white or yellow, under red
// tiles. The towns had been bombed, and most of what stood in them was plaster and concrete of the 1950s. All after their articles
// in Wikipedia: Fulda Cathedral has two towers 65 metres high and a dome of 39, the Silver Tower in Frankfurt is 166 metres high and
// the twin towers of the Deutsche Bank were finished in 1984. The Deutsches Eck had a flag where a statue had stood until 1945.
import * as THREE from "three";
import { type Dyes, gable, hip, onion } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [OAK, STONE, SLATE, LEAD] = ["#5b3f2e", "#b9a98c", "#565d64", "#7f8a8c"];
const [CLAY, SAND, BRICK, MOSS] = ["#ece3cc", "#c98f6c", "#9a5b48", "#6d7a4c"];
const [GLASS, STEEL, PALE] = ["#5f7f8e", "#9aa3a6", "#dcd8cc"];

/** A house of timber frames with its gable to the street, the upper floors a little out over the lower. */
function framed(kit: Kit, w: number, d: number, floors: number, tile: string, shade: string) {
  const each = 0.27;
  kit.box([w * 0.98, 0.06, d * 0.98], [0, 0, 0], STONE);
  for (let f = 0; f < floors; f++) {
    const [y, out] = [f * each, f * 0.03];
    kit.box([w - 0.06 + out, each, d - 0.06 + out], [0, y, 0]);
    for (const s of [-1, 1]) {
      const z = (s * (d - 0.05 + out)) / 2;
      const n = Math.round(w / 0.17);
      for (let k = 0; k <= n; k++)
        kit.box([0.026, each, 0.014], [(k / n - 0.5) * (w - 0.06 + out), y, z], OAK);
      kit.box([w + out, 0.026, 0.018], [0, y + each - 0.026, z], OAK);
      for (let k = 0; k < n; k += 2)
        kit.box([0.075, 0.13, 0.018], [((k + 0.5) / n - 0.5) * (w - 0.06), y + 0.09, z], shade);
      const x = (s * (w - 0.05 + out)) / 2;
      for (let k = 0; k < 4; k++) kit.box([0.014, each, 0.026], [x, y, (k / 3 - 0.5) * (d - 0.08)], OAK);
      kit.box([0.018, 0.026, d + out], [x, y + each - 0.026, 0], OAK);
    }
  }
  kit.box([0.12, 0.2, 0.02], [0, 0, d / 2 - 0.02], OAK);
  gable(kit, w + 0.02, d + 0.02, [0, floors * each, 0], d * 0.62, tile, 0.06);
  kit.box([0.1, 0.2, 0.1], [w * 0.22, floors * each + d * 0.42, 0], BRICK);
  return kit;
}
/** A square tower with a pointed window on each side. */
function tower(kit: Kit, w: number, tall: number, x: number, z: number, wall: string, shade: string, y = 0) {
  kit.box([w, tall, w], [x, y, z], wall);
  for (const s of [-1, 1]) {
    kit.box([w * 0.3, tall * 0.16, 0.012], [x, y + tall * 0.74, z + (s * w) / 2], shade);
    kit.box([0.012, tall * 0.16, w * 0.3], [x + (s * w) / 2, y + tall * 0.74, z], shade);
  }
}

export const UPLAND_HOUSES = {
  /** Two floors of timber frames in a village street. */
  fachwerk: ({ tile, shade }: Dyes) => framed(new Kit(), 0.78, 0.62, 2, tile, shade).done(),
  /** Three floors, on the market place. */
  fachwerk3: ({ tile, shade }: Dyes) => framed(new Kit(), 0.66, 0.62, 3, tile, shade).done(),
  /** Plaster and a steep red roof, as they were built by the thousand after the war. */
  putz: ({ tile, shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.86, 0.5, 0.56], [0, 0, 0]);
    for (const s of [-1, 1])
      for (const y of [0.08, 0.31])
        for (const x of [-0.29, 0, 0.29]) kit.box([0.12, 0.13, 0.016], [x, y, s * 0.281], shade);
    kit.box([0.13, 0.22, 0.02], [0, 0, 0.284], OAK);
    gable(kit, 0.88, 0.58, [0, 0.5, 0], 0.36, tile, 0.05);
    kit.box([0.1, 0.2, 0.1], [0.2, 0.72, 0], BRICK);
    return kit.done();
  },
  /** Flats of the 1950s and 60s: four floors, balconies, and a low roof. */
  wohnblock: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.box([1.3, 0.94, 0.5], [0, 0, 0]);
    for (let f = 0; f < 4; f++)
      for (let k = 0; k < 6; k++) {
        const [x, y] = [(k - 2.5) * 0.2, 0.06 + f * 0.23];
        kit.box([0.1, 0.12, 0.014], [x, y, -0.252], shade).box([0.1, 0.12, 0.014], [x, y, 0.252], shade);
        if (k % 3 === 1 && f) kit.box([0.2, 0.07, 0.09], [x, y - 0.03, 0.29], STEEL);
      }
    gable(kit, 1.32, 0.52, [0, 0.94, 0], 0.16, tile, 0.03);
    return kit.done();
  },
  /** An office of glass and concrete in the middle of Frankfurt or Kassel. */
  buero: () => {
    const kit = new Kit();
    kit.box([0.78, 1.7, 0.6], [0, 0, 0], PALE);
    for (let f = 0; f < 8; f++) kit.box([0.8, 0.1, 0.62], [0, 0.08 + f * 0.2, 0], GLASS);
    kit.box([0.3, 0.12, 0.24], [0.1, 1.7, 0], STEEL);
    return kit.done();
  },
  /** A farm: the house of timber frames, a long barn at right angles, and a yard between them. */
  hof: ({ tile, shade }: Dyes) => {
    const kit = framed(new Kit(), 0.7, 0.5, 2, tile, shade);
    kit.box([0.44, 0.44, 0.95], [-0.62, 0, 0.42], "#a98a62");
    const roof = new Kit();
    gable(roof, 0.97, 0.46, [0, 0.44, 0], 0.34, tile, 0.04, "#8f7350");
    const turned = roof
      .done()
      .rotateY(Math.PI / 2)
      .translate(-0.62, 0, 0.42);
    turned.deleteAttribute("color");
    kit.put(turned, tile);
    kit.box([0.012, 0.3, 0.3], [-0.396, 0, 0.42], OAK);
    kit.drum(0.11, 0.11, 0.55, [-0.62, 0, 1.02], STEEL, 8);
    return kit.done();
  },
  /** A village church: white walls, a steep roof, and a tower with a pointed hat of slate. */
  dorfkirche: ({ shade }: Dyes) => {
    const kit = new Kit();
    kit.box([0.86, 0.44, 0.44], [0.2, 0, 0]);
    gable(kit, 0.86, 0.44, [0.2, 0.44, 0], 0.36, SLATE, 0.03);
    for (const s of [-1, 1])
      for (const x of [-0.05, 0.2, 0.45]) kit.box([0.08, 0.2, 0.014], [x, 0.14, s * 0.222], shade);
    tower(kit, 0.32, 0.86, -0.38, 0, "#ffffff", shade);
    hip(kit, 0.38, 0.38, [-0.38, 0.86, 0], 0.74, SLATE);
    kit.box([0.012, 0.14, 0.012], [-0.38, 1.58, 0], STEEL).box([0.06, 0.012, 0.012], [-0.38, 1.66, 0], STEEL);
    kit.box([0.012, 0.2, 0.12], [-0.545, 0, 0], OAK);
    return kit.done();
  },
};

export const UPLAND_MONUMENTS = {
  /** Fulda Cathedral, of 1712: two towers with caps in steps, a dome in the middle, and an obelisk on each side. Faces south. */
  fuldadom: ({ shade }: Dyes) => {
    const kit = new Kit();
    const wall = "#d9b48a";
    kit.box([0.5, 0.52, 1.3], [0, 0, -0.2], wall);
    const roof = new Kit();
    gable(roof, 1.32, 0.5, [0, 0.52, 0], 0.26, SLATE, 0.02);
    const g = roof
      .done()
      .rotateY(Math.PI / 2)
      .translate(0, 0, -0.2);
    g.deleteAttribute("color");
    kit.put(g, SLATE);
    kit.box([1.06, 0.5, 0.34], [0, 0, -0.42], wall);
    gable(kit, 1.06, 0.34, [0, 0.5, -0.42], 0.22, SLATE, 0.02, wall);
    kit.drum(0.2, 0.22, 0.24, [0, 0.62, -0.42], wall, 10).dome(0.23, [0, 0.86, -0.42], LEAD, 10);
    kit.drum(0.05, 0.07, 0.14, [0, 1.07, -0.42], PALE, 8).drum(0.004, 0.05, 0.1, [0, 1.21, -0.42], LEAD, 8);
    // The front, with its gable between the towers.
    kit.box([0.44, 0.72, 0.12], [0, 0, 0.5], wall);
    hip(kit, 0.44, 0.14, [0, 0.72, 0.5], 0.14, wall, 0.1);
    for (const x of [-0.36, 0.36]) {
      tower(kit, 0.28, 1.12, x, 0.48, wall, shade);
      for (const y of [0.42, 0.72]) kit.box([0.31, 0.022, 0.31], [x, y, 0.48], PALE);
      kit.drum(0.1, 0.19, 0.14, [x, 1.12, 0.48], LEAD, 8).drum(0.08, 0.08, 0.11, [x, 1.26, 0.48], wall, 8);
      kit
        .drum(0.02, 0.1, 0.12, [x, 1.37, 0.48], LEAD, 8)
        .box([0.012, 0.13, 0.012], [x, 1.48, 0.48], "#c9a24a");
      kit.drum(0.004, 0.03, 0.26, [x * 1.95, 0, 0.62], SAND, 4);
      kit.dome(0.13, [x * 1.5, 0.4, 0.38], LEAD, 8).drum(0.13, 0.13, 0.4, [x * 1.5, 0, 0.38], wall, 8);
    }
    kit.box([0.12, 0.24, 0.014], [0, 0, 0.562], shade).box([0.14, 0.18, 0.014], [0, 0.42, 0.562], shade);
    return kit.done();
  },
  /** The Wartburg on its rock: a long palace, a square keep with a cross, and walls of timber frames along the edge. */
  wartburg: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.put(
      new THREE.CylinderGeometry(0.62, 1.05, 0.62, 10).scale(1, 1, 0.62).translate(0, 0.3, 0),
      "#7f7a68",
      0.75,
    );
    kit.put(
      new THREE.CylinderGeometry(0.7, 1.12, 0.32, 10).scale(1, 1, 0.66).translate(0, 0.14, 0),
      MOSS,
      0.8,
    );
    const y = 0.6;
    kit.box([0.5, 0.36, 0.22], [0.16, y, 0.18], STONE);
    gable(kit, 0.5, 0.22, [0.16, y + 0.36, 0.18], 0.16, SLATE, 0.02, STONE);
    for (let f = 0; f < 3; f++)
      for (let k = 0; k < 6; k++)
        kit.box([0.045, 0.06, 0.012], [-0.03 + k * 0.077, y + 0.05 + f * 0.11, 0.292], shade);
    kit.box([0.17, 0.72, 0.17], [-0.16, y, 0.1], STONE);
    for (const s of [-1, 1])
      for (const t of [-1, 0, 1])
        kit.box([0.035, 0.04, 0.03], [-0.16 + t * 0.066, y + 0.72, 0.1 + s * 0.07], STONE);
    // The cross stood on it until it was taken down and put up again.
    kit
      .box([0.014, 0.16, 0.014], [-0.16, y + 0.72, 0.1], "#c9a24a")
      .box([0.08, 0.014, 0.014], [-0.16, y + 0.82, 0.1], "#c9a24a");
    kit.box([0.52, 0.2, 0.12], [-0.12, y, -0.2], CLAY).box([0.54, 0.02, 0.14], [-0.12, y + 0.1, -0.2], OAK);
    gable(kit, 0.52, 0.12, [-0.12, y + 0.2, -0.2], 0.12, tile, 0.02, CLAY);
    kit.box([0.2, 0.24, 0.16], [-0.46, y, 0], CLAY).box([0.21, 0.02, 0.17], [-0.46, y + 0.12, 0], OAK);
    gable(kit, 0.2, 0.16, [-0.46, y + 0.24, 0], 0.14, tile, 0.02, CLAY);
    kit.box([0.12, 0.42, 0.12], [0.5, y, 0], STONE);
    hip(kit, 0.14, 0.14, [0.5, y + 0.42, 0], 0.14, tile);
    return kit.done();
  },
  /** The banks of Frankfurt: the twin towers of glass, the Silver Tower, and the oldest and lowest of them. 166 metres is 1.66. */
  banken: () => {
    const kit = new Kit();
    const storeys = (
      w: number,
      d: number,
      tall: number,
      x: number,
      z: number,
      glass: string,
      rim: string,
      n = 14,
    ) => {
      kit.box([w, tall, d], [x, 0, z], glass);
      for (let k = 1; k <= n; k++) kit.box([w + 0.008, 0.02, d + 0.008], [x, (k / n) * tall - 0.02, z], rim);
    };
    // Mirrors in facets: a corner of each is cut off.
    for (const [x, z, turn] of [
      [-0.42, -0.1, 0.3],
      [-0.12, 0.1, 0.3],
    ]) {
      const g = new THREE.CylinderGeometry(0.17, 0.17, 1.55, 6).rotateY(turn).translate(x, 0.775, z);
      kit.put(g, "#7d97a5", 0.8);
      for (let k = 1; k < 13; k++)
        kit.put(
          new THREE.CylinderGeometry(0.173, 0.173, 0.012, 6).rotateY(turn).translate(x, k * 0.119, z),
          "#4e6470",
        );
    }
    kit.box([0.6, 0.18, 0.44], [-0.27, 0, 0], PALE);
    storeys(0.3, 0.26, 1.66, 0.32, 0.12, "#a9b2b5", "#6c777c", 18);
    storeys(0.16, 0.2, 1.52, 0.52, 0.02, "#a9b2b5", "#6c777c", 16);
    storeys(0.2, 0.28, 1.09, 0.18, -0.38, "#8a8f8c", PALE, 12);
    storeys(0.3, 0.2, 0.95, -0.5, -0.5, "#66757c", "#b9b4a4", 10);
    return kit.done();
  },
  /** Marienberg over Würzburg: four wings round a yard, a tower on three corners, and a round church and keep within. */
  marienberg: ({ shade, tile }: Dyes) => {
    const kit = new Kit();
    kit.put(new THREE.CylinderGeometry(0.72, 1.1, 0.36, 9).translate(0, 0.17, 0), "#7d8a4e", 0.75);
    const y = 0.34;
    for (const s of [-1, 1]) {
      kit.box([0.9, 0.3, 0.16], [0, y, s * 0.36], CLAY);
      gable(kit, 0.9, 0.16, [0, y + 0.3, s * 0.36], 0.13, tile, 0.02, CLAY);
      for (let k = 0; k < 8; k++)
        kit.box([0.04, 0.07, 0.012], [-0.38 + k * 0.108, y + 0.16, s * 0.443], shade);
      kit.box([0.16, 0.28, 0.6], [s * 0.42, y, 0], CLAY).box([0.2, 0.04, 0.6], [s * 0.42, y + 0.28, 0], tile);
    }
    for (const [x, z] of [
      [-0.46, 0.38],
      [0.46, 0.38],
      [0.46, -0.38],
    ]) {
      kit.drum(0.1, 0.11, 0.5, [x, y, z], CLAY, 9);
      onion(kit, 0.1, [x, y + 0.5, z], SLATE);
    }
    kit
      .drum(0.09, 0.1, 0.74, [0.02, y, 0.04], STONE, 9)
      .drum(0.004, 0.11, 0.16, [0.02, y + 0.74, 0.04], tile, 9);
    return kit.done();
  },
  /** The Deutsches Eck, where the Moselle meets the Rhine: a half ring of pillars, steps, and the foot of a statue with a flag. */
  eck: () => {
    const kit = new Kit();
    kit.box([1.3, 0.07, 0.9], [0, 0, 0], STONE);
    for (let k = 0; k < 9; k++) {
      const a = Math.PI + (k / 8) * Math.PI;
      const [x, z] = [Math.cos(a) * 0.46, Math.sin(a) * 0.36];
      kit.box([0.06, 0.24, 0.06], [x, 0.07, z], "#7f776a");
      kit.box([0.2, 0.04, 0.09], [x, 0.31, z], "#7f776a", -a + Math.PI / 2);
    }
    [0.5, 0.42, 0.34].forEach((w, k) => kit.box([w, 0.07, w * 0.8], [0, 0.07 + k * 0.07, 0.02], STONE));
    kit
      .box([0.26, 0.34, 0.22], [0, 0.28, 0.02], "#6f685d")
      .box([0.3, 0.04, 0.26], [0, 0.62, 0.02], "#6f685d");
    kit.box([0.014, 0.56, 0.014], [0, 0.66, 0.02], PALE);
    ["#26231f", "#a8322a", "#d8b04a"].forEach((c, k) =>
      kit.box([0.24, 0.05, 0.008], [0.127, 1.14 - k * 0.05, 0.02], c),
    );
    return kit.done();
  },
  /** Point Alpha: a tower of concrete and steel, a mast, huts and a flag, close to the fence. */
  alpha: () => {
    const kit = new Kit();
    kit.box([1.0, 0.02, 0.8], [0, 0, 0], "#a59a80");
    kit.box([0.44, 0.17, 0.18], [-0.24, 0.02, -0.22], "#8c8f6c");
    gable(kit, 0.44, 0.18, [-0.24, 0.19, -0.22], 0.07, "#5f6350", 0.02, "#8c8f6c");
    kit.box([0.4, 0.17, 0.16], [-0.24, 0.02, 0.12], "#8c8f6c");
    gable(kit, 0.4, 0.16, [-0.24, 0.19, 0.12], 0.07, "#5f6350", 0.02, "#8c8f6c");
    for (const x of [-0.07, 0.07])
      for (const z of [-0.07, 0.07]) kit.box([0.022, 0.6, 0.022], [0.32 + x, 0.02, z], STEEL);
    for (const y of [0.22, 0.42]) kit.box([0.17, 0.014, 0.17], [0.32, y, 0], STEEL);
    kit
      .box([0.25, 0.14, 0.25], [0.32, 0.62, 0], "#7d8468")
      .box([0.26, 0.06, 0.26], [0.32, 0.67, 0], "#384048")
      .box([0.29, 0.025, 0.29], [0.32, 0.76, 0], "#5f6350");
    kit.box([0.012, 0.9, 0.012], [0.12, 0.02, -0.3], STEEL).box([0.012, 0.5, 0.012], [0.0, 0.02, 0.3], PALE);
    kit
      .box([0.17, 0.09, 0.008], [0.09, 0.42, 0.3], "#b4413a")
      .box([0.07, 0.05, 0.01], [0.04, 0.46, 0.3], "#2c3d6e");
    for (const x of [-0.5, 0.5])
      for (let k = 0; k < 5; k++) kit.box([0.012, 0.1, 0.012], [x, 0, (k - 2) * 0.19], STEEL);
    return kit.done();
  },
};

/** One of the round watch towers of the East German border: rings of concrete, and an eight-sided cabin with windows. */
export function watchtower() {
  const kit = new Kit();
  kit.drum(0.14, 0.14, 1.0, [0, 0, 0], "#c3beb0", 8);
  for (const y of [0.25, 0.5, 0.75]) kit.drum(0.144, 0.144, 0.012, [0, y, 0], "#a39e90", 8);
  kit.drum(0.23, 0.21, 0.2, [0, 1.0, 0], "#cbc6b8", 8).drum(0.235, 0.235, 0.07, [0, 1.08, 0], "#333c42", 8);
  kit.drum(0.25, 0.25, 0.03, [0, 1.2, 0], "#8d897c", 8).box([0.08, 0.09, 0.08], [0, 1.23, 0], "#6c7276");
  return kit.done();
}
