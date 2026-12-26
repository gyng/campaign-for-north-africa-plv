// Places worth a look: fights, what your general wants, towns, and sights. A click goes there.
import { useState } from "react";
import { days, nearest, percent, sideName } from "../data/words.ts";
import { townPage } from "../data/wiki.ts";
import { type Desk, useDesk } from "./desk.ts";
import { Pennant } from "./hood/Who.tsx";
import { Choice } from "./kit.tsx";
import { chance } from "./odds.ts";
import { Wiki } from "./Wiki.tsx";

type Row = {
  key: string;
  name: string;
  about?: string;
  side?: number;
  page?: string;
  go: () => void;
};
const KINDS = [{ name: "All" }, { name: "Now" }, { name: "Towns" }, { name: "Works" }, { name: "Sights" }];

/** Things of some kinds that this side knows of, one line for each town they are near. */
function things(desk: Desk, names: Record<string, [one: string, more: string]>): Row[] {
  const { session } = desk;
  const all = new Map<string, { row: Row; count: number }>();
  for (const t of session.things) {
    const kind = session.catalog.things[t.kind];
    if (!names[kind]) continue;
    const town = nearest(session, t).name;
    const key = `${kind}-${town}`;
    const same = all.get(key);
    if (same) {
      same.count++;
      same.row.name = `${same.count} ${names[kind][1]} near ${town}`;
      continue;
    }
    const { x, z } = t;
    const row = { key, name: `${names[kind][0]} near ${town}`, go: () => desk.goTo(x, z, 18) };
    all.set(key, { row, count: 1 });
  }
  return [...all.values()].map((a) => a.row);
}
const works = (desk: Desk) => things(desk, { fort: ["Fort", "forts"], mines: ["Minefield", "minefields"] });
/** What goes on at this moment. */
function now(desk: Desk): Row[] {
  const { session } = desk;
  const fights = session.battles
    .filter((b) => session.watching || b.side === session.side || session.sight[b.hex] > 0)
    .map((b) => ({
      key: `f${b.hex}-${b.side}`,
      name: `Fight near ${nearest(session, b).name}`,
      about: b.rounds ? chance(b.edge)[0] : "About to start",
      go: () => {
        desk.inspect("fight", b.hex);
        desk.goTo(b.x, b.z, 20);
      },
    }));
  const { bands, things: kinds, stageSecs } = session.catalog;
  const rebels = session.things
    .filter((t) => ["band", "cut"].includes(kinds[t.kind]))
    .map((t) => {
      const cut = kinds[t.kind] === "cut";
      return {
        key: `g${t.kind}-${t.b}`,
        name: cut ? `Roads cut near ${nearest(session, t).name}` : `Guerrillas: ${bands[t.b].name}`,
        about: cut ? `${bands[t.b].name}, ${days(t.a / stageSecs)} more` : `Strength ${percent(t.a)}`,
        side: t.side,
        go: () => desk.goTo(t.x, t.z, 20),
      };
    });
  const broken = session.things
    .filter((t) => kinds[t.kind] === "broken")
    .map((t) => ({
      key: `b${t.hex}`,
      name: `Bridge blown up near ${nearest(session, t).name}`,
      about: `${days(t.a / stageSecs)} more`,
      side: t.side,
      go: () => desk.goTo(t.x, t.z, 20),
    }));
  return [
    ...fights,
    ...broken,
    ...rebels,
    ...things(desk, { fleet: ["Warships", "fleets"], raid: ["Raiders", "raids"] }),
  ];
}
function towns(desk: Desk): Row[] {
  const { session } = desk;
  const aim = desk.staff();
  return session.catalog.towns
    .map((t, i) => {
      const { side, x, z } = session.towns[i];
      const facts = [
        aim?.take.includes(i) && "your general wants it",
        aim?.keep.includes(i) && "you must not lose it",
        t.port > 0 && "port",
        t.fort > 0 && "forts",
        t.oasis && "wells",
      ].filter(Boolean);
      return {
        key: `c${i}`,
        name: t.name,
        about: facts.join(", "),
        side: side < 2 ? side : undefined,
        page: townPage(session.theatre.key, t.name),
        rank: (aim?.take.includes(i) || aim?.keep.includes(i) ? 10 : 0) + t.size,
        go: () => {
          desk.inspect("town", i);
          desk.goTo(x, z, 24);
        },
      };
    })
    .toSorted((a, b) => b.rank - a.rank || a.name.localeCompare(b.name));
}
/** Whom the people of each district are for, those who are most against the first side at the top. */
function people(desk: Desk): Row[] {
  const { catalog, things } = desk.session;
  return things
    .filter((t) => catalog.things[t.kind] === "district")
    .toSorted((a, b) => a.a - b.a)
    .map((t) => ({
      key: `p${t.b}`,
      name: catalog.districts[t.b].name,
      about: `${percent(t.a)} for ${sideName(0)}`,
      side: t.a >= 0.5 ? 0 : 1,
      go: () => desk.goTo(t.x, t.z, 30),
    }));
}
/** Regions, seas and hills that the map names, and what lies on the table beside it. */
function sights(desk: Desk): Row[] {
  const { names } = desk.session.catalog;
  const named = names.map((n) => {
    const [x, z] = n.points[Math.floor(n.points.length / 2)];
    return { key: `n${n.text}${x}`, name: n.text, go: () => desk.goTo(x, z, Math.min(18 + n.size * 14, 60)) };
  });
  return named.toSorted((a, b) => a.name.localeCompare(b.name));
}

function List({ title, rows }: { title: string; rows: Row[] }) {
  if (!rows.length) return null;
  return (
    <>
      <h3>{title}</h3>
      <ul>
        {rows.map((r) => (
          <li key={r.key}>
            <button onClick={r.go}>
              {r.side === undefined ? <i /> : <Pennant side={r.side} />}
              <span>{r.name}</span>
              {r.about && <small>{r.about}</small>}
            </button>
            <Wiki page={r.page} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function PlacesPanel() {
  const desk = useDesk();
  const [kind, pick] = useState(0);
  const show = (n: number) => kind === 0 || kind === n;
  const going = now(desk);
  return (
    <section className="card places">
      <h2>Places</h2>
      <Choice name="Show" options={KINDS} value={kind} onPick={pick} />
      {show(1) && <List title="Now" rows={going} />}
      {kind === 1 && !going.length && <p className="dim">Nothing is going on that you can see.</p>}
      {show(2) && <List title="Towns" rows={towns(desk)} />}
      {show(3) && <List title="Works" rows={works(desk)} />}
      {show(2) && <List title="People" rows={people(desk)} />}
      {show(4) && <List title="Sights" rows={sights(desk)} />}
    </section>
  );
}
