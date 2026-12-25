// The worst things wrong right now, for the Issues list. One line for each unit, dump or town, the gravest first.
import { isThin, shortest } from "../data/stock.ts";
import { isWild } from "../data/wild.ts";
import { dayOf, days, mention, nearest, whereabouts } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { type Good, relief } from "./chain.ts";
import type { Desk } from "./desk.ts";
import { planOf, steps } from "./steps.ts";
import { wildIssues } from "./wild.ts";

export type Issue = { id: string; title: string; how: string; grave: number; go: () => void };
export const MOST = 5;
/** Steps of difference at which a fight is as good as lost. */
const LOSING = 5;
const [LOW, EMPTY] = [0.15, 0.03];
/** Hexes from which an enemy can walk into a town. */
const CLOSE = 3.5;
/** Hexes from any enemy at which a unit is of no use, how many of them are worth a word, and from which stage. */
const [REAR, MANY, SETTLED] = [16, 2, 3];
const CARRIED = [
  ["fuel", "fuel", "It cannot move"],
  ["ammo", "ammunition", "It can hardly fight"],
  ["stores", "food", "It loses cohesion"],
  ["water", "water", "It fights at half strength"],
] as const;

export function issues(desk: Desk): Issue[] {
  const { session } = desk;
  if (isWild(session)) return wildIssues(desk);
  const { catalog, towns, side } = session;
  const out: Issue[] = [];
  const unit = (u: Unit): (Omit<Issue, "id" | "go"> & { go?: () => void }) | null => {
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
    // A click goes to the dump that something can be done about.
    const wait = (good: Good) => {
      const { how, dump } = relief(session, u, good);
      return { how, go: dump && (() => (desk.pickDump(dump.id), desk.goTo(dump.x, dump.z))) };
    };
    for (const [k, what, so] of CARRIED)
      if (u[k] < EMPTY) {
        const { how, go } = wait(k);
        return { title: `${name} is out of ${what}`, how: `${so}. ${how}`, go, grave: 90 };
      }
    if (u.cohesion < catalog.brokenAt / 2)
      return {
        title: `${name} is worn out`,
        how: `At ${catalog.brokenAt} cohesion it breaks. Halt it to rest.`,
        grave: 70,
      };
    for (const [k, what] of CARRIED)
      if (u[k] < LOW) return { title: `${name} is low on ${what}`, ...wait(k), grave: 60 };
    return reach ? { title: `${name} gets no supply`, how: reach, grave: 40 } : null;
  };
  for (const u of session.mine) {
    const bad = unit(u);
    if (bad)
      out.push({ id: `u${u.id}`, ...bad, go: bad.go ?? (() => (desk.pick(u.id), desk.goTo(u.x, u.z))) });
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
    const goods = CARRIED[short.row][1];
    out.push({
      id: `d${d.id}`,
      title: `Dump ${whereabouts(session, d)} is short of ${goods}`,
      how: `${days(short.days)} left for ${d.units === 1 ? "the unit" : `the ${d.units} units`} it feeds. ${d.have < d.want ? "It needs more trucks." : "The dump behind it may be empty."}`,
      grave: 50 - short.days * 10 + d.units,
      go: () => (desk.pickDump(d.id), desk.goTo(d.x, d.z)),
    });
  }
  // Divisions that nobody has thought of since they landed.
  const foes = [
    ...towns.filter((t) => t.side === 1 - side),
    ...[...session.units.values()].filter((u) => u.side !== side && u.seen),
  ];
  const idle = session.mine.filter(
    (u) =>
      !u.delegated &&
      u.goal < 0 &&
      u.cohesion >= 0 &&
      !foes.some((f) => Math.hypot(f.x - u.x, f.z - u.z) < REAR),
  );
  if (session.hud.stage >= SETTLED && idle.length >= MANY)
    out.push({
      id: "idle",
      title: `${idle.length} units stand far behind the front`,
      how: `${mention(idle[0].id)} is the first of them. A click picks them all. Send them up, or press T and their commanders will.`,
      grave: 35,
      go: () => (desk.pickAll(idle.map((u) => u.id)), desk.goTo(idle[0].x, idle[0].z)),
    });
  // Half the war is over, and what it is about is still not done.
  const { stages, goal } = session.scene;
  const ahead = session.hud.over ? 0 : stages - session.hud.stage;
  const winning = steps(desk).goal.have > 0;
  const place = planOf(session)?.key;
  const at = catalog.towns.findIndex((t) => t.key === place);
  if (at >= 0 && towns[at].side !== side && !winning && ahead > 0 && ahead < stages / 2)
    out.push({
      id: "goal",
      title: `${dayOf(ahead)} days are left`,
      how: `${goal[side === 1 ? 1 : 0]}. ${catalog.towns[at].name} is still in enemy hands.`,
      grave: ahead < stages / 4 ? 75 : 45,
      go: () => desk.goTo(towns[at].x, towns[at].z),
    });
  return out.sort((a, b) => b.grave - a.grave || a.id.localeCompare(b.id));
}
