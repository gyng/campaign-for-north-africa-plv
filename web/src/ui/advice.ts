// What your staff would tell you now: one thing, the most useful first, with a button that helps. The words are those of the
// side's commander, in data/page/voices.toml.
import { nameWidth } from "../data/native.ts";
import { personIn } from "../data/people.ts";
import { line, type Kind } from "../data/voices.ts";
import { isWild } from "../data/wild.ts";
import { days, mention, nearest, today } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { GOODS } from "./chain.ts";
import type { Desk } from "./desk.ts";
import { planOf } from "./steps.ts";
import { wildAdvice } from "./wild.ts";

export type Advice = {
  id: string;
  text: string;
  /** Says it at once, whatever was there before. */
  urgent?: boolean;
  act?: { label: string; run: () => void };
};
/** Letters of units' names in one piece of advice, so that it ends above the to-do list. */
const NAMES = 125;
/** Units needed at a fortress before an attack has a chance. */
const ENOUGH = 3;
const STORM = 2;
/** Hexes that count as near. */
const CLOSE = 9;
/** Size of a garrison that is enough: two brigades, or a division. */
const GARRISON = 5;
/** Below this many turns' worth at the front, something is short. */
const THIN = 1.4;
const SHORT = ["fuel", "ammo", "stores"] as const;

export function advice(desk: Desk): Advice {
  const { session } = desk;
  if (isWild(session)) return wildAdvice(desk);
  const { catalog, hud, towns, mine } = session;
  const axis = session.side === 0;
  const speaker = personIn(session.scene.key, axis ? "axis" : "commonwealth", today(session));
  const say = (kind: Kind, words?: Record<string, string>) => line(speaker?.name, kind, words);
  const show = (u: Unit) => ({
    label: "Show me",
    run: () => {
      desk.pickAll([u.id]);
      desk.goTo(u.x, u.z, 24);
    },
  });
  const open = (label: string, run: () => void) => ({ label, run });
  const name = (u: Unit) => mention(u.id);
  const state = (u: Unit) => catalog.states[u.state];
  const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  const plan = planOf(session);
  const at = catalog.towns.findIndex((t) => t.key === plan?.key);
  const [key, place] = [towns[at], catalog.towns[at]];
  /** Somewhere else comes first, even if a few men already stand outside the last town. */
  const [way, start] = plan?.first ?? [];
  const early =
    way === "take" &&
    start !== plan?.key &&
    towns[catalog.towns.findIndex((t) => t.key === start)]?.side !== session.side;
  const led = mine.filter((u) => !u.delegated);

  const broken = led.find((u) => state(u) === "broken" && u.goal < 0);
  if (broken)
    return {
      id: `broken${broken.id}`,
      urgent: true,
      text: say("broken", { unit: name(broken) }),
      act: show(broken),
    };
  const stuck = led.find((u) => state(u) === "noFuel" || (u.fuel < 0.1 && u.dump < 0));
  if (stuck)
    return {
      id: `stuck${stuck.id}`,
      urgent: true,
      text: say(stuck.dump < 0 ? "stuckFar" : "stuckDry", { unit: name(stuck) }),
      act: open("Show supply", () => {
        desk.set({ supply: true });
        desk.goTo(stuck.x, stuck.z, 34);
      }),
    };
  const alone = led.find((u) => state(u) === "defending" && u.cohesion < catalog.brokenAt * 0.4);
  if (alone)
    return {
      id: `alone${alone.id}`,
      urgent: true,
      text: say("alone", { unit: name(alone) }),
      act: show(alone),
    };
  if (key) {
    const near = mine.filter((u) => gap(u, key) < CLOSE);
    const act = open(`Show ${place.name}`, () => desk.goTo(key.x, key.z, 24));
    if (key.side !== session.side) {
      if (place.fort && plan?.advance && !early && near.length && near.length < ENOUGH)
        return {
          id: "key",
          text: say("key", { town: place.name }),
          act,
        };
    } else if (near.reduce((sum, u) => sum + u.size, 0) < GARRISON)
      return {
        id: "garrison",
        text: say("garrison", { town: place.name }),
        act,
      };
  }
  if (hud.sky >= STORM)
    return {
      id: `sky${hud.sky}`,
      text: say("sky"),
    };
  const staff = catalog.scenarios[session.scenario].kind === "lesson" ? null : session.advised();
  // An attack that the computer would make here, by units that are not on it yet.
  const chance = staff?.notes
    .filter((n) => n.why === "strikes" && led.some((u) => u.id === n.id && u.goal !== n.post))
    .map((n) => n.post)[0];
  if (staff && chance !== undefined) {
    const party = staff.notes.filter((n) => n.why === "strikes" && n.post === chance);
    const foe = [...session.units.values()].find((u) => u.side !== session.side && u.hex === chance);
    // There is room for three names, or fewer long ones. The button picks them all.
    let count = party.length > 3 ? 2 : party.length;
    const long = () =>
      [...party.slice(0, count), ...(foe ? [foe] : [])].reduce((sum, n) => sum + nameWidth(session, n.id), 0);
    while (count > 1 && long() > NAMES) count--;
    const names = party.slice(0, count).map((n) => mention(n.id));
    const rest = party.length - count;
    if (rest) names.push(`${rest} other${rest > 1 ? "s" : ""}`);
    const last = names.pop();
    const who = names.length ? `${names.join(", ")} and ${last}` : last;
    if (foe && who)
      return {
        id: `chance${chance}`,
        text: say(party.length > 1 ? "chanceMany" : "chanceOne", { who, foe: name(foe) }),
        act: open(party.length > 1 ? "Pick them" : "Pick it", () => {
          desk.pickAll(party.map((n) => n.id));
          desk.goTo(foe.x, foe.z, 24);
        }),
      };
  }
  // A town that matters, with less near it than the computer would keep there, and an enemy who could get to it.
  const foes = [...session.units.values()].filter((u) => u.side !== session.side);
  const thin = staff?.keeps.find((k) => {
    const t = towns[k.town];
    if (!foes.some((u) => gap(u, t) < 2 * CLOSE)) return false;
    const near = mine.filter((u) => gap(u, t) < CLOSE).reduce((sum, u) => sum + u.defence, 0);
    return near * catalog.scale < k.need * 0.6;
  });
  if (thin)
    return {
      id: `thin${thin.town}`,
      text: say("thin", { town: catalog.towns[thin.town].name }),
      act: open(`Show ${catalog.towns[thin.town].name}`, () =>
        desk.goTo(towns[thin.town].x, towns[thin.town].z, 24),
      ),
    };
  // Somebody holds a town that matters, and could make it harder to take.
  const FORT = 1 << catalog.works.indexOf("fort");
  const digger = staff?.keeps
    .map((k) => led.find((u) => u.hex === towns[k.town].hex && u.work < 0 && u.goal < 0 && u.can & FORT))
    .find(Boolean);
  if (digger)
    return {
      id: `dig${digger.id}`,
      text: say("dig", { unit: name(digger), town: nearest(session, digger).name }),
      act: open("Build it", () => desk.send("work", digger.id, catalog.works.indexOf("fort"))),
    };
  const lazy = led.find((u) => state(u) === "resting" && u.goal < 0 && u.cohesion >= 0 && u.fuel > 0.7);
  const front = [...session.dumps.values()].filter(
    (d) => d.side === session.side && d.base === 0 && led.some((u) => u.dump === d.id),
  );
  const last = (good: (typeof SHORT)[number]) => {
    const need = front.reduce((sum, d) => sum + d[GOODS[good].need], 0);
    return need > 1 ? front.reduce((sum, d) => sum + d[good], 0) / need : 99;
  };
  const [short] = SHORT.toSorted((a, b) => last(a) - last(b));
  if (hud.stage > 2 && last(short) < THIN) {
    const words = { goods: GOODS[short].name, days: days(last(short)) };
    return {
      id: `short-${short}`,
      text: `${say(last(short) < 0.1 ? "none" : "low", words)} ${say(short)}`,
      act: open("Show supply", () => desk.set({ supply: true })),
    };
  }
  if (lazy && plan?.hurry && hud.stage < 8)
    return {
      id: `idle${lazy.id}`,
      text: `${say("idle", { unit: name(lazy), town: nearest(session, lazy).name })} ${plan.hurry}`,
      act: show(lazy),
    };
  if (axis && session.theatre.fleet && towns.some((t) => t.ships > 0) && hud.stage > 4 && hud.stage % 3 === 0)
    return {
      id: "ships",
      text: say("ships", { days: days(hud.toShips) }),
      act: open("Open ships", () => desk.open("ships")),
    };
  return { id: "calm", text: plan?.calm ?? say("calm") };
}
