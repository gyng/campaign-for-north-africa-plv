// What the page says and shows of each country is in `data/<country>/page/*.toml`. This turns it into the modules in
// `web/src/data/made`, which the type checker reads like any other. Vite runs it, and `node tools/pages.mjs` does too.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parse } from "smol-toml";

/** One list: a file in the folders, and the tables of it that go into one record each. `list` puts all that a country has
 * of it under the country's name, and so does `one` for what is there only once. `sides` sorts entries that name their `war` and `side` into two rows for each war. */
const LISTS = [
  { file: "streets", tables: { town: { name: "STREETS", type: "Sketch", from: "streets" } } },
  {
    file: "people",
    tables: {
      people: { name: "PEOPLE_IN", type: "Record<string, Person>", from: "people", uses: "Person" },
      after: {
        name: "TAKEN_OVER",
        type: "Record<string, (Person & { from: string })[]>",
        from: "people",
        uses: "Person",
      },
      voice: { name: "VOICE_OF", type: "Manner", from: "voices" },
    },
  },
  { file: "photos", tables: { photo: { name: "PHOTOS", type: "Photo", from: "people" } } },
  {
    file: "links",
    tables: Object.fromEntries(
      ["unit", "person", "tank", "war", "town"].map((k) => [
        k,
        { name: `${k.toUpperCase()}_PAGES`, type: "string", from: "wiki" },
      ]),
    ),
  },
  { file: "doubts", tables: { doubt: { name: "DOUBTS", type: "string", from: "errata" } } },
  { file: "kit", tables: { kit: { name: "KITS", type: "Kit", from: "wiki", list: true } } },
  { file: "paper", tables: { paper: { name: "OWN_PAPERS", type: "Paper", from: "paper", list: true } } },
  {
    file: "look",
    tables: {
      land: { name: "LANDS", type: "Country", from: "look" },
      dress: { name: "DRESS", type: "Dress", from: "look", one: true },
      side: { name: "COLOURS", type: "{ blue: number }", from: "look", one: true, uses: "string" },
    },
  },
  {
    file: "forces",
    tables: {
      tank: { name: "TANKS_IN", type: "Tanks", from: "forces", one: true },
      squadron: { name: "SQUADRONS_IN", type: "Ships", from: "forces", one: true },
      force: { name: "FORCES", type: "Force", from: "forces", list: true },
    },
  },
  { file: "history", tables: { day: { name: "DAYS_PAST", type: "Past", from: "calendar", list: true } } },
  {
    file: "plans",
    tables: {
      plan: { name: "GOALS", type: "readonly [Plan, Plan]", from: "todo", uses: "Plan" },
      phase: {
        name: "STAGES",
        type: "readonly [Phase[], Phase[]]",
        from: "todo",
        uses: "Phase",
        sides: true,
      },
      hint: { name: "HINTS", type: "string", from: "todo" },
    },
  },
];
const DATA = "data";
/** What no country has to itself. */
const COMMON = "data/page";
const OUT = "web/src/data/made";

// Sorted, as not every system lists folders in the same order.
const countries = () =>
  readdirSync(DATA, { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() && d.name !== "page" ? [d.name] : []))
    .sort();

const read = (country, file) => load(`${DATA}/${country}/page/${file}.toml`);
function load(path) {
  if (!existsSync(path)) return {};
  try {
    return parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new Error(`${path}: ${e.message}`, { cause: e });
  }
}

const bySide = (rows) => {
  const wars = {};
  for (const { war, side, ...rest } of rows) (wars[war] ??= [[], []])[side].push(rest);
  return wars;
};

/** The modules, by file name. */
export function pages() {
  const made = {};
  for (const { file, tables } of LISTS) {
    const all = countries().map((country) => [country, read(country, file)]);
    for (const [country, t] of all)
      for (const key of Object.keys(t))
        if (!tables[key]) throw new Error(`data/${country}/page/${file}.toml: nothing reads "${key}"`);
    const parts = Object.entries(tables).map(([key, { name, type, list, one, sides }]) => {
      const record = {};
      for (const [country, t] of all) {
        if (!t[key]) continue;
        const add = list || one ? { [country]: t[key] } : sides ? bySide(t[key]) : t[key];
        for (const [k, v] of Object.entries(add)) {
          if (k in record)
            throw new Error(`data/${country}/page/${file}.toml: another country has "${k}" too`);
          record[k] = v;
        }
      }
      const lines = Object.entries(record).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`);
      return `export const ${name}: Record<string, ${list ? `${type}[]` : type}> = {\n${lines.join("")}};\n`;
    });
    const types = new Map();
    for (const { type, uses = type, from } of Object.values(tables))
      if (uses !== "string") types.set(from, (types.get(from) ?? new Set()).add(uses));
    const imports = [...types].map(
      ([from, names]) => `import type { ${[...names].join(", ")} } from "../${from}.ts";\n`,
    );
    made[`${file}.ts`] =
      `// Made by tools/pages.mjs from data/*/page/${file}.toml. Change that file, not this one.\n${imports.join("")}\n${parts.join("\n")}`;
  }
  const { voice } = load(`${COMMON}/voices.toml`);
  const voices = Object.entries(voice).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`);
  made["voices.ts"] =
    `// Made by tools/pages.mjs from data/page/voices.toml. Change that file, not this one.\nimport type { Voice } from "../voices.ts";\n\nexport const VOICES: Record<string, Voice> = {\n${voices.join("")}};\n`;
  return made;
}

/** Writes those that changed, and gives back their names. */
export function write() {
  mkdirSync(OUT, { recursive: true });
  return Object.entries(pages()).flatMap(([file, text]) => {
    const path = `${OUT}/${file}`;
    if (existsSync(path) && readFileSync(path, "utf8").replaceAll("\r\n", "\n") === text) return [];
    writeFileSync(path, text);
    return [file];
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (process.argv[2] === "check") {
    const old = write();
    if (old.length)
      throw new Error(`These were not made anew after a change in data/: ${old.join(" ")}. Now they are.`);
  } else console.log(write().join(" ") || "nothing changed");
}
