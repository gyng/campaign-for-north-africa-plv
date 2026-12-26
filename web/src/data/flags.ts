// Whose flag a unit flies, and which countries fight in a campaign.
import type { Fighter } from "../sim/core.ts";
import { FLAGS } from "./look.ts";
import { DRESS } from "./made/look.ts";

/** Units of the Commonwealth fly their own country's flag. The first letters of their key say which. */
const ABROAD = {
  aus: "australian",
  indian: "indian",
  polish: "polish",
  south: "south",
  nz: "zealand",
  // The Free French of the desert, and the French of 1991.
  french: "french",
  daguet: "tricolour",
  dutch: "dutch",
};
/** Peoples with a flag of their own beside the camp that they fought in. */
const OWN: Record<string, string> = {
  ina: "azad",
  indian: "indian",
  polish: "polish",
  dutch: "dutch",
  canadian: "canadian",
  southkorean: "southkorean",
  turkish: "turkish",
  volunteer: "volunteer",
  nlf: "nlf",
  southvietnamese: "southvietnamese",
  filipino: "filipino",
  westgerman: "westgerman",
  eastgerman: "eastgerman",
  egyptian: "egyptian",
  syrian: "syrian",
  saudi: "saudi",
  kuwaiti: "kuwaiti",
  australian: "australian",
  // The kingdom of 1935 to 1973: the cross with a crown.
  greek: "greek",
  jamaican: "jamaican",
  barbadian: "barbadian",
  cuban: "cuban",
  // The government in Kabul, whose flag changed twice in the war.
  afghan: "afghan",
};
/** Armies whose units say who they are, where the key does not. Moroccans, Algerians and Tunisians served in the army of
 * France, and Gurkhas in that of British India. */
const ARMY: Record<string, string> = { zealand: "zealand", french: "tricolour" };
/** `flags` are those that a country's war changes: the map's own, when nothing else is said. */
export const flagOf = (unit: Fighter, flags = FLAGS) => {
  const flag = plainFlag(unit);
  // The Union Jack was the official flag of British India.
  return flag === "indian" ? "commonwealth" : (flags[flag] ?? flag);
};
const plainFlag = ({ key, nation, people }: Fighter) =>
  OWN[people]
    ? OWN[people]
    : nation === "german"
      ? "axis"
      : [
            "italian",
            "japanese",
            "american",
            "chinese",
            "soviet",
            "northkorean",
            "northvietnamese",
            "finnish",
            "argentine",
            "grenadian",
            "iraqi",
            "mujahideen",
            "emu",
          ].includes(nation)
        ? nation
        : (Object.entries(ABROAD).find(([start]) => key.startsWith(start))?.[1] ??
          ARMY[people] ??
          "commonwealth");

/** Whose flag it is. */
const NAMES: Record<string, string> = {
  afghan: "Government in Kabul",
  american: "United States",
  argentine: "Argentina",
  australian: "Australia",
  axis: "Germany",
  azad: "Indian National Army",
  barbadian: "Barbados",
  canadian: "Canada",
  chinese: "China",
  commonwealth: "Britain",
  cuban: "Cuba",
  dutch: "Netherlands",
  eastgerman: "East Germany",
  egyptian: "Egypt",
  // The campaign's own page does not say it either.
  emu: "Unknown",
  fifty: "United States",
  filipino: "Philippines",
  finnish: "Finland",
  french: "Free France",
  greek: "Greece",
  grenadian: "Grenada",
  indian: "India",
  iraqi: "Iraq",
  italian: "Italy",
  jamaican: "Jamaica",
  japanese: "Japan",
  kuwaiti: "Kuwait",
  mujahideen: "Afghan resistance",
  nlf: "National Liberation Front",
  northkorean: "North Korea",
  northvietnamese: "North Vietnam",
  polish: "Poland",
  saudi: "Saudi Arabia",
  south: "South Africa",
  southkorean: "South Korea",
  southvietnamese: "South Vietnam",
  soviet: "Soviet Union",
  syrian: "Syria",
  tricolour: "France",
  turkish: "Turkey",
  volunteer: "China",
  westgerman: "West Germany",
  zealand: "New Zealand",
};
/** The countries that fight on a side of a campaign, each once. */
export function countries(party: readonly Fighter[], theatre: string) {
  const all = party.map((unit) => ({
    flag: flagOf(unit, DRESS[theatre]?.flags ?? {}),
    name: NAMES[plainFlag(unit)],
  }));
  return all.filter(({ name }, i) => all.findIndex((other) => other.name === name) === i);
}
