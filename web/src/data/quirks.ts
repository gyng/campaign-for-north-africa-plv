// What the page does otherwise for one theatre than for all others, by its key. How towns are built is in towns.ts.
import type { Session } from "../sim/session.ts";

type Quirks = {
  /** The fence along the border between the two Germanies. */
  fence?: true;
  /** A side that had no aircraft over the land. */
  grounded?: 0 | 1;
  /** Beaches that got a harbour towed over the sea in pieces, by the keys of their towns. */
  mulberries?: string[];
  /** The second side cannot use its own harbours. */
  shut?: true;
  /** The day on which steam engines reach the second side. Until then it has other trains. */
  steam?: number;
  /** A bridge that is out for more than two months is not being mended: engineers have to fill the gap. */
  gap?: true;
  /** Units of the second side fight to the last man, whatever the sim calls it. */
  last?: true;
  /** What people drink from. */
  water?: string;
  /** What a storm is. By the sea it is rain, not dust. */
  wet?: true;
};
const QUIRKS: Record<string, Quirks> = {
  africa: { steam: Date.UTC(1941, 11, 1) },
  fulda: { fence: true },
  normandy: { mulberries: ["omaha", "arromanches"] },
  kyushu: { shut: true, wet: true },
  island: { gap: true },
  // About one man in a hundred was taken prisoner. There are no wells: the garrison lived on rain.
  iwo: { grounded: 1, last: true, water: "Cistern" },
  afghan: { grounded: 1 },
};
const NONE: Quirks = {};
export const quirksOf = ({ theatre }: Pick<Session, "theatre">): Quirks => QUIRKS[theatre.key] ?? NONE;
