// What an AI model can do in the game, in words. The page offers these as WebMCP tools and `tools/mcp.mjs` as an MCP
// server, so both play by the rules of a person: the same orders, the same fog, no other numbers.
import {
  days,
  fullName,
  DAYS,
  KM,
  REGIONS,
  SIDES,
  sideName,
  SKIES,
  STATES,
  date,
  ending,
  news,
  percent,
  tons,
  whereabouts,
} from "../data/words.ts";
import type { Dump, GameEvent, Op, Session, Unit } from "../sim/session.ts";
import { advice } from "../ui/advice.ts";
import type { Desk } from "../ui/desk.ts";
import { chance, expect } from "../ui/odds.ts";

export type Tool = {
  name: string;
  description: string;
  inputSchema: object;
  /** Reads only. */
  safe?: boolean;
  /** Ends the war in progress. */
  drastic?: boolean;
  run: (args: Record<string, unknown>) => string;
};
/** What the tools need from around them. */
export type Host = {
  session: Session;
  start: (scenario: number, side: number) => void;
};
/** Something the model did that cannot be. The text says what to do instead. */
export class Wrong extends Error {}

const WINDS = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
/** Days that one call may run, and ticks between looks at what has happened. */
const [LONGEST, LOOK] = [7, 10];
/** News that is worth stopping for. */
const STOP = new Set([
  "town",
  "arrived",
  "retreat",
  "destroyed",
  "surrendered",
  "dumpTaken",
  "noFuel",
  "noWater",
  "over",
]);

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const text = (description: string) => ({ type: "string", description });
const object = (properties: object, required: string[] = []) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});

export function toolsFor(host: Host): Tool[] {
  const { session } = host;
  const names = (s: string) => s.replace(/\{(\d+)\}/g, (_, id) => fullName(session, Number(id)));
  const foes = () => [...session.units.values()].filter((u) => u.side !== session.side);

  const playing = () => {
    if (session.link)
      throw new Wrong("Two people are playing this war. These tools are for wars against the computer.");
    if (session.demo) throw new Wrong("No war is being played. Start one with new_war.");
  };
  const unit = (said: unknown, among: Unit[], whose = "of yours"): Unit => {
    const want = plain(String(said));
    const called = (u: Unit) => plain(fullName(session, u.id));
    const found =
      among.find((u) => String(u.id) === want || called(u) === want) ??
      among.filter((u) => called(u).includes(want))[0];
    if (!found || !want)
      throw new Wrong(
        `No unit ${whose} is called "${said}". There are: ${among.map((u) => fullName(session, u.id)).join(", ")}.`,
      );
    return found;
  };
  const town = (said: string) =>
    session.catalog.towns.findIndex((t) => plain(t.name) === plain(said) || plain(t.key) === plain(said));
  /** A town, an enemy unit, or "40 km south of Tobruk", as `look` writes places. */
  const place = (said: unknown): number => {
    const words = String(said).trim();
    const near = /^(?:(\d+)\s*km\s+([a-z -]+?)\s+of|at|near)\s+(.+)$/i.exec(words);
    const i = town(near ? near[3] : words);
    const { cols, rows, row } = session.catalog;
    if (i >= 0) {
      const t = session.towns[i];
      if (!near?.[1]) return t.hex;
      const eighth = WINDS.indexOf(near[2].toLowerCase().replace(/\s+/g, "-"));
      if (eighth < 0) throw new Wrong(`"${near[2]}" is no direction. Use one of: ${WINDS.join(", ")}.`);
      const far = Number(near[1]) / KM;
      const [x, z] = [
        t.x + Math.cos((eighth * Math.PI) / 4) * far,
        t.z + Math.sin((eighth * Math.PI) / 4) * far,
      ];
      const r = Math.round(z / row);
      const c = Math.round(x - 0.5 * (r & 1));
      if (r < 0 || c < 0 || r >= rows || c >= cols) throw new Wrong(`${words} is off the map.`);
      return r * cols + c;
    }
    const foe = foes().find((u) => plain(fullName(session, u.id)) === plain(words));
    if (foe) return foe.hex;
    throw new Wrong(
      `"${words}" is no place here. Name a town, an enemy unit from look, or write "40 km south of Tobruk". Towns: ${session.catalog.towns.map((t) => t.name).join(", ")}.`,
    );
  };

  const line = (u: Unit) => {
    const state = STATES[session.catalog.states[u.state]].toLowerCase();
    const to = u.goal >= 0 ? `, going to ${where(u.goal).replace(/^at /, "")}` : "";
    const parts = [
      `cohesion ${Math.round(u.cohesion)} (breaks at ${session.catalog.brokenAt})`,
      `fuel ${percent(u.fuel)}, ammunition ${percent(u.ammo)}, water ${percent(u.water)}`,
      `strength ${percent(u.strength)}`,
    ];
    const more = [
      u.dug > 0 && "dug in",
      u.delegated > 0 && "led by its commander",
      u.dump < 0 && "NO DUMP IN REACH",
    ].filter(Boolean);
    return `- ${fullName(session, u.id)}: ${state} ${whereabouts(session, u)}${to}. ${[...parts, ...more].join(", ")}`;
  };
  function where(hex: number) {
    const { cols, row } = session.catalog;
    const r = Math.floor(hex / cols);
    return whereabouts(session, { x: (hex % cols) + 0.5 * (r & 1), z: r * row });
  }
  const dumpLine = (d: Dump) =>
    `- ${whereabouts(session, d)}: fuel ${tons(d.fuel)}, ammunition ${tons(d.ammo)}, water ${tons(d.water)}. Feeds ${d.units} units. Trucks ${["off", "normal", "first"][d.priority] ?? "normal"}`;

  const top = () => {
    const { hud, scene, side, catalog } = session;
    const sky = hud.sky > 1 ? `${SKIES[hud.sky]} in ${REGIONS[hud.region]}` : SKIES[hud.sky];
    const left = Math.max(0, (scene.stages - hud.stage - hud.part) * DAYS);
    const out = [
      `${scene.name}, ${date(hud.stage, hud.part, scene.from)}. ${Math.ceil(left)} days left. ${sky}.`,
      session.watching
        ? "You are watching both sides."
        : `You are ${sideName(side)}. Goal: ${scene.goal[side]}.`,
    ];
    if (session.over) {
      const { title, about } = ending(session);
      out.push(`THE WAR IS OVER. ${title}: ${about}`);
    } else if (!session.watching) out.push(`Your staff says: ${names(advice({ session } as Desk).text)}`);
    return { out, catalog };
  };
  const parts: Record<string, () => string[]> = {
    units: () => ["YOUR UNITS", ...session.mine.map(line)],
    enemy: () => {
      const list = foes();
      if (!list.length) return ["ENEMY: none in sight."];
      return [
        "ENEMY UNITS YOU KNOW OF",
        ...list.map(
          (u) =>
            `- ${fullName(session, u.id)}: ${whereabouts(session, u)}${u.seen ? "" : " (last seen there)"}`,
        ),
      ];
    },
    towns: () => {
      const held = (side: number) =>
        session.catalog.towns
          .filter((_, i) => session.towns[i].side === side)
          .map((t) => t.name + (t.port ? " (port)" : ""));
      return [
        `TOWNS held by ${SIDES[0]}: ${held(0).join(", ") || "none"}.`,
        `Held by ${SIDES[1]}: ${held(1).join(", ") || "none"}.`,
      ];
    },
    supply: () => {
      const own = [...session.dumps.values()].filter((d) => d.side === session.side);
      return ["YOUR DUMPS", ...own.map(dumpLine)];
    },
    fights: () =>
      session.battles.length
        ? [
            "FIGHTS",
            ...session.battles.map((b) => {
              const at = [...session.units.values()]
                .filter((u) => u.hex === b.hex)
                .map((u) => fullName(session, u.id));
              const by = session.attackers(b).map((u) => fullName(session, u.id));
              return `- ${whereabouts(session, b)}: ${by.join(", ") || "somebody"} against ${at.join(", ") || "somebody"}, ${b.rounds} rounds so far`;
            }),
          ]
        : ["FIGHTS: none."],
  };

  const DOES: Record<string, (u: Unit, to: unknown) => [Op, number, number][]> = {
    move: (u, to) => [
      ["pace", u.id, 0],
      ["move", u.id, place(to)],
    ],
    push: (u, to) => [
      ["pace", u.id, 1],
      ["move", u.id, place(to)],
    ],
    move_next: (u, to) => [["queue", u.id, place(to)]],
    halt: (u) => [["halt", u.id, 0]],
    hold: (u) => [["stance", u.id, 0]],
    delay: (u) => [["stance", u.id, 1]],
    fall_back: (u) => [["stance", u.id, 2]],
    delegate: (u) => [["delegate", u.id, 1]],
    take_back: (u) => [["delegate", u.id, 0]],
    open_dump: (u) => [["found", u.id, 0]],
  };

  return [
    {
      name: "look",
      description:
        "Read the war: date, goal, weather, staff advice, your units, enemy units in sight, towns, dumps and fights. Use focus for one part. Start here.",
      safe: true,
      inputSchema: object({
        focus: {
          type: "string",
          enum: Object.keys(parts),
          description: "Only this part. Leave out for all.",
        },
      }),
      run: ({ focus }) => {
        playing();
        const { out } = top();
        const which = typeof focus === "string" && focus in parts ? [focus] : Object.keys(parts);
        return [...out, ...which.flatMap((k) => ["", ...parts[k]()])].join("\n");
      },
    },
    {
      name: "forecast",
      description:
        "What a move would do, without giving the order: how long it takes, whether the unit arrives worn out, and the odds if an enemy is there.",
      safe: true,
      inputSchema: object(
        {
          unit: text("One of your units, by name"),
          to: text('A town, an enemy unit, or "40 km south of Tobruk"'),
        },
        ["unit", "to"],
      ),
      run: ({ unit: who, to }) => {
        playing();
        const u = unit(who, session.mine);
        const hex = place(to);
        const plan = session.core.plan(u.id, hex);
        if (!plan) return `${fullName(session, u.id)} has no way to ${to}.`;
        const speed = u.allowance * (u.pace ? session.catalog.push : 1);
        const out = [
          `${fullName(session, u.id)} to ${where(hex).replace(/^at /, "")}: ${days(plan.effort / speed)}.`,
        ];
        if (plan.effort > u.allowance - u.effort)
          out.push("It is further than it can go fresh. With push it arrives worn out.");
        const odds = session.core.odds(u.id, hex);
        if (odds) {
          const round = expect(session.catalog, odds.total, false);
          out.push(
            `An attack there: ${chance(odds.total)[0]}. A round costs you about ${Math.round(round.attacker)}%, them ${Math.round(round.defender)}%. Ground ${odds.ground}, digging ${odds.dug}, size ${odds.size}, morale ${odds.spirit} (above 0 helps you).`,
          );
        }
        return out.join(" ");
      },
    },
    {
      name: "order",
      description:
        "Give orders to your units, in order. push is a faster move that costs cohesion; moving onto an enemy attacks it. move_next adds a second stop. hold, delay and fall_back say what to do when attacked. Refused orders say why; the rest still count.",
      inputSchema: object(
        {
          orders: {
            type: "array",
            minItems: 1,
            maxItems: 30,
            items: object(
              {
                unit: text("One of your units, by name"),
                do: { type: "string", enum: Object.keys(DOES) },
                to: text('For move, push and move_next: a town, an enemy unit, or "40 km south of Tobruk"'),
              },
              ["unit", "do"],
            ),
          },
        },
        ["orders"],
      ),
      run: ({ orders }) => {
        playing();
        if (session.watching) throw new Wrong("You are watching. Start a war as one side to give orders.");
        if (session.over) throw new Wrong("The war is over. Start another with new_war.");
        if (!Array.isArray(orders) || !orders.length)
          throw new Wrong(
            'orders must be a list, such as [{"unit":"5th Light Division","do":"move","to":"Agedabia"}].',
          );
        return orders
          .slice(0, 30)
          .map((o: Record<string, unknown>, i) => {
            const say = (result: string) => `${i + 1}. ${result}`;
            try {
              const u = unit(o.unit, session.mine);
              const does = DOES[String(o.do)];
              if (!does)
                return say(`REFUSED: "${o.do}" is no order. Use one of: ${Object.keys(DOES).join(", ")}.`);
              const goes = ["move", "push", "move_next"].includes(String(o.do));
              if (goes && !o.to) return say(`REFUSED: ${o.do} needs a place in "to".`);
              for (const [op, a, b] of does(u, o.to)) {
                const no = session.send(op, a, b);
                if (no) return say(`REFUSED: ${fullName(session, u.id)}: ${session.catalog.refusals[no]}.`);
              }
              return say(
                `${fullName(session, u.id)}: ${String(o.do).replace("_", " ")}${goes ? ` ${o.to}` : ""}.`,
              );
            } catch (e) {
              if (e instanceof Wrong) return say(`REFUSED: ${e.message}`);
              throw e;
            }
          })
          .join("\n");
      },
    },
    {
      name: "supply",
      description:
        "Say which of your dumps gets trucks first. Your staff places and fills dumps by itself; this overrides it for one dump.",
      inputSchema: object(
        {
          near: text("The town that the dump is at or near"),
          priority: { type: "string", enum: ["off", "normal", "first"] },
        },
        ["near", "priority"],
      ),
      run: ({ near, priority }) => {
        playing();
        const own = [...session.dumps.values()].filter((d) => d.side === session.side);
        const i = town(String(near));
        if (i < 0) throw new Wrong(`"${near}" is no town. Your dumps:\n${own.map(dumpLine).join("\n")}`);
        const t = session.towns[i];
        const far = (d: Dump) => Math.hypot(d.x - t.x, d.z - t.z);
        const [d] = own.sort((a, b) => far(a) - far(b));
        const level = ["off", "normal", "first"].indexOf(String(priority));
        if (!d || level < 0) throw new Wrong("priority must be off, normal or first.");
        const no = session.send("priority", d.id, level);
        return no
          ? `REFUSED: ${session.catalog.refusals[no]}.`
          : `The dump ${whereabouts(session, d)} now gets trucks: ${priority}.`;
      },
    },
    {
      name: "advance",
      description:
        "Let the war run for some days, then read what happened. It stops early at news that needs you, such as an arrival, a retreat or a lost town, unless through is true.",
      inputSchema: object(
        {
          days: {
            type: "number",
            minimum: 0.25,
            maximum: LONGEST,
            description: "Days of the war, 0.25 to 7",
          },
          through: { type: "boolean", description: "Do not stop at news" },
        },
        ["days"],
      ),
      run: ({ days: long, through }) => {
        playing();
        if (session.over) return top().out.join("\n");
        const { stageSecs, tickHz } = session.catalog;
        const span = Math.min(Math.max(Number(long) || 1, 0.25), LONGEST);
        const ticks = Math.round((span / DAYS) * stageSecs * tickHz);
        const heard: string[] = [];
        let stop = "";
        const hear = session.onEvent;
        session.onEvent = (e: GameEvent) => {
          hear(e);
          const n = news(session, e);
          if (!n) return;
          const said = names(n.text);
          if (heard.at(-1) !== said) heard.push(said);
          if (!through && STOP.has(e.type)) stop ||= said;
        };
        let ran = 0;
        try {
          while (ran < ticks && !stop && !session.over) {
            session.run(LOOK);
            ran += LOOK;
          }
        } finally {
          session.onEvent = hear;
        }
        const gone = (ran / tickHz / stageSecs) * DAYS;
        return [
          `${gone.toFixed(1)} days passed.${stop ? ` Stopped: ${stop}` : ""}`,
          ...(heard.length ? ["NEWS", ...heard.slice(-14).map((h) => `- ${h}`)] : ["Nothing to report."]),
          "",
          ...top().out,
        ].join("\n");
      },
    },
    {
      name: "new_war",
      description:
        "Start a war against the computer. The war in progress is lost. Leave out scenario to list the campaigns and skirmishes.",
      drastic: true,
      inputSchema: object({
        scenario: text("Name or key of a campaign or skirmish"),
        side: text("Name of the side, as the list gives it"),
      }),
      run: ({ scenario, side }) => {
        const all = session.catalog.scenarios;
        const list = all
          .filter((s) => s.kind === "campaign" || s.kind === "skirmish")
          .map((s) => {
            const [first, second] = session.catalog.theatres[s.theatre].sides;
            return `- ${s.key} (${s.kind}): ${s.name}. ${s.about} ${first}: ${s.goal[0]}. ${second}: ${s.goal[1]}.`;
          })
          .join("\n");
        if (!scenario) return `Call new_war again with one of these and a side:\n${list}`;
        if (session.link) playing();
        const want = plain(String(scenario));
        const i = all.findIndex((s) => plain(s.key) === want || plain(s.name) === want);
        if (i < 0) throw new Wrong(`There is no "${scenario}". There are:\n${list}`);
        const { sides } = session.catalog.theatres[all[i].theatre];
        const s = sides.findIndex((n) => plain(n) === plain(String(side)));
        if (s < 0) throw new Wrong(`Say which side: ${sides.join(" or ")}.`);
        host.start(i, s);
        if (session.scenario !== i || session.demo)
          return "The page loads the map of that country. The tools come back with it. Call look then.";
        return ["The war has begun.", ...top().out, "", ...parts.units()].join("\n");
      },
    },
  ];
}

export const GUIDE = `You command one side in a war of 1938 to 1944, most often in the desert, against the computer.
1. look, then forecast an attack before you order it. 2. order several units at once. 3. advance a day or two. Repeat.
Supply decides it: units without a dump in reach run dry and stop. Pause and rest near a dump before the next leap.
Attack with two or three units together. Never attack a dug-in unit or a fortress alone. Units under the breaking point need days of rest away from the enemy.
Ports land your supply, so the war goes from port to port along the coast road.`;
