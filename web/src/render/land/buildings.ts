// The shapes of a town. A house is about one wide, with its door to the south. White takes the wall colour.
import { TOWN } from "../../data/look.ts";
import { Kit } from "./kit.ts";

const { roof, tile, shade, mole, green, iron } = TOWN;
const WHITE = "#ffffff";

/** A flat roof with a low wall round it, seen as a paler rim. */
function block(kit: Kit, w: number, h: number, d: number, x = 0, z = 0) {
  kit.box([w, h, d], [x, 0, z]);
  kit.box([w - 0.12, 0.015, d - 0.12], [x, h, z], roof);
}
function openings(kit: Kit, x: number, z: number, at: number[], y = 0.3) {
  for (const o of at) kit.box([0.1, 0.16, 0.02], [x + o, y, z], shade);
}

export const BUILDINGS = {
  /** One storey, a door and two windows. */
  small: (() => {
    const kit = new Kit();
    block(kit, 1, 0.6, 0.85);
    kit.box([0.17, 0.34, 0.02], [0.05, 0, 0.43], shade);
    openings(kit, 0, 0.43, [-0.3, 0.34]);
    kit.box([0.16, 0.12, 0.16], [-0.28, 0.6, -0.2]);
    return kit.done();
  })(),
  /** Two storeys with a lower wing. */
  tall: (() => {
    const kit = new Kit();
    block(kit, 0.62, 1.05, 0.9, -0.22);
    block(kit, 0.5, 0.55, 0.7, 0.32, 0.08);
    openings(kit, -0.22, 0.455, [-0.16, 0.16], 0.68);
    kit.box([0.15, 0.32, 0.02], [-0.22, 0, 0.455], shade);
    openings(kit, 0.32, 0.435, [0], 0.26);
    return kit.done();
  })(),
  /** Rooms round a court. */
  court: (() => {
    const kit = new Kit();
    block(kit, 1.3, 0.55, 0.38, 0, -0.42);
    block(kit, 0.36, 0.5, 0.8, -0.47, 0.15);
    block(kit, 0.36, 0.5, 0.8, 0.47, 0.15);
    kit.box([0.6, 0.3, 0.06], [0, 0, 0.5]);
    kit.box([0.56, 0.02, 0.7], [0, 0, 0.12], "#b79f74");
    return kit.done();
  })(),
  /** A store or a barracks from the Italian years, with a tiled roof. */
  store: (() => {
    const kit = new Kit();
    const [w, d, h, up] = [0.85, 0.36, 0.5, 0.75];
    kit.box([w * 2, h, d * 2], [0, 0, 0]);
    const o = 0.05;
    const [x, z] = [w + o, d + o];
    kit.face([-x, h, z], [x, h, z], [x, up, 0], tile);
    kit.face([-x, h, z], [x, up, 0], [-x, up, 0], tile);
    kit.face([x, h, -z], [-x, h, -z], [-x, up, 0], tile);
    kit.face([x, h, -z], [-x, up, 0], [x, up, 0], tile);
    kit.face([x, h, z], [x, h, -z], [x, up, 0], WHITE);
    kit.face([-x, h, -z], [-x, h, z], [-x, up, 0], WHITE);
    openings(kit, 0, 0.365, [-0.6, -0.3, 0, 0.3, 0.6], 0.22);
    return kit.done();
  })(),
  mosque: (() => {
    const kit = new Kit();
    block(kit, 1.5, 0.65, 1.2, 0.2);
    kit.drum(0.4, 0.42, 0.2, [0.2, 0.65, 0], WHITE, 10);
    kit.dome(0.4, [0.2, 0.85, 0]);
    kit.box([0.24, 0.42, 0.02], [0.2, 0, 0.605], shade);
    kit.box([0.36, 1.5, 0.36], [-0.8, 0, 0.35]);
    kit.box([0.46, 0.07, 0.46], [-0.8, 1.5, 0.35]);
    kit.drum(0.13, 0.15, 0.5, [-0.8, 1.57, 0.35]);
    kit.drum(0.0, 0.16, 0.3, [-0.8, 2.07, 0.35], green);
    return kit.done();
  })(),
  /** A desert fort: four walls, four towers and a gate. */
  fort: (() => {
    const kit = new Kit();
    for (const s of [-1, 1]) {
      kit.box([2.4, 0.5, 0.16], [0, 0, s * 1.1]);
      kit.box([0.16, 0.5, 2.2], [s * 1.15, 0, 0]);
      for (const t of [-1, 1]) block(kit, 0.5, 0.75, 0.5, s * 1.15, t * 1.1);
    }
    kit.box([0.5, 0.44, 0.2], [0, 0, 1.1], shade);
    block(kit, 1.3, 0.55, 0.5, 0, -0.7);
    kit.box([0.03, 1.3, 0.03], [0.6, 0, 0.2], iron);
    return kit.done();
  })(),
  /** A well: a stone ring, a beam and a trough. */
  well: (() => {
    const kit = new Kit();
    kit.drum(0.42, 0.46, 0.24, [0, 0, 0], mole, 9);
    kit.drum(0.3, 0.3, 0.015, [0, 0.235, 0], "#22301f", 9);
    for (const s of [-1, 1]) kit.box([0.06, 0.85, 0.06], [s * 0.4, 0, 0], shade);
    kit.box([0.95, 0.06, 0.06], [0, 0.82, 0], shade);
    kit.box([0.9, 0.16, 0.3], [0.2, 0, 0.8], mole);
    return kit.done();
  })(),
  /** A length of harbour wall, one long, laid along x. */
  mole: new Kit()
    .box([1.06, 0.5, 0.42], [0, -0.2, 0], mole)
    .box([1.06, 0.1, 0.12], [0, 0.3, 0.15], mole)
    .done(),
  light: (() => {
    const kit = new Kit();
    kit.drum(0.32, 0.36, 0.12, [0, 0.25, 0], mole);
    kit.drum(0.14, 0.2, 1.1, [0, 0.3, 0]);
    kit.drum(0.2, 0.2, 0.05, [0, 1.4, 0], iron);
    kit.drum(0.1, 0.1, 0.18, [0, 1.45, 0], "#ffe9a8");
    kit.dome(0.13, [0, 1.62, 0], tile);
    return kit.done();
  })(),
  crane: (() => {
    const kit = new Kit();
    kit.box([0.5, 0.3, 0.5], [0, 0, 0], iron);
    kit.box([0.12, 1.1, 0.12], [0, 0.2, 0], iron);
    kit.box([1.3, 0.08, 0.1], [0.35, 1.25, 0], "#7c4a35");
    kit.box([0.02, 0.5, 0.02], [0.9, 0.75, 0], iron);
    return kit.done();
  })(),
  /** Wire on posts, one long, laid along x. */
  wire: (() => {
    const kit = new Kit();
    for (const x of [-0.5, 0, 0.5]) kit.box([0.05, 0.42, 0.05], [x, 0, 0], iron);
    for (const y of [0.14, 0.34]) kit.box([1, 0.018, 0.018], [0, y, 0], iron);
    kit.box([1.05, 0.03, 0.03], [0, 0.2, 0.05], iron, 0.35);
    kit.box([1.05, 0.03, 0.03], [0, 0.2, 0.05], iron, -0.35);
    return kit.done();
  })(),
  /** A strongpoint: a ring of sandbags round a pit. */
  post: (() => {
    const kit = new Kit();
    kit.drum(0.5, 0.62, 0.16, [0, 0, 0], roof, 9);
    kit.drum(0.36, 0.36, 0.012, [0, 0.155, 0], shade, 9);
    kit.box([0.5, 0.05, 0.05], [0.4, 0.2, 0], iron, 0.4);
    return kit.done();
  })(),
};
export type Building = keyof typeof BUILDINGS;
