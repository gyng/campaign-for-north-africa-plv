// Iwo Jima in February 1945: bunkers of concrete under black ash, the strips of the airfields with what was left of the aircraft, the sulphur
// mine, and what months of bombs had left of the villages. After photographs of the US Marine Corps on Wikimedia Commons, and the chapters on the
// defence in W. S. Bartley, Iwo Jima: Amphibious Epic (1954).
import * as THREE from "three";
import type { Dyes } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [ASH, DARK, CONCRETE, STAIN, HOLE, RUST, EARTH, SULPHUR, TAR, PALE] = [
  "#4d4843",
  "#37332f",
  "#a09a8c",
  "#837d70",
  "#171513",
  "#7a5238",
  "#6b6052",
  "#c9bd6a",
  "#625e57",
  "#857f74",
];

/** A wrecked aircraft with one wing. */
function wreck(kit: Kit, x: number, z: number, turn: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (u: number, v: number): [number, number, number] => [
    x + u * c + v * s,
    0.012,
    z - u * s + v * c,
  ];
  kit
    .box([0.26, 0.035, 0.035], at(0, 0), "#6d705c", turn)
    .box([0.07, 0.014, 0.2], at(0.03, 0.1), "#7b7e68", turn);
  kit
    .box([0.03, 0.06, 0.012], at(-0.12, 0), "#6d705c", turn)
    .box([0.03, 0.045, 0.05], at(0.13, 0), HOLE, turn);
}
/** A hole that a shell made, with a dark floor and a rim. */
const crater = (kit: Kit, x: number, z: number, r: number) =>
  kit.drum(r, r * 1.7, 0.025, [x, 0, z], ASH, 9).drum(r * 0.8, r * 0.95, 0.004, [x, 0.024, z], DARK, 8);

export const IWO_MONUMENTS = {
  /** Concrete, sunk to its slit and covered with ash, and a trench that leads into it. */
  pillbox: () => {
    const kit = new Kit();
    kit.drum(0.36, 0.8, 0.22, [0, 0, -0.1], ASH, 11);
    kit.box([0.62, 0.24, 0.4], [0, 0, 0.18], CONCRETE).box([0.7, 0.07, 0.5], [0, 0.22, 0.16], STAIN);
    kit.box([0.42, 0.07, 0.03], [0, 0.11, 0.385], HOLE);
    for (const s of [-1, 1]) kit.box([0.16, 0.2, 0.2], [s * 0.38, 0, 0.3], STAIN, s * 0.5);
    for (let k = 0; k < 6; k++)
      kit.box([0.17, 0.09, 0.1], [(k - 2.5) * 0.18, 0, 0.6 + (k % 2) * 0.03], EARTH, k * 0.2);
    kit.box([0.12, 0.012, 0.6], [0.5, 0.02, -0.55], HOLE, 0.5);
    return kit.done();
  },
  /** The mouth of a cave in a face of rock, with beams round it. */
  cavemouth: () => {
    const kit = new Kit();
    const rocks: [number, number, number, number, number][] = [
      [-0.5, -0.1, 0.36, 0.5, 0.3],
      [-0.05, -0.28, 0.46, 0.66, 0.9],
      [0.45, -0.12, 0.38, 0.46, 0.1],
      [-0.75, 0.1, 0.22, 0.24, 0.7],
      [0.76, 0.12, 0.24, 0.28, 0.5],
    ];
    for (const [x, z, r, tall, turn] of rocks)
      kit.put(
        new THREE.CylinderGeometry(r * 0.42, r, tall, 6).rotateY(turn).translate(x, tall / 2 - 0.05, z),
        "#756c60",
        0.7,
      );
    kit.box([0.3, 0.3, 0.06], [0, 0, 0.17], HOLE);
    for (const s of [-1, 1]) kit.box([0.05, 0.32, 0.08], [s * 0.17, 0, 0.2], "#6b563c");
    kit.box([0.44, 0.05, 0.1], [0, 0.31, 0.2], "#6b563c");
    kit.drum(0.3, 0.5, 0.05, [0.05, 0, 0.5], ASH, 9);
    return kit.done();
  },
  /** A strip of beaten ash with holes in it, bays for aircraft beside it, and wrecks. */
  ashstrip: () => {
    const kit = new Kit();
    kit.box([6.2, 0.012, 0.56], [0, 0, 0], TAR).box([5.8, 0.014, 0.34], [0, 0, 0], PALE);
    for (const x of [-2.2, -0.4, 1.7]) kit.box([0.22, 0.012, 0.7], [x, 0, -0.55], TAR);
    kit.box([4.6, 0.012, 0.2], [-0.2, 0, -0.95], TAR);
    for (const [x, z, r] of [
      [-2.4, 0.08, 0.08],
      [-1.5, -0.1, 0.11],
      [-0.6, 0.12, 0.07],
      [0.5, -0.05, 0.12],
      [1.3, 0.1, 0.08],
      [2.5, -0.08, 0.1],
      [-1.0, -0.72, 0.1],
      [1.0, -0.7, 0.08],
    ])
      crater(kit, x, z, r);
    // Banks of earth on three sides of a place for one aircraft.
    for (const x of [-1.8, -0.9, 0.1, 1.2]) {
      kit.box([0.5, 0.11, 0.09], [x, 0, -1.42], ASH);
      for (const s of [-1, 1]) kit.box([0.09, 0.11, 0.36], [x + s * 0.22, 0, -1.26], ASH);
    }
    wreck(kit, -1.8, -1.24, 1.7);
    wreck(kit, 0.12, -1.22, 1.4);
    wreck(kit, 1.9, 0.42, 0.5);
    wreck(kit, -2.7, -0.4, 2.6);
    return kit.done();
  },
  /** Pits in yellow ground, a shed that has fallen in, and a boiler. */
  sulphurmine: ({ iron }: Dyes) => {
    const kit = new Kit();
    kit.drum(0.9, 1.0, 0.016, [0, 0, 0], "#a39a72", 12);
    for (const [x, z, r] of [
      [-0.45, 0.2, 0.24],
      [0.3, 0.4, 0.17],
      [0.1, -0.4, 0.2],
    ])
      kit
        .drum(r, r * 1.3, 0.05, [x, 0, z], SULPHUR, 9)
        .drum(r * 0.75, r * 0.9, 0.004, [x, 0.05, z], "#e2d98e", 9);
    kit
      .box([0.5, 0.05, 0.34], [0.55, 0, -0.15], RUST, 0.3)
      .box([0.05, 0.24, 0.34], [0.35, 0, -0.1], "#6b563c", 0.3);
    kit.drum(0.09, 0.09, 0.34, [-0.55, 0, -0.35], iron, 9).drum(0.03, 0.03, 0.5, [-0.38, 0, -0.42], RUST, 7);
    return kit.done();
  },
  /** Where houses had stood: walls to the knee, burnt posts, iron sheets, and holes. Nobody lives here. */
  levelled: () => {
    const kit = new Kit();
    kit.drum(0.66, 0.74, 0.012, [0, 0, 0], ASH, 10);
    for (const [x, z, w, h, d, turn] of [
      [-0.35, -0.25, 0.4, 0.07, 0.05, 0.2],
      [-0.15, -0.1, 0.05, 0.1, 0.3, 0.2],
      [0.3, 0.22, 0.34, 0.06, 0.05, 1.2],
      [0.42, 0.02, 0.05, 0.08, 0.26, 1.2],
    ])
      kit.box([w, h, d], [x, 0, z], STAIN, turn);
    for (const [x, z, h] of [
      [-0.4, 0.12, 0.2],
      [0.05, 0.32, 0.14],
      [0.2, -0.3, 0.24],
      [0.5, 0.36, 0.11],
    ])
      kit.box([0.03, h, 0.03], [x, 0, z], HOLE);
    kit
      .box([0.3, 0.02, 0.2], [0.05, 0.02, -0.02], RUST, 0.8)
      .box([0.22, 0.02, 0.16], [-0.3, 0.02, 0.32], RUST, 2.0);
    crater(kit, 0.32, -0.12, 0.13);
    crater(kit, -0.1, 0.12, 0.09);
    return kit.done();
  },
};
