// What the map says of a fight.
import assert from "node:assert/strict";
import { test } from "node:test";
import { face, times } from "../../web/src/ui/dice.ts";
import { SIDES } from "../../web/src/data/words.ts";
import { ahead, helps, outcome, verdict } from "../../web/src/ui/verdict.ts";

const even = { side: 0, edge: 0, rounds: 1, ground: 0, dug: 0, spirit: 0, size: 0, air: 0 };

test("a fight reads the other way round for the other side", () => {
  const b = { ...even, edge: 6, air: 4 };
  assert.deepEqual(verdict(b, 0), ["Winning", "good"]);
  assert.deepEqual(verdict(b, 1), ["Losing", "bad"]);
});
test("the reason is what helps whoever is ahead, not the biggest number", () => {
  // The attacker has 9 more in the air, and the defences still beat him.
  const b = { ...even, edge: -3, air: 9, dug: -12 };
  assert.deepEqual(verdict(b, 1), ["Ahead", "good"]);
  assert.deepEqual(helps(b, 1), ["dug"]);
  assert.deepEqual(helps(b, 0), ["air"]);
});
test("what no factor explains is the weight of fire", () => {
  assert.deepEqual(helps({ ...even, edge: 5, spirit: 1 }, 0), ["fire", "spirit"]);
});
test("each side gets the signs of what helps it, the most first", () => {
  const b = { ...even, edge: 0, air: 4, size: 6, dug: -8, ground: -2 };
  assert.deepEqual(helps(b, 0), ["size", "air"]);
  assert.deepEqual(helps(b, 1), ["dug", "ground"]);
});
test("a die has six sides, whatever came up", () => {
  assert.deepEqual([0, 0.17, 0.5, 0.84, 0.99999, 1].map(face), [1, 2, 4, 6, 6, 6]);
  assert.equal(times(0.5), 1);
});
test("before the first round nobody is ahead", () => {
  assert.equal(verdict({ ...even, edge: 8, rounds: 0 }, 0)[0], "First shots");
  assert.equal(verdict(even, 0)[0], "Even");
});
test("the end of a fight is good for one side only", () => {
  for (const held of [true, false]) assert.notEqual(outcome(0, held, 0)[1], outcome(0, held, 1)[1]);
});

test("the stronger side is named, whichever of the two attacks", () => {
  // A campaign brings the names.
  [SIDES[0], SIDES[1]] = ["Axis", "Allies"];
  assert.equal(ahead(12, 0), "The Axis is far stronger");
  assert.equal(ahead(-5, 0), "The Allies are stronger");
  assert.equal(ahead(12, 0), ahead(-12, 1));
  assert.notEqual(ahead(12, 0), ahead(12, 1));
  assert.equal(ahead(0.5, 0), "Both sides are about equally strong");
});
