// What your staff would tell you now: one thing, the most useful first, with a button that helps.
import { isWild } from "../data/wild.ts";
import { days, mention, nearest } from "../data/words.ts";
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
/** Units needed at a fortress before an attack has a chance. */
const ENOUGH = 3;
const STORM = 2;
/** Hexes that count as near. */
const CLOSE = 9;
/** Size of a garrison that is enough: two brigades, or a division. */
const GARRISON = 5;
const CALM = "All is quiet. Units that stand still near a dump rest and fill up.";
/** Below this many turns' worth at the front, something is short. */
const THIN = 1.4;
const SHORT = {
  fuel: "Every truck you lose now costs you distance later, so do not outrun them.",
  ammo: "Attack only where it matters, and let the guns fill up first.",
  stores:
    "Hungry units lose cohesion, and then men. Stop where the trucks can reach you, or take a town with stocks.",
} as const;

export function advice(desk: Desk): Advice {
  const { session } = desk;
  if (isWild(session)) return wildAdvice(desk);
  const { catalog, hud, towns, mine } = session;
  const axis = session.side === 0;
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
      text: `${name(broken)} has broken. Move it away from the enemy and leave it alone for some days.`,
      act: show(broken),
    };
  const stuck = led.find((u) => state(u) === "noFuel" || (u.fuel < 0.1 && u.dump < 0));
  if (stuck)
    return {
      id: `stuck${stuck.id}`,
      urgent: true,
      text: `${name(stuck)} has no fuel, and ${stuck.dump < 0 ? "no dump is in reach" : "its dump has none"}. Put the dump nearest to it first in line for trucks.`,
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
      text: `${name(alone)} cannot take much more. Send help, or pull it out while it still holds together.`,
      act: show(alone),
    };
  if (key) {
    const near = mine.filter((u) => gap(u, key) < CLOSE);
    const act = open(`Show ${place.name}`, () => desk.goTo(key.x, key.z, 24));
    if (key.side !== session.side) {
      if (place.fort && plan?.advance && !early && near.length && near.length < ENOUGH)
        return {
          id: "key",
          text: `The forts of ${place.name} will wear one unit down. Wait until three stand outside, rested and full, and go in together.`,
          act,
        };
    } else if (near.reduce((sum, u) => sum + u.size, 0) < GARRISON)
      return {
        id: "garrison",
        text: `${place.name} is nearly empty. Two brigades there can hold off a much larger force.`,
        act,
      };
  }
  if (hud.sky >= STORM)
    return {
      id: `sky${hud.sky}`,
      text: "Two in five aircraft stay down in this weather, and moving costs more. It is a good time to rest and fill the dumps.",
    };
  const staff = catalog.scenarios[session.scenario].kind === "lesson" ? null : session.advised();
  // An attack that the computer would make here, by units that are not on it yet.
  const chance = staff?.notes
    .filter((n) => n.why === "strikes" && led.some((u) => u.id === n.id && u.goal !== n.post))
    .map((n) => n.post)[0];
  if (staff && chance !== undefined) {
    const party = staff.notes.filter((n) => n.why === "strikes" && n.post === chance);
    const foe = [...session.units.values()].find((u) => u.side !== session.side && u.hex === chance);
    // There is room for three names. The button picks them all.
    const names = party.slice(0, party.length > 3 ? 2 : 3).map((n) => mention(n.id));
    if (party.length > 3) names.push(`${party.length - 2} others`);
    const last = names.pop();
    const who = names.length ? `${names.join(", ")} and ${last}` : last;
    if (foe)
      return {
        id: `chance${chance}`,
        text: `${who} can beat ${name(foe)} ${party.length > 1 ? "if they go in together" : "now"}. The odds are on our side.`,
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
      text: `${catalog.towns[thin.town].name} is in danger, and too few of us are near it. Send somebody who can hold.`,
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
      text: `${name(digger)} has the time and the stores to build a fort at ${nearest(session, digger).name}. The enemy will want this town.`,
      act: open("Build it", () => desk.send("work", digger.id, catalog.works.indexOf("fort"))),
    };
  const lazy = led.find((u) => state(u) === "resting" && u.goal < 0 && u.cohesion >= 0 && u.fuel > 0.7);
  const front = [...session.dumps.values()].filter(
    (d) => d.side === session.side && d.base === 0 && led.some((u) => u.dump === d.id),
  );
  const last = (good: keyof typeof SHORT) => {
    const need = front.reduce((sum, d) => sum + d[GOODS[good].need], 0);
    return need > 1 ? front.reduce((sum, d) => sum + d[good], 0) / need : 99;
  };
  const [short] = (Object.keys(SHORT) as (keyof typeof SHORT)[]).sort((a, b) => last(a) - last(b));
  if (hud.stage > 2 && last(short) < THIN) {
    const { name: what } = GOODS[short];
    return {
      id: `short-${short}`,
      text: `${last(short) < 0.1 ? `There is no ${what} left at the front` : `The ${what} at the front lasts about ${days(last(short))}`}. ${SHORT[short]}`,
      act: open("Show supply", () => desk.set({ supply: true })),
    };
  }
  if (lazy && plan?.hurry && hud.stage < 8)
    return {
      id: `idle${lazy.id}`,
      text: `${name(lazy)} is rested and full near ${nearest(session, lazy).name}. ${plan.hurry}`,
      act: show(lazy),
    };
  if (axis && session.theatre.fleet && towns.some((t) => t.ships > 0) && hud.stage > 4 && hud.stage % 3 === 0)
    return {
      id: "ships",
      text: `The next ships arrive in ${days(hud.toShips)}. A port nearer the front saves a week on the road, but more of them sink.`,
      act: open("Open ships", () => desk.open("ships")),
    };
  return { id: "calm", text: plan?.calm ?? CALM };
}
