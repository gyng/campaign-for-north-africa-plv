// The shapes of plants and stones, near and far. All are about one high, with their foot at nothing.
import * as THREE from "three";
import type { Country } from "../../data/look.ts";
import { dice } from "../noise.ts";
import { Kit } from "./kit.ts";
import { TILE } from "./leaves.ts";

type Spot = [x: number, y: number, z: number];
type Dyes = Country["flora"];
const WHITE = "#ffffff";
/** Leaves are set this angle apart, as plants do it. */
const TURN = 2.39996;

/** A palm: a thin bent trunk and a head of arched fronds. */
export function palm(fronds: number, steps: number, sides: number, dyes: Dyes) {
  const kit = new Kit();
  const roll = dice(41);
  const bend = (t: number): Spot => [0.1 * t * t, t * 0.8, 0.03 * t];
  const rings = sides > 3 ? 5 : 2;
  for (let i = 0; i < rings; i++) {
    const [a, b] = [bend(i / rings), bend((i + 1) / rings)];
    const g = new THREE.CylinderGeometry(0.02, 0.029, b[1] - a[1], sides, 1, true);
    kit.put(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), dyes.trunk, 0.7, true);
  }
  for (let k = 0; k < fronds; k++) {
    const young = k / fronds;
    const dry = k < 3 && steps > 2;
    frond(kit, bend(1), k * TURN, (0.44 + roll() * 0.1) * (1 - young * 0.3), young, roll(), steps, dry, dyes);
  }
  return kit.done();
}
/** One leaf of a palm. The young ones stand up in the middle of the head, the old ones hang. */
function frond(
  kit: Kit,
  top: Spot,
  turn: number,
  long: number,
  young: number,
  luck: number,
  steps: number,
  dry: boolean,
  dyes: Dyes,
) {
  const [rise, fall] = [0.16 + young * 0.95, 0.72 + luck * 0.2];
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const at = (t: number, side: number): Spot => {
    const wide = side * long * 0.27;
    const out = long * t * (1 - 0.12 * t);
    const y = long * (rise * t - fall * t * t) - Math.abs(wide) * 0.5;
    return [top[0] + cos * out - sin * wide, top[1] + y, top[2] + sin * out + cos * wide];
  };
  const lean: Spot = [cos * 0.35, 0.9, sin * 0.35];
  const lit = (t: number) => (0.8 + 0.4 * young) * (0.8 + 0.5 * t);
  kit.card(TILE.frond, at, dry ? dyes.palmDry : dyes.palm, lit, () => lean, steps, steps > 1);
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

/** How a crown is made. */
type Crown = {
  at: Spot;
  wide: number;
  tall: number;
  seed: number;
  tile: number;
  /** Tufts of leaves over it, near and far. */
  tufts: [near: number, far: number];
  /** How much of it the dark heart fills. */
  heart?: number;
  /** How light it is. The crowns in the shade of others are darker. */
  light?: number;
  /** How much larger its tufts are, where there are few. */
  broad?: number;
};
/**
 * A crown: tufts of leaves that lie over a dark heart, each tipped its own way. The light falls on them as on the
 * whole crown, so that it looks like one mass and not like a heap of cards.
 */
function crown(
  kit: Kit,
  { at, wide, tall, seed, tile, tufts, light = 1, heart: full = 0.84, broad = 1 }: Crown,
  fine: boolean,
) {
  const roll = dice(seed * 57 + 3);
  // Under the leaves of a distant one nobody can tell a dome from a cone, which has a third of the faces.
  const heart = fine
    ? new THREE.SphereGeometry(1, 6, 2, seed, Math.PI * 2, 0, Math.PI * 0.6)
    : new THREE.ConeGeometry(1.05, 1.3, 5, 1, true).translate(0, 0.35, 0);
  heart.scale(wide * full, tall * full, wide * full).translate(...at);
  kit.put(heart, WHITE, 0.22 * light, true, 0.5 * light);
  const count = tufts[fine ? 0 : 1];
  for (let i = 0; i < count; i++) {
    // Evenly over the dome, from its top to a little below its rim.
    const up = 0.97 - (1.12 * (i + 0.35)) / count + (roll() - 0.5) * 0.12;
    const turn = seed + i * TURN + (roll() - 0.5) * 0.6;
    const ring = Math.sqrt(Math.max(1 - up * up, 0));
    const way = new THREE.Vector3(Math.cos(turn) * ring, up, Math.sin(turn) * ring);
    const reach = 0.8 + roll() * 0.28;
    const mid = [at[0] + way.x * wide * reach, at[1] + way.y * tall * reach, at[2] + way.z * wide * reach];
    const face = way.clone().multiplyScalar(0.9);
    face.x += roll() - 0.5;
    face.y += roll() * 0.6;
    face.z += roll() - 0.5;
    face.normalize();
    const along = new THREE.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).cross(face).normalize();
    const across = face.clone().cross(along);
    const half = wide * broad * (fine ? 0.44 : 0.72) * (0.82 + roll() * 0.36);
    const spot = (t: number, s: number): Spot => {
      const [a, b] = [(t * 2 - 1) * half, s * half];
      return [
        mid[0] + along.x * a + across.x * b,
        mid[1] + along.y * a + across.y * b,
        mid[2] + along.z * a + across.z * b,
      ];
    };
    const bright = light * (0.84 + 0.26 * Math.max(up, -0.2)) * (0.88 + roll() * 0.24);
    const lean = (t: number, s: number): Spot => {
      const p = spot(t, s);
      const n = new THREE.Vector3((p[0] - at[0]) / wide, (p[1] - at[1]) / tall + 0.25, (p[2] - at[2]) / wide);
      n.normalize();
      return [n.x, n.y, n.z];
    };
    kit.card(tile, spot, WHITE, () => bright, lean);
  }
}
/** A stem that may lean, from the ground to a crown. */
function stem(kit: Kit, to: Spot, foot: number, top: number, colour: string, sides: number) {
  const g = new THREE.CylinderGeometry(top, foot, to[1], sides, 1, true).translate(0, to[1] / 2, 0);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / to[1];
    p.setXYZ(i, p.getX(i) + to[0] * t, p.getY(i), p.getZ(i) + to[2] * t);
  }
  kit.put(g, colour, 0.5, true);
}

/**
 * A piece of closed forest, about one wide. Broad heads with gaps between them, as the big trees of the rainforest
 * keep from touching, and smaller ones in their shade.
 */
export function canopy(fine: boolean, seed: number, dyes: Dyes, distant = false) {
  const kit = new Kit();
  const roll = dice(seed * 31 + 7);
  for (let k = 0; k < 5; k++) {
    const low = k > 2;
    const turn = seed + k * (low ? 2.6 : 2.09) + roll() * 0.6;
    const far = (low ? 0.34 : 0.25) + roll() * 0.09;
    const wide = low ? 0.13 + roll() * 0.06 : 0.2 + roll() * 0.1;
    const high = low ? 0.24 + roll() * 0.12 : 0.42 + roll() * 0.3;
    const at: Spot = [Math.cos(turn) * far, high, Math.sin(turn) * far];
    // From far off the crowns in the shade of the others are not missed.
    if (distant && low) continue;
    if (fine && !low) stem(kit, at, 0.02, 0.014, dyes.trunk, 3);
    const tile = (k + seed) % 2 ? TILE.small : TILE.broad;
    const tall = wide * (low ? 0.95 : 0.62 + roll() * 0.25);
    crown(
      kit,
      {
        at,
        wide,
        tall,
        seed: seed + k * 3,
        tile,
        tufts: low ? [8, 2] : [17, distant ? 3 : 4],
        light: low ? 0.72 : 1,
        broad: distant ? 1.08 : 1,
      },
      fine,
    );
  }
  return kit.done();
}
/** A giant that stands out of the forest: a pale bole on buttresses, limbs, and a head of separate domes. */
export function giant(fine: boolean, dyes: Dyes) {
  const kit = new Kit();
  stem(kit, [0.02, 0.74, 0], 0.036, 0.022, dyes.trunk, fine ? 6 : 3);
  if (fine)
    for (let k = 0; k < 4; k++) {
      const [cos, sin] = [Math.cos(k * 1.57 + 0.4), Math.sin(k * 1.57 + 0.4)];
      kit.face(
        [0, 0, 0],
        [cos * 0.1, 0, sin * 0.1],
        [cos * 0.02, 0.17, sin * 0.02],
        dyes.trunk,
        [0.5, 0.6, 0.95],
      );
    }
  const domes: [turn: number, far: number, high: number, wide: number][] = [
    [0, 0.03, 0.93, 0.17],
    [0.5, 0.22, 0.84, 0.15],
    [1.9, 0.2, 0.8, 0.14],
    [3.1, 0.23, 0.86, 0.15],
    [4.5, 0.21, 0.78, 0.15],
  ];
  domes.forEach(([turn, far, high, wide], i) => {
    const at: Spot = [Math.cos(turn) * far, high, Math.sin(turn) * far];
    if (fine && i) {
      const g = new THREE.CylinderGeometry(0.006, 0.013, Math.hypot(far, high - 0.62), 3, 1, true);
      g.rotateZ(-Math.atan2(far, high - 0.62)).rotateY(-turn);
      kit.put(g.translate(at[0] / 2, (0.62 + high) / 2, at[2] / 2), dyes.trunk, 0.8);
    }
    crown(kit, { at, wide, tall: wide * 0.55, seed: i * 3 + 2, tile: TILE.small, tufts: [12, 4] }, fine);
  });
  return kit.done();
}
/** A broad tree with a round head, or a slim one such as birch or poplar, by how wide it is. */
export function leafy(fine: boolean, wide: number, bark: string) {
  const kit = new Kit();
  const slim = wide < 0.3;
  const tile = TILE.small;
  stem(kit, [0, 0.45, 0], 0.042, 0.026, bark, fine ? 5 : 3);
  if (slim) {
    crown(kit, { at: [0, 0.42, 0], wide, tall: 0.26, seed: 1, tile, tufts: [11, 3], light: 0.88 }, fine);
    crown(
      kit,
      { at: [0.02, 0.72, 0.01], wide: wide * 0.74, tall: 0.27, seed: 4, tile, tufts: [11, 3] },
      fine,
    );
    return kit.done();
  }
  crown(kit, { at: [0.03, 0.62, 0], wide: wide * 0.92, tall: 0.34, seed: 1, tile, tufts: [17, 4] }, fine);
  const low = { wide: wide * 0.6, tall: 0.22, tile, light: 0.88 };
  crown(kit, { ...low, at: [-wide * 0.6, 0.47, wide * 0.38], seed: 4, tufts: [6, 2] }, fine);
  if (fine) crown(kit, { ...low, at: [wide * 0.55, 0.45, -wide * 0.5], seed: 7, tufts: [6, 2] }, fine);
  return kit.done();
}
/** Fir and spruce: boughs in whorls round one stem, which hang at the foot and rise at the top. */
export function fir(fine: boolean, dyes: Dyes) {
  const kit = new Kit();
  const cone = new THREE.ConeGeometry(fine ? 0.16 : 0.22, 0.86, 5, 1, true).translate(0, 0.51, 0);
  kit.put(cone, WHITE, 0.4, true, fine ? 0.75 : 1);
  if (fine) kit.drum(0.03, 0.04, 0.2, [0, 0, 0], dyes.trunk, 4);
  const whorls = fine ? 4 : 2;
  for (let i = 0; i < whorls; i++) {
    const t = i / whorls;
    const boughs = fine ? 5 : 3;
    for (let k = 0; k < boughs; k++) {
      const turn = i * 0.7 + (k * 6.283) / boughs;
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const long = 0.33 * (1 - t * 0.72);
      const wide = long * (fine ? 0.62 : 1);
      const high = 0.24 + t * 0.62;
      const at = (u: number, s: number): Spot => [
        cos * long * u - sin * wide * s,
        high + long * (0.1 - (0.75 - t * 0.6) * u) - Math.abs(s) * wide * 0.3,
        sin * long * u + cos * wide * s,
      ];
      const lean: Spot = [cos * 0.6, 0.75, sin * 0.6];
      kit.card(
        TILE.needle,
        at,
        WHITE,
        (u) => 1 + 0.5 * u,
        () => lean,
        1,
        fine,
      );
    }
  }
  return kit.done();
}
/** A rubber tree of a plantation: a clean slim stem and a narrow head that leans a little. */
export function planted(fine: boolean, dyes: Dyes) {
  const kit = new Kit();
  if (fine) stem(kit, [0.05, 0.6, 0.02], 0.045, 0.03, dyes.trunk, 3);
  const at: Spot = [0.05, 0.64, 0.02];
  crown(kit, { at, wide: 0.42, tall: 0.36, seed: 1, tile: TILE.small, tufts: [12, 4], heart: 0.6 }, fine);
  return kit.done();
}
/** An oil palm: a short thick stem under a wide head that nearly touches its neighbours. */
export function oilPalm(fine: boolean, dyes: Dyes) {
  const kit = new Kit();
  if (fine) stem(kit, [0, 0.42, 0], 0.07, 0.06, dyes.trunk, 4);
  const count = fine ? 11 : 7;
  for (let k = 0; k < count; k++)
    frond(kit, [0, 0.42, 0], k * TURN, 0.74 - k * 0.02, k / count, 0.4, fine ? 2 : 1, false, dyes);
  return kit.done();
}
/** A clump of bamboo: stems from one root that lean apart, and bow under their leaves. */
export function bamboo(fine: boolean) {
  const kit = new Kit();
  const roll = dice(23);
  const count = fine ? 18 : 9;
  for (let k = 0; k < count; k++) {
    const turn = k * TURN + roll() * 0.4;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const out = 0.08 + (0.3 * (k + 1)) / count + roll() * 0.08;
    const tall = 1.15 - out * 0.7 + roll() * 0.16;
    const wide = fine ? 0.11 : 0.16;
    const at = (t: number, s: number): Spot => {
      const far = 0.04 + out * t * t;
      const y = tall * (0.16 + 1.02 * t - 0.3 * t ** 4) - Math.abs(s) * wide * 0.35;
      return [cos * far - sin * s * wide, y, sin * far + cos * s * wide];
    };
    const lean: Spot = [cos * 0.6, 0.75, sin * 0.6];
    const light = 0.86 + roll() * 0.3;
    kit.card(
      TILE.small,
      at,
      WHITE,
      (t) => light * (0.55 + 0.8 * t),
      () => lean,
      fine ? 3 : 2,
    );
  }
  return kit.done();
}
/** A mangrove: a low dense head on roots that stand in the mud like legs. */
export function mangrove(fine: boolean, dyes: Dyes) {
  const kit = new Kit();
  if (fine)
    for (let k = 0; k < 6; k++) {
      const [cos, sin] = [Math.cos(k * 1.047), Math.sin(k * 1.047)];
      const edge = 0.03;
      kit.face(
        [cos * 0.3 - sin * edge, 0, sin * 0.3 + cos * edge],
        [cos * 0.3 + sin * edge, 0, sin * 0.3 - cos * edge],
        [cos * 0.06, 0.42, sin * 0.06],
        dyes.trunk,
        [0.5, 0.5, 0.85],
      );
    }
  const tile = TILE.broad;
  crown(kit, { at: [0.04, 0.5, 0], wide: 0.42, tall: 0.36, seed: 3, tile, tufts: [14, 4] }, fine);
  crown(
    kit,
    { at: [-0.28, 0.4, 0.2], wide: 0.27, tall: 0.26, seed: 8, tile, tufts: [8, 2], light: 0.85 },
    fine,
  );
  return kit.done();
}
