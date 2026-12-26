// Two flights that met: everybody turns after somebody, fires short bursts, and flies on after a while.
// At most one is hit. It limps home on a smoking engine, or comes down where the sim counts aircraft that are lost: see flights.ts.
import * as THREE from "three";
import type { Heard } from "../audio/sound.ts";
import { SHOT } from "../data/look.ts";
import type { Fx } from "./fx.ts";

export type Spot = { x: number; z: number };
/** Where an aircraft is, and how it lies in the air. */
export type Pose = Spot & { y: number; way: number; bank: number; pitch: number; size: number };
export type Plane = Pose & {
  /** Where it was, the latest first. */
  past: Pose[];
  /** A fighter hunts and fires. A dive bomber only tries to get away. */
  hunts: boolean;
};
type Pilot = {
  plane: Plane;
  side: number;
  prey: Pilot | null;
  /** Its own height, so that they do not meet. */
  tier: number;
  odd: number;
  /** Which way it breaks when somebody is behind it, and for how long. */
  jink: number;
  hold: number;
  /** Seconds to the next burst, rounds left in this one, and seconds to the next round. */
  cool: number;
  burst: number;
  gap: number;
};
type Tracer = {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  side: number;
  t: number;
};

const SPEED = 1.9;
/** Radians a second in the tightest turn. */
const TURN = 1.9;
/** Radians that it banks for each radian a second. */
const LEAN = 0.65;
const [ROUNDS, GAP, REACH] = [5, 0.07, 2.4];
/** Hexes a second, and seconds, that a round flies. */
const [FAST, LAST] = [8, 0.4];
/** Seconds in which they find their places again. */
const REGROUP = 8;
const { clamp } = THREE.MathUtils;
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const off = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a: Spot, b: Spot) => Math.atan2(a.z - b.z, b.x - a.x);

/** Moves an aircraft on: it turns to `want`, banks into it, and climbs to `height`. */
export function glide(p: Pose, want: number, height: number, turn: number, speed: number, dt: number) {
  const rate = clamp(wrap(want - p.way) * 3, -turn, turn);
  const climb = clamp((height - p.y) * 1.6, -0.9, 0.9);
  const soft = 1 - Math.exp(-dt * 4);
  // The bank is what turns it, so it never turns at once.
  p.bank += (-rate * LEAN - p.bank) * soft;
  p.way -= (p.bank / LEAN) * dt;
  p.pitch += (Math.atan2(climb, speed) - p.pitch) * soft;
  // It gains speed on the way down.
  const v = (speed - climb * 0.35) * dt;
  p.x += Math.cos(p.way) * v;
  p.z -= Math.sin(p.way) * v;
  p.y += climb * dt;
}

export class Dogfight {
  /** In the middle, where they stay near. */
  readonly at: Spot;
  over = false;
  heard: Heard = () => {};
  private pilots: Pilot[] = [];
  private tracers: Tracer[] = [];
  private time = 0;
  private length = 15 + Math.random() * 8;
  /** When one is hit, and whose. Below zero nobody is. */
  private hit: number;
  private loser: number;
  private high: number;
  private fx: Fx;
  private onHit: (plane: Plane, side: number) => void;

  /** `odds` is the chance that the one who is hit belongs to side 0. */
  constructor(
    sides: [Plane[], Plane[]],
    high: number,
    odds: number,
    fx: Fx,
    onHit: (plane: Plane, side: number) => void,
  ) {
    [this.high, this.fx, this.onHit] = [high, fx, onHit];
    sides.forEach((planes, side) =>
      planes.forEach((plane, i) =>
        this.pilots.push({
          plane,
          side,
          prey: null,
          tier: (i - 1) * 0.4 + (side ? 0.2 : 0),
          odd: Math.random() * 9,
          jink: i % 2 ? 1 : -1,
          hold: 0,
          cool: 1 + Math.random() * 2,
          burst: 0,
          gap: 0,
        }),
      ),
    );
    const n = this.pilots.length;
    const mean = (k: "x" | "z") => this.pilots.reduce((sum, p) => sum + p.plane[k], 0) / n;
    this.at = { x: mean("x"), z: mean("z") };
    this.hit = Math.random() < 0.6 ? this.length * (0.45 + Math.random() * 0.4) : -1;
    this.loser = Math.random() < odds ? 0 : 1;
  }

  /** `wide` spreads the fight as the aircraft are drawn bigger. `slot` is a place in the formation behind a leader. */
  update(dt: number, wide: number, slot: (leader: Pose, i: number) => Spot) {
    this.time += dt;
    const left = this.time - this.length;
    if (left < 0) for (const p of this.pilots) this.fight(p, dt, wide);
    else {
      let apart = 0;
      for (const side of [0, 1]) {
        const group = this.pilots.filter((p) => p.side === side).map((p) => p.plane);
        const [leader] = group;
        if (!leader) continue;
        const away = Math.abs(wrap(toward(this.at, leader) - leader.way)) > 0.5;
        glide(leader, away ? toward(this.at, leader) : leader.way, this.high, 0.9, SPEED * 0.85, dt);
        group.slice(1).forEach((p, i) => {
          const to = slot(leader, i + 1);
          const far = off(p, to);
          apart = Math.max(apart, far);
          const want = far > 0.5 ? toward(p, to) : leader.way;
          glide(p, want, this.high, TURN, SPEED * (far > 1.5 ? 1.7 : far > 0.5 ? 1.3 : 0.85), dt);
        });
      }
      if (left > REGROUP || (left > 1.5 && apart < 0.5)) this.over = true;
    }
    this.fly(dt, wide);
  }

  private fight(p: Pilot, dt: number, wide: number) {
    const { plane } = p;
    const foes = this.pilots.filter((o) => o.side !== p.side);
    if (!foes.length) {
      this.length = Math.min(this.length, this.time);
      return;
    }
    if (!p.prey || !foes.includes(p.prey) || (p.hold -= dt) < 0) {
      p.hold = 1.4 + Math.random() * 1.8;
      p.jink = -p.jink;
      p.prey = foes.toSorted((a, b) => off(plane, a.plane) - off(plane, b.plane))[0];
    }
    const prey = p.prey.plane;
    const far = off(plane, prey);
    const hunted = foes.some(
      ({ plane: o }) => off(o, plane) < 1.7 * wide && Math.abs(wrap(toward(o, plane) - o.way)) < 0.6,
    );
    const ahead = { x: prey.x + Math.cos(prey.way) * 0.4, z: prey.z - Math.sin(prey.way) * 0.4 };
    const flees = hunted || !plane.hunts;
    let want = flees && far > 0.5 ? plane.way + p.jink : toward(plane, ahead);
    if (off(plane, this.at) > 2.2 * wide) want = toward(plane, this.at);
    const wave = Math.sin(this.time * 0.9 + p.odd) * 0.5;
    const height = Math.max(this.high + p.tier + wave + (hunted ? 0.4 : 0), 1.3);
    glide(plane, want, height, TURN / wide, SPEED * (0.7 + wide * 0.3), dt);

    const aimed = far < REACH * wide && Math.abs(wrap(toward(plane, prey) - plane.way)) < 0.3;
    if ((p.cool -= dt) < 0 && aimed && plane.hunts) {
      [p.cool, p.burst, p.gap] = [1.5 + Math.random() * 1.7, ROUNDS, 0];
      this.heard("strafe", plane.x, plane.z, "");
    }
    if (p.burst > 0 && (p.gap -= dt) <= 0) {
      p.burst--;
      p.gap = GAP;
      const [c, s] = [Math.cos(plane.way), -Math.sin(plane.way)];
      const wing = (p.burst % 2 ? 0.05 : -0.05) * wide;
      this.tracers.push({
        x: plane.x + c * 0.2 * wide - s * wing,
        y: plane.y,
        z: plane.z + s * 0.2 * wide + c * wing,
        dx: c * FAST * wide,
        dy: clamp((prey.y - plane.y) / Math.max(far, 0.5), -0.5, 0.5) * FAST * wide,
        dz: s * FAST * wide,
        side: p.side,
        t: 0,
      });
      const due = this.hit > 0 && this.time > this.hit && p.prey.side === this.loser;
      if (due && p.burst === 0) this.strike(p.prey);
    }
  }
  private strike(p: Pilot) {
    this.hit = -1;
    const { x, y, z } = p.plane;
    this.fx.add("flash", x, y, z, 1.2);
    for (let i = 0; i < 4; i++) this.fx.add("spark", x, y, z, 1.4);
    this.pilots = this.pilots.filter((o) => o !== p);
    this.onHit(p.plane, p.side);
  }
  private fly(dt: number, wide: number) {
    for (const t of this.tracers) {
      t.t += dt;
      t.x += t.dx * dt;
      t.y += t.dy * dt;
      t.z += t.dz * dt;
      const tail = 0.035;
      this.fx.trails.add(
        [
          [t.x, t.y, t.z],
          [t.x - t.dx * tail, t.y - t.dy * tail, t.z - t.dz * tail],
          [t.x - t.dx * tail * 2, t.y - t.dy * tail * 2, t.z - t.dz * tail * 2],
        ],
        0.014 * wide,
        1,
        SHOT.tracer[t.side],
      );
    }
    this.tracers = this.tracers.filter((t) => t.t < LAST);
  }
}
