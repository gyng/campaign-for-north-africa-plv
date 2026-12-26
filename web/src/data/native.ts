// What a unit is called in its own army, for the setting "Unit names". The code goes by the English name everywhere,
// `fullName`, and only what the player reads comes from here.
import { type Tongue, units } from "../lang/units/names.ts";
import type { Session } from "../sim/session.ts";
import { fullName, shortName } from "./words.ts";

const TONGUES = {
  de: () => import("../lang/units/de.ts"),
  it: () => import("../lang/units/it.ts"),
  ru: () => import("../lang/units/ru.ts"),
  ja: () => import("../lang/units/ja.ts"),
  zh: () => import("../lang/units/zh.ts"),
  ko: () => import("../lang/units/ko.ts"),
  vi: () => import("../lang/units/vi.ts"),
  es: () => import("../lang/units/es.ts"),
  fi: () => import("../lang/units/fi.ts"),
  ar: () => import("../lang/units/ar.ts"),
  fr: () => import("../lang/units/fr.ts"),
  pl: () => import("../lang/units/pl.ts"),
  el: () => import("../lang/units/el.ts"),
  nl: () => import("../lang/units/nl.ts"),
  tr: () => import("../lang/units/tr.ts"),
} satisfies Record<string, () => Promise<{ default: Tongue }>>;
/** What each nation in units.toml speaks. One that is not here has English names. */
export const SPEAKS: Record<string, keyof typeof TONGUES> = {
  german: "de",
  westgerman: "de",
  eastgerman: "de",
  italian: "it",
  soviet: "ru",
  japanese: "ja",
  chinese: "zh",
  volunteer: "zh",
  southkorean: "ko",
  northkorean: "ko",
  northvietnamese: "vi",
  nlf: "vi",
  southvietnamese: "vi",
  argentine: "es",
  cuban: "es",
  finnish: "fi",
  iraqi: "ar",
  egyptian: "ar",
  syrian: "ar",
  saudi: "ar",
  kuwaiti: "ar",
  french: "fr",
  canadian: "fr",
  polish: "pl",
  greek: "el",
  dutch: "nl",
  turkish: "tr",
};

type Known = { lang: string; name: (english: string) => string };
const known = new Map<string, Known>();
let on = false;
/** Turns native names on or off, and loads the languages of these nations. */
export async function speakNative(wanted: boolean, nations: Iterable<string>) {
  on = wanted;
  if (!on) return;
  await Promise.all(
    [...new Set(nations)].map(async (nation) => {
      const tongue = SPEAKS[nation];
      if (!tongue || known.has(nation)) return;
      const { default: t } = await TONGUES[tongue]();
      known.set(nation, { lang: t.lang, name: units(t.books[nation], t) });
    }),
  );
}
/** One name, whatever the setting is, or null if it is the same in English. */
export function translate(nation: string, english: string) {
  const own = known.get(nation);
  const text = own?.name(english);
  return own && text && text !== english ? { text, lang: own.lang } : null;
}
/** The unit's own name, or null if the English one is to be shown. */
export function native(s: Session, id: number) {
  const row = s.names.get(id)?.row;
  return on && row !== undefined ? translate(s.catalog.units[row].people, fullName(s, id)) : null;
}
/** For tooltips: the unit's own name, and the English one behind it. */
export function bothNames(s: Session, id: number) {
  const own = native(s, id);
  // The marks keep Arabic from turning the brackets round.
  return own ? `\u2068${own.text}\u2069 (${fullName(s, id)})` : fullName(s, id);
}
/** For the labels on the map, which are HTML. Our own names have nothing in them that could be markup. */
export function nameHtml(s: Session, id: number) {
  const own = native(s, id);
  return own ? `<bdi lang="${own.lang}">${own.text}</bdi>` : fullName(s, id);
}
/** Room on a label, in letters. Chinese signs and Korean blocks take two. */
const ROOM = 22;
const wide = (text: string) => [...text].reduce((n, c) => n + (c > "\u2e80" ? 2 : 1), 0);
/** How wide the name is that the player reads, in letters. */
export const nameWidth = (s: Session, id: number) => wide(native(s, id)?.text ?? fullName(s, id));
/** The unit's own name if a label has room for it, and its short mark if not. */
export function labelHtml(s: Session, u: Parameters<typeof shortName>[1] & { id: number }) {
  const own = native(s, u.id);
  return own && wide(own.text) <= ROOM ? nameHtml(s, u.id) : shortName(s, u);
}
