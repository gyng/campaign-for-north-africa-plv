// A die, and what its roll is called.
import { face, spots } from "./dice.ts";

export function Die({ roll, side }: { roll: number; side: number }) {
  return (
    <svg className={`die side${side}`} viewBox="0 0 16 16" role="img" aria-label={`Rolled ${face(roll)}`}>
      <rect x=".8" y=".8" width="14.4" height="14.4" rx="3" />
      <path d={spots(face(roll))} />
    </svg>
  );
}
/** How a side shot, by what its die shows. */
export const LUCK = ["badly", "badly", "below average", "above average", "well", "very well"];
export const hundred = (v: number) => Math.min(99, Math.floor(v * 100));
