// A fight as a tug of war: how far one side has pulled it, and which way it goes from here.
import type { Battle } from "../sim/session.ts";

/** Points of losses, and steps of advantage, that pull it from the middle to the end. */
const [HURT, EDGE] = [70, 60];
/** Less than this and it goes neither way. */
const EVEN = 1;
/** Whether it is about a quarter of a city, which the attackers take bit by bit. */
export const housed = (b: Pick<Battle, "grip">) => b.grip >= 0;

/** For the side on the left: `at` is 0 to 1, `way` is where it moves (1 to the right), and `secs` how long a step takes. */
export function pull(b: Battle, left: number) {
  const sign = b.side === left ? 1 : -1;
  // Among houses the bar is how much of them the attackers have.
  const held = b.grip * 2 - 1;
  const raw = housed(b) ? held / 2 : b.rounds ? (b.hurtDefender - b.hurtAttacker) / HURT + b.edge / EDGE : 0;
  const at = Math.min(Math.max(0.5 + sign * raw, 0.06), 0.94);
  const way = b.rounds && Math.abs(b.edge) >= EVEN ? Math.sign(b.edge) * sign : 0;
  return { at, way, secs: Math.max(0.45, 1.8 - Math.abs(b.edge) * 0.12) };
}
/** The class and the style of the bar. The stylesheet has the rest. */
export function rope(b: Battle, left: number): [look: string, style: Record<string, string>] {
  const { at, way, secs } = pull(b, left);
  const look = `tug left${left} ${way ? (way > 0 ? "wins" : "yields") : "evenly"}`;
  return [look, { "--pull": `${Math.round(at * 50) * 2}%`, "--secs": `${secs.toFixed(1)}s` }];
}
