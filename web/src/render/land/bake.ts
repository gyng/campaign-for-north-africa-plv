// Runs the steps that make the land on the graphics card, and hands back pictures and heights.
import * as THREE from "three";
import type { Core } from "../../sim/core.ts";
import type { Grid } from "../../sim/hex.ts";
import { landOf, type Country, type Green, type Look } from "../../data/look.ts";
import { dice, rough } from "../noise.ts";
import { chains, CLIFF, cliffs, WADI } from "./chains.ts";
import { COARSE, EDGE, Field, FINE, type Frame, type Point, TILE } from "./frame.ts";
import {
  type Bridge,
  bridges,
  currents,
  decked,
  fresh,
  type Rivers,
  rivers,
  waters,
  WATERS,
} from "./rivers.ts";
import { bareOf, carvedOf, PACKED, SHADED, SHORES } from "./shape.glsl.ts";
import { type Bed, shoreDistance, wadis } from "./water.ts";
import { WAY_REACH, type Ways } from "./ways.ts";

/** Points for each hex in the picture of wadis, towns and the shore. */
const MARKS = 8;
/** How far out a town has level streets, for its size, in hexes. */
export const townReach = (size: number) => [0.36, 0.44, 0.66, 0.94, 1.28][Math.min(size, 4)];
/** The wadis that the sim knows wind a little, or they would run dead straight. */
const wander = (x: number, z: number) => (rough(x * 0.8, z * 0.8, 3) - 0.5) * 1.1;
const OASIS_REACH = 1.25;
/** Planted trees stand in blocks this big, in hexes, turned this far. */
const BLOCK = [0.95, 0.62];
export const ROWS_TURNED = 0.32;
/** Coarse points each way that a height is evened out over. */
const CALM = 2;

/** The letters of `[heights]`, from the lowest. */
const LETTERS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

type Uniforms = Record<string, { value: unknown }>;

const painter = (fragmentShader: string, uniforms: Uniforms = {}) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: "in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
/**
 * Has the graphics card make these shaders side by side, while the page goes on. An easel that uses one later finds it
 * ready. Without this each is waited for before the next begins. Call what it gives back when all are used.
 */
export function prepare(renderer: THREE.WebGLRenderer, shaders: string[]) {
  const scene = new THREE.Scene();
  const sheet = new THREE.PlaneGeometry(2, 2);
  const materials = shaders.map((s) => painter(s));
  scene.add(...materials.map((m) => new THREE.Mesh(sheet, m)));
  renderer.compile(scene, new THREE.OrthographicCamera());
  return () => materials.forEach((m) => m.dispose());
}
/** The shaders that `bake` uses. */
export const baking = (green: boolean) => [
  bareOf(green),
  carvedOf(green),
  PACKED,
  SHADED,
  ...(green ? [SHORES] : []),
];

/** Draws one picture with a shader. */
export class Easel {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    this.sheet.frustumCulled = false;
    this.scene.add(this.sheet);
  }
  /** `layer` is for a target with several. */
  paint<T extends THREE.WebGLRenderTarget>(onto: T, fragmentShader: string, uniforms: Uniforms, layer = 0) {
    const m = painter(fragmentShader, uniforms);
    this.sheet.material = m;
    const was = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(onto, layer);
    this.renderer.render(this.scene, this.lens);
    this.renderer.setRenderTarget(was);
    m.dispose();
    return onto;
  }
  read(from: THREE.WebGLRenderTarget, which = 0) {
    const out = new Float32Array(from.width * from.height * 4);
    this.renderer.readRenderTargetPixels(from, 0, 0, from.width, from.height, out, undefined, which);
    return out;
  }
}

/** Telephones cannot blend between full floats, and read nothing at all from a picture that asks for it. */
function target(w: number, h: number, type: THREE.TextureDataType, count = 1) {
  const filter = type === THREE.FloatType ? THREE.NearestFilter : THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(w, h, {
    count,
    type,
    minFilter: filter,
    magFilter: filter,
    depthBuffer: false,
  });
}
export function picture(
  data: Uint8Array | Float32Array,
  nx: number,
  nz: number,
  format: THREE.PixelFormat = THREE.RGBAFormat,
  filter: THREE.MagnificationTextureFilter = THREE.LinearFilter,
) {
  const halves = data instanceof Float32Array && filter === THREE.LinearFilter;
  const type = halves
    ? THREE.HalfFloatType
    : data instanceof Float32Array
      ? THREE.FloatType
      : THREE.UnsignedByteType;
  const texels = halves ? Uint16Array.from(data, (v) => THREE.DataUtils.toHalfFloat(v)) : data;
  const t = new THREE.DataTexture(texels as Uint8Array<ArrayBuffer>, nx, nz, format, type);
  t.magFilter = t.minFilter = filter;
  t.needsUpdate = true;
  return t;
}
const slice = (from: Float32Array, at: number) => {
  const out = new Float32Array(from.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = from[i * 4 + at];
  return out;
};

export type Land = {
  frame: Frame;
  look: Look;
  country: Country;
  /** The kinds of ground that this map has, by their place in the sim. */
  kinds: Set<number>;
  /** The height of every point, bridges too, and the same without them as a picture. */
  height: Field;
  tall: THREE.Texture;
  /** The slope each way, how open the sky is, and how hollow the ground. */
  relief: THREE.Texture;
  /** Bare height, land above zero, and the faces of cliffs. In a wet country see SHORES. */
  ground: THREE.Texture;
  /** Shares of rough, mountain, sand and marsh, then of delta, gravel and cliff, and the rain. */
  kindA: THREE.Texture;
  kindB: THREE.Texture;
  /** Distances to the road, the track and the railway. See Ways.paint. */
  ways: THREE.Texture;
  /**
   * Wadi beds, town ground, and green ground: the gardens of an oasis, or in a wet
   * country all woods, and below zero plantations. Then the share of jungle in the woods.
   */
  marks: THREE.Texture;
  marksFine: number;
  /**
   * Hexes to the shore, on the coarse grid, below zero at sea. Then the even height, for contours, and which way
   * the rivers run. */
  shore: THREE.Texture;
  /** The same shares for the page, four at a time, on the coarse grid. */
  coarse: {
    nx: number;
    nz: number;
    kindA: Float32Array;
    kindB: Float32Array;
    kindC: Float32Array | null;
    shore: Field;
  };
  /** For the printed map: the height without the small stuff, the beds of wadis, and the brows of cliffs. */
  smooth: Field;
  beds: Bed[];
  rivers: Rivers;
  bridges: Bridge[];
  scarps: Point[][];
  /** The distance to the nearest way, in hexes. */
  wayOff(x: number, z: number): number;
  mark(x: number, z: number, which: 0 | 1 | 2 | 3): number;
  /** Hexes to the bank of a river or a lake, below zero in the water. `any` counts brooks too. */
  bank(x: number, z: number, any?: boolean): number;
};

export function bake(renderer: THREE.WebGLRenderer, core: Core, grid: Grid, frame: Frame, ways: Ways): Land {
  const easel = new Easel(renderer);
  const sim = core.layer("terrain");
  const theatre = core.catalog.theatres[core.catalog.theatre];
  const { look } = theatre;
  const country = landOf(theatre);
  const { green } = country;
  const terrain = green ? fresh(grid, sim) : sim;
  const streams = green ? rivers(core, grid, terrain, green.broad) : { lines: [], lakes: [] };
  const [wide, deep] = [frame.tilesX * TILE, frame.tilesZ * TILE];
  const size = (fine: number) => [wide * fine + 1, deep * fine + 1] as const;
  const coarseSize = size(COARSE);
  const map = new THREE.Vector2(grid.cols, grid.rows * grid.row);
  const shared = (fine: number): Uniforms => ({
    fine: { value: fine },
    edge: { value: EDGE },
    map: { value: map },
  });
  // The kind of ground of each hex, and beside it its real height where the map has them.
  const { step, stands, rows: letters } = core.catalog.heights;
  const laid = new Uint8Array(terrain.length * 2);
  for (let i = 0; i < terrain.length; i++)
    laid.set([terrain[i], ((LETTERS.indexOf(letters[i] ?? "0") * 255) / (LETTERS.length - 1)) | 0], i * 2);
  const highest = ((LETTERS.length - 1) * step * stands) / (core.catalog.hexKm * 1000);
  const inputs: Uniforms = {
    hexes: { value: picture(laid, grid.cols, grid.rows, THREE.RGFormat, THREE.NearestFilter) },
    highest: { value: highest },
    cliffs: { value: picture(cliffs(frame, grid, terrain), ...coarseSize) },
    coarse: { value: COARSE },
    ...(green && { lie: { value: new THREE.Vector2(...green.lie) } }),
  };
  const [BARE, CARVED, kinds] = [bareOf(!!green), carvedOf(!!green), green ? 4 : 3];

  // A coarse draft first, for the page: it needs the lie of the land to let the rain run.
  const draft = easel.paint(target(...coarseSize, THREE.FloatType, kinds), BARE, {
    ...shared(COARSE),
    ...inputs,
  });
  const [ground0, kindA, kindB] = [0, 1, 2].map((i) => easel.read(draft, i));
  const kindC = green ? easel.read(draft, 3) : null;
  draft.dispose();
  const land = slice(ground0, 1);
  const shore = shoreDistance(frame, land);
  const soak = land.map((_, i) => Math.max(kindA[i * 4 + 2], kindA[i * 4 + 3], kindB[i * 4]));
  if (kindC) {
    // Brooks end in rivers, and rice fields have ditches instead.
    for (let i = 0; i < soak.length; i++) soak[i] = kindC[i * 4 + 2];
    const drain = new Field(frame, COARSE, soak);
    for (const { points } of streams.lines)
      for (let i = 1; i < points.length; i++)
        drain.along(points[i - 1], points[i], 0.3, (at) => (soak[at] = 1));
    for (const p of streams.lakes) drain.along(p, p, 0.7, (at) => (soak[at] = 1));
  }
  const beds = green && !green.spring ? [] : wadis(slice(ground0, 0), land, soak, shore, green?.spring);
  const runs: Bed[] = [];
  const dry = green?.runs || green?.arid ? runs : beds;
  for (const points of chains(grid, terrain, WADI, 3))
    dry.push({
      points: points.map(([x, z]) => [x + wander(x, z), z + wander(x + 50, z)]),
      size: points.map((_, i) => Math.min(1, i / 8, (points.length - 1 - i) / 8)),
    });
  const marks = mark(core, grid, frame, dry, green, kindC && [kindA, kindB, kindC]);
  const wet = green && waters(frame, streams, beds);
  const wetPicture = wet && picture(wet.data, wet.nx, wet.nz, THREE.RGFormat);

  const run = green && currents(frame, streams);

  const painted = ways.paint(frame);
  const wayPicture = picture(painted.data, painted.nx, painted.nz);
  const markPicture = picture(marks.data, marks.nx, marks.nz);
  const [nx, nz] = size(FINE);
  const base = target(nx, nz, THREE.HalfFloatType, 3);
  for (const t of base.textures.slice(1)) t.type = THREE.UnsignedByteType;
  easel.paint(base, BARE, { ...shared(FINE), ...inputs });
  const [ground, a, b] = base.textures;
  const carved = easel.paint(target(nx, nz, THREE.FloatType), CARVED, {
    ...shared(FINE),
    ground: { value: ground },
    kindA: { value: a },
    kindB: { value: b },
    ways: { value: wayPicture },
    marks: { value: markPicture },
    wayReach: { value: WAY_REACH },
    marksFine: { value: MARKS },
    ...(wet && { water: { value: wetPicture }, waters: { value: WATERS } }),
  });
  const packed = target(Math.ceil(nx / 4), nz, THREE.FloatType);
  easel.paint(packed, PACKED, { tall: { value: carved.texture } });
  const rows = easel.read(packed);
  packed.dispose();
  const height = new Field(frame, FINE);
  const row = packed.width * 4;
  for (let j = 0; j < nz; j++) height.data.set(rows.subarray(j * row, j * row + nx), j * nx);

  const crossed = bridges(ways, streams, height);
  const smooth = calmed(height, frame);
  const relief = target(nx, nz, THREE.HalfFloatType);
  relief.texture.generateMipmaps = true;
  relief.texture.minFilter = THREE.LinearMipmapLinearFilter;
  relief.texture.anisotropy = 4;
  easel.paint(relief, SHADED, { ...shared(FINE), tall: { value: carved.texture } });
  carved.dispose();
  let shores = ground;
  if (wet) {
    shores = easel.paint(target(wet.nx, wet.nz, THREE.HalfFloatType), SHORES, {
      ...shared(WATERS),
      ground: { value: ground },
      water: { value: wetPicture },
      grounds: { value: FINE },
    }).texture;
    wetPicture?.dispose();
    ground.dispose();
  }
  for (const u of Object.values(inputs)) if (u.value instanceof THREE.Texture) u.value.dispose();

  const near = (x: number, z: number, fine: number, w: number, h: number) =>
    Math.min(Math.max(Math.round((z + EDGE) * fine), 0), h - 1) * w +
    Math.min(Math.max(Math.round((x + EDGE) * fine), 0), w - 1);
  return {
    frame,
    look,
    country,
    kinds: new Set(terrain),
    height: decked(frame, height, crossed),
    tall: picture(height.data, nx, nz, THREE.RedFormat, THREE.NearestFilter),
    relief: relief.texture,
    ground: shores,
    kindA: a,
    kindB: b,
    ways: wayPicture,
    marks: markPicture,
    marksFine: MARKS,
    shore: picture(
      Float32Array.from({ length: shore.data.length * 4 }, (_, i) => {
        const [at, which] = [i >> 2, i & 3];
        return which > 1 ? (run?.[at * 2 + which - 2] ?? 0) : (which ? smooth : shore).data[at];
      }),
      shore.nx,
      shore.nz,
    ),
    smooth,
    beds,
    rivers: streams,
    bridges: crossed,
    scarps: chains(grid, terrain, CLIFF, 3),
    coarse: { nx: coarseSize[0], nz: coarseSize[1], kindA, kindB, kindC, shore },
    wayOff(x, z) {
      const at = near(x, z, FINE, nx, nz) * 4;
      const { data } = painted;
      return (Math.min(data[at], data[at + 2], data[at + 3]) / 255) * WAY_REACH;
    },
    mark: (x, z, which) => marks.data[near(x, z, MARKS, marks.nx, marks.nz) * 4 + which],
    bank: (x, z, any = false) => (wet ? wet.near(x, z, any ? 0 : 1) : 9),
  };
}

/** The height on the coarse grid with all small shapes rubbed out, for contours that a hand could have drawn. */
function calmed(height: Field, frame: Frame) {
  const field = new Field(frame, COARSE);
  const { nx, nz, data } = field;
  const step = FINE / COARSE;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) data[j * nx + i] = Math.max(height.data[j * step * height.nx + i * step], 0);
  // Three passes of a plain mean are close to a soft lens.
  const row = new Float32Array(Math.max(nx, nz));
  for (let pass = 0; pass < 3; pass++)
    for (const [lines, n, by, on] of [
      [nz, nx, nx, 1],
      [nx, nz, 1, nx],
    ])
      for (let l = 0; l < lines; l++) {
        for (let i = 0; i < n; i++) row[i] = data[l * by + i * on];
        for (let i = 0; i < n; i++) {
          let sum = 0;
          for (let k = -CALM; k <= CALM; k++) sum += row[Math.min(Math.max(i + k, 0), n - 1)];
          data[l * by + i * on] = sum / (CALM * 2 + 1);
        }
      }
  return field;
}

/** Wadi beds, town ground, and green ground, for each point. */
function mark(
  core: Core,
  grid: Grid,
  frame: Frame,
  beds: Bed[],
  green: Green | undefined,
  kinds: Float32Array[] | null,
) {
  const field = new Field(frame, MARKS, new Float32Array(0));
  const { nx, nz } = field;
  const data = new Float32Array(nx * nz * 4);
  const more = (at: number, v: number) => (data[at] = Math.max(data[at], v));
  for (const { points, size } of beds)
    for (let i = 1; i < points.length; i++) {
      const wide = 0.09 + 0.22 * size[i];
      const deep = 0.35 + 0.65 * size[i];
      field.along(points[i - 1], points[i], wide, (at, off) => more(at * 4, deep * (1 - off / wide)));
    }
  for (const t of core.catalog.towns) {
    if (t.bare) continue;
    const p = grid.centre(t.hex);
    const reach = townReach(t.size) * 1.5;
    field.along(p, p, reach, (at, off) => more(at * 4 + 1, Math.min((1 - off / reach) * 2, 1)));
    const oasis = t.oasis && !green ? OASIS_REACH : 0;
    if (oasis) field.along(p, p, oasis, (at, off) => more(at * 4 + 2, Math.min((1 - off / oasis) * 1.6, 1)));
  }
  if (green && kinds) {
    const [a, b, c] = kinds;
    const coarse = COARSE / MARKS;
    const { nx: wide } = new Field(frame, COARSE, new Float32Array(0));
    const estate = green.groves.rows ? estates(green.groves.share) : null;
    for (let i = 0; i < nx * nz; i++) {
      const town = data[i * 4 + 1];
      const [u, v] = [i % nx, Math.floor(i / nx)];
      const at = (Math.round(v * coarse) * wide + Math.round(u * coarse)) * 4;
      const [x, z] = [u / MARKS - EDGE, v / MARKS - EDGE];
      // Marsh, sand, fields of the delta, gravel, rice and all heights are not open ground.
      const [high, higher] = [a[at], a[at + 1]];
      const rubber = estate ? c[at + 1] : 0;
      const forest = c[at] + c[at + 1] - rubber;
      const other =
        high +
        higher +
        forest +
        rubber +
        a[at + 2] +
        a[at + 3] +
        b[at] +
        b[at + 1] +
        b[at + 2] +
        c[at + 2] +
        c[at + 3];
      const open = Math.max(1 - other, 0);
      const groves = estate ? 0.04 : green.groves.share;
      const share = forest * 1.1 + high * green.wooded[0] + higher * green.wooded[1] + open * groves;
      const luck = THREE.MathUtils.smoothstep(rough(x * 1.2 + 7, z * 1.2 + 3, 3), 0.24, 0.76);
      data[i * 4 + 2] = Math.min(Math.max((share - luck * 0.96 - 0.03) * 7, 0), 1) * (1 - town);
      if (estate && !town && ((open > 0.6 && estate(x, z, false)) || (rubber > 0.45 && estate(x, z, true))))
        data[i * 4 + 2] = -1;
      const jungle = c[at] + (estate ? high + higher : 0);
      data[i * 4 + 3] = jungle / Math.max(high + higher + forest, 0.05);
    }
  }
  return { data, nx, nz };
}

/** Whether a place belongs to a plantation. They stand in square blocks, many together. */
function estates(share: number) {
  const [cos, sin] = [Math.cos(ROWS_TURNED), Math.sin(ROWS_TURNED)];
  return (x: number, z: number, dense: boolean) => {
    const [i, j] = [Math.floor((cos * x + sin * z) / BLOCK[0]), Math.floor((cos * z - sin * x) / BLOCK[1])];
    const roll = dice((i + 500) * 7919 + (j + 500) * 104729);
    const luck = [roll(), roll(), roll(), roll()][3];
    // Rubber stands on nearly every block of its own ground. Elsewhere the estates lie together.
    if (dense) return luck < 0.92;
    const here = share * 2 * Math.min(Math.max((rough(i * 0.23, j * 0.17, 2) - 0.3) * 2.5, 0), 1);
    return luck < here;
  };
}
