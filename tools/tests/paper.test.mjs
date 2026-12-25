// The newspaper: what it takes from the real news of those days.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchNews, issue, perIssue } from "../../web/src/data/paper.ts";
import { session } from "./war.mjs";

test("no paper prints the same news from abroad twice", async () => {
  await fetchNews();
  const s = await session();
  for (let i = 0; i < s.catalog.scenarios.length; i++) {
    const { key, stages } = s.catalog.scenarios[i];
    s.begin(1, 0, { scenario: i });
    // With no news of its own a paper needs the most from abroad.
    const heads = Array.from({ length: Math.ceil(stages / perIssue()) }, (_, n) => {
      const { lead, stories } = issue(s, [], n);
      return [...(lead ? [lead] : []), ...stories].map((t) => t.key);
    });
    const all = heads.flat();
    assert.equal(new Set(all).size, all.length, `${key} repeats itself`);
    assert.ok(all.length > 0, `${key} has no news from abroad`);
    if (process.env.COUNT) console.log(key, heads.map((h) => h.length).join(" "));
  }
});
