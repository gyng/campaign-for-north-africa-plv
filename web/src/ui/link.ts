// A link to a new campaign with everything chosen. It names things by keys, because rows move when a campaign is added.
// Anybody can write a link, so a value that is not known counts as one that was left out.
import type { Catalog } from "../sim/core.ts";
import { SKILLS, TEMPERS, WATCHER } from "../sim/session.ts";
import type { Settings } from "./settings.ts";

/** What the player's settings remember of a set-up. */
export type Terms = Pick<Settings, "clock" | "skill" | "temper"> & {
  ruleset: number;
  /** The side with a handicap in its favour, from 1. 0 is nobody. */
  help: number;
};
/** A set-up. `seed` is there only when everybody is to have the same war. */
export type Setting = { scenario: number; side: number; terms: Terms; seed?: number };

/** What a link does not say. The rules are then those that the campaign recommends. */
const USUAL: Terms = { clock: 0, ruleset: 0, help: 0, skill: "normal", temper: "any" };
/** The tables of data/rulesets.toml in their order. The catalog does not have their keys. */
export const RULES = ["standard", "book", "quick"];
const NAMES = ["campaign", "side", "clock", "rules", "help", "skill", "temper", "seed"];

const plain = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "-");
const sidesOf = ({ scenarios, theatres }: Catalog, scenario: number) =>
  theatres[scenarios[scenario].theatre].sides.map(plain);

/** The link, on the page at this address. */
export function linkTo({ scenario, side, terms, seed }: Setting, catalog: Catalog, page: string): string {
  const { clock, ruleset, help, skill, temper } = terms;
  const all: Record<string, string | false | undefined> = {
    campaign: catalog.scenarios[scenario].key,
    side: side === WATCHER ? "watch" : side > 0 && sidesOf(catalog, scenario)[side],
    clock: clock !== USUAL.clock && "strict",
    rules: ruleset !== catalog.scenarios[scenario].rules && RULES[ruleset],
    help: help > 0 && sidesOf(catalog, scenario)[help - 1],
    skill: skill !== USUAL.skill && skill,
    temper: temper !== USUAL.temper && temper,
    seed: seed?.toString(),
  };
  const url = new URL(page);
  url.hash = "";
  url.search = "";
  for (const name of NAMES) if (all[name]) url.searchParams.set(name, all[name]);
  return url.href;
}

/** The key of the campaign that an address names, known or not. */
export const campaignIn = (search: string) => new URLSearchParams(search).get("campaign");

/** The set-up in an address, or null if it has none. `scenario` is -1 when this version does not have the campaign. */
export function readLink(search: string, catalog: Catalog): Setting | null {
  const query = new URLSearchParams(search);
  if (!query.has("campaign")) return null;
  const word = (name: string) => plain(query.get(name) ?? "");
  const scenario = catalog.scenarios.findIndex(
    (s) => s.key === word("campaign") && (s.kind === "campaign" || s.kind === "skirmish"),
  );
  if (scenario < 0) return { scenario, side: 0, terms: USUAL };
  const side = word("side");
  const rules = RULES.slice(0, catalog.rulesets.length).indexOf(word("rules"));
  const digits = word("seed");
  const seed = /^\d{1,10}$/.test(digits) && Number(digits) < 2 ** 32 ? Number(digits) : undefined;
  return {
    scenario,
    side: side === "watch" ? WATCHER : Math.max(0, sidesOf(catalog, scenario).indexOf(side)),
    terms: {
      clock: word("clock") === "strict" ? 1 : 0,
      ruleset: rules < 0 ? catalog.scenarios[scenario].rules : rules,
      help: sidesOf(catalog, scenario).indexOf(word("help")) + 1,
      skill: SKILLS.find((s) => s === word("skill")) ?? USUAL.skill,
      temper: TEMPERS.find((s) => s === word("temper")) ?? USUAL.temper,
    },
    seed,
  };
}

/** The rest of an address. Else the page would open on the set-up each time it loads. */
export function withoutLink(search: string): string {
  const rest = search
    .replace(/^\?/, "")
    .split("&")
    .filter((part) => part && !NAMES.includes(part.split("=")[0]));
  return rest.length ? `?${rest.join("&")}` : "";
}
