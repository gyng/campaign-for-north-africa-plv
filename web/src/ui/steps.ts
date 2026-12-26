// What the player could do next, as chains of single actions. The first chain teaches the basics. After it
// the player picks which to follow. It reads the war, so nothing done early is ever asked for.
import { CHAINS, PHASES, PLANS, type Plan, TODO, TOWNS, TROUBLE } from "../data/todo.ts";
import { isWild } from "../data/wild.ts";
import { date, mention } from "../data/words.ts";
import type { Session, Unit } from "../sim/session.ts";
import { relief } from "./chain.ts";
import type { Desk } from "./desk.ts";
import { wildSteps } from "./wild.ts";

export type Step = {
  id: string;
  title: string;
  /** How to do it, shown for the first open one. */
  how: string;
  have: number;
  want: number;
  where?: { x: number; z: number };
  /** The control that lights up, by its `data-for`. */
  lights?: string;
};
export type Chain = { id: keyof typeof CHAINS; title: string; why: string; steps: Step[] };
export type Todo = {
  /** Cannot wait, whichever chain is in hand. */
  trouble: Step[];
  first: Chain;
  /** The rest that can be started now, the most useful first. */
  more: Chain[];
  goal: Step;
};
/** Below this a unit wants rest, as a share of the way to breaking. */
const SHAKY = 0.5;
const LOW = 0.12;
/** Stages before there is anything to fight back with. */
const FRESH = 5;
/** Hexes beyond a town from which a unit counts as too far forward. */
const AHEAD = 8;

/** What the player's side is asked to do here, if anything. */
export function planOf(s: Session): Plan | undefined {
  const { key } = s.catalog.scenarios[s.scenario];
  const side = s.side === 1 ? 1 : 0;
  return PHASES[key]?.[side].findLast((p) => p.from <= s.hud.stage) ?? PLANS[key]?.[side];
}
const put = (text: string, ...words: string[]) => words.reduce((t, w) => t.replaceAll("{}", w), text);

export function steps(desk: Desk): Todo {
  const { session, seen } = desk;
  if (isWild(session)) return wildSteps(desk);
  const { catalog, towns, hud, mine } = session;
  const axis = session.side === 0;
  const plan = planOf(session);
  /** What was done in one phase of a long war can be asked again in the next. */
  const phase = plan && "from" in plan ? `@${plan.from}` : "";
  const at = (key: string) => catalog.towns.findIndex((t) => t.key === key);
  const town = (key: string) => towns[at(key)];
  const name = (key: string) => catalog.towns[at(key)].name;
  const held = (key: string) => town(key).side === session.side;
  const near = (key: string, far: number) => {
    const t = town(key);
    return mine.filter((u) => Math.hypot(u.x - t.x, u.z - t.z) <= far + 0.6).length;
  };
  const step = (id: keyof typeof TODO, have: number | boolean, want = 1, more: Partial<Step> = {}): Step => ({
    id,
    title: TODO[id][0],
    how: TODO[id][1],
    have: Math.min(want, Number(have)),
    want,
    ...more,
  });
  /** A step about one town, whose name goes into the words. */
  const about = (
    id: keyof typeof TODO,
    key: string,
    have: number | boolean,
    want = 1,
    lights?: string,
  ): Step => ({
    ...step(id, have, want, { where: town(key), lights }),
    id: `${id}-${key}${phase}`,
    title: put(TODO[id][0], name(key)),
    how: put((id === "take" && TOWNS[key]) || TODO[id][1], name(key)),
  });
  const take = (key: string) => about("take", key, held(key));
  const chain = (id: keyof typeof CHAINS, list: Step[], said: Partial<Chain> = {}): Chain => ({
    id,
    ...CHAINS[id],
    ...said,
    steps: list,
  });

  const lead = mine[0];
  const last = () => {
    if (!plan?.first) return [];
    const [way, key] = plan.first;
    if (way === "take") return [take(key)];
    // Whoever stands furthest out towards the enemy.
    const out = (u: Unit) => (axis ? u.x - town(key).x : town(key).x - u.x);
    const forward = mine.filter((u) => out(u) > AHEAD).sort((a, b) => out(b) - out(a))[0];
    return [about("back", key, !forward || forward.goal >= 0)];
  };
  const first = chain("first", [
    step("pick", seen.has("select"), 1, { where: lead }),
    step("move", seen.has("move")),
    step("several", seen.has("several")),
    ...last(),
  ]);

  const front = [...session.dumps.values()]
    .filter((d) => d.side === session.side)
    .sort((a, b) => (axis ? b.x - a.x : a.x - b.x))[0];
  const supply = chain("supply", [
    step("supply", seen.has("supply"), 1, { lights: "supply" }),
    step("dump", seen.has("dump"), 1, { where: front }),
    step("priority", seen.has("priority"), 1, { where: front, lights: "priority" }),
    ...(axis && hud.atSea > 0 ? [step("ships", seen.has("ships"), 1, { lights: "ships" })] : []),
  ]);
  const others = [
    supply,
    chain("lead", [
      step("queue", seen.has("queue")),
      step(
        "group",
        desk.groups.some((g) => g && g.length > 1),
      ),
      step("delegate", seen.has("delegate"), 1, { lights: "delegate" }),
    ]),
    chain("split", [
      step("detach", seen.has("detach"), 1, { lights: "detach" }),
      step(
        "around",
        mine.some((u) => u.group > 0 && u.goal >= 0),
      ),
      step("join", seen.has("join"), 1, { lights: "join" }),
    ]),
    chain("air", [
      step("air", seen.has("air"), 1, { lights: "air" }),
      // With airfields there are no wings to move, but targets to name.
      step(hud.airfields ? "raid" : "wing", seen.has("wing"), 1, { lights: "air" }),
    ]),
  ];
  const plans: Chain[] = [];
  if (plan?.advance) {
    const { towns: list, ...said } = plan.advance;
    const all = list.flatMap((key) =>
      key === plan.key ? [about("gather", key, held(key) ? 3 : near(key, 10), 3), take(key)] : [take(key)],
    );
    plans.push(chain("advance", all, said));
  }
  if (plan?.hold && held(plan.key)) {
    const { watch, ...said } = plan.hold;
    const { key } = plan;
    const guards = [
      about("fort", key, near(key, 1), 2),
      about("stance", key, seen.has("stance"), 1, "stance"),
    ];
    if (watch) guards.push(about("watchful", watch, near(watch, 4)));
    plans.push(chain("hold", guards, said));
    if (watch && hud.stage >= FRESH && !plan.advance) {
      const back = [about("gatherFront", watch, near(watch, 4), 2), step("retake", seen.has("town"))];
      plans.push(chain("relief", back));
    }
  }

  const over = hud.over && hud.over > 0 === axis;
  const goal: Step = {
    ...step("goal", !!over, 1, plan && { where: town(plan.key) }),
    title: `${catalog.scenarios[session.scenario].goal[axis ? 0 : 1]}${away(session)}`,
  };
  // Whoever has nothing to take is there to keep the town that decides it.
  const lost = plan && !plan.advance && !held(plan.key) ? plan.key : null;
  return { trouble: trouble(desk, mine, lost), first, more: [...plans, ...others], goal };
}

/** How many men ships have taken away, where that decides something. */
function away({ hud, catalog, scenario }: Session) {
  if (!hud.embarking && !hud.away0 && !hud.away1) return "";
  const men = Math.round((hud.away0 + hud.away1) * catalog.scenarios[scenario].men);
  return `. Ships have taken off ${men.toLocaleString("en-GB")} men so far`;
}

/** At most one tired unit and one dry one, and the town that decides the campaign if it was lost. */
function trouble(desk: Desk, mine: Unit[], lost: string | null): Step[] {
  const { session } = desk;
  const { catalog, towns } = session;
  const out: Step[] = [];
  const add = (id: string, title: string, how: string, where: { x: number; z: number }) =>
    out.push({ id, title, how, have: 0, want: 1, where });
  const led = mine.filter((u) => !u.delegated);
  const tired = led.find((u) => u.cohesion < catalog.brokenAt * SHAKY);
  if (tired) add(`rest${tired.id}`, `Rest ${mention(tired.id)}`, TROUBLE.rest, tired);
  const low = (u: Unit) => (["fuel", "water", "ammo", "stores"] as const).find((g) => u[g] < LOW);
  const dry = led.find((u) => u !== tired && low(u));
  if (dry) {
    const { how, dump } = relief(session, dry, low(dry) ?? "fuel");
    add(`dry${dry.id}`, `Supply ${mention(dry.id)}`, how, dump ?? dry);
  }
  if (lost) {
    const i = catalog.towns.findIndex((t) => t.key === lost);
    const { from, stages } = catalog.scenarios[session.scenario];
    const [title, how] = TROUBLE.retake;
    add("retakeKey", put(title, catalog.towns[i].name), put(how, date(stages, 0, from)), towns[i]);
  }
  return out;
}
