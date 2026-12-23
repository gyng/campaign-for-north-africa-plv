// Finds towns and units that a newspaper in another language would print in English. It reads the data as it is.
// Usage: node tools/langs.mjs
import { readFileSync, readdirSync } from "node:fs";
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
};
/** The Latin alphabet of these has the same name for most places. */
const LATIN = ["it", "de"];
/** Names that are the same in that language. */
const KEPT = /^(King's Dragoon Guards|Kampfgruppe .+|Division (von )?[A-Z]\w+)$/;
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
  const units = readdirSync(folder).flatMap((f) => names(`${folder}/${f}`, "unit."));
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
console.log(bad ? `${bad} missing` : `ok: ${seen} names and ${Object.keys(UI).length} texts`);
process.exit(bad ? 1 : 0);
