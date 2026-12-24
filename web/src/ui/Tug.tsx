// The bar of a fight: the longer colour is ahead, and the arrows run the way that it goes.
import type { CSSProperties } from "react";
import { SIDES } from "../data/words.ts";
import type { Battle } from "../sim/session.ts";
import { rope } from "./pull.ts";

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
