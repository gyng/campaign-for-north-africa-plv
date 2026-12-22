// The fight a unit is in, in short, for its own panel. A click opens all of it.
import { Swords } from "lucide-react";
import { mention } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { chance, expect } from "./odds.ts";
import { Rich } from "./Rich.tsx";

/** Steps between a lost and a won fight, over the whole bar. */
const LEAN = 24;

export function FightBrief({ u }: { u: Unit }) {
  const desk = useDesk();
  const { session } = desk;
  const b = session.fightOf(u);
  if (!b) return null;
  const attacks = b.side === u.side;
  const foes = attacks
    ? [...session.units.values()].filter((e) => e.hex === b.hex && e.side !== u.side)
    : session.attackers(b).filter((e) => e.side !== u.side);
  const more = foes.length > 1 ? ` and ${foes.length - 1} more` : "";
  const against = foes[0] ? mention(foes[0].id) + more : "an enemy out of sight";
  // What the enemy was told is not ours to know.
  const held = attacks ? foes : [u];
  const cost = expect(
    session.catalog,
    b.edge,
    held.some((d) => d.fuel >= 0 && d.stance === 0),
  );
  const [own, theirs] = attacks ? [cost.attacker, cost.defender] : [cost.defender, cost.attacker];
  // How far it leans this unit's way.
  const lean = Math.min(Math.max(0.5 + ((attacks ? 1 : -1) * b.edge) / LEAN, 0.04), 0.96);
  return (
    <Tip text="What a round costs each side, on average. Click for all the sums.">
      <button className="brief" onClick={() => desk.inspect("fight", b.hex)}>
        <span className="who">
          <Swords size={15} />
          <span>
            {attacks ? "Attacks" : "Attacked by"} <Rich text={against} />
          </span>
        </span>
        {b.rounds > 0 && (
          <>
            <i className={`lean side${u.side}`} style={{ "--v": `${lean * 100}%` } as React.CSSProperties} />
            <small>
              {chance(b.edge)[0]}. −{own.toFixed(1)}% a round, them −{theirs.toFixed(1)}%
            </small>
          </>
        )}
        {!b.rounds && <small>First round in {Math.max(1, Math.ceil(b.wait))} s</small>}
      </button>
    </Tip>
  );
}
