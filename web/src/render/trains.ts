// Trains. Supply trains go between the place where a side's goods come in and each railhead that they feed, and a unit
// that the sim has put on a train rides on one of its own. Only what the player may see is here: `session` has no more.
import * as THREE from "three";
import type { Noise } from "../data/sound.ts";
import { isDesert } from "../data/look.ts";
import type { Grid } from "../sim/hex.ts";
import { type Session, type Unit, WATCHER } from "../sim/session.ts";
import type { Fx } from "./fx.ts";
import type { Ground } from "./ground.ts";
import type { Point } from "./land/frame.ts";
import { type Car, CARS, chimney, EARLY, isDiesel, rake, TRAINS } from "./models/trains.ts";
import { GAUGE, RAIL } from "./roads.ts";
import { rolling } from "./patina.ts";

/** Rows of `Base` in the sim. */
const [EDGE, DEPOT, RAILHEAD] = [2, 3, 4];
/** Hexes that a train goes in a second, and seconds that it stands at each end. */
const SPEED = 0.42;
const STOP = 7;
/** One train to this many hexes of line, and never more than three. */
const APART = 26;
/** The most services of a side, and hexes between their ends. */
const SERVICES = 7;
const REACH = 34;
/** Made of plates and not of boards. */
const IRON = new Set<Car>(["engine", "tender", "tanker", "panzer"]);
/** The most of any one kind of wagon. */
const MOST = 260;
/** Steam engines arrived in Egypt from Britain by then. */
const EIGHTS = Date.UTC(1941, 11, 1);
const SUPPLY: Car[] = ["stores", "van", "tanker", "van", "stores", "coal", "van"];
const EMPTY: Car[] = ["flat", "van", "tanker", "van", "flat", "open", "van"];

type Line = { points: Point[]; far: number[] };
type Rake = ReturnType<typeof rake>;
type Fleet = {
  cars: Rake;
  meshes: Partial<Record<Car, THREE.InstancedMesh>>;
  funnel: [number, number];
  diesel: boolean;
};
/** A train of a side between two of its towns. */
type Service = {
  line: Line;
  side: number;
  seed: number;
  /** It begins at the edge of the map or at a depot. */
  edge: boolean;
};
type Rider = { line: Point[]; size: number; seen: boolean };

function measured(points: Point[]): Line {
  const far = [0];
  for (let i = 1; i < points.length; i++)
    far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, far };
}
/** The place this far along a line. Before its start and after its end it goes straight on. */
function at({ points, far }: Line, s: number): Point {
  let [a, b] = [0, far.length - 1];
  while (b - a > 1) {
    const mid = (a + b) >> 1;
    if (far[mid] <= s) a = mid;
    else b = mid;
  }
  const t = (s - far[a]) / (far[b] - far[a] || 1);
  const [p, q] = [points[a], points[b]];
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}

export class Trains {
  readonly group = new THREE.Group();
  private session: Session;
  private grid: Grid;
  private ground: Ground;
  private fx: Fx;
  private key: string;
  private today: () => number;
  private fleets = new Map<string, Fleet>();
  private lines = new Map<string, Line | null>();
  private riders = new Map<number, Rider>();
  private at = new THREE.Object3D();
  private tint = new THREE.Color();
  private clock = 0;
  /** The engines that run now. */
  noises: Noise[] = [];
  private services: Service[] = [];
  /** Seconds until the services are looked at again. */
  private look = 0;

  constructor(session: Session, grid: Grid, ground: Ground, fx: Fx, today: () => number) {
    this.grid = grid;
    [this.session, this.ground, this.fx, this.today] = [session, ground, fx, today];
    this.key = session.catalog.theatres[session.catalog.theatre].key;
    this.at.rotation.order = "YZX";
  }

  /** The engines and wagons of a side, made when its first train runs. */
  private fleet(side: number): Fleet {
    const early = this.key === "africa" && side === 1 && this.today() < EIGHTS;
    const name = `${side}${early}`;
    let fleet = this.fleets.get(name);
    if (!fleet) {
      const set = early ? EARLY : TRAINS[this.key][side as 0 | 1];
      fleet = { cars: rake(set), meshes: {}, funnel: chimney(set), diesel: isDiesel(set) };
      const [iron, wood] = [rolling(true, set[3]), rolling(false, set[3])];
      for (const car of CARS) {
        const made = fleet.cars[car];
        if (!made) continue;
        const mesh = new THREE.InstancedMesh(made.shape, IRON.has(car) ? iron : wood, MOST);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.setColorAt(0, this.tint);
        mesh.count = 0;
        fleet.meshes[car] = mesh;
        this.group.add(mesh);
      }
      this.fleets.set(name, fleet);
    }
    return fleet;
  }

  /** The line from the nearest place where goods come in. */
  private feed(from: number[], to: number) {
    const key = `${from},${to}`;
    let line = this.lines.get(key);
    if (line === undefined) {
      const all = from.map((h) => this.ground.ways.rails.route(h, to)).filter((l) => l !== null);
      const [best] = all.map(measured).toSorted((a, b) => a.far[a.far.length - 1] - b.far[b.far.length - 1]);
      line = best && best.far[best.far.length - 1] > 1.5 ? best : null;
      this.lines.set(key, line);
    }
    return line;
  }

  reset() {
    this.riders.clear();
    this.services = [];
    this.look = 0;
  }

  /** `dt` is zero while the war stands still. */
  update(dt: number, far: number) {
    this.clock += dt;
    this.noises = [];
    const grow = Math.min(Math.max(far / 14, 1), 1.9);
    for (const { meshes } of this.fleets.values()) for (const m of Object.values(meshes)) m.count = 0;
    this.supply(dt, far, grow);
    this.ride(dt, far, grow);
    for (const { meshes } of this.fleets.values())
      for (const m of Object.values(meshes)) {
        m.visible = m.count > 0;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
  }

  private supply(dt: number, far: number, grow: number) {
    this.look -= dt;
    if (this.look <= 0) {
      this.look = 2;
      const fed = this.feeding();
      this.services = [0, 1].flatMap((side) => (fed[side].length ? fed[side] : this.between(side)));
    }
    for (const s of this.services) this.shuttle(s, dt, far, grow);
  }
  /** The trains to the railheads of each side, the longest lines first. A railhead on the way is served by the train that
   * goes further. */
  private feeding() {
    const dumps = [...this.session.dumps.values()];
    const from = [0, 1].map((side) =>
      dumps.filter((d) => d.side === side && (d.base === EDGE || d.base === DEPOT)).map((d) => d.hex),
    );
    const heads = dumps
      .flatMap((d) => {
        const line = d.base === RAILHEAD ? this.feed(from[d.side], d.hex) : null;
        return line ? [{ d, line }] : [];
      })
      .toSorted((a, b) => b.line.far[b.line.far.length - 1] - a.line.far[a.line.far.length - 1]);
    const fed: Service[][] = [[], []];
    for (const { d, line } of heads) {
      const mine = fed[d.side];
      const passed = (s: Service) =>
        s.line.points.some(([x, z]) => Math.abs(x - d.x) < 0.6 && Math.abs(z - d.z) < 0.6);
      if (mine.length >= SERVICES || mine.some(passed)) continue;
      mine.push({ line, side: d.side, seed: d.hex, edge: true });
    }
    return fed;
  }
  /** Where the rules know no railheads, trains run between a side's own towns, away from the enemy. The player sees
   * only their own. */
  private between(side: number) {
    const { session, ground } = this;
    if (session.side !== WATCHER && session.side !== side) return [];
    const { towns } = session.catalog;
    const theirs = towns.flatMap((_, i) => (session.towns[i].side === side ? [] : [session.towns[i]]));
    const foes = [...theirs, ...[...session.units.values()].filter((u) => u.side !== side)];
    const free = ground.ways.rails.yards
      .filter((y) => y.size > 1 && towns.some((t, i) => t.hex === y.hex && session.towns[i].side === side))
      .toSorted((a, b) => b.size - a.size || a.hex - b.hex);
    const used = new Set<number>();
    const found: Service[] = [];
    for (const a of free) {
      if (used.has(a.hex) || found.length >= SERVICES) continue;
      const [ax, az] = this.grid.centre(a.hex);
      const others = free
        .map((b) => ({
          b,
          far: Math.hypot(this.grid.centre(b.hex)[0] - ax, this.grid.centre(b.hex)[1] - az),
        }))
        .filter(({ b, far }) => far > 3 && far < REACH && !used.has(b.hex))
        .toSorted((p, q) => q.far - p.far);
      for (const { b } of others.slice(0, 5)) {
        const line = this.feed([a.hex], b.hex);
        const open = line?.points.every(
          ([x, z], i) => i % 4 > 0 || !foes.some((f) => Math.hypot(f.x - x, f.z - z) < 2),
        );
        if (!line || !open) continue;
        used.add(a.hex).add(b.hex);
        found.push({ line, side, seed: a.hex, edge: false });
        break;
      }
    }
    return found;
  }
  /** Trains that go there and back along a line. */
  private shuttle({ line, side, seed, edge }: Service, dt: number, far: number, grow: number) {
    const fleet = this.fleet(side);
    const long = line.far[line.far.length - 1];
    const out = this.order(fleet, SUPPLY, long, grow);
    const head = this.long(fleet, out.slice(0, fleet.cars.tender ? 2 : 1)) * grow;
    const all = this.long(fleet, out) * grow;
    const way = Math.max(long - all, 0.1);
    const lap = 2 * (way / SPEED + STOP);
    const n = Math.min(1 + Math.floor(long / APART), 3);
    for (let k = 0; k < n; k++) {
      const t = (this.clock + ((seed * 0.618) % 1) * lap + (k * lap) / n) % lap;
      const back = t > lap / 2;
      const gone = Math.min((back ? t - lap / 2 : t) * SPEED, way);
      const stands = gone >= way;
      const cars = back ? this.order(fleet, EMPTY, long, grow) : out;
      // The engine runs round its train at each end, while the wagons stay where they are.
      const tip = back ? long - all - head - gone : all + gone;
      const turn = stands ? THREE.MathUtils.smoothstep(lap / 2 - (t % (lap / 2)), 0, 1) : 1;
      this.draw(fleet, line, tip, back ? -1 : 1, cars, grow, turn, dt, far, null, edge, stands);
    }
  }
  /** As many wagons as the line has room for. */
  private order(fleet: Fleet, wagons: Car[], long: number, grow: number): Car[] {
    const cars: Car[] = fleet.cars.tender ? ["engine", "tender"] : ["engine"];
    for (const w of wagons) if (this.long(fleet, [...cars, w]) * grow < long * 0.6) cars.push(w);
    return cars;
  }
  private long(fleet: Fleet, cars: Car[]) {
    return cars.reduce((sum, c) => sum + (fleet.cars[c]?.long ?? 0), 0) * GAUGE;
  }

  /** Units that are on their way by rail. */
  private ride(dt: number, far: number, grow: number) {
    const { riders, ground } = this;
    for (const r of riders.values()) r.seen = false;
    for (const u of this.session.units.values()) {
      if (!u.train) continue;
      const ridden = ground.ways.rails.ride(u.x, u.z);
      if (!ridden) continue;
      let r = riders.get(u.id);
      const [x, z] = ridden.at;
      const head = r?.line[r.line.length - 1];
      if (!r || !head || Math.hypot(head[0] - x, head[1] - z) > 1.5) {
        // It has not been anywhere yet, so its tail lies on the rest of the line that it is on.
        const next = u.goal >= 0 ? this.grid.centre(u.goal) : [x, z];
        const [a, b] = [ridden.line[0], ridden.line[ridden.line.length - 1]];
        const nearer = (p: Point) => Math.hypot(p[0] - next[0], p[1] - next[1]);
        r = { line: [nearer(a) > nearer(b) ? a : b, [x, z]], size: 0, seen: true };
        if (Math.hypot(r.line[0][0] - x, r.line[0][1] - z) < 0.02) r.line.shift();
        if (r.line.length < 2) r.line.unshift([x - 0.02, z]);
        riders.set(u.id, r);
      } else if (Math.hypot(head[0] - x, head[1] - z) > 0.03) {
        r.line.push([x, z]);
        if (r.line.length > 90) r.line.shift();
      }
      r.seen = true;
      r.size = Math.min(r.size + dt * 1.5, 1);
      const fleet = this.fleet(u.side);
      const line = measured([...r.line, [x + 1e-4, z]]);
      const cars = this.troops(fleet, u);
      this.draw(fleet, line, line.far[line.far.length - 1], 1, cars, grow, r.size, dt, far, u, false, false);
    }
    for (const [id, r] of riders) if (!r.seen) riders.delete(id);
  }
  private troops(fleet: Fleet, u: Unit): Car[] {
    const cars: Car[] = fleet.cars.tender ? ["engine", "tender"] : ["engine"];
    if (u.tanks > 0) return [...cars, "van", "panzer", "panzer", "panzer", "panzer"];
    return [...cars, "van", "van", "van", "stores", "van"];
  }

  /** One train with its front at `tip`. `way` is 1 when it goes along the line and -1 when it goes back. */
  private draw(
    fleet: Fleet,
    line: Line,
    tip: number,
    way: number,
    cars: Car[],
    grow: number,
    size: number,
    dt: number,
    far: number,
    unit: Unit | null,
    fades: boolean,
    stands: boolean,
  ) {
    const { at: o, ground, tint } = this;
    let s = tip;
    cars.forEach((car, i) => {
      const made = fleet.cars[car];
      const mesh = fleet.meshes[car];
      if (!made || !mesh || mesh.count >= MOST) return;
      const half = (made.long * GAUGE * grow) / 2;
      s -= way * half;
      const [a, b] = [at(line, s + way * half * 0.6), at(line, s - way * half * 0.6)];
      s -= way * half;
      const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const [ya, yb] = [ground.height(...a), ground.height(...b)];
      const run = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      // Trains come from beyond the edge of the map. Only the engine goes away while it runs round.
      const here = fades ? THREE.MathUtils.smoothstep(s, 0, 0.5) : 1;
      const big = GAUGE * grow * here * (car === "engine" || car === "tender" || unit ? size : 1);
      if (big < 1e-4) return;
      o.position.set(x, (ya + yb) / 2 + RAIL, z);
      o.rotation.set(0, Math.atan2(b[1] - a[1], a[0] - b[0]), Math.atan2(ya - yb, run));
      o.scale.setScalar(big);
      o.updateMatrix();
      mesh.setMatrixAt(mesh.count, o.matrix);
      // No two wagons are equally dirty.
      const worn = car === "engine" ? 1 : 0.84 + ((i * 7) % 5) * 0.07;
      if (car === "panzer") tint.set(isDesert(ground.land.look) ? "#c2a26c" : "#5d6047");
      else tint.setRGB(worn, worn, worn * 0.97);
      mesh.setColorAt(mesh.count, tint);
      mesh.count++;
      if (car === "engine" && !stands) this.noises.push({ bed: fleet.diesel ? "diesel" : "steam", x, z });
      if (car === "engine" && dt > 0 && far < 45) {
        const [fx, fy] = fleet.funnel;
        const [dx, dz] = [(a[0] - b[0]) / run, (a[1] - b[1]) / run];
        const [k, y] = [fx * big, (ya + yb) / 2 + RAIL];
        // Hard at work it smokes, and at a stand it only simmers.
        if (Math.random() < dt * (stands ? 3 : 15) * (fleet.diesel ? 0.12 : 1))
          this.fx.add("coal", x + dx * k, y + fy * big, z + dz * k, grow);
        if (!fleet.diesel && far < 16 && Math.random() < dt * (stands ? 5 : 2.5)) {
          const side = Math.random() < 0.5 ? 1 : -1;
          const push: [number, number] = [-dz * side * 0.12, dx * side * 0.12];
          this.fx.add(
            "steam",
            x + dx * k + push[0] * 0.2,
            y + 0.8 * big,
            z + dz * k + push[1] * 0.2,
            grow,
            push,
          );
        }
      }
    });
  }
}
