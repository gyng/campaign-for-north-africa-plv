// How a fight stands, in words and in numbers. The forecast and the card of a fight share it.
import type { Catalog } from "../sim/core.ts";

export function chance(total: number): [text: string, tone: string] {
  if (total >= 10) return ["Very strong attack", "good"];
  if (total >= 4) return ["Strong attack", "good"];
  if (total >= 1) return ["Slight edge", "good"];
  if (total > -2) return ["Even fight", ""];
  if (total > -6) return ["Weak attack", "bad"];
  return ["Hopeless attack", "bad"];
}
/** What tips a fight, besides plain force. */
export const FACTORS = [
  ["ground", "the ground"],
  ["dug", "their defences"],
  ["spirit", "morale"],
  ["size", "numbers"],
  ["air", "aircraft"],
] as const;

const curve = (at: number[], to: number[], v: number) => {
  if (v <= at[0]) return to[0];
  for (let i = 1; i < at.length; i++)
    if (v <= at[i]) return to[i - 1] + ((v - at[i - 1]) / (at[i] - at[i - 1])) * (to[i] - to[i - 1]);
  return to[to.length - 1];
};
/** Told to hold, defenders seldom leave, but pay for it. The same number as in fight.rs. */
const STAND = 0.35;
/** What a round costs on average, in percent, and the chance that the defenders have to go. */
export function expect(c: Catalog, total: number, holds: boolean) {
  const { steps, attacker, defender, retreat } = c.rules;
  return {
    attacker: curve(steps, attacker, total) * c.pace,
    defender: curve(steps, defender, total) * c.pace * (holds && total > 0 ? c.holdLoss : 1),
    retreat: curve(steps, retreat, total) * (holds ? STAND : 1),
  };
}
