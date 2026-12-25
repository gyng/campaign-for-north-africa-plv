// Many copies of things that never move: trees and houses. Each copy picks its own level of detail by its
// distance, so nothing pops: near ones are swapped one by one, and the last level sinks into the ground.
import * as THREE from "three";
import { BUILT, WEAR } from "../patina.ts";
import { CUT, leafPicture } from "./leaves.ts";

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
/** The hour for the wind in the leaves, and how strong it blows. */
const breeze = { value: new THREE.Vector2(0, 1) };
export const blow = (time: number, strength: number) => void breeze.value.set(time, strength);
/**
 * Trees lean with the gusts that go over the land. Only what is seen does so, and only near the camera: their shadows
 * keep still, because shadows that crawl look like flicker.
 */
const SWAY = `
  float tall = length(instanceMatrix[1].xyz);
  float gust = 0.5 + 0.5 * sin(breeze.x * 0.55 - root.x * 0.5 - root.z * 0.23);
  float shiver = sin(breeze.x * 2.3 + luck * 6.28 + position.x * 5.0 + position.z * 4.0);
  float bend = position.y * position.y * (0.05 * gust + 0.012 * shiver) * breeze.y * (1.0 - smoothstep(12.0, 20.0, away));
  transformed += transpose(mat3(instanceMatrix)) * vec3(0.9, 0.0, 0.42) * bend / max(tall, 0.001) * grown;`;
/** The quarters of a city that are fought for: where each is, and how much of it lies in ruins. */
const ruins = { value: [] as THREE.Vector3[] };
/** Call this before any houses are made. */
export const quarters = (at: [x: number, z: number][]) =>
  void (ruins.value = at.map(([x, z]) => new THREE.Vector3(x, z, 0)));
export const ruin = (i: number, share: number) => void (ruins.value[i].z = share);
/** Which houses are down: those of the nearest quarter, one after the other. What is left of one is a jagged stump. */
const FALLEN = `
  float down = 0.0, close = 1.4;
  for (int i = 0; i < QUARTERS; i++) {
    float off = distance(root.xz, ruins[i].xy);
    if (off < close) { close = off; down = step(fract(luck * 7.13), ruins[i].z * 0.9); }
  }
  float edge = 0.16 + 0.34 * fract(sin(dot(position.xz, vec2(41.7, 17.9))) * 233.1);
  transformed.y = mix(transformed.y, min(transformed.y, top * edge), down);`;
/** Call this first in each frame, then `update` on every stand. */
export const lookFrom = (at: THREE.Vector3) => void eye.value.copy(at);
/** The copies of one square, in no order. */
type Square = { places: THREE.InstancedBufferAttribute; tints: THREE.InstancedBufferAttribute; all: number };
type Own = Omit<Square, "all">;
/** The camera moves this far, in hexes, before copies are sorted again. */
const STEP = 0.35;

/** Copies differ this much in where they change over. */
const SPREAD = 0.24;

/** What a country does to its plants, and to its roofs in the snow. */
export type Habit = {
  /** Autumn and snow, as the ground has them. */
  season: { value: THREE.Vector2 };
  /** Above 1, they are left out nearer to the camera. */
  thin: { value: number };
  /** Where units stand, so that the trees there make room: a picture with this many points to a hex. */
  trodden: { value: THREE.Texture | null };
  fine: number;
  edge: number;
  /** The colour that the leaves turn to, for trees that lose them. */
  turned: string | null;
  snow: string;
};
/** For a slower graphics card: the share of copies that is drawn, how much sooner they get simpler, and how much bigger
 * they are to make up for those that are missing. */
export type Lush = { value: THREE.Vector3 };
const ALL: Lush = { value: new THREE.Vector3(1, 1, 1) };
/** The last level sinks as it fades. The others give way to the next at once. */
function faded(
  m: THREE.Material,
  from: number,
  to: number,
  last: boolean,
  sways: boolean,
  lush: Lush,
  habit?: Habit,
  built = false,
  /** The height of a house that can fall down. */
  top = 0,
) {
  const falls = top > 0 && ruins.value.length;
  // Two shaders that differ only in what they are given here would otherwise be taken for one.
  m.customProgramCacheKey = () =>
    `plants ${habit?.fine} ${habit?.edge} ${!!habit?.turned} ${sways} ${built} ${falls}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      eye,
      breeze,
      lush,
      span: { value: new THREE.Vector3(from, to, last ? 0.85 : 1) },
    });
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 eye;\nuniform vec3 span, lush;\nuniform vec2 breeze;",
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 root = instanceMatrix[3].xyz;
        float luck = fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 4375.85);
        float away = distance(root, eye) * (1.0 + ${SPREAD} * (luck - 0.5));
        // Where the last level ends is where the woods end, and that stays.
        float grown = step(span.x, away * lush.y) * step(span.z < 0.99 ? away : away * lush.y, span.y) * lush.z;
        grown *= 1.0 - smoothstep(span.y * span.z, span.y + 0.001, away) * step(span.z, 0.99);
        vec3 transformed = position * grown;`,
      );
    if (habit) dress(s, habit);
    // Only the walls take the colour of the house. No two roofs are quite alike.
    if (built) {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 own; varying vec2 own2;")
        .replace(
          "#include <color_vertex>",
          `float walled = smoothstep(0.86, 0.93, min(color.r, min(color.g, color.b)));
        float apart = fract(sin(dot(instanceMatrix[3].xz, vec2(39.3, 11.1))) * 917.3);
        own = position; own2 = vec2(apart);
        vColor = vec4(color * mix(vec3(0.84 + 0.3 * apart), instanceColor.rgb, walled), 1.0);`,
        );
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec2 own2;\n${WEAR}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${BUILT}`);
    }
    if (falls) {
      Object.assign(s.uniforms, { ruins, top: { value: top } });
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\n#define QUARTERS ${falls}\nuniform vec3 ruins[${falls}];\nuniform float top;`,
        )
        .replace("vec3 transformed = position * grown;", `vec3 transformed = position * grown;${FALLEN}`);
      // Color comes before position in the shader, so soot goes on after both.
      s.vertexShader = s.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n#ifdef USE_COLOR\nvColor.rgb = mix(vColor.rgb, vec3(0.2, 0.18, 0.155), down * 0.72);\n#endif",
      );
    }
    if (sways)
      s.vertexShader = s.vertexShader.replace(
        "vec3 transformed = position * grown;",
        `vec3 transformed = position * grown;${SWAY}`,
      );
    // Leaves are lit by the way their plant bulges there, whichever side of them is seen.
    s.fragmentShader = s.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal *= faceDirection;",
    );
  };
  return m;
}

/** Trees sink where a unit stands, and follow the season. */
function dress(s: { uniforms: object; vertexShader: string; fragmentShader: string }, habit: Habit) {
  const { season, thin, trodden, fine, edge, turned, snow } = habit;
  Object.assign(s.uniforms, {
    season,
    thin,
    trodden,
    turned: { value: new THREE.Color(turned ?? "#ffffff") },
    snow: { value: new THREE.Color(snow) },
  });
  s.vertexShader = s.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nuniform sampler2D trodden;\nuniform vec2 season;\nuniform float thin;\nvarying vec2 dressed;",
    )
    .replace("distance(root, eye)", "distance(root, eye) * thin")
    .replace(
      "vec3 transformed = position * grown;",
      `vec2 square = ((root.xz + ${edge}.0) * ${fine}.0 + 0.5) / vec2(textureSize(trodden, 0));
      grown *= 1.0 - texture2D(trodden, square).r;
      dressed = vec2(${turned ? "season.x * step(0.36, position.y) * (0.55 + 0.45 * luck)" : "0.0"},
        season.y * smoothstep(0.1, 0.8, normal.y) * ${turned ? "0.45" : "0.8"});
      vec3 transformed = position * grown;`,
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <common>",
      "#include <common>\nuniform vec3 turned, snow;\nuniform vec2 season;\nvarying vec2 dressed;",
    )
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      float leaf = dot(diffuseColor.rgb, vec3(0.33));
      // Late in the year the leaves are down, and only grey twigs are left.
      vec3 autumn = mix(turned * (0.4 + leaf * 2.2), vec3(0.2, 0.17, 0.14) * (0.5 + leaf * 2.0), season.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, autumn, dressed.x);
      diffuseColor.rgb = mix(diffuseColor.rgb, snow, dressed.y);`,
    );
}

export class Stand {
  readonly group = new THREE.Group();
  private patches: (Omit<Level, "shape"> & {
    mesh: THREE.InstancedMesh;
    x: number;
    z: number;
    last: boolean;
    square: Square;
    /** Its own copies, for a square that lies over a border between two levels. */
    own: Own | null;
  })[] = [];
  /** Where the camera was when the copies were last sorted into their levels. */
  private sorted = new THREE.Vector3(Infinity, 0, 0);
  private rule = "";
  private half: number;
  private thin: { value: number };
  private lush: Lush;

  /** Copies are kept in squares `patch` wide, so that those out of view cost nothing. */
  constructor(levels: Level[], copies: Copy[], patch: number, habit?: Habit, lush = ALL) {
    this.lush = lush;
    this.half = patch * 0.72;
    this.thin = habit?.thin ?? { value: 1 };
    const looks = levels.map((l, i) => {
      const last = i === levels.length - 1;
      const side = THREE.DoubleSide;
      // Other shapes may have a place in a picture too, but none that is about leaves.
      const leafy = !!l.shape.userData.leafy;
      const leaves = leafy ? { map: leafPicture(), alphaTest: CUT, alphaToCoverage: true } : {};
      const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side, ...leaves });
      const dark = new THREE.MeshDepthMaterial({ side });
      const built = !!l.shape.userData.built;
      if (built) l.shape.computeBoundingBox();
      // What is `solid` has a shape of its own for its ruin.
      const top = built && !l.shape.userData.solid ? l.shape.boundingBox!.max.y : 0;
      return {
        ...l,
        look: faded(plain, l.from, l.to, last, leafy, lush, habit, built, top),
        shade: faded(dark, l.from, l.to, last, false, lush, habit, false, top),
      };
    });
    const squares = new Map<string, Copy[]>();
    for (const c of copies) {
      const key = `${Math.floor(c.x / patch)},${Math.floor(c.z / patch)}`;
      const list = squares.get(key);
      if (list) list.push(c);
      else squares.set(key, [c]);
    }
    for (const [key, list] of squares) {
      // In no order, so that any first part of them is spread over the whole square.
      const lot = ({ x, z }: Copy) => (Math.abs(Math.sin(x * 127.1 + z * 311.7)) * 43758.5) % 1;
      list.sort((a, b) => lot(a) - lot(b));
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
      const square = { places, tints, all: list.length };
      for (const l of looks) {
        const mesh = new THREE.InstancedMesh(l.shape, l.look, 0);
        [mesh.instanceMatrix, mesh.instanceColor, mesh.count] = [places, tints, list.length];
        mesh.customDepthMaterial = l.shade;
        mesh.receiveShadow = true;
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 0.4, z), this.half + 0.5);
        const last = l === looks.at(-1);
        const { from, to, shadow } = l;
        this.patches.push({ mesh, x, z, from, to, shadow, last, square, own: null });
        this.group.add(mesh);
      }
    }
    settle(this.group);
  }
  /**
   * Leaves out the patches that no copy of a level can be seen in. Where a border between two levels goes through a
   * square, each level gets the copies on its side of it, and a few more, so that this needs to be done only now and
   * then. The shader still draws the line itself.
   */
  update() {
    const at = eye.value;
    const { x: share, y: soon } = this.lush.value;
    const thin = this.thin.value;
    const rule = `${share} ${soon} ${thin}`;
    const again = this.sorted.distanceTo(at) > STEP || this.rule !== rule;
    if (again) {
      this.sorted.copy(at);
      this.rule = rule;
    }
    for (const p of this.patches) {
      const { mesh, square } = p;
      const far = Math.hypot(p.x - at.x, at.y, p.z - at.z);
      const slack = 1 + SPREAD / 2;
      // The last level ends where the woods end, however soon the others change.
      const [near, end] = [thin * soon, thin * (p.last ? 1 : soon)];
      const was = mesh.visible;
      mesh.visible = (far + this.half) * slack * near > p.from && ((far - this.half) * end) / slack < p.to;
      mesh.castShadow = p.shadow && (far - this.half) * soon * soon < SHADE_REACH;
      if (!mesh.visible || (was && !again)) {
        if (!p.own) mesh.count = Math.ceil(square.all * share);
        continue;
      }
      const whole =
        (far - this.half - STEP) * (1 - SPREAD / 2) * near > p.from &&
        (far + this.half + STEP) * slack * end < p.to;
      if (whole) {
        [mesh.instanceMatrix, mesh.instanceColor, p.own] = [square.places, square.tints, null];
        mesh.count = Math.ceil(square.all * share);
      } else this.sort(p, Math.ceil(square.all * share), p.from / near, p.to / end);
    }
  }
  /** Gives a level those of the first `count` copies that stand between these distances. */
  private sort(p: (typeof this.patches)[number], count: number, from: number, to: number) {
    const { mesh, square } = p;
    const own = (p.own ??= {
      places: new THREE.InstancedBufferAttribute(new Float32Array(square.all * 16), 16),
      tints: new THREE.InstancedBufferAttribute(new Float32Array(square.all * 3), 3),
    });
    const [spots, dyes] = [square.places.array, square.tints.array];
    const [mine, hues] = [own.places.array as Float32Array, own.tints.array as Float32Array];
    const { x, y, z } = this.sorted;
    // Luck moves the border of each copy by this much at most, and the camera moves on before the next time.
    const [least, most] = [from / (1 + SPREAD / 2) - STEP, to / (1 - SPREAD / 2) + STEP];
    let n = 0;
    for (let i = 0; i < count; i++) {
      const k = i * 16;
      const far = Math.hypot(spots[k + 12] - x, spots[k + 13] - y, spots[k + 14] - z);
      if (far < least || far > most) continue;
      for (let j = 0; j < 16; j++) mine[n * 16 + j] = spots[k + j];
      for (let j = 0; j < 3; j++) hues[n * 3 + j] = dyes[i * 3 + j];
      n++;
    }
    for (const [a, size] of [
      [own.places, 16],
      [own.tints, 3],
    ] as const) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * size);
      a.needsUpdate = true;
    }
    [mesh.instanceMatrix, mesh.instanceColor, mesh.count] = [own.places, own.tints, n];
  }
}
