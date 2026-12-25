// What stood on Singapore Island in 1942 and on no other map: the oil of the navy, and the factory where the war there ended.
// After photographs of the building, now a museum, and the articles on it and on the fall of Singapore in Wikipedia.
import * as THREE from "three";
import { Kit } from "./kit.ts";

const [STEEL, PALE, SOOT, EARTH, CREAM, BAND, ROOF] = [
  "#aeb1ac",
  "#ddd8c8",
  "#1d1916",
  "#8d6f4c",
  "#eee6d0",
  "#b9ae94",
  "#8b8f8c",
];
/** Where the burning tanks of a farm stand, and how high their rims are. The unit is the size of the landmark. */
export const TANKS_FIRE = [
  [0.42, 0.2, -0.3],
  [-0.42, 0.2, 0.3],
] as const;

/** A tank farm: six tanks as large as houses, each in its bank of earth. Two have burnt. */
function oiltanks() {
  const kit = new Kit();
  kit.box([1.5, 0.015, 1.05], [0, 0, 0], EARTH);
  for (const x of [-0.42, 0, 0.42])
    for (const z of [-0.3, 0.3]) {
      const burnt = TANKS_FIRE.some(([a, , b]) => a === x && b === z);
      for (const s of [-1, 1])
        kit
          .box([0.4, 0.04, 0.02], [x, 0, z + s * 0.2], EARTH)
          .box([0.02, 0.04, 0.4], [x + s * 0.2, 0, z], EARTH);
      if (burnt) {
        kit
          .drum(0.145, 0.16, 0.14, [x, 0.01, z], SOOT, 14)
          .drum(0.12, 0.12, 0.01, [x, 0.15, z], "#0f0c0a", 12);
        continue;
      }
      kit.drum(0.16, 0.16, 0.19, [x, 0.01, z], PALE, 18).drum(0.02, 0.165, 0.035, [x, 0.2, z], STEEL, 18);
    }
  kit.box([0.16, 0.1, 0.1], [0.66, 0, 0], CREAM);
  return kit.done();
}

/** The Ford motor works of 1941: an office front with a stepped tower over the door, and the assembly hall behind it. */
function fordworks() {
  const kit = new Kit();
  kit.box([1.7, 0.015, 1.3], [0, 0, 0], "#a89c7c");
  kit.box([1.3, 0.2, 0.2], [0, 0, 0.46], CREAM);
  for (const y of [0.05, 0.14]) kit.box([1.31, 0.03, 0.205], [0, y, 0.46], "#5a5f5c");
  kit.box([1.32, 0.02, 0.22], [0, 0.2, 0.46], BAND);
  kit.box([0.26, 0.3, 0.24], [0, 0, 0.47], CREAM).box([0.16, 0.37, 0.22], [0, 0, 0.47], CREAM);
  kit.box([0.08, 0.13, 0.02], [0, 0, 0.6], "#4a3f33").box([0.03, 0.14, 0.02], [0, 0.2, 0.59], BAND);
  // The hall has a roof like a saw, with glass to the north.
  kit.box([1.3, 0.17, 0.78], [0, 0, -0.06], "#d8cfb8");
  for (let k = 0; k < 6; k++) {
    const x = -0.54 + k * 0.216;
    const tooth = new THREE.CylinderGeometry(0.115, 0.115, 0.78, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 6);
    kit.put(tooth.translate(x, 0.19, -0.06), k % 2 ? ROOF : "#7d817e", 1, true);
  }
  return kit.done();
}

export const ISLAND_MONUMENTS = { oiltanks, fordworks };
