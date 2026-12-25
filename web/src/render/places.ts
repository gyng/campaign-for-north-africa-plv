// Towns and ports (laid out in land/town.ts), and dumps.
import * as THREE from "three";
import { magnify } from "./magnify.ts";
import { SEASON, SIDE, isDesert } from "../data/look.ts";
import type { Session } from "../sim/session.ts";
import { Crowd } from "./crowd.ts";
import type { Ground } from "./ground.ts";
import { hip } from "./land/buildings.ts";
import { Kit } from "./land/kit.ts";
import { Stand, quarters, ruin } from "./land/stand.ts";
import type { Street } from "./land/plan.ts";
import { type Built, type Building, type Marks, Planner, SHAPES } from "./land/town.ts";

/** Small things are left out beyond this distance from the camera. */
const REACH: Partial<Record<Building, number>> = { wire: 46, post: 62, well: 50 };

/** Hexes across a square of houses that is left out as a whole when it is out of view. */
const PATCH = 24;

/** From here on a house is a plain box under its roof. */
const SIMPLE = 40;
function simple(shape: THREE.BufferGeometry, flat: boolean) {
  shape.computeBoundingBox();
  const { min, max } = shape.boundingBox as THREE.Box3;
  // The colour of what looks up.
  const [up, dye] = [shape.getAttribute("normal"), shape.getAttribute("color")];
  const roof = new THREE.Color(0, 0, 0);
  let n = 0;
  for (let i = 0; i < up.count; i++) {
    if (up.getY(i) < 0.4 || Math.min(dye.getX(i), dye.getY(i), dye.getZ(i)) > 0.86) continue;
    roof.add(new THREE.Color(dye.getX(i), dye.getY(i), dye.getZ(i)));
    n++;
  }
  const colour = `#${roof.multiplyScalar(1 / Math.max(n, 1)).getHexString()}`;
  const [w, h, d] = [max.x - min.x, max.y, max.z - min.z];
  const [x, z] = [(max.x + min.x) / 2, (max.z + min.z) / 2];
  const { wall, slab } = shape.userData;
  const kit = new Kit().box([w * 0.92, slab ? 0.05 : h * (flat ? 0.85 : 0.62), d * 0.88], [x, 0, z], wall);
  if (flat) kit.box([w * 0.8, 0.015, d * 0.76], [x, h * 0.85, z], colour);
  else if (!slab) hip(kit, w * 0.94, d * 0.9, [x, h * 0.62, z], h * 0.24, colour, w * 0.6);
  const g = kit.done();
  g.userData.built = true;
  return g;
}

export class Places {
  readonly group = new THREE.Group();
  private stands: Stand[] = [];
  private moving = new Crowd(80, ["crates", "tent"]);
  /** Canvas, with a little of the side's colour. */
  private canvas = SIDE.map(
    (c) => `#${new THREE.Color("#c4b68e").lerp(new THREE.Color(c), 0.16).getHexString()}`,
  );
  private session: Session;
  private ground: Ground;
  marks: Marks = new Map();
  /** The towns that are fought for house by house. */
  private dense: number[] = [];
  built: Built[] = [];
  /** Open sea beside each port. */
  readonly bay = new Map<number, [number, number]>();

  /** Landmarks with a second shape for when their quarter lies in ruins. */
  private falls: { whole: THREE.Group; ruin: THREE.Group; town?: number }[] = [];

  constructor(session: Session, ground: Ground) {
    [this.session, this.ground] = [session, ground];
    this.group.add(this.moving.group);
    this.build();
  }

  private build() {
    const { session, ground } = this;
    session.catalog.towns.forEach((t, i) => t.streets && this.dense.push(i));
    quarters(this.dense.map((i) => [session.towns[i].x, session.towns[i].z]));
    const { theatres, theatre, names } = session.catalog;
    const planner = new Planner(ground, theatres[theatre].key);
    const { towns } = session.catalog;
    planner.landmarks(
      names,
      new Map(towns.map((t, i) => [t.name, [session.towns[i].x, session.towns[i].z]])),
    );
    this.marks = planner.marks;
    this.built = planner.built;
    // The list of places goes to where they really stand.
    for (const n of names) {
      const mark = this.marks.get(n.text);
      if (mark) n.points = [[mark.x, mark.z]];
    }
    session.catalog.towns.forEach((t, i) => {
      const { x, z } = session.towns[i];
      const bay = planner.town(t, x, z, i);
      if (bay) this.bay.set(i, bay);
    });
    planner.farms();
    planner.dredges();
    planner.bridges();
    this.group.add(this.pave(planner.streets));
    if (planner.channels.length) this.group.add(this.pave(planner.channels, true));
    const { town, green } = ground.land.country;
    // Snow lies on the roofs too.
    const { season } = ground.uniforms;
    const roofs = {
      season,
      thin: { value: 1 },
      trodden: { value: null },
      fine: 1,
      edge: 0,
      turned: null,
      snow: SEASON.snow,
    };
    for (const [what, copies] of planner.laid) {
      const shape = SHAPES[what](town);
      shape.userData.built = true;
      const to = REACH[what] ?? 1e6;
      const levels = [{ shape, from: 0, to, shadow: true }];
      if (copies.length > 60 && !REACH[what] && shape.getAttribute("position").count > 200) {
        levels[0].to = SIMPLE;
        levels.push({ shape: simple(shape, isDesert(ground.land.look)), from: SIMPLE, to, shadow: true });
      }
      const falls = planner.falls.find((f) => f.whole === what || f.ruin === what);
      if (falls) shape.userData.solid = true;
      this.stands.push(new Stand(levels, copies, PATCH, green?.seasons ? roofs : undefined));
    }
    const nearest = (x: number, z: number) =>
      this.dense.toSorted((a, b) => {
        const off = (t: number) => Math.hypot(session.towns[t].x - x, session.towns[t].z - z);
        return off(a) - off(b);
      })[0];
    const stand = (what: Building) => this.stands[[...planner.laid.keys()].indexOf(what)].group;
    for (const { whole, ruin, x, z } of planner.falls)
      this.falls.push({ whole: stand(whole), ruin: stand(ruin), town: nearest(x, z) });
    this.group.add(...this.stands.map((s) => s.group));
  }

  /** The side streets, or the small rivers of the towns, as ribbons that lie on the ground. */
  private pave(streets: Street[], water = false) {
    const { ground } = this;
    const at: number[] = [];
    const to: number[] = [];
    for (const { points, half } of streets)
      points.forEach(([x, z], i) => {
        const [a, b] = [points[Math.max(i - 1, 0)], points[Math.min(i + 1, points.length - 1)]];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [nx, nz] = [(-(b[1] - a[1]) / long) * half * 0.8, ((b[0] - a[0]) / long) * half * 0.8];
        const n = at.length / 3;
        for (const s of [-1, 1])
          at.push(x + nx * s, ground.height(x + nx * s, z + nz * s) + 0.004, z + nz * s);
        if (i) to.push(n - 2, n - 1, n, n, n - 1, n + 1);
      });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    g.setIndex(to);
    g.computeVertexNormals();
    const { roadA, streetA } = ground.land.country.land;
    const { shallow, deep } = ground.land.country.water;
    const color = water
      ? new THREE.Color(ground.land.country.land.roadA).lerp(
          new THREE.Color(shallow).lerp(new THREE.Color(deep), 0.6),
          0.72,
        )
      : new THREE.Color(roadA).lerp(new THREE.Color(streetA), 0.32);
    const paved = new THREE.MeshStandardMaterial({
      color,
      roughness: water ? 0.4 : 1,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(g, paved);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Picks the houses to draw, from where the plants were last looked at. */
  look() {
    for (const s of this.stands) s.update();
  }
  update(far: number) {
    const { session, ground, moving } = this;
    const scale = magnify(far);
    this.dense.forEach((t, i) => ruin(i, session.towns[t].rubble));
    for (const f of this.falls) {
      const down = f.town !== undefined && session.towns[f.town].rubble >= 0.5;
      [f.whole.visible, f.ruin.visible] = [!down, down];
    }
    moving.clear();
    for (const d of session.dumps.values()) {
      const [cx, z] = ground.camp(d.x, d.z);
      const x = cx + 0.08;
      moving.add("crates", x, ground.height(x, z), z, d.id, 0.14 * scale, "#ffffff");
      moving.add(
        "tent",
        x - 0.17 * scale,
        ground.height(x - 0.17, z),
        z,
        d.id * 2,
        0.17 * scale,
        this.canvas[d.side],
      );
    }
    moving.done();
  }
}
