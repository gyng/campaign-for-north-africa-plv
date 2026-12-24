// Every step from the strength of two sides to what a round costs them.
import type { Battle } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Meter } from "./kit.tsx";
import { expect } from "./odds.ts";
import { Rolls } from "./Rolls.tsx";
import { type Part, Sums } from "./Sums.tsx";

export function FightSums({ b }: { b: Battle }) {
  const { session } = useDesk();
  const { catalog } = session;
  if (!b.rounds) return <p className="dim">The sums are done when the first round is fought.</p>;
  const parts: Part[] = [
    {
      name: "Attackers",
      value: b.rawAttack,
      about: "Strength of their men, tanks and armoured cars. Tanks without infantry beside them count half.",
    },
    {
      name: "Shelled by defenders",
      value: b.attack - b.rawAttack,
      about: `Strength the defenders' guns keep out of it, at most ${catalog.barrage * 100}%.`,
    },
    {
      name: "Defenders",
      value: -b.rawDefence,
      about: "Strength of their men, tanks and guns. Half without water.",
    },
    {
      name: "Shelled by attackers",
      value: b.rawDefence - b.defence,
      about: `Strength the attackers' guns keep out of it, at most ${catalog.barrage * 100}%.`,
    },
    { name: "Ground", value: b.ground, about: "Rough and high ground helps those who defend it." },
    {
      name: "Defences",
      value: b.dug,
      about: "Trenches after a stage of standing still, deeper after three, or the forts of a town.",
    },
    {
      name: "Morale",
      value: b.spirit,
      about: "Attackers' morale less the defenders'. Cohesion is most of it.",
    },
    {
      name: "Numbers",
      value: b.size,
      about: `A bigger formation helps, and so does twice the strength, by ${catalog.double} steps.`,
    },
    {
      name: "Aircraft",
      value: b.air,
      about: `Each wing on Strikes adds ${catalog.airStrike}, shared by all fights.`,
    },
  ];
  const own = [...session.units.values()].filter((u) => u.hex === b.hex && u.side !== b.side);
  // What the enemy was told is not ours to know.
  const known = session.watching || own[0]?.side === session.side;
  const round = expect(catalog, b.edge, known && own.some((u) => u.stance === 0));
  return (
    <>
      <Sums
        parts={parts.filter((p) => Math.abs(p.value) >= 0.05)}
        total="Difference"
        sides={[b.side, 1 - b.side]}
      />
      <Rolls b={b} />
      <p className="dim">What a round costs at that difference, give or take half:</p>
      <Meter
        name="Attackers"
        value={round.attacker / 15}
        text={`${round.attacker.toFixed(1)}%`}
        title={`Lost so far: ${Math.round(b.hurtAttacker)}%`}
      />
      <Meter
        name="Defenders"
        value={round.defender / 15}
        text={`${round.defender.toFixed(1)}%`}
        title={`Lost so far: ${Math.round(b.hurtDefender)}%`}
      />
      <Meter
        name="Retreat"
        value={round.retreat}
        text={`${Math.round(round.retreat * 100)}%`}
        title={`Chance each round that the defenders have to go.${known ? "" : " Less if they were told to hold."}`}
      />
      <p className="dim">Next round in {Math.max(Math.ceil(b.wait), 0)} s</p>
    </>
  );
}
