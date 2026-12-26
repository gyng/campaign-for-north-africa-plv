// The setting "Unit names": every unit of an army that we have names for gets its own, and no two in a campaign share one.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SPEAKS, bothNames, labelHtml, native, speakNative, translate } from "../../web/src/data/native.ts";
import { fullName } from "../../web/src/data/words.ts";
import { campaign, core, session } from "./war.mjs";

/** The same in both languages. */
const SAME = /^(Kampfgruppe [A-Z]\w+|Division (Erdmann|von Tettau|Daguet)|Wehrkreis XII)$/;
/** Stay English, because we found no name that the army is sure to have used. */
const UNSURE = ["Euphrates Garrison", "Tallil Garrison"];
/** Only the regiment from Quebec has a French name. The rest of its army is English. */
const FEW = { canadian: ["Royal 22e Regiment"] };

const { scenarios } = (await core()).catalog;
/** The units of every campaign. The sim has those of one country at a time. */
const wars = [];
for (const [i, { key }] of scenarios.entries()) {
  const { catalog } = await core(i);
  wars.push({ key, units: catalog.units.filter((u) => u.scenario === i) });
}
const all = wars.flatMap((w) => w.units);
await speakNative(
  true,
  all.map((u) => u.people),
);

test("every unit of an army with a list has its own name", () => {
  const left = new Set();
  for (const { people, name } of all) {
    if (!SPEAKS[people] || SAME.test(name)) continue;
    if (FEW[people] && !FEW[people].includes(name)) continue;
    const own = translate(people, name);
    if (!own) left.add(name);
    else assert.doesNotMatch(own.text, /[#<>&]|undefined/, name);
  }
  assert.deepEqual([...left].toSorted(), UNSURE);
  for (const people of new Set(all.map((u) => u.people)))
    if (SPEAKS[people] && !FEW[people]) {
      assert.ok(translate(people, "Dummy tanks"), `${people} has no dummy tanks`);
      const one = all.find((u) => u.people === people && translate(people, u.name));
      if (!one) continue;
      const part = translate(people, `Armour group, ${one.name}`).text;
      assert.ok(part.startsWith(translate(people, one.name).text), part);
      assert.doesNotMatch(part, /Armour/, people);
    }
  if (process.env.COUNT) {
    const by = Object.groupBy(all, (u) => u.people);
    for (const [people, units] of Object.entries(by)) {
      const names = [...new Set(units.map((u) => u.name))];
      const own = names.filter((n) => translate(people, n));
      console.log(
        people,
        `${own.length} of ${names.length}`,
        names.filter((n) => !own.includes(n)).join("; "),
      );
      if (process.env.COUNT === "all")
        for (const n of own) console.log("  ", n, "=", translate(people, n).text);
    }
  }
});

test("no two units of a campaign have the same name", () => {
  for (const { key, units } of wars) {
    const seen = new Map();
    for (const { people, name } of units) {
      const text = translate(people, name)?.text ?? name;
      assert.ok(
        !seen.has(text) || seen.get(text) === name,
        `${key}: ${seen.get(text)} and ${name} are both ${text}`,
      );
      seen.set(text, name);
    }
  }
});

test("the player gets the own name, and the code goes on with the English one", async () => {
  const s = await session();
  s.begin(1, 0, { scenario: campaign(s, "imphal") });
  const row = s.catalog.units.findIndex((u) => u.name === "214th Infantry Regiment");
  const id = [...s.names].find(([, n]) => n.row === row)[0];
  assert.deepEqual(native(s, id), { text: "步兵第二百十四聯隊", lang: "ja" });
  assert.equal(fullName(s, id), "214th Infantry Regiment");
  assert.match(bothNames(s, id), /步兵第二百十四聯隊.*\(214th Infantry Regiment\)$/);
  assert.match(labelHtml(s, { id, row, group: 0 }), /^<bdi lang="ja">/);
  await speakNative(false, []);
  assert.equal(native(s, id), null);
  assert.equal(bothNames(s, id), "214th Infantry Regiment");
});
