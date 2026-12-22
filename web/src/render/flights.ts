// Aircraft on the jobs you gave your wings: they take off behind the front, circle over the place, and go home.
// The sim only counts wings, so these are for the eye. Aircraft over a battle seen close up are in raid.ts.
import * as THREE from "three";
import { magnify } from "./magnify.ts";
import { PAINT } from "../data/look.ts";
import { Grid } from "../sim/hex.ts";
import { WATCHER, type Session } from "../sim/session.ts";
import type { Convoys } from "./convoys.ts";
import { Crowd } from "./crowd.ts";
import type { Fx } from "./fx.ts";
import type { Ground } from "./ground.ts";

export const JOBS = ["cover", "strike", "roads", "ports", "sea", "recon"] as const;
type Job = (typeof JOBS)[number];
type Spot = { x: number; z: number };
/** Where the leader was a moment ago. */
type Pose = { x: number; z: number; way: number; bank: number; size: number };
/** Seconds between two points of a trail, and how many it has. */
const [STEP, POINTS] = [0.07, 16];
/** Half the span, in metres. */
const TIP = 6.4;
type Flight = Pose & {
  past: Pose[];
  age: number;
  side: number;
  job: Job;
  /** On the ground until this runs out. */
  rest: number;
  goal: Spot | null;
  home: Spot;
  /** Seconds left over the place. */
  stay: number;
  bombs: number;
};
/** Hexes a second, and radians a second in a turn. */
const SPEED = 1.7;
const TURN = 0.75;
/** Under the clouds. */
const HIGH = 2.3;
/** Hexes for a metre, before it grows with distance. */
const METRE = 0.042;
const CIRCLE = 1.6;
const pick = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
const off = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

export class Flights {
  readonly group: THREE.Group;
  private crowd = new Crowd(40, ["stuka", "hurricane"]);
  private flights: Flight[] = [];
  private at = new THREE.Object3D();
  private session: Session;
  private ground: Ground;
  private fx: Fx;
  private convoys: Convoys;
  private grid: Grid;

  /** Those in the air now. */
  get aloft() {
    const { session } = this;
    return this.flights
      .filter((f) => f.goal && f.size > 0.5)
      .map((f) => ({
        x: f.x,
        z: f.z,
        high: HIGH,
        job: f.job,
        home: f.home,
        goal: f.goal as Spot,
        own: session.watching || f.side === session.side,
      }));
  }
  hex({ x, z }: Spot) {
    return this.grid.at(x, z);
  }

  constructor(session: Session, ground: Ground, fx: Fx, convoys: Convoys) {
    [this.session, this.ground, this.fx, this.convoys] = [session, ground, fx, convoys];
    this.grid = new Grid(session.catalog);
    this.group = this.crowd.group;
    this.at.rotation.order = "YZX";
    const own = session.side === WATCHER ? 0 : session.side;
    for (const job of JOBS) this.flights.push(grounded(own, job));
    // How the enemy uses their wings is hidden, so only their strikes on what we hold show.
    this.flights.push(grounded(1 - own, "strike"));
  }

  private place({ side, job }: Flight): Spot | undefined {
    const { session, convoys } = this;
    const units = [...session.units.values()];
    const theirs = session.towns.filter((t) => t.side !== side);
    if (job === "cover") return pick(units.filter((u) => u.side === side));
    if (job === "strike")
      return pick(session.battles) ?? pick(units.filter((u) => u.side !== side && u.seen));
    if (job === "sea") {
      const lane = pick([...convoys.lanes.values()].filter((l) => l.long > 4));
      return lane && { x: lane.x + lane.dx * lane.long * 0.5, z: lane.z + lane.dz * lane.long * 0.5 };
    }
    if (job === "ports") return pick(session.towns.filter((t, i) => t.side !== side && convoys.lanes.has(i)));
    return pick(theirs);
  }
  /** The nearest own town that lies well back, or else the edge of the map. */
  private field(side: number, goal: Spot): Spot {
    const back = this.session.towns.filter((t) => t.side === side && off(t, goal) > 9);
    back.sort((a, b) => off(a, goal) - off(b, goal));
    return back[0] ?? { x: side ? this.ground.width : 0, z: goal.z };
  }

  update(dt: number, far: number) {
    const { crowd, session } = this;
    const { hud } = session;
    crowd.clear();
    for (const f of this.flights) {
      const own = session.side === WATCHER ? f.side === 0 : f.side === session.side;
      const wings = own ? hud[f.job] : 1;
      if (!f.goal) {
        // Storms and rain keep them down.
        if ((f.rest -= dt) > 0 || wings < 1 || hud.sky > 1) continue;
        this.launch(f);
        continue;
      }
      this.steer(f, dt, hud.sky > 1);
      if (f.goal) this.draw(f, f.job === "recon" ? 1 : Math.min(wings, 3), far);
    }
    crowd.done();
  }
  private launch(f: Flight) {
    f.rest = 4;
    const goal = this.place(f);
    if (!goal) return;
    const home = this.field(f.side, goal);
    const way = Math.atan2(home.z - goal.z, goal.x - home.x);
    Object.assign(f, {
      goal: { x: goal.x, z: goal.z },
      home: { x: home.x, z: home.z },
      x: home.x,
      z: home.z,
    });
    Object.assign(f, {
      past: [],
      age: 0,
      way,
      size: 0.01,
      bank: 0,
      bombs: 0,
      stay: f.job === "recon" ? 8 : 15,
    });
    if (f.job === "strike" || f.job === "roads" || f.job === "ports") f.bombs = 4;
  }
  private steer(f: Flight, dt: number, down: boolean) {
    if (!f.goal || !dt) return;
    const near = off(f, f.goal);
    if (down) f.stay = 0;
    if (near < CIRCLE * 1.5) f.stay -= dt;
    const back = f.stay <= 0;
    const to = back ? f.home : f.goal;
    let want = Math.atan2(f.z - to.z, to.x - f.x);
    // Round the place, a little inwards when too far out.
    if (!back && near < CIRCLE * 1.8)
      want += Math.PI / 2 - THREE.MathUtils.clamp((near - CIRCLE) * 0.9, -0.6, 1);
    const wrong = Math.atan2(Math.sin(want - f.way), Math.cos(want - f.way));
    const turn = THREE.MathUtils.clamp(wrong * 2, -TURN, TURN);
    f.way += turn * dt * (SPEED / CIRCLE);
    f.bank += (-turn * 0.8 - f.bank) * (1 - Math.exp(-dt * 3));
    f.x += Math.cos(f.way) * SPEED * dt;
    f.z -= Math.sin(f.way) * SPEED * dt;
    if ((f.age += dt) > STEP) {
      f.age = 0;
      f.past.unshift({ x: f.x, z: f.z, way: f.way, bank: f.bank, size: f.size });
      f.past.length = Math.min(f.past.length, POINTS);
    }
    if (f.bombs > 0 && near < CIRCLE * 1.2 && Math.random() < dt * 0.7) this.bomb(f, f.goal);
    const landing = back && off(f, f.home) < 2;
    f.size = THREE.MathUtils.clamp(f.size + (landing ? -dt : dt) * 0.9, 0, 1);
    if (landing && f.size === 0) [f.goal, f.rest] = [null, 6 + Math.random() * 14];
  }
  private bomb(f: Flight, goal: Spot) {
    f.bombs--;
    const [x, z] = [goal.x + (Math.random() - 0.5) * 0.9, goal.z + (Math.random() - 0.5) * 0.9];
    const y = this.ground.height(x, z);
    this.fx.add("flash", x, y + 0.08, z, 1.3);
    this.fx.add(y > 0.001 ? "earth" : "splash", x, y + 0.05, z, 1.5);
    for (let i = 0; i < 3; i++) this.fx.add("smoke", x, y + 0.1, z, 1.4);
  }
  private draw(f: Flight, planes: number, far: number) {
    const { at, crowd } = this;
    const scale = METRE * magnify(far);
    const poses = [f, ...f.past];
    for (let i = 0; i < planes; i++) {
      at.position.set(...place(f, i, scale));
      at.rotation.set(f.bank, f.way, 0);
      at.scale.setScalar(scale * f.size);
      at.updateMatrix();
      crowd.put(f.side ? "hurricane" : "stuka", at.matrix, PAINT[f.side ? "commonwealth" : "german"]);
      // The air twists off the tips, the more so in a turn.
      for (const tip of [-TIP, TIP])
        this.fx.trails.add(
          poses.map((p) => place(p, i, scale, tip)),
          scale * 0.22,
          (0.28 + Math.min(Math.abs(f.bank), 0.5) * 0.8) * f.size,
        );
    }
  }
}
/** Where plane `i` of an arrowhead is, or a point `tip` metres out on its wing. */
function place(p: Pose, i: number, scale: number, tip = 0): [number, number, number] {
  const [c, s] = [Math.cos(p.way), -Math.sin(p.way)];
  const gap = scale * 15;
  const out = tip * scale * p.size;
  const [back, side] = [i ? gap : 0, (i ? (i % 2 ? gap : -gap) : 0) + out * Math.cos(p.bank)];
  const high = HIGH * (0.35 + 0.65 * p.size) - out * Math.sin(p.bank);
  return [p.x - c * back - s * side, high, p.z - s * back + c * side];
}
function grounded(side: number, job: Job): Flight {
  const spot = { x: 0, z: 0 };
  const rest = 1 + Math.random() * 8;
  return {
    past: [],
    age: 0,
    side,
    job,
    rest,
    goal: null,
    home: spot,
    x: 0,
    z: 0,
    way: 0,
    bank: 0,
    stay: 0,
    bombs: 0,
    size: 0,
  };
}
