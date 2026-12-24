// Each fight going on, with all of its sums.
import { mention, whereabouts } from "../../data/words.ts";
import { useDesk } from "../desk.ts";
import { FightSums } from "../FightSums.tsx";
import { chance } from "../odds.ts";
import { Rich } from "../Rich.tsx";
import { Rounds } from "../Rounds.tsx";
import { Led } from "./Led.tsx";
import { Went } from "./Went.tsx";
import { Pennant } from "./Who.tsx";

const steps = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}`;

export function Fights() {
  const { session, log } = useDesk();
  if (!session.battles.length) return <p className="dim">Nobody is fighting where you can see it.</p>;
  return (
    <div className="columns">
      {session.battles.map((b) => {
        const from = session.attackers(b).filter((u) => u.side === b.side);
        const to = [...session.units.values()].filter((u) => u.hex === b.hex && u.side !== b.side);
        const [text] = chance(b.edge);
        const told = log.fightAt(b.hex, b.side);
        return (
          <section key={`${b.hex}:${b.side}`}>
            <h3>Fight {whereabouts(session, b)}</h3>
            <div className="sides">
              {[from, to].map((units, i) => (
                <div key={i}>
                  <small className="dim">
                    <Pennant side={i ? 1 - b.side : b.side} /> {i ? "Defenders" : "Attackers"}
                  </small>
                  {units.map((u) => (
                    <span className="led" key={u.id}>
                      <Led u={u} />
                      <Rich text={mention(u.id)} />
                    </span>
                  ))}
                  {!units.length && <span>Nobody in sight</span>}
                </div>
              ))}
            </div>
            {b.rounds > 0 && (
              <p className="dim">
                {text}, round {b.rounds}. Lost so far: attackers {Math.round(b.hurtAttacker)}%, defenders{" "}
                {Math.round(b.hurtDefender)}%.
              </p>
            )}
            {b.rounds > 0 && (
              <p className="course">
                <span>Difference so far</span>
                <Went
                  row={session.tracks.of(`edge:${b.hex}:${b.side}`)}
                  range={[-12, 18]}
                  text={steps}
                  now={b.edge}
                />
              </p>
            )}
            {b.rounds > 0 && told && <Rounds fight={told} />}
            <FightSums b={b} />
          </section>
        );
      })}
    </div>
  );
}
