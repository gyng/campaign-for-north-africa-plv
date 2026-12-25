// The bar of a fight: the longer colour is ahead, and the arrows run the way that it goes.
import type { CSSProperties } from "react";
import { SIDES } from "../data/words.ts";
import type { Battle } from "../sim/session.ts";
import { BLAZE, heat } from "./blaze.ts";
import { housed, rope } from "./pull.ts";
import { NAMES, SIGNS, ahead, foothold, helps } from "./verdict.ts";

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
  const all = b.rounds ? helps(b, side, 3) : [];
  return (
    <div>
      <strong>{SIDES[side]}</strong>
      <small>{side === b.side ? "attacks" : "defends"}</small>
      {all.map((f) => (
        <span key={f}>
          <svg className={`helps side${side} by-${f}`} viewBox="0 0 16 16" aria-hidden="true">
            <path d={SIGNS[f]} />
          </svg>
          {NAMES[f]}
        </span>
      ))}
    </div>
  );
}

/** The head of the card of a fight: the same as the sign on the map, laid flat, with a word to everything on it. */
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
          <p className="lead">
            {ahead(b.edge, b.side)}.{housed(b) && <span>{foothold(b)}</span>}
          </p>
        </>
      )}
    </div>
  );
}
