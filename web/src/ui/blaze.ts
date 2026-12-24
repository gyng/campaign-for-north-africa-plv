// Two swords that clash over a fire: the sign of a fight, on the map and on its card. `fire.ts` draws the flames, `tools/fight.py` made the swords.
import type { Battle } from "../sim/session.ts";

/** Goes into an element of class `blaze`. The stylesheet moves the swords. */
export const BLAZE = `<canvas class="fire" width="176" height="132"></canvas><i class="sword"></i><i class="sword other"></i><i class="sparks">${"<b></b>".repeat(7)}</i>`;
/** How high it burns: higher where more is thrown into the fight. */
export const heat = (b: Battle) => Math.min(1.35, 0.7 + (b.attack + b.defence) / 70).toFixed(2);
