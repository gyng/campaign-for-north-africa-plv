// Lines of the printed map: roads, wadis, frontiers, rules. They keep a least width in pixels at any zoom.
import * as THREE from "three";
import type { Point } from "../land/frame.ts";

export type Stroke = "solid" | "dash" | "frontier" | "rail" | "scarp" | "road" | "dots" | "track";
const STROKES: Stroke[] = ["solid", "dash", "frontier", "rail", "scarp", "road", "dots", "track"];
export type Pen = {
  colour: string;
  /** In hexes, and the least in pixels. */
  wide: number;
  least: number;
  stroke?: Stroke;
  strong?: number;
};

const VERTEX = /* glsl */ `
attribute vec2 side; attribute vec4 pen; attribute vec4 dye;
uniform float tall, press;
varying float along, across, half_, unit; varying vec4 colour; varying float stroke;
void main() {
  vec4 middle = projectionMatrix * viewMatrix * vec4(position, 1.0);
  float pixels = projectionMatrix[1][1] * tall * 0.5 / middle.w;
  // pen: the width, the least pixels, how far along the line, and which side with the kind of stroke.
  float sign_ = pen.w < 0.0 ? -1.0 : 1.0;
  stroke = abs(pen.w) - 1.0; along = pen.z; unit = 1.0 / pixels;
  half_ = max(pen.x * pixels, pen.y) * 0.5;
  // Ways are what an army needs to see, so over the land they get more of the pen than the rest.
  bool way = stroke > 4.5 && stroke < 5.5 || stroke > 6.5;
  half_ *= way ? mix(1.0, 2.0, press) : stroke > 0.5 && stroke < 1.5 ? 1.0 : mix(1.0, 1.35, press);
  // Close up a line is still a line, but for the ticks of a cliff.
  if (stroke < 3.5 || stroke > 4.5) half_ = min(half_, way ? 5.5 : 3.2);
  across = sign_ * (half_ + 1.0);
  colour = vec4(dye.rgb, way ? 1.0 : min(dye.a * mix(1.0, stroke > 0.5 && stroke < 1.5 ? 0.8 : 1.4, press), 1.0));
  // A line thinner than it wants to be is paler instead.
  vec3 p = position + vec3(side.x, 0.0, side.y) * across * unit;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAGMENT = /* glsl */ `
uniform float press;
varying float along, across, half_, unit; varying vec4 colour; varying float stroke;
/** A stretch of the line that is about this many pixels long, in steps, so dashes hold still. */
float piece(float pixels) { return 0.02 * exp2(ceil(log2(pixels * unit / 0.02))); }
float cut(float share, float period) {
  float f = abs(fract(along / period) - 0.5) * period / unit;
  return clamp(share * 0.5 * period / unit - f + 0.5, 0.0, 1.0);
}
void main() {
  int kind = int(stroke + 0.5);
  float d = abs(across);
  float a = clamp(half_ - d + 0.5, 0.0, 1.0);
  vec3 c = colour.rgb;
  if (kind == 1) a *= cut(0.66, piece(9.0));
  else if (kind == 2) a *= max(cut(0.62, piece(26.0)), cut(0.1, piece(26.0) * 0.5) * step(0.25, abs(fract(along / piece(26.0)) - 0.5)));
  else if (kind == 3) a = max(clamp(half_ * 0.36 - d + 0.5, 0.0, 1.0), a * cut(0.16, piece(9.0)));
  else if (kind == 4) {
    // Ticks down the slope from the brow, every other one shorter.
    float p = piece(4.0), way = (across + half_) / (2.0 * half_);
    float odd = step(0.5, fract(along / p * 0.5));
    a = way < 0.0 ? 0.0 : cut(0.42 * (1.0 - way * 0.8), p) * step(way, mix(0.62, 1.0, odd));
    a = max(a, clamp(1.1 - abs(across + half_), 0.0, 1.0));
  } else if (kind == 5) c = mix(c, vec3(0.98, 0.9, 0.78), clamp(half_ - d - 1.1, 0.0, 1.0) * smoothstep(2.6, 4.0, half_) * (1.0 - press * 0.88));
  else if (kind == 6) a *= cut(0.4, piece(4.0));
  else if (kind == 7) a *= cut(0.68, piece(mix(9.0, 15.0, press)));
  // A dark edge lifts a way off the ground.
  if (kind == 5 || kind == 7) c = mix(c, vec3(0.2, 0.06, 0.04), press * 0.85 * clamp(d - half_ + (kind == 7 ? 0.9 : 1.9), 0.0, 1.0));
  a *= colour.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(c, a);
}`;

export class Lines {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private height: (x: number, z: number) => number;
  private spots: number[] = [];
  private sides: number[] = [];
  private pens: number[] = [];
  private dyes: number[] = [];
  private index: number[] = [];

  constructor(height: (x: number, z: number) => number) {
    this.height = height;
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { tall: { value: 900 }, press: { value: 0 } },
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
      transparent: false,
      blending: THREE.CustomBlending,
    });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -2;
  }
  draw(points: Point[], { colour, wide, least, stroke = "solid", strong = 1 }: Pen) {
    const c = new THREE.Color(colour).convertLinearToSRGB();
    const first = this.pens.length / 4;
    let gone = 0;
    points.forEach(([x, z], i) => {
      const [ax, az] = points[Math.max(i - 1, 0)];
      const [bx, bz] = points[Math.min(i + 1, points.length - 1)];
      const long = Math.hypot(bx - ax, bz - az) || 1;
      if (i) gone += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
      const y = this.height(x, z);
      for (const way of [-1, 1]) {
        this.spots.push(x, y, z);
        this.sides.push(-(bz - az) / long, (bx - ax) / long);
        this.pens.push(wide, least, gone, way * (STROKES.indexOf(stroke) + 1));
        this.dyes.push(c.r, c.g, c.b, strong);
      }
      if (!i) return;
      const at = first + i * 2;
      this.index.push(at - 2, at - 1, at, at, at - 1, at + 1);
    });
  }
  finish() {
    const g = this.mesh.geometry;
    const put = (name: string, data: number[], n: number) =>
      g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(data), n));
    put("position", this.spots, 3);
    put("side", this.sides, 2);
    put("pen", this.pens, 4);
    put("dye", this.dyes, 4);
    g.setIndex(this.index);
    this.spots = this.sides = this.pens = this.dyes = this.index = [];
    return this.mesh;
  }
  /** `press` is 0 on paper, and 1 over the land, where the ground shows through. */
  update(press: number) {
    const { uniforms } = this.mesh.material;
    uniforms.press.value = press;
    uniforms.tall.value = innerHeight;
  }
}

/** Joins stretches that meet end to end, so that dashes run on through the joints. */
export function joined(parts: Point[][]): Point[][] {
  const key = ([x, z]: Point) => `${Math.round(x * 200)},${Math.round(z * 200)}`;
  const ends = new Map<string, Set<number>>();
  parts.forEach((p, i) => {
    for (const end of [p[0], p[p.length - 1]]) {
      const at = ends.get(key(end)) ?? new Set();
      ends.set(key(end), at.add(i));
    }
  });
  const used = new Set<number>();
  /** Goes on from the end of a line for as long as just one other stretch starts there. */
  const grow = (line: Point[]) => {
    for (;;) {
      const at = ends.get(key(line[line.length - 1]));
      const next = [...(at ?? [])].find((i) => !used.has(i));
      if (next === undefined || at?.size !== 2) return line;
      used.add(next);
      const p = parts[next];
      const turned = key(p[0]) === key(line[line.length - 1]) ? p : p.toReversed();
      line = [...line, ...turned.slice(1)];
    }
  };
  return parts.flatMap((p, i) => {
    if (used.has(i)) return [];
    used.add(i);
    return [grow(grow([...p]).toReversed())];
  });
}
