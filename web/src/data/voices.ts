// How the commanders talk in the advice: the lines of data/page/voices.toml, and who has which. The words are ours.
import { VOICE_OF } from "./made/people.ts";
import { VOICES } from "./made/voices.ts";

/** What `advice.ts` has to say. `low` and `none` go before the line of the goods. */
export type Kind =
  | "broken"
  | "stuckFar"
  | "stuckDry"
  | "alone"
  | "key"
  | "garrison"
  | "sky"
  | "chanceMany"
  | "chanceOne"
  | "thin"
  | "dig"
  | "low"
  | "none"
  | "fuel"
  | "ammo"
  | "stores"
  | "idle"
  | "ships"
  | "calm";
/** Its lines, and the voice that has the rest. */
export type Voice = Partial<Record<Kind, string>> & { like?: string };
/** Somebody's voice, and the source that tells how he spoke. */
export type Manner = { voice: string; after?: string; link?: string };

/** For those of whom nobody wrote how they spoke, and for the staff of nobody in particular. */
const PLAIN = "staff";

export const mannerOf = (name = ""): Manner | undefined => VOICE_OF[name];
/** One line as a voice has it, before the names are filled in. */
export function lineOf(voice: string, kind: Kind): string {
  const { [kind]: own, like = PLAIN } = VOICES[voice];
  return own ?? lineOf(like, kind);
}
/** What a commander says, with the names filled in. */
export const line = (name: string | undefined, kind: Kind, words: Record<string, string> = {}) =>
  lineOf(mannerOf(name)?.voice ?? PLAIN, kind).replace(/\{([a-z]+)\}/g, (_, w: string) => words[w]);
