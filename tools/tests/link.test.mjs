// Links to a new campaign: written, read back, and read when somebody has changed them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEMPERS, WATCHER } from "../../web/src/sim/session.ts";
import { RULES, linkTo, readLink, withoutLink } from "../../web/src/ui/link.ts";
import { core, session } from "./war.mjs";

const { catalog } = await core();
const row = (key) => catalog.scenarios.findIndex((s) => s.key === key);
const usual = { clock: 0, ruleset: 0, help: 0, skill: "normal", temper: "any" };
const PAGE = "https://gyng.github.io/campaign-for-the-world/";
const read = (query) => readLink(query, catalog);

test("a link says what was chosen, and nothing that is usual", () => {
  const link = (more, page = PAGE) =>
    linkTo({ scenario: row("singapore"), side: 0, terms: usual, ...more }, catalog, page);
  assert.equal(link({}), `${PAGE}?campaign=singapore`);
  assert.equal(
    link({}, "https://a.example/?plain&seed=3#join=ABCDEF"),
    "https://a.example/?campaign=singapore",
  );
  assert.equal(
    link({ side: 1, seed: 42, terms: { clock: 1, ruleset: 1, help: 0, skill: "hard", temper: "bold" } }),
    `${PAGE}?campaign=singapore&side=commonwealth&clock=strict&rules=book&skill=hard&temper=bold&seed=42`,
  );
});

test("every campaign and side comes back from its link", () => {
  const terms = [
    usual,
    { clock: 1, ruleset: 2, help: 2, skill: "easy", temper: "careful" },
    { clock: 0, ruleset: 1, help: 1, skill: "hard", temper: "steady" },
  ];
  const open = catalog.scenarios.flatMap((s, i) => (["campaign", "skirmish"].includes(s.kind) ? [i] : []));
  assert.ok(open.length > 10);
  for (const scenario of open)
    for (const side of [0, 1, WATCHER])
      for (const [i, seed] of [undefined, 0, 2 ** 32 - 1].entries()) {
        const setting = { scenario, side, terms: terms[i], seed };
        assert.deepEqual(read(new URL(linkTo(setting, catalog, PAGE)).search), setting);
      }
});

test("a link says the rules only where they are not the recommended ones", () => {
  const scenario = row("compass");
  const { rules } = catalog.scenarios[scenario];
  assert.equal(RULES[rules], "book");
  const link = (ruleset) => linkTo({ scenario, side: 0, terms: { ...usual, ruleset } }, catalog, PAGE);
  assert.equal(link(rules), `${PAGE}?campaign=compass`);
  assert.equal(link(0), `${PAGE}?campaign=compass&rules=standard`);
  assert.equal(read("?campaign=compass").terms.ruleset, rules);
  assert.equal(read("?campaign=compass&rules=standard").terms.ruleset, 0);
});

test("what a link gets wrong counts as left out", () => {
  const plain = { scenario: row("olympic"), side: 0, terms: usual, seed: undefined };
  const bad = "side=mars&clock=7&rules=__proto__&skill=constructor&temper=%E0%A4%A&seed=";
  for (const seed of ["-1", "1e9", "4294967296", "99999999999", "0x10", "1.5", "<b>"])
    assert.deepEqual(read(`?campaign=olympic&${bad}${seed}`), plain, seed);
  // One bad value does not spoil the others.
  assert.deepEqual(read("?campaign=Olympic&side=JAPAN&skill=hard&temper=mad"), {
    ...plain,
    side: 1,
    terms: { ...usual, skill: "hard" },
  });
  for (const key of ["", "atlantis", "lesson", "0", "toString"])
    assert.equal(read(`?campaign=${key}&side=japan`).scenario, -1, key);
  for (const none of ["", "?plain", "?seed=4&side=japan"]) assert.equal(read(none), null);
});

test("the address keeps what is not of the link", () => {
  assert.equal(withoutLink("?plain&campaign=olympic&seed=4&x=a%20b"), "?plain&x=a%20b");
  assert.equal(withoutLink("?campaign=olympic"), "");
});

test("links know every ruleset, in the order of the file", () => {
  const file = readFileSync(new URL("../../data/rulesets.toml", import.meta.url), "utf8");
  assert.deepEqual(
    RULES,
    [...file.matchAll(/^\[ruleset\.(\w+)\]/gm)].map((m) => m[1]),
  );
  assert.equal(RULES.length, catalog.rulesets.length);
});

test("the same seed brings the same general, and others come too", async () => {
  const s = await session();
  const general = (seed, side) => {
    s.begin(seed, side);
    s.appoint("normal", "any");
    return s.rivals.map((r) => s.general(r).temper).join();
  };
  for (const side of [0, 1, WATCHER]) {
    const seeds = Array.from({ length: 9 }, (_, seed) => general(seed, side));
    assert.deepEqual(
      seeds,
      seeds.map((_, seed) => general(seed, side)),
    );
    assert.equal(new Set(seeds).size, side === WATCHER ? 9 : TEMPERS.length);
  }
});
