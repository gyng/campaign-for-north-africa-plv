// What the dice did in the last round of a fight.
import { SIDES } from "../data/words.ts";
import type { Battle } from "../sim/session.ts";
import { face, spots, times } from "./dice.ts";

export function Die({ roll, side }: { roll: number; side: number }) {
  return (
    <svg className={`die side${side}`} viewBox="0 0 16 16" role="img" aria-label={`Rolled ${face(roll)}`}>
      <rect x=".8" y=".8" width="14.4" height="14.4" rx="3" />
      <path d={spots(face(roll))} />
    </svg>
  );
}
const LUCK = ["badly", "badly", "below average", "above average", "well", "very well"];
const hundred = (v: number) => Math.min(99, Math.floor(v * 100));

export function Rolls({ b }: { b: Battle }) {
  if (!b.rounds) return null;
  const foe = 1 - b.side;
  const known = b.needStay >= 0;
  const need = Math.round(b.needStay * 100);
  const stays = b.diceStay >= b.needStay;
  return (
    <div className="rolls">
      <h4>Dice of round {b.rounds}</h4>
      {(
        [
          [b.diceAttacker, b.side],
          [b.diceDefender, foe],
        ] as const
      ).map(([roll, side]) => (
        <p key={side}>
          <Die roll={roll} side={side} />
          <span>
            {SIDES[side]}: shot {LUCK[face(roll) - 1]}
          </span>
          <b>×{times(roll).toFixed(2)}</b>
        </p>
      ))}
      <p>
        <Die roll={b.diceStay} side={foe} />
        <span>
          {SIDES[foe]}: {known ? (stays ? "stood firm" : "had to go") : "nerve"}
          {known && <small> ({need ? `needed ${need} or more` : "never in doubt"})</small>}
        </span>
        <b>{hundred(b.diceStay)}</b>
      </p>
      {known && (
        <i
          className="nerve"
          style={{ "--need": `${need}%`, "--roll": `${b.diceStay * 100}%` } as React.CSSProperties}
        />
      )}
    </div>
  );
}
