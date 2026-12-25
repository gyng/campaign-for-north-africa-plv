// Which miniatures stand for a unit, and where each of them belongs in its formation.
import { forceOf, nth, unitHas } from "../data/forces.ts";
import type { Nation } from "../data/look.ts";
import { TANKS_IN } from "../data/made/forces.ts";
import type { Unit } from "../sim/session.ts";
import type { Theatre, UnitKind } from "../sim/core.ts";
import type { ModelName } from "./models.ts";

export type Kind = "tank" | "car" | "men" | "truck" | "gun" | "at";
export type Post = { kind: Kind; n: number; model: ModelName };
/** Forward, to the right, and whether it is towed behind the one before. */
export type Slot = { f: number; r: number; towed?: boolean };

const FOOT = 2;
const ARMOUR = 0;
const RECON = 3;

/** The tank for place `n`. The sim has one sort for a unit, which may be a mix. */
const tankOf = (country: string, name: string, n: number): ModelName =>
  nth(TANKS_IN[country]?.[name] ?? "a13", n);
/** The lorries that bring a side its supplies. */
export const truckOf = (nation: Nation, id: number, { key }: Theatre, day: string): ModelName =>
  nth(forceOf(key, nation, day).supply ?? "cmp", id);
/** What guards, and what attacks what is on the ground. */
export function airOf(
  nation: Nation,
  { key }: Theatre,
  day: string,
): { fighter: ModelName; bomber: ModelName } {
  const { fighter = "hurricane", bomber = fighter } = forceOf(key, nation, day);
  return { fighter, bomber };
}

/** The most telling miniatures come first, so a few of them still look like the unit. */
export function roster(u: Unit, kind: UnitKind, tank: string, { key }: Theatre, day: string): Post[] {
  const has = unitHas(key, kind, day, u.arm);
  const some = (v: number, each: number, most: number) => (v > 0.5 ? Math.min(Math.ceil(v / each), most) : 0);
  const count: [Kind, number, (n: number) => ModelName][] = [
    ["tank", some(u.tanks, 5, 6), (n) => tankOf(key, tank, n)],
    [
      "men",
      some(u.men, u.arm === FOOT ? 3 : 4, u.arm === FOOT ? 9 : u.arm === ARMOUR ? 3 : 6),
      () => "axisWalker",
    ],
    ["car", some(u.cars, 2, 2), (n) => nth(has.car ?? "marmon", n)],
    ["truck", has.trucks ?? (u.arm === FOOT ? 1 : some(u.men, 8, 2)), (n) => nth(has.truck ?? "cmp", n)],
    ["gun", some(u.guns, 3, 2), (n) => nth(has.gun ?? "pounder25", n)],
    ["at", some(u.at, 3, 2), (n) => nth(has.at ?? "pounder2", n)],
  ];
  // One of its own sort leads: a lorry for men in lorries, an armoured car for scouts.
  const lead: Kind = u.arm === ARMOUR ? "tank" : u.arm === FOOT ? "men" : u.arm === RECON ? "car" : "truck";
  count.sort((a, b) => Number(b[0] === lead) - Number(a[0] === lead));
  const list: Post[] = [];
  for (let n = 0; n < 9; n++)
    for (const [kind, many, model] of count) if (n < many) list.push({ kind, n, model: model(n) });
  return list;
}
/** Man `n` of a unit. Rows with a day do not count here. */
export function manOf(
  unit: UnitKind,
  n: number,
  fights: boolean,
  { key }: Theatre,
  rides = false,
): ModelName {
  const { man = "allied", rider, horses } = unitHas(key, unit);
  if (rides && rider && (horses || !fights)) return rider;
  return `${nth(man, n)}${!fights ? "Walker" : n % 4 === 1 ? "Team" : "Kneeler"}` as ModelName;
}

/** Numbers of one's own for each unit and post, so no line is quite straight. */
export const odd = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};
const ORDER: Kind[] = ["car", "tank", "men", "truck", "gun", "at"];
const sorted = (posts: Post[]) =>
  posts.toSorted((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.n - b.n);

/** Loose rows, for a halt and for open desert. */
export function block(posts: Post[]): Map<Post, Slot> {
  const rows: { of: Post[]; deep: number; gap: number }[] = [];
  let last = "";
  for (const p of sorted(posts)) {
    const sort = p.kind === "men" ? "men" : p.kind === "tank" || p.kind === "car" ? "front" : "rear";
    const row = rows.at(-1);
    if (row && last === sort && row.of.length < (sort === "men" ? 6 : 4)) row.of.push(p);
    else rows.push({ of: [p], deep: sort === "men" ? 0.2 : 0.33, gap: sort === "men" ? 0.15 : 0.28 });
    last = sort;
  }
  const all = rows.reduce((sum, r) => sum + r.deep, 0);
  const made = new Map<Post, Slot>();
  let f = all / 2;
  rows.forEach(({ of, deep, gap }, i) => {
    f -= deep / 2;
    of.forEach((p, k) => made.set(p, { f, r: (k - (of.length - 1) / 2) * gap + (i % 2) * 0.09 - 0.045 }));
    f -= deep / 2;
  });
  return made;
}
/** A column on a road: tanks and lorries one behind the other on both sides of it, guns in tow. */
export function column(posts: Post[]): Map<Post, Slot> {
  const guns = posts.filter((p) => p.kind === "gun" || p.kind === "at");
  const made = new Map<Post, Slot>();
  let f = 0.35;
  let men = 0;
  for (const p of sorted(posts)) {
    if (guns.includes(p)) continue;
    if (p.kind === "men") {
      made.set(p, { f, r: men++ % 2 ? 0.07 : -0.07 });
      f -= men % 2 ? 0.02 : 0.11;
      continue;
    }
    const r = made.size % 2 ? 0.045 : -0.045;
    made.set(p, { f, r });
    f -= 0.31;
    const gun = p.kind === "truck" ? guns.shift() : undefined;
    if (gun) {
      made.set(gun, { f: f + 0.06, r, towed: true });
      f -= 0.24;
    }
  }
  for (const p of guns) {
    // One on a lorry drives itself.
    made.set(p, { f, r: 0, towed: p.model !== "lewisLorry" });
    f -= 0.25;
  }
  const squeeze = Math.min(1, 2.4 / (0.35 - f));
  for (const s of made.values()) s.f = 0.35 - (0.35 - s.f) * squeeze;
  return made;
}
/** A line facing the enemy: tanks and men in front, anti-tank guns on the wings, field guns and one lorry behind. */
export function line(posts: Post[]): Map<Post, Slot> {
  const made = new Map<Post, Slot>();
  const of = (kind: Kind) => posts.filter((p) => p.kind === kind);
  const spread = (list: Post[], f: number, gap: number, shift = 0) =>
    list.forEach((p, i) => {
      const r = (i - (list.length - 1) / 2) * gap + shift;
      made.set(p, { f: f - r * r * 0.12, r });
    });
  const tanks = of("tank");
  const first = tanks.length > 4 ? Math.ceil(tanks.length / 2) : tanks.length;
  spread(tanks.slice(0, first), 0.26, 0.31);
  spread(tanks.slice(first), 0, 0.31, 0.15);
  spread(of("men"), tanks.length ? 0.16 : 0.26, tanks.length ? 0.27 : 0.15, tanks.length ? 0.13 : 0);
  of("at").forEach((p, i) => made.set(p, { f: 0.12, r: (i % 2 ? -1 : 1) * (tanks.length ? 0.74 : 0.6) }));
  of("car").forEach((p, i) => made.set(p, { f: 0.06, r: (i % 2 ? 1 : -1) * 0.84 }));
  spread(of("gun"), -0.3, 0.42);
  spread(of("truck").slice(0, 1), -0.56, 0.36, 0.12);
  return made;
}
