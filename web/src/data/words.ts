// Everything the client says, apart from names and refusals, which come from the sim.
import { tell } from "./look.ts";
import type { Why } from "../sim/core.ts";
import type { Catalog, Theatre } from "../sim/core.ts";
import type { GameEvent, Session, Unit } from "../sim/session.ts";
import { WILD_HAPPENED, isWild, leadsWild, wildNews } from "./wild.ts";

/** These follow the theatre: see `settle`. */
export const SIDES: [string, string] = ["", ""];
/** A side inside a sentence: a country goes without "the". */
export const sideName = (side: number) =>
  /^(Japan|China|Germany|Finland|Britain|Argentina|Iraq|Australia|Grenada|NATO|Creforce|North |South )/.test(
    SIDES[side],
  )
    ? SIDES[side]
    : `the ${SIDES[side]}`;
/** A side and what it does: "Japan takes", "the Allies take". `bare` leaves the side out. */
export function does(side: number, verb: string, bare = false) {
  const many = /Allies|Nations|Emus| and /.test(SIDES[side]);
  const does = verb === "be" ? (many ? "are" : "is") : many ? verb : verb === "have" ? "has" : `${verb}s`;
  return bare ? does : `${sideName(side)} ${does}`;
}
export const REGIONS: [string, string, string] = ["", "", ""];
export const BASES = ["Dump", "Port", "", "Depot", "Railhead", "Drop zone", "Beach"];
/** Days in a stage, and kilometres across a hex. */
export let DAYS = 1;
export let KM = 1;
/** Whether rain and storms cover the whole map, and not a third of it. */
let wide = false;
/** Takes the names and measures of the theatre that the war is in, and the days in a stage of this campaign. */
export function settle({ theatres, theatre, hexKm }: Catalog, scene: Catalog["scenarios"][number]) {
  const t = theatres[theatre];
  SIDES.splice(0, 2, ...t.sides);
  tell(t.key);
  REGIONS.splice(0, 3, ...t.regions);
  BASES[2] = t.edge;
  const sky = SKY_IN[t.look] ?? DRY;
  SKIES.splice(0, 4, ...sky.names);
  SKY_ABOUT.splice(0, 4, ...sky.about);
  [DAYS, KM, wide] = [scene.days, hexKm, t.wide];
}
export const GOODS = ["Fuel", "Ammunition", "Stores", "Water"];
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
type Sky = { names: string[]; about: string[] };
const DRY: Sky = {
  names: ["Clear", "Hot", "Sandstorm", "Rain"],
  about: [
    "Normal supply and movement.",
    "Units drink twice as much, and tanks break down more.",
    "Movement costs double there. Everywhere, two in five aircraft stay down.",
    "Near the coast there, roads are slow and wadis flood. Everywhere, two in five aircraft stay down.",
  ],
};
const WET = "Roads are slow there. Everywhere, two in five aircraft stay down.";
/** The four skies of the rules mean other things in another country. */
const SKY_IN: Partial<Record<Theatre["look"], Sky>> = {
  jungle: { names: DRY.names, about: [...DRY.about.slice(0, 3), WET] },
  river: { names: DRY.names, about: [...DRY.about.slice(0, 3), WET] },
  monsoon: {
    names: ["Clear", "Hot", "Storm", "Rain"],
    about: [DRY.about[0], "Units drink more, and tanks break down more.", DRY.about[2], WET],
  },
  island: {
    names: ["Clear", "Hot", "Storm", "Rain"],
    about: [
      ...DRY.about.slice(0, 2),
      "Nothing lands on the beaches, and new units wait at sea. Movement is slow. Two in five aircraft stay down.",
      "Little lands on the beaches, and new units wait at sea. Roads are slow. Two in five aircraft stay down.",
    ],
  },
  hindukush: {
    names: ["Clear", "Hot", "Snow", "Rain"],
    about: [
      ...DRY.about.slice(0, 2),
      "The passes are deep in snow. Movement is slow, and two in five aircraft stay down.",
      "Roads are slow, and two in five aircraft stay down.",
    ],
  },
  maple: {
    names: ["Clear", "Heat wave", "Gale", "Rain"],
    about: [
      "Normal supply and movement.",
      "Units drink twice as much, and tanks break down more.",
      "Movement costs double there. Everywhere, two in five aircraft stay down.",
      WET,
    ],
  },
  bocage: {
    names: ["Clear", "Hot", "Storm", "Rain"],
    about: [
      ...DRY.about.slice(0, 2),
      "The surf is too high for landing craft, and nothing comes over the beaches. Movement is slow, and two in five aircraft stay down.",
      "Roads are slow, less comes over the beaches, and two in five aircraft stay down.",
    ],
  },
  wheatbelt: {
    names: ["Clear", "Hot", "Dust storm", "Rain"],
    about: [
      "A mob needs a dam every few days.",
      "Everybody drinks twice as much. Mobs go to the dams more often.",
      "Movement costs double.",
      "Water lies everywhere, and no mob needs a dam. Roads are slow.",
    ],
  },
  upland: {
    names: ["Clear", "Hot", "Thunderstorm", "Rain"],
    about: [DRY.about[0], DRY.about[1], DRY.about[2], WET],
  },
  rhineland: {
    names: ["Clear", "Hot", "Sleet", "Rain"],
    about: [
      ...DRY.about.slice(0, 2),
      "Movement costs double. Two in five aircraft stay down.",
      "Mud. Roads and tracks are slow, and two in five aircraft stay down.",
    ],
  },
  stony: {
    names: ["Clear", "Hot", "Sleet", "Rain"],
    about: [
      ...DRY.about.slice(0, 2),
      "Movement costs double. Two in five aircraft stay down.",
      "Mud. Roads and tracks are slow, and two in five aircraft stay down.",
    ],
  },
  ash: {
    names: DRY.names,
    about: [...DRY.about.slice(0, 3), `${WET} Little lands on the beaches.`],
  },
  aegean: { names: DRY.names, about: [...DRY.about.slice(0, 3), `${WET} Transports wait.`] },
  polder: { names: DRY.names, about: [...DRY.about.slice(0, 3), `${WET} Transports wait.`] },
  ridges: {
    names: ["Clear", "Hot", "Hard frost", "Rain"],
    about: [
      ...DRY.about.slice(0, 2),
      "Movement is slow, tanks break down more, and units outside a town lose cohesion. Two in five aircraft stay down.",
      "Roads are slow, and rivers rise. Two in five aircraft stay down.",
    ],
  },
  taiga: {
    names: ["Clear", "Hot", "Hard frost", "Snow"],
    about: [
      "Normal supply and movement, in deep snow.",
      DRY.about[1],
      "Movement is slow, tanks break down more, and units outside a town lose cohesion, the Red Army most. Two in five aircraft stay down.",
      WET,
    ],
  },
  peat: {
    names: ["Clear", "Calm", "Gale with snow", "Rain"],
    about: [
      "Normal supply and movement. Helicopters fly all day.",
      DRY.about[1],
      "No helicopter flies. Movement is slow, units outside a settlement lose cohesion, and two in five aircraft stay down.",
      "Under half of all helicopter flights get through, and tracks are slow. Two in five aircraft stay down.",
    ],
  },
  steppe: {
    names: ["Clear", "Heat and dust", "Hard frost", "Mud"],
    about: [
      "Normal supply and movement. In winter the ground is frozen hard.",
      "Units drink twice as much, and tanks break down more.",
      "Movement is slow, tanks break down more, and units outside a town lose cohesion, the Axis most. Two in five aircraft stay down.",
      "Every road is a track, and every step costs more than double. Trains still run. Two in five aircraft stay down.",
    ],
  },
};
export const SKIES = [...DRY.names];
export const SKY_ABOUT = [...DRY.about];
/** The weather and where it is, as part of a sentence. */
export const weatherNow = (sky: number, region: number) =>
  sky > 1 && !wide ? `${SKIES[sky]} in ${REGIONS[region]}` : SKIES[sky];
export const PRIORITIES = [{ name: "Off" }, { name: "Normal" }, { name: "First" }] as const;
export const MISSIONS = [
  "Spoils the work of enemy wings.",
  "Helps your fights.",
  "Hunts enemy truck columns.",
  "Bombs enemy ports.",
  "Fights over the shipping lanes.",
  "Lets units see further.",
] as const;
/** Sides whose name is a country's. */
const ADJECTIVES: Record<string, string> = {
  Japan: "Japanese",
  China: "Chinese",
  Allies: "Allied",
  Germany: "German",
  "Soviet Union": "Soviet",
  "United States": "American",
  Britain: "British",
  Argentina: "Argentine",
  Grenada: "Grenadian",
  Iraq: "Iraqi",
  Australia: "Australian",
  Emus: "Emu",
};
const RESULTS = [3, 2, 1, -1, -2, -3];
const DEGREES = ["", "Decisive ", "Strategic "];
/** How this war ended. A small fight has one line for whoever won it: its own goal. */
export function ending(s: Session) {
  const { over } = s.hud;
  const { goal, endings } = s.scene;
  const winner = over > 0 ? 0 : 1;
  const degree = endings.length ? DEGREES[Math.abs(over) - 1] : "";
  const title = `${degree}${ADJECTIVES[SIDES[winner]] ?? SIDES[winner]} victory`;
  const about =
    endings[RESULTS.indexOf(over)] ??
    `The goal was: ${goal[winner][0].toLowerCase()}${goal[winner].slice(1)}.`;
  return { title: title[0].toUpperCase() + title.slice(1), about };
}
/** The day a stage falls on. `from` is the first day of the campaign. */
export function date(stage: number, part: number, from: string, days = DAYS) {
  return dayName(from, dayOf(stage, part, days), { day: "numeric", month: "long", year: "numeric" });
}
/** The date and the hour. */
export function moment({ hud, scene }: Session) {
  const day = (hud.stage + hud.part) * DAYS;
  return `${date(hud.stage, hud.part, scene.from)}, ${String(Math.floor((day % 1) * 24)).padStart(2, "0")}:00`;
}
/** The hour of the day as armies write it, 1430, to the last ten minutes. */
export function clock({ hud }: Session) {
  const tens = Math.floor((((hud.stage + hud.part) * DAYS) % 1) * 144);
  return `${String(Math.floor(tens / 6)).padStart(2, "0")}${tens % 6}0`;
}
/** Whole days since the campaign began. */
export const dayOf = (stage: number, part = 0, days = DAYS) => Math.floor((stage + part) * days);
/** The date in a war, as 1941-03-24. */
export const today = ({ scene, hud }: Session) =>
  new Date(Date.parse(scene.from) + dayOf(hud.stage, hud.part) * 86400000).toISOString().slice(0, 10);
export function dayName(from: string, day: number, how: Intl.DateTimeFormatOptions) {
  const at = new Date(Date.parse(from) + day * 86400000);
  return at.toLocaleDateString("en-GB", { ...how, timeZone: "UTC" });
}
/** Whether a stage is a season, in a war of many years. */
export const seasonal = () => DAYS > 60;
/** What a newspaper tells of, and what is called the latest: a week, a day in a war that is over in one, or a season in one of years. */
export const period = () => (seasonal() ? "season" : DAYS < 1 ? "day" : "week");
export const periodDays = () => (seasonal() ? DAYS : DAYS < 1 ? 1 : 7);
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
  if (s.units.get(id)?.fake) return "Dummy tanks";
  // Half a mob has no arms to be named by.
  if (n.group && kind.wild) return `${kind.name}, part ${"ABCD"[n.group - 1]}`;
  return n.group ? `${s.catalog.groups[n.group - 1]} group, ${kind.name}` : kind.name;
}
/** A unit's name inside a sentence. `Rich` writes it out, with its counter before it. */
export const mention = (id: number) => `{${id}}`;
export function shortName(s: Session, u: Pick<Unit, "row" | "group">) {
  const kind = s.catalog.units[u.row];
  if (u.group && kind.wild) return `${kind.short}${"ABCD"[u.group - 1]}`;
  return u.group ? `${kind.short} ${s.catalog.groups[u.group - 1].slice(0, 3)}` : kind.short;
}

/** Companies and batteries that fight by themselves. */
const COMPANY =
  /^[A-D] (Company|Squadron), |^\d+ Battery$|Commando Company$|Warfare Cadre$|^Combat Team |Armoured Cavalry Squadron$|^The Blues and Royals$/;
/** Marks for how big a unit is, as on staff maps. */
export function echelon(name: string, group: number) {
  // A mob, and a part of one.
  if (name.endsWith(" Mob")) return group ? "I" : "II";
  if (/ Lewis gun$|^Gun lorry$/.test(name)) return "••";
  if (/ settlers$|^Boundary riders$/.test(name)) return "•••";
  if (group) return "III";
  if (COMPANY.test(name)) return "I";
  if (/ Army(,|$)/.test(name)) return "XXXX";
  if (name.includes("Battalion,")) return "II";
  if (name.endsWith(" Corps")) return "XXX";
  if (name.includes("Division")) return "XX";
  if (/Brigade|Support Group/.test(name)) return "X";
  if (/Army|Corps/.test(name)) return name.includes("Group") ? "XXXX" : "XXX";
  if (name.includes("Detachment")) return "X";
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

export type News = {
  text: string;
  tone: "good" | "bad" | "plain";
  x: number;
  z: number;
  at: boolean;
  /** What a newspaper in English puts over it, if the campaign says so. */
  head?: string;
};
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
  if (e.type === "happened") {
    const { tell, head, good, placed } = catalog.happenings[e.a];
    const tone = good > 1 || s.watching ? "plain" : good === side ? "good" : "bad";
    const seen = leadsWild(s) && !s.watching ? WILD_HAPPENED[head] : undefined;
    if (seen) return { ...say(seen[1], tone, placed), head: seen[0] };
    return { ...say(tell, tone, placed), head };
  }
  if (isWild(s)) {
    const own = wildNews(s, e, say, who(), near());
    if (own) return own;
  }
  if (s.watching) {
    // A watcher hears it told from outside, and only the news that matters.
    const lines: Record<string, () => string> = {
      town: () => {
        const text = does(e.b, "take");
        return `${text[0].toUpperCase()}${text.slice(1)} ${catalog.towns[e.a].name}.`;
      },
      arrived: () => `${who()} arrives at ${near()}.`,
      destroyed: () => `${who()} is destroyed near ${near()}.`,
      surrendered: () => `${who()} surrenders near ${near()}.`,
      left: () => `${who()} leaves for another front.`,
      rearmed: () => `${who()} gets new tanks: ${catalog.tanks[e.b]}.`,
      ships: () => `Axis ships land ${tons(e.a)}. ${tons(e.b)} sunk.`,
      weather: () => (e.a === 1 ? "A heatwave." : `${weatherNow(e.a, e.b)}.`),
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
    case "left":
      return say(`${who()} leaves for another front.`);
    case "rearmed":
      return say(`${who()} gets new tanks: ${catalog.tanks[e.b]}.`, "good");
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
        ? say(
            `Truck column hit near ${near()}. ${Math.round(e.a)} truck point${Math.round(e.a) === 1 ? "" : "s"} lost.`,
            "bad",
          )
        : say(`Enemy truck column hit near ${near()}.`, "good");
    case "ships":
      return say(`Ships land ${tons(e.a)}. ${tons(e.b)} sunk.`, e.b > e.a * 0.3 ? "bad" : "good", false);
    case "weather":
      return e.a === 1 ? say("A heatwave.", "plain", false) : say(`${weatherNow(e.a, e.b)}.`, "plain", false);
    case "noFuel":
      return say(`${who()} is out of fuel.`, "bad");
    case "noAmmo":
      return say(`${who()} is nearly out of ammunition.`, "bad");
    case "noWater":
      return say(`${who()} has no water.`, "bad");
    case "noFood":
      return say(`${who()} has nothing left to eat.`, "bad");
    case "noPasta":
      return say(`${who()} has no water for pasta. It cannot push.`, "bad");
    case "wavering":
      return say(`${who()} is close to breaking. Let it rest.`, "bad");
    case "mines":
      return say(`${who()} runs into a minefield near ${near()}.`, mine ? "bad" : "good");
    case "falseMines":
      return say(`The mines near ${near()} are false.`);
    case "workDone":
      return WORKS[e.b]?.done ? say(`${who()} ${WORKS[e.b].done} ${near()}.`, "good") : null;
    case "freed":
      return e.b === side
        ? say(`Our prisoners get away near ${near()}. They will fight again.`, "good")
        : say(`Prisoners get away near ${near()}.`, "bad");
    case "trained":
      return say(`${who()} has finished its training.`, "good");
    case "cut":
      return say(
        `${catalog.bands[e.a].name} cut the ${e.b ? "railway" : "road"} near ${near()}.`,
        catalog.bands[e.a].side === side ? "good" : "bad",
      );
    case "robbed":
      return say(
        `${catalog.bands[e.a].name} carry off ${tons(e.b)} near ${near()}.`,
        catalog.bands[e.a].side === side ? "good" : "bad",
      );
    case "flownIn":
      return mine ? say(`Helicopters put ${who()} down near ${near()}.`, "good") : null;
    case "helisLost":
      return e.b === side ? say(`A helicopter is lost. ${Math.floor(e.a)} still fly.`, "bad", false) : null;
    case "bombed": {
      const share = percent(Math.floor(e.b * 20) / 20);
      return mine
        ? say(`Enemy aircraft hit ${who()} near ${near()}. ${share} lost to bombs so far.`, "bad")
        : say(`Our aircraft hit ${who()} near ${near()}. Bombs have cost it ${share} so far.`, "good");
    }
    case "fieldHit": {
      const field = s.airfields[e.a];
      if (!field) return null;
      const { name } = catalog.airfields[field.row];
      return say(`Bombs crater the airfield at ${name}.`, e.b === side ? "bad" : "good");
    }
    case "fieldLost": {
      const many = `${Math.round(e.a)} aircraft`;
      return e.b === side
        ? say(`We lose ${many} on the airfield near ${near()}.`, "bad")
        : say(`The enemy leaves ${many} on the airfield near ${near()}.`, "good");
    }
    case "seaFight":
      return say(`Ships fight near ${near()}.`);
    case "shipsLost": {
      const row = s.squadrons.get(e.a)?.row ?? s.sailed.get(e.a) ?? 0;
      const { name, side: whose } = catalog.squadrons[row];
      const own = whose === side;
      if (e.b > 0) return say(`${name} leaves for another sea.`, own ? "bad" : "good");
      return say(`${name} is sunk near ${near()}.`, own ? "bad" : "good");
    }
    case "fleet":
      return e.a === side
        ? say(`Our warships shell the shore near ${near()}.`, "good")
        : say(`Enemy warships shell the shore near ${near()}.`, "bad");
    case "raid": {
      const own = e.a === side;
      if (e.b === 0)
        return own
          ? say(`Raiders are caught near ${near()}.`, "bad")
          : say(`Raiders are caught near ${near()}.`, "good");
      if (e.b === 2) return say(`Raiders get ${s.theatre.leader} near ${near()}.`, own ? "good" : "bad");
      return own
        ? say(`Our raiders burn supplies near ${near()}.`, "good")
        : say(`Raiders burn supplies near ${near()}.`, "bad");
    }
    case "scouted":
      return say(`A patrol has counted ${who()} near ${near()}.`, "good");
    case "unmasked":
      return e.a === side
        ? say(`The enemy finds out our dummy tanks near ${near()}.`, "bad")
        : say(`The tanks near ${near()} are only canvas.`, "good");
    case "well": {
      const { name } = catalog.towns[e.a];
      return say(e.b ? `The well at ${name} is spoiled.` : `The well at ${name} is good again.`);
    }
    case "portHit":
      return say(`Bombs damage the port at ${catalog.towns[e.a].name}.`, e.b === side ? "bad" : "good");
    default:
      return null;
  }
}

/** Pieces of work in the order of the sim: what the order says, what it is for, and how the news tells that it is done. */
export const WORKS: { name: string; about: string; now: string; done?: string }[] = [
  {
    name: "Lay mines",
    about: "They hurt and slow whoever drives in",
    now: "Laying mines",
    done: "has laid mines near",
  },
  {
    name: "Lay false mines",
    about: "Quick and cheap. They only stop the enemy until somebody walks in",
    now: "Laying false mines",
    done: "has laid false mines near",
  },
  {
    name: "Build a fort",
    about: "Makes attacks here harder, for whoever holds it. Three can be built on top of each other",
    now: "Building a fort",
    done: "has built a fort near",
  },
  {
    name: "Clear mines",
    about: "Takes up the minefield here or beside it",
    now: "Clearing mines",
    done: "has cleared the mines near",
  },
  { name: "Spoil the well", about: "Nobody can drink here until it is cleaned", now: "Spoiling the well" },
  { name: "Clean the well", about: "Makes the water good again", now: "Cleaning the well" },
  {
    name: "Send a patrol",
    about: "Counts the strongest enemy close by, and finds mines and dummy tanks. It may lose a few men",
    now: "On patrol",
  },
  {
    name: "Build dummy tanks",
    about: "From afar they look like a tank battalion, until somebody comes close",
    now: "Building dummy tanks",
    done: "has built dummy tanks near",
  },
];

/** "2 days, 30 t of stores", for a row of `WORKS`. */
export function workCost(catalog: Catalog, i: number) {
  const [stages, ammo, stores] = catalog.workCosts[i];
  const needs = [ammo && `${ammo} t of ammunition`, stores && `${stores} t of stores`];
  return [days(stages), ...needs.filter(Boolean)].join(", ");
}

/** Why a general has a unit do what it does: on the map, and in full. `{}` is the place it goes to. */
export const WHY: Record<Why, [short: string, full: string]> = {
  none: ["No orders", "No orders yet"],
  goes: ["To {}", "On its way"],
  holds: ["Holds {}", "Holds this town"],
  stands: ["Stands by", "Stands by"],
  gathers: ["Waits for others", "Waits for others, the town is too strong for it alone"],
  strikes: ["Attacks, good odds", "Attacks, the odds are good"],
  breaksOff: ["Broke off its attack", "Broke off its attack"],
  fallsBack: ["Falls back, outnumbered", "Falls back, the enemy close by is too strong"],
  rests: ["Worn out", "Rests, it is worn out"],
  waits: ["Short of supplies", "Waits for supplies"],
  trains: ["In training", "Trains behind the front"],
  surrounds: ["Cuts off a quarter", "Stands across a way out of a quarter that others attack"],
};

/** What the admiral does, and how to do it yourself. */
export const shelling = (session: Session) =>
  session.theatre.look === "river"
    ? "Gunboats shell enemies on the river's banks, up to the first river town that the enemy holds. Forts there shoot back. To choose yourself, click an enemy unit or a town on the river."
    : "Shells enemies near the coast. To choose yourself, click an enemy unit or a town by the sea.";
