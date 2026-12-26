// Campaigns with airfields: what the page gets to see of them, and an order to bomb a place.
import assert from "node:assert/strict";
import { test } from "node:test";
import { campaign, session } from "./war.mjs";

const war = async (key, ruleset = 0) => {
  const s = await session();
  s.begin(7, 0, { scenario: campaign(s, key), ruleset });
  return s;
};
const chosen = (s) => s.targets.filter((t) => t.chosen);

test("a target is taken, seen and called off, and a save keeps it", async () => {
  const s = await war("gazala");
  const aim = s.catalog.aims.indexOf("field");
  const at = s.airfields.findIndex((f) => f.side === 1 && f.hex >= 0);
  assert.equal(s.send("target", aim, at), 0);
  s.run(3);
  assert.deepEqual(
    chosen(s).map((t) => [t.aim, t.at]),
    [[aim, at]],
  );
  assert.ok(chosen(s)[0].does > 0, "it does something");
  assert.equal(s.hud.autoAir, 1, "the staff keep the rest");
  s.run(400);
  const [digest, save] = [s.core.digest(), structuredClone(s.save)];
  const again = await session();
  again.load(save);
  assert.equal(again.core.digest(), digest);
  s.send("target", s.catalog.aims.length, 99);
  s.run(3);
  assert.equal(chosen(s).length, 0, "called off");
});
test("the book's rules, and a campaign without airfields, know nothing of them", async () => {
  for (const [key, ruleset] of [
    ["gazala", 1],
    ["full", 0],
  ]) {
    const s = await war(key, ruleset);
    assert.deepEqual([s.hud.airfields, s.airfields.length, s.targets.length], [0, 0, 0], key);
  }
});
test("the enemy's aircraft are only told in tens", async () => {
  const s = await war("crusader");
  s.run(900);
  const foe = s.airfields.filter((f) => f.side === 1);
  assert.ok(foe.length > 0 && foe.every((f) => f.fighters % 10 === 0 && f.bombers % 10 === 0));
});
