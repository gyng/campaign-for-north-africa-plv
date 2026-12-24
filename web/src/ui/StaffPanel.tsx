// Your own general: what the campaign asks for, what the staff would do about it, and who would do it.
import { useMemo } from "react";
import { shortName } from "../data/words.ts";
import { Grid } from "../sim/hex.ts";
import type { Note } from "../sim/session.ts";
import { Delegate } from "./Delegate.tsx";
import { useDesk } from "./desk.ts";
import { Name } from "./hood/Who.tsx";
import { Aim, Mood } from "./Judgement.tsx";
import { Gear, Switch } from "./kit.tsx";
import { task, thought } from "./thought.ts";

export function StaffPanel() {
  const desk = useDesk();
  const { session } = desk;
  const grid = useMemo(() => new Grid(session.catalog), [session.catalog]);
  const mind = desk.staff();
  if (!mind) return null;
  const tasks = new Map<string, Note[]>();
  for (const n of mind.notes) {
    const name = task(session, grid, mind.side, n.task, n.hex);
    tasks.set(name, [...(tasks.get(name) ?? []), n]);
  }
  const show = (n: Note) => {
    const u = session.units.get(n.id);
    if (!u) return;
    desk.pick(u.id);
    desk.goTo(u.x, u.z);
  };
  return (
    <section className="card staff">
      <Delegate />
      <h2>Your general</h2>
      <Aim m={mind} session={session} own />
      <Mood m={mind} />
      {[...tasks]
        .toSorted(([, a], [, b]) => b.length - a.length)
        .map(([name, notes]) => (
          <article key={name}>
            <h3>{name}</h3>
            <ul>
              {notes.map((n) => (
                <li key={n.id}>
                  <button onClick={() => show(n)}>
                    <Name of={n} text={shortName(session, n)} />
                    {(session.units.get(n.id)?.delegated ?? 0) > 0 && <Gear on size={12} />}
                    <small>{thought(session, grid, n)[0]}</small>
                  </button>
                </li>
              ))}
            </ul>
          </article>
        ))}
      <Switch
        name="Draw this on the map"
        tip="An arrow from each unit to where it should be, pink for an attack. A ring is a unit that stays."
        keys="Shift T"
        on={desk.plans}
        onChange={(plans) => desk.set({ plans })}
      />
    </section>
  );
}
