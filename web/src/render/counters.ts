// Wooden counters on the map, one for each unit. They make room for each other and slide back when they can.
import * as THREE from "three";
import type { Unit } from "../sim/session.ts";
import type { Desk } from "../ui/desk.ts";
import { faceOf } from "../ui/faces.ts";
import type { Shown } from "./army.ts";
import { type Face, PIXELS, draw, wood } from "./face.ts";
import type { Ground } from "./ground.ts";
import type { Strokes } from "./strokes.ts";

/** How thick a block is, by the marks for its size: a division is a bigger piece than a battalion. */
const THICK: Record<string, number> = { XX: 0.24, X: 0.17, III: 0.17 };
const THIN = 0.12;

/** A block with round corners and a chamfer, one unit wide and high, standing on its base. */
function block() {
  const [half, round, cut] = [0.5, 0.075, 0.022];
  const [r, e] = [round, half - cut];
  const s = new THREE.Shape();
  s.moveTo(-e + r, -e)
    .lineTo(e - r, -e)
    .quadraticCurveTo(e, -e, e, -e + r)
    .lineTo(e, e - r);
  s.quadraticCurveTo(e, e, e - r, e)
    .lineTo(-e + r, e)
    .quadraticCurveTo(-e, e, -e, e - r);
  s.lineTo(-e, -e + r).quadraticCurveTo(-e, -e, -e + r, -e);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.8,
    bevelThickness: 0.1,
    bevelSize: cut,
    bevelSegments: 2,
    curveSegments: 5,
  });
  g.translate(0, 0, 0.1).rotateX(-Math.PI / 2);
  const [at, uv] = [g.getAttribute("position"), g.getAttribute("uv")];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / (2 * e) + 0.5, 0.5 - at.getZ(i) / (2 * e));
  return g;
}
/** Of the camera's distance, so a counter is about as big on screen at any zoom. */
const SIZE = 0.031;
const [LEAST, MOST] = [0.5, 2.6];
/** Closer than this the miniatures show, and counters stand behind them. */
const NEAR = 34;

/** Palms and roofs never cover a counter. */
const FRONT = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -60000 };

export type Placed = {
  x: number;
  z: number;
  /** Pushed this far from where it belongs. */
  dx: number;
  dz: number;
  lift: number;
  thick: number;
  key: string;
  mesh: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshStandardMaterial[]>;
  pen: CanvasRenderingContext2D;
  paper: THREE.CanvasTexture;
};

export class Counters {
  readonly group = new THREE.Group();
  readonly placed = new Map<number, Placed>();
  size = 1;
  private desk: Desk;
  private ground: Ground;
  private block = block();
  private woods = new Map<string, THREE.MeshStandardMaterial>();
  private fonts = 0;

  constructor(desk: Desk, ground: Ground) {
    [this.desk, this.ground] = [desk, ground];
    void document.fonts.load("700 50px Geist").then(() => this.fonts++);
  }
  private wood(nation: Face["nation"]) {
    let made = this.woods.get(nation);
    if (!made) {
      made = new THREE.MeshStandardMaterial({
        color: wood(nation),
        roughness: 0.42,
        transparent: true,
        ...FRONT,
      });
      this.woods.set(nation, made);
    }
    return made;
  }
  private make(): Placed {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = PIXELS;
    const paper = new THREE.CanvasTexture(canvas);
    paper.colorSpace = THREE.SRGBColorSpace;
    paper.anisotropy = 8;
    // Transparent only so that they are drawn after the lines on the map.
    const top = new THREE.MeshStandardMaterial({
      map: paper,
      emissive: "#ffffff",
      emissiveMap: paper,
      emissiveIntensity: 0.24,
      roughness: 0.75,
      transparent: true,
      ...FRONT,
    });
    const mesh = new THREE.Mesh(this.block, [top, this.wood("german")]);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.renderOrder = 9;
    this.group.add(mesh);
    const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
    return { x: 0, z: 0, dx: 0, dz: 0, lift: 0, thick: THIN, key: "", mesh, pen, paper };
  }
  private print(p: Placed, face: Face) {
    const key = `${Object.values(face).join()}${this.fonts}`;
    if (key === p.key) return;
    p.key = key;
    draw(p.pen, face);
    p.mesh.material[1] = this.wood(face.nation);
    p.thick = THICK[face.size] ?? THIN;
    p.paper.needsUpdate = true;
  }

  update(dt: number, far: number, units: Map<number, Shown>) {
    const { session, menu, picked } = this.desk;
    this.size = THREE.MathUtils.clamp(far * SIZE, LEAST, MOST);
    const { size, placed } = this;
    const back = 0.68 * THREE.MathUtils.smoothstep(NEAR - far, 0, 8);
    const list: { u: Unit; p: Placed; hx: number; hz: number }[] = [];
    for (const u of session.units.values()) {
      const at = units.get(u.id);
      if (!at) continue;
      let p = placed.get(u.id);
      if (!p) placed.set(u.id, (p = this.make()));
      const [hx, hz] = [at.x, at.z - back];
      // The push fades, so counters come home when there is room again.
      const k = Math.exp(-dt * 2.5);
      p.dx *= k;
      p.dz *= k;
      [p.x, p.z] = [hx + p.dx, hz + p.dz];
      list.push({ u, p, hx, hz });
      const face = faceOf(this.desk, u);
      // On the map the sign above says that it is fighting.
      if (!face.alarm && this.desk.settings.info) face.mark = "";
      this.print(p, face);
    }
    this.spread(list.map((l) => l.p));
    for (const { u, p, hx, hz } of list) {
      [p.dx, p.dz] = [p.x - hx, p.z - hz];
      const on = picked.includes(u.id) && !menu;
      const moving = (units.get(u.id)?.pace ?? 0) > 0.02;
      p.lift += ((on ? 0.2 : moving ? 0.07 : 0) * size - p.lift) * (1 - Math.exp(-dt * 12));
      const r = size * 0.4;
      const under = [-r, r].flatMap((a) => [-r, r].map((b) => this.ground.height(p.x + a, p.z + b)));
      const y = Math.max(0, ...under, this.ground.height(p.x, p.z));
      p.mesh.position.set(p.x, y + p.lift + 0.01, p.z);
      p.mesh.scale.set(size, size * p.thick, size);
      // Nobody lays a counter down quite straight.
      p.mesh.rotation.y = (((u.id * 37) % 11) - 5) * 0.012;
    }
    for (const [id, p] of placed) {
      if (units.has(id) && session.units.has(id)) continue;
      this.group.remove(p.mesh);
      p.mesh.material[0].dispose();
      p.paper.dispose();
      placed.delete(id);
    }
  }
  /** Pushes overlapping counters apart along whichever way is shorter. */
  private spread(list: Placed[]) {
    const room = this.size * 1.06;
    // The line above each counter needs its own room.
    const deep = room + (this.desk.settings.info ? this.size * 0.36 : 0);
    for (let turn = 0; turn < 6; turn++)
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const [a, b] = [list[i], list[j]];
          const [dx, dz] = [b.x - a.x, b.z - a.z];
          const [ox, oz] = [room - Math.abs(dx), deep - Math.abs(dz)];
          if (ox <= 0 || oz <= 0) continue;
          if (ox < oz) {
            const by = (dx < 0 ? -ox : ox) / 2;
            a.x -= by;
            b.x += by;
          } else {
            const by = (dz < 0 ? -oz : oz) / 2;
            a.z -= by;
            b.z += by;
          }
        }
  }
  /** A thin line from a counter that had to move to where its unit really is. */
  leaders(strokes: Strokes, units: Map<number, Shown>) {
    if (!this.group.visible) return;
    for (const [id, p] of this.placed) {
      const at = units.get(id);
      if (!at || Math.hypot(p.x - at.x, p.z - at.z) < this.size * 0.62) continue;
      const w = this.size;
      strokes.line(
        [
          [p.x, p.z],
          [at.x, at.z],
        ],
        0.045 * w,
        "#1d1a14",
        0.7,
      );
      strokes.ring(at.x, at.z, 0, 0.09 * w, "#1d1a14", 0.8);
    }
  }
  /** The counter under a point on the table, or -1. */
  at(x: number, z: number) {
    if (!this.group.visible) return -1;
    let best = -1;
    let least = this.size * 0.55;
    for (const [id, p] of this.placed) {
      const d = Math.max(Math.abs(p.x - x), Math.abs(p.z - z));
      if (d < least) [least, best] = [d, id];
    }
    return best;
  }
}
