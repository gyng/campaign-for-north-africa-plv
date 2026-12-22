// Dumps, each one merged shape with its colours in the corners.
// White parts take the colour given for each copy.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Part = { size: number[]; at: number[]; colour?: string; turn?: number[]; round?: boolean };

function build(parts: Part[], scale = 1) {
  const c = new THREE.Color();
  const made = parts.map(({ size, at, colour = "#ffffff", turn = [0, 0, 0], round }) => {
    const g = round
      ? new THREE.CylinderGeometry(size[0], size[2] ?? size[0], size[1], 8).toNonIndexed()
      : new THREE.BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
    g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
    g.translate(at[0], at[1], at[2]);
    c.set(colour);
    const n = g.getAttribute("position").count;
    g.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3),
    );
    g.deleteAttribute("uv");
    return g;
  });
  const g = mergeGeometries(made);
  g.scale(scale, scale, scale);
  g.computeVertexNormals();
  return g;
}

export const PLACES = {
  crates: build([
    { size: [0.4, 0.36, 0.4], at: [0, 0.18, 0], colour: "#a87f4d" },
    { size: [0.4, 0.36, 0.4], at: [0.45, 0.18, 0.05], colour: "#96703f" },
    { size: [0.36, 0.34, 0.36], at: [0.2, 0.52, 0], colour: "#b58c58" },
    { size: [0.14, 0.4], at: [-0.4, 0.2, 0.2], round: true, colour: "#5d6a4c" },
    { size: [0.14, 0.4], at: [-0.42, 0.2, -0.14], round: true, colour: "#5d6a4c" },
    { size: [0.14, 0.4], at: [-0.1, 0.2, 0.42], round: true, colour: "#5d6a4c" },
  ]),
  tent: build([{ size: [0.02, 0.6, 0.55], at: [0, 0.3, 0], round: true, colour: "#cbbd94" }]),
};
