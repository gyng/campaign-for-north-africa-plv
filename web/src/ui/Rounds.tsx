// A fight told round by round: how both sides shrink, and in words what happened in the round that is picked.
import { useState } from "react";
import type { Entry, Roll } from "../data/log.ts";
import { SIDES, does, sideName } from "../data/words.ts";
import { Die, LUCK, hundred } from "./Rolls.tsx";
import { face } from "./dice.ts";
import { Pennant } from "./hood/Who.tsx";

type Fight = NonNullable<Entry["fight"]>;
/** Rounds in sight before somebody asks for all. */
const FEW = 8;
const whole = (v: number) => (v > 0 && v < 1 ? "<1%" : `${Math.round(v)}%`);
const minus = (v: number) => (v > 0 && v < 1 ? whole(v) : `−${whole(v)}`);
const start = (text: string) => text[0].toUpperCase() + text.slice(1);
/** Whether the defenders had to go in that round. */
const went = ([, , , , , stay, need]: Roll) => need === -2 || stay < need;

/** What is left of both sides after each round, from 0 to 1. Worked back from the end: the first rounds may be missing. */
function left({ rolls = [], hurt }: Fight) {
  const now = hurt.map((h) => 1 - h / 100);
  return rolls
    .toReversed()
    .map(([, ...costs]) => {
      const after = [...now];
      now.forEach((_, i) => (now[i] = Math.min(1, now[i] / Math.max(1 - costs[i] / 100, 0.01))));
      return after;
    })
    .toReversed();
}

/** Who had the better of it before anybody shot. */
function ahead(edge: number, side: number) {
  const by = Math.abs(edge);
  if (by < 1) return "Both sides are about even";
  return `${start(does(edge > 0 ? side : 1 - side, "be"))} ${by >= 10 ? "far ahead" : by >= 4 ? "ahead" : "slightly ahead"}`;
}

/** One round in words: who was ahead, how each side shot and what that did, and whether the defenders stood. */
function Told({ roll, side }: { roll: Roll; side: number }) {
  const [edge, costA, costD, diceA, diceD, stay, need] = roll;
  const foe = 1 - side;
  const gone = went(roll);
  return (
    <div className="rolls">
      <p>
        <span />
        <span>{ahead(edge, side)}</span>
      </p>
      {(
        [
          [diceA, side, costD],
          [diceD, foe, costA],
        ] as const
      ).map(([dice, who, cost]) => (
        <p key={who}>
          <Die roll={dice} side={who} />
          <span>
            {start(sideName(who))} shot {LUCK[face(dice) - 1]}: {does(1 - who, "lose")} <b>{whole(cost)}</b>
          </span>
        </p>
      ))}
      <p>
        <Die roll={stay} side={foe} />
        <span>
          {start(sideName(foe))} {gone ? "had to fall back" : "stood firm"}
          {need > 0 && (
            <small>
              {" "}
              (rolled {hundred(stay)}, needed {Math.round(need * 100)})
            </small>
          )}
        </span>
      </p>
    </div>
  );
}

export function Rounds({ fight, over = false }: { fight: Fight; over?: boolean }) {
  const { rolls = [], rounds, side = 0, hurt } = fight;
  const [picked, setPicked] = useState(0);
  const [all, setAll] = useState(false);
  if (!rolls.length) return null;
  const foe = 1 - side;
  const last = rolls[rolls.length - 1];
  const first = rounds - rolls.length + 1;
  // The latest, until somebody picks another.
  const at = picked >= first && picked <= rounds ? picked : rounds;
  const many = `${rounds} round${rounds > 1 ? "s" : ""}`;
  const from = all ? 0 : Math.max(0, rolls.length - FEW);
  const remains = left(fight);
  return (
    <div className="rounds">
      {over && (
        <p>
          {went(last)
            ? `${start(does(side, "drive"))} ${sideName(foe)} out after ${many}.`
            : `The fighting ends after ${many}.`}
        </p>
      )}
      <div className="heads">
        {[side, foe].map((s, i) => (
          <span key={s}>
            <Pennant side={s} />
            <strong>{SIDES[s]}</strong>
            <small>
              {i ? "defends" : "attacks"}, lost {whole(hurt[i])}
            </small>
          </span>
        ))}
      </div>
      {from > 0 && (
        <button className="link" onClick={() => setAll(true)}>
          {from} earlier round{from > 1 ? "s" : ""}
        </button>
      )}
      <ol>
        {rolls.slice(from).map((r, i) => {
          const n = first + from + i;
          const [a, d] = remains[from + i];
          const say = `Round ${n}: ${SIDES[side]} ${minus(r[1])}, ${SIDES[foe]} ${minus(r[2])}`;
          return (
            <li key={n}>
              <button aria-label={say} aria-pressed={n === at} onClick={() => setPicked(n)}>
                <span>{minus(r[1])}</span>
                <i className={`side${side}`} style={{ "--left": `${a * 100}%` } as React.CSSProperties} />
                <b>{n}</b>
                <i className={`side${foe}`} style={{ "--left": `${d * 100}%` } as React.CSSProperties} />
                <span>{minus(r[2])}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <small className="dim">The bars show what is left of each side.</small>
      <h4>What happened in round {at}</h4>
      <Told roll={rolls[at - first]} side={side} />
    </div>
  );
}
