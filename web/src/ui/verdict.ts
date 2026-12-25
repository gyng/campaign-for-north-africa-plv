// A fight for the map, in a word and in signs: who is ahead, and what puts them there.
import { SIDES, does } from "../data/words.ts";
import type { Battle } from "../sim/session.ts";

/** What tips a fight. What nothing else explains is the weight of fire. */
export type Factor = "ground" | "dug" | "spirit" | "size" | "air" | "fire";
/** The same as pictures, on a field of 16. */
export const SIGNS: Record<Factor, string> = {
  ground: "M1.5 13L6 4.5l2.6 4.3 1.9-2.8 4 7z",
  dug: "M2 3.5h12v9H2zM2 8h12M6 3.5V8M10 8v4.5",
  spirit: "M8 13.5C3 10 2 7.6 2.4 5.6 3 3.2 6.3 2.8 8 5.3c1.7-2.5 5-2.1 5.6.3.4 2-.6 4.4-5.6 7.9z",
  size: "M5.5 7a2 2 0 100-4 2 2 0 000 4zM1.5 13c0-5 8-5 8 0zM11 7.5a1.7 1.7 0 100-3.4M11.2 9.3c2.3 0 3.3 1.6 3.3 3.7",
  air: "M7 1h2l.6 5L15 8v2l-5.6-.8L9 13l2 1.2V15H5v-.8L7 13l-.4-3.8L1 10V8l5.4-2z",
  fire: "M8 1.5l1.6 4 4-1.6-1.6 4 2.5 2.1-4 .5.5 4-3-2.9-3 2.9.5-4-4-.5L4 7.9l-1.6-4 4 1.6z",
};
type Sums = Pick<Battle, "side" | "edge" | "rounds" | "ground" | "dug" | "spirit" | "size" | "air">;

/** Steps of advantage from which a side is ahead, and from which it is winning. */
const [AHEAD, WINNING] = [1, 4];

/** What they are called, for who points at them. */
export const NAMES: Record<Factor, string> = {
  ground: "Ground",
  dug: "Defences",
  spirit: "Morale",
  size: "Numbers",
  air: "Aircraft",
  fire: "Firepower",
};
const FACTORS = Object.keys(SIGNS) as Factor[];
/** What each of these adds for the attacker. */
const sums = (b: Sums): Record<Factor, number> => ({
  ground: b.ground,
  dug: b.dug,
  spirit: b.spirit,
  size: b.size,
  air: b.air,
  fire: b.edge - b.ground - b.dug - b.spirit - b.size - b.air,
});
/** What helps a side enough to be worth a picture, the most first. */
export function helps(b: Sums, side: number, most = 2): Factor[] {
  if (!b.rounds) return [];
  const all = sums(b);
  const worth = (f: Factor) => (side === b.side ? all[f] : -all[f]);
  return FACTORS.filter((f) => worth(f) >= 0.5)
    .sort((a, c) => worth(c) - worth(a))
    .slice(0, most);
}

/** How much of a quarter the attackers have. */
export const foothold = (b: Pick<Battle, "grip">) => `Foothold ${Math.round(b.grip * 100)}%`;

/** What a side is called where there is little room. */
const brief = (side: number) => SIDES[side].split(" and ")[0];
/** For the side that looks on, or for nobody's when it is below zero. `tone` is good, bad, or neither. */
export function verdict(b: Sums, viewer: number): [text: string, tone: string] {
  if (!b.rounds) return ["First shots", ""];
  if (Math.abs(b.edge) < AHEAD) return ["Even", ""];
  const leader = b.edge > 0 ? b.side : 1 - b.side;
  const sure = Math.abs(b.edge) >= WINNING;
  if (viewer < 0) return [`${brief(leader)} ${sure ? "winning" : "ahead"}`, `side${leader}`];
  if (leader === viewer) return [sure ? "Winning" : "Ahead", "good"];
  return [sure ? "Losing" : "Behind", "bad"];
}
/** The same where one side has wings that it cannot use. Nobody wins ground. */
export const CHASED: [text: string, tone: string] = ["In good order", ""];
/** How it came out, once it is over. `held` is whether the defenders are still there. */
export function outcome(side: number, held: boolean, viewer: number): [text: string, tone: string] {
  const winner = held ? 1 - side : side;
  if (viewer < 0) return [held ? "Attack stopped" : `${SIDES[side]} breaks through`, ""];
  if (side === viewer) return held ? ["Our attack stopped", "bad"] : ["Enemy driven out", "good"];
  return [held ? "Attack held off" : "Driven out", winner === viewer ? "good" : "bad"];
}

export const start = (text: string) => text[0].toUpperCase() + text.slice(1);
/** Who is the stronger, ground and morale and all, before anybody shoots. */
export function ahead(edge: number, side: number) {
  const by = Math.abs(edge);
  if (by < 1) return "Both sides are about equally strong";
  return `${start(does(edge > 0 ? side : 1 - side, "be"))} ${by >= 10 ? "far stronger" : by >= 4 ? "stronger" : "a little stronger"}`;
}
