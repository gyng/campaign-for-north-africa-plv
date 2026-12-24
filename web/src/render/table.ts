// The table the map lies on, and what the staff left there.
import * as THREE from "three";
import { play, press, stir } from "./models/fun.ts";
import { lunch, pasta } from "./models/lunch.ts";
import { drink, tumblerHit } from "./models/wine.ts";

const [BRASS, CHINA] = ["#b8893a", "#f0e8d6"];
const DOWN = -0.06;
/** The board game's map is some three metres long, and ours is 164 hexes: 55 to a metre. So a plate of 27 cm is 15
 * hexes wide, and a mug of 8.5 cm nearly 5. */
const [PLATE, MUG] = [1.95, 1.75];
/** How far the printed sheet goes on below the map. */
const MARGIN = 9;

export class Table {
  readonly group = new THREE.Group();
  /** What lies just below the map. */
  private front: THREE.Object3D[] = [];
  /** The food and the wine stand in one place, at one scale. */
  private meal?: THREE.Object3D;

  /** `bare` leaves the lunch away, beside a war for which a joke would be wrong. */
  constructor(width: number, depth: number, bare = false) {
    const [cx, cz] = [width / 2, depth / 2];
    const top = new THREE.Mesh(new THREE.PlaneGeometry(width + 160, depth + 140), this.wood());
    top.rotation.x = -Math.PI / 2;
    top.position.set(cx, DOWN, cz);
    top.receiveShadow = true;
    this.group.add(top);
    const before = this.group.children.length;
    this.pencil(width * 0.32, depth + 4.6, 0.12, "#a3271a");
    this.pencil(width * 0.36, depth + 5.6, -0.22, "#1f4e79");
    this.ruler(width * 0.62, depth + 5);
    this.front = this.group.children.slice(before);
    // The Italians have wine with it. The mug of tea is across the map, with the British.
    for (const part of bare ? [] : [lunch(), drink()]) {
      part.scale.setScalar(PLATE);
      // Beside a narrow map it would lie under the to-do list, so there it stands lower.
      part.position.set(-17, DOWN, depth * (width < depth ? 0.8 : 0.55));
      this.group.add(part);
      this.meal = part;
    }
    const cup = this.group.children.length;
    this.mug(0, 0);
    const mug = new THREE.Group().add(...this.group.children.slice(cup));
    mug.scale.setScalar(MUG);
    mug.position.set(width + 12, DOWN * (1 - MUG), depth * 0.4);
    this.group.add(mug);
    this.compass(width + 9, depth * 0.78);
  }
  /** What of the lunch a ray from the camera meets. With `playing` it squashes the pasta or stirs the wine. */
  touch(ray: THREE.Ray, playing: boolean): "pasta" | "wine" | null {
    if (!this.meal) return null;
    const { position, scale } = this.meal;
    const own = new THREE.Ray(ray.origin.clone().sub(position).divideScalar(scale.x), ray.direction);
    if (tumblerHit(own)) {
      if (playing) stir();
      return "wine";
    }
    const at = pasta(own);
    if (at && playing) press(at.x, at.z);
    return at ? "pasta" : null;
  }
  update(dt: number) {
    play(dt);
  }
  /** Moves things off the wide margin of the printed sheet, or back. */
  clear(paper: boolean) {
    const to = paper ? MARGIN : 0;
    for (const o of this.front) {
      o.position.z += to - (o.userData.moved ?? 0);
      o.userData.moved = to;
    }
  }
  private add(
    g: THREE.BufferGeometry,
    colour: string,
    x: number,
    y: number,
    z: number,
    rough = 0.6,
    metal = 0,
  ) {
    const m = new THREE.MeshStandardMaterial({ color: colour, roughness: rough, metalness: metal });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y + DOWN, z);
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }
  /** Planks, worked out in the shader. */
  private wood() {
    const m = new THREE.MeshStandardMaterial({ color: "#6b4426", roughness: 0.55 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 plank;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nplank = position.xy;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec2 plank;
          float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float board = floor(plank.y / 7.0);
          vec2 p = plank + vec2(board * 31.7, 0.0);
          float bend = n2(p * vec2(0.05, 0.3)) * 5.0;
          float ring = 0.5 + 0.5 * sin((p.y + bend) * 5.0);
          float fibre = n2(p * vec2(0.8, 16.0));
          float seam = smoothstep(0.0, 0.09, abs(fract(plank.y / 7.0) - 0.0) * 7.0);
          diffuseColor.rgb *= (0.62 + 0.24 * ring + 0.3 * fibre) * (0.85 + 0.3 * h2(vec2(board, 3.0))) * (0.35 + 0.65 * seam);`,
        );
    };
    return m;
  }
  private pencil(x: number, z: number, turn: number, colour: string) {
    const g = new THREE.CylinderGeometry(0.2, 0.2, 8, 6).rotateZ(Math.PI / 2);
    const tip = new THREE.CylinderGeometry(0.03, 0.2, 0.9, 6).rotateZ(-Math.PI / 2);
    this.add(g, colour, x, 0.2, z, 0.4).rotation.y = turn;
    const [dx, dz] = [Math.cos(turn) * 4.45, -Math.sin(turn) * 4.45];
    this.add(tip, "#e3c08c", x + dx, 0.2, z + dz).rotation.y = turn;
  }
  private ruler(x: number, z: number) {
    this.add(new THREE.BoxGeometry(17, 0.14, 1.5), "#d9b25f", x, 0.07, z, 0.45).rotation.y = 0.05;
    for (let i = 0; i <= 32; i++) {
      const long = i % 4 ? 0.3 : 0.6;
      const mark = new THREE.BoxGeometry(0.05, 0.02, long).translate(i * 0.5 - 8, 0, -0.75 + long / 2);
      this.add(mark, "#2a2016", x, 0.15, z).rotation.y = 0.05;
    }
  }
  private mug(x: number, z: number) {
    const side = [
      [1.25, 0],
      [1.35, 0.1],
      [1.35, 2.4],
      [1.22, 2.4],
      [1.2, 0.3],
      [0.01, 0.3],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    this.add(new THREE.LatheGeometry(side, 36), "#e9e3d2", x, 0, z, 0.3);
    this.add(new THREE.CylinderGeometry(1.2, 1.2, 0.02, 32), "#3a1e0e", x, 2, z, 0.15);
    this.add(
      new THREE.TorusGeometry(0.75, 0.17, 8, 20, Math.PI),
      "#e9e3d2",
      x + 1.3,
      1.25,
      z,
      0.3,
    ).rotation.z = -Math.PI / 2;
  }
  private compass(x: number, z: number) {
    this.add(new THREE.CylinderGeometry(1.7, 1.8, 0.5, 40), BRASS, x, 0.25, z, 0.3, 0.8);
    this.add(new THREE.CylinderGeometry(1.45, 1.45, 0.02, 40), CHINA, x, 0.51, z, 0.5);
    this.add(new THREE.ConeGeometry(0.14, 1.2, 4).rotateX(-Math.PI / 2), "#b3271a", x, 0.56, z - 0.6);
    this.add(new THREE.ConeGeometry(0.14, 1.2, 4).rotateX(Math.PI / 2), "#2a2723", x, 0.56, z + 0.6);
  }
}
