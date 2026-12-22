// The small counter that stands beside a unit's name, as markup, for React and for tags on the map.
import { COUNTER } from "../data/look.ts";
import type { Face } from "../render/face.ts";
import type { Session } from "../sim/session.ts";
import { symbolOf } from "./faces.ts";

/** What stands inside the box, in a space of 20 by 13. */
const SIGNS: Record<Face["symbol"], string> = {
  armour: "M5 6.5a5 3 0 1 0 10 0a5 3 0 1 0-10 0",
  recon: "M1 12L19 1",
  foot: "M1 12L19 1M1 1l18 11",
  motor: "M1 12L19 1M1 1l18 11M10 1v11",
  guns: "M9.5 6.5h1",
};
const kept = new Map<string, string>();

export function sign(s: Session, id: number) {
  const known = s.names.get(id);
  if (!known) return "";
  const { nation } = s.catalog.units[known.row];
  const symbol = symbolOf(known);
  const key = nation + symbol;
  let svg = kept.get(key);
  if (!svg) {
    const wide = symbol === "guns" ? 4 : 1.3;
    svg = `<svg class="unit-icon" viewBox="0 0 20 13" aria-hidden="true" fill="${COUNTER[nation].base}"><rect x="0.75" y="0.75" width="18.5" height="11.5" rx="1"/><path d="${SIGNS[symbol]}" fill="none" stroke-width="${wide}" stroke-linecap="round"/></svg>`;
    kept.set(key, svg);
  }
  return svg;
}
