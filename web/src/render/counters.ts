// Wooden counters on the map, one for each unit. They make room for each other and slide back when they can.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Unit } from "../sim/session.ts";
import type { Desk } from "../ui/desk.ts";
import { faceOf, shipFace } from "../ui/faces.ts";
import type { Shown } from "./army.ts";
import { type Face, PIXELS, draw, wood } from "./face.ts";
import type { Ground } from "./ground.ts";
import type { Fx } from "./fx.ts";
import { Spring, calm } from "./spring.ts";
import type { Strokes } from "./strokes.ts";

/** Squadrons stand on the same table as units. Their numbers begin here. */
const SHIPS_FROM = 1e6;
export const shipsId = (squadron: number) => SHIPS_FROM + squadron;
/** The squadron of a counter, or below zero when it is a unit's. */
export const shipsAt = (id: number) => id - SHIPS_FROM;

/** How thick a block is, by the marks for its size: a division is a bigger piece than a battalion. */
const THICK: Record<string, number> = { XXXX: 0.24, XXX: 0.24, XX: 0.24, X: 0.17, III: 0.17 };
const THIN = 0.12;
/** How high a row of sandbags is. */
const WALL = 0.16;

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
/** Rows of sandbags round a block, for a unit that has dug in. They stand a little off the block. */
function bags(rows: number) {
  const [n, off, tall] = [5, 0.575, 0.62];
  const all: THREE.BufferGeometry[] = [];
  for (let row = 0; row < rows; row++)
    for (let k = 0; k < 4 * n; k++) {
      const [side, i] = [Math.floor(k / n), k % n];
      // Each row lies over the joints of the one below, as bricks do.
      const along = ((i + (row ? 0.95 : 0.45)) / n - 0.5) * 2 * off;
      const bag = new THREE.SphereGeometry(0.5, 7, 5).scale((2.2 * off) / n, tall * 1.25, 0.15);
      bag.translate(along, tall * (0.42 + row * 0.8), off - row * 0.02).rotateY((side * Math.PI) / 2);
      all.push(bag);
    }
  return mergeGeometries(all);
}
/** Of the camera's distance, so a counter is about as big on screen at any zoom. */
const SIZE = 0.031;
const [LEAST, MOST] = [0.5, 2.6];
/** Closer than this the miniatures show, and counters stand behind them. */
const NEAR = 34;

/** Palms and roofs never cover a counter. */
const FRONT = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -60000 };

/** What a counter stands for: a unit or a squadron. */
type Piece = Pick<Unit, "id" | "strength" | "dug">;
export type Placed = {
  x: number;
  z: number;
  /** Pushed this far from where it belongs. */
  dx: number;
  dz: number;
  lift: number;
  thick: number;
  key: string;
  /** Bounces: how big it is, and how it leans. */
  pop: Spring;
  tilt: Spring;
  /** Height above the table while it is being put down, and seconds until somebody does. */
  high: number;
  fall: number;
  wait: number;
  on: boolean;
  strength: number;
  flash: number;
  /** It belongs on the water. */
  afloat: boolean;
  /** The sandbags round it, and how far they are up. */
  wall: { mesh: THREE.Mesh; up: number } | null;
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
  private bags = [1, 2].map(bags);
  private cloth = new THREE.MeshStandardMaterial({
    color: "#b39a68",
    roughness: 1,
    flatShading: true,
    transparent: true,
    ...FRONT,
  });
  private woods = new Map<string, THREE.MeshStandardMaterial>();
  private fonts = 0;
  private fx: Fx;
  /** Counters of lost units, on their way off the table. */
  private gone: { p: Placed; age: number }[] = [];
  private pinged = 0;
  private war = -1;

  constructor(desk: Desk, ground: Ground, fx: Fx) {
    [this.desk, this.ground, this.fx] = [desk, ground, fx];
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
    const bounces = { pop: new Spring(), tilt: new Spring(150, 9), high: 0, fall: 0, wait: 0, flash: 0 };
    const place = { x: 0, z: 0, dx: 0, dz: 0, lift: 0, thick: THIN };
    return {
      ...place,
      ...bounces,
      on: false,
      strength: -1,
      wall: null,
      afloat: false,
      key: "",
      mesh,
      pen,
      paper,
    };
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
    const { session, menu, picked, look } = this.desk;
    this.size = THREE.MathUtils.clamp(far * SIZE, LEAST, MOST);
    const { size, placed } = this;
    const back = 0.68 * THREE.MathUtils.smoothstep(NEAR - far, 0, 8);
    const ping = this.desk.pings.at(-1);
    const sent = ping && ping.id > this.pinged ? ping.units : [];
    this.pinged = ping?.id ?? this.pinged;
    if (this.war !== this.desk.wars) this.sweep();
    const list: { u: Piece; p: Placed; hx: number; hz: number; pace: number }[] = [];
    const pieces: [Piece, { x: number; z: number; pace: number }, () => Face][] = [];
    for (const u of session.units.values()) {
      const at = units.get(u.id);
      if (at) pieces.push([u, at, () => faceOf(this.desk, u)]);
    }
    for (const s of session.squadrons.values())
      pieces.push([
        { id: shipsId(s.id), strength: s.hull, dug: 0 },
        { x: s.x, z: s.z, pace: s.next >= 0 ? 1 : 0 },
        () => shipFace(this.desk, s),
      ]);
    for (const [u, at, look] of pieces) {
      let p = placed.get(u.id);
      if (!p) {
        placed.set(u.id, (p = this.make()));
        // Somebody puts it on the table. At the start of a war that goes from left to right.
        if (!calm.matches)
          [p.high, p.wait] = [1.8, this.war < 0 ? 0 : (at.x % 40) * 0.012 + Math.random() * 0.15];
      }
      const [hx, hz] = [at.x, at.z - back];
      // The push fades, so counters come home when there is room again.
      const k = Math.exp(-dt * 2.5);
      p.dx *= k;
      p.dz *= k;
      [p.x, p.z] = [hx + p.dx, hz + p.dz];
      list.push({ u, p, hx, hz, pace: at.pace });
      p.afloat = shipsAt(u.id) >= 0;
      const face = look();
      // On the map the sign above says that it is fighting.
      if (!face.alarm && this.desk.settings.info) face.mark = "";
      this.print(p, face);
    }
    this.spread(list.map((l) => l.p));
    for (const { u, p, hx, hz, pace } of list) {
      [p.dx, p.dz] = [p.x - hx, p.z - hz];
      const inHand = look?.what === "ships" && shipsId(look.id) === u.id;
      const on = (picked.includes(u.id) || inHand) && !menu;
      const moving = pace > 0.02;
      this.bounce(p, u, dt, on, sent.includes(u.id));
      p.lift += ((on ? 0.2 : moving ? 0.07 : 0) * size - p.lift) * (1 - Math.exp(-dt * 12));
      const r = size * 0.4;
      const under = [-r, r].flatMap((a) => [-r, r].map((b) => this.ground.height(p.x + a, p.z + b)));
      const y = Math.max(0, ...under, this.ground.height(p.x, p.z));
      p.mesh.position.set(p.x, y + p.lift + p.high * size + 0.01, p.z);
      // High up, a low sun would throw its shadow far from where it lands.
      p.mesh.castShadow = p.high < 0.3;
      const wide = size * (1 + p.pop.at);
      p.mesh.scale.set(wide, size * p.thick * (1 - p.pop.at * 0.8), wide);
      p.mesh.rotation.z = p.tilt.at;
      this.dig(p, u.dug, dt);
      // Nobody lays a counter down quite straight.
      p.mesh.rotation.y = (((u.id * 37) % 11) - 5) * 0.012;
    }
    for (const [id, p] of placed) {
      if ((units.has(id) && session.units.has(id)) || session.squadrons.has(shipsAt(id))) continue;
      placed.delete(id);
      // One that only went out of sight is taken away quietly.
      if (session.graves.some((g) => g.id === id) && !calm.matches) this.gone.push({ p, age: 0 });
      else this.drop(p);
    }
    for (const g of this.gone) {
      g.age += dt;
      const { mesh } = g.p;
      // Knocked over, and off the table.
      mesh.rotation.x = Math.min(g.age * 5, 2.4);
      mesh.position.y += (1.6 - g.age * 5) * dt * size;
      mesh.position.z += dt * size * 0.8;
      mesh.scale.multiplyScalar(Math.exp(-dt * Math.max(g.age - 0.35, 0) * 9));
      if (g.age > 1.3) this.drop(g.p);
    }
    this.gone = this.gone.filter((g) => g.age <= 1.3);
    this.war = this.desk.wars;
  }
  /** Puts sandbags round a unit that has dug in, in two rows if it had time, and takes them away when it leaves. */
  private dig(p: Placed, dug: number, dt: number) {
    if (!dug && !p.wall) return;
    if (!p.wall) {
      const mesh = new THREE.Mesh(this.bags[0], this.cloth);
      mesh.renderOrder = 9;
      p.wall = { mesh, up: calm.matches ? 1 : 0 };
      p.mesh.add(mesh);
    }
    const { wall } = p;
    if (dug) wall.mesh.geometry = this.bags[dug > 1 ? 1 : 0];
    wall.up += ((dug ? 1 : 0) - wall.up) * (1 - Math.exp(-dt * 6));
    wall.mesh.visible = wall.up > 0.03;
    // As high on a thin block as on a thick one.
    wall.mesh.scale.set(1, (Math.max(wall.up, 0.01) * WALL) / p.thick, 1);
  }
  private drop(p: Placed) {
    this.group.remove(p.mesh);
    p.mesh.material[0].dispose();
    p.paper.dispose();
  }
  /** Lays them out for a look from elsewhere. What it gives back puts each where it was, for the next `update`. */
  pose(far: number, units: Map<number, Shown>) {
    const were = [...this.placed.values()].map((p) => [p, p.dx, p.dz] as const);
    for (const [p] of were) p.dx = p.dz = 0;
    this.update(0, far, units);
    return () => {
      for (const [p, dx, dz] of were) [p.dx, p.dz] = [dx, dz];
    };
  }
  /** A new war starts with an empty table. */
  private sweep() {
    for (const p of [...this.placed.values(), ...this.gone.map((g) => g.p)]) this.drop(p);
    this.placed.clear();
    this.gone.length = 0;
  }
  /** What the hand and the enemy do to a counter: put down, picked, sent off, hit. */
  private bounce(p: Placed, u: Piece, dt: number, on: boolean, sent: boolean) {
    const { fx, size } = this;
    if (p.high > 0 && (p.wait -= dt) < 0) {
      p.fall += dt * 26;
      p.high -= p.fall * dt;
      if (p.high <= 0) {
        [p.high, p.fall] = [0, 0];
        p.pop.kick(2.4);
        const y = this.ground.height(p.x, p.z) + 0.03;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const v = size * 0.8;
          fx.add("trail", p.x, y, p.z, size * 2, [Math.cos(a) * v, Math.sin(a) * v]);
        }
      }
    }
    const lost = p.strength - u.strength;
    if (!calm.matches) {
      if (on && !p.on) p.pop.kick(2.2);
      if (sent) p.pop.kick(3);
      if (p.strength >= 0 && lost > 0.004) p.tilt.kick((u.id % 2 ? 1 : -1) * Math.min(1.4 + lost * 22, 4));
    }
    if (p.strength >= 0 && lost > 0.004) p.flash = 1;
    [p.on, p.strength] = [on, u.strength];
    p.pop.update(dt);
    p.tilt.update(dt);
    p.flash *= Math.exp(-dt * 7);
    p.mesh.material[0].emissiveIntensity = 0.24 + p.flash * 0.9;
  }
  private atSea(x: number, z: number) {
    const { grid, terrain } = this.desk.session.territory;
    return !terrain[grid.at(x, z)];
  }
  /** Pushes two counters apart, half the way each. If that puts one in the sea, or a ship ashore, the other makes all the room. */
  private part(a: Placed, b: Placed, way: "x" | "z", by: number) {
    const wet = (p: Placed, d: number) =>
      (way === "x" ? this.atSea(p.x + d, p.z) : this.atSea(p.x, p.z + d)) !== p.afloat;
    const [first, second] = [wet(a, -by), wet(b, by)];
    const share = first === second ? 0.5 : first ? 0 : 1;
    a[way] -= by * 2 * share;
    b[way] += by * 2 * (1 - share);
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
            this.part(a, b, "x", (dx < 0 ? -ox : ox) / 2);
          } else {
            this.part(a, b, "z", (dz < 0 ? -oz : oz) / 2);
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
  /** Whether another stands so close that words above this one would cover it. */
  crowded(id: number) {
    const own = this.placed.get(id);
    if (!own) return false;
    for (const p of this.placed.values())
      if (p !== own && Math.abs(p.x - own.x) < this.size * 2 && Math.abs(p.z - own.z) < this.size * 0.9)
        return true;
    return false;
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
