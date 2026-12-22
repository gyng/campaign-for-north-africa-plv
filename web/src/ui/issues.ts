// The worst things wrong right now, for the Issues list. One line for each unit, dump or town, the gravest first.
import { isThin, shortest } from "../data/stock.ts";
import { days, mention, nearest, whereabouts } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import type { Desk } from "./desk.ts";

export type Issue = { id: string; title: string; how: string; grave: number; go: () => void };
export const MOST = 5;
/** Steps of difference at which a fight is as good as lost. */
const LOSING = 5;
const [LOW, EMPTY] = [0.15, 0.03];
/** Hexes from which an enemy can walk into a town. */
const CLOSE = 3.5;
const CARRIED = [
  ["fuel", "fuel", "It cannot move"],
  ["ammo", "ammunition", "It can hardly fight"],
  ["water", "water", "It fights at half strength"],
  ["stores", "food", "It loses cohesion"],
] as const;

export function issues(desk: Desk): Issue[] {
  const { session } = desk;
  const { catalog, towns, side } = session;
  const out: Issue[] = [];
  const unit = (u: Unit): Omit<Issue, "id" | "go"> | null => {
    const name = mention(u.id);
    if (catalog.states[u.state] === "broken")
      return { title: `${name} has broken`, how: "Move it away from the enemy and let it rest.", grave: 100 };
    const fight = session.fightOf(u);
    if (fight?.rounds) {
      const edge = fight.side === u.side ? fight.edge : -fight.edge;
      if (edge < -LOSING)
        return {
          title: `${name} is losing its fight`,
          how:
            fight.side === u.side ? "Call the attack off, or send help." : "Send help, or let it fall back.",
          grave: 80 - edge,
        };
    }
    const reach = u.dump < 0 ? `Out of reach of any dump. Take it towards ${nearest(session, u).name}.` : "";
    const wait = reach || "Its dump is in reach. Put that dump first in line for trucks.";
    for (const [k, what, so] of CARRIED)
      if (u[k] < EMPTY) return { title: `${name} is out of ${what}`, how: `${so}. ${wait}`, grave: 90 };
    if (u.cohesion < catalog.brokenAt / 2)
      return {
        title: `${name} is worn out`,
        how: `At ${catalog.brokenAt} cohesion it breaks. Halt it to rest.`,
        grave: 70,
      };
    for (const [k, what] of CARRIED)
      if (u[k] < LOW) return { title: `${name} is low on ${what}`, how: wait, grave: 60 };
    return reach ? { title: `${name} gets no supply`, how: reach, grave: 40 } : null;
  };
  for (const u of session.mine) {
    const bad = unit(u);
    if (bad) out.push({ id: `u${u.id}`, ...bad, go: () => (desk.pick(u.id), desk.goTo(u.x, u.z)) });
  }
  towns.forEach((t, i) => {
    if (t.side !== side || !catalog.towns[i].port) return;
    const near = (u: Unit, far: number) => Math.hypot(u.x - t.x, u.z - t.z) < far;
    const all = [...session.units.values()];
    if (
      !all.some((u) => u.side !== side && u.seen && near(u, CLOSE)) ||
      all.some((u) => u.side === side && near(u, 1.2))
    )
      return;
    const { name } = catalog.towns[i];
    out.push({
      id: `t${i}`,
      title: `${name} stands open`,
      how: "The enemy is near, and nobody holds the port.",
      grave: 85,
      go: () => desk.goTo(t.x, t.z),
    });
  });
  for (const d of session.dumps.values()) {
    if (d.side !== side || !isThin(d)) continue;
    const short = shortest(d);
    const goods = catalog.goods[short.row].toLowerCase();
    out.push({
      id: `d${d.id}`,
      title: `Dump ${whereabouts(session, d)} is short of ${goods}`,
      how: `${days(short.days)} left for ${d.units === 1 ? "the unit" : `the ${d.units} units`} it feeds. ${d.have < d.want ? "It needs more trucks." : "The dump behind it may be empty."}`,
      grave: 50 - short.days * 10 + d.units,
      go: () => (desk.pickDump(d.id), desk.goTo(d.x, d.z)),
    });
  }
  return out.sort((a, b) => b.grave - a.grave || a.id.localeCompare(b.id));
}
