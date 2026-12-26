// What an AI model can do in the game, in words. The page offers these as WebMCP tools and `tools/mcp.mjs` as an MCP
// server, so both play by the rules of a person: the same orders, the same fog, no other numbers.
import {
  days,
  fullName,
  DAYS,
  KM,
  SIDES,
  WHY,
  WORKS,
  sideName,
  weatherNow,
  STATES,
  date,
  ending,
  news,
  percent,
  tons,
  whereabouts,
} from "../data/words.ts";
import {
  SKILLS,
  TEMPERS,
  type Dump,
  type GameEvent,
  type Op,
  type Session,
  type Thing,
  type Unit,
} from "../sim/session.ts";
import { Grid } from "../sim/hex.ts";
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
  "noFood",
  "over",
]);

/** What `advance` can be told to stop for. */
const WAKES: Record<string, string[]> = {
  arrival: ["arrived"],
  town: ["town"],
  loss: ["retreat", "destroyed", "surrendered", "dumpTaken"],
  supply: ["noFuel", "noWater", "noFood"],
};
/** How far a map reaches from its middle, in hexes: to each side, and up and down. */
const MAP = [16, 9];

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

/** Work of engineers and patrols, by the row of `catalog.works`. */
const WORK = {
  lay_mines: 0,
  false_mines: 1,
  build_fort: 2,
  clear_mines: 3,
  spoil_well: 4,
  clean_well: 5,
  patrol: 6,
  dummy_tanks: 7,
  stop_work: -1,
};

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

  /** what a unit can reach and attack, or take, the best first. */
  const targets = (u: Unit) => {
    const speed = u.allowance * (u.pace ? session.catalog.push : 1);
    const fights = foes().flatMap((f) => {
      const [plan, odds] = [session.core.plan(u.id, f.hex), session.core.odds(u.id, f.hex)];
      return plan && odds ? [{ f, total: odds.total, takes: plan.effort / speed }] : [];
    });
    const open = session.catalog.towns.flatMap((t, i) => {
      const { hex, side } = session.towns[i];
      if (side === session.side || fights.some((o) => o.f.hex === hex)) return [];
      const plan = session.core.plan(u.id, hex);
      return plan ? [{ name: t.name, takes: plan.effort / speed }] : [];
    });
    return [
      `${fullName(session, u.id)}, ${whereabouts(session, u)}, could go for:`,
      ...fights
        .toSorted((a, b) => a.takes - b.takes)
        .slice(0, 6)
        .toSorted((a, b) => b.total - a.total)
        .map(
          ({ f, total, takes }) =>
            `- ${fullName(session, f.id)} ${whereabouts(session, f)}: ${chance(total)[0].toLowerCase()} (${total > 0 ? "+" : ""}${total.toFixed(1)}), ${days(takes)} away${f.seen ? "" : ", last seen there"}`,
        ),
      ...open
        .toSorted((a, b) => a.takes - b.takes)
        .slice(0, 4)
        .map((o) => `- ${o.name}: no enemy known there, ${days(o.takes)} away`),
    ].join("\n");
  };
  /** The land round a place, a letter for each hex, and what stands there. */
  const map = (middle: number) => {
    const grid = new Grid(session.catalog);
    const land = session.core.layer("terrain");
    const { cols, rows, terrain, towns } = session.catalog;
    const [c0, r0] = [middle % cols, Math.floor(middle / cols)];
    const marks = new Map<number, string>();
    const legend: string[] = [];
    const mark = (hex: number, sign: string, what: string) => {
      if (Math.abs((hex % cols) - c0) > MAP[0] || Math.abs(Math.floor(hex / cols) - r0) > MAP[1]) return;
      const under = marks.get(hex);
      legend.push(`${sign} ${what}${under ? `, on ${under}` : ""}`);
      marks.set(hex, sign);
    };
    towns.forEach((t, i) =>
      mark(
        session.towns[i].hex,
        String.fromCharCode(97 + (i % 26)),
        `${t.name} (${sideName(session.towns[i].side)})`,
      ),
    );
    const at = (list: Unit[]) => {
      const by = new Map<number, Unit[]>();
      for (const u of list) by.set(u.hex, [...(by.get(u.hex) ?? []), u]);
      return [...by];
    };
    const called = (l: Unit[]) => l.map((u) => fullName(session, u.id)).join(", ");
    at(session.mine).forEach(([hex, l], i) => mark(hex, String((i + 1) % 10), `yours: ${called(l)}`));
    at(foes()).forEach(([hex, l], i) => mark(hex, String.fromCharCode(65 + (i % 26)), `enemy: ${called(l)}`));
    const signs = terrain.map((t) =>
      /sea|water|lake/i.test(t.name) ? "~" : ".:^%=+*-'\";,|/"[terrain.indexOf(t) % 14],
    );
    const used = new Set<number>();
    const lines: string[] = [];
    for (let r = Math.max(0, r0 - MAP[1]); r <= Math.min(rows - 1, r0 + MAP[1]); r++) {
      let row = r & 1 ? " " : "";
      for (let c = Math.max(0, c0 - MAP[0]); c <= Math.min(cols - 1, c0 + MAP[0]); c++) {
        const hex = grid.hex(c, r);
        if (!marks.has(hex)) used.add(land[hex]);
        row += `${marks.get(hex) ?? signs[land[hex]] ?? "?"} `;
      }
      lines.push(row.trimEnd());
    }
    return [
      `MAP round ${where(middle).replace(/^at /, "")}. North is up, one letter is ${Math.round(KM)} km.`,
      ...lines,
      [...used].map((k) => `${signs[k] ?? "?"} ${terrain[k]?.name ?? "off the map"}`).join(", "),
      ...legend,
    ];
  };
  /** What the staff would do, from the same judgement as the computer's own generals. */
  const staff = () => {
    const mind = session.advised();
    if (!mind) return ["Your staff has no plan."];
    const named = (n: { id: number; post: number; why: keyof typeof WHY }) => {
      const foe = n.why === "strikes" && foes().find((f) => f.hex === n.post);
      const to = foe ? fullName(session, foe.id) : where(n.post).replace(/^at /, "");
      const go = session.units.get(n.id)?.hex === n.post ? "" : ` -> ${to}`;
      return `- ${fullName(session, n.id)}${go}: ${WHY[n.why][1].toLowerCase()}`;
    };
    return [
      `YOUR STAFF WOULD ${mind.mood === "forward" ? "GO FORWARD" : "HOLD AND WAIT"}: ${Math.round(mind.free)} points free to attack, ${Math.round(mind.known)} known on the other side.`,
      ...(mind.take.length
        ? [`- the goal needs ${mind.take.map((t) => session.catalog.towns[t].name).join(" and ")}`]
        : []),
      ...(mind.keep.length
        ? [
            `- the enemy needs ${mind.keep.map((t) => session.catalog.towns[t].name).join(" and ")}, so hold it`,
          ]
        : []),
      ...mind.keeps.map(
        (k) =>
          `- keep ${session.catalog.towns[k.town].name}: needs ${Math.round(k.need)} points, has ${Math.round(k.sent)}`,
      ),
      ...mind.notes.map(named),
      "This is advice. No order was given.",
    ];
  };
  /** What to compare after some days. */
  const tally = () => ({
    towns: session.towns.map((t) => t.side),
    units: new Map(
      session.mine.map((u) => [
        u.id,
        { name: fullName(session, u.id), cohesion: u.cohesion, fuel: u.fuel, strength: u.strength },
      ]),
    ),
  });
  const changes = (was: ReturnType<typeof tally>) => {
    const out: string[] = [];
    session.towns.forEach((t, i) => {
      if (t.side !== was.towns[i])
        out.push(`- ${session.catalog.towns[i].name} is now held by ${sideName(t.side)}`);
    });
    const is = tally().units;
    for (const [id, b] of was.units) {
      const a = is.get(id);
      if (!a) {
        out.push(`- ${b.name} is lost`);
        continue;
      }
      const moved = [
        Math.abs(a.cohesion - b.cohesion) >= 3 &&
          `cohesion ${Math.round(b.cohesion)} to ${Math.round(a.cohesion)}`,
        Math.abs(a.fuel - b.fuel) >= 0.2 && `fuel ${percent(b.fuel)} to ${percent(a.fuel)}`,
        Math.abs(a.strength - b.strength) >= 0.03 &&
          `strength ${percent(b.strength)} to ${percent(a.strength)}`,
      ].filter(Boolean);
      if (moved.length) out.push(`- ${b.name}: ${moved.join(", ")}`);
    }
    for (const [id, u] of is) if (!was.units.has(id)) out.push(`- ${u.name} has joined you`);
    return out;
  };
  /** The last refusal and how often it came in a row, to break a loop. */
  const stuck = { why: "", times: 0 };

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
      u.work >= 0 && WORKS[u.work].now.toLowerCase(),
      u.train > 0 &&
        (session.catalog.tunnels.side === u.side
          ? "in a tunnel, unseen"
          : session.core.layer("terrain")[u.hex]
            ? "on a train"
            : "on board ship"),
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
    const sky = weatherNow(hud.sky, hud.region);
    const left = Math.max(0, (scene.stages - hud.stage - hud.part) * DAYS);
    const out = [
      `${scene.name}, ${date(hud.stage, hud.part, scene.from)}. ${Math.ceil(left)} days left. ${sky}.`,
      session.watching
        ? "You are watching both sides."
        : `You are ${sideName(side)}. Goal: ${scene.goal[side]}.`,
    ];
    if (hud.mood >= 0)
      out.push(
        `${Math.round(hud.mood * 100)}% of the people are for ${sideName(0)}. ${Math.round(hud.patience * 100)}% of the patience at home is left.`,
      );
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
    rear: () => {
      const { hud, catalog, side } = session;
      const kind = (t: Thing) => catalog.things[t.kind];
      const mines = session.things.filter((t) => ["mines", "dummy"].includes(kind(t)));
      const own = [
        ...mines.map(
          (t) =>
            `- ${t.side === side ? "your" : "enemy"} ${kind(t) === "dummy" ? "false mines" : "mines"} ${where(t.hex)}`,
        ),
        ...session.things
          .filter((t) => kind(t) === "fort")
          .map((t) => `- fort of level ${t.a} ${where(t.hex)}`),
        ...session.things
          .filter((t) => kind(t) === "well" && t.b)
          .map((t) => `- the well ${where(t.hex)} is spoiled`),
        ...session.things
          .filter((t) => kind(t) === "cut")
          .map((t) => `- ${catalog.bands[t.b].name} have cut the road ${where(t.hex)}`),
        ...session.things
          .filter((t) => kind(t) === "broken")
          .map((t) => `- the bridge ${where(t.hex)} is blown up`),
        ...session.things
          .filter((t) => kind(t) === "district")
          .map(
            (t) => `- people of ${catalog.districts[t.b].name}: ${Math.round(t.a * 100)}% for ${sideName(0)}`,
          ),
        ...[...session.squadrons.values()].map(
          (s) =>
            `- ${s.side === side ? "your" : "enemy"} squadron ${catalog.squadrons[s.row].name} ${where(s.hex)}, ${Math.round(s.hull * 100)}% afloat`,
        ),
      ];
      if (hud.guns > 0)
        own.push(`- your warships are ${hud.atCoast ? "at sea" : hud.sailing > 0 ? "in port" : "ready"}`);
      if (hud.parties > 0) own.push(`- ${hud.ready} of ${hud.parties} raiding parties are ready`);
      return ["MINES, FORTS AND RAIDERS", ...(own.length ? own : ["- none"])];
    },
    air: () => {
      const { hud, catalog, airfields, targets, side } = session;
      if (!hud.airfields) return ["AIR: this war only counts wings. The staff run them."];
      const n = Math.round;
      const field = (f: (typeof airfields)[number]) =>
        `- ${f.side === side ? "your" : "enemy"} airfield ${catalog.airfields[f.row].name}: ${n(f.fighters)} fighters, ${n(f.bombers)} bombers${f.fit < 0.95 ? `, ${percent(1 - f.fit)} cratered` : ""}${f.open ? "" : ", not in use yet"}`;
      return [
        `AIR: you have ${n(hud.fighters)} fighters and ${n(hud.bombers)} bombers, the enemy about ${n(hud.foeFighters)} and ${n(hud.foeBombers)}. ${percent(hud.skyShare)} of the sky over the front is yours. Lost so far: ${n(hud.lostFights + hud.lostGuns + hud.lostGround + hud.lostWear)}, enemy about ${n(hud.foeLost)}.`,
        ...airfields.filter((f) => f.fighters + f.bombers >= 1).map(field),
        ...targets.map(
          (t) =>
            `- bombers go for ${catalog.aims[t.aim] === "unit" ? fullName(session, t.at) : `the ${catalog.aims[t.aim]} ${where(t.hex)}`}, ${t.chosen ? "your choice" : "picked by the staff"}`,
        ),
      ];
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
    fly: (u, to) => [["fly", u.id, place(to)]],
    halt: (u) => [["halt", u.id, 0]],
    hold: (u) => [["stance", u.id, 0]],
    delay: (u) => [["stance", u.id, 1]],
    fall_back: (u) => [["stance", u.id, 2]],
    delegate: (u) => [["delegate", u.id, 1]],
    take_back: (u) => [["delegate", u.id, 0]],
    open_dump: (u) => [["found", u.id, 0]],
    ...Object.fromEntries(
      Object.entries(WORK).map(([name, i]) => [
        name,
        (u: Unit): [Op, number, number][] => [["work", u.id, i]],
      ]),
    ),
  };
  /** Orders that no unit carries out. */
  const FAR: Record<string, (to: unknown) => [Op, number, number]> = {
    shell: (to) => ["fleet", place(to), 0],
    bomb: (to) => {
      if (session.hud.airfields) {
        const { aims, towns } = session.catalog;
        const foe = foes().find((f) => plain(fullName(session, f.id)) === plain(String(to)));
        if (foe) return ["target", aims.indexOf("unit"), foe.id];
        const [, what, name] = /^(airfield|port)\s+(?:at|of)\s+(.+)$/i.exec(String(to).trim()) ?? [];
        const hex = place(name ?? to);
        const field = session.airfields.findIndex((f) => f.hex === hex);
        const i = session.towns.findIndex((t) => t.hex === hex);
        if (i < 0) return ["target", aims.indexOf("road"), hex];
        if (what?.toLowerCase() === "port" || (!what && field < 0 && towns[i].port > 0))
          return ["target", aims.indexOf("port"), i];
        if (field >= 0) return ["target", aims.indexOf("field"), field];
        return ["target", aims.indexOf("town"), i];
      }
      if (!session.hud.airWar) throw new Wrong("This war has no targets for aircraft. They help in fights.");
      const u = unit(
        to,
        [...session.units.values()].filter((o) => o.side !== session.side),
      );
      return ["bomb", u.id, 0];
    },
    raid: (to) => {
      const hex = place(to);
      const theirs = [...session.dumps.values()].filter((d) => d.side !== session.side);
      const [x, z] = new Grid(session.catalog).centre(hex);
      const far = (d: Dump) => Math.hypot(d.x - x, d.z - z);
      const [d] = theirs.sort((a, b) => far(a) - far(b));
      if (!d) throw new Wrong("You know of no enemy dump.");
      return ["raid", d.id, 0];
    },
  };

  return [
    {
      name: "look",
      description:
        "Read the war: date, goal, weather, staff advice, your units, enemy units in sight, towns, dumps and fights. Start here. Use focus for one part. focus map draws the land round a place, and focus staff gives a plan, unit by unit, that you may follow.",
      safe: true,
      inputSchema: object({
        focus: {
          type: "string",
          enum: [...Object.keys(parts), "map", "staff"],
          description: "Only this part. Leave out for all but map and staff.",
        },
        near: text("For focus map: a town, a unit of yours, or a place. Leave out for your first unit."),
      }),
      run: ({ focus, near }) => {
        playing();
        if (focus === "map") {
          const own = session.mine.find(
            (u) => near && plain(fullName(session, u.id)) === plain(String(near)),
          );
          const middle = own?.hex ?? (near ? place(near) : session.mine[0]?.hex);
          return map(middle ?? session.towns[0].hex).join("\n");
        }
        if (focus === "staff") {
          if (session.watching || session.over) throw new Wrong("There is nobody for your staff to advise.");
          return staff().join("\n");
        }
        const { out } = top();
        const which = typeof focus === "string" && focus in parts ? [focus] : Object.keys(parts);
        return [...out, ...which.flatMap((k) => ["", ...parts[k]()])].join("\n");
      },
    },
    {
      name: "forecast",
      description:
        "What a move would do, without giving the order: how long it takes, whether the unit arrives worn out, and the odds if an enemy is there. Leave out to for a list of targets with their odds.",
      safe: true,
      inputSchema: object(
        {
          unit: text("One of your units, by name"),
          to: text('A town, an enemy unit, or "40 km south of Tobruk"'),
        },
        ["unit"],
      ),
      run: ({ unit: who, to }) => {
        playing();
        const u = unit(who, session.mine);
        if (!to) return targets(u);
        const hex = place(to);
        const plan = session.core.plan(u.id, hex);
        if (!plan) return `${fullName(session, u.id)} has no way to ${to}.`;
        const speed = u.allowance * (u.pace ? session.catalog.push : 1);
        const out = [
          `${fullName(session, u.id)} to ${where(hex).replace(/^at /, "")}: ${plan.sea ? `${days(plan.sea)} by sea` : plan.below ? `${days(plan.below)} by tunnel, unseen` : days(plan.effort / speed)}.`,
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
        "Give orders to your units, in order. push is a faster move that costs cohesion; moving onto an enemy attacks it. move_next adds a second stop. fly takes a unit by helicopter. hold, delay and fall_back say what to do when attacked. Engineers of a division at rest can lay mines, build a fort and more; patrol counts the enemy close by. shell (warships), raid (on an enemy dump) and bomb (see to) need only to. Refused orders say why.",
      inputSchema: object(
        {
          orders: {
            type: "array",
            minItems: 1,
            maxItems: 30,
            items: object(
              {
                unit: text("One of your units, by name"),
                do: { type: "string", enum: [...Object.keys(DOES), ...Object.keys(FAR)] },
                to: text(
                  'For move, push, move_next, fly, shell, raid and bomb: a town, an enemy unit, or "40 km south of Tobruk". bomb wants an enemy unit or, where look with focus air lists airfields, also a town, a road, "airfield at Gambut" or "port of Tobruk"',
                ),
              },
              ["do"],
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
        const said = orders.slice(0, 30).map((o: Record<string, unknown>, i) => {
          const say = (result: string) => `${i + 1}. ${result}`;
          try {
            const far = FAR[String(o.do)];
            if (far) {
              if (!o.to) return say(`REFUSED: ${o.do} needs a place in "to".`);
              const no = session.send(...far(o.to));
              return say(no ? `REFUSED: ${session.catalog.refusals[no]}.` : `${o.do} ${o.to}.`);
            }
            const u = unit(o.unit, session.mine);
            const does = DOES[String(o.do)];
            if (!does)
              return say(
                `REFUSED: "${o.do}" is no order. Use one of: ${[...Object.keys(DOES), ...Object.keys(FAR)].join(", ")}.`,
              );
            const goes = ["move", "push", "move_next", "fly"].includes(String(o.do));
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
        });
        const why = said.find((s) => s.includes("REFUSED"))?.replace(/^\d+\. /, "") ?? "";
        stuck.times = why && why === stuck.why ? stuck.times + 1 : 1;
        stuck.why = why;
        if (why && stuck.times >= 3)
          said.push(
            `The same order was refused ${stuck.times} times. Try something else: forecast lists what the unit can reach.`,
          );
        return said.join("\n");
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
        "Let the war run for some days, then read what happened. It stops early at news that needs you, such as an arrival, a retreat or a lost town, unless through is true. It ends with what changed.",
      inputSchema: object(
        {
          days: {
            type: "number",
            minimum: 0.25,
            maximum: LONGEST,
            description: "Days of the war, 0.25 to 7",
          },
          until: {
            type: "array",
            items: { type: "string", enum: Object.keys(WAKES) },
            description: "Stop only for these kinds of news. Leave out for all of them",
          },
          through: { type: "boolean", description: "Do not stop at news" },
        },
        ["days"],
      ),
      run: ({ days: long, through, until }) => {
        playing();
        if (session.over) return top().out.join("\n");
        const { stageSecs, tickHz } = session.catalog;
        const span = Math.min(Math.max(Number(long) || 1, 0.25), LONGEST);
        const ticks = Math.round((span / DAYS) * stageSecs * tickHz);
        const kinds = Array.isArray(until) ? until.map(String) : [];
        const odd = kinds.find((k) => !Object.hasOwn(WAKES, k));
        if (odd) throw new Wrong(`until has no "${odd}". Use any of: ${Object.keys(WAKES).join(", ")}.`);
        const wakes = kinds.length ? new Set(["over", ...kinds.flatMap((k) => WAKES[k])]) : STOP;
        const was = tally();
        const heard: string[] = [];
        let stop = "";
        const hear = session.onEvent;
        session.onEvent = (e: GameEvent) => {
          hear(e);
          const n = news(session, e);
          if (!n) return;
          const said = names(n.text);
          if (heard.at(-1) !== said) heard.push(said);
          if (!through && wakes.has(e.type)) stop ||= said;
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
        const changed = changes(was);
        return [
          `${gone.toFixed(1)} days passed.${stop ? ` Stopped: ${stop}` : ""}`,
          ...(heard.length ? ["NEWS", ...heard.slice(-14).map((h) => `- ${h}`)] : ["Nothing to report."]),
          ...(changed.length ? ["CHANGED", ...changed] : []),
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
        level: { type: "string", enum: [...SKILLS], description: "How good the computer is" },
        general: { type: "string", enum: [...TEMPERS], description: "What sort of general it is" },
      }),
      run: ({ scenario, side, level, general }) => {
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
          return "The page loads the map of that country, with the enemy general that the menu has set. The tools come back with it. Call look then.";
        // The page has appointed its own. This one comes after it, and counts.
        if (level || general)
          session.appoint(
            SKILLS.find((k) => k === level) ?? "normal",
            TEMPERS.find((t) => t === general) ?? "steady",
          );
        return ["The war has begun.", ...top().out, "", ...parts.units()].join("\n");
      },
    },
  ];
}

/** The war in a few fields, for programs. Null when none is being played. */
export function state(session: Session) {
  if (session.demo) return { playing: false };
  const { hud, scene, side } = session;
  const held = (of: number) => session.towns.filter((t) => t.side === of).length;
  return {
    playing: true,
    scenario: scene.key,
    side: session.watching ? "both" : sideName(side),
    date: date(hud.stage, hud.part, scene.from),
    daysLeft: Math.max(0, Math.ceil((scene.stages - hud.stage - hud.part) * DAYS)),
    units: session.mine.length,
    towns: [held(0), held(1)],
    over: !!session.over,
    ...(session.over ? { result: ending(session).title } : {}),
  };
}

export const GUIDE = `You command one side in a war of 1938 to 1972 against the computer. Time stands still until you call advance.
1. look, and look with focus staff for a plan. 2. forecast an attack before you order it. Without a target it lists what a unit can go for. 3. order several units at once. 4. advance a day or two and read what changed. Repeat.
Supply decides it: units without a dump in reach run dry and stop. Rest near a dump before the next leap.
Attack with two or three units together. Never attack a dug-in unit or a fortress alone. Units under the breaking point need days of rest away from the enemy.
Ports land your supply, so take and keep them.
In a long war, keep your plan and what you learned in notes, if there is such a tool.`;
