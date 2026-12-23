// Towns and ports (laid out in land/town.ts), and dumps.
import * as THREE from "three";
import { magnify } from "./magnify.ts";
import { SEASON, SIDE } from "../data/look.ts";
import type { Session } from "../sim/session.ts";
import { Crowd } from "./crowd.ts";
import type { Ground } from "./ground.ts";
import { type Building, BUILDINGS } from "./land/buildings.ts";
import { Stand } from "./land/stand.ts";
import { Planner } from "./land/town.ts";

/** Small things are left out beyond this distance from the camera. */
const REACH: Partial<Record<Building, number>> = { wire: 46, post: 62, well: 50 };

export class Places {
  readonly group = new THREE.Group();
  private stands: Stand[] = [];
  private moving = new Crowd(80, ["crates", "tent"]);
  private session: Session;
  private ground: Ground;
  /** Open sea beside each port. */
  readonly bay = new Map<number, [number, number]>();

  constructor(session: Session, ground: Ground) {
    [this.session, this.ground] = [session, ground];
    this.group.add(this.moving.group);
    this.build();
  }

  private build() {
    const { session, ground } = this;
    const planner = new Planner(ground);
    session.catalog.towns.forEach((t, i) => {
      const { x, z } = session.towns[i];
      const bay = planner.town(t, x, z, i);
      if (bay) this.bay.set(i, bay);
    });
    planner.farms();
    planner.bridges();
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
      const level = { shape: BUILDINGS[what](town), from: 0, to: REACH[what] ?? 1e6, shadow: true };
      this.stands.push(new Stand([level], copies, 200, green?.seasons ? roofs : undefined));
    }
    this.group.add(...this.stands.map((s) => s.group));
  }

  update(far: number) {
    const { session, ground, moving } = this;
    const scale = magnify(far);
    for (const s of this.stands) s.update();
    moving.clear();
    for (const d of session.dumps.values()) {
      const [x, z] = [d.x + 0.42, d.z + 0.3];
      moving.add("crates", x, ground.height(x, z), z, d.id, 0.2 * scale, "#ffffff");
      moving.add(
        "tent",
        x - 0.24 * scale,
        ground.height(x - 0.24, z),
        z,
        d.id * 2,
        0.24 * scale,
        SIDE[d.side],
      );
    }
    moving.done();
  }
}
