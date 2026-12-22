// The shapes of plants and stones, near and far. All are about one high, with their foot at nothing.
import * as THREE from "three";
import { FLORA } from "../../data/look.ts";
import { dice } from "../noise.ts";
import { Kit } from "./kit.ts";

type Spot = [x: number, y: number, z: number];
/** Leaves are set this angle apart, as plants do it. */
const TURN = 2.39996;

/** A date palm: a thin bent trunk and a head of arched fronds with toothed edges. */
export function palm(fronds: number, steps: number, sides: number) {
  const kit = new Kit();
  const roll = dice(41);
  const bend = (t: number): Spot => [0.1 * t * t, t * 0.8, 0.03 * t];
  const rings = sides > 3 ? 5 : 2;
  for (let i = 0; i < rings; i++) {
    const [a, b] = [bend(i / rings), bend((i + 1) / rings)];
    const g = new THREE.CylinderGeometry(0.026, 0.036, b[1] - a[1], sides, 1, true);
    kit.put(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), FLORA.trunk, 0.7, true);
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
        const colour = dry ? FLORA.palmDry : FLORA.palm;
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
export function tree(fine: number) {
  const colour = "#ffffff";
  const kit = new Kit();
  if (fine < 0) {
    lump(kit, [0, 0.55, 0], [0.46, 0.45, 0.46], 0, colour, 1);
    return kit.done();
  }
  kit.drum(0.05, 0.07, 0.3, [0, 0, 0], FLORA.trunk, 5);
  lump(kit, [0.05, 0.62, 0.02], [0.4, 0.38, 0.38], fine, colour, 1);
  lump(kit, [-0.24, 0.45, 0.14], [0.27, 0.25, 0.27], 0, colour, 4);
  lump(kit, [0.2, 0.42, -0.24], [0.26, 0.24, 0.26], 0, colour, 7);
  return kit.done();
}
/** Camel thorn: a ragged tuft of blades that spread from one root. */
export function thorn() {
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
      FLORA.thorn,
      [0.7, 0.7, 1.2],
      [lean, lean, lean],
    );
  }
  return kit.done();
}
export function stone() {
  const kit = new Kit();
  lump(kit, [0, 0.2, 0], [0.55, 0.42, 0.42], 0, FLORA.stone, 3, false);
  return kit.done();
}
