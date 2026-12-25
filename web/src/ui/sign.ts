// The small counter that stands beside a unit's name, as markup, for React and for tags on the map.
import { COUNTER } from "../data/look.ts";
import { echelon } from "../data/words.ts";
import { type Look, type Part, signOf, styleOf } from "../render/signs.ts";
import type { Session } from "../sim/session.ts";
import { symbolOf } from "./faces.ts";
import type { Signs } from "./settings.ts";

/** What stands inside the box, in a space of 20 by 13. */
const PARTS: Record<Part, string> = {
  oval: "M5 6.5a5 3 0 1 0 10 0a5 3 0 1 0-10 0",
  slash: "M1 12L19 1",
  back: "M1 1l18 11",
  middle: "M10 1v11",
  dot: "M9.5 6.5h1",
};
const kept = new Map<string, string>();

export function icon(look: Look) {
  const key = `${Object.values(look).join()} ${styleOf(look.nation)}`;
  let svg = kept.get(key);
  if (!svg) {
    const paper = COUNTER[look.nation as keyof typeof COUNTER].base;
    const sign = signOf(look);
    if ("box" in sign) {
      const wide = sign.box.includes("dot") ? 4 : 1.3;
      const d = sign.box.map((p) => PARTS[p]).join("");
      svg = `<svg class="unit-icon" viewBox="0 0 20 13" aria-hidden="true" fill="${paper}"><rect x="0.75" y="0.75" width="18.5" height="11.5" rx="1"/><path d="${d}" fill="none" stroke-width="${wide}" stroke-linecap="round"/></svg>`;
    } else {
      const paths = sign.strokes.map((s) => `<path d="${s.d}" fill="${s.solid ? "#1d1a14" : "none"}"/>`);
      svg = `<svg class="unit-icon period" viewBox="-12 -8 124 116" aria-hidden="true"><rect x="-12" y="-8" width="124" height="116" rx="12" fill="${paper}" stroke="none"/>${paths.join("")}</svg>`;
    }
    kept.set(key, svg);
  }
  return svg;
}

export function sign(s: Session, id: number, signs: Signs) {
  const known = s.names.get(id);
  return known ? signFor(s, known, signs) : "";
}
/** The same for a unit that is not among those this side has met. */
export function signFor(s: Session, known: { row: number; group: number; arm: number }, signs: Signs) {
  const { nation, name, wild } = s.catalog.units[known.row];
  return icon({
    signs,
    nation,
    symbol: symbolOf(wild ? { ...known, group: 0 } : known),
    size: echelon(name, known.group),
  });
}
