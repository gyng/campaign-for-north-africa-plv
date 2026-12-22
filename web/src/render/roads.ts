// The ways over the map. The ground is painted with them (land/ways.ts), and here are the sleepers of the railway.
import * as THREE from "three";
import type { Ground } from "./ground.ts";
import type { Point } from "./land/frame.ts";
import type { Ways } from "./land/ways.ts";

const SLEEPER = { gap: 0.045, long: 0.07, wide: 0.014, colour: "#40352b" } as const;

export class Roads {
  readonly group = new THREE.Group();
  private ways: Ways;

  constructor(ground: Ground) {
    this.ways = ground.ways;
    this.sleepers(ground);
  }

  private sleepers(ground: Ground) {
    const spots: THREE.Matrix4[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (const { kind, points } of this.ways.lines) {
      if (kind !== "rail") continue;
      let left = 0;
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
        const long = Math.hypot(bx - ax, bz - az);
        for (; left < long; left += SLEEPER.gap) {
          const [x, z] = [ax + ((bx - ax) * left) / long, az + ((bz - az) * left) / long];
          const turn = new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(bx - ax, bz - az));
          const at = new THREE.Vector3(x, ground.height(x, z) + 0.003, z);
          spots.push(new THREE.Matrix4().compose(at, turn, new THREE.Vector3(1, 1, 1)));
        }
        left -= long;
      }
    }
    const box = new THREE.BoxGeometry(SLEEPER.long, 0.008, SLEEPER.wide);
    const mesh = new THREE.InstancedMesh(
      box,
      new THREE.MeshStandardMaterial({ color: SLEEPER.colour, roughness: 1 }),
      spots.length,
    );
    spots.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  /** Moves a point from the sim's straight lines onto the drawn road. */
  bend = (x: number, z: number): Point => this.ways.bend(x, z);
}
