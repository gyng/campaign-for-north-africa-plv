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

/** A ridge tent: two slopes of canvas with a wall below, dark at the open end, and its poles and ropes. White takes the canvas. */
function ridge() {
  const [long, wide, wall, top] = [0.62, 0.42, 0.14, 0.6];
  const slope = Math.atan2(top - wall, wide);
  const across = Math.hypot(top - wall, wide) + 0.07;
  const side = (z: 1 | -1): Part[] => [
    {
      size: [long * 2, 0.025, across],
      at: [0, (top + wall) / 2, (z * wide) / 2 + z * 0.012],
      turn: [z * slope, 0, 0],
    },
    { size: [long * 1.96, wall, 0.02], at: [0, wall / 2, z * (wide - 0.02)], colour: "#d8d2c0" },
    ...[-0.5, 0, 0.5].map((x): Part => ({
      size: [0.012, 0.012, 0.3],
      at: [x, 0.09, z * (wide + 0.13)],
      turn: [z * 0.62, 0, 0],
      colour: "#8b7a58",
    })),
  ];
  // The ends, in steps that hide under the slopes.
  const end = (x: number, colour: string): Part[] =>
    [0, 1, 2, 3, 4].map((i) => {
      const y = (i / 5) * top;
      const half = Math.min(wide, (wide * (top - y - 0.06)) / (top - wall));
      return { size: [0.02, top / 5 + 0.01, Math.max(half, 0.03) * 1.9], at: [x, y + top / 10, 0], colour };
    });
  return build([
    ...side(1),
    ...side(-1),
    ...end(-long * 0.95, "#cfc8b4"),
    ...end(long * 0.86, "#3b352a"),
    { size: [0.014, top + 0.1], at: [long, (top + 0.1) / 2, 0], round: true, colour: "#6e5b3d" },
  ]);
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
  tent: ridge(),
};
