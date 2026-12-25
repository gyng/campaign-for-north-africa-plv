// Every army has models for all that it can show. A tank with no row would be drawn as another one, and nobody would be told.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { forceOf, unitHas } from "../../web/src/data/forces.ts";
import { SQUADRONS_IN, TANKS_IN } from "../../web/src/data/made/forces.ts";
import { Core } from "../../web/src/sim/core.ts";

const bytes = readFileSync(new URL("../../web/public/africa.wasm", import.meta.url));
const { catalog } = await Core.from(bytes, 0);

test("every unit, tank and side has its models", async () => {
  const seen = new Set();
  for (const [i, scenario] of catalog.scenarios.entries()) {
    const { catalog: c } = await Core.from(bytes, i);
    const { key, nations } = c.theatres[c.theatre];
    // Animals are drawn by `render/mobs.ts`, and nobody flies against them.
    const wild = c.units.some((u) => u.scenario === i && u.wild);
    for (const u of c.units.filter((u) => u.scenario === i && !u.wild))
      for (const part of ["truck", "gun", "at", "car", "man"])
        assert.ok(unitHas(key, u)[part], `${scenario.key}: ${u.name} has no ${part}`);
    for (const s of c.squadrons.filter((s) => s.scenario === i))
      assert.ok(SQUADRONS_IN[key]?.[s.key]?.length, `${scenario.key}: ${s.name} has no ships`);
    if (seen.has(key)) continue;
    seen.add(key);
    for (const nation of wild ? [] : nations)
      for (const part of ["supply", "fighter", "bomber"])
        assert.ok(forceOf(key, nation, "1900-01-01")[part], `${key}: ${nation} has no ${part}`);
    const tanks = c.tankRules.map((t) => t.name).filter((name) => name && name !== "None");
    for (const name of tanks) assert.ok(TANKS_IN[key]?.[name], `${key}: ${name} has no model`);
    for (const name of Object.keys(TANKS_IN[key] ?? {}))
      assert.ok(tanks.includes(name), `${key}: there is no tank called ${name}`);
  }
});
