// Many copies of things that never move: trees and houses. Each copy picks its own level of detail by its
// distance, so nothing pops: near ones are swapped one by one, and the last level sinks into the ground.
import * as THREE from "three";

export type Level = {
  shape: THREE.BufferGeometry;
  /** Seen from this far to this far from the camera. */
  from: number;
  to: number;
  shadow: boolean;
};
/** For what never moves again: three does not have to go through it in every frame. */
export function settle(group: THREE.Object3D) {
  group.updateMatrixWorld(true);
  group.updateMatrixWorld = () => {};
}
export type Copy = { x: number; y: number; z: number; turn: number; size: number; colour: THREE.Color };

/** Beyond this distance the shadows of small things are too small to see. */
const SHADE_REACH = 50;
/** Where the camera is. One for all, because shadows are drawn from the sun and must pick the same. */
const eye = { value: new THREE.Vector3(0, 40, 0) };
/** Call this first in each frame, then `update` on every stand. */
export const lookFrom = (at: THREE.Vector3) => void eye.value.copy(at);
/** Copies differ this much in where they change over. */
const SPREAD = 0.24;

/** The last level sinks as it fades. The others give way to the next at once. */
function faded(m: THREE.Material, from: number, to: number, last: boolean) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { eye, span: { value: new THREE.Vector3(from, to, last ? 0.85 : 1) } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec3 eye;\nuniform vec3 span;")
      .replace(
        "#include <begin_vertex>",
        `vec3 root = instanceMatrix[3].xyz;
        float luck = fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 4375.85);
        float away = distance(root, eye) * (1.0 + ${SPREAD} * (luck - 0.5));
        float grown = step(span.x, away) * step(away, span.y);
        grown *= 1.0 - smoothstep(span.y * span.z, span.y + 0.001, away) * step(span.z, 0.99);
        vec3 transformed = position * grown;`,
      );
    // Leaves are lit by the way their plant bulges there, whichever side of them is seen.
    s.fragmentShader = s.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal *= faceDirection;",
    );
  };
  return m;
}

export class Stand {
  readonly group = new THREE.Group();
  private patches: (Omit<Level, "shape"> & { mesh: THREE.InstancedMesh; x: number; z: number })[] = [];
  private half: number;

  /** Copies are kept in squares `patch` wide, so that those out of view cost nothing. */
  constructor(levels: Level[], copies: Copy[], patch: number) {
    this.half = patch * 0.72;
    const looks = levels.map((l, i) => {
      const last = i === levels.length - 1;
      const side = THREE.DoubleSide;
      const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side });
      const dark = new THREE.MeshDepthMaterial({ side });
      return { ...l, look: faded(plain, l.from, l.to, last), shade: faded(dark, l.from, l.to, last) };
    });
    const squares = new Map<string, Copy[]>();
    for (const c of copies) {
      const key = `${Math.floor(c.x / patch)},${Math.floor(c.z / patch)}`;
      const list = squares.get(key);
      if (list) list.push(c);
      else squares.set(key, [c]);
    }
    for (const [key, list] of squares) {
      const matrix = new Float32Array(list.length * 16);
      const tint = new Float32Array(list.length * 3);
      list.forEach((c, i) => {
        const [cos, sin] = [Math.cos(c.turn) * c.size, Math.sin(c.turn) * c.size];
        matrix.set([cos, 0, -sin, 0, 0, c.size, 0, 0, sin, 0, cos, 0, c.x, c.y, c.z, 1], i * 16);
        c.colour.toArray(tint, i * 3);
      });
      const [i, j] = key.split(",").map(Number);
      const [x, z] = [(i + 0.5) * patch, (j + 0.5) * patch];
      const [places, tints] = [
        new THREE.InstancedBufferAttribute(matrix, 16),
        new THREE.InstancedBufferAttribute(tint, 3),
      ];
      for (const l of looks) {
        const mesh = new THREE.InstancedMesh(l.shape, l.look, 0);
        [mesh.instanceMatrix, mesh.instanceColor, mesh.count] = [places, tints, list.length];
        mesh.customDepthMaterial = l.shade;
        mesh.receiveShadow = true;
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 0.4, z), this.half + 0.5);
        this.patches.push({ mesh, x, z, from: l.from, to: l.to, shadow: l.shadow });
        this.group.add(mesh);
      }
    }
    settle(this.group);
  }
  /** Leaves out the patches that no copy of a level can be seen in. */
  update() {
    const at = eye.value;
    for (const p of this.patches) {
      const far = Math.hypot(p.x - at.x, at.y, p.z - at.z);
      const slack = 1 + SPREAD / 2;
      p.mesh.visible = (far + this.half) * slack > p.from && (far - this.half) / slack < p.to;
      p.mesh.castShadow = p.shadow && far - this.half < SHADE_REACH;
    }
  }
}
