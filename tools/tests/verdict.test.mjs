// What the map says of a fight.
import assert from "node:assert/strict";
import { test } from "node:test";
import { outcome, verdict } from "../../web/src/ui/verdict.ts";

const even = { side: 0, edge: 0, rounds: 1, ground: 0, dug: 0, spirit: 0, size: 0, air: 0 };

test("a fight reads the other way round for the other side", () => {
  const b = { ...even, edge: 6, air: 4 };
  assert.deepEqual(verdict(b, 0), ["Winning: our aircraft", "good"]);
  assert.deepEqual(verdict(b, 1), ["Losing: their aircraft", "bad"]);
});
test("the reason is what helps whoever is ahead, not the biggest number", () => {
  // The attacker has 9 more in the air, and the defences still beat him.
  const b = { ...even, edge: -3, air: 9, dug: -12 };
  assert.deepEqual(verdict(b, 1), ["Ahead: our defences", "good"]);
});
test("what no factor explains is the weight of fire", () => {
  assert.equal(verdict({ ...even, edge: 5, spirit: 1 }, 0)[0], "Winning: our firepower");
});
test("before the first round nobody is ahead", () => {
  assert.equal(verdict({ ...even, edge: 8, rounds: 0 }, 0)[0], "First shots");
  assert.equal(verdict(even, 0)[0], "Even");
});
test("the end of a fight is good for one side only", () => {
  for (const held of [true, false]) assert.notEqual(outcome(0, held, 0)[1], outcome(0, held, 1)[1]);
});
