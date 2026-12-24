// What can be typed in the console of the dev menu. Its buttons call the same commands. Those that change the war are
// orders: see `cheat.rs`.
import { SKIES } from "../../data/words.ts";
import { type Op, SPEEDS } from "../../sim/session.ts";
import type { Desk } from "../desk.ts";
import type { Start } from "../NewWar.tsx";
import type { Settings } from "../settings.ts";

export type Dev = { desk: Desk; start: Start; clear: () => void };
type Command = {
  /** What comes after its name. */
  args?: string;
  about: string;
  /** What Tab offers for the word being typed, the first after the name being 0. */
  offers?: (dev: Dev, at: number) => string[];
  /** Not in a war against another player. */
  alone?: boolean;
  /** Needs a war of the player's own, and not the one behind the menu. */
  war?: boolean;
  run: (dev: Dev, args: string[]) => string | Promise<string>;
};
/** Something typed that cannot be. The text says what to do instead. */
export class Oops extends Error {}

/** Ticks that a long skip runs between two looks at the page. */
const PIECE = 200;
/** Tons in a dump that was filled. */
const FULL = 1000;
const FAST = 64;

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const number = (text: string | undefined, what: string) => {
  const n = Number(text);
  if (text === undefined || text === "" || !Number.isFinite(n)) throw new Oops(`${what} must be a number.`);
  return n;
};
const flag = (text: string | undefined, now: boolean) => {
  if (text === undefined) return !now;
  if (["on", "1", "true", "yes"].includes(text)) return true;
  if (["off", "0", "false", "no"].includes(text)) return false;
  throw new Oops("Say on or off.");
};
/** The one that is called so, or the only one that begins so. */
function find<T>(all: T[], text: string, names: (v: T) => string[], what: string): T {
  const key = plain(text);
  const exact = all.find((v) => names(v).some((n) => plain(n) === key));
  const near = key ? all.filter((v) => names(v).some((n) => plain(n).startsWith(key))) : [];
  if (exact) return exact;
  if (near.length === 1) return near[0];
  const some = near.slice(0, 5).map((v) => names(v)[0]);
  throw new Oops(some.length ? `Which one: ${some.join(", ")}?` : `There is no ${what} called "${text}".`);
}
const towns = ({ desk }: Dev) => desk.session.catalog.towns;
const townOf = (dev: Dev, text: string) => find(towns(dev), text, (t) => [t.key, t.name], "town");
const sides = ({ desk }: Dev): string[] => desk.session.theatre.sides;
const sideOf = (dev: Dev, text: string) => {
  const names = sides(dev);
  return names.indexOf(find([...names], text, (n) => [n, String(names.indexOf(n))], "side"));
};
/** The player's side. Who only watches has none, so it has to be said. */
const own = ({ desk: { session } }: Dev) => (session.watching ? 0 : session.side);

/** Sends a cheat. In a war against another player it takes a moment, and what came of it is in the chat. */
function cheat({ desk }: Dev, done: string, op: Op, a = 0, b = 0) {
  const { session } = desk;
  const no = session.send(op, a, b);
  if (no) throw new Oops(`${session.catalog.refusals[no]}.`);
  return session.link ? "Sent." : done;
}
/** Moves the camera to a town. */
function show({ desk }: Dev, key: string) {
  const { catalog, towns: here } = desk.session;
  const { x, z } = here[catalog.towns.findIndex((t) => t.key === key)];
  desk.goTo(x, z);
}
function picked({ desk }: Dev) {
  const units = desk.units.length ? desk.units : [];
  if (!units.length) throw new Oops("Pick a unit on the map first.");
  return units;
}
/** The names of settings that are a switch or a number. */
const knobs = (s: Settings) =>
  (Object.keys(s) as (keyof Settings)[]).filter((k) => ["boolean", "number"].includes(typeof s[k]));

/** Runs the war on, and lets the page draw in between. It stops when another war begins. */
async function run({ desk }: Dev, ticks: number) {
  const { session, wars } = desk;
  const from = session.hud.tick;
  for (let left = ticks; left > 0 && !session.over && desk.wars === wars && !session.link; left -= PIECE) {
    session.run(Math.min(left, PIECE));
    await new Promise((go) => setTimeout(go));
  }
  return `${session.hud.tick - from} ticks later.`;
}

export const COMMANDS: Record<string, Command> = {
  help: {
    args: "[command]",
    about: "Lists the commands, or explains one.",
    offers: () => Object.keys(COMMANDS),
    run: (_, [name]) => {
      if (!name)
        return Object.entries(COMMANDS)
          .map(([k, c]) => `${k.padEnd(10)}${c.about.split(". ")[0].replace(/\.$/, "")}`)
          .join("\n");
      const c = COMMANDS[name];
      if (!c) throw new Oops(`There is no command "${name}".`);
      const not = c.alone ? "\nNot against another player." : "";
      return `${name} ${c.args ?? ""}\n${c.about}${not}`;
    },
  },
  clear: {
    about: "Empties the console.",
    run: (dev) => {
      dev.clear();
      return "";
    },
  },

  pause: {
    about: "Stops the clock, or lets it run.",
    war: true,
    run: ({ desk: { session } }) => {
      session.setPaused(!session.paused);
      return "";
    },
  },
  speed: {
    args: "<times>",
    about: `How fast the clock runs, from 0.1 to ${FAST}. Against another player only ${SPEEDS.join(", ")}.`,
    war: true,
    offers: () => SPEEDS.map(String),
    run: ({ desk: { session } }, [text]) => {
      const n = number(text, "The speed");
      if (session.strict) throw new Oops("This war has only one speed.");
      if (session.link ? !SPEEDS.includes(n) : n < 0.1 || n > FAST)
        throw new Oops(session.link ? `Only ${SPEEDS.join(", ")}.` : `From 0.1 to ${FAST}.`);
      session.setSpeed(n);
      return `${n}×`;
    },
  },
  step: {
    args: "[ticks]",
    about: "Runs a few ticks. There are ten in a second.",
    alone: true,
    war: true,
    run: (dev, [text = "1"]) => run(dev, Math.min(Math.max(Math.round(number(text, "Ticks")), 1), 100_000)),
  },
  skip: {
    args: "[stages]",
    about: "Runs the war on by whole stages, as fast as it can.",
    alone: true,
    war: true,
    run: (dev, [text = "1"]) => {
      const { stageSecs, tickHz } = dev.desk.session.catalog;
      const stages = Math.min(Math.max(number(text, "Stages"), 0), 400);
      return run(dev, Math.round(stages * stageSecs * tickHz));
    },
  },

  refit: {
    args: "[all]",
    about: "Makes the picked units fresh, full and whole, or all of yours.",
    war: true,
    offers: () => ["all"],
    run: (dev, [what]) => {
      if (what === "all") return cheat(dev, "All your units are fresh.", "refit", -1);
      const units = picked(dev);
      for (const u of units) cheat(dev, "", "refit", u.id);
      return `${units.length} made fresh.`;
    },
  },
  drop: {
    args: "[town]",
    about: "Puts the picked units in a town, or where you click next.",
    war: true,
    offers: (dev) => towns(dev).map((t) => t.key),
    run: (dev, [name]) => {
      const units = picked(dev);
      if (!name) {
        dev.desk.set({ dropping: true });
        return "Click a place on the map.";
      }
      const t = townOf(dev, name);
      for (const u of units) cheat(dev, "", "drop", u.id, t.hex);
      show(dev, t.key);
      return `${units.length} put in ${t.name}.`;
    },
  },
  kill: {
    about: "Destroys the picked units.",
    war: true,
    run: (dev) => {
      const units = [...picked(dev)];
      for (const u of units) cheat(dev, "", "kill", u.id);
      return `${units.length} destroyed.`;
    },
  },
  stock: {
    args: "[tons]",
    about: `Puts so many tons of everything in the open dump, or in all of yours. ${FULL} unless you say.`,
    war: true,
    run: (dev, [text = String(FULL)]) => {
      const tons = Math.max(Math.round(number(text, "Tons")), 0);
      const { dump } = dev.desk;
      return cheat(
        dev,
        `${tons} tons of each in ${dump === null ? "all your dumps" : "this dump"}.`,
        "stock",
        dump ?? -1,
        tons,
      );
    },
  },
  town: {
    args: "<town> <side>",
    about: "Gives a town to a side.",
    war: true,
    offers: (dev, at) => (at ? sides(dev) : towns(dev).map((t) => t.key)),
    run: (dev, [name = "", side]) => {
      const t = townOf(dev, name);
      const to = side === undefined ? own(dev) : sideOf(dev, side);
      return cheat(
        dev,
        `${t.name} belongs to ${sides(dev)[to]}.`,
        "give",
        dev.desk.session.catalog.towns.indexOf(t),
        to,
      );
    },
  },
  weather: {
    args: "<sky>",
    about: "The weather until it changes by itself.",
    war: true,
    offers: () => SKIES.map(plain),
    run: (dev, [text = ""]) => {
      const sky = SKIES.indexOf(find([...SKIES], text, (s) => [s], "weather"));
      return cheat(dev, `${SKIES[sky]}.`, "weather", sky);
    },
  },
  reveal: {
    args: "[on|off]",
    about: "Lifts the fog, so that your side sees everything.",
    war: true,
    offers: () => ["on", "off"],
    run: (dev, [text]) => {
      const on = flag(text, dev.desk.session.cheats.bare[own(dev)]);
      return cheat(dev, on ? "You see everything." : "The fog is back.", "reveal", own(dev), on ? 1 : 0);
    },
  },
  computer: {
    args: "<side> [on|off]",
    about: "Hands a side to the computer, or takes it back.",
    war: true,
    offers: (dev, at) => (at ? ["on", "off"] : sides(dev)),
    run: (dev, [side, text]) => {
      const who = side === undefined ? own(dev) : sideOf(dev, side);
      const on = flag(text, dev.desk.session.cheats.led[who]);
      return cheat(
        dev,
        `The computer ${on ? "leads" : "no longer leads"} ${sides(dev)[who]}.`,
        "computer",
        who,
        on ? 1 : 0,
      );
    },
  },
  end: {
    args: "<side> [1-3]",
    about: "Ends the war. 3 is the greatest victory.",
    war: true,
    offers: (dev, at) => (at ? ["1", "2", "3"] : sides(dev)),
    run: (dev, [side = "", text = "2"]) => {
      const who = sideOf(dev, side);
      const how = Math.min(Math.max(Math.round(number(text, "The victory")), 1), 3);
      return cheat(dev, `${sides(dev)[who]} wins.`, "finish", who ? -how : how);
    },
  },

  goto: {
    args: "<town>",
    about: "Moves the camera to a town.",
    war: true,
    offers: (dev) => towns(dev).map((t) => t.key),
    run: (dev, [name = ""]) => {
      const t = townOf(dev, name);
      show(dev, t.key);
      return t.name;
    },
  },
  set: {
    args: "[setting] [value]",
    about: "Shows or changes a setting that is a switch or a number.",
    offers: ({ desk }, at) => (at ? ["on", "off"] : knobs(desk.settings)),
    run: ({ desk }, [name, text]) => {
      const { settings } = desk;
      const say = (k: keyof Settings) => `${k} = ${settings[k]}`;
      if (!name) return knobs(settings).map(say).join("\n");
      const key = find(knobs(settings), name, (k) => [k], "setting of that sort");
      if (text === undefined) return say(key);
      const switches = typeof settings[key] === "boolean";
      const share = () => {
        const n = number(text, key);
        // The others have only a few values, which are in the settings.
        if (!["volume", "bright"].includes(key) || n < 0 || n > 1)
          throw new Oops(`Change ${key} in the settings, or give volume and bright a number from 0 to 1.`);
        return n;
      };
      desk.choose({ [key]: switches ? flag(text, false) : share() });
      return `${key} = ${desk.settings[key]}`;
    },
  },
  start: {
    args: "<campaign> [side] [seed]",
    about: "Begins a campaign. The same seed gives the same war. Say watch for the side to only look on.",
    alone: true,
    offers: (dev, at) =>
      at === 0
        ? dev.desk.session.catalog.scenarios.map((s) => s.key)
        : at === 1
          ? [...sides(dev), "watch"]
          : [],
    run: (dev, [name = "", side = "0", text]) => {
      const { scenarios, theatres } = dev.desk.session.catalog;
      const s = find(scenarios, name, (c) => [c.key, c.name], "campaign");
      const names = [...theatres[s.theatre].sides, "watch"];
      const as = names.indexOf(find(names, side, (n) => [n, String(names.indexOf(n))], "side"));
      const seed = text === undefined ? undefined : Math.abs(Math.round(number(text, "The seed"))) % 2 ** 32;
      dev.start({ side: as, strict: false, scenario: scenarios.indexOf(s), seed });
      return `${s.name}.`;
    },
  },

  info: {
    about: "The war in numbers. Two pages with the same digest have the same war.",
    run: ({ desk }) => {
      const { session: s } = desk;
      const { calls, triangles, programs, textures } = desk.cost();
      return [
        `version  ${__BUILD__}`,
        `campaign ${s.scene.key}  seed ${s.seed}  side ${s.side}`,
        `tick     ${s.hud.tick}  stage ${s.hud.stage}  digest ${s.core.digest().toString(16)}`,
        `orders   ${s.log.length}  dev menu used: ${s.cheats.used ? "yes" : "no"}`,
        `units    ${s.units.size}  dumps ${s.dumps.size}  fights ${s.battles.length}`,
        `picture  ${calls} calls, ${triangles.toLocaleString("en")} triangles, ${programs} programs, ${textures} textures`,
      ].join("\n");
    },
  },
  unit: {
    about: "Every number of the picked unit that your side knows.",
    war: true,
    run: (dev) =>
      Object.entries(picked(dev)[0])
        .filter(([, v]) => ["number", "string", "boolean"].includes(typeof v))
        .map(([k, v]) => `${k.padEnd(12)}${typeof v === "number" ? +v.toFixed(3) : v}`)
        .join("\n"),
  },
  copy: {
    about: "Copies this war, its seed and all orders, to add to a bug report.",
    alone: true,
    war: true,
    run: async ({ desk: { session } }) => {
      const text = JSON.stringify({ build: __BUILD__, ...session.save });
      await navigator.clipboard.writeText(text);
      return `${text.length.toLocaleString("en")} letters copied.`;
    },
  },
};

/** Why a command cannot be used now, or nothing. */
export function barred({ desk }: Dev, name: string) {
  const c = COMMANDS[name];
  if (c.alone && desk.duel.on) return "Not against another player.";
  if (c.war && (desk.session.demo || desk.session.loading)) return "Start a campaign first.";
  return null;
}
/** Runs a line that was typed or that a button stands for. */
export async function obey(dev: Dev, line: string): Promise<{ text: string; bad?: boolean }> {
  const [word = "", ...args] = line.trim().split(/\s+/);
  const name = word.toLowerCase();
  if (!name) return { text: "" };
  try {
    if (!Object.hasOwn(COMMANDS, name)) throw new Oops(`There is no command "${word}". Try help.`);
    const why = barred(dev, name);
    if (why) throw new Oops(why);
    return {
      text: await COMMANDS[name].run(
        dev,
        args.map((a) => a.toLowerCase()),
      ),
    };
  } catch (e) {
    return { text: e instanceof Error ? e.message : String(e), bad: true };
  }
}
/** What the word being typed may become. */
export function offers(dev: Dev, line: string): string[] {
  const words = line.trimStart().split(/\s+/);
  const last = words[words.length - 1].toLowerCase();
  const all =
    words.length < 2
      ? Object.keys(COMMANDS)
      : Object.hasOwn(COMMANDS, words[0])
        ? (COMMANDS[words[0]].offers?.(dev, words.length - 2) ?? [])
        : [];
  return all.map((o) => o.toLowerCase().replace(/\s+/g, "")).filter((o) => o.startsWith(last) && o !== last);
}
