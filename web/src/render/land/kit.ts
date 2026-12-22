// Puts small shapes together from coloured pieces. The colour of each copy tints what is white.
import * as THREE from "three";

type Spot = [x: number, y: number, z: number];

export class Kit {
  private at: number[] = [];
  private lean: number[] = [];
  private tint: number[] = [];
  private c = new THREE.Color();

  /** One corner to the next, seen from the front. Without `lean` the face is flat. */
  face(a: Spot, b: Spot, c: Spot, colour: string, shade = [1, 1, 1], lean?: Spot[]) {
    const [u, v] = [new THREE.Vector3(...b), new THREE.Vector3(...c)];
    const o = new THREE.Vector3(...a);
    const n = u.sub(o).cross(v.sub(o)).normalize();
    this.c.set(colour);
    [a, b, c].forEach((p, i) => {
      this.at.push(...p);
      this.lean.push(...(lean?.[i] ?? [n.x, n.y, n.z]));
      this.tint.push(this.c.r * shade[i], this.c.g * shade[i], this.c.b * shade[i]);
    });
  }
  /** Any ready shape, moved into place. It gets darker towards the ground by `foot`. */
  put(g: THREE.BufferGeometry, colour: string, foot = 1, soft = false) {
    const flat = g.index ? g.toNonIndexed() : g;
    const p = flat.getAttribute("position");
    const n = flat.getAttribute("normal");
    flat.computeBoundingBox();
    const box = flat.boundingBox as THREE.Box3;
    const tall = box.max.y - box.min.y || 1;
    const spot = (i: number): Spot => [p.getX(i), p.getY(i), p.getZ(i)];
    for (let i = 0; i < p.count; i += 3) {
      const corners = [i, i + 1, i + 2];
      const [a, b, c] = corners.map(spot);
      const shade = corners.map((k) => foot + ((1 - foot) * (p.getY(k) - box.min.y)) / tall);
      this.face(
        a,
        b,
        c,
        colour,
        shade,
        soft ? corners.map((k) => [n.getX(k), n.getY(k), n.getZ(k)]) : undefined,
      );
    }
    return this;
  }
  box(size: Spot, at: Spot, colour = "#ffffff", turn = 0) {
    const g = new THREE.BoxGeometry(...size).rotateY(turn);
    return this.put(g.translate(at[0], at[1] + size[1] / 2, at[2]), colour);
  }
  drum(top: number, foot: number, tall: number, at: Spot, colour = "#ffffff", sides = 8) {
    const g = new THREE.CylinderGeometry(top, foot, tall, sides);
    return this.put(g.translate(at[0], at[1] + tall / 2, at[2]), colour, 1, sides > 6);
  }
  dome(r: number, at: Spot, colour = "#ffffff", sides = 9) {
    const g = new THREE.SphereGeometry(r, sides, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    return this.put(g.translate(...at), colour, 1, true);
  }
  done() {
    const g = new THREE.BufferGeometry();
    for (const [name, list] of [
      ["position", this.at],
      ["normal", this.lean],
      ["color", this.tint],
    ] as const)
      g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    return g;
  }
}
