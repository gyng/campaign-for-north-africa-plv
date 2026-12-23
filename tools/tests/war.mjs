// What the tests that need no page share: the sim as `node tools/core.mjs` built it, and wars on it.
import { readFileSync } from "node:fs";
import { Core } from "../../web/src/sim/core.ts";
import { Session } from "../../web/src/sim/session.ts";

const bytes = readFileSync(new URL("../../web/public/africa.wasm", import.meta.url));

/** A sim of its own, with the map of a campaign. */
export const core = (scenario = 0) => Core.from(bytes, scenario);
/** A war that goes from map to map as it is told, and has not begun. */
export async function session() {
  const s = new Session(await core());
  s.roams = true;
  return s;
}
export const campaign = (s, key) => s.catalog.scenarios.findIndex((c) => c.key === key);
export const town = (s, key) => s.towns[s.catalog.towns.findIndex((t) => t.key === key)];
/** Runs the clock of the page, in frames of a 60 Hz screen. */
export function frames(s, seconds) {
  for (let i = 0; i < seconds * 60; i++) s.advance(1 / 60);
}
