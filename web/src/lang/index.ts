// Languages. The game is written in English, and `t` looks a text up in the chosen language. A text that has no
// translation yet stays English, so a language can grow bit by bit. This is a start: the menu, the settings and the
// names of buttons. The newspaper has languages of its own, in `lang/press`.
import { UI } from "./ui.ts";

export const LANGUAGES = [
  { key: "en", name: "English" },
  { key: "it", name: "Italiano" },
  { key: "de", name: "Deutsch" },
  { key: "ru", name: "Русский" },
  { key: "ja", name: "日本語" },
  { key: "zh", name: "中文" },
] as const;
export type Language = (typeof LANGUAGES)[number]["key"];

let words: Record<string, string> = {};
/** Chooses the language for every `t` after it. The page draws itself again when a setting changes. */
export function speak(language: Language) {
  const at = LANGUAGES.findIndex((l) => l.key === language) - 1;
  words = Object.fromEntries(Object.entries(UI).map(([english, all]) => [english, all[at] ?? english]));
  if (typeof document !== "undefined")
    document.documentElement.lang = language === "zh" ? "zh-Hant" : language;
}
export const t = (english: string) => words[english] ?? english;
