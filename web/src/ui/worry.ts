import { STATES } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";

const LOW = {
  fuel: "Low on fuel",
  water: "Low on water",
  ammo: "Low on ammunition",
  stores: "Hungry",
} as const;

/** The one thing worth knowing about a unit now. */
export function worry(u: Unit, states: string[], brokenAt: number) {
  const state = states[u.state];
  if (state === "broken") return { mark: "×", text: "Broken", alarm: true };
  if (u.ringed > 0) return { mark: "!", text: "Surrounded", alarm: true };
  const low = (Object.keys(LOW) as (keyof typeof LOW)[]).find((k) => u[k] < 0.15);
  if (low) return { mark: "!", text: LOW[low], alarm: true };
  if (u.cohesion < brokenAt * 0.45) return { mark: "!", text: "Needs rest", alarm: true };
  if (state === "attacking" || state === "defending") return { mark: "✦", text: STATES[state], alarm: false };
  return null;
}
