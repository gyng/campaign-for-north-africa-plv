// The player's own commander ("axis", "commonwealth") and who led each unit between 24 March and 18 June 1941,
// or on the day it arrives. Ranks are those held then. Units whose commander is not established are left out,
// and people without a free photograph have only a name.
// Photographs lie in public/people. Each was only cropped, scaled and toned; that is a change the CC BY-SA licence
// asks us to state, so show it with the credit.
import { PEOPLE_IN, TAKEN_OVER } from "./made/people.ts";
import { PHOTOS } from "./made/photos.ts";

export type Person = {
  name: string;
  rank: string;
  photo?: Photo;
  /** Whose orders he follows, where that is worth telling. */
  under?: string;
  /** Who leads the army in the field for him. */
  field?: string;
};
export type Photo = { file: string; credit: string; licence: string; source: string };

/** Everybody, by campaign and by the key of a unit, `axis` and `commonwealth` being the two who lead the sides. A small
 * fight (`SMALL`) uses the people of the first campaign but for its own. An empty name means nobody. */
const WARS: Partial<Record<string, Record<string, Person>>> = PEOPLE_IN;
const FIRST = PEOPLE_IN.race;
const SMALL = new Set(["passes", "derna"]);
type Next = Person & { from: string };
const AFTER: Partial<Record<string, Record<string, Next[]>>> = TAKEN_OVER;

/** Who led each unit in the whole war: whoever took it over last, in a campaign above or between two of them. */
const CAMPAIGNS = [
  ["1940-09-25", "compass"],
  ["1941-03-24", "race"],
  ["1941-11-18", "crusader"],
  ["1942-05-26", "gazala"],
  ["1942-10-23", "alamein"],
] as const;
/** Units that go by another key there (`late`: only from Gazala on), or whose key means a brigade in one campaign and a division in another. */
const SAME: Record<string, { as?: string; late?: string; only?: readonly string[] }> = {
  indian5: { only: ["compass"] },
  indian5b: { as: "indian5", only: ["gazala"] },
  indian4b: { as: "indian4", only: ["alamein"] },
  nz2b: { as: "nz2" },
  guards22: { late: "guards201" },
  british150b: { as: "british150" },
  south1: { only: ["crusader", "gazala", "alamein"] },
};
const turn = ({ from, ...who }: Next) => ({ from, who });
function overall(key: string, date: string): Person | undefined {
  const { as: other = key, late, only } = SAME[key] ?? {};
  const found = CAMPAIGNS.flatMap(([from, war]) => {
    if (only && !only.includes(war)) return [];
    const there = key === "panzer21" && war === "race" ? "light5" : late && war === "gazala" ? late : other;
    const who = WARS[war]?.[there];
    return [...(who ? [{ from, who }] : []), ...(AFTER[war]?.[there] ?? []).map(turn)];
  });
  // Before that nobody is known, so it is the first who is. A change between two campaigns says who came, not who went.
  const first = found[0]?.who ?? PEOPLE_IN.earlier[key];
  const all = [...found, ...(AFTER.full?.[key] ?? []).map(turn)].sort((a, b) =>
    a.from < b.from ? -1 : a.from > b.from ? 1 : 0,
  );
  return all.findLast((f) => f.from <= date)?.who ?? first;
}
/** The photographs of everybody, by name: who has one in one campaign has it in all. */
export const KNOWN: Record<string, Photo> = PHOTOS;

/** Who a key stands for in one scenario, by the scenario's key. With a date, whoever had taken over by then. */
export function personIn(scenario: string, key: string, date = ""): Person | undefined {
  const full = scenario === "full" ? PEOPLE_IN.full[key] : undefined;
  // The whole war has its own way to join the changes to the campaigns, but for the two who lead the sides.
  const joined = scenario === "full" && !full;
  const later = joined ? undefined : AFTER[scenario]?.[key]?.findLast((a) => a.from <= date);
  const own = SMALL.has(scenario) ? { ...FIRST, ...WARS[scenario] } : (WARS[scenario] ?? FIRST);
  const who = later ? turn(later).who : joined ? overall(key, date) : (full ?? own[key]);
  return who?.name ? { photo: KNOWN[who.name], ...who } : undefined;
}
