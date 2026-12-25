// The campaign page: every war is on one shelf, has a line that says what it is, and has its place on the map.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { TALL, WIDE, spot } from "../../web/src/data/atlas.ts";
import { countries } from "../../web/src/data/flags.ts";
import { shelve } from "../../web/src/data/shelves.ts";
import { WAR_PAGES } from "../../web/src/data/wiki.ts";
import { core } from "./war.mjs";

const { catalog } = await core();
const wars = catalog.scenarios.filter((s) => s.kind === "campaign");

test("every campaign is on one shelf, the earliest first", () => {
  const shelves = shelve(catalog, ["campaign"]);
  const keys = shelves.flatMap((shelf) => shelf.wars.map((w) => w.s.key));
  assert.deepEqual(keys.toSorted(), wars.map((s) => s.key).toSorted());
  for (const { name, wars } of shelves)
    assert.deepEqual(
      wars.map((w) => w.s.from),
      wars.map((w) => w.s.from).toSorted(),
      name,
    );
});
test("every campaign has a short line of its own", () => {
  for (const { key, line } of wars) assert.ok(line.length > 10 && line.length <= 62, `${key}: ${line}`);
});
test("every country is on the map of the world", () => {
  for (const { name, frame } of catalog.theatres) {
    const [left, bottom] = spot(frame[0], frame[1]);
    const [right, top] = spot(frame[2], frame[3]);
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    assert.ok(x > 0 && x < WIDE && y > 0 && y < TALL, `${name} at ${x}, ${y} of ${WIDE}, ${TALL}`);
  }
});
test("every campaign has its article", () => {
  assert.deepEqual(
    wars.filter((s) => !WAR_PAGES[s.key]).map((s) => s.key),
    [],
  );
});
test("every campaign has countries with a name and a flag on both sides", () => {
  for (const { key, theatre, parties } of catalog.scenarios.filter((s) => s.kind !== "lesson"))
    for (const party of parties) {
      const all = countries(party, catalog.theatres[theatre].key);
      assert.ok(all.length, key);
      for (const { flag, name } of all) {
        assert.ok(name, `${key}: ${flag}`);
        assert.ok(existsSync(new URL(`../../web/public/flags/${flag}.webp`, import.meta.url)), flag);
      }
    }
});
