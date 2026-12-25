// Whatever happens on the map or fires there has a sound, or a reason here for having none. Without this nobody would notice:
// a missing sound is only silence.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { forceOf, nth } from "../../web/src/data/forces.ts";
import { ENGINES, GUNS } from "../../web/src/data/heard.ts";
import { FORCES, TANKS_IN } from "../../web/src/data/made/forces.ts";
import * as sound from "../../web/src/data/sound.ts";
import { Core } from "../../web/src/sim/core.ts";

/** Events without a cue of their own. News that is good or bad also rings the bell or the telephone. */
const QUIET = {
  round: "a shot of somebody who fights there, in Sound.guns",
  ships: "the horn, and guns when some were sunk, in Sound.happen",
  over: "the bugle, in main.tsx",
  weather: "the loops of rain and storm",
  fleet: "the ships are heard when they fire, in render/fleet.ts",
  seaFight: "the same",
  flownIn: "the loop of the helicopters that bring them",
  helisLost: "only news: nobody sees where it came down",
  wavering: "only news",
  left: "only news",
  freed: "only news",
  trained: "only news",
  unmasked: "only news",
  falseMines: "only news: nothing blows up",
  happened: "only news: each is about something else",
  quit: "only news: they walk away",
};

const bytes = readFileSync(new URL("../../web/public/africa.wasm", import.meta.url));
const { catalog } = await Core.from(bytes, 0);

test("every event has a sound, or a reason to have none", () => {
  const heard = { ...sound.MAP, ...sound.BANG, ...QUIET };
  assert.deepEqual(
    catalog.events.filter((e) => !heard[e]),
    [],
    "give it a cue in MAP or BANG of web/src/data/sound.ts, or a reason in this test",
  );
});

test("every gun and every aircraft has a sound", () => {
  const [guns, engines] = [new Set(), new Set()];
  for (const [country, forces] of Object.entries(FORCES)) {
    for (const f of forces) {
      for (const m of [f.gun, f.at, f.car, f.man].flat()) if (m && !GUNS[m]) guns.add(`${country}: ${m}`);
      for (const m of [f.fighter, f.bomber, f.heavy, f.drop])
        if (m && !ENGINES[m]) engines.add(`${country}: ${m}`);
    }
    for (const m of Object.values(TANKS_IN[country] ?? {}).flat()) if (!GUNS[m]) guns.add(`${country}: ${m}`);
  }
  assert.deepEqual([...guns], [], "give it a row in GUNS of web/src/data/heard.ts");
  assert.deepEqual([...engines], [], "give it a row in ENGINES of web/src/data/heard.ts");
});

test("nobody fires a bolt-action rifle after 1960", async () => {
  for (const [i, { key, from }] of catalog.scenarios.entries()) {
    if (from < "1960") continue;
    const { catalog: c } = await Core.from(bytes, i);
    const { key: country, nations } = c.theatres[c.theatre];
    for (const nation of nations) {
      const { rifles, man } = forceOf(country, nation, from.slice(0, 10));
      assert.notEqual(
        GUNS[rifles ?? nth(man, 0)],
        GUNS.allied,
        `${key}: give the ${nation} force rifles = "automatic" in data/${country}/page/forces.toml`,
      );
    }
  }
});

test("every sound in the mix has its files, and every file is in the mix", () => {
  const cues = [sound, GUNS, ENGINES].flatMap(function find(v) {
    if (typeof v !== "object" || !v) return [];
    return Array.isArray(v.files) ? v.files : Object.values(v).flatMap(find);
  });
  const wanted = new Set(cues);
  const there = new Set(readdirSync(new URL("../../web/public/sfx", import.meta.url)));
  assert.deepEqual(
    [...wanted].filter((f) => !there.has(f)),
    [],
  );
  assert.deepEqual(
    [...there].filter((f) => !wanted.has(f)),
    [],
  );
});
