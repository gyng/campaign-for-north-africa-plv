// Emus. A mob is a crowd of birds that each go their own way round one middle: they peck, look up, walk on, and run when there is
// a reason to. The legs, the neck and the feathers move on the graphics card, from four numbers for each bird. When somebody
// shoots at them they run off to all sides at first, and gather again on the way. No blood: a bird that is hit sits down.
import * as THREE from "three";
import type { Fx } from "./fx.ts";
import type { Ground } from "./ground.ts";

/** Hexes for a metre, as large as the men are drawn, and a little more, or they would be lost in the wheat. */
const METRE = 0.045 * 1.75;
/** The most that are drawn in all, and in one mob. */
const [MOST, HERD] = [1100, 46];
/** Birds that stand for a point of the sim, which is about a hundred. */
const EACH = 3.3;
/** Seconds that a bird which was hit stays where it sits. */
const SITS = 22;
/** Metres that a bird gains in one turn of its legs, walking and running. */
const [STEP, STRIDE] = [1.15, 2.7];

type Bird = {
  x: number;
  z: number;
  turn: number;
  speed: number;
  /** Where it wants to be in the mob, as forward and to the right, in parts of the mob's width. */
  f: number;
  r: number;
  /** Turns of its legs, how fast it runs from 0 to 1, how far its head is down, and until when it leaves that so. */
  phase: number;
  run: number;
  down: number;
  wants: number;
  wait: number;
  /** Seconds in which it runs its own way, and that way. */
  fright: number;
  way: number;
  size: number;
  shade: number;
};
type Mob = {
  birds: Bird[];
  seen: number;
  /** Seconds since its unit left for good, and how large it was drawn. */
  gone: number;
  size: number;
};
/** Seconds in which a mob that leaves for good runs out of the picture. */
const LEAVES = 4;
type Fallen = { x: number; z: number; turn: number; size: number; shade: number; age: number };
export type Herd = {
  id: number;
  x: number;
  z: number;
  turn: number;
  pace: number;
  points: number;
  /** Seen now, and not only remembered. */
  seen: boolean;
};

/** Bones: the body, two bones in each leg, the neck, the head, and what is loose. The second number is how far along it is. */
const [BODY, THIGH, SHANK, NECK, LOOSE] = [0, 1, 2, 5, 7];
const HIP = [-0.02, 0.98] as const;
const ANKLE = [-0.12, 0.54] as const;
const ROOT = [0.36, 1.14] as const;

type V = [number, number, number];
function shape() {
  const at: number[] = [];
  const tint: number[] = [];
  const bone: number[] = [];
  const c = new THREE.Color();
  type Spot = { p: V; w?: number };
  const tri = (list: Spot[], part: number, colour: string, light = 1) => {
    for (const { p, w = 0 } of list) {
      at.push(...p);
      c.set(colour).multiplyScalar(light);
      tint.push(c.r, c.g, c.b);
      bone.push(part, w);
    }
  };
  /** Rings from one point to the next, each with its half height and half width, across the way they go. */
  const tube = (
    rings: { x: number; y: number; z?: number; h: number; w: number; along?: number }[],
    sides: number,
    part: number,
    colours: string[],
    lit = true,
  ) => {
    const ring = rings.map((r, i) => {
      const [a, b] = [rings[Math.max(i - 1, 0)], rings[Math.min(i + 1, rings.length - 1)]];
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const [nx, ny] = [-(b.y - a.y) / long, (b.x - a.x) / long];
      return Array.from({ length: sides }, (_, k): Spot => {
        const t = ((k + 0.5) / sides) * Math.PI * 2;
        const up = Math.cos(t) * r.h;
        return { p: [r.x + nx * up, r.y + ny * up, (r.z ?? 0) + Math.sin(t) * r.w], w: r.along ?? 0 };
      });
    });
    for (let i = 1; i < ring.length; i++)
      for (let k = 0; k < sides; k++) {
        const j = (k + 1) % sides;
        const [a, b, d, e] = [ring[i - 1][k], ring[i][k], ring[i][j], ring[i - 1][j]];
        const colour = colours[Math.min(i - 1, colours.length - 1)];
        // Paler below, and no two feathers alike.
        const light = lit ? 0.9 + 0.2 * Math.abs(Math.sin(i * 7.1 + k * 3.7)) : 1;
        tri([a, d, b], part, colour, light);
        tri([a, e, d], part, colour, light);
      }
  };
  const [DARK, BROWN, DUN, SKIN, LEG] = ["#54422f", "#6b543b", "#8a7050", "#6d94ad", "#6f6a5c"];
  // The body, from the stern to the breast: high in the back, like a haystack on legs.
  tube(
    [
      { x: -0.66, y: 0.98, h: 0.02, w: 0.02 },
      { x: -0.56, y: 1.02, h: 0.16, w: 0.15 },
      { x: -0.3, y: 1.1, h: 0.29, w: 0.26 },
      { x: 0.0, y: 1.13, h: 0.31, w: 0.28 },
      { x: 0.26, y: 1.12, h: 0.24, w: 0.21 },
      { x: 0.42, y: 1.15, h: 0.12, w: 0.11 },
    ],
    8,
    BODY,
    [BROWN, BROWN, DARK, BROWN, BROWN],
  );
  // Loose feathers that hang down over the sides and the stern, parted along the back.
  for (const s of [1, -1])
    for (let i = 0; i < 7; i++) {
      const x = 0.24 - i * 0.135;
      const top: V = [x, 1.36 - Math.abs(i - 2) * 0.025, s * 0.1];
      const low: V = [x - 0.17, 0.8 + (i % 2) * 0.05 + (i > 4 ? 0.06 : 0), s * (0.31 - i * 0.012)];
      const mid = (dx: number): V => [x + dx, 1.12, s * 0.31];
      const colour = [DUN, BROWN, DARK][i % 3];
      tri(
        [
          { p: top, w: 0.1 },
          { p: mid(0.1), w: 0.4 },
          { p: mid(-0.12), w: 0.4 },
        ],
        LOOSE,
        colour,
      );
      tri(
        [
          { p: mid(0.1), w: 0.4 },
          { p: low, w: 1 },
          { p: mid(-0.12), w: 0.4 },
        ],
        LOOSE,
        colour,
        0.9,
      );
    }
  for (let i = -2; i < 3; i++)
    tri(
      [
        { p: [-0.42, 1.24, i * 0.05 - 0.05], w: 0.2 },
        { p: [-0.42, 1.2, i * 0.05 + 0.06], w: 0.2 },
        { p: [-0.84 + Math.abs(i) * 0.05, 0.78, i * 0.085], w: 1 },
      ],
      LOOSE,
      i % 2 ? DUN : BROWN,
    );
  // The neck: ragged brown at the root, then blue skin under thin black hair.
  tube(
    [
      { x: 0.3, y: 1.13, h: 0.17, w: 0.14, along: 0 },
      { x: 0.43, y: 1.28, h: 0.105, w: 0.09, along: 0.25 },
      { x: 0.5, y: 1.46, h: 0.066, w: 0.058, along: 0.55 },
      { x: 0.54, y: 1.64, h: 0.05, w: 0.045, along: 0.85 },
      { x: 0.57, y: 1.76, h: 0.05, w: 0.045, along: 1 },
    ],
    6,
    NECK,
    [BROWN, BROWN, "#4b4f55", SKIN],
  );
  // The head, a flat dark bill, a tuft that will not lie down, and an eye the colour of strong tea.
  tube(
    [
      { x: 0.5, y: 1.79, h: 0.035, w: 0.03, along: 1 },
      { x: 0.55, y: 1.81, h: 0.075, w: 0.06, along: 1 },
      { x: 0.65, y: 1.8, h: 0.066, w: 0.052, along: 1 },
      { x: 0.71, y: 1.785, h: 0.036, w: 0.034, along: 1 },
      { x: 0.83, y: 1.76, h: 0.008, w: 0.014, along: 1 },
    ],
    6,
    NECK,
    ["#2f2b28", "#3b3733", "#4d565c", "#2a2725"],
  );
  for (const z of [-0.03, 0, 0.03])
    tri(
      [
        { p: [0.5, 1.85, z - 0.012], w: 1 },
        { p: [0.62, 1.86, z + 0.012], w: 1 },
        { p: [0.5 - Math.abs(z), 1.95 - Math.abs(z), z * 2], w: 1 },
      ],
      NECK,
      "#1f1c1a",
    );
  for (const s of [1, -1]) {
    const eye = (dx: number, dy: number): Spot => ({ p: [0.645 + dx, 1.815 + dy, s * 0.058], w: 1 });
    tri([eye(-0.017, 0), eye(0.0, 0.017), eye(0.017, 0)], NECK, "#c8752a");
    tri([eye(-0.017, 0), eye(0.0, -0.017), eye(0.017, 0)], NECK, "#c8752a");
    // Legs: a feathered drumstick, a long bare shank, and three toes.
    const part = s > 0 ? 0 : 2;
    const z = s * 0.115;
    tube(
      [
        { x: HIP[0] + 0.02, y: HIP[1] + 0.06, z, h: 0.15, w: 0.1 },
        { x: -0.04, y: 0.78, z, h: 0.1, w: 0.075 },
        { x: ANKLE[0], y: ANKLE[1], z, h: 0.035, w: 0.032 },
      ],
      6,
      THIGH + part,
      [BROWN, DUN],
    );
    tube(
      [
        { x: ANKLE[0] - 0.01, y: ANKLE[1] + 0.02, z, h: 0.038, w: 0.034 },
        { x: -0.07, y: 0.3, z, h: 0.026, w: 0.024 },
        { x: -0.02, y: 0.03, z, h: 0.03, w: 0.028 },
      ],
      5,
      SHANK + part,
      [LEG],
    );
    for (const [dx, dz] of [
      [0.21, 0],
      [0.16, 0.085],
      [0.16, -0.085],
    ])
      tri(
        [
          { p: [-0.05, 0.05, z - (dz ? Math.sign(dz) * -0.02 : 0.03)] },
          { p: [-0.05, 0.035, z + (dz ? 0 : 0.03)] },
          { p: [dx, 0.008, z + dz] },
        ],
        SHANK + part,
        LEG,
        0.8,
      );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  g.setAttribute("bone", new THREE.Float32BufferAttribute(bone, 2));
  g.computeVertexNormals();
  return g;
}

/** Bends a bird. `pose` is the turn of its legs, how fast it runs, how far down its head is, and how far it has sat down. */
const BEND = `
attribute vec2 bone; attribute vec4 pose;
vec2 swing(vec2 p, vec2 at, float by) { float c = cos(by), s = sin(by); p -= at; return at + vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
vec3 bend(vec3 p) {
  float run = pose.y, down = pose.z, sit = pose.w;
  float left = step(2.5, bone.x) * step(bone.x, 4.5);
  float turn = pose.x + left * 3.14159;
  float beat = pose.x * 2.0;
  if (bone.x > 0.5 && bone.x < 4.5) {
    // A leg that comes forward folds and lifts its foot. One that carries the bird is nearly straight and goes back.
    float lift = max(cos(turn), 0.0);
    float shank = step(1.5, mod(bone.x - left * 2.0, 3.0));
    if (shank > 0.5) p.xy = swing(p.xy, vec2(${ANKLE[0]}, ${ANKLE[1]}), -run * (1.75 * lift * lift - 0.18));
    p.xy = swing(p.xy, vec2(${HIP[0]}, ${HIP[1]}), run * (0.86 * sin(turn) + 0.12) + sit * 0.3);
    p.y = mix(p.y, p.y * 0.3 + 0.02, sit);
    p.y += run * 0.05 * (cos(beat) * 0.5 + 0.5) * step(p.y, 2.0);
    return p;
  }
  float w = bone.y;
  if (bone.x > 4.5 && bone.x < 5.5) {
    // The neck bends along its length: down to the ground, forward in a run, and it pumps with every step.
    p.xy = mix(p.xy, vec2(${ROOT[0]}, ${ROOT[1]}) + (p.xy - vec2(${ROOT[0]}, ${ROOT[1]})) * vec2(1.0, 1.42), down * w);
    float by = -down * (1.25 + 0.9 * w) - run * run * 0.42 * w + run * 0.2 * sin(beat + 0.9) * w + sit * 0.25 * w;
    p.xy = swing(p.xy, vec2(${ROOT[0]}, ${ROOT[1]}), by);
    // It looks where it goes, whatever the neck does.
    p.z += 0.03 * sin(pose.x * 0.5) * w * (1.0 - run);
  }
  if (bone.x > 6.5) {
    // Loose feathers are always a little late.
    p.y += run * 0.085 * w * sin(beat - 1.4 + p.x * 3.0);
    p.z += sign(p.z) * run * 0.05 * w * (1.0 + sin(beat - 0.7 + p.x * 4.0));
    p.x -= run * 0.07 * w;
  }
  p.xy = swing(p.xy, vec2(${HIP[0]}, ${HIP[1]}), -run * 0.13 - down * 0.42 + 0.05 * run * sin(beat));
  p.y += run * 0.07 * cos(beat) - sit * 0.66;
  p.z += run * 0.05 * sin(pose.x) * p.y;
  return p;
}`;
const bent = (m: THREE.Material) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${BEND}`)
      .replace("#include <begin_vertex>", "vec3 transformed = bend(position);");
  };
  return m;
};

const between = (a: number, b: number) =>
  THREE.MathUtils.euclideanModulo(b - a + Math.PI, Math.PI * 2) - Math.PI;

export class Mobs {
  readonly mesh: THREE.InstancedMesh;
  private pose: THREE.InstancedBufferAttribute;
  private mobs = new Map<number, Mob>();
  private fallen: Fallen[] = [];
  private used = 0;
  private turn = 0;
  private at = new THREE.Object3D();
  private tint = new THREE.Color();
  private ground: Ground;
  private fx: Fx;

  constructor(ground: Ground, fx: Fx) {
    [this.ground, this.fx] = [ground, fx];
    const g = shape();
    this.pose = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    this.pose.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("pose", this.pose);
    const paint = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.InstancedMesh(g, bent(paint), MOST);
    this.mesh.customDepthMaterial = bent(
      new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }),
    );
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, this.tint);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
  }
  reset() {
    this.mobs.clear();
    this.fallen.length = 0;
  }
  /** Before the mobs of a frame. */
  clear() {
    this.used = 0;
    this.turn++;
  }

  private hatch(h: Herd, wide: number): Bird {
    const [a, r] = [Math.random() * 6.28, Math.sqrt(Math.random())];
    const first = !this.mobs.get(h.id)?.birds.length;
    return {
      x: h.x + Math.cos(a) * r * wide,
      z: h.z + Math.sin(a) * r * wide,
      turn: Math.random() * 6.28,
      speed: 0,
      f: Math.cos(a) * r,
      r: Math.sin(a) * r,
      phase: Math.random() * 6.28,
      run: 0,
      down: 0,
      wants: Math.random() < 0.5 ? 1 : 0,
      wait: Math.random() * 4,
      fright: 0,
      way: 0,
      // Each pack has a leader: big, with black plumes.
      size: first ? 1.18 : 0.84 + Math.random() * 0.24,
      shade: first ? 0.5 : 0.82 + Math.random() * 0.4,
    };
  }
  /** A bird of a mob to aim at, and where it stands. */
  bird(id: number, n: number): { x: number; z: number } | undefined {
    const birds = this.mobs.get(id)?.birds;
    return birds?.[n % birds.length];
  }
  /** Somebody has shot at a mob: `share` of it, in percent, sits down, and the rest runs away from `x`, `z` to all sides. */
  scatter(id: number, share: number, x: number, z: number) {
    const mob = this.mobs.get(id);
    if (!mob) return;
    const hit = Math.min(Math.max(Math.round((mob.birds.length * share) / 100), share > 0 ? 1 : 0), 9);
    // Not the leader. It saw this coming.
    for (const b of mob.birds.splice(Math.max(mob.birds.length - hit, 1), hit)) {
      this.fallen.push({ x: b.x, z: b.z, turn: b.turn, size: b.size, shade: b.shade, age: 0 });
      this.puff(b.x, b.z, 9);
    }
    for (const b of mob.birds) {
      const from = Math.atan2(-(b.z - z), b.x - x);
      b.way = from + (Math.random() - 0.5) * 2.9;
      b.fright = 1.1 + Math.random() * 1.9;
      b.down = Math.min(b.down, 0.3);
      if (Math.random() < 0.25) this.puff(b.x, b.z, 2);
    }
  }
  private puff(x: number, z: number, n: number) {
    const y = this.ground.height(x, z);
    for (let i = 0; i < n; i++) {
      const off = () => (Math.random() - 0.5) * 0.09;
      this.fx.add(
        "feather",
        x + off(),
        y + 0.05 + Math.random() * 0.08,
        z + off(),
        0.7 + Math.random() * 0.7,
      );
    }
  }

  /** One mob in a frame. `dt` is zero in a pause, and `grow` is how much bigger than life all is drawn. */
  herd(h: Herd, dt: number, grow: number, show: number, jump: boolean) {
    let mob = this.mobs.get(h.id);
    if (!mob || mob.gone > 0 || jump)
      this.mobs.set(h.id, (mob = { birds: [], seen: this.turn, gone: 0, size: 1 }));
    const metre = METRE * grow;
    [mob.seen, mob.size] = [this.turn, metre * show];
    const all = THREE.MathUtils.clamp(Math.round(h.points * EACH), 5, HERD);
    // Seen from far away a few big ones read better than many.
    const shown = Math.max(Math.round(all * (grow < 1.15 ? 1 : (1.15 / grow) ** 1.7)), 3);
    const wide = (0.13 + 0.05 * Math.sqrt(shown)) * Math.sqrt(grow);
    // A half that comes back is not a bird here and there.
    if (!mob.birds.length || all > mob.birds.length * 1.5)
      while (mob.birds.length < all) mob.birds.push(this.hatch(h, wide));
    if (mob.birds.length > all + 3) mob.birds.length = all;
    const goes = h.pace > 0.03;
    const [c, s] = [Math.cos(h.turn), Math.sin(h.turn)];
    mob.birds.forEach((b, n) => {
      // A long mob on the move, a round one that feeds.
      const [f, r] = [b.f * wide * (goes ? 1.5 : 1), b.r * wide * (goes ? 0.8 : 1)];
      const [tx, tz] = [h.x + c * f + s * r, h.z - s * f + c * r];
      const [dx, dz] = [tx - b.x, tz - b.z];
      const far = Math.hypot(dx, dz);
      if (far > 3) [b.x, b.z] = [tx, tz];
      if (dt > 0) {
        b.fright = Math.max(b.fright - dt, 0);
        b.wait -= dt;
        let speed = 0;
        let way = b.turn;
        if (b.fright > 0) [speed, way] = [0.52, b.way];
        else if (goes || far > 0.16 * grow) {
          way = Math.atan2(-dz, dx);
          // Those behind run faster, and those ahead wait for the rest.
          const ahead = dx * c - dz * s < 0;
          speed = goes ? h.pace * (ahead ? 0.72 : 1) + (ahead ? 0 : far * 1.4) : 0.1 + far * 0.8;
          if (goes && far < 0.1) way = h.turn;
        } else if (b.wait < 0) {
          const luck = Math.random();
          if (luck < 0.3) [b.f, b.r] = [Math.random() * 1.6 - 0.8, Math.random() * 1.6 - 0.8];
          b.wants = luck < 0.75 ? 1 : 0;
          b.wait = 1.5 + Math.random() * 4.5;
        } else if (far > 0.035 * grow) [way, speed] = [Math.atan2(-dz, dx), 0.045 * grow];
        speed = Math.min(speed, 0.75);
        b.speed += (speed - b.speed) * (1 - Math.exp(-dt * 5));
        b.turn += between(b.turn, way) * (1 - Math.exp(-dt * (b.speed > 0.15 ? 7 : 3)));
        const [nx, nz] = [b.x + Math.cos(b.turn) * b.speed * dt, b.z - Math.sin(b.turn) * b.speed * dt];
        if (b.speed > 0.01 && this.ground.height(nx, nz) > 0.012) [b.x, b.z] = [nx, nz];
        // In metres a second it would be far faster than any bird, so the legs only tell it apart from a walk.
        const run = THREE.MathUtils.clamp(b.speed / (0.3 * Math.sqrt(grow)), 0, 1);
        const pace = b.speed < 0.012 ? 0 : 0.34 + 0.66 * run;
        b.run += (pace - b.run) * (1 - Math.exp(-dt * 8));
        const turns = (b.speed * dt) / (metre * b.size * THREE.MathUtils.lerp(STEP, STRIDE, run));
        b.phase += Math.min(turns, dt * 3.4) * Math.PI * 2 + dt * 0.4 * (1 - b.run);
        const down = b.run > 0.2 ? 0 : b.wants * (0.86 + 0.14 * Math.sin(b.phase * 9));
        b.down += (down - b.down) * (1 - Math.exp(-dt * 4));
        if (b.run > 0.8 && Math.random() < dt * 0.9) {
          const y = this.ground.height(b.x, b.z);
          this.fx.add("trail", b.x, y + 0.01, b.z, 0.55 * grow);
        }
      }
      if (n < shown) this.put(b, b.size * metre * show, b.shade, !h.seen, 0, b);
    });
  }
  private put(
    b: { x: number; z: number; turn: number },
    scale: number,
    shade: number,
    old: boolean,
    sit: number,
    pose: { phase: number; run: number; down: number },
  ) {
    if (this.used >= MOST || scale < 0.002) return;
    const { at, used } = this;
    at.position.set(b.x, this.ground.height(b.x, b.z), b.z);
    at.rotation.set(0, b.turn, 0);
    at.scale.setScalar(scale);
    at.updateMatrix();
    this.mesh.setMatrixAt(used, at.matrix);
    this.tint.setScalar(shade);
    if (old) this.tint.lerp(new THREE.Color("#c8c2b4"), 0.6);
    this.mesh.setColorAt(used, this.tint);
    this.pose.setXYZW(used, pose.phase % (Math.PI * 4), pose.run, pose.down, sit);
    this.used++;
  }
  /** After the mobs of a frame. */
  done(dt: number, grow: number, show: number) {
    for (const [id, m] of this.mobs) {
      if (m.seen === this.turn) continue;
      // Its unit is gone, or out of the picture. It runs on, and is smaller and smaller.
      if ((m.gone += Math.max(dt, 0.001)) > LEAVES) {
        this.mobs.delete(id);
        continue;
      }
      for (const b of m.birds) {
        if (b.fright <= 0) b.way = b.turn;
        [b.fright, b.run, b.down] = [9, 1, 0];
        b.turn += between(b.turn, b.way) * (1 - Math.exp(-dt * 7));
        b.x += Math.cos(b.turn) * 0.55 * dt;
        b.z -= Math.sin(b.turn) * 0.55 * dt;
        b.phase += dt * 3 * Math.PI * 2;
        this.put(b, b.size * m.size * Math.min((LEAVES - m.gone) / 2, 1), b.shade, false, 0, b);
      }
    }
    this.fallen = this.fallen.filter((f) => (f.age += dt) < SITS);
    for (const f of this.fallen) {
      const goes = Math.min((SITS - f.age) / 2, 1);
      const pose = { phase: 0, run: 0, down: 0.15 };
      this.put(f, f.size * METRE * grow * show * goes, f.shade, false, Math.min(f.age * 3.5, 1), pose);
    }
    this.mesh.count = this.used;
    this.mesh.visible = this.used > 0;
    for (const a of [this.mesh.instanceMatrix, this.mesh.instanceColor, this.pose]) {
      if (!a || !this.used) continue;
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.used * a.itemSize);
      a.needsUpdate = true;
    }
  }
}
