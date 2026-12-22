// Everything that has happened, newest first. A click goes to the place.
import { useState } from "react";
import type { Entry, Kind } from "../data/log.ts";
import { date } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Entries } from "./Entries.tsx";
import { Choice } from "./kit.tsx";

const FILTERS: { name: string; kind: Kind | null }[] = [
  { name: "All", kind: null },
  { name: "Fights", kind: "fights" },
  { name: "Supply", kind: "supply" },
  { name: "Other", kind: "other" },
];
const AT_ONCE = 80;

export function LogList() {
  const desk = useDesk();
  const [filter, setFilter] = useState(0);
  const [many, setMany] = useState(AT_ONCE);
  const { kind } = FILTERS[filter];
  const all = desk.log.entries.filter((e) => !kind || e.kind === kind).reverse();
  const daysOf = new Map<string, Entry[]>();
  for (const e of all.slice(0, many)) {
    const day = date(e.stage, e.part, desk.session.scene.from);
    daysOf.set(day, [...(daysOf.get(day) ?? []), e]);
  }
  return (
    <>
      <Choice
        name="Show"
        options={FILTERS}
        value={filter}
        onPick={(i) => {
          setFilter(i);
          setMany(AT_ONCE);
        }}
      />
      {!all.length && <p className="dim">Nothing yet.</p>}
      {[...daysOf].map(([day, entries]) => (
        <section key={day}>
          <h3>{day}</h3>
          <Entries entries={entries} />
        </section>
      ))}
      {all.length > many && (
        <button className="link" onClick={() => setMany(many + AT_ONCE)}>
          Earlier
        </button>
      )}
    </>
  );
}

export function LogPanel() {
  return (
    <section className="card log">
      <h2>Log</h2>
      <LogList />
    </section>
  );
}
