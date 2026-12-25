// A fight told round by round: how both sides shrink, and in words what happened in the round that is picked.
import { useState } from "react";
import { Info } from "lucide-react";
import type { Entry, Roll } from "../data/log.ts";
import { SIDES, does, sideName } from "../data/words.ts";
import { Tip } from "./kit.tsx";
import { Die, hundred } from "./Rolls.tsx";
import { start } from "./verdict.ts";
import { face, times } from "./dice.ts";
import { Pennant } from "./hood/Who.tsx";

type Fight = NonNullable<Entry["fight"]>;
/** Rounds in sight before somebody asks for all. */
const FEW = 8;
const whole = (v: number) => (v > 0 && v < 1 ? "<1%" : `${Math.round(v)}%`);
const minus = (v: number) => (v > 0 && v < 1 ? whole(v) : `−${whole(v)}`);
/** What the same shots cost with an average roll. */
const average = (cost: number, dice: number) => `${minus(cost / times(dice))} with an average roll`;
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

const FIRE = ["Poor fire", "Poor fire", "Fair fire", "Fair fire", "Good fire", "Very good fire"];

/** One round: the die of each side with what it did to the other, and whether the defenders stood. */
function Told({ roll, side }: { roll: Roll; side: number }) {
  const [, costA, costD, diceA, diceD, stay, need] = roll;
  const foe = 1 - side;
  const lines = [
    [diceA, side, FIRE[face(diceA) - 1], `${SIDES[foe]} ${minus(costD)}`, average(costD, diceA)],
    [diceD, foe, FIRE[face(diceD) - 1], `${SIDES[side]} ${minus(costA)}`, average(costA, diceD)],
    [
      stay,
      foe,
      "Nerve",
      went(roll) ? "Fell back" : "Held",
      need > 0 ? `Rolled ${hundred(stay)}, needed ${Math.round(need * 100)}` : "",
    ],
  ] as const;
  return (
    <div className="rolls">
      {lines.map(([dice, who, label, effect, why], i) => (
        // Always these three, in this order.
        // oxlint-disable-next-line react/no-array-index-key
        <Tip key={i} text={why || `${SIDES[who]}: ${label}`}>
          <p>
            <Die roll={dice} side={who} />
            <span>{label}</span>
            <b>{effect}</b>
          </p>
        </Tip>
      ))}
    </div>
  );
}

/** `over` adds how it ended. `bare` leaves out who fights, where that is said above it. */
export function Rounds({ fight, over, bare }: { fight: Fight; over?: boolean; bare?: boolean }) {
  const { rolls = [], rounds, side = 0, hurt } = fight;
  const [picked, setPicked] = useState(0);
  const [all, setAll] = useState(false);
  const [rules, setRules] = useState(false);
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
      {!bare && (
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
      )}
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
      <small className="dim">Strength left</small>
      <h4>
        Round {at}
        <button
          className="link"
          aria-label="How a round works"
          aria-expanded={rules}
          onClick={() => setRules(!rules)}
        >
          <Info size={15} />
        </button>
      </h4>
      {rules && (
        <ul className="dim">
          <li>The stronger side does more damage.</li>
          <li>
            Fire: each side rolls. A good roll adds up to half to the other side's losses, a poor one takes
            off up to half.
          </li>
          <li>Nerve: the defenders roll to hold. If they roll too low, they fall back.</li>
          <li>
            In a city there is no such roll. The attackers gain a foothold and take the quarter at 100%.
          </li>
        </ul>
      )}
      <Told roll={rolls[at - first]} side={side} />
    </div>
  );
}
