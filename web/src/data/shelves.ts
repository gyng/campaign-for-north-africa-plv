// How the campaign page sorts its wars: by part of the world up to 1945, then those after it, and those that never happened.
import type { Catalog } from "../sim/core.ts";

type War = { i: number; s: Catalog["scenarios"][number] };
export const SHELVES = ["North Africa", "Europe", "Asia-Pacific", "After 1945", "What if"] as const;
/** Planned, but never fought. */
const PLANNED = new Set(["red", "olympic", "fulda"]);
/** Degrees east where Europe ends. */
const URAL = 60;

function shelfOf({ s }: War, { theatres }: Catalog): (typeof SHELVES)[number] {
  const { key, frame } = theatres[s.theatre];
  if (PLANNED.has(s.key)) return "What if";
  if (key === "africa") return "North Africa";
  if (s.from >= "1946") return "After 1945";
  return frame[0] < URAL ? "Europe" : "Asia-Pacific";
}

/** The wars of these kinds on their shelves, the earliest first. */
export function shelve(catalog: Catalog, kinds: readonly War["s"]["kind"][]) {
  const wars = catalog.scenarios
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => kinds.includes(s.kind))
    .toSorted((a, b) => a.s.from.localeCompare(b.s.from));
  return SHELVES.map((name) => ({ name, wars: wars.filter((w) => shelfOf(w, catalog) === name) })).filter(
    (shelf) => shelf.wars.length,
  );
}
