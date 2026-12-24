// A fight in a few words for the map: who is ahead, and what does most to put them there.
import { SIDES } from "../data/words.ts";
import type { Battle } from "../sim/session.ts";

/** What tips a fight, in one word. What is left over is the weight of fire. */
const WORDS = {
  ground: "ground",
  dug: "defences",
  spirit: "morale",
  size: "numbers",
  air: "aircraft",
  fire: "firepower",
} as const;
type Sums = Pick<Battle, "side" | "edge" | "rounds" | "ground" | "dug" | "spirit" | "size" | "air">;

/** Steps of advantage from which a side is ahead, and from which it is winning. */
const [AHEAD, WINNING] = [1, 4];

/** For the side that looks on, or for nobody's when it is below zero. `tone` is good, bad, or neither. */
export function verdict(b: Sums, viewer: number): [text: string, tone: string] {
  if (!b.rounds) return ["First shots", ""];
  if (Math.abs(b.edge) < AHEAD) return ["Even", ""];
  const attacks = b.edge > 0;
  const fire = b.edge - b.ground - b.dug - b.spirit - b.size - b.air;
  const parts = Object.entries({ ...b, fire }).filter(([k]) => k in WORDS) as [keyof typeof WORDS, number][];
  const [why] = parts.reduce((a, p) => ((p[1] - a[1]) * (attacks ? 1 : -1) > 0 ? p : a));
  const leader = attacks ? b.side : 1 - b.side;
  const sure = Math.abs(b.edge) >= WINNING;
  if (viewer < 0) return [`${SIDES[leader]} ${sure ? "winning" : "ahead"}: ${WORDS[why]}`, ""];
  if (leader === viewer) return [`${sure ? "Winning" : "Ahead"}: our ${WORDS[why]}`, "good"];
  return [`${sure ? "Losing" : "Behind"}: their ${WORDS[why]}`, "bad"];
}
/** How it came out, once it is over. `held` is whether the defenders are still there. */
export function outcome(side: number, held: boolean, viewer: number): [text: string, tone: string] {
  const winner = held ? 1 - side : side;
  if (viewer < 0) return [held ? "Attack stopped" : `${SIDES[side]} breaks through`, ""];
  if (side === viewer) return held ? ["Our attack stopped", "bad"] : ["Enemy driven out", "good"];
  return [held ? "Attack held off" : "Driven out", winner === viewer ? "good" : "bad"];
}
