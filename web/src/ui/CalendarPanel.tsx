// The war week by week: what has happened, what is on its way, and what history did. Nothing of the enemy's to come.
import { useEffect, useRef, useState } from "react";
import { past, weeks } from "../data/calendar.ts";
import { type Entry, LASTING } from "../data/log.ts";
import { unitPage } from "../data/wiki.ts";
import { SKIES, dayName, dayOf, percent, tons } from "../data/words.ts";
import { WATCHER, type Session } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Entries } from "./Entries.tsx";
import { Tip } from "./kit.tsx";
import { Wiki } from "./Wiki.tsx";

type Line = { day: number; text: string; page?: string; tone: "plan" | "plain" };

const either = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;

/** What this side knows is coming. */
function plans(s: Session, last: number): Line[] {
  const { hud, catalog, scenario, side } = s;
  const lines: Line[] = [];
  for (const u of catalog.units) {
    const own = side === WATCHER || u.side === side;
    if (u.scenario !== scenario || !own) continue;
    const page = unitPage(s.theatre.key, u.name);
    const plan = (stage: number, text: string) => {
      if (stage > hud.stage && stage < s.scene.stages)
        lines.push({ day: dayOf(stage), text, page, tone: "plan" });
    };
    // Some come only if the war goes a certain way.
    const maybe = u.roused.length ? ` if the enemy holds ${either(u.roused)}` : "";
    plan(u.stage, `${u.name} arrives${maybe}.`);
    plan(u.leaves, `${u.name} leaves for another front.`);
    for (const [stage, tank] of u.rearm) plan(stage, `${u.name} gets new tanks: ${catalog.tanks[tank]}.`);
  }
  const port = dayOf(hud.stage, hud.part + hud.toShips);
  if (side !== 1 && hud.atSea > 0 && port < last)
    lines.push({ day: port, text: `A convoy is due with ${tons(hud.atSea)}.`, tone: "plan" });
  lines.push({ day: last, text: "The last day.", tone: "plan" });
  return lines;
}

export function CalendarPanel() {
  const desk = useDesk();
  const { session } = desk;
  const { hud, scene } = session;
  const { list, turns, last } = weeks(session.theatre.key, scene);
  const today = Math.min(dayOf(hud.stage, hud.part), last);
  const now = list.findLastIndex((w) => w.day <= today);
  const [picked, pick] = useState<number | null>(null);
  const at = Math.min(picked ?? now, list.length - 1);
  const week = list[at];
  const here = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // In braces: it gives back a promise, which React would take for a way to clean up.
    void here.current?.scrollIntoView({ block: "center" });
  }, []);

  /** Of what kinds the things are that happen in a cell. */
  const tones = (from: number, to: number) => [
    ...new Set([...marks].filter(([day]) => day >= from && day < to).flatMap(([, of]) => [...of])),
  ];
  const history = past(session.theatre.key, scene);
  const coming = plans(session, last);
  const entries = desk.log.entries.filter((e) => e.type && LASTING.has(e.type));
  const dayOfEntry = (e: Entry) => dayOf(e.stage, e.part);
  const marks = new Map<number, Set<string>>();
  const mark = (day: number, tone: string) => marks.set(day, (marks.get(day) ?? new Set()).add(tone));
  for (const h of history) mark(h.day, "plain");
  for (const c of coming) mark(c.day, "plan");
  for (const e of entries) mark(dayOfEntry(e), e.tone);

  const inWeek = (day: number) => day >= week.day && day < week.end;
  /** A cell is a month here, and not a day. */
  const months = week.cells.length < 7;
  const year = months ? ({ year: "numeric" } as const) : {};
  const name = (day: number, how: Intl.DateTimeFormatOptions) => dayName(scene.from, day, how);
  const short = (day: number) => name(day, { day: "numeric", month: "short", ...year });
  const lines = (of: Line[]) =>
    of.map((l) => (
      <li key={l.day + l.text} className={l.tone}>
        <span className="dim">{short(l.day)}</span> {l.text}
        <Wiki page={l.page} />
      </li>
    ));
  const real = history.filter((h) => inWeek(h.day)).map((h) => ({ ...h, tone: "plain" as const }));
  const due = coming.filter((c) => inWeek(c.day)).toSorted((a, b) => a.day - b.day);
  const done = entries.filter((e) => inWeek(dayOfEntry(e))).toReversed();
  const season = scene.seasons.findLast(([from]) => from <= session.hud.stage);
  const chances = season ? season.slice(1) : scene.weather;
  const sky = SKIES.map((s, i) => [s, chances[i]] as const).filter(([, v]) => v > 0);

  return (
    <section className="card log">
      <h2>Calendar</h2>
      <p className="dim">Weather: {sky.map(([s, v]) => `${s.toLowerCase()} ${percent(v)}`).join(", ")}</p>
      <div className={months ? "weeks months" : "weeks"}>
        {list.map((w, i) => (
          <button
            key={w.day}
            ref={i === now ? here : undefined}
            aria-pressed={i === at}
            aria-label={`${w.turn ? `Week ${w.turn}, ` : ""}${name(w.day, { day: "numeric", month: "long", ...year })}`}
            onClick={() => pick(i)}
          >
            <span className="dim">{months ? name(w.day, { year: "numeric" }) : w.turn}</span>
            {w.cells.map((day, k) => {
              const next = w.cells[k + 1] ?? w.end;
              const number = months ? name(day, { month: "short" }) : name(day, { day: "numeric" });
              const kind =
                next <= 0 || day > last
                  ? "none"
                  : day <= today && today < next
                    ? "today"
                    : day < today
                      ? "past"
                      : undefined;
              return (
                <span key={day} className={kind}>
                  {number === "1" ? <b>{name(day, { month: "short" })}</b> : number}
                  <i>
                    {tones(day, next).map((tone) => (
                      <u key={tone} className={tone} />
                    ))}
                  </i>
                </span>
              );
            })}
          </button>
        ))}
      </div>
      <section className="week">
        <h3>
          {week.turn ? (
            <Tip text={`The board game counts ${turns} weeks, from September 1940.`}>
              <span tabIndex={0}>
                Week {week.turn} of {turns}
              </span>
            </Tip>
          ) : (
            `${short(week.day)} to ${short(week.end - 1)}`
          )}
        </h3>
        {!due.length && !done.length && !real.length && <p className="dim">Nothing known.</p>}
        {due.length > 0 && <ul className="entries">{lines(due)}</ul>}
        {done.length > 0 && <Entries entries={done} />}
        {real.length > 0 && (
          <>
            <h3>In the real war</h3>
            <ul className="entries">{lines(real)}</ul>
          </>
        )}
      </section>
    </section>
  );
}
