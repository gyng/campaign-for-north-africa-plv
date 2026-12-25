// What a commander was given to do and what they make of it, in words, with the numbers that decided it.
import { isWild, wildWhy } from "../data/wild.ts";
import { WHY, nearest, percent } from "../data/words.ts";
import type { Grid } from "../sim/hex.ts";
import type { Mind, Note, Session } from "../sim/session.ts";
import { chance } from "./odds.ts";

/** Where a hex is, in words. */
export function place(s: Session, grid: Grid, hex: number) {
  const [x, z] = grid.centre(hex);
  const { name } = nearest(s, { x, z });
  return s.towns.some((t) => t.hex === hex) ? name : `near ${name}`;
}

/** The place that a unit was given, as a task. */
export function task(s: Session, grid: Grid, side: number, hex: number, now = -1) {
  const town = s.towns.findIndex((t) => t.hex === hex);
  if (town >= 0 && isWild(s))
    return `${side ? (s.catalog.towns[town].oasis ? "Drink at" : "Eat at") : "Watch"} ${s.catalog.towns[town].name}`;
  if (town >= 0) return `${s.towns[town].side === side ? "Hold" : "Take"} ${s.catalog.towns[town].name}`;
  return hex === now ? "Stay in place" : `Stand ${place(s, grid, hex)}`;
}

/** What a unit lacks most, if we can look into its trucks. The limits are those of brain.rs. */
function lacks(s: Session, id: number) {
  const u = s.units.get(id);
  if (!u || u.fuel < 0) return "";
  const short = [
    u.ammo < 0.5 && `shells ${percent(u.ammo)}`,
    u.burns > 0 && u.fuel < 0.35 && `fuel ${percent(u.fuel)}`,
    u.stores < 0.2 && `stores ${percent(u.stores)}`,
  ];
  return short.filter(Boolean).join(", ");
}

/** The decision, and what was behind it. */
export function thought(s: Session, grid: Grid, n: Note): [does: string, because: string] {
  const points = (v: number) => Math.round(v);
  const at = () => place(s, grid, n.post);
  const wild = wildWhy(s, s.catalog.units[n.row].side, n.why, at());
  if (wild) return [wild, ""];
  switch (n.why) {
    case "goes":
      return ["On its way", ""];
    case "strikes":
      return [`Attacks ${at().replace(/^(?!near)/, "at ")}`, chance(n.has)[0].toLowerCase()];
    case "breaksOff":
      return ["Broke off its attack", chance(n.has)[0].toLowerCase()];
    case "fallsBack":
      return [
        `Falls back to ${at().replace(/^near /, "")}`,
        `${points(n.needs)} enemy points close by, ${points(n.has)} of ours`,
      ];
    case "gathers":
      return ["Waits for others", `it has ${points(n.has)} points, and the town ${points(n.needs)}`];
    case "waits":
      return ["Waits for supplies", lacks(s, n.id)];
    case "rests":
      return ["Rests", "worn out, or nearly out of shells"];
    case "stands":
      return ["Stands by", "close enough, there is no room or need to go in"];
    default:
      return [WHY[n.why][1], ""];
  }
}

/** Why the general gave a unit that place. */
export function given(s: Session, m: Mind, n: Note) {
  if (isWild(s)) return "";
  const town = s.towns.findIndex((t) => t.hex === n.task);
  if (m.keeps.some((k) => k.town === town))
    return m.keep.includes(town) ? "the enemy needs it to win" : "the enemy is close to it";
  if (m.mood === "sits") return "orders are to stay for now";
  if (m.mood === "buildsUp") return "to gather strength for the next push";
  if (m.mood === "weak")
    return `too weak to go forward: ${Math.round(m.free)} attack points, and ${Math.round(m.dare)} are needed`;
  if (m.take.includes(town))
    return m.now < 0 && m.best > 0 ? "we need it to win" : "it makes for a better end";
  return m.wants.some((w) => w.town === town) ? "on the way, or worth having" : "";
}
