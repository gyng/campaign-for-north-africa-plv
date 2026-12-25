// What stands on an oil field and beside it. The wells of Kuwait flowed by themselves: over each stood a stack of valves as
// tall as a man, a "Christmas tree", with a pipe to a gathering centre, and no pump. Where Iraqi engineers had blown it off,
// a bent stump burned in a lake of oil. After the articles on the Kuwaiti oil fires, the Christmas tree and the oil refinery in Wikipedia.
import * as THREE from "three";
import type { Dyes } from "./buildings.ts";
import { Kit } from "./kit.ts";

const [STEEL, PALE, PIPE, RUST, SOOT, CONCRETE] = [
  "#aeb1ac",
  "#e6dfcd",
  "#8d8f8a",
  "#7d4a2c",
  "#221d19",
  "#c9c1ae",
];
const [SAND, YELLOW, RED] = ["#cdb282", "#d2a02f", "#a8412e"];
type Spot = [number, number, number];

/** A round bar from one place to another. */
function bar(kit: Kit, a: Spot, b: Spot, r: number, colour: string, sides = 5) {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const way = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
  g.translate(...from.add(to).multiplyScalar(0.5).toArray());
  kit.put(g, colour, 1, true);
}

/** A well that works: a tree of valves in a fence, on a pad of gravel. */
export function wellhead() {
  const kit = new Kit();
  kit.box([1.7, 0.03, 1.5], [0, 0, 0], SAND).box([0.62, 0.07, 0.62], [0, 0, 0], CONCRETE);
  kit.drum(0.13, 0.15, 0.2, [0, 0.07, 0], STEEL).drum(0.17, 0.17, 0.05, [0, 0.27, 0], PIPE);
  kit.drum(0.07, 0.07, 0.75, [0, 0.3, 0], STEEL);
  for (const y of [0.45, 0.68, 0.9]) kit.drum(0.12, 0.12, 0.06, [0, y, 0], PIPE);
  bar(kit, [-0.34, 0.72, 0], [0.34, 0.72, 0], 0.05, STEEL);
  for (const s of [-1, 1]) {
    kit.drum(0.1, 0.1, 0.05, [s * 0.34, 0.7, 0], RED);
    bar(kit, [s * 0.16, 0.52, 0], [s * 0.16, 0.52, 0.2], 0.035, PIPE);
  }
  kit.drum(0.1, 0.1, 0.03, [0, 1.04, 0], RED);
  bar(kit, [0.34, 0.72, 0], [0.6, 0.12, 0], 0.045, PIPE);
  bar(kit, [0.6, 0.1, 0], [2.6, 0.06, 0], 0.045, PIPE);
  for (const [x, z] of [
    [-0.75, -0.65],
    [0.75, -0.65],
    [-0.75, 0.65],
    [0.75, 0.65],
  ])
    kit.box([0.04, 0.4, 0.04], [x, 0, z], YELLOW);
  for (const s of [-1, 1]) {
    kit.box([1.5, 0.03, 0.03], [0, 0.34, s * 0.65], YELLOW);
    kit.box([0.03, 0.03, 1.3], [s * 0.75, 0.34, 0], YELLOW);
  }
  return kit.done();
}

/** One that was blown up: a stump, bent pipes, and a crust of coke round it. */
export function stump() {
  const kit = new Kit();
  kit.drum(0.24, 0.66, 0.26, [0, 0, 0], SOOT, 9).drum(0.15, 0.17, 0.2, [0, 0.24, 0], "#3a2a20", 7);
  bar(kit, [0.05, 0.3, 0], [0.5, 0.52, 0.18], 0.06, RUST);
  bar(kit, [0.5, 0.52, 0.18], [1.15, 0.05, 0.42], 0.05, RUST);
  bar(kit, [-0.55, 0.05, 0.3], [-0.95, 0.42, 0.6], 0.045, RUST);
  bar(kit, [-0.5, 0.04, -0.62], [0.35, 0.1, -0.95], 0.05, "#4c3526");
  kit.put(new THREE.TorusGeometry(0.16, 0.04, 4, 9).rotateX(1.1).translate(-0.85, 0.08, -0.35), RUST);
  kit.put(new THREE.BoxGeometry(0.5, 0.05, 0.3).rotateZ(0.35).translate(0.7, 0.14, -0.5), "#3d3029");
  return kit.done();
}

/** The oil that ran out: a lake with an uneven shore, flat. */
export function lake() {
  const n = 56;
  const at = [0, 0, 0];
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + 0.2 * Math.sin(a * 2 + 0.7) + 0.12 * Math.sin(a * 3 + 2) + 0.06 * Math.sin(a * 7);
    at.push(Math.cos(a) * r, 0, Math.sin(a) * r * 0.8);
    index.push(0, ((i + 1) % n) + 1, i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A rig that drills or mends a well: a tower of lattice with a cabin, a floor and a store of pipe. */
export function rig() {
  const kit = new Kit();
  kit.box([1.5, 0.05, 1.1], [0, 0, 0], SAND);
  kit.box([0.95, 0.06, 0.95], [0, 0.42, 0], PIPE);
  const [low, high, foot, top] = [0.4, 0.13, 0.05, 3.5];
  const leg = (sx: number, sz: number, t: number): Spot => {
    const w = low + (high - low) * t;
    return [sx * w, foot + (top - foot) * t, sz * w];
  };
  const ring = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const STEPS = 6;
  ring.forEach(([x, z], i) => {
    const [u, v] = ring[(i + 1) % 4];
    bar(kit, leg(x, z, 0), leg(x, z, 1), 0.035, RED, 4);
    for (let k = 1; k <= STEPS; k++) {
      const [t, before] = [k / STEPS, (k - 1) / STEPS];
      const white = k % 2 ? PALE : RED;
      bar(kit, leg(x, z, t), leg(u, v, t), 0.02, white, 3);
      const flip = k % 2;
      bar(kit, leg(flip ? x : u, flip ? z : v, before), leg(flip ? u : x, flip ? v : z, t), 0.016, white, 3);
    }
  });
  kit.box([0.36, 0.1, 0.36], [0, 3.5, 0], STEEL);
  bar(kit, [0, 0.45, 0], [0, 3.5, 0], 0.025, STEEL, 4);
  kit.box([0.42, 0.34, 0.6], [-0.72, 0.05, 0.1], PALE).box([0.5, 0.3, 0.3], [0.85, 0, -0.32], YELLOW);
  for (let k = 0; k < 5; k++) bar(kit, [0.62, 0.08, 0.1 + k * 0.08], [1.7, 0.08, 0.1 + k * 0.08], 0.03, RUST);
  bar(kit, [0.45, 0.45, 0.3], [1.3, 0.08, 0.3], 0.03, STEEL);
  return kit.done();
}

/** Where in the refinery the burning tank stands, and how high its rim is. The unit is the size of the landmark. */
export const TANK_FIRE: Spot = [1.12, 0.2, 0.42];

/** A big refinery by the sea: towers where the crude is parted, a furnace, balls for gas, tanks with floating roofs, and a flare. */
export function refinery({ iron }: Dyes) {
  const kit = new Kit();
  kit.box([3.5, 0.02, 1.9], [0.1, 0, 0.05], "#b7aa8c");
  // Towers, each with its walks and its ladder.
  for (const [x, z, r, h] of [
    [-1.3, -0.42, 0.085, 1.25],
    [-1.04, -0.48, 0.06, 1.6],
    [-0.82, -0.4, 0.11, 0.95],
    [-0.58, -0.5, 0.05, 1.35],
    [-0.4, -0.38, 0.07, 0.8],
  ]) {
    kit.drum(r, r, h, [x, 0.02, z], STEEL, 10).dome(r, [x, h + 0.02, z], PALE, 8);
    for (let y = 0.3; y < h; y += 0.3) kit.drum(r + 0.035, r + 0.035, 0.018, [x, y, z], YELLOW, 8);
    bar(kit, [x + r + 0.02, 0.02, z], [x + r + 0.02, h, z], 0.01, iron, 3);
    bar(kit, [x - r - 0.02, h * 0.95, z], [x - r - 0.02, 0.4, z + 0.28], 0.018, PIPE, 4);
  }
  // The rack that all the pipes run on.
  for (let x = -1.5; x <= 0.5; x += 0.25)
    kit.box([0.025, 0.36, 0.025], [x, 0, -0.12], iron).box([0.025, 0.36, 0.025], [x, 0, 0.08], iron);
  for (const [y, zs] of [
    [0.24, [-0.09, -0.04, 0.01, 0.06]],
    [0.37, [-0.08, -0.02, 0.04]],
  ] as const)
    zs.forEach((z, i) => bar(kit, [-1.55, y, z], [0.6, y, z], 0.016, i % 2 ? STEEL : PIPE, 4));
  // The furnaces and their chimneys.
  for (const x of [-1.35, -0.95]) {
    kit.box([0.26, 0.34, 0.24], [x, 0.04, 0.4], RUST).box([0.18, 0.1, 0.16], [x, 0.38, 0.4], PIPE);
    kit.drum(0.032, 0.05, 0.85, [x, 0.46, 0.4], PALE, 8).drum(0.036, 0.036, 0.08, [x, 1.2, 0.4], RED, 8);
  }
  for (const [x, z] of [
    [-0.55, 0.34],
    [-0.2, 0.34],
    [-0.38, 0.66],
  ]) {
    kit.put(new THREE.SphereGeometry(0.135, 12, 8).translate(x, 0.24, z), PALE, 0.8, true);
    for (let k = 0; k < 6; k++) {
      const [c, s] = [Math.cos(k * 1.047) * 0.12, Math.sin(k * 1.047) * 0.12];
      kit.box([0.016, 0.22, 0.016], [x + c, 0, z + s], STEEL);
    }
  }
  kit.box([0.5, 0.18, 0.2], [-1.2, 0, 0.78], PALE).box([0.22, 0.26, 0.2], [-0.72, 0, 0.84], CONCRETE);
  // Tanks, each in its bank of earth. One has burnt since the bombs, and its side has folded in.
  for (const x of [0.38, 0.75, 1.12, 1.49])
    for (const z of [-0.6, -0.22, 0.42, 0.8]) {
      kit
        .box([0.345, 0.03, 0.015], [x, 0, z - 0.175], SAND)
        .box([0.015, 0.03, 0.345], [x - 0.178, 0, z], SAND);
      if (x === TANK_FIRE[0] && z === TANK_FIRE[2]) {
        kit
          .drum(0.125, 0.14, 0.13, [x, 0.02, z], SOOT, 14)
          .drum(0.1, 0.1, 0.012, [x, 0.145, z], "#120f0d", 12);
        continue;
      }
      kit.drum(0.14, 0.14, 0.17, [x, 0.02, z], PALE, 16);
      // The roof floats on the oil, so some stand low in their rim.
      kit
        .drum(0.125, 0.125, 0.004, [x, 0.188, z], "#77766f", 14)
        .drum(0.146, 0.146, 0.012, [x, 0.17, z], STEEL, 16);
      bar(kit, [x - 0.12, 0.2, z], [x + 0.05, 0.194, z], 0.008, YELLOW, 3);
    }
  // The flare, away from all else.
  const [fx, fz] = [-1.55, -0.85];
  bar(kit, [fx, 0, fz], [fx, 1.75, fz], 0.022, iron);
  for (const a of [0, 2.1, 4.2])
    bar(kit, [fx, 1.2, fz], [fx + Math.cos(a) * 0.4, 0, fz + Math.sin(a) * 0.4], 0.006, iron, 3);
  kit.drum(0.035, 0.022, 0.08, [fx, 1.75, fz], RUST, 6);
  return kit.done();
}
