// Lettering that lies on the ground, as on a map: along a line, spread out over it, and under whatever stands there.
import * as THREE from "three";
import type { Point } from "../land/frame.ts";
import type { Face, Glyph, Glyphs } from "./glyphs.ts";

/** Colour and strength of the letters and of their halo, by day and by night. */
export type Ink = { ink: string; strong: number; halo: string; soft: number; night?: string };

/** Capitals fade in between these heights on the screen, in pixels. */
const [SMALL, READ] = [6.5, 9.5];

const VERTEX = /* glsl */ `
attribute vec3 root; attribute vec2 off; attribute vec4 fit; attribute float ink;
uniform float tall, night, over;
uniform vec4 inks[COUNT], halos[COUNT], nights[COUNT];
varying vec2 at; varying vec4 body, rim; varying float em;
void main() {
  at = uv;
  vec4 middle = projectionMatrix * viewMatrix * vec4(root, 1.0);
  float unit = projectionMatrix[1][1] * tall * 0.5 / middle.w;
  // fit: the height of a capital, the least pixels it may have or, below zero, the most, and the middle of the name.
  float grow = max(1.0, fit.y / (fit.x * unit));
  vec4 name = projectionMatrix * viewMatrix * vec4(fit.z, root.y, fit.w, 1.0);
  float seen = fit.x * projectionMatrix[1][1] * tall * 0.5 / max(name.w, 1.0);
  float shown = fit.y > 0.0 ? 1.0 : smoothstep(${SMALL}, ${READ}, seen);
  if (fit.y < 0.0) shown *= 1.0 - smoothstep(-fit.y * 0.65, -fit.y, seen);
  // On the land itself a sign gives way to the houses that can be seen instead.
  if (fit.y > 0.0) shown *= 1.0 - over * smoothstep(fit.y * 1.3, fit.y * 2.2, seen);
  int i = int(ink);
  body = mix(inks[i], nights[i], night); rim = mix(halos[i], vec4(0.05, 0.04, 0.03, halos[i].a), night);
  body.a *= shown; rim.a *= shown;
  vec3 p = root + vec3(off.x, 0.0, off.y) * grow;
  em = fit.x * grow * unit;
  gl_Position = shown <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D picture;
varying vec2 at; varying vec4 body, rim; varying float em;
void main() {
  float d = texture2D(picture, at).r;
  float w = max(fwidth(d) * 0.7, 0.004);
  // Small letters are cut a little fuller, or their thin strokes get lost.
  float brow = mix(0.44, 0.5, smoothstep(10.0, 30.0, em));
  float full = smoothstep(brow - w, brow + w, d);
  // A sharp edge round each letter, and no glow.
  float cut = brow - 0.17;
  float glow = smoothstep(cut - w, cut + w, d) * rim.a;
  float a = mix(glow, body.a, full);
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(rim.rgb, body.rgb, full), a);
}`;

/** Between a name and the edge of the map, in hexes. */
const MARGIN = 0.8;

type Style = {
  face: Face;
  ink: number;
  /** Between letters, in ems. */
  gap?: number;
  /** Fades out when its capitals are this many pixels high. */
  huge?: number;
};

export class Letters {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private glyphs: Glyphs;
  private height: (x: number, z: number) => number;
  private roots: number[] = [];
  private offs: number[] = [];
  private uvs: number[] = [];
  private fits: number[] = [];
  private inks: number[] = [];
  /** The width and the depth of the map, which no name may leave. */
  private edge?: [number, number];

  constructor(
    glyphs: Glyphs,
    height: (x: number, z: number) => number,
    inks: Ink[],
    edge?: [number, number],
  ) {
    [this.glyphs, this.height, this.edge] = [glyphs, height, edge];
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      defines: { COUNT: inks.length },
      uniforms: {
        picture: { value: glyphs.picture },
        tall: { value: 900 },
        night: { value: 0 },
        over: { value: 0 },
        inks: { value: [] },
        halos: { value: [] },
        nights: { value: [] },
      },
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
      // Drawn with what is solid, straight after the ground, so that everything else covers it.
      transparent: false,
      blending: THREE.CustomBlending,
    });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
    this.dye(inks);
  }
  dye(inks: Ink[]) {
    const { uniforms } = this.mesh.material;
    const mixed = (hex: string, a: number) => {
      const c = new THREE.Color(hex).convertLinearToSRGB();
      return new THREE.Vector4(c.r, c.g, c.b, a);
    };
    uniforms.inks.value = inks.map((i) => mixed(i.ink, i.strong));
    uniforms.halos.value = inks.map((i) => mixed(i.halo, i.soft));
    uniforms.nights.value = inks.map((i) => mixed(i.night ?? i.ink, i.strong));
  }

  /** How long a text is, for capitals one high. */
  measure(text: string, { face, gap = 0 }: Style) {
    return this.pens(text, face, gap).long / this.glyphs.cap[face];
  }
  private pens(text: string, face: Face, gap: number) {
    let long = 0;
    const all: { glyph: Glyph; at: number }[] = [];
    for (const c of text) {
      const glyph = this.glyphs.get(face, c);
      if (glyph) all.push({ glyph, at: long });
      long += (glyph?.step ?? 0.3) + gap;
    }
    return { all, long: long - gap };
  }
  /** How far a name has to move to lie within the edge of the map, if there is one. */
  private inside(xs: number[], zs: number[]) {
    return [xs, zs].map((all, i) => {
      if (!this.edge || !all.length) return 0;
      const [least, most] = [Math.min(...all) - MARGIN, Math.max(...all) + MARGIN];
      return most - least > this.edge[i] ? 0 : Math.max(-least, 0) + Math.min(this.edge[i] - most, 0);
    });
  }
  /** A straight line of text. `size` is the height of a capital, and `lean` 0 starts at x, 1 ends there. */
  line(text: string, x: number, z: number, size: number, style: Style, lean = 0) {
    const long = this.measure(text, style) * size;
    const from = x - long * lean;
    this.along(text, [[from, z] as Point, [from + long, z] as Point], size, style);
  }
  /** Text along a curve, spread out to fill it with up to `most` ems between letters, or else in its middle. */
  along(text: string, points: Point[], size: number, style: Style, most = 0) {
    const { face, ink, huge = 0 } = style;
    const em = size / this.glyphs.cap[face];
    const path = curve(points);
    const gone = [0];
    for (let i = 1; i < path.length; i++)
      gone.push(gone[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const all = gone[gone.length - 1];
    let gap = style.gap ?? 0;
    const { long } = this.pens(text, face, gap);
    gap = Math.max(gap, Math.min((all / em - long) / Math.max(text.length - 1, 1) + gap, most));
    const set = this.pens(text, face, gap);
    const start = (all - set.long * em) / 2;
    const middle = path[gone.findIndex((g) => g >= all / 2)] ?? path[0];
    const placed = set.all.map(({ glyph, at }) => {
      const s = start + (at + glyph.step / 2) * em;
      let i = 1;
      while (i < path.length - 1 && gone[i] < s) i++;
      const [[ax, az], [bx, bz]] = [path[i - 1], path[i]];
      const span = gone[i] - gone[i - 1] || 1;
      const [dx, dz] = [(bx - ax) / span, (bz - az) / span];
      const more = s - gone[i - 1];
      return { glyph, x: ax + dx * more, z: az + dz * more, dx, dz };
    });
    const wide = (g: Glyph) => (g.step / 2) * em;
    const [right, down] = this.inside(
      placed.flatMap((p) => [p.x - wide(p.glyph), p.x + wide(p.glyph)]),
      placed.flatMap((p) => [p.z - size / 2, p.z + size / 2]),
    );
    for (const { glyph, x, z, dx, dz } of placed) {
      const [l, t] = [(glyph.left - glyph.step / 2) * em, glyph.top * em + size / 2];
      this.quad(
        glyph,
        x + right,
        z + down,
        [dx, dz],
        [l, t, l + glyph.wide * em, t + glyph.tall * em],
        [size, -huge, middle[0] + right, middle[1] + down],
        ink,
      );
    }
  }
  /** A sign that never gets smaller than `least` pixels. */
  sign(letter: string, x: number, z: number, size: number, least: number, ink: number) {
    const glyph = this.glyphs.get("roman", letter);
    if (!glyph) return;
    const em = size / 0.6;
    const [l, t] = [glyph.left * em - size / 2, glyph.top * em + size / 2];
    this.quad(
      glyph,
      x,
      z,
      [1, 0],
      [l, t, l + glyph.wide * em, t + glyph.tall * em],
      [size, least, x, z],
      ink,
    );
  }
  private quad(
    glyph: Glyph,
    x: number,
    z: number,
    [dx, dz]: Point,
    [l, t, r, b]: [number, number, number, number],
    fit: number[],
    ink: number,
  ) {
    const y = this.height(x, z);
    const [u0, v0, u1, v1] = glyph.uv;
    for (const [px, pz, u, v] of [
      [l, t, u0, v0],
      [l, b, u0, v1],
      [r, t, u1, v0],
      [r, b, u1, v1],
    ]) {
      this.roots.push(x, y, z);
      this.offs.push(px * dx - pz * dz, px * dz + pz * dx);
      this.uvs.push(u, v);
      this.fits.push(...fit);
      this.inks.push(ink);
    }
  }
  /** Hands what was written to the graphics card. */
  finish() {
    const g = this.mesh.geometry;
    const put = (name: string, data: number[], n: number) =>
      g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(data), n));
    put("position", this.roots, 3);
    put("root", this.roots, 3);
    put("off", this.offs, 2);
    put("uv", this.uvs, 2);
    put("fit", this.fits, 4);
    put("ink", this.inks, 1);
    const count = this.inks.length / 4;
    const index = new Uint32Array(count * 6);
    for (let i = 0; i < count; i++)
      index.set(
        [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k),
        i * 6,
      );
    g.setIndex(new THREE.BufferAttribute(index, 1));
    this.roots = this.offs = this.uvs = this.fits = this.inks = [];
    return this.mesh;
  }
  /** `night` 0 to 1. `over` when they lie on the land and not on paper. */
  update(night: number, over: boolean) {
    const { uniforms } = this.mesh.material;
    uniforms.tall.value = innerHeight;
    uniforms.night.value = night;
    uniforms.over.value = Number(over);
  }
}

/** A smooth line through all the points. */
function curve(points: Point[]): Point[] {
  if (points.length < 3) return points;
  const at = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  return at.getPoints(points.length * 16).map((p) => [p.x, p.z]);
}
