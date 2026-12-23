// Which miniatures stand for a unit, and where each of them belongs in its formation.
import type { Nation } from "../data/look.ts";
import type { Unit } from "../sim/session.ts";
import type { ModelName } from "./models.ts";

export type Kind = "tank" | "car" | "men" | "truck" | "gun" | "at";
export type Post = { kind: Kind; n: number; model: ModelName };
/** Forward, to the right, and whether it is towed behind the one before. */
export type Slot = { f: number; r: number; towed?: boolean };

/** Lorries, guns, anti-tank guns and armoured cars of each nation. */
type Kit = Record<Nation, ModelName>;
const TRUCK: Kit = {
  german: "opel",
  italian: "lancia",
  commonwealth: "cmp",
  japanese: "opel",
  american: "cmp",
  chinese: "opel",
  soviet: "gazAa",
};
const GUN: Kit = {
  german: "lefh18",
  italian: "lefh18Italian",
  commonwealth: "pounder25",
  japanese: "lefh18",
  american: "pounder25",
  chinese: "lefh18",
  soviet: "f22",
};
const AT: Kit = {
  german: "pak38",
  italian: "gun47",
  commonwealth: "pounder2",
  japanese: "gun47",
  american: "pak38",
  chinese: "gun47",
  soviet: "gun45",
};
const CAR: Kit = {
  german: "sdkfz222",
  italian: "sdkfz222",
  commonwealth: "marmon",
  japanese: "sdkfz222",
  american: "marmon",
  chinese: "sdkfz222",
  soviet: "ba10",
};
/** Who guards, and who attacks what is on the ground. */
export const AIR: Record<Nation, { fighter: ModelName; bomber: ModelName }> = {
  german: { fighter: "bf109", bomber: "stuka" },
  italian: { fighter: "bf109", bomber: "stuka" },
  commonwealth: { fighter: "hurricane", bomber: "hurricane" },
  japanese: { fighter: "bf109", bomber: "stuka" },
  american: { fighter: "hurricane", bomber: "hurricane" },
  chinese: { fighter: "hurricane", bomber: "hurricane" },
  soviet: { fighter: "i16", bomber: "il2" },
};
const FOOT = 2;
const ARMOUR = 0;
const RECON = 3;

function tankOf(name: string, n: number): ModelName {
  if (/panzer/i.test(name)) return n % 4 === 3 ? "panzer4" : "panzer3";
  if (/m13/i.test(name)) return "m13";
  if (/crusader/i.test(name)) return "crusader";
  if (/matilda/i.test(name)) return "matilda";
  if (/valentine/i.test(name)) return "valentine";
  if (/stuart/i.test(name)) return "stuart";
  if (/grant/i.test(name)) return n % 3 === 2 ? "stuart" : "grant";
  if (/sherman/i.test(name)) return n % 3 === 2 ? "crusader" : "sherman";
  if (/t-34/i.test(name)) return n % 3 === 2 ? "kv1" : "t34";
  if (/bt-7/i.test(name)) return "bt7";
  return n % 3 === 2 ? "a10" : "a13";
}
/** The lorries of a supply column. In Africa every second Axis one was Italian. */
export const truckOf = (nation: Nation, id: number, look: string): ModelName =>
  nation === "german" && look === "desert" && id % 2 ? "lancia" : TRUCK[nation];

/** The most telling miniatures come first, so a few of them still look like the unit. */
export function roster(u: Unit, nation: Nation, tank: string, look = "desert"): Post[] {
  const some = (v: number, each: number, most: number) => (v > 0.5 ? Math.min(Math.ceil(v / each), most) : 0);
  // On foot in Russia, the German army had horses for most of its wagons and guns.
  const drawn = nation === "german" && u.arm === FOOT && look === "steppe";
  const cart: ModelName = drawn ? "wagon" : TRUCK[nation];
  const count: [Kind, number, (n: number) => ModelName][] = [
    ["tank", some(u.tanks, 5, 6), (n) => tankOf(tank, n)],
    [
      "men",
      some(u.men, u.arm === FOOT ? 3 : 4, u.arm === FOOT ? 9 : u.arm === ARMOUR ? 3 : 6),
      () => "axisWalker",
    ],
    ["car", some(u.cars, 2, 2), () => CAR[nation]],
    ["truck", drawn ? 2 : u.arm === FOOT ? 1 : some(u.men, 8, 2), () => cart],
    ["gun", some(u.guns, 3, 2), () => GUN[nation]],
    ["at", some(u.at, 3, 2), () => AT[nation]],
  ];
  // One of its own sort leads: a lorry for men in lorries, an armoured car for scouts.
  const lead: Kind = u.arm === ARMOUR ? "tank" : u.arm === FOOT ? "men" : u.arm === RECON ? "car" : "truck";
  count.sort((a, b) => Number(b[0] === lead) - Number(a[0] === lead));
  const list: Post[] = [];
  for (let n = 0; n < 9; n++)
    for (const [kind, many, model] of count) if (n < many) list.push({ kind, n, model: model(n) });
  return list;
}
export function manOf(nation: Nation, n: number, fights: boolean): ModelName {
  const who = nation === "commonwealth" ? "allied" : nation === "soviet" ? "soviet" : "axis";
  return `${who}${!fights ? "Walker" : n % 4 === 1 ? "Team" : "Kneeler"}` as ModelName;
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
    made.set(p, { f, r: 0, towed: true });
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
