// Where a chain of dumps is broken: the first link from the front that is empty while the one behind it is not.
import { nearest, whereabouts } from "../data/words.ts";
import type { Dump, Session, Unit } from "../sim/session.ts";

export type Good = "fuel" | "ammo" | "stores" | "water";
export const GOODS: Record<
  Good,
  { need: "needFuel" | "needAmmo" | "needStores" | "needWater"; name: string }
> = {
  fuel: { need: "needFuel", name: "fuel" },
  ammo: { need: "needAmmo", name: "ammunition" },
  stores: { need: "needStores", name: "food" },
  water: { need: "needWater", name: "water" },
};
/** Tons below which a dump has as good as nothing. */
const LEAST = 25;
const FIRST = 2;

export const isEmpty = (d: Dump, good: Good) => d[good] < Math.max(d[GOODS[good].need] * 0.4, LEAST);

/** The dump that waits for trucks, and the one that could fill it. Without the second there is nothing further back. */
export function gap(s: Session, from: Dump, good: Good): { dump: Dump; behind?: Dump } | null {
  if (!isEmpty(from, good)) return null;
  const seen = new Set([from]);
  let dump = from;
  for (;;) {
    const behind = s.dumps.get(dump.source);
    if (!behind || seen.has(behind)) return { dump };
    if (!isEmpty(behind, good)) return { dump, behind };
    seen.add((dump = behind));
  }
}

/** What to do for a unit that runs dry, and the dump that it is about. */
export function relief(s: Session, u: Unit, good: Good): { how: string; dump?: Dump } {
  const own = s.dumps.get(u.dump);
  const { name } = GOODS[good];
  if (!own) return { how: `Out of reach of any dump. Take it towards ${nearest(s, u).name}.` };
  const hole = gap(s, own, good);
  if (!hole) return { how: `Its dump has ${name}. Halt it there, and it fills up.`, dump: own };
  const { dump, behind } = hole;
  const at = whereabouts(s, dump);
  if (!behind)
    return {
      how: `There is no ${name} in any dump behind it, back to the one ${at}. Wait there for more, or go where there is some.`,
      dump,
    };
  const so =
    dump === own ? "Its dump is empty." : `Its dump is empty, and so is the one ${at} that fills it.`;
  const stock = `The nearest ${name} lies ${whereabouts(s, behind)}.`;
  return {
    how:
      dump.priority === FIRST
        ? `${so} ${stock} Trucks are bringing it, so give them time.`
        : `${so} ${stock} Put the dump ${at} first in line for trucks.`,
    dump,
  };
}
/** The same for the card of a dump: why nothing comes. */
export function hold(s: Session, d: Dump) {
  const from = s.dumps.get(d.source);
  if (!from) return "";
  const none = (Object.keys(GOODS) as Good[]).filter(
    (g) => g !== "water" && isEmpty(d, g) && isEmpty(from, g),
  );
  if (!none.length) return "";
  const hole = gap(s, d, none[0]);
  const next = hole?.behind ? ` The nearest lies ${whereabouts(s, hole.behind)}.` : "";
  return `There is no ${none.map((g) => GOODS[g].name).join(" or ")} there either.${next}`;
}
