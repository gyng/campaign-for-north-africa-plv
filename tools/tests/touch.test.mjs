// The hints for fingers replace texts word for word, so they must still match them.
import assert from "node:assert/strict";
import test from "node:test";
import { LESSON } from "../../web/src/data/lesson.ts";
import { TODO, TOWNS } from "../../web/src/data/todo.ts";
import { hint, OTHER_WORDS } from "../../web/src/data/touch.ts";

const all = [...Object.values(LESSON), ...Object.values(TODO)].map(([, how]) => how);
test("every hint with other words still exists", () => {
  for (const text of OTHER_WORDS) assert.ok(all.includes(text), text);
});
test("no hint asks a finger for a mouse or a key", () => {
  for (const text of [...all, ...Object.values(TOWNS)])
    assert.doesNotMatch(hint(text, true), /click|mouse|wheel|[Pp]ress [A-Z]\b|Shift|Ctrl|Hover/, text);
});
test("a mouse gets the words as they are", () => {
  for (const text of all) assert.equal(hint(text, false), text);
});
