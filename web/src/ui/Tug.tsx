// The bar of a fight: the longer colour is ahead, and the arrows run the way that it goes.
import type { CSSProperties } from "react";
import { SIDES } from "../data/words.ts";
import type { Battle } from "../sim/session.ts";
import { BLAZE, heat } from "./blaze.ts";
import { Tip } from "./kit.tsx";
import { rope } from "./pull.ts";
import { Die } from "./Rolls.tsx";
import { LUCK, face } from "./dice.ts";
import { NAMES, SIGNS, ahead, helps } from "./verdict.ts";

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

/** The head of the card of a fight: the same as the sign on the map, laid flat, with a word to every die and number. */
export function Clash({ b }: { b: Battle }) {
  const foe = 1 - b.side;
  return (
    <div className="bout" style={{ "--heat": heat(b) } as CSSProperties}>
      <Corner b={b} side={b.side} />
      <span className="blaze" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BLAZE }} />
      <Corner b={b} side={foe} />
      <Rope b={b} />
      {b.rounds > 0 && (
        <>
          <p>
            <span>Lost {Math.round(b.hurtAttacker)}%</span>
            <span>Lost {Math.round(b.hurtDefender)}%</span>
          </p>
          <p className="lead">{ahead(b.edge, b.side)}.</p>
          <Tip text="The dice are not rolled against each other. Each says how well that side shot, and so how much the other one lost.">
            <div className="shots">
              <small>Dice of round {b.rounds}</small>
              {[b.diceAttacker, b.diceDefender].map((roll, i) => (
                <span key={i ? -b.rounds : b.rounds}>
                  <Die roll={roll} side={i ? foe : b.side} /> Shot {LUCK[face(roll) - 1]}
                </span>
              ))}
            </div>
          </Tip>
        </>
      )}
    </div>
  );
}
