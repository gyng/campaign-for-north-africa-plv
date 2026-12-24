// The ways over the map. The ground is painted with them (land/ways.ts), and here are the sleepers of the railway.
import * as THREE from "three";
import type { Ground } from "./ground.ts";
import type { Point } from "./land/frame.ts";
import { type Copy, Stand } from "./land/stand.ts";
import type { Ways } from "./land/ways.ts";

const SLEEPER = { gap: 0.045, long: 0.07, wide: 0.014, colour: "#40352b", seen: 24 } as const;

export class Roads {
  readonly group: THREE.Group;
  private ways: Ways;
  private stand: Stand;

  constructor(ground: Ground) {
    this.ways = ground.ways;
    this.stand = this.sleepers(ground);
    this.group = this.stand.group;
  }

  private sleepers(ground: Ground) {
    const copies: Copy[] = [];
    const colour = new THREE.Color(SLEEPER.colour);
    for (const { kind, points } of this.ways.lines) {
      if (kind !== "rail") continue;
      let left = 0;
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
        const long = Math.hypot(bx - ax, bz - az);
        for (; left < long; left += SLEEPER.gap) {
          const [x, z] = [ax + ((bx - ax) * left) / long, az + ((bz - az) * left) / long];
          const turn = Math.atan2(bx - ax, bz - az);
          copies.push({ x, y: ground.height(x, z) + 0.003, z, turn, size: 1, colour });
        }
        left -= long;
      }
    }
    const shape = new THREE.BoxGeometry(SLEEPER.long, 0.008, SLEEPER.wide);
    const plain = new Float32Array(shape.attributes.position.count * 3).fill(1);
    shape.setAttribute("color", new THREE.BufferAttribute(plain, 3));
    return new Stand([{ shape, from: 0, to: SLEEPER.seen, shadow: false }], copies, 12);
  }
  /** Picks the sleepers to draw, from where the plants were last looked at. */
  look() {
    this.stand.update();
  }

  /** Moves a point from the sim's straight lines onto the drawn road. */
  bend = (x: number, z: number): Point => this.ways.bend(x, z);
}
