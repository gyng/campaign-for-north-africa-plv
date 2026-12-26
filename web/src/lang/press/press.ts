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

export const from = (names: Record<string, string>) => (name: string) => names[name] ?? name;
