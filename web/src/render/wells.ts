// The oil wells of Kuwait that Iraqi engineers blew up in February 1991, and the wall of sand along the border. More than
// 600 wells burned, and the last was put out in November. A fire here stands for about twenty. The oil tanks of Singapore burn too.
import * as THREE from "three";
import type { Noise } from "../data/sound.ts";
import type { Session } from "../sim/session.ts";
import { type Fire, Flames } from "./flames.ts";
import type { Ground } from "./ground.ts";
import { TANK_FIRE, lake, rig, stump, wellhead } from "./land/oil.ts";
import { TANKS_FIRE } from "./land/singapore.ts";
import type { Built, Marks } from "./land/town.ts";
import { magnify } from "./magnify.ts";
import { dice } from "./noise.ts";

/** Fires by the oil field that they stand in: how many, and how far out in hexes. */
const FIELDS: Partial<Record<string, Record<string, [count: number, wide: number]>>> = {
  gulf: { burgan: [17, 1.9], gudair: [4, 1.0], manaqish: [3, 0.7], rawdatayn: [6, 1.3], wafra: [3, 0.9] },
};
/**
 * The day of the war from which the tanks of a farm burn, by the name of the landmark. Those at Kranji and Normanton and on Bukum were
 * set on fire by the defenders. The day for the naval base is a guess.
 */
const FARMS: Record<string, number> = {
  "Admiralty oil tanks": 1.4,
  "Kranji oil tanks": 2.2,
  "Pulau Bukum": 5.5,
  "Normanton oil tanks": 5.6,
};
/** Fields whose wells still stand, and how many of them are shown beside those that burn. */
const WHOLE: Record<string, [count: number, wide: number]> = {
  burgan: [9, 2.0],
  gudair: [3, 1.1],
  rawdatayn: [4, 1.4],
  wafra: [3, 1.0],
  rumaila: [12, 1.7],
  zubayr: [4, 1.0],
};
/** Most were lit from the 22nd to the 24th. This share burns when the war begins, and all of them after a day and a half. */
const [LIT, ALL] = [0.6, 1.5];
/** How high a flame stands, in hexes, and how big a well and a rig are beside it. */
const [HIGH_FLAME, WELL, RIG] = [0.46, 0.056, 0.064];
/** The wall of sand: half its foot, how high, and how long a piece of it is, in hexes. */
const [FOOT, HIGH, PIECE] = [0.055, 0.03, 0.16];
/** Roads and tracks go through it. */
const GAP = 0.09;
type Site = [x: number, z: number];

export class Wells {
  readonly group = new THREE.Group();
  private flames: Flames | null = null;
  private count = 0;
  /** The fires, those that burn first come first, and how many burn now. */
  private fires: Noise[] = [];
  private lit = 0;
  get noises() {
    return this.fires.slice(0, this.lit);
  }
  /** The day on which each fire of a tank farm starts, the first one first. */
  private from: number[] = [];

  constructor(session: Session, ground: Ground, built: Built[], marks: Marks) {
    this.farms(built, marks);
    const fields = FIELDS[session.theatre.key];
    if (!fields) return;
    const roll = dice(1991);
    const taken: Site[] = [];
    const place = (field: string, count: number, wide: number, apart: number) => {
      const home = session.towns[session.catalog.towns.findIndex((t) => t.key === field)];
      const kept: Site[] = [];
      for (let k = 0; home && k < 240 && kept.length < count; k++) {
        const [a, r] = [roll() * Math.PI * 2, 0.62 + Math.sqrt(roll()) * (wide - 0.2)];
        const [x, z] = [home.x + Math.cos(a) * r, home.z + Math.sin(a) * r * 1.2];
        const free = ground.height(x, z) > 0.014 && ground.land.wayOff(x, z) > 0.12;
        // Not on a runway, nor in a town.
        const near = session.towns.some((t) => Math.hypot(t.x - x, t.z - z) < 0.62);
        if (!free || near || taken.some(([u, v]) => Math.hypot(u - x, v - z) < apart)) continue;
        kept.push([x, z]);
        taken.push([x, z]);
      }
      return kept;
    };
    const burning = Object.entries(fields).flatMap(([key, [count, wide]]) =>
      place(key, count, wide, 0.42).map((at, i) => ({ at, i: i / count })),
    );
    // The first of each field before the second of any, so that all of them burn from the start.
    const lost = burning.toSorted((a, b) => a.i - b.i).map((b) => b.at);
    const fires: Fire[] = lost.map(([x, z]) => ({
      x,
      y: ground.height(x, z) + 0.012,
      z,
      size: HIGH_FLAME * (0.75 + roll() * 0.6),
      smoke: 0.7 + roll() * 0.3,
    }));
    // The tanks of the refinery burn too, from the first hour.
    for (const { x, y, z, size, turn } of built.filter((b) => b.shape === "refinery")) {
      const [a, up, b] = TANK_FIRE.map((v) => v * size);
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      fires.unshift({ x: x + a * c + b * s, y: y + up * 0.8, z: z - a * s + b * c, size: 0.2, smoke: 1 });
    }
    this.count = fires.length;
    this.fires = fires.map(({ x, z }) => ({ bed: "fire", x, z }));
    this.flames = new Flames(fires);
    const whole = Object.entries(WHOLE).map(([key, [count, wide]]) => place(key, count, wide, 0.24));
    const [rigs, wells] = [whole.flatMap((w) => w.slice(0, 1)), whole.flatMap((w) => w.slice(1))];
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.15 });
    const oil = new THREE.MeshStandardMaterial({
      color: "#0b0908",
      roughness: 0.16,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
    });
    const stand = (
      shape: THREE.BufferGeometry,
      material: THREE.Material,
      at: Site[],
      size: number,
      lift = 0,
    ) => {
      const mesh = new THREE.InstancedMesh(shape, material, at.length);
      const [m, o, up] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0)];
      at.forEach(([x, z], i) => {
        const s = size * (0.85 + roll() * 0.3);
        o.setFromAxisAngle(up, roll() * Math.PI * 2);
        mesh.setMatrixAt(
          i,
          m.compose(new THREE.Vector3(x, ground.height(x, z) + lift, z), o, new THREE.Vector3(s, s, s)),
        );
      });
      mesh.castShadow = lift === 0;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    };
    stand(lake(), oil, lost, 0.115, 0.004);
    stand(stump(), paint, lost, WELL * 1.25);
    stand(wellhead(), paint, wells, WELL);
    stand(rig(), paint, rigs, RIG);
    this.group.add(this.flames.mesh, this.berm(session, ground));
  }

  /** Oil tanks that burn from some day on. */
  private farms(built: Built[], marks: Marks) {
    const farms = Object.entries(FARMS).flatMap(([name, day]) => {
      const mark = marks.get(name);
      const at = mark && built.find((b) => b.shape === "oiltanks" && b.x === mark.x && b.z === mark.z);
      return at ? [{ ...at, day }] : [];
    });
    const fires = farms.flatMap(({ x, y, z, size, turn }) =>
      TANKS_FIRE.map(([u, up, v], k): Fire => {
        const [a, b, c, s] = [u * size, v * size, Math.cos(turn), Math.sin(turn)];
        return {
          x: x + a * c + b * s,
          y: y + up * size * 0.7,
          z: z - a * s + b * c,
          size: k ? 0.32 : 0.42,
          smoke: 1,
        };
      }),
    );
    if (!fires.length) return;
    this.from = farms.flatMap((f) => TANKS_FIRE.map((_, k) => f.day + k * 0.3)).toSorted((a, b) => a - b);
    this.fires = fires.map(({ x, z }) => ({ bed: "fire", x, z }));
    this.flames = new Flames(fires);
    this.group.add(this.flames.mesh);
  }

  /** The wall that the Saudis and the Iraqis had pushed up along the whole of the border, twice as high as a man. */
  private berm(session: Session, ground: Ground) {
    const at: number[] = [];
    const { width, depth } = ground;
    for (const { kind, points } of session.catalog.borders) {
      if (kind !== "frontier") continue;
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
        const long = Math.hypot(bx - ax, bz - az);
        const n = Math.ceil(long / PIECE);
        if (!n) continue;
        const [nx, nz] = [(-(bz - az) / long) * FOOT, ((bx - ax) / long) * FOOT];
        for (let k = 0; k < n; k++) {
          const [x, z, u, v] = [k / n, k / n, (k + 1) / n, (k + 1) / n].map((t, j) =>
            j % 2 ? az + (bz - az) * t : ax + (bx - ax) * t,
          );
          // Not along the border with Iran, and not beyond the map.
          if (x < 0 || z < 0 || u > width || v > depth || (x > width * 0.8 && z < depth * 0.4)) continue;
          const [low, next] = [ground.height(x, z), ground.height(u, v)];
          if (low < 0.013 || next < 0.013 || ground.land.wayOff((x + u) / 2, (z + v) / 2) < GAP) continue;
          const [p, q] = [
            [x, low + HIGH, z],
            [u, next + HIGH, v],
          ];
          for (const s of [1, -1]) {
            const a = [x + nx * s, ground.height(x + nx * s, z + nz * s) - 0.004, z + nz * s];
            const b = [u + nx * s, ground.height(u + nx * s, v + nz * s) - 0.004, v + nz * s];
            if (s > 0) at.push(...p, ...a, ...b, ...p, ...b, ...q);
            else at.push(...p, ...b, ...a, ...p, ...q, ...b);
          }
        }
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(
      shape,
      new THREE.MeshStandardMaterial({ color: ground.land.country.land.plainA, roughness: 1 }),
    );
    mesh.receiveShadow = true;
    return mesh;
  }

  /** `day` is how much of the war has gone, in days. */
  update(
    renderer: THREE.WebGLRenderer,
    dt: number,
    day: number,
    far: number,
    light: THREE.Color,
    night: number,
  ) {
    const share = Math.min(LIT + ((1 - LIT) * day) / ALL, 1);
    const count = this.from.length
      ? this.from.filter((from) => day >= from).length
      : Math.round(this.count * share);
    this.lit = count;
    this.flames?.update(renderer, dt, count, far, magnify(far, 3), light, night);
  }
}
