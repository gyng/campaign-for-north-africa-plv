// Tools to put a vehicle together from plates, drums and rods. Sizes are in metres.
// A model faces +x, stands on y = 0, and has its right side at +z.
import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

type V = [x: number, y: number, z: number];
/** A colour of its own, or how light the vehicle's paint is there. */
export type Coat = string | number;
/** What pattern is painted on: plain, British Caunter, Italian blotches, German sand over grey, or Japanese waves. */
export const PLAIN = 1;
export const CAUNTER = 2;
export const BLOTCH = 3;
export const DUSTED = 4;
export const WAVES = 5;

export const TRACK = "#3d3830";
export const RUBBER = "#2b2926";
export const STEEL = "#55534d";
export const GLASS = "#232a2e";
export const WOOD = "#7d6244";

export class Kit {
  /** Set while adding the barrel: this part jumps back when the gun fires. */
  slides = false;
  private pattern: number;
  private at: number[] = [];
  private tint: number[] = [];
  private paint: number[] = [];
  private c = new THREE.Color();
  private move: THREE.Matrix4 | null = null;
  private p = new THREE.Vector3();

  constructor(pattern = PLAIN) {
    this.pattern = pattern;
  }
  /** Puts everything that `f` adds somewhere else. */
  placed(m: THREE.Matrix4, f: () => void) {
    const was = this.move;
    this.move = was ? was.clone().multiply(m) : m;
    f();
    this.move = was;
    return this;
  }
  tri(a: V, b: V, c: V, coat: Coat = 1) {
    const own = typeof coat === "string";
    if (own) this.c.set(coat);
    else this.c.setScalar(coat);
    for (const v of [a, b, c]) {
      this.p.set(...v);
      if (this.move) this.p.applyMatrix4(this.move);
      this.at.push(this.p.x, this.p.y, this.p.z);
      this.tint.push(this.c.r, this.c.g, this.c.b);
      this.paint.push(own ? 0 : this.pattern, this.slides ? 1 : 0);
    }
  }
  quad(a: V, b: V, c: V, d: V, coat: Coat = 1) {
    this.tri(a, b, c, coat);
    this.tri(a, c, d, coat);
  }
  box(long: number, high: number, wide: number, x: number, y: number, z: number, coat: Coat = 1) {
    const [l, h] = [long / 2, high / 2];
    return this.side(
      [
        [x - l, y - h],
        [x + l, y - h],
        [x + l, y + h],
        [x - l, y + h],
      ],
      z - wide / 2,
      z + wide / 2,
      coat,
    );
  }
  /** A side view, cut out and made as thick as from z0 to z1. */
  side(outline: [x: number, y: number][], z0: number, z1: number, coat: Coat = 1) {
    return this.hull(
      outline.map(([x, y]) => [x, y, (z1 - z0) / 2]),
      coat,
      (z0 + z1) / 2,
    );
  }
  /** A side view where every corner has its own half width, so that sides can lean in. */
  hull(outline: [x: number, y: number, half: number][], coat: Coat = 1, z = 0) {
    const flat = outline.map(([x, y]) => new THREE.Vector2(x, y));
    const o = THREE.ShapeUtils.area(flat) < 0 ? outline.toReversed() : outline;
    const corners = o.map(([x, y]) => new THREE.Vector2(x, y));
    const right = o.map(([x, y, w]): V => [x, y, z + w]);
    const left = o.map(([x, y, w]): V => [x, y, z - w]);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(corners, [])) {
      this.tri(right[a], right[b], right[c], coat);
      this.tri(left[a], left[c], left[b], coat);
    }
    for (let i = 0; i < o.length; i++) {
      const j = (i + 1) % o.length;
      this.quad(right[i], left[i], left[j], right[j], coat);
    }
    return this;
  }
  /** A plan drawn from above, carried up through rings of [height, size, step forward]. */
  loft(
    plan: [x: number, z: number][],
    rings: [y: number, size: number, dx?: number][],
    coat: Coat = 1,
    [ox, oz] = [0, 0],
  ) {
    const area = plan.reduce((sum, [x, z], i) => {
      const [nx, nz] = plan[(i + 1) % plan.length];
      return sum + x * nz - nx * z;
    }, 0);
    const p = area > 0 ? plan.toReversed() : plan;
    const levels = rings.map(([y, k, dx = 0]) => p.map(([x, z]): V => [ox + dx + x * k, y, oz + z * k]));
    for (let r = 1; r < levels.length; r++)
      for (let i = 0; i < p.length; i++) {
        const j = (i + 1) % p.length;
        this.quad(levels[r - 1][i], levels[r - 1][j], levels[r][j], levels[r][i], coat);
      }
    const top = levels[levels.length - 1];
    for (let i = 1; i < top.length - 1; i++) this.tri(top[0], top[i], top[i + 1], coat);
    return this;
  }
  /** Round and straight, from one point to another. Only the far end is closed. */
  rod(a: V, b: V, r0: number, r1 = r0, sides = 6, coat: Coat = 1, both = false) {
    const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const way = to.clone().sub(from).normalize();
    const u = new THREE.Vector3(0, 1, 0);
    if (Math.abs(way.y) > 0.9) u.set(1, 0, 0);
    u.cross(way).normalize();
    const v = way.clone().cross(u);
    const spot = (p: THREE.Vector3, r: number, i: number): V => {
      const t = (i / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(t) * r, Math.sin(t) * r];
      return [p.x + u.x * c + v.x * s, p.y + u.y * c + v.y * s, p.z + u.z * c + v.z * s];
    };
    for (let i = 0; i < sides; i++) {
      const [a0, a1, b0, b1] = [
        spot(from, r0, i),
        spot(from, r0, i + 1),
        spot(to, r1, i),
        spot(to, r1, i + 1),
      ];
      this.quad(a0, a1, b1, b0, coat);
      this.tri(b, b0, b1, coat);
      if (both) this.tri(a, a1, a0, coat);
    }
    return this;
  }
  /** A road wheel: a tyre, and a disc in the vehicle's paint. `s` is the side it is on. */
  wheel(x: number, y: number, z: number, r: number, wide: number, s: number, tyre = 0.24, coat: Coat = 0.8) {
    const out = z + (s * wide) / 2;
    const small = r < 0.25;
    this.rod([x, y, z - (s * wide) / 2], [x, y, out], r, r, small ? 7 : 10, RUBBER);
    this.rod(
      [x, y, out - s * 0.02],
      [x, y, out + s * 0.03],
      r * (1 - tyre),
      r * (0.9 - tyre),
      small ? 5 : 8,
      coat,
    );
    return this;
  }
  /** A track around some wheels, as a belt of dark links. */
  track(wheels: [x: number, y: number, r: number][], z: number, wide: number, links = 26) {
    const thick = 0.07;
    const dots = wheels.flatMap(([x, y, r]) =>
      Array.from({ length: 12 }, (_, i): [number, number] => {
        const t = (i / 12) * Math.PI * 2;
        return [x + Math.cos(t) * r, y + Math.sin(t) * r];
      }),
    );
    const belt = even(shell(dots), links);
    const [z0, z1] = [z - wide / 2, z + wide / 2];
    const mid = belt.reduce(([x, y], p) => [x + p[0] / links, y + p[1] / links], [0, 0]);
    const out = belt.map(([x, y]): [number, number] => {
      const far = Math.hypot(x - mid[0], (y - mid[1]) * 3) || 1;
      return [x + ((x - mid[0]) / far) * thick, Math.max(y + (((y - mid[1]) * 3) / far) * thick, 0)];
    });
    for (let i = 0; i < links; i++) {
      const j = (i + 1) % links;
      const [a, b, c, d] = [belt[i], belt[j], out[j], out[i]];
      const coat = i % 2 ? TRACK : "#4d463b";
      this.quad([d[0], d[1], z1], [d[0], d[1], z0], [c[0], c[1], z0], [c[0], c[1], z1], coat);
      this.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], TRACK);
      this.quad([a[0], a[1], z1], [d[0], d[1], z1], [c[0], c[1], z1], [b[0], b[1], z1], coat);
      this.quad([d[0], d[1], z0], [a[0], a[1], z0], [b[0], b[1], z0], [c[0], c[1], z0], coat);
    }
    return this;
  }
  /** Rings along x: a fuselage, a bonnet or a bomb. */
  tube(rings: [x: number, y: number, high: number, wide: number][], sides = 10, coat: Coat = 1, z = 0) {
    const ring = rings.map(([x, y, h, w]) =>
      Array.from({ length: sides }, (_, i): V => {
        const t = (i / sides) * Math.PI * 2;
        return [x, y + Math.cos(t) * h, z + Math.sin(t) * w];
      }),
    );
    for (let r = 1; r < ring.length; r++)
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        this.quad(ring[r - 1][i], ring[r][i], ring[r][j], ring[r - 1][j], coat);
      }
    for (const [r, flip] of [
      [ring[0], false],
      [ring[ring.length - 1], true],
    ] as const)
      for (let i = 1; i < sides - 1; i++)
        if (flip) this.tri(r[0], r[i + 1], r[i], coat);
        else this.tri(r[0], r[i], r[i + 1], coat);
    return this;
  }
  ball(x: number, y: number, z: number, r: number, coat: Coat = 1, flat = 1) {
    const h = r * flat;
    return this.loft(
      circle(r, 6),
      [
        [y - h * 0.8, 0.6],
        [y, 1],
        [y + h * 0.65, 0.75],
        [y + h, 0.25],
      ],
      coat,
      [x, z],
    );
  }
  /** Makes it longer or shorter from nose to tail. */
  stretch(by: number) {
    for (let i = 0; i < this.at.length; i += 3) this.at[i] *= by;
    return this;
  }
  /** Fixes the paint, for what wears the same in every army. */
  own(colour: string) {
    this.c.set(colour);
    for (let i = 0; i < this.at.length / 3; i++) {
      if (!this.paint[i * 2]) continue;
      this.paint[i * 2] = 0;
      [this.c.r, this.c.g, this.c.b].forEach((v, k) => (this.tint[i * 3 + k] *= v));
    }
    return this;
  }
  get triangles() {
    return this.at.length / 9;
  }
  done(scale = 1) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.tint, 3));
    g.setAttribute("paint", new THREE.Float32BufferAttribute(this.paint, 2));
    const made = toCreasedNormals(g, 0.75);
    if (scale !== 1) made.scale(scale, scale, scale);
    return made;
  }
}

export const both = [1, -1] as const;
export const circle = (r: number, sides: number, turn = 0) =>
  Array.from({ length: sides }, (_, i): [number, number] => {
    const t = ((i + turn) / sides) * Math.PI * 2;
    return [Math.cos(t) * r, Math.sin(t) * r];
  });
/** The other half of a plan, mirrored: give one side from front to back. */
export const mirror = (half: [number, number][]): [number, number][] => [
  ...half,
  ...half
    .toReversed()
    .filter(([, z]) => z !== 0)
    .map(([x, z]): [number, number] => [x, -z]),
];

/** The outline around a set of points, counter-clockwise. */
function shell(dots: [number, number][]) {
  const list = dots.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from: [number, number][]) => {
    const h: [number, number][] = [];
    for (const p of from) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break;
        h.pop();
      }
      h.push(p);
    }
    return h.slice(0, -1);
  };
  return [...half(list), ...half(list.toReversed())];
}
/** The same outline in steps of one length. */
function even(line: [number, number][], count: number) {
  const step = (i: number) => {
    const [a, b] = [line[i], line[(i + 1) % line.length]];
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  const all = line.reduce((sum, _, i) => sum + step(i), 0);
  const made: [number, number][] = [];
  let [i, gone] = [0, 0];
  for (let k = 0; k < count; k++) {
    const want = (k / count) * all;
    while (gone + step(i) < want) gone += step(i++);
    const t = (want - gone) / (step(i) || 1);
    const [a, b] = [line[i], line[(i + 1) % line.length]];
    made.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return made;
}
