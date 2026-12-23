// Everything the client says, apart from names and refusals, which come from the sim.
import type { GameEvent, Session, Unit } from "../sim/session.ts";

export const SIDES = ["Axis", "Commonwealth"] as const;
export const GOODS = ["Fuel", "Ammunition", "Stores", "Water"] as const;
export const STANCES = [
  { name: "Hold", about: "Stays put, whatever it costs." },
  { name: "Delay", about: "Fights, and gives ground when beaten." },
  { name: "Fall back", about: "Leaves before the enemy closes in." },
] as const;
export const PACES = [
  { name: "March", about: "Stays within its effort." },
  { name: "Push", about: "Faster. Going over its effort costs cohesion." },
] as const;
export const GROUPS = [
  "Tanks with a few infantry",
  "Infantry, anti-tank guns and some artillery",
  "Artillery and anti-tank guns",
  "Armoured cars. They see further.",
] as const;
export const STATES: Record<string, string> = {
  resting: "Resting",
  waiting: "Orders on the way",
  moving: "Moving",
  attacking: "Attacking",
  defending: "Under attack",
  noFuel: "Out of fuel",
  noWater: "Out of water",
  broken: "Broken",
};
export const SKIES = ["Clear", "Hot", "Sandstorm", "Rain"] as const;
export const SKY_ABOUT = [
  "Normal supply and movement.",
  "Units drink twice as much, and tanks break down more.",
  "Movement costs double there. Everywhere, two in five aircraft stay down.",
  "Near the coast there, roads are slow and wadis flood. Everywhere, two in five aircraft stay down.",
] as const;
export const REGIONS = ["the west", "the centre", "the east"] as const;
export const PRIORITIES = [{ name: "Off" }, { name: "Normal" }, { name: "First" }] as const;
export const BASES = ["Dump", "Port", "Tripoli road", "Depot", "Railhead"] as const;
export const MISSIONS = [
  "Spoils the work of enemy wings.",
  "Helps your fights.",
  "Hunts enemy truck columns.",
  "Bombs enemy ports.",
  "Fights over the shipping lanes.",
  "Lets units see further.",
] as const;
export const ENDINGS: Record<string, { title: string; about: string }> = {
  "3": { title: "Strategic Axis victory", about: "Tobruk, Bardia and Benghazi, and a hold on Egypt." },
  "2": { title: "Decisive Axis victory", about: "Tobruk and Bardia are in Axis hands." },
  "1": { title: "Axis victory", about: "Tobruk fell." },
  "-1": { title: "Commonwealth victory", about: "Tobruk held." },
  "-2": { title: "Decisive Commonwealth victory", about: "Tobruk held, and Bardia is safe." },
  "-3": {
    title: "Strategic Commonwealth victory",
    about: "The Axis holds neither Tobruk, Bardia nor Benghazi.",
  },
};
/** The same for the other campaigns, by key. The titles do not change. */
const ABOUT: Record<string, Record<string, string>> = {
  compass: {
    "3": "Tobruk and Bardia held, and the Axis still stands in Egypt.",
    "2": "Tobruk and Bardia held.",
    "1": "Tobruk held.",
    "-1": "Tobruk fell, but the Axis holds Benghazi and Derna.",
    "-2": "Tobruk and Derna are lost. The Axis still holds Benghazi.",
    "-3": "Tobruk and Benghazi are lost to the Axis.",
  },
  crusader: {
    "3": "Tobruk fell, and Bardia is in Axis hands.",
    "2": "Tobruk fell.",
    "1": "Tobruk is still cut off.",
    "-1": "Tobruk is free, but the Axis holds Mechili and Benghazi.",
    "-2": "Tobruk is free. The Axis still holds Benghazi.",
    "-3": "Tobruk is free, and Benghazi is lost to the Axis.",
  },
  gazala: {
    "3": "Tobruk, Bardia and Mersa Matruh are in Axis hands.",
    "2": "Tobruk and Bardia are in Axis hands.",
    "1": "Tobruk fell.",
    "-1": "Gazala fell, but Tobruk held.",
    "-2": "Tobruk and Gazala held.",
    "-3": "Tobruk held, and Benghazi is lost to the Axis.",
  },
  alamein: {
    "3": "The Axis holds Tobruk, Bardia and Mersa Matruh.",
    "2": "The Axis holds Tobruk and Bardia.",
    "1": "The Axis holds Tobruk.",
    "-1": "Tobruk fell, but the Axis holds Benghazi and Derna.",
    "-2": "Tobruk and Derna are lost. The Axis still holds Benghazi.",
    "-3": "Tobruk and Benghazi are lost to the Axis.",
  },
};
/** How this war ended. A small fight has one line for whoever won it: its own goal. */
export function ending(s: Session) {
  const how = String(s.hud.over);
  const { key, kind, goal } = s.catalog.scenarios[s.scenario];
  const { title, about } = ENDINGS[how];
  if (kind === "campaign") return { title, about: ABOUT[key]?.[how] ?? about };
  const winner = s.hud.over > 0 ? 0 : 1;
  return { title: `${SIDES[winner]} victory`, about: `The goal was: ${goal[winner].toLowerCase()}.` };
}
/** Days in a stage. */
const DAYS = 7 / 3;
/** The day a stage falls on. `from` is the first day of the campaign. */
export function date(stage: number, part = 0, from = "1941-03-24") {
  return dayName(from, dayOf(stage, part), { day: "numeric", month: "long", year: "numeric" });
}
/** Whole days since the campaign began. */
export const dayOf = (stage: number, part = 0) => Math.floor((stage + part) * DAYS);
export function dayName(from: string, day: number, how: Intl.DateTimeFormatOptions) {
  const at = new Date(Date.parse(from) + day * 86400000);
  return at.toLocaleDateString("en-GB", { ...how, timeZone: "UTC" });
}
export const tons = (v: number) =>
  v >= 9950 ? `${Math.round(v / 1000)}k t` : `${(Math.round(v / 10) * 10).toLocaleString("en-GB")} t`;
export const percent = (v: number) => `${Math.round(v * 100)}%`;
/** Game days for some part of a stage. */
export function days(stages: number) {
  const d = stages * DAYS;
  if (d < 1) return `${Math.max(1, Math.round(d * 24))} h`;
  return `${d < 10 ? d.toFixed(1) : Math.round(d)} days`;
}

export function fullName(s: Session, id: number) {
  const n = s.names.get(id);
  if (!n) return "An enemy unit";
  const kind = s.catalog.units[n.row];
  return n.group ? `${s.catalog.groups[n.group - 1]} group, ${kind.name}` : kind.name;
}
/** A unit's name inside a sentence. `Rich` writes it out, with its counter before it. */
export const mention = (id: number) => `{${id}}`;
export function shortName(s: Session, u: Pick<Unit, "row" | "group">) {
  const kind = s.catalog.units[u.row];
  return u.group ? `${kind.short} ${s.catalog.groups[u.group - 1].slice(0, 3)}` : kind.short;
}

/** Marks for how big a unit is, as on staff maps. */
export function echelon(name: string, group: number) {
  if (group) return "III";
  if (name.includes("Division")) return "XX";
  if (/Brigade|Support Group/.test(name)) return "X";
  return name.includes("Regiment") ? "III" : "II";
}

export function nearest(s: Session, at: { x: number; z: number }) {
  return s.catalog.towns[closest(s, at).town];
}
function closest(s: Session, at: { x: number; z: number }) {
  let town = 0;
  let far = Infinity;
  s.towns.forEach((t, i) => {
    const d = Math.hypot(t.x - at.x, t.z - at.z);
    if (d < far) [far, town] = [d, i];
  });
  return { town, far };
}
/** Kilometres across a hex. */
const KM = 8;
const WINDS = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
/** Where something is, as people say it: "at Tobruk", "near Tobruk", "40 km south of Tobruk". */
export function whereabouts(s: Session, at: { x: number; z: number }) {
  const { town, far } = closest(s, at);
  const { name } = s.catalog.towns[town];
  if (far < 0.6) return `at ${name}`;
  if (far < 2.6) return `near ${name}`;
  const t = s.towns[town];
  const eighth = Math.round((Math.atan2(at.z - t.z, at.x - t.x) / Math.PI) * 4 + 8) % 8;
  return `${Math.round((far * KM) / 5) * 5} km ${WINDS[eighth]} of ${name}`;
}

export type News = { text: string; tone: "good" | "bad" | "plain"; x: number; z: number; at: boolean };
/** One line of news, or null for what is not worth a line. */
export function news(s: Session, e: GameEvent): News | null {
  const { catalog, side } = s;
  const near = () => nearest(s, e).name;
  const say = (text: string, tone: News["tone"] = "plain", at = true): News => ({
    text,
    tone,
    x: e.x,
    z: e.z,
    at,
  });
  const mine = s.units.get(e.a)?.side === side || catalog.units[s.names.get(e.a)?.row ?? -1]?.side === side;
  const who = () => mention(e.a);
  if (s.watching) {
    // A watcher hears it told from outside, and only the news that matters.
    const lines: Record<string, () => string> = {
      town: () => `The ${SIDES[e.b]} takes ${catalog.towns[e.a].name}.`,
      arrived: () => `${who()} arrives at ${near()}.`,
      destroyed: () => `${who()} is destroyed near ${near()}.`,
      surrendered: () => `${who()} surrenders near ${near()}.`,
      ships: () => `Axis ships land ${tons(e.a)}. ${tons(e.b)} sunk.`,
      weather: () => (e.a === 1 ? "A heatwave." : `${SKIES[e.a]} in ${REGIONS[e.b]}.`),
    };
    return e.type in lines ? say(lines[e.type](), "plain", !["ships", "weather"].includes(e.type)) : null;
  }
  switch (e.type) {
    case "town":
      return e.b === side
        ? say(`You take ${catalog.towns[e.a].name}.`, "good")
        : say(`You lose ${catalog.towns[e.a].name}.`, "bad");
    case "arrived":
      return say(`${who()} arrives at ${near()}.`, "good");
    case "retreat":
      return say(`${who()} retreats near ${near()}.`, mine ? "bad" : "good");
    case "destroyed":
      return say(`${who()} is destroyed near ${near()}.`, mine ? "bad" : "good");
    case "surrendered":
      return say(`${who()} surrenders near ${near()}.`, mine ? "bad" : "good");
    case "dumpTaken":
      return e.b === side
        ? say(`You lose the dump near ${near()}.`, "bad")
        : say(`You capture a dump near ${near()}.`, "good");
    case "dumpFounded":
      return say(`New dump near ${near()}.`);
    case "dumpBlown":
      return say(`A dump is blown up near ${near()}.`);
    case "columnLost":
      return e.b === side
        ? say(`Truck column hit near ${near()}. ${Math.round(e.a)} truck points lost.`, "bad")
        : say(`Enemy truck column hit near ${near()}.`, "good");
    case "ships":
      return say(`Ships land ${tons(e.a)}. ${tons(e.b)} sunk.`, e.b > e.a * 0.3 ? "bad" : "good", false);
    case "weather":
      return e.a === 1
        ? say("A heatwave.", "plain", false)
        : say(`${SKIES[e.a]} in ${REGIONS[e.b]}.`, "plain", false);
    case "noFuel":
      return say(`${who()} is out of fuel.`, "bad");
    case "noAmmo":
      return say(`${who()} is nearly out of ammunition.`, "bad");
    case "noWater":
      return say(`${who()} has no water.`, "bad");
    case "noPasta":
      return say(`${who()} has no water for pasta. It cannot push.`, "bad");
    case "wavering":
      return say(`${who()} is close to breaking. Let it rest.`, "bad");
    case "portHit":
      return say(`Bombs damage the port at ${catalog.towns[e.a].name}.`, e.b === side ? "bad" : "good");
    default:
      return null;
  }
}
