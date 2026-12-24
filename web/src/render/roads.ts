// The ways over the map. The ground is painted with them (land/ways.ts), and here is what lies on it: the bed of the
// railway with its sleepers and rails, and the trains.
import * as THREE from "three";
import type { Ground } from "./ground.ts";
import type { Point } from "./land/frame.ts";
import { along } from "./land/rails.ts";
import type { Ways } from "./land/ways.ts";

/** Hexes in a metre of railway. Much too big beside the land, as the houses and everything else are. */
export const GAUGE = 0.018;
/** The bed: half its width at the foot and on top, and how high it is. */
const BED = { foot: 0.046, top: 0.03, high: 0.007 };
/** What a wheel runs on, above the ground. */
export const RAIL = BED.high + 0.0035;
/** Hexes across a square of track that is left out when it is out of view. */
const PATCH = 24;

/** Stones, and over them the sleepers and two rails, drawn by how far across and along the line a point is. */
function laid(rails: boolean) {
  const m = new THREE.MeshStandardMaterial({
    color: rails ? "#ffffff" : "#8a7f6e",
    roughness: rails ? 0.55 : 1,
    transparent: rails,
    depthWrite: !rails,
    polygonOffset: true,
    polygonOffsetFactor: rails ? -4 : -2,
    polygonOffsetUnits: rails ? -4 : -2,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 lie; varying vec2 metres;")
      .replace("#include <begin_vertex>", "vec3 transformed = position; metres = lie;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 metres;
        float chip(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`,
      )
      .replace(
        "#include <color_fragment>",
        rails
          ? `float px = max(fwidth(metres.x), 0.0001), run = fwidth(metres.y);
        float off = abs(metres.x);
        // Sleepers, until they are too fine to tell apart. From then on they are one brown band.
        float beat = metres.y / 1.15, n = floor(beat);
        float bar = 1.0 - smoothstep(0.24, 0.24 + run / 1.15, abs(fract(beat) - 0.5));
        bar = mix(bar, 0.5, smoothstep(0.35, 0.9, run / 1.15)) * (1.0 - smoothstep(1.3 - px * 0.5, 1.3 + px * 0.5, off));
        vec3 wood = vec3(0.105, 0.075, 0.052) * (0.75 + 0.5 * chip(vec2(n, 3.0)));
        // Rails never get thinner than most of a pixel, but paler.
        float half_ = max(0.075, px * 0.42), rail = 1.0 - smoothstep(half_, half_ + px * 0.7, abs(off - 0.78));
        rail *= clamp(0.075 / half_, 0.3, 1.0);
        vec3 steel = mix(vec3(0.16, 0.1, 0.07), vec3(0.6, 0.59, 0.56), 1.0 - smoothstep(0.02, 0.075, abs(off - 0.78)) * (1.0 - smoothstep(0.03, 0.12, px)));
        diffuseColor = vec4(mix(wood, steel, rail), max(bar * 0.92, rail));`
          : `#include <color_fragment>
        vec2 p = metres * 5.5, cell = floor(p);
        // Each stone is nearest to a point of its own.
        float near = 9.0, grain = 0.5;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 c = cell + vec2(i, j);
          float d = distance(p, c + vec2(chip(c), chip(c + 17.0)));
          if (d < near) { near = d; grain = chip(c + 31.0); }
        }
        grain = mix(grain * (1.1 - 0.5 * near), 0.5, smoothstep(0.1, 0.3, fwidth(metres.x)));
        diffuseColor.rgb *= 0.72 + 0.5 * grain;
        // Oil between the rails, and dust from the land at the foot.
        diffuseColor.rgb *= 1.0 - 0.3 * (1.0 - smoothstep(0.2, 0.75, abs(metres.x)));`,
      );
  };
  m.customProgramCacheKey = () => `track ${rails}`;
  return m;
}

export class Roads {
  readonly group = new THREE.Group();
  private ways: Ways;

  constructor(ground: Ground) {
    this.ways = ground.ways;
    this.lay(ground);
  }

  private lay(ground: Ground) {
    type Strip = { at: number[]; lie: number[]; to: number[] };
    const beds = new Map<string, Strip>();
    const tops = new Map<string, Strip>();
    const into = (all: Map<string, Strip>, [x, z]: Point) => {
      const key = `${Math.floor(x / PATCH)},${Math.floor(z / PATCH)}`;
      const strip = all.get(key) ?? { at: [], lie: [], to: [] };
      all.set(key, strip);
      return strip;
    };
    const { lines, yards } = this.ways.rails;
    const all = [
      ...lines.map((points) => ({ points, yard: false })),
      ...yards.flatMap((y) => y.tracks.map((points) => ({ points, yard: true }))),
    ];
    for (const { points, yard } of all) {
      const [bed, top] = [into(beds, points[0]), into(tops, points[0])];
      // Where a siding leaves the main line its stones are under those of the line.
      const low = yard ? 0.0012 : 0;
      let gone = 0;
      points.forEach(([x, z], i) => {
        if (i) gone += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
        const [dx, dz] = along(points, i);
        const y = ground.height(x, z);
        const foot = (off: number) => {
          const h = ground.height(x - dz * off, z + dx * off);
          // Beside a bridge there is only water.
          return Math.abs(h - y) > 0.03 ? y : h - 0.004;
        };
        const lay = (strip: Strip, cross: [off: number, y: number][]) => {
          const first = strip.at.length / 3;
          for (const [off, h] of cross) {
            strip.at.push(x - dz * off, h, z + dx * off);
            strip.lie.push(off / GAUGE, gone / GAUGE);
          }
          const n = cross.length;
          if (i)
            for (let k = 0; k < n - 1; k++) {
              const [a, b] = [first + k, first + k + 1];
              strip.to.push(a - n, b - n, a, b - n, b, a);
            }
        };
        const { foot: f, top: t, high } = BED;
        const crown = y + high - low;
        lay(bed, [
          [-f, Math.min(foot(-f), crown)],
          [-t, crown],
          [t, crown],
          [f, Math.min(foot(f), crown)],
        ]);
        lay(top, [
          [-t, crown + 0.0012],
          [t, crown + 0.0012],
        ]);
      });
    }
    for (const [all, rails] of [
      [beds, false],
      [tops, true],
    ] as const) {
      const material = laid(rails);
      for (const { at, lie, to } of all.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
        g.setAttribute("lie", new THREE.Float32BufferAttribute(lie, 2));
        g.setIndex(to);
        g.computeVertexNormals();
        const mesh = new THREE.Mesh(g, material);
        mesh.receiveShadow = true;
        this.group.add(mesh);
      }
    }
  }

  /** Moves a point from the sim's straight lines onto the drawn road. */
  bend = (x: number, z: number): Point => this.ways.bend(x, z);
}
