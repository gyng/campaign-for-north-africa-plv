// The ground as square tiles that get coarser with distance. The graphics card lifts each point to its height.
import * as THREE from "three";
import { EDGE, FINE, type Frame, TILE } from "./frame.ts";
import { settle } from "./stand.ts";

/** Points for each hex, and the camera distance from which a tile is drawn that way. */
const LEVELS = [
  { fine: 16, from: 0 },
  { fine: 8, from: 30 },
  { fine: 4, from: 72 },
];
/** Tiles hang down at the rim, so no gap shows between a fine and a coarse one. */
const SKIRT = 0.12;
const HIGHEST = 1.6;

function sheet(fine: number) {
  const n = TILE * fine;
  const side = n + 3;
  const position = new Float32Array(side * side * 3);
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const [u, v] = [Math.min(Math.max(i - 1, 0), n), Math.min(Math.max(j - 1, 0), n)];
      const rim = i === 0 || j === 0 || i === side - 1 || j === side - 1;
      position.set([u / fine - TILE / 2, rim ? -SKIRT : 0, v / fine - TILE / 2], (j * side + i) * 3);
    }
  const index = new Uint16Array((side - 1) * (side - 1) * 6);
  let k = 0;
  for (let j = 0; j < side - 1; j++)
    for (let i = 0; i < side - 1; i++) {
      const a = j * side + i;
      index.set([a, a + side, a + 1, a + 1, a + side, a + side + 1], k);
      k += 6;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, HIGHEST / 2, 0), Math.hypot(TILE, HIGHEST) * 0.72);
  return g;
}

/** Puts a point at its height. The place on the map goes into `spot`. */
export function lifted(s: { vertexShader: string; uniforms: object }, tall: THREE.Texture) {
  Object.assign(s.uniforms, { tall: { value: tall } });
  s.vertexShader = s.vertexShader
    .replace(
      "#include <common>",
      `#include <common>
      uniform highp sampler2D tall;
      varying vec3 spot;`,
    )
    .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);")
    .replace(
      "#include <begin_vertex>",
      `vec3 transformed = position;
      vec2 ground = (modelMatrix * vec4(position, 1.0)).xz;
      ivec2 cell = ivec2(round((ground + ${EDGE}.0) * ${FINE}.0));
      transformed.y += texelFetch(tall, clamp(cell, ivec2(0), textureSize(tall, 0) - 1), 0).r;
      spot = vec3(vec2(cell) / ${FINE}.0 - ${EDGE}.0, transformed.y).xzy;`,
    )
    // Straight from the point's number, so two tiles agree to the last bit and no light shows between them.
    .replace(
      "#include <project_vertex>",
      "vec4 mvPosition = viewMatrix * vec4(spot, 1.0);\ngl_Position = projectionMatrix * mvPosition;",
    );
}

export function tiles(frame: Frame, tall: THREE.Texture, material: THREE.Material) {
  const group = new THREE.Group();
  const sheets = LEVELS.map((l) => sheet(l.fine));
  const shade = new THREE.MeshDepthMaterial();
  shade.onBeforeCompile = (s) => lifted(s, tall);
  for (let j = 0; j < frame.tilesZ; j++)
    for (let i = 0; i < frame.tilesX; i++) {
      const lod = new THREE.LOD();
      lod.position.set((i + 0.5) * TILE - EDGE, 0, (j + 0.5) * TILE - EDGE);
      sheets.forEach((g, k) => {
        const mesh = new THREE.Mesh(g, material);
        mesh.customDepthMaterial = shade;
        mesh.castShadow = mesh.receiveShadow = true;
        // Before all else, so that what is printed on it comes next and is covered by the rest.
        mesh.renderOrder = -3;
        lod.addLevel(mesh, LEVELS[k].from, 0.04);
      });
      group.add(lod);
    }
  settle(group);
  return group;
}
