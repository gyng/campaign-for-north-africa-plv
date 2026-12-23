// What the generals think: whether to go forward, which towns they want, and what each commander makes of it.
import { type ReactNode, useMemo } from "react";
import { SIDES, shortName } from "../../data/words.ts";
import { Grid } from "../../sim/hex.ts";
import type { Mind, Note, Session } from "../../sim/session.ts";
import { useDesk } from "../desk.ts";
import { Aim, Mood, TOO_STRONG, points, reason } from "../Judgement.tsx";
import { Gear, Switch } from "../kit.tsx";
import { LEVELS } from "../NewWar.tsx";
import { place, task, thought } from "../thought.ts";
import { Way } from "./Way.tsx";
import { Name, Pennant } from "./Who.tsx";

/** One thing the general wants, with the units that were given it. */
function Goal({
  name,
  facts,
  why,
  children,
}: {
  name: string;
  facts?: string;
  why?: string;
  children?: ReactNode;
}) {
  return (
    <article>
      <h4>
        {name} <small>{facts}</small>
      </h4>
      {why && <p>{why}</p>}
      {children}
    </article>
  );
}

function Commanders({
  notes,
  session,
  grid,
  own,
}: {
  notes: Note[];
  session: Session;
  grid: Grid;
  own?: boolean;
}) {
  return (
    <ul>
      {notes.map((n) => {
        const [does, why] = thought(session, grid, n);
        return (
          <li key={n.id}>
            <span>
              <Name of={n} text={shortName(session, n)} />
              {own && (session.units.get(n.id)?.delegated ?? 0) > 0 && <Gear on size={12} />}
            </span>
            <span>
              {place(session, grid, n.hex)} {n.task !== n.hex && <Way grid={grid} from={n.hex} to={n.task} />}
            </span>
            <span>
              {does}
              {why && <small>{why}</small>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Units by the place that they were given. */
function tasks(notes: Note[]) {
  const all = new Map<number, Note[]>();
  for (const n of notes) all.set(n.task, [...(all.get(n.task) ?? []), n]);
  return all;
}

function General({ mind: m, session, own }: { mind: Mind; session: Session; own?: boolean }) {
  const grid = useMemo(() => new Grid(session.catalog), [session.catalog]);
  const { towns } = session.catalog;
  const given = tasks(m.notes);
  const group = (hex: number) => {
    const notes = given.get(hex) ?? [];
    given.delete(hex);
    return notes;
  };
  const list = (notes: Note[]) =>
    notes.length > 0 && <Commanders notes={notes} session={session} grid={grid} own={own} />;
  const count = (n: number) => `${n} unit${n === 1 ? "" : "s"}`;
  const wants =
    m.mood === "forward" ? m.wants.map((w) => ({ ...w, notes: group(session.towns[w.town].hex) })) : [];
  const goals = wants.filter((w) => w.notes.length).toSorted((a, b) => b.notes.length - a.notes.length);
  const passed = wants.filter((w) => !w.notes.length).toSorted((a, b) => b.worth - a.worth);
  const strong = passed.filter((w) => m.free <= w.guard * TOO_STRONG);
  const names = (all: typeof passed) =>
    all
      .slice(0, 5)
      .map((w) => towns[w.town].name)
      .join(", ");
  const { skill, temper } = session.general(m.side);
  const rank = LEVELS.find((l) => l.skill === skill)?.name.toLowerCase();
  const keeps = m.keeps.map((k) => ({ ...k, notes: group(session.towns[k.town].hex) }));
  return (
    <section>
      <h3>
        <Pennant side={m.side} /> {session.watching ? "" : own ? "Your side: " : "The enemy: "}
        {SIDES[m.side]}
      </h3>
      <p className="dim">
        {own
          ? m.notes.some((n) => session.units.get(n.id)?.delegated)
            ? "What your staff would do. Units with a gear do it by themselves, the others wait for you."
            : "What your staff would do. Nothing happens unless you order it."
          : `Led by a ${temper} ${rank}.`}
      </p>
      <Aim m={m} session={session} own={own} />
      <Mood m={m} />
      {goals.map((w) => (
        <Goal
          key={w.town}
          name={`Take ${towns[w.town].name}`}
          facts={`worth ${points(w.worth)}, ${count(w.notes.length)}`}
          why={
            m.free <= w.guard * TOO_STRONG
              ? `Its guard of ${points(w.guard)} points looks too strong, but nothing better is in reach.`
              : `${reason(m, w.town)} ${w.guard ? `It knows of ${points(w.guard)} points on guard there.` : "It has seen nobody there."}`
          }
        >
          {list(w.notes)}
        </Goal>
      ))}
      {keeps.map((k) => (
        <Goal
          key={k.town}
          name={`Hold ${towns[k.town].name}`}
          facts={count(k.notes.length)}
          why={`${m.keep.includes(k.town) ? "The enemy needs this town. " : ""}It wants ${points(k.need)} defence points there, for the enemies close to it. ${
            k.sent >= k.need ? `It has ${points(k.sent)}.` : `It found only ${points(k.sent)}.`
          }`}
        >
          {list(k.notes)}
        </Goal>
      ))}
      {[...given].map(([hex, notes]) => (
        <Goal key={hex} name={task(session, grid, m.side, hex, notes[0].hex)} facts={count(notes.length)}>
          {list(notes)}
        </Goal>
      ))}
      {passed.length > 0 && (
        <Goal name="Left alone for now">
          <p>
            {strong.length > 0 && `Too strongly held: ${names(strong)}. `}
            {passed.length > strong.length &&
              `Worth less, or further away: ${names(passed.filter((w) => !strong.includes(w)))}.`}
          </p>
        </Goal>
      )}
    </section>
  );
}

export function Generals() {
  const desk = useDesk();
  const { session } = desk;
  const own = desk.staff();
  const shown = desk.minds();
  const foe =
    session.link || session.watching ? 0 : session.minds().filter((m) => m.side !== session.side).length;
  return (
    <>
      <p>
        A general gives every unit a town to take or to hold. On the way, each commander decides alone: join
        an attack, fall back, rest, or wait for supplies. They know only what their own side can see.
      </p>
      <div className="flips">
        {foe > 0 && !session.hud.over && (
          <Switch
            name="Read the enemy general's mind"
            tip="Gives away what the fog hides."
            on={desk.spy}
            onChange={(spy) => desk.set({ spy })}
          />
        )}
        <Switch
          name="Draw these plans on the map"
          tip="An arrow from each unit to where it should be, pink for an attack. A ring is a unit that stays."
          on={desk.plans}
          onChange={(plans) => desk.set({ plans })}
        />
      </div>
      <div className="columns broad">
        {own && <General mind={own} session={session} own />}
        {shown.map((m) => (
          <General key={m.side} mind={m} session={session} />
        ))}
      </div>
    </>
  );
}
