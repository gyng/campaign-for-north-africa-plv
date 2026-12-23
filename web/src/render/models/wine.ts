// The wine with the lunch: a tumbler, and a flask in its straw. One unit is about 3.3 cm.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { dice, noise } from "../noise.ts";
import { liquid } from "./fun.ts";
import { bend, dye, levels, still } from "./still.ts";

const turned = (side: [number, number][], round = 64) =>
  new THREE.LatheGeometry(
    side.map(([r, y]) => new THREE.Vector2(r, y)),
    round,
  );
const SIDES = 10;
/** Pressed flat sides, round again at the lip. */
const pressed = (v: THREE.Vector3) => {
  const step = (Math.PI * 2) / SIDES;
  const a = Math.atan2(v.z, v.x);
  const flat = Math.cos(step / 2) / Math.cos((((a % step) + step) % step) - step / 2);
  const k = 1 + (flat - 1) * THREE.MathUtils.smoothstep(2.05 - v.y, 0, 0.3);
  v.x *= k;
  v.z *= k;
};
const LEVEL = 1.72;

function tumbler(fine: boolean) {
  const outside: [number, number][] = [
    [0.01, 0.03],
    [0.72, 0.03],
    [0.8, 0],
    [0.86, 0.04],
    [0.9, 0.2],
    [0.98, 0.8],
    [1.06, 1.5],
    [1.11, 2],
    [1.14, 2.6],
    [1.13, 2.66],
  ];
  const inside: [number, number][] = [
    [1.1, 2.66],
    [1.08, 2.6],
    [1.04, 2],
    [0.98, 1.5],
    [0.88, 0.8],
    [0.78, 0.42],
    [0.6, 0.32],
    [0.01, 0.3],
  ];
  return [bend(turned(outside, fine ? 60 : 30), pressed), turned(inside, fine ? 40 : 20)] as const;
}
/** It climbs the glass a little where they meet, and is thin and bright there. */
function wine(fine: boolean) {
  const g = turned(
    [
      [0.01, 0.32],
      [0.59, 0.34],
      [0.77, 0.44],
      [0.87, 0.8],
      [0.97, 1.5],
      [0.995, LEVEL + 0.03],
      [0.97, LEVEL + 0.008],
      [0.9, LEVEL],
      [0.75, LEVEL],
      [0.6, LEVEL],
      [0.45, LEVEL],
      [0.3, LEVEL],
      [0.15, LEVEL],
      [0.01, LEVEL],
    ],
    fine ? 40 : 20,
  );
  const [deep, thin] = [new THREE.Color("#3a050c"), new THREE.Color("#8c1420")];
  return dye(g, (x, y, z, c) => {
    const r = Math.hypot(x, z);
    c.copy(deep).lerp(
      thin,
      THREE.MathUtils.smoothstep(r, 0.86, 0.99) * THREE.MathUtils.smoothstep(y, 1.2, LEVEL) * 0.8,
    );
  });
}
const FLASK: [number, number][] = [
  [0.01, 0.1],
  [0.9, 0.05],
  [1.3, 0.1],
  [1.62, 0.5],
  [1.78, 1.2],
  [1.76, 2],
  [1.55, 2.8],
  [1.18, 3.5],
  [0.8, 4.1],
  [0.56, 4.8],
  [0.45, 5.6],
  [0.41, 6.6],
  [0.4, 7.3],
  [0.47, 7.32],
  [0.48, 7.5],
  [0.4, 7.54],
  [0.32, 7.5],
  [0.31, 7.1],
];
const profile = new THREE.SplineCurve(FLASK.map(([r, y]) => new THREE.Vector2(r, y)));
const glassAt = (y: number) => {
  for (let i = 1; i < 14; i++) {
    const [[r0, y0], [r1, y1]] = [FLASK[i - 1], FLASK[i]];
    if (y >= y0 && y <= y1 && y1 > y0) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return 1;
};
/** Rush leaves, wound upright and tied around with cord. */
function straw(fine: boolean) {
  const roll = dice(1941);
  const made: THREE.BufferGeometry[] = [];
  const leaves = fine ? 64 : 32;
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2;
    const [lean, tall, shade] = [(roll() - 0.5) * 0.07, 3.15 + roll() * 0.3, roll()];
    const line = Array.from({ length: 12 }, (_, k) => {
      const y = 0.14 + (k / 11) * tall;
      const r = glassAt(y) + 0.045 + 0.02 * Math.sin(k * 1.9 + i * 2);
      const at = a + lean * Math.sin(k * 0.5);
      return new THREE.Vector3(Math.cos(at) * r, y, Math.sin(at) * r);
    });
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), fine ? 8 : 4, fine ? 0.095 : 0.18, 3);
    made.push(
      dye(g, (x, y, z, c) => {
        c.set("#b08a45").lerp(new THREE.Color("#d8b873"), shade);
        c.multiplyScalar(0.72 + 0.4 * noise(x * 9 + i, y * 2 + z));
      }),
    );
  }
  const cord = (y: number, thick: number) => {
    const g = new THREE.TorusGeometry(glassAt(y) + 0.12, thick, fine ? 4 : 3, fine ? 48 : 20)
      .rotateX(Math.PI / 2)
      .translate(0, y, 0);
    bend(g, (v) => {
      const a = Math.atan2(v.z, v.x);
      v.y += 0.03 * Math.sin(a * 2 + y * 3);
      const k = 1 + (0.035 * Math.sin(a * 37)) / glassAt(y);
      v.x *= k;
      v.z *= k;
    });
    return dye(g, (x, _, z, c) => c.set("#8d6a31").multiplyScalar(0.8 + 0.35 * noise(x * 12, z * 12)));
  };
  made.push(
    cord(0.42, 0.1),
    cord(1, 0.055),
    cord(1.1, 0.055),
    cord(2.1, 0.055),
    cord(2.2, 0.055),
    cord(3.05, 0.1),
    cord(3.2, 0.08),
  );
  return mergeGeometries(made);
}
/** Where the glass stood before. */
function stain() {
  const g = new THREE.RingGeometry(0.74, 0.9, 48, 2).rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({
    color: "#2e0710",
    roughness: 0.35,
    transparent: true,
    depthWrite: false,
  });
  m.vertexColors = true;
  const p = g.attributes.position;
  const colours = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const middle = 1 - Math.abs(Math.hypot(x, z) - 0.82) / 0.08;
    const dry = THREE.MathUtils.smoothstep(noise(x * 2.2 + 4, z * 2.2 + 4), 0.25, 0.6);
    colours.set([1, 1, 1, Math.max(0, middle) * dry * 0.75], i * 4);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colours, 4));
  const ring = new THREE.Mesh(g, m);
  ring.receiveShadow = true;
  return ring;
}

/** Clear glass shows where it turns away from you, and where it catches the light. */
function clear(m: THREE.Material) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float turned = 1.0 - abs(dot(normalize(vViewPosition), normal));
      float shine = max(0.0, dot(outgoingLight - totalDiffuse, vec3(0.33)));
      diffuseColor.a = clamp(0.015 + 0.6 * pow(turned, 3.5) + shine * 1.6, 0.0, 0.9);
      #include <opaque_fragment>`,
    );
  };
}

/** Where the glass stands. */
const [gx, gz] = [4.6, -5.6];
const GLASS = new THREE.Box3(
  new THREE.Vector3(gx - 1.2, 0, gz - 1.2),
  new THREE.Vector3(gx + 1.2, 2.7, gz + 1.2),
);
/** Whether a ray in the same space meets the glass. */
export const tumblerHit = (ray: THREE.Ray) => ray.intersectsBox(GLASS);

function pour(fine: boolean) {
  const { group, add } = still();
  const stand = (mesh: THREE.Object3D, x: number, z: number, y = 0) => mesh.position.set(x, y, z);
  const [outside, inside] = tumbler(fine);
  // Drawn from the inside out, so that each layer shows through the next.
  const glass = {
    color: "#b9cbc2",
    roughness: 0.04,
    transparent: true,
    depthWrite: false,
    envMapIntensity: 0.6,
  };
  const red = add(wine(fine), {
    roughness: 0.12,
    clearcoat: 0.5,
    clearcoatRoughness: 0.03,
    envMapIntensity: 0.12,
  });
  liquid(red.material, LEVEL);
  const back = add(inside, { ...glass, side: THREE.DoubleSide }, false);
  const front = add(outside, glass, false);
  clear(back.material);
  clear(front.material);
  [back.renderOrder, front.renderOrder] = [1, 2];
  for (const mesh of [red, back, front]) stand(mesh, gx, gz);
  const ring = stain();
  stand(ring, gx - 1.9, gz + 0.9, 0.012);
  group.add(ring);

  const flask = new THREE.LatheGeometry(profile.getPoints(fine ? 30 : 16), fine ? 32 : 18);
  const green = add(flask, {
    color: "#16240f",
    roughness: 0.07,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 0.4,
  });
  const rush = add(straw(fine), { roughness: 0.85, envMapIntensity: 0.06 });
  for (const mesh of [green, rush]) stand(mesh, -0.6, -7.6);

  const cork = new THREE.CylinderGeometry(0.33, 0.3, 1.15, fine ? 18 : 9, 6).rotateZ(Math.PI / 2);
  dye(cork, (x, y, z, c) => {
    c.set("#b98d5c").multiplyScalar(0.75 + 0.4 * noise(x * 14 + 3, (y + z) * 14 + 3));
    if (x < -0.42) c.lerp(new THREE.Color("#5a1220"), 0.75);
  });
  const stopper = add(cork, { roughness: 0.9, envMapIntensity: 0.05 });
  stand(stopper, 2, -6.3, 0.32);
  stopper.rotation.y = 0.6;
  return group;
}

export const drink = () => levels(pour);
