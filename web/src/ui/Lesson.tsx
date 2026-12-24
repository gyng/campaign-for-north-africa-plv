// The tutorial: one step at a time, in a small war that nothing can spoil.
import { useEffect, useRef, useState } from "react";
import { DONE, LESSON, type LessonStep } from "../data/lesson.ts";
import { hint } from "../data/touch.ts";
import type { Desk } from "./desk.ts";
import { useDesk } from "./desk.ts";
import type { Start } from "./NewWar.tsx";
import { resume, savedWar } from "./resume.ts";

type Moment = { x: number; wide: number; pauses: number };
const ORDER = Object.keys(LESSON) as LessonStep[];
/** Milliseconds that a finished step stays, ticked. */
const LINGER = 900;
const FLIGHT = 2000;
const TOWN = "mersaBrega";

const view = (desk: Desk): Omit<Moment, "pauses"> => {
  const f = desk.frame();
  const xs = f.map(([x]) => x);
  return {
    x: xs.reduce((a, b) => a + b, 0) / Math.max(xs.length, 1),
    wide: Math.max(...xs) - Math.min(...xs),
  };
};

/** Whether a step is done, given how things were when it began. */
function isDone(step: LessonStep, desk: Desk, was: Moment, pauses: number): boolean {
  const { session, units } = desk;
  const { mine } = session;
  switch (step) {
    case "look":
      return Math.abs(view(desk).x - was.x) > was.wide * 0.08;
    case "zoom":
      return view(desk).wide < was.wide * 0.75;
    case "pick":
      return units.length > 0;
    case "move":
      return mine.some((u) => u.goal >= 0);
    case "clock":
      return pauses >= was.pauses + 2;
    case "supply":
      return desk.supply;
    case "several":
      return units.length > 1;
    case "attack":
      return session.battles.length > 0;
    case "fight":
      return desk.look?.what === "fight" || !session.battles.length;
    case "win": {
      const at = session.catalog.towns.findIndex((t) => t.key === TOWN || t.name === "Mersa Brega");
      return session.towns[at]?.side === session.side;
    }
    case "delegate":
      return mine.some((u) => u.delegated > 0);
  }
}

export function Lesson({ start }: { start: Start }) {
  const desk = useDesk();
  const { session } = desk;
  const at = desk.lesson;
  const [ticked, tick] = useState(false);
  const pauses = useRef({ paused: session.paused, count: 0 });
  const was = useRef<Moment | null>(null);
  const step = ORDER[at] as LessonStep | undefined;

  if (pauses.current.paused !== session.paused)
    pauses.current = { paused: session.paused, count: pauses.current.count + 1 };
  const { count } = pauses.current;
  useEffect(() => {
    const note = () => {
      was.current = { ...view(desk), pauses: pauses.current.count };
    };
    if (at) return note();
    // The camera still flies in when the war begins, which is not the player looking around.
    const timer = setTimeout(note, FLIGHT);
    return () => clearTimeout(timer);
  }, [desk, at]);
  // The camera moves without telling the panels, so this looks for itself.
  useEffect(() => {
    if (!step || ticked) return;
    const timer = setInterval(() => {
      if (!was.current || !isDone(step, desk, was.current, count)) return;
      desk.sound("done");
      // The first fight waits until it has been looked at.
      if (step === "attack") session.setPaused(true);
      tick(true);
    }, 150);
    return () => clearInterval(timer);
  }, [desk, session, step, ticked, count]);
  useEffect(() => {
    if (!ticked) return;
    const timer = setTimeout(() => {
      tick(false);
      desk.teach(at + 1);
    }, LINGER);
    return () => clearTimeout(timer);
  }, [desk, at, ticked]);

  const first = (kind: string) => session.catalog.scenarios.findIndex((s) => s.kind === kind);
  if (!step) {
    const saved = !!savedWar(session);
    return (
      <section id="lesson" aria-label="Tutorial">
        <h2>{DONE[0]}</h2>
        <p>{DONE[1]}</p>
        <div className="choices">
          <button
            className="big main"
            onClick={() => start({ side: 0, strict: false, scenario: first("campaign") })}
          >
            Start the campaign
          </button>
          <button
            className="big"
            onClick={() => start({ side: 0, strict: false, scenario: first("skirmish") })}
          >
            Play a skirmish
          </button>
          {saved && (
            <button className="big" onClick={() => void resume(desk, true)}>
              Back to your campaign
            </button>
          )}
        </div>
        {saved && <p className="dim">A new war replaces the campaign you have now.</p>}
      </section>
    );
  }
  const [title, how] = LESSON[step];
  return (
    <section id="lesson" aria-label="Tutorial" aria-live="polite">
      <p className="dim">
        {at + 1} of {ORDER.length}
      </p>
      <h2 className={ticked ? "good" : ""}>{title}</h2>
      <p>{hint(how)}</p>
      <p>
        <button className="link dim" onClick={() => (tick(false), desk.teach(at + 1))}>
          Skip
        </button>
      </p>
    </section>
  );
}
