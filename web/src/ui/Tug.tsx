// The bar of a fight: the longer colour is ahead, and the arrows run the way that it goes.
import type { CSSProperties } from "react";
import { SIDES } from "../data/words.ts";
import type { Battle } from "../sim/session.ts";
import { BLAZE, heat } from "./blaze.ts";
import { Tip } from "./kit.tsx";
import { rope } from "./pull.ts";
import { Die } from "./Rolls.tsx";
import { NAMES, SIGNS, helps } from "./verdict.ts";

export function Rope({ b, left = b.side }: { b: Battle; left?: number }) {
  const [look, style] = rope(b, left);
  return (
    <i className={look} style={style as CSSProperties}>
      <b />
    </i>
  );
}

/** With who pulls on each end, and what it has cost them. */
export function Tug({ b }: { b: Battle }) {
  const lost = (v: number) => (b.rounds ? `−${Math.round(v)}%` : "");
  return (
    <div className="pull">
      <span>
        {SIDES[b.side]} <b>{lost(b.hurtAttacker)}</b>
      </span>
      <span>
        <b>{lost(b.hurtDefender)}</b> {SIDES[1 - b.side]}
      </span>
      <Rope b={b} />
    </div>
  );
}

function Corner({ b, side }: { b: Battle; side: number }) {
  return (
    <div>
      <strong>{SIDES[side]}</strong>
      <span>
        {b.rounds > 0 &&
          helps(b, side, 3).map((f) => (
            <Tip key={f} text={`${NAMES[f]} helps the ${SIDES[side]}`}>
              <svg
                className={`helps side${side} by-${f}`}
                viewBox="0 0 16 16"
                role="img"
                aria-label={NAMES[f]}
              >
                <path d={SIGNS[f]} />
              </svg>
            </Tip>
          ))}
      </span>
    </div>
  );
}

/** The head of the card of a fight: the same as the sign on the map, laid flat, with names and all that it has cost. */
export function Clash({ b }: { b: Battle }) {
  const foe = 1 - b.side;
  const end = (roll: number, side: number, hurt: number) =>
    b.rounds > 0 && (
      <Tip text={`What the ${SIDES[side]} rolled in round ${b.rounds}, and lost in the whole fight`}>
        <span className="toll">
          <Die key={b.rounds} roll={roll} side={side} />
          <b>−{Math.round(hurt)}%</b>
        </span>
      </Tip>
    );
  return (
    <div className="bout" style={{ "--heat": heat(b) } as CSSProperties}>
      <Corner b={b} side={b.side} />
      <span className="blaze" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BLAZE }} />
      <Corner b={b} side={foe} />
      <p>
        {end(b.diceAttacker, b.side, b.hurtAttacker)}
        <Rope b={b} />
        {end(b.diceDefender, foe, b.hurtDefender)}
      </p>
    </div>
  );
}
