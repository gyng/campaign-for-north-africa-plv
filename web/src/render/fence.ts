// The border between the two German states as it was in 1985: a ploughed strip ten metres wide, a fence of steel mesh along it, a
// track for patrols behind that, a second fence further inland, and round watch towers of concrete. All of it is drawn too wide, or
// nobody would see it. After "Inner German border" in Wikipedia. The page builds it once and does nothing for it in a frame.
import { quirksOf } from "../data/quirks.ts";
import * as THREE from "three";
import type { Session } from "../sim/session.ts";
import type { Ground } from "./ground.ts";
import { watchtower } from "./land/upland.ts";

/** From the border inland, in hexes: where the strip begins and ends, the fence, the track of the patrols, and the second fence. */
const [STRIP, FENCE, TRACK, SIGNAL] = [[0.035, 0.085], 0.032, [0.1, 0.122], 0.2] as const;
/** How high the two fences are, the length of a piece, and the size and the distance of the towers. */
const [HIGH, LOW, PIECE, TOWER, APART] = [0.034, 0.02, 0.14, 0.075, 1.7];
/** The roads that crossed it go through. */
const GAP = 0.07;
const COATS = { strip: "#8d6f50", track: "#c4bda9", fence: "#8b9290", post: "#d3cfc2" };

export class Fence {
  readonly group = new THREE.Group();

  constructor(session: Session, ground: Ground) {
    if (!quirksOf(session).fence) return;
    const at: number[] = [];
    const tint: number[] = [];
    const c = new THREE.Color();
    const towers: THREE.Matrix4[] = [];
    const { width, depth } = ground;
    type Spot = [x: number, y: number, z: number];
    const quad = (a: Spot, b: Spot, d: Spot, e: Spot, coat: string) => {
      c.set(coat);
      for (const p of [a, b, d, a, d, e]) {
        at.push(...p);
        tint.push(c.r, c.g, c.b);
      }
    };
    for (const { kind, points } of session.catalog.borders) {
      if (kind !== "frontier") continue;
      let since = APART * 0.6;
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
        const long = Math.hypot(bx - ax, bz - az);
        const n = Math.ceil(long / PIECE);
        if (!n) continue;
        // The line runs from the south to the north, and the East German side is on its right.
        const [nx, nz] = [-(bz - az) / long, (bx - ax) / long];
        for (let k = 0; k < n; k++) {
          const [s, t] = [k / n, (k + 1) / n];
          /** A point of the line, `off` inland and `up` above the ground. */
          const spot = (u: number, off: number, up: number): Spot => {
            const [x, z] = [ax + (bx - ax) * u + nx * off, az + (bz - az) * u + nz * off];
            return [x, ground.height(x, z) + up, z];
          };
          const [x, , z] = spot((s + t) / 2, 0.1, 0);
          if (x < 0.1 || z < 0.1 || x > width - 0.1 || z > depth - 0.1) continue;
          since += long / n;
          if (ground.height(x, z) < 0.014 || ground.land.wayOff(x, z) < GAP) continue;
          for (const [[from, to], coat] of [
            [STRIP, COATS.strip],
            [TRACK, COATS.track],
          ] as const)
            quad(spot(s, to, 0.004), spot(s, from, 0.004), spot(t, from, 0.004), spot(t, to, 0.004), coat);
          for (const [off, up] of [
            [FENCE, HIGH],
            [SIGNAL, LOW],
          ]) {
            quad(spot(s, off, 0), spot(t, off, 0), spot(t, off, up), spot(s, off, up), COATS.fence);
            quad(
              spot(s, off, 0),
              spot(s + 0.05 * (t - s), off, 0),
              spot(s + 0.05 * (t - s), off, up * 1.25),
              spot(s, off, up * 1.25),
              COATS.post,
            );
          }
          if (since < APART) continue;
          const [tx, ty, tz] = spot((s + t) / 2, 0.155, 0);
          if (ground.land.wayOff(tx, tz) < 0.08) continue;
          since = 0;
          towers.push(new THREE.Matrix4().makeScale(TOWER, TOWER * 1.5, TOWER).setPosition(tx, ty, tz));
        }
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    shape.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
    shape.computeVertexNormals();
    const paint = () =>
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    const lines = new THREE.Mesh(shape, paint());
    lines.receiveShadow = true;
    const posts = new THREE.InstancedMesh(watchtower(), paint(), towers.length);
    towers.forEach((m, i) => posts.setMatrixAt(i, m));
    posts.castShadow = true;
    this.group.add(lines, posts);
  }
}
