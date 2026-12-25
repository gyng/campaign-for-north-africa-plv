// Harbours that were towed over the sea in pieces, off beaches where nobody had one. See `mulberry` in land/bocage.ts.
import * as THREE from "three";
import type { Session } from "../sim/session.ts";
import type { Ground } from "./ground.ts";
import { mulberry } from "./land/bocage.ts";

/** The beaches that got one, by theatre and by the key of the town. */
const BEACHES: Partial<Record<string, string[]>> = { normandy: ["omaha", "arromanches"] };
/** Hexes from its breakwater to the ends of its roads. */
const WIDE = 1.15;

type Harbour = { town: number; whole: THREE.Mesh; broken: THREE.Mesh; stood: boolean };

export class Mulberries {
  readonly group = new THREE.Group();
  private session: Session;
  private all: Harbour[] = [];

  constructor(session: Session, ground: Ground) {
    this.session = session;
    const { towns, theatres, theatre } = session.catalog;
    const keys = BEACHES[theatres[theatre].key];
    if (!keys) return;
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    const shapes = [mulberry(false), mulberry(true)];
    for (const key of keys) {
      const town = towns.findIndex((t) => t.key === key);
      if (town < 0) continue;
      const { x, z } = session.towns[town];
      const dry = (a: number, b: number) => ground.height(a, b) > 0.004;
      // The way out to sea on which most of it lies in the water, and where the land ends there.
      let [dx, dz, far, best] = [0, -1, 0, 1e9];
      for (let k = 0; k < 24; k++) {
        const [ux, uz] = [Math.sin(k * 0.2618), -Math.cos(k * 0.2618)];
        let out = 0;
        while (out < 2 && dry(x + ux * out, z + uz * out)) out += 0.02;
        let land = out * 12;
        for (let i = -4; i <= 4; i++)
          for (let j = 1; j <= 5; j++) {
            const [side, on] = [(i / 4) * 0.5 * WIDE, out + (j / 5) * 0.46 * WIDE];
            if (dry(x + ux * on - uz * side, z + uz * on + ux * side)) land++;
          }
        if (land < best) [dx, dz, far, best] = [ux, uz, out + 0.05, land];
      }
      const [whole, broken] = shapes.map((shape) => {
        const mesh = new THREE.Mesh(shape, material);
        mesh.position.set(x + dx * far, 0.004, z + dz * far);
        mesh.rotation.y = Math.atan2(-dx, -dz);
        mesh.scale.setScalar(WIDE);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.visible = false;
        this.group.add(mesh);
        return mesh;
      });
      this.all.push({ town, whole, broken, stood: false });
    }
  }

  /** One that no ship can use any more, after it stood there, is a wreck. */
  update() {
    for (const h of this.all) {
      const works = this.session.towns[h.town].level > 0;
      h.stood ||= works;
      h.whole.visible = works;
      h.broken.visible = h.stood && !works;
    }
  }
}
