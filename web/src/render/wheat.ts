// The farms of a war about wheat: a house of boards with an iron roof, a shed, a windmill, a tank on its stand, and three fields that
// are eaten from the farm outwards as the sim says. Then the dams, which are ponds in the red earth, and the rabbit-proof fence. All of
// it is drawn too large, as the men and the birds are. Only a campaign that sows wheat has any of it.
import * as THREE from "three";
import type { Country } from "../data/look.ts";
import type { Session } from "../sim/session.ts";
import type { Ground } from "./ground.ts";
import { gable } from "./land/buildings.ts";
import { Kit } from "./land/kit.ts";
import { dice, noise } from "./noise.ts";

type Point = [x: number, z: number];
/** The middle of each field from that of the farm, and half its size, in hexes. The house has the fourth corner. */
const FIELDS: [x: number, z: number, w: number, d: number][] = [
  [-0.42, 0.36, 0.34, 0.27],
  [0.4, 0.38, 0.32, 0.28],
  [-0.42, -0.34, 0.34, 0.26],
];
const HOUSE: Point = [0.4, -0.34];
/** Between the tufts in a row, and between the rows. */
const [TUFT, ROW] = [0.031, 0.044];
/** How high wheat stands beside birds that are drawn too large, and what is left of it. */
const HIGH = 0.075;
/** Room beside a road. */
const WAY = 0.05;
const GOLD = { ripe: "#e3b95a", pale: "#f0d186", foot: "#a07a35", stubble: "#c39a62", soil: "#a5643d" };

/** A bundle of ears: thin blades that lean apart, darker at the foot. */
function tuft() {
  const at: number[] = [];
  const tint: number[] = [];
  const c = new THREE.Color();
  const put = (p: number[], colour: string, light = 1) => {
    at.push(...p);
    c.set(colour).multiplyScalar(light);
    tint.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < 6; i++) {
    const a = i * 2.399;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const [r, lean, wide] = [0.1 + (i % 3) * 0.09, 0.16 + (i % 2) * 0.1, 0.075];
    const [fx, fz] = [dx * r, dz * r];
    const [tx, tz] = [dx * (r + lean), dz * (r + lean)];
    const top = 0.86 + (i % 3) * 0.08;
    put([fx - dz * wide * 0.6, 0, fz + dx * wide * 0.6], GOLD.foot);
    put([fx + dz * wide * 0.6, 0, fz - dx * wide * 0.6], GOLD.foot);
    put([tx * 0.92, top * 0.78, tz * 0.92], GOLD.ripe);
    // The ear, thicker and paler than the stalk.
    put([tx * 0.86 - dz * wide, top * 0.62, tz * 0.86 + dx * wide], GOLD.ripe, 1.02);
    put([tx * 0.86 + dz * wide, top * 0.62, tz * 0.86 - dx * wide], GOLD.ripe, 1.02);
    put([tx * 1.12, top, tz * 1.12], GOLD.pale, 1.08);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  // All of it is lit from above, or half of the blades would be black.
  g.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(
      at.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  return g;
}
type Wind = { value: number };
type Left = { value: number };
/** Wheat that sways, and is cut down to stubble where the share that is eaten has come past `when`. */
const standing = (left: Left, wind: Wind) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { left, wind });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float when; uniform float left, wind;")
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed = position;
        transformed.y *= mix(0.13, 1.0, whole);
        transformed.xz *= mix(0.62, 1.0, whole);
        vec2 at = instanceMatrix[3].xz;
        float gust = sin(wind * 1.7 + at.x * 5.0 + at.y * 3.0) + 0.5 * sin(wind * 3.1 + at.x * 11.0 - at.y * 7.0);
        transformed.x += gust * 0.07 * position.y * position.y * whole;`,
      )
      .replace(
        "#include <color_vertex>",
        "#include <color_vertex>\nfloat whole = 1.0 - smoothstep(when - 0.02, when + 0.02, 1.0 - left);\nvColor.rgb *= mix(vec3(0.9, 0.82, 0.8), vec3(1.0), whole);",
      );
    // A blade that turns its back is as bright as the others.
    s.fragmentShader = s.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal = nonPerturbedNormal = normalize(vNormal);",
    );
  };
  m.customProgramCacheKey = () => "wheat";
  return m;
};
/** The ground of the fields, gold under the wheat and red between the stubble. */
const soil = (left: Left) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  const [full, bare, red] = [GOLD.foot, GOLD.stubble, GOLD.soil].map((c) => ({ value: new THREE.Color(c) }));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { left, full, bare, red });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float when; attribute vec2 row; varying float vWhen; varying vec2 vRow;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWhen = when; vRow = row;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float left; uniform vec3 full, bare, red; varying float vWhen; varying vec2 vRow;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float whole = 1.0 - smoothstep(vWhen - 0.03, vWhen + 0.03, 1.0 - left);
        float line = smoothstep(0.35, 0.65, abs(fract(vRow.y / ${ROW}) - 0.5) * 2.0);
        diffuseColor.rgb = mix(mix(bare, red, line * 0.55), full * 1.25, whole);`,
      );
  };
  m.customProgramCacheKey = () => "wheat soil";
  return m;
};

const rod = (kit: Kit, a: number[], b: number[], r: number, colour: string) => {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const way = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), 4, 1, true).translate(0, way.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
  kit.put(g.translate(from.x, from.y, from.z), colour);
};
const [BOARD, IRON, RUST, POST, DARK] = ["#e4d8bf", "#b4b8b6", "#a4583c", "#7b6a55", "#4c443b"];
/** Four rooms with a verandah along the front, under one iron roof that has rusted on one side. */
function homestead() {
  const kit = new Kit();
  for (const x of [-0.44, 0, 0.44])
    for (const z of [-0.24, 0.24]) kit.box([0.05, 0.06, 0.05], [x, 0, z], POST);
  kit.box([0.98, 0.3, 0.58], [0, 0.05, -0.02], BOARD);
  // The boards, as lines of shadow.
  for (let k = 0; k < 5; k++) kit.box([0.99, 0.006, 0.59], [0, 0.09 + k * 0.055, -0.02], "#bdb096");
  gable(kit, 1.0, 0.6, [0, 0.35, -0.02], 0.24, IRON, 0.05, BOARD);
  for (let k = 0; k < 13; k++) kit.box([0.012, 0.012, 0.02], [-0.5 + k * 0.083, 0.345, 0.33], RUST);
  kit.face([-0.56, 0.27, 0.56], [0.56, 0.27, 0.56], [0.56, 0.37, 0.26], RUST);
  kit.face([-0.56, 0.27, 0.56], [0.56, 0.37, 0.26], [-0.56, 0.37, 0.26], RUST);
  kit.box([1.06, 0.04, 0.28], [0, 0.02, 0.41], "#8d7a60");
  for (const x of [-0.52, -0.17, 0.17, 0.52]) kit.box([0.028, 0.23, 0.028], [x, 0.05, 0.53], BOARD);
  kit.box([0.13, 0.22, 0.02], [0, 0.06, 0.275], DARK);
  for (const x of [-0.3, 0.3]) kit.box([0.14, 0.12, 0.02], [x, 0.15, 0.275], "#59666b");
  for (const x of [-0.3, 0.3]) kit.box([0.14, 0.12, 0.02], [x, 0.15, -0.315], "#59666b");
  kit
    .box([0.15, 0.5, 0.17], [0.58, 0, -0.05], "#9a6a50")
    .box([0.1, 0.12, 0.1], [0.58, 0.5, -0.05], "#8a5c45");
  return kit.done();
}
/** Posts, bush poles and iron, open at the front, with the season's bags in it. */
function shed() {
  const kit = new Kit();
  for (const x of [-0.42, 0, 0.42])
    for (const z of [-0.24, 0.24]) kit.box([0.04, 0.36, 0.04], [x, 0, z], POST);
  kit.box([0.88, 0.32, 0.02], [0, 0.02, -0.25], RUST);
  for (const s of [-1, 1]) kit.box([0.02, 0.32, 0.5], [s * 0.44, 0.02, 0], IRON);
  gable(kit, 0.92, 0.54, [0, 0.36, 0], 0.13, RUST, 0.03, IRON);
  for (let k = 0; k < 9; k++)
    kit.box([0.11, 0.06, 0.16], [-0.3 + (k % 3) * 0.12, Math.floor(k / 3) * 0.06, -0.1], "#cdb68a");
  kit.box([0.26, 0.1, 0.2], [0.24, 0.05, 0.05], "#8f3f2e");
  for (const [x, z] of [
    [0.14, 0.17],
    [0.34, 0.17],
  ])
    kit.box([0.09, 0.09, 0.02], [x, 0, z], DARK);
  return kit.done();
}
/** A round tank of ripples on a stand of bush timber. */
function tank() {
  const kit = new Kit();
  for (const x of [-0.13, 0.13])
    for (const z of [-0.13, 0.13]) rod(kit, [x * 1.15, 0, z * 1.15], [x, 0.36, z], 0.018, POST);
  rod(kit, [-0.14, 0.05, 0.14], [0.14, 0.3, 0.14], 0.01, POST);
  rod(kit, [0.14, 0.05, -0.14], [-0.14, 0.3, -0.14], 0.01, POST);
  kit.box([0.36, 0.03, 0.36], [0, 0.36, 0], "#8d7a60");
  for (let k = 0; k < 5; k++)
    kit.drum(k % 2 ? 0.16 : 0.168, k % 2 ? 0.168 : 0.16, 0.05, [0, 0.39 + k * 0.05, 0], IRON, 12);
  kit.drum(0.02, 0.165, 0.04, [0, 0.64, 0], RUST, 12);
  return kit.done();
}
/** The tower of a windmill, one high, with its tail. The wheel is apart, because it turns. */
function mill() {
  const kit = new Kit();
  const at = (y: number) => 0.17 * (1 - y) + 0.02 * y;
  const corners = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ];
  corners.forEach(([x, z], i) => {
    const [nx, nz] = corners[(i + 1) % 4];
    rod(kit, [x * 0.17, 0, z * 0.17], [x * 0.02, 0.98, z * 0.02], 0.009, "#8c8f8c");
    for (const [y, up] of [
      [0.08, 0.36],
      [0.36, 0.62],
      [0.62, 0.84],
    ]) {
      const [r, s] = [at(y), at(up)];
      rod(kit, [x * r, y, z * r], [nx * r, y, nz * r], 0.006, "#8c8f8c");
      rod(kit, [x * r, y, z * r], [nx * s, up, nz * s], 0.004, "#8c8f8c");
    }
  });
  rod(kit, [0, 0, 0], [0, 0.98, 0], 0.005, "#6f726f");
  rod(kit, [0.1, 1, 0], [-0.34, 1, 0], 0.009, "#6f726f");
  kit.box([0.16, 0.13, 0.008], [-0.34, 0.94, 0], RUST);
  return kit.done();
}
/** Eighteen blades of tin in a ring, which faces +x. */
function wheel() {
  const kit = new Kit();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const spot = (r: number, turn: number, x: number): [number, number, number] => [
      x,
      Math.cos(a + turn) * r,
      Math.sin(a + turn) * r,
    ];
    for (const back of [false, true]) {
      const [p, q, r, s] = [
        spot(0.07, -0.1, 0),
        spot(0.21, -0.1, 0),
        spot(0.21, 0.1, 0.03),
        spot(0.07, 0.12, 0.03),
      ];
      kit.face(p, back ? r : q, back ? q : r, i % 6 ? IRON : RUST);
      kit.face(p, back ? s : r, back ? r : s, i % 6 ? IRON : RUST);
    }
  }
  kit.box([0.05, 0.04, 0.04], [0, -0.02, 0], DARK);
  return kit.done();
}
/** Planks and a trough, where stock drank. */
const trough = () =>
  new Kit().box([0.3, 0.06, 0.09], [0, 0, 0], IRON).box([0.27, 0.005, 0.06], [0, 0.056, 0], "#54747a").done();

export class Farms {
  readonly group = new THREE.Group();
  private fields: { town: number; left: Left }[] = [];
  private wheels: THREE.InstancedMesh | null = null;
  private hubs: { x: number; y: number; z: number; turn: number; size: number }[] = [];
  private wind: Wind = { value: 0 };
  private at = new THREE.Object3D();
  private session: Session;
  private ground: Ground;

  constructor(session: Session, ground: Ground) {
    [this.session, this.ground] = [session, ground];
    const { towns } = session.catalog;
    if (!towns.some((t) => t.wheat > 0)) return;
    const country = ground.land.country;
    const sets = new Map<() => THREE.BufferGeometry, THREE.Matrix4[]>();
    const put = (shape: () => THREE.BufferGeometry, x: number, z: number, turn: number, size: number) => {
      const list = sets.get(shape) ?? [];
      sets.set(shape, list);
      this.at.position.set(x, ground.height(x, z) - 0.002, z);
      this.at.rotation.set(0, turn, 0);
      this.at.scale.setScalar(size);
      this.at.updateMatrix();
      list.push(this.at.matrix.clone());
      if (shape === mill) this.hubs.push({ x, y: ground.height(x, z), z, turn, size });
    };
    /** The nearest place to a spot that is dry and beside every road. */
    const free = (x: number, z: number, room: number): Point => {
      for (let k = 0; k < 80; k++) {
        const [a, r] = [k * 2.4, 0.03 * Math.sqrt(k)];
        const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
        if (ground.land.wayOff(px, pz) > room && ground.height(px, pz) > 0.02) return [px, pz];
      }
      return [x, z];
    };
    const tall = tuft();
    towns.forEach((t, i) => {
      const { x, z } = session.towns[i];
      const roll = dice(i * 331 + 7);
      // Turned by a quarter, so that not every house has the same neighbours.
      const turn = (Math.floor(roll() * 4) * Math.PI) / 2 + (roll() - 0.5) * 0.14;
      const spot = (dx: number, dz: number): Point => [
        x + Math.cos(turn) * dx + Math.sin(turn) * dz,
        z - Math.sin(turn) * dx + Math.cos(turn) * dz,
      ];
      if (t.wheat > 0) {
        this.sow(i, t.wheat, spot, tall);
        put(homestead, ...free(...spot(...HOUSE), 0.2), turn, 0.27);
        put(shed, ...free(...spot(HOUSE[0] + 0.32, HOUSE[1] + 0.14), 0.13), turn - 0.4, 0.21);
        put(tank, ...free(...spot(HOUSE[0] + 0.05, HOUSE[1] - 0.24), 0.08), turn, 0.26);
        put(mill, ...free(...spot(HOUSE[0] - 0.2, HOUSE[1] - 0.24), 0.08), 0.5, 0.44);
      } else if (t.oasis) {
        // Beside the middle, where the counter and the men are.
        const [px, pz] = free(x + 0.22, z - 0.42, 0.3);
        this.dam(px, pz, 0.24 + roll() * 0.05, country);
        put(mill, ...free(px + 0.36, pz - 0.18, 0.08), 0.5, 0.46);
        put(trough, ...free(px + 0.36, pz + 0.05, 0.08), 0.3, 0.4);
      }
    });
    const paint = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const stand = (g: THREE.BufferGeometry, list: THREE.Matrix4[]) => {
      const mesh = new THREE.InstancedMesh(g, paint, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    for (const [shape, list] of sets) stand(shape(), list);
    this.wheels = stand(
      wheel(),
      this.hubs.map(() => new THREE.Matrix4()),
    );
    this.fence();
    this.update(0, 0);
  }

  /** Three fields, and in what order they are eaten: from the farm outwards, and never quite evenly. */
  private sow(town: number, much: number, spot: (x: number, z: number) => Point, tall: THREE.BufferGeometry) {
    const { ground } = this;
    const left: Left = { value: 1 };
    const size = Math.sqrt(much / 10);
    const at: THREE.Matrix4[] = [];
    const when: number[] = [];
    const far = Math.hypot(0.74, 0.64) * size;
    const order = (dx: number, dz: number, x: number, z: number) =>
      THREE.MathUtils.clamp(
        (Math.hypot(dx, dz) / far) ** 1.35 * 0.86 + (noise(x * 9, z * 9) - 0.35) * 0.3,
        0.02,
        0.98,
      );
    const flat: number[] = [];
    const [ripe, rows]: number[][] = [[], []];
    const { at: o } = this;
    for (const [cx, cz, w, d] of FIELDS) {
      const [hw, hd] = [w * size, d * size];
      const [mx, mz] = [cx * size, cz * size];
      const open = (dx: number, dz: number) => {
        const [x, z] = spot(dx, dz);
        return ground.land.wayOff(x, z) > WAY && ground.height(x, z) > 0.012;
      };
      for (let u = -hw; u <= hw; u += TUFT)
        for (let v = -hd; v <= hd; v += ROW) {
          const [dx, dz] = [mx + u + (noise(u * 90, v * 90 + town) - 0.5) * 0.02, mz + v];
          if (!open(dx, dz)) continue;
          const [x, z] = spot(dx, dz);
          o.position.set(x, ground.height(x, z) - 0.001, z);
          o.rotation.set(0, noise(x * 77, z * 77) * 9, 0);
          const tallness = HIGH * (0.86 + noise(x * 21, z * 21) * 0.3);
          o.scale.set(HIGH * 0.9, tallness, HIGH * 0.9);
          o.updateMatrix();
          at.push(o.matrix.clone());
          when.push(order(dx, dz, x, z));
        }
      // The ground under them, in squares that follow the land.
      const [nu, nv] = [18, 14];
      const corner = (i: number, k: number) => {
        const [dx, dz] = [mx - hw * 1.04 + (2.08 * hw * i) / nu, mz - hd * 1.05 + (2.1 * hd * k) / nv];
        const [x, z] = spot(dx, dz);
        return { dx, dz, x, z, y: ground.height(x, z) + 0.004 };
      };
      for (let i = 0; i < nu; i++)
        for (let k = 0; k < nv; k++) {
          const [a, b, c, e] = [corner(i, k), corner(i, k + 1), corner(i + 1, k + 1), corner(i + 1, k)];
          if (![a, b, c, e].every((p) => open(p.dx, p.dz))) continue;
          for (const p of [a, b, c, a, c, e]) {
            flat.push(p.x, p.y, p.z);
            ripe.push(order(p.dx, p.dz, p.x, p.z));
            rows.push(p.dx, p.dz);
          }
        }
    }
    const g = tall.clone();
    g.setAttribute("when", new THREE.InstancedBufferAttribute(new Float32Array(when), 1));
    const mesh = new THREE.InstancedMesh(g, standing(left, this.wind), at.length);
    at.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    const under = new THREE.BufferGeometry();
    under.setAttribute("position", new THREE.Float32BufferAttribute(flat, 3));
    under.setAttribute("when", new THREE.Float32BufferAttribute(ripe, 1));
    under.setAttribute("row", new THREE.Float32BufferAttribute(rows, 2));
    under.computeVertexNormals();
    const land = new THREE.Mesh(under, soil(left));
    land.receiveShadow = true;
    this.group.add(mesh, land);
    this.fields.push({ town, left });
  }

  /** A pond that was dug with a horse and a scoop: brown water, and the earth thrown up round it. */
  private dam(x: number, z: number, r: number, { water }: Country) {
    const N = 28;
    const at: number[] = [];
    const tint: number[] = [];
    const c = new THREE.Color();
    const level = this.ground.height(x, z) + 0.02;
    // Out from the water: its edge, the inner foot of the bank, the top, and the outer foot.
    const rings: [r: number, up: number, colour: string][] = [
      [0.86, -0.002, "#8a5a3c"],
      [1.0, 0.012, "#a8643e"],
      [1.16, 0.036, "#bd7748"],
      [1.42, -0.03, "#b8764a"],
    ];
    const spot = (i: number, ring: number) => {
      const a = (i / N) * Math.PI * 2;
      const [k, up] = rings[ring];
      const wob = 1 + (noise(Math.cos(a) * 2 + x * 3, Math.sin(a) * 2 + z * 3) - 0.5) * 0.35;
      const [px, pz] = [x + Math.cos(a) * r * k * wob * 1.25, z + Math.sin(a) * r * k * wob];
      const y = ring === 3 ? this.ground.height(px, pz) - 0.006 : level + up;
      return { p: [px, y, pz], colour: rings[ring][2] };
    };
    const quad = (list: { p: number[]; colour: string }[]) => {
      for (const { p, colour } of list) {
        at.push(...p);
        c.set(colour);
        tint.push(c.r, c.g, c.b);
      }
    };
    for (let ring = 1; ring < rings.length; ring++)
      for (let i = 0; i < N; i++) {
        const [a, b, d, e] = [spot(i, ring - 1), spot(i + 1, ring - 1), spot(i + 1, ring), spot(i, ring)];
        quad([a, b, d, a, d, e]);
      }
    const bank = new THREE.BufferGeometry();
    bank.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    bank.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
    bank.computeVertexNormals();
    const earth = new THREE.Mesh(
      bank,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
    );
    earth.receiveShadow = true;
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(r * 1.08, N).rotateX(-Math.PI / 2).scale(1.25, 1, 1),
      new THREE.MeshStandardMaterial({ color: water.deep, roughness: 0.12, metalness: 0.15 }),
    );
    pond.position.set(x, level + 0.004, z);
    pond.receiveShadow = true;
    this.group.add(earth, pond);
  }

  /** Posts and five wires, from the north of the map to the south, wherever the printed map has it. */
  private fence() {
    const { ground } = this;
    const posts: THREE.Matrix4[] = [];
    const wires: number[] = [];
    const [APART, TALL] = [0.13, 0.075];
    for (const { kind, points } of this.session.catalog.borders) {
      if (kind !== "state") continue;
      let last: number[] | null = null;
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
        const n = Math.max(Math.round(Math.hypot(bx - ax, bz - az) / APART), 1);
        for (let k = 0; k < n; k++) {
          const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
          const y = ground.height(x, z);
          const out = x < 0 || z < 0 || x > ground.width || z > ground.depth;
          // Roads and railways go through a gate.
          if (out || y < 0.012 || ground.land.wayOff(x, z) < 0.05) {
            last = null;
            continue;
          }
          this.at.position.set(x, y - 0.004, z);
          this.at.rotation.set(0, noise(x * 40, z * 40), (noise(x * 31, z * 53) - 0.5) * 0.2);
          this.at.scale.set(1, 0.9 + noise(x * 60, z * 60) * 0.25, 1);
          this.at.updateMatrix();
          posts.push(this.at.matrix.clone());
          const here = [x, y, z];
          if (last)
            for (const up of [0.22, 0.42, 0.62, 0.82])
              wires.push(last[0], last[1] + up * TALL, last[2], x, y + up * TALL, z);
          last = here;
        }
      }
    }
    if (!posts.length) return;
    const shape = new Kit().box([0.011, TALL, 0.011], [0, 0, 0], "#8c7f70").done();
    const mesh = new THREE.InstancedMesh(
      shape,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
      posts.length,
    );
    posts.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    const thread = new THREE.BufferGeometry();
    thread.setAttribute("position", new THREE.Float32BufferAttribute(wires, 3));
    this.group.add(
      mesh,
      new THREE.LineSegments(
        thread,
        new THREE.LineBasicMaterial({ color: "#8f8678", transparent: true, opacity: 0.55 }),
      ),
    );
  }

  /** `dt` is for the wind, which blows in a pause too. */
  update(dt: number, gale: number) {
    if (!this.wheels) return;
    this.wind.value += dt * (0.8 + gale);
    const k = dt > 0 ? 1 - Math.exp(-dt * 2) : 1;
    for (const { town, left } of this.fields) {
      const want = Math.max(this.session.towns[town].wheat, 0);
      left.value += (want - left.value) * (Math.abs(want - left.value) > 0.3 ? 1 : k);
    }
    const { at, hubs, wheels } = this;
    hubs.forEach(({ x, y, z, turn, size }, i) => {
      at.position.set(x + Math.cos(turn) * 0.1 * size, y + size, z - Math.sin(turn) * 0.1 * size);
      at.rotation.set(this.wind.value * (0.9 + (i % 5) * 0.12) + i, turn, 0, "YXZ");
      at.scale.setScalar(size);
      at.updateMatrix();
      wheels.setMatrixAt(i, at.matrix);
    });
    at.rotation.set(0, 0, 0, "XYZ");
    wheels.instanceMatrix.needsUpdate = true;
  }
}
