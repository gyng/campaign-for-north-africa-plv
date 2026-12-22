// How a dump stands. The map, the small map and the list of issues share it.
import type { Dump } from "../sim/session.ts";

const NEEDS = [
  ["fuel", "needFuel"],
  ["ammo", "needAmmo"],
  ["stores", "needStores"],
] as const;
/** Days a dump should last the units it feeds. */
const THIN = 1;

/** What runs out first, as a row of `catalog.goods`, and in how many days. */
export function shortest(d: Dump) {
  return NEEDS.map(([good, need], row) => ({ row, days: d[need] > 0.5 ? d[good] / d[need] : 99 })).sort(
    (a, b) => a.days - b.days,
  )[0];
}
/** Units count on it, and it is all but empty. */
export const isThin = (d: Dump) => d.units > 0 && shortest(d).days <= THIN;
