// What is drawn over the map: who is picked, where they are going, fights and supply lines.
import { PENCIL, SIDE } from "../data/look.ts";
import type { Grid } from "../sim/hex.ts";
import type { Battle, Unit } from "../sim/session.ts";
import type { Desk } from "../ui/desk.ts";
import type { Army } from "./army.ts";
import type { Convoys } from "./convoys.ts";
import type { Flights } from "./flights.ts";
import type { Counters } from "./counters.ts";
import type { Ground } from "./ground.ts";
import type { Roads } from "./roads.ts";
import { BattlePlan } from "./plan.ts";
import { type Spot, Strokes, soften } from "./strokes.ts";

const PICK = "#fff4dc";
const ATTACK = "#ff5a36";
const FLOW = "#ffbe3d";
const SKY = "#9fd0e6";
/** How far a beat runs in a second for each hex a second the unit does, and at most, in line widths. */
const [BEAT, FASTEST] = [12, 4];
const IDLE = 0.005;
/** How far from the middle lines are drawn, for each unit of height. */
const REACH = 2.6;

type Place = { x: number; z: number };
/** A bowed way from one place to another, as a hand draws it, that stops `short` of both. */
function bow(a: Place, b: Place, short: number): Spot[] {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const long = Math.hypot(dx, dz) || 1;
  const cut = Math.min(short / long, 0.3);
  return Array.from({ length: 21 }, (_, i) => {
    const t = cut + (i / 20) * (1 - 2 * cut);
    const out = Math.sin(t * Math.PI) * 0.13;
    return [a.x + dx * t + dz * out, a.z + dz * t - dx * out];
  });
}
/** Plans of the computer, in colours that no road, border or order has. */
const MIND = { move: ["#1f63d6", "#7b2fd0"], attack: "#e3168c" };

export class Overlay {
  readonly strokes: Strokes;
  private desk: Desk;
  private grid: Grid;
  private roads: Roads;
  private army: Army;
  private counters: Counters;
  private flights: Flights;
  private convoys: Convoys;
  /** Ways of the units picked, worked out now and then. */
  private ways = new Map<number, { goal: number; hex: number; way: Spot[]; move: number; pace: number }>();
  private last = 0;
  private staff: BattlePlan;

  constructor(
    desk: Desk,
    grid: Grid,
    ground: Ground,
    roads: Roads,
    army: Army,
    counters: Counters,
    flights: Flights,
    convoys: Convoys,
  ) {
    [this.flights, this.convoys] = [flights, convoys];
    this.strokes = new Strokes(ground);
    this.staff = new BattlePlan(desk, ground);
    [this.desk, this.grid, this.roads, this.army, this.counters] = [desk, grid, roads, army, counters];
  }
  private spots(way: number[]): Spot[] {
    return way.map((h) => this.roads.bend(...this.grid.centre(h)));
  }

  update(time: number, far: number, focus: { x: number; z: number }) {
    const { desk, strokes, army } = this;
    const { session } = desk;
    const w = Math.max(far / 40, 0.6);
    const dt = session.paused ? 0 : time - this.last;
    this.last = time;
    strokes.clear(focus.x, focus.z, far * REACH);
    if (!desk.menu) {
      this.things(w);
      if (desk.supply) this.supply(time, w);
      else for (const u of desk.units) this.lifeline(u, time, w);
      if (desk.layer === "plan")
        this.staff.update(dt, strokes, w, army.units, this.counters, (u) => this.path(u));
      else for (const u of session.mine) this.intent(u, w, dt);
      if (desk.plans) this.minds(w);
      this.routs(time, w);
      if (!this.counters.group.visible)
        for (const u of desk.units) {
          const at = army.units.get(u.id);
          if (at) strokes.ring(at.x, at.z, 0.55 * w, 0.06 * w, FLOW, 0.95);
        }
      if (desk.panel === "air") this.sorties(time, w);
      if (desk.panel === "air" || desk.bombing || desk.layer === "sky") this.airfields(w);
      if (desk.panel === "ships") this.lanes(time, w);
      this.counters.leaders(strokes, army.units);
      this.courses(w);
      this.tunnels(w);
      // Where the to-do list says to go.
      const spot = desk.step?.where;
      if (spot) {
        const beat = (time * 0.7) % 1;
        strokes.ring(spot.x, spot.z, (0.5 + beat * 0.9) * w, 0.07 * w, FLOW, 1 - beat);
        strokes.ring(spot.x, spot.z, 0.5 * w, 0.05 * w, FLOW, 0.9);
      }
      const { hover } = desk;
      if (hover && desk.units.length) {
        const [x, z] = this.grid.centre(hover.hex);
        const colour = hover.odds ? PENCIL.attack : PENCIL.plan;
        const from = army.units.get(desk.units[0].id);
        if (hover.plan && from) {
          const way = soften([[from.x, from.z], ...this.spots(hover.plan.way.slice(1, -1)), [x, z]]);
          strokes.sweep(way, 0.42 * w, colour, 0.5);
          strokes.target(x, z, 0.4 * w, colour, 0.9);
        }
      }
    }
    this.pinged(w);
    for (const b of session.battles) {
      if (!desk.menu && !session.sight[b.hex]) continue;
      if (!desk.menu && desk.layer !== "plan") this.assault(b, time, w);
      const part = 1 - b.wait / session.catalog.roundSecs;
      strokes.ring(b.x, b.z, 0.62 * Math.max(w, 0.8), 0.07 * w, "#2a1a12", 0.45);
      strokes.ring(b.x, b.z, 0.62 * Math.max(w, 0.8), 0.07 * w, ATTACK, 0.95, Math.min(Math.max(part, 0), 1));
    }
    strokes.done();
  }

  /** Arrows from those who attack: the more of them there are, the broader. They run while it goes their way. */
  private assault(b: Battle, time: number, w: number) {
    const { session } = this.desk;
    const strong = Math.max(...session.attackers(b).map((u) => u.strength), 1);
    for (const u of session.attackers(b)) {
      const at = this.army.units.get(u.id);
      if (!at || u.side !== b.side) continue;
      const long = Math.hypot(b.x - at.x, b.z - at.z);
      if (long < 0.3) continue;
      // As far as the ring round the fight.
      const t = Math.max(0.35, 1 - (0.62 * Math.max(w, 0.8)) / long);
      const tip: Spot = [at.x + (b.x - at.x) * t, at.z + (b.z - at.z) * t];
      const wide = (0.09 + 0.08 * (u.strength / strong)) * w;
      const [from, head] = [[at.x, at.z] as Spot, wide * 3.6];
      // Up to the head, or the line would stick out of it.
      const neck = Math.max(0, 1 - (head * 0.8) / (long * t));
      const end: Spot = [at.x + (tip[0] - at.x) * neck, at.z + (tip[1] - at.z) * neck];
      this.strokes.line([from, end], wide * 2, PICK, 0.95);
      this.strokes.arrow(from, tip, head * 1.3, PICK, 0.95);
      this.strokes.line([from, end], wide, PENCIL.move[u.side], 1);
      this.strokes.arrow(from, tip, head, PENCIL.move[u.side], 1);
      // No road has these. They stand still when the attack gets nowhere.
      if (long * t * neck < 0.9 * w) continue;
      const runs = b.rounds && b.edge >= 1 ? time * w * 0.9 : 0;
      this.strokes.chevrons([from, end], wide * 0.42, 0.45 * w, runs, PICK, 0.95);
    }
  }

  /** Dashes along the tunnels, for the side that dug them, while it plans or has men on foot in hand. */
  private tunnels(w: number) {
    const { desk, strokes } = this;
    const { session } = desk;
    const { side, pairs } = session.catalog.tunnels;
    if (side < 0 || !(session.watching || session.side === side)) return;
    const asked = desk.layer === "plan" || desk.look?.what === "town";
    if (!asked && !desk.units.some((u) => u.side === side && u.arm === 0)) return;
    for (const [a, b] of pairs) {
      const [p, q] = [session.towns[a], session.towns[b]];
      const whole = p.side === side && q.side === side;
      const count = Math.max(Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 0.5), 2);
      const at = (t: number): Spot => [p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t];
      for (let k = 0; k < count; k++)
        strokes.line(
          [at((k + 0.2) / count), at((k + 0.8) / count)],
          0.09 * w,
          whole ? FLOW : "#4a3a28",
          whole ? 0.85 : 0.35,
        );
    }
  }

  /** Where our squadrons are bound, and round the one in hand the water that it keeps. */
  private courses(w: number) {
    const { desk, strokes } = this;
    const { session } = desk;
    for (const s of session.squadrons.values()) {
      if (s.goal < 0) continue;
      const mine = desk.look?.what === "ships" && desk.look.id === s.id;
      const [x, z] = this.grid.centre(s.goal);
      const colour = PENCIL.move[s.side];
      if (Math.hypot(x - s.x, z - s.z) > 1.2)
        strokes.line(
          [
            [s.x, s.z],
            [x, z],
          ],
          (mine ? 0.09 : 0.05) * w,
          colour,
          mine ? 0.9 : 0.4,
        );
      if (mine && session.catalog.tasks[s.task] === "shell") strokes.target(x, z, 0.4 * w, ATTACK, 0.9);
      else if (mine) strokes.ring(x, z, session.catalog.seaReach, 0.06 * w, colour, 0.6);
    }
  }

  /** Mines, forts, prisoners and spoiled wells, with the marks of staff maps. */
  private things(w: number) {
    const { strokes, desk } = this;
    const { session } = desk;
    const s = 0.42 * Math.min(w, 1.5);
    const kinds = session.catalog.things;
    const disc = (x: number, z: number, r: number, colour: string) =>
      strokes.ring(x, z, r / 2, r, colour, 0.95);
    for (const t of session.things) {
      const colour = t.side > 1 ? "#4a3a28" : PENCIL.move[t.side];
      const { x, z } = t;
      switch (kinds[t.kind]) {
        case "mines":
          for (const i of [-1, 0, 1]) disc(x + i * s * 0.55, z, s * 0.2, colour);
          strokes.ring(x, z, s, 0.05 * s, colour, 0.8);
          break;
        case "dummy":
          for (const i of [-1, 0, 1]) strokes.ring(x + i * s * 0.55, z, s * 0.16, s * 0.07, colour, 0.95);
          strokes.ring(x, z, s, 0.05 * s, colour, 0.5);
          break;
        case "fort": {
          // A wall with teeth, one row for each level.
          const teeth: Spot[] = [];
          for (let i = -3; i <= 3; i++) {
            const [at, up] = [x + (i - 0.5) * s * 0.36, i % 2 ? s * 0.26 : 0];
            teeth.push([at, z - s - up], [at + s * 0.36, z - s - up]);
          }
          for (let l = 0; l < Math.ceil(t.a); l++)
            strokes.line(
              teeth.map(([a, b]) => [a, b - l * s * 0.42]),
              0.1 * s,
              colour,
              0.9,
            );
          break;
        }
        case "well":
          if (t.b) strokes.target(x, z + s * 0.9, s * 0.4, ATTACK, 0.9);
          break;
        case "captives":
          for (const i of [-1, 0, 1]) disc(x + i * s * 0.4, z + s * 0.3, s * 0.13, PICK);
          strokes.ring(x, z + s * 0.3, s * 0.75, 0.06 * s, colour, 0.9);
          break;
        case "band":
          // A ring of hatches round their hills, fuller as they grow.
          for (let i = 0; i < Math.ceil(t.a * 12); i++) {
            const [dx, dz] = [Math.cos(i * 0.5236), Math.sin(i * 0.5236)];
            const [from, to] = [s * 1.7, s * 2.2];
            const hatch: Spot[] = [
              [x + dx * from, z + dz * from],
              [x + dx * to, z + dz * to],
            ];
            strokes.line(hatch, 0.09 * s, colour, 0.8);
          }
          break;
        case "cut":
        case "broken":
          // Two strokes across the road, as sappers mark a gap.
          for (const i of [-1, 1]) {
            const [dx, dz] = [s * 0.55, i * s * 0.55];
            const stroke: Spot[] = [
              [x - dx, z - dz],
              [x + dx, z + dz],
            ];
            strokes.line(stroke, 0.17 * s, ATTACK, 0.95);
          }
          strokes.ring(x, z, s * 0.95, 0.08 * s, ATTACK, 0.8);
          break;
        case "party":
          strokes.ring(x, z, s * 1.2, 0.07 * s, ATTACK, 0.7);
          break;
      }
    }
  }
  /** Rings where an order was just given, and wider ones where a town has just fallen. */
  private pinged(w: number) {
    const { strokes } = this;
    const now = performance.now();
    for (const { x, z, at, town, foe } of this.desk.pings) {
      const t = (now - at) / (town ? 1600 : 650);
      if (t >= 1) continue;
      const out = 1 - (1 - t) ** 3;
      const colour = town ? (foe ? ATTACK : FLOW) : foe ? PENCIL.attack : FLOW;
      const far = town ? 3.4 : 0.9;
      strokes.ring(x, z, (0.25 + out * far) * w, 0.09 * w * (1 - t * 0.6), colour, (1 - t) * 0.95);
      if (town) strokes.ring(x, z, (0.2 + out * far * 0.6) * w, 0.05 * w, colour, (1 - t) * 0.7);
      else strokes.ring(x, z, (1.1 - out * 0.8) * w, 0.05 * w, colour, 1 - t);
    }
  }

  /** The way a unit takes from where it is now, or nothing if it is not going anywhere. */
  private path(u: Unit): Spot[] {
    const { ways } = this;
    const at = this.army.units.get(u.id);
    if (!at || u.goal < 0) {
      ways.delete(u.id);
      return [];
    }
    let known = ways.get(u.id);
    if (!known || known.goal !== u.goal || known.hex !== u.hex) {
      const way = this.spots(this.desk.session.core.plan(u.id, u.goal)?.way ?? []);
      known = { goal: u.goal, hex: u.hex, way, move: known?.move ?? 0, pace: known?.pace ?? 0 };
      ways.set(u.id, known);
    }
    if (known.way.length < 2) return [];
    return soften([[at.x, at.z], ...known.way.slice(1, -1), this.grid.centre(u.goal)]);
  }

  /** What the computer's generals have in mind: a faint line from each unit to where it should be. */
  private minds(w: number) {
    for (const m of this.desk.drawn())
      for (const n of m.notes) {
        const [a, b] = [this.grid.centre(n.hex), this.grid.centre(n.post)] as [Spot, Spot];
        const colour = n.why === "strikes" ? MIND.attack : MIND.move[m.side];
        if (n.hex === n.post) {
          this.strokes.ring(a[0], a[1], 0.72 * w, 0.09 * w, colour, 0.95);
          continue;
        }
        this.strokes.line([a, b], 0.24 * w, "#fff6e0", 0.8);
        this.strokes.line([a, b], 0.12 * w, colour, 0.95);
        this.strokes.arrow(a, b, 0.5 * w, colour, 0.95);
      }
  }
  /** Where a unit is going: a solid line, with beats that run as fast as it does and stop when it stops. */
  private intent(u: Unit, w: number, dt: number) {
    const { session, picked } = this.desk;
    const { strokes } = this;
    const at = this.army.units.get(u.id);
    const way = this.path(u);
    const known = this.ways.get(u.id);
    if (!at || !known || way.length < 2) return;
    const strong = picked.includes(u.id);
    const foe = [...session.units.values()].some((e) => e.side !== u.side && e.hex === u.goal);
    const colour = foe ? PENCIL.attack : PENCIL.move[u.side];
    const [gx, gz] = this.grid.centre(u.goal);
    known.pace += (at.pace - known.pace) * Math.min(1, dt * 3);
    known.move += Math.min(known.pace * BEAT, FASTEST) * w * dt;
    const wide = (strong ? 0.13 : 0.075) * w;
    const alpha = strong ? 0.95 : picked.length ? 0.45 : 0.7;
    const pulse = known.pace > IDLE ? { gap: 1.6 * w, move: known.move } : undefined;
    strokes.line(way, wide, colour, pulse ? alpha : alpha * 0.55, pulse);
    strokes.arrow(way[Math.max(0, way.length - 3)], way[way.length - 1], wide * 3.4, colour, alpha);
    if (!strong) return;
    strokes.target(gx, gz, 0.42 * w, colour, 0.95);
    if (u.last < 0) return;
    // The stops after this one.
    const stops = [u.goal, u.next, ...(u.last === u.next ? [] : [u.last])];
    const spots = stops.map((h) => this.grid.centre(h) as Spot);
    strokes.line(spots, 0.07 * w, colour, 0.5);
    strokes.target(...this.grid.centre(u.last), 0.3 * w, colour, 0.8);
  }

  /** A broad arrow with small ones running along it. `move` is null when nothing flows. */
  private flow(
    a: Place,
    b: Place,
    wide: number,
    w: number,
    colour: string,
    alpha: number,
    move: number | null,
  ) {
    const way = bow(a, b, 0.42 * w);
    this.strokes.sweep(way, wide * 1.5, "#2a1a12", alpha * 0.3);
    this.strokes.sweep(way, wide, colour, alpha * (move === null ? 0.35 : 0.62));
    if (move !== null) this.strokes.chevrons(way, wide * 0.5, 1.15 * w, move, PICK, alpha);
  }
  /** Units that were just thrown out: from where, and which way they went. */
  private routs(time: number, w: number) {
    const { session } = this.desk;
    for (const u of session.units.values()) {
      const from = session.fleeing(u);
      const at = this.army.units.get(u.id);
      if (!from || !at || (!u.seen && u.fuel < 0) || Math.hypot(at.x - from.x, at.z - from.z) < 0.4) continue;
      this.strokes.sweep(bow(from, at, 0), 0.42 * w, PENCIL.move[u.side], 0.75);
      this.strokes.chevrons(bow(from, at, 0), 0.13 * w, 0.6 * w, time * w * 1.6, PICK, 0.8);
      this.strokes.ring(from.x, from.z, 0.34 * w, 0.06 * w, PENCIL.move[u.side], 0.6);
    }
  }
  /** The airfields in use, how full they are, and what our bombers go for. */
  private airfields(w: number) {
    const { session } = this.desk;
    for (const f of session.airfields) {
      const many = f.fighters + f.bombers;
      if (f.hex < 0 || many < 5) continue;
      const r = (0.3 + Math.min(many / 200, 1) * 0.35) * w;
      this.strokes.ring(f.x, f.z, r, 0.09 * w, PENCIL.move[f.side], 0.9);
    }
    for (const t of session.targets) this.strokes.target(t.x, t.z, 0.45 * w, ATTACK, t.chosen ? 0.95 : 0.5);
  }
  /** Where the wings go, while their panel is open. */
  private sorties(time: number, w: number) {
    for (const f of this.flights.aloft) {
      if (!f.own) continue;
      const colour = f.job === "cover" || f.job === "recon" ? SKY : ATTACK;
      this.flow(f.home, f.goal, 0.2 * w, w, colour, 0.8, time * w * 2);
      this.strokes.ring(f.goal.x, f.goal.z, 0.5 * w, 0.05 * w, colour, 0.8);
    }
  }
  /** Where the ships go, while their panel is open: the more tons, the broader. */
  private lanes(time: number, w: number) {
    const { towns } = this.desk.session;
    for (const [town, l] of this.convoys.lanes) {
      const { side, ships } = towns[town];
      if (side !== 0 || ships < 0.02) continue;
      const from = { x: l.x + l.dx * l.long, z: l.z + l.dz * l.long };
      this.flow(from, l, (0.16 + ships * 0.4) * w, w, SKY, 0.9, time * w * 0.8);
    }
  }
  /** What keeps a picked unit going: a flow from the port, dump by dump, to where it stands. */
  private lifeline(u: Unit, time: number, w: number) {
    const at = this.army.units.get(u.id);
    if (!at || u.fuel < 0) return;
    const route = this.desk.session.route(u);
    if (!route.length)
      return this.strokes.ring(at.x, at.z, 0.7 * w, 0.05 * w, ATTACK, 0.6 + Math.sin(time * 5) * 0.35);
    route.forEach((d, i) => {
      const to = i ? route[i - 1] : at;
      const runs = !i || route[i - 1].have > 0;
      this.flow(d, to, 0.24 * w, w, FLOW, 0.95, runs ? time * w : null);
      this.strokes.ring(d.x, d.z, 0.3 * w, 0.05 * w, FLOW, 0.85);
    });
  }

  /** Arcs from each dump to the ones that load there. They are as wide as the trucks on them. */
  private supply(time: number, w: number) {
    const { session } = this.desk;
    for (const d of session.dumps.values()) {
      if (d.side !== session.side && !session.watching) continue;
      this.strokes.ring(d.x, d.z, 0.34 * w, 0.06 * w, d.priority ? FLOW : "#8b8578", 0.9);
      const from = session.dumps.get(d.source);
      if (!from || d.priority === 0) continue;
      this.flow(from, d, (0.14 + Math.min(d.have, 10) * 0.03) * w, w, FLOW, 0.9, d.have ? time * w : null);
    }
    for (const u of session.mine) {
      const d = session.dumps.get(u.dump);
      const at = this.army.units.get(u.id);
      if (!at) continue;
      if (d)
        this.strokes.line(
          [
            [at.x, at.z],
            [d.x, d.z],
          ],
          0.03 * w,
          PICK,
          0.7,
        );
      else this.strokes.ring(at.x, at.z, 0.66 * w, 0.05 * w, ATTACK, 0.6 + Math.sin(time * 5) * 0.35);
    }
    for (const c of session.columns)
      if (c.side !== session.side && !session.watching)
        this.strokes.ring(c.x, c.z, 0.25 * w, 0.04 * w, SIDE[c.side], 0.9);
  }
}
