// Finds towns, units and news from abroad that a newspaper in another language would print in English. It reads the data
// as it is.
// Usage: node tools/langs.mjs
import { readFileSync, readdirSync } from "node:fs";
import { HISTORY } from "../web/src/data/calendar.ts";
import { WORLD } from "../web/src/data/world.ts";
import { LANGUAGES } from "../web/src/lang/index.ts";
import { UI } from "../web/src/lang/ui.ts";

/** Which papers a theatre has. See `masthead` in web/src/data/paper.ts. */
const PAPERS = {
  africa: ["it"],
  russia: ["ru", "de"],
  holland: ["de"],
  china: ["zh", "ja"],
  malaya: ["ja"],
  burma: ["ja"],
  kyushu: ["ja"],
  // The papers there are set in English.
  korea: [],
  canada: [],
  vietnam: [],
  finland: [],
  luzon: ["ja"],
  falklands: [],
  normandy: ["de"],
  gulf: [],
  fulda: [],
  island: ["ja"],
  emu: [],
  cassino: ["de"],
  crete: ["de"],
  grenada: [],
  iwo: ["ja"],
  rhine: ["de"],
  // Papers in English only: see its paper.toml.
  afghan: [],
};
/** The Latin alphabet of these has the same name for most places. */
const LATIN = ["it", "de"];
/** Names that are the same in that language. */
const KEPT = /^(King's Dragoon Guards|Kampfgruppe .+|Wehrkreis .+|Division (von )?[A-Z]\w+)$/;
let bad = 0;
const fail = (text) => {
  bad++;
  console.log("FAIL", text);
};
for (const [text, row] of Object.entries(UI))
  if (row.length !== LANGUAGES.length - 1 || row.some((w) => !w)) fail(`${text}: a language is missing`);
const names = (file, table) =>
  readFileSync(file, "utf8")
    .split(/^\[/m)
    .filter((part) => part.startsWith(table))
    .flatMap((part) => /^name = "(.+)"/m.exec(part)?.[1] ?? []);
let seen = 0;
for (const [theatre, papers] of Object.entries(PAPERS)) {
  const folder = `data/${theatre}`;
  const towns = names(`${folder}/map.toml`, "town.");
  const files = readdirSync(folder).filter((f) => f.endsWith(".toml"));
  const units = files.flatMap((f) => names(`${folder}/${f}`, "unit."));
  if (!towns.length || !units.length) fail(`${theatre}: no names found`);
  for (const lang of papers) {
    const { default: press } = await import(`../web/src/lang/press/${lang}.ts`);
    if (!LATIN.includes(lang))
      for (const n of towns) if (press.town(n) === n) fail(`${lang}, ${theatre}: town ${n}`);
    for (const n of new Set([...units, "An enemy unit", "Dummy tanks"]))
      if (press.unit(n) === n && !KEPT.test(n)) fail(`${lang}, ${theatre}: unit ${n}`);
    seen += towns.length + units.length;
  }
}
// News that a campaign's paper can print: from its days, and from the three weeks before, which fill a thin page.
const DAY = 86400000;
let items = 0;
const needed = {};
for (const [theatre, papers] of Object.entries(PAPERS)) {
  const texts = readdirSync(`data/${theatre}`)
    .filter((f) => f.endsWith(".toml"))
    .map((f) => readFileSync(`data/${theatre}/${f}`, "utf8"));
  const dates = (word) =>
    texts
      .flatMap((t) => [...t.matchAll(new RegExp(`^${word} = "(\\d{4}-\\d\\d-\\d\\d)"`, "gm"))])
      .map((m) => Date.parse(m[1]));
  const [from, to] = [Math.min(...dates("from")) - 21 * DAY, Math.max(...dates("to")) + 7 * DAY];
  const during = ({ date }) => Date.parse(date) >= from && Date.parse(date) <= to;
  const news = WORLD.filter((w) => w.theatre !== theatre && during(w)).map((w) => [`${w.date} ${w.head}`, 2]);
  const notes = (HISTORY[theatre] ?? []).filter(during).map((h) => [`${h.date} ${h.text}`, 1]);
  if (!news.length) fail(`${theatre}: no news from abroad`);
  for (const lang of papers) needed[lang] = new Map([...(needed[lang] ?? []), ...news, ...notes]);
}
for (const [lang, keys] of Object.entries(needed)) {
  const { default: abroad } = await import(`../web/src/lang/world/${lang}.ts`);
  for (const [key, parts] of keys) {
    const own = abroad[key];
    if (own?.length !== parts || own.some((t) => !t.trim())) fail(`${lang}: news ${key}`);
  }
  const known = new Set([
    ...WORLD.map((w) => `${w.date} ${w.head}`),
    ...Object.values(HISTORY).flatMap((all) => all.map((h) => `${h.date} ${h.text}`)),
  ]);
  for (const key of Object.keys(abroad)) if (!known.has(key)) fail(`${lang}: nothing in English for ${key}`);
  items += keys.size;
}
console.log(
  bad ? `${bad} missing` : `ok: ${seen} names, ${items} news items and ${Object.keys(UI).length} texts`,
);
process.exit(bad ? 1 : 0);
