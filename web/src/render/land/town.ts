// Lays out the towns: streets of houses along the road, a mosque, a harbour, a fort or a well, and defences.
import * as THREE from "three";
import { TOWN } from "../../data/look.ts";
import type { TownKind } from "../../sim/core.ts";
import type { Ground } from "../ground.ts";
import { dice } from "../noise.ts";
import { townReach } from "./bake.ts";
import type { Building } from "./buildings.ts";
import type { Point } from "./frame.ts";
import type { Copy } from "./stand.ts";

/** Houses for each size of town. */
const HOUSES = [4, 8, 20, 44, 90];
/** The ground plan: how far one house is from the next, along the street and across it. */
const LOT = [0.135, 0.125];
const HOUSE = 0.088;
/** How far out the defences of a fortress run, in hexes. */
const RING = [0, 0.75, 1, 1.45];
const WIRE = 0.1;
const DRY = 0.014;

export type Laid = Map<Building, Copy[]>;

export class Planner {
  readonly laid: Laid = new Map();
  private ground: Ground;
  private white = new THREE.Color("#ffffff");

  constructor(ground: Ground) {
    this.ground = ground;
  }
  private dry(x: number, z: number) {
    return this.ground.height(x, z) > DRY;
  }
  private put(
    what: Building,
    x: number,
    z: number,
    turn: number,
    size: number,
    colour = this.white,
    y?: number,
  ) {
    const list = this.laid.get(what) ?? [];
    this.laid.set(what, list);
    list.push({ x, y: y ?? this.ground.height(x, z), z, turn, size, colour });
  }

  /** Builds one town, and gives back where its ships lie. */
  town(t: TownKind, x: number, z: number, seed: number): Point | null {
    const roll = dice(seed * 977 + 5);
    const { land } = this.ground;
    // Streets follow the road.
    let street = 0.3 + roll();
    let least = 9;
    for (let a = 0; a < 24; a++) {
      const turn = (a / 24) * Math.PI;
      const off = land.wayOff(x + Math.cos(turn) * 0.45, z + Math.sin(turn) * 0.45);
      if (off < least) [least, street] = [off, turn];
    }
    const [cos, sin] = [Math.cos(street), Math.sin(street)];
    const reach = townReach(t.size) * 1.25;
    const bay = t.port > 0 ? this.findBay(x, z) : null;
    const walled = t.name.startsWith("Fort");
    const watered = t.name.startsWith("Bir") || t.oasis;
    const taken: Point[] = [];
    if (walled) this.put("fort", ...this.beside(x, z, 0.17, taken), -street, 0.13);
    if (watered) this.put("well", ...this.beside(x, z, 0.1, taken), roll() * 6, 0.11);
    if (t.size > 1 || t.oasis) this.put("mosque", ...this.beside(x, z, 0.13, taken), -street, 0.1);

    const lots: { x: number; z: number; far: number }[] = [];
    const n = Math.ceil(reach / LOT[1]);
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        // A wider gap at every third house is a street.
        const u = (i + Math.floor(i / 3) * 0.35 + (roll() - 0.5) * 0.25) * LOT[0];
        const v = (j + Math.floor(j / 2) * 0.35 + (roll() - 0.5) * 0.2) * LOT[1];
        const [px, pz] = [x + cos * u - sin * v, z + sin * u + cos * v];
        const far = Math.hypot(u, v) * (0.8 + roll() * 0.5);
        if (far > reach || land.wayOff(px, pz) < 0.085) continue;
        if (!this.dry(px, pz) || !this.dry(px + 0.06, pz - 0.06) || !this.dry(px - 0.06, pz - 0.06)) continue;
        if (taken.some(([ax, az]) => Math.hypot(ax - px, az - pz) < 0.17)) continue;
        lots.push({ x: px, z: pz, far });
      }
    lots.sort((a, b) => a.far - b.far);
    for (const [i, lot] of lots.slice(0, HOUSES[Math.min(t.size, 4)]).entries()) {
      const inner = i < HOUSES[Math.min(t.size, 4)] * 0.4 && t.size > 1;
      const dicey = roll();
      const what: Building = inner
        ? dicey < 0.5
          ? "tall"
          : dicey < 0.72
            ? "court"
            : dicey < 0.85
              ? "store"
              : "small"
        : dicey < 0.68
          ? "small"
          : dicey < 0.86
            ? "court"
            : "tall";
      const turn = -street + Math.floor(roll() * 4) * (Math.PI / 2) + (roll() - 0.5) * 0.12;
      const wall = new THREE.Color(TOWN.walls[Math.floor(roll() * TOWN.walls.length)]);
      this.put(
        what,
        lot.x,
        lot.z,
        turn,
        HOUSE * (0.85 + roll() * 0.35) * (what === "court" ? 0.85 : 1),
        wall,
      );
    }
    if (bay) this.harbour(t, x, z, bay, roll);
    if (t.fort > 0 && t.port > 0 && t.size < 4) this.defences(x, z, RING[Math.min(t.fort, 3)], roll);
    return bay;
  }

  /** A free spot near the middle, off the road. */
  private beside(x: number, z: number, room: number, taken: Point[]): Point {
    let best: Point = [x, z];
    let score = -9;
    for (let k = 0; k < 60; k++) {
      const [a, r] = [k * 2.4, 0.08 + k * 0.005];
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      const free = Math.min(1, ...taken.map(([ax, az]) => Math.hypot(ax - px, az - pz) / 0.3));
      const s =
        Math.min(this.ground.land.wayOff(px, pz) / room, 1.2) + free + (this.dry(px, pz) ? 0 : -5) - r;
      if (s > score) [best, score] = [[px, pz], s];
    }
    taken.push(best);
    return best;
  }

  /** The nearest open water. */
  private findBay(x: number, z: number): Point | null {
    for (let r = 0.4; r < 3; r += 0.1)
      for (let a = 0; a < 32; a++) {
        const [cos, sin] = [Math.cos(a / 5.09), Math.sin(a / 5.09)];
        const [px, pz] = [x + cos * r, z + sin * r];
        if (!this.dry(px, pz) && !this.dry(px + cos * 0.35, pz + sin * 0.35)) return [px, pz];
      }
    return null;
  }

  /** Moles that reach out and bend round the ships, a light at the end of each, and cranes on the quay. */
  private harbour(t: TownKind, x: number, z: number, bay: Point, roll: () => number) {
    const long = Math.hypot(bay[0] - x, bay[1] - z) || 1;
    const [dx, dz] = [(bay[0] - x) / long, (bay[1] - z) / long];
    const arms = t.size > 2 ? [-1, 1] : [1];
    for (const side of arms) {
      const wide = (0.3 + t.size * 0.05) * side;
      // From the land outwards until there is water.
      let [px, pz] = [x + dz * -wide, z + dx * wide];
      for (let k = 0; k < 40 && this.dry(px, pz); k++) [px, pz] = [px + dx * 0.05, pz + dz * 0.05];
      [px, pz] = [px - dx * 0.08, pz - dz * 0.08];
      let turn = Math.atan2(dz, dx);
      const steps = 6 + t.size;
      for (let k = 0; k < steps; k++) {
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        [px, pz] = [px + cos * 0.045, pz + sin * 0.045];
        this.put("mole", px, pz, -turn, 0.09, undefined, 0.012);
        [px, pz] = [px + cos * 0.045, pz + sin * 0.045];
        if (k > 2) turn -= 0.3 * side;
      }
      this.put("light", px, pz, 0, 0.085, undefined, 0.012);
    }
    for (let k = 0; k < Math.min(1 + t.levels / 2, 4); k++) {
      const off = (k - Math.min(t.levels / 4, 1.5)) * 0.13;
      let [px, pz] = [x + dx * 0.05 - dz * off, z + dz * 0.05 + dx * off];
      for (let i = 0; i < 40 && this.dry(px + dx * 0.05, pz + dz * 0.05); i++)
        [px, pz] = [px + dx * 0.04, pz + dz * 0.04];
      if (this.dry(px, pz)) this.put("crane", px, pz, -Math.atan2(dz, dx) + (roll() - 0.5) * 0.5, 0.1);
    }
  }

  /** Wire from shore to shore with strongpoints behind it. The roads go through. */
  private defences(x: number, z: number, ring: number, roll: () => number) {
    const n = Math.round((ring * Math.PI * 2) / WIRE);
    const spot = (i: number): Point => {
      const a = (i / n) * Math.PI * 2;
      const r = ring * (1 + 0.07 * Math.sin(a * 5 + x) + 0.04 * Math.sin(a * 11));
      return [x + Math.cos(a) * r, z + Math.sin(a) * r];
    };
    for (let i = 0; i < n; i++) {
      const [a, b] = [spot(i), spot(i + 1)];
      const [px, pz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!this.dry(...a) || !this.dry(...b)) continue;
      if (this.ground.land.wayOff(px, pz) > 0.09)
        this.put("wire", px, pz, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]));
      if (i % 6 !== 2) continue;
      const [qx, qz] = [px + (x - px) * 0.08, pz + (z - pz) * 0.08];
      if (this.dry(qx, qz) && this.ground.land.wayOff(qx, qz) > 0.12)
        this.put("post", qx, qz, Math.atan2(-(pz - z), px - x) + roll() - 0.5, 0.085);
    }
  }
}
