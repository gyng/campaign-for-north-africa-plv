// What a language needs to write the news of a war. Each language has a file beside this one. English is in
// `data/paper.ts`, because it also knows the log's own words. `node tools/langs.mjs` finds names that have no translation.
// Sentences are built so that a name can stand in them as it is, because names do not bend here for case or gender.
export type Tone = "good" | "bad" | "plain";
/** A headline or a sentence about a place and, for some, a unit. */
export type Line = (place: string, who: string) => string;
export type Lines = Partial<Record<Tone, Line[]>>;
/** Kinds of event that make news. Fights are "fight", and have a report of their own. */
export type NewsKind =
  | "town"
  | "surrendered"
  | "destroyed"
  | "raid"
  | "dumpTaken"
  | "fleet"
  | "freed"
  | "arrived"
  | "mines"
  | "portHit"
  | "retreat"
  | "rearmed"
  | "fight";
export type Press = {
  heads: Record<NewsKind, Lines>;
  /** Without a line here, the paper uses the words of the log, which are English. */
  tells: Partial<Record<NewsKind, Lines>>;
  /** What an army paper adds to good news and to bad. */
  adds: Partial<Record<Tone, string[]>>;
  town: (name: string) => string;
  unit: (name: string) => string;
  /** Some units, and how many more. */
  crew: (names: string[], more: number) => string;
  /** `long`: 0 for a short fight to 2 for a long one. `lost`: in per cent. */
  battle: (from: string, to: string, lost: [number, number], long: number) => string;
  day: (date: Date) => string;
  sums: Record<"taken" | "lost" | "theirs" | "ours" | "towns" | "units" | "fights", string>;
  /** Clear, hot, storm, rain. */
  skies: [string, string, string, string];
  /** The same without a joke, for a sober paper, by the English name of the sky. */
  plainly?: Record<string, string>;
  map: (place: string) => string;
  /** `who`: the unit in it. */
  photo: (place: string, by: "reader" | "air" | "ground" | "map", who?: string) => string;
  early: string;
  foot: string;
  /** The news from abroad and the notes from the history books: see `lang/world/`. English has none. */
  abroad?: Abroad;
};
/** Headline and text of a piece of real news, or only the text of a note, by its day and its English words. */
export type Abroad = Record<string, [head: string, text: string] | [note: string]>;

type Names = Record<string, string>;
const DIGITS: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
const roman = (t: string) =>
  [...t].reduce((n, c, i) => n + (DIGITS[c] < (DIGITS[t[i + 1]] ?? 0) ? -DIGITS[c] : DIGITS[c]), 0);
/**
 * Names of units, from a list of whole names and a list of what follows a number: "Panzer Division" with "#." for the
 * number. `write` writes the number.
 */
export function units(
  whole: Names,
  kinds: Names,
  write: (n: number, own: string) => string,
  group: (letter: string, name: string) => string,
) {
  const unit = (name: string): string => {
    if (whole[name]) return whole[name];
    const part = /^(.+) group, (.+)$/.exec(name);
    if (part) return group(part[1], unit(part[2]));
    const [, digits, latin, kind] = /^(?:(\d+)(?:st|nd|rd|th)|([IVXL]+)) (.+)$/.exec(name) ?? [];
    if (!kind || !kinds[kind]) return name;
    return kinds[kind].replace("#", write(digits ? Number(digits) : roman(latin), latin ?? digits));
  };
  return unit;
}
export const from = (names: Names) => (name: string) => names[name] ?? name;
/** Chinese and Japanese: 第六, 第二十六, 第一〇一. */
const NUMERALS = "〇一二三四五六七八九";
export function numeral(n: number) {
  if (n > 99) return [...String(n)].map((d) => NUMERALS[Number(d)]).join("");
  const [tens, ones] = [Math.floor(n / 10), n % 10];
  return `${tens > 1 ? NUMERALS[tens] : ""}${tens ? "十" : ""}${ones || !tens ? NUMERALS[ones] : ""}`;
}
