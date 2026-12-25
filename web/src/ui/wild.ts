// What the staff say in a war about wheat, for the settlers and for the emus: one piece of advice, the list of what to do, and what
// is wrong. The usual ones speak of dumps, forts and fronts, and nobody here has any.
import { birds, harvest, roundsOf } from "../data/wild.ts";
import { mention, nearest, percent } from "../data/words.ts";
import type { Session, Unit } from "../sim/session.ts";
import type { Advice } from "./advice.ts";
import type { Desk } from "./desk.ts";
import type { Issue } from "./issues.ts";
import type { Chain, Step, Todo } from "./steps.ts";

type Spot = { x: number; z: number };
const off = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
/** Hexes from which a gun shoots, from which one is a worry to emus, and within which a mob is worth driving to. */
const [RANGE, LOUD, REACH] = [1.6, 3, 16];
/** Seconds after which a gun that lies still shoots well: `steady` in rules.toml. */
const DRY = 0.3;
const FEW = 60;
/** Farms that a player should have finished to be on the way. */
const [ONE, TWO] = [1, 2];

/** What both sides look at: the farms with what is left on them, the dams, and who is where. */
function look(s: Session) {
  const { catalog, towns } = s;
  const farms = catalog.towns.flatMap((t, i) =>
    t.wheat > 0
      ? [{ i, name: t.name, all: t.wheat, left: Math.max(towns[i].wheat, 0), ...at(towns[i]) }]
      : [],
  );
  const dams = catalog.towns.flatMap((t, i) => (t.oasis ? [{ name: t.name, ...at(towns[i]) }] : []));
  const units = [...s.units.values()];
  const wild = (u: Unit) => catalog.units[u.row].wild;
  const guns = units.filter((u) => !wild(u) && catalog.units[u.row].force[2] > 0);
  return { farms, dams, mobs: units.filter((u) => wild(u) && (u.seen || u.side === s.side)), guns };
}
const at = ({ x, z }: Spot) => ({ x, z });
const near = <T extends Spot>(all: T[], u: Spot) => all.toSorted((a, b) => off(a, u) - off(b, u))[0];

export function wildAdvice(desk: Desk): Advice {
  const { session } = desk;
  const { hud } = session;
  const { farms, dams, mobs, guns } = look(session);
  const show = (u: Unit) => ({
    label: "Show me",
    run: () => (desk.pickAll([u.id]), desk.goTo(u.x, u.z, 16)),
  });
  const send = (u: Unit, to: Spot & { name: string }) => ({
    label: `Show ${to.name}`,
    run: () => (desk.pickAll([u.id]), desk.goTo(to.x, to.z, 18)),
  });
  const free = (u: Unit) => !u.delegated && u.goal < 0 && !session.fightOf(u) && !session.fleeing(u);
  const standing = farms.filter((f) => f.left > 0.02);

  if (session.side === 1) {
    const thirsty = mobs.find((u) => !u.delegated && u.water < DRY && u.goal < 0);
    const dam = thirsty && near(dams, thirsty);
    if (thirsty && dam)
      return {
        id: `thirst${thirsty.id}`,
        urgent: true,
        text: `${mention(thirsty.id)} is thirsty. There is water at ${dam.name}. There may also be a gun.`,
        act: send(thirsty, dam),
      };
    const loud = mobs.find((u) => free(u) && guns.some((g) => g.seen && off(g, u) < LOUD));
    if (loud)
      return {
        id: `loud${loud.id}`,
        urgent: true,
        text: `Men have lain down in the grass near ${mention(loud.id)}. They have brought something loud. There is wheat elsewhere.`,
        act: show(loud),
      };
    const idle = mobs.find((u) => free(u) && !standing.some((f) => off(f, u) < 0.6));
    const calm = standing.filter((f) => !guns.some((g) => g.seen && off(g, f) < 2 * LOUD));
    const farm = idle && near(calm.length ? calm : standing, idle);
    if (idle && farm)
      return {
        id: `idle${idle.id}`,
        text: `${mention(idle.id)} is standing about. ${percent(farm.left)} of the wheat at ${farm.name} is still there, and it is ripe.`,
        act: send(idle, farm),
      };
    if (harvest(session) < 0.5)
      return { id: "won", text: "More than half of the wheat has been eaten. There is no reason to stop." };
    return {
      id: "calm",
      text: "There is wheat. Those at the edge keep watch, and the rest have their heads down.",
    };
  }

  const jam = guns.find((g) => g.jam > 0);
  if (jam)
    return {
      id: `jam${jam.id}`,
      urgent: true,
      text: `${mention(jam.id)} has jammed. The gunner is working on it. The emus are not waiting.`,
      act: show(jam),
    };
  if (!guns.length)
    return hud.stage < 2
      ? {
          id: "none",
          text: "The guns are not here yet. Settlers with rifles can turn a mob away, for a day.",
        }
      : {
          id: "none",
          text: "The guns have gone back to Perth. Settlers with rifles can still turn a mob away from the wheat, for a day.",
        };
  const low = guns.find((g) => roundsOf(session, g) < FEW);
  if (low) {
    const dump = near(
      [...session.dumps.values()].filter((d) => d.side === session.side && d.ammo > 0.3),
      low,
    );
    if (dump)
      return {
        id: `low${low.id}`,
        text: `${mention(low.id)} is nearly out of rounds. There are more at ${nearest(session, dump).name}, and none after those.`,
        act: { label: "Show me", run: () => (desk.pickAll([low.id]), desk.goTo(dump.x, dump.z, 18)) },
      };
  }
  const chase = guns.find(
    (g) => !g.delegated && g.goal >= 0 && mobs.some((m) => off(m, g) < RANGE && session.fleeing(m)),
  );
  if (chase)
    return {
      id: `chase${chase.id}`,
      text: `${mention(chase.id)} is running after them. They do 50 kilometres an hour. Be at the next farm instead, and lie down.`,
      act: show(chase),
    };
  const idle = guns.find((g) => free(g) && !mobs.some((m) => off(m, g) < 2 * RANGE));
  // The largest mob on the wheat that this gun can reach.
  const eaters = mobs.filter((m) => standing.some((f) => off(f, m) < 1.1) && (!idle || off(m, idle) < REACH));
  const most = eaters.toSorted((a, b) => b.men - a.men)[0];
  if (idle && most) {
    const farm = near(standing, most);
    return {
      id: `eat${idle.id}-${farm.i}`,
      text: `${birds(most.men)} emus are in the wheat at ${farm.name}. Send ${mention(idle.id)} to the edge of it, let it lie still, and it opens fire by itself.`,
      act: send(idle, farm),
    };
  }
  if (idle && hud.stage < 1)
    return {
      id: `first${idle.id}`,
      text: `${mention(idle.id)} is ready. Put it beside wheat or a dam and leave it there. A gun that lies still is not noticed, and hits five times as much.`,
      act: show(idle),
    };
  return {
    id: "calm",
    text:
      harvest(session) < 0.5
        ? "More than half of the wheat is gone. The staff have stopped sending the figures to Perth."
        : "They come to the wheat, and to the water when it is hot. Wait there. Running after them has been tried.",
  };
}

export function wildSteps(desk: Desk): Todo {
  const { session, seen } = desk;
  const { hud, mine, catalog, side } = session;
  const { farms, dams, mobs, guns } = look(session);
  const emus = side === 1;
  const step = (
    id: string,
    title: string,
    how: string,
    have: number | boolean,
    want = 1,
    where?: Spot,
  ): Step => ({
    id: `wild-${id}`,
    title,
    how,
    have: Math.min(want, Number(have)),
    want,
    where,
  });
  const lies = (u: Unit) => u.goal < 0 && !session.fleeing(u);
  const left = harvest(session);
  const eaten = farms.filter((f) => f.left <= 0.02).length;
  const chain = (id: Chain["id"], title: string, why: string, steps: Step[]): Chain => ({
    id,
    title,
    why,
    steps,
  });
  const wheat = (u: Unit) => farms.some((f) => f.left > 0.02 && off(f, u) < 0.6);

  const pick = (title: string) =>
    step("pick", title, "Click its counter on the map or below.", seen.has("select"), 1, mine[0]);
  const several = step(
    "several",
    "Pick two or more",
    "Drag a box round them, or double-click one for all of its kind.",
    seen.has("several"),
  );
  const split = chain(
    "split",
    emus ? "Be in more places" : "Split up",
    emus ? "A gun can only look one way" : "",
    [
      step(
        "detach",
        "Split a mob",
        "Pick one and open the fork button. Both halves eat.",
        seen.has("detach"),
      ),
      step("join", "Bring it back", "Pick the part and press J.", seen.has("join")),
    ],
  );
  const over = !!hud.over && hud.over > 0 === !emus;
  const [first, more]: [Chain, Chain[]] = emus
    ? [
        chain("first", "First steps", "", [
          pick("Pick a mob"),
          step(
            "move",
            "Send it to a farm",
            "Right-click a farm. A mob eats where it stands.",
            seen.has("move"),
            1,
            farms[0],
          ),
          step("eat", "Eat", "Stand in the wheat. Nothing else is needed.", mobs.some(wheat)),
          several,
        ]),
        [
          chain("advance", "Eat", "More than half of all the wheat, by 10 December", [
            step("one", "Finish a farm", "The more birds stand in it, the sooner it is gone.", eaten >= ONE),
            step("two", "Finish two farms", "Go where the guns are not. They are slow.", eaten, TWO),
          ]),
          chain("hold", "Stay out of it", "They have 10,000 rounds, and you have legs", [
            step(
              "stance",
              "Tell a mob to leave early",
              "Pick it and press Leave early. It goes before the men are close.",
              seen.has("stance"),
            ),
            step(
              "drink",
              "Drink at a dam",
              "In the heat a mob needs water every few days.",
              mobs.some((m) => dams.some((d) => off(d, m) < 0.6)),
            ),
          ]),
          split,
        ],
      ]
    : [
        chain("first", "First orders", "", [
          pick("Pick a Lewis gun"),
          step(
            "move",
            "Send it to the wheat",
            "Right-click a farm, or a place beside it.",
            seen.has("move"),
            1,
            farms[0],
          ),
          step(
            "lie",
            "Lie in wait",
            "Leave the gun beside wheat or a dam. After some hours nothing notices it.",
            guns.some(
              (g) => seen.has("move") && lies(g) && [...farms, ...dams].some((f) => off(f, g) < RANGE),
            ),
          ),
          several,
        ]),
        [
          chain("hold", "Save the harvest", "Half of the wheat must still stand on 10 December", [
            step(
              "two",
              "Have both guns at the wheat",
              "One in the north and one in the south. A mob that has been shot at comes back somewhere else.",
              guns.filter((g) => lies(g) && farms.some((f) => f.left > 0.02 && off(f, g) < RANGE)).length,
              2,
            ),
            step(
              "dam",
              "Watch a dam",
              "In the heat all of them have to drink. A thousand came at once to one near Campion.",
              mine.some((u) => dams.some((d) => off(d, u) < RANGE)),
            ),
            step(
              "gone",
              "Make a mob leave for good",
              "One that is shot at again and again, before it has rested, has had enough.",
              hud.beaten1 > 0,
            ),
          ]),
          chain("advance", "Lead the settlers", "Eight farms have men with rifles", [
            step(
              "riders",
              "Send settlers to another farm",
              "They turn a mob away for a day. That is a day for the wheat.",
              mine.some((u) => !guns.includes(u) && u.goal >= 0),
            ),
            step(
              "delegate",
              "Leave some of it to them",
              "Pick a party and press T. They look after themselves.",
              seen.has("delegate"),
            ),
          ]),
        ],
      ];
  const goal: Step = {
    ...step("goal", catalog.scenarios[session.scenario].goal[emus ? 1 : 0], "", over || (emus && left < 0.5)),
    id: "goal",
  };
  return { trouble: [], first, more, goal };
}

export function wildIssues(desk: Desk): Issue[] {
  const { session } = desk;
  const { mine, side } = session;
  const { farms, mobs, guns } = look(session);
  const out: Issue[] = [];
  const add = (u: Unit, title: string, how: string, grave: number) =>
    out.push({
      id: `u${u.id}`,
      title: `${mention(u.id)} ${title}`,
      how,
      grave,
      go: () => (desk.pick(u.id), desk.goTo(u.x, u.z)),
    });
  for (const u of mine) {
    const wild = session.catalog.units[u.row].wild;
    if (u.jam > 0) add(u, "has jammed", `It works again in about ${Math.ceil(u.jam)} s.`, 90);
    else if (!wild && guns.includes(u) && roundsOf(session, u) < 2)
      add(
        u,
        "has no rounds left",
        "Take it to one of the three sidings, where the rest of the 10,000 are.",
        80,
      );
    else if (wild && u.water < DRY) add(u, "is thirsty", "Take it to a dam, or it will go by itself.", 80);
    else if (wild && u.cohesion < session.catalog.brokenAt * 0.45)
      add(
        u,
        "is unsettled",
        "If it is shot at again it leaves for good. Take it away from the guns to rest.",
        75,
      );
    else if (wild && guns.some((g) => g.seen && off(g, u) < LOUD))
      add(u, "is near a gun", "It can run, and be back tomorrow.", 60);
  }
  if (side === 0)
    for (const f of farms) {
      const there = mobs.filter((m) => off(m, f) < 0.6);
      if (!there.length || f.left <= 0.02) continue;
      const many = birds(there.reduce((sum, m) => sum + m.men, 0));
      out.push({
        id: `t${f.i}`,
        title: `Emus are eating ${f.name}`,
        how: `About ${many} of them. ${percent(f.left)} of its wheat is left.`,
        grave: 65 + there.length * 5 - (guns.some((g) => off(g, f) < LOUD) ? 20 : 0),
        go: () => desk.goTo(f.x, f.z),
      });
    }
  return out.sort((a, b) => b.grave - a.grave || a.id.localeCompare(b.id));
}
