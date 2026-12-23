// The shapes of plants and stones, near and far. All are about one high, with their foot at nothing.
import * as THREE from "three";
import type { Country } from "../../data/look.ts";
import { dice } from "../noise.ts";
import { Kit } from "./kit.ts";

type Spot = [x: number, y: number, z: number];
type Dyes = Country["flora"];
const WHITE = "#ffffff";
/** Leaves are set this angle apart, as plants do it. */
const TURN = 2.39996;

/** A date palm: a thin bent trunk and a head of arched fronds with toothed edges. */
export function palm(fronds: number, steps: number, sides: number, dyes: Dyes) {
  const kit = new Kit();
  const roll = dice(41);
  const bend = (t: number): Spot => [0.1 * t * t, t * 0.8, 0.03 * t];
  const rings = sides > 3 ? 5 : 2;
  for (let i = 0; i < rings; i++) {
    const [a, b] = [bend(i / rings), bend((i + 1) / rings)];
    const g = new THREE.CylinderGeometry(0.026, 0.036, b[1] - a[1], sides, 1, true);
    kit.put(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), dyes.trunk, 0.7, true);
  }
  const top = bend(1);
  for (let k = 0; k < fronds; k++) {
    const young = k / fronds;
    const turn = k * TURN;
    const long = (0.42 + roll() * 0.1) * (1 - young * 0.3);
    const [rise, fall] = [0.12 + young * 0.95, 0.75 + roll() * 0.2];
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const dry = k < 3 && steps > 2;
    const at = (t: number, side: number): Spot => {
      // Every second point is drawn in, so the edge looks like leaves.
      const tooth = steps > 2 && Math.round(t * steps) % 2 ? 0.6 : 1;
      const wide = side * long * 0.23 * Math.sin(Math.PI * Math.min(t * 0.85 + 0.12, 1)) * tooth;
      const out = long * t * (1 - 0.12 * t);
      const y = long * (rise * t - fall * t * t) - Math.abs(wide) * 0.45;
      return [top[0] + cos * out - sin * wide, top[1] + y, top[2] + sin * out + cos * wide];
    };
    const lean: Spot = [cos * 0.35, 0.9, sin * 0.35];
    const lit = (t: number) => (0.62 + 0.3 * young) * (0.75 + 0.45 * t);
    for (let i = 0; i < steps; i++)
      for (const side of [-1, 1]) {
        const [t, u] = [i / steps, (i + 1) / steps];
        const colour = dry ? dyes.palmDry : dyes.palm;
        const [a, b, c, d] = [at(t, 0), at(u, 0), at(t, side), at(u, side)];
        kit.face(a, b, c, colour, [lit(t), lit(u), lit(t)], [lean, lean, lean]);
        if (i + 1 < steps) kit.face(c, b, d, colour, [lit(t), lit(u), lit(u)], [lean, lean, lean]);
      }
  }
  return kit.done();
}

/** A lump with an uneven skin, dark below. */
function lump(kit: Kit, at: Spot, size: Spot, fine: number, colour: string, seed: number, soft = true) {
  const g = new THREE.IcosahedronGeometry(1, fine);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 0.82 + 0.36 * Math.abs(Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + seed * 2 + y * 1.9));
    p.setXYZ(i, x * k * size[0] + at[0], y * k * size[1] + at[1], z * k * size[2] + at[2]);
  }
  if (!soft) g.computeVertexNormals();
  kit.put(g, colour, 0.5, soft);
}
/** Juniper and olive: a short stem and a few round heads. Each copy brings the colour of its leaves. */
export function tree(fine: number, dyes: Dyes) {
  const kit = new Kit();
  if (fine < 0) {
    lump(kit, [0, 0.55, 0], [0.46, 0.45, 0.46], 0, WHITE, 1);
    return kit.done();
  }
  kit.drum(0.05, 0.07, 0.3, [0, 0, 0], dyes.trunk, 5);
  lump(kit, [0.05, 0.62, 0.02], [0.4, 0.38, 0.38], fine, WHITE, 1);
  lump(kit, [-0.24, 0.45, 0.14], [0.27, 0.25, 0.27], 0, WHITE, 4);
  lump(kit, [0.2, 0.42, -0.24], [0.26, 0.24, 0.26], 0, WHITE, 7);
  return kit.done();
}
/** Camel thorn: a ragged tuft of blades that spread from one root. */
export function thorn(dyes: Dyes) {
  const kit = new Kit();
  const roll = dice(9);
  for (let k = 0; k < 11; k++) {
    const [turn, out, tall] = [k * TURN, 0.45 + roll() * 0.35, 0.4 + roll() * 0.5];
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const w = 0.2;
    const lean: Spot = [cos * 0.4, 0.85, sin * 0.4];
    kit.face(
      [cos * 0.05 - sin * w, 0, sin * 0.05 + cos * w],
      [cos * 0.05 + sin * w, 0, sin * 0.05 - cos * w],
      [cos * out, tall, sin * out],
      dyes.thorn,
      [0.7, 0.7, 1.2],
      [lean, lean, lean],
    );
  }
  return kit.done();
}
export function stone(dyes: Dyes) {
  const kit = new Kit();
  lump(kit, [0, 0.2, 0], [0.55, 0.42, 0.42], 0, dyes.stone, 3, false);
  return kit.done();
}

/** The crown of a tree from above: a bulging dome, open below. `fine` is for the near ones. */
function crown(kit: Kit, at: Spot, wide: number, tall: number, fine: boolean, seed: number, foot = 0.35) {
  const [round, up] = fine ? [8, 3] : [5, 2];
  const g = new THREE.SphereGeometry(1, round, up, seed, Math.PI * 2, 0, Math.PI * 0.62);
  const flat = g.index ? g.toNonIndexed() : g;
  const p = flat.getAttribute("position");
  const kept: number[] = [];
  const lean: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    for (let k = i; k < i + 3; k++) {
      const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)];
      const r =
        wide * (0.84 + 0.3 * Math.abs(Math.sin(x * 3.3 + seed) * Math.cos(z * 2.9 + seed * 2 + y * 2.1)));
      kept.push(at[0] + x * r, at[1] + y * tall * (r / wide), at[2] + z * r);
      const long = Math.hypot(x / wide, y / tall, z / wide) || 1;
      lean.push(x / wide / long, y / tall / long, z / wide / long);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(kept, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(lean, 3));
  kit.put(out, WHITE, foot, true);
}
/** A piece of closed forest, about one wide: a few crowns that press against each other. */
export function canopy(fine: boolean, seed: number) {
  const kit = new Kit();
  const roll = dice(seed * 31 + 7);
  for (let k = 0; k < 4; k++) {
    const turn = seed + k * 1.57 + roll() * 0.7;
    const far = k ? 0.27 + roll() * 0.1 : 0.12;
    const wide = 0.24 + roll() * 0.12;
    crown(
      kit,
      [Math.cos(turn) * far, 0.34 + roll() * 0.26, Math.sin(turn) * far],
      wide,
      wide * 0.85,
      fine,
      seed + k * 3,
    );
  }
  return kit.done();
}
/** A giant that stands out of the forest: a pale bole under a broad head. */
export function giant(fine: boolean, dyes: Dyes) {
  const kit = new Kit();
  kit.drum(0.022, 0.045, 0.72, [0, 0, 0], dyes.trunk, fine ? 5 : 3);
  crown(kit, [0.02, 0.84, 0], 0.27, 0.15, fine, 2);
  crown(kit, [-0.2, 0.76, 0.1], 0.17, 0.11, fine, 5);
  crown(kit, [0.17, 0.74, -0.14], 0.18, 0.11, fine, 8);
  return kit.done();
}
/** A broad tree with a round head, or a slim one such as birch or poplar, by how wide it is. */
export function leafy(fine: boolean, wide: number, bark: string) {
  const kit = new Kit();
  const slim = wide < 0.3;
  kit.drum(0.03, 0.045, 0.4, [0, 0, 0], bark, fine ? 5 : 3);
  if (slim) {
    crown(kit, [0, 0.42, 0], wide, 0.28, fine, 1);
    crown(kit, [0.02, 0.74, 0.01], wide * 0.72, 0.27, fine, 4, 0.7);
    return kit.done();
  }
  crown(kit, [0.03, 0.62, 0], wide, 0.36, fine, 1);
  crown(kit, [-wide * 0.55, 0.5, wide * 0.35], wide * 0.6, 0.22, fine, 4);
  if (fine) crown(kit, [wide * 0.5, 0.48, -wide * 0.5], wide * 0.62, 0.22, fine, 7);
  return kit.done();
}
/** Fir and pine: cones on a short stem. */
export function fir(fine: boolean, dyes: Dyes) {
  const kit = new Kit();
  if (fine) kit.drum(0.03, 0.04, 0.2, [0, 0, 0], dyes.trunk, 4);
  const tiers = fine
    ? [
        [0.3, 0.1, 0.42],
        [0.23, 0.36, 0.36],
        [0.15, 0.62, 0.36],
      ]
    : [[0.27, 0.08, 0.9]];
  tiers.forEach(([r, y, tall], i) => {
    const g = new THREE.ConeGeometry(r, tall, fine ? 7 : 5, 1, true).rotateY(i * 0.7);
    kit.put(g.translate(0, y + tall / 2, 0), WHITE, 0.45, true);
  });
  return kit.done();
}
/** A tree of a plantation, of which there are most: only a small round head. */
export function planted() {
  const kit = new Kit();
  crown(kit, [0, 0.6, 0], 0.48, 0.36, false, 1);
  return kit.done();
}
