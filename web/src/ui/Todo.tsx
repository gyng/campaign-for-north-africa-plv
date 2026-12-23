// The list `steps.ts` works out, with boxes to tick. When a chain is finished the player picks the next one.
import { useEffect, useRef, useState } from "react";
import { NEXT, OTHER } from "../data/todo.ts";
import { useDesk } from "./desk.ts";
import { MOST, issues } from "./issues.ts";
import { Tip } from "./kit.tsx";
import { Rich } from "./Rich.tsx";
import { type Chain, type Step, steps } from "./steps.ts";

const LINES = 3;
/** Seconds a finished line stays, struck out. */
const LINGER = 4;
/** From here an issue is red. */
const GRAVE = 70;
const FOLD = "africa.todo";

export function Todo() {
  const desk = useDesk();
  const [folded, setFolded] = useState(localStorage.getItem(FOLD) === "folded");
  /** The list of what is wrong is open instead. */
  const [wrong, look] = useState(false);
  /** The issue that is written out, or else the first. */
  const [asked, ask] = useState("");
  const bad = issues(desk);
  const told = bad.slice(0, MOST).find((i) => i.id === asked) ?? bad[0];
  /** The chain in hand, or none while the player picks. */
  const [picked, pick] = useState<string | null>("first");
  /** When each step was finished. Finished stays finished, whatever is lost later. */
  const done = useRef(new Map<string, number>());
  const fresh = useRef(true);

  const now = performance.now() / 1000;
  const { trouble, first, more, goal } = steps(desk);
  const chains = [first, ...more];
  const isDone = (s: Step) => done.current.has(s.id);
  const open = (c: Chain) => c.steps.some((s) => !isDone(s));
  let ticked = false;
  let mine = chains.find((c) => c.id === picked);
  for (const s of [...chains.flatMap((c) => c.steps), goal]) {
    if (s.have < s.want || isDone(s)) continue;
    done.current.set(s.id, fresh.current ? -LINGER : now);
    ticked ||= !fresh.current && !!mine?.steps.includes(s);
  }
  fresh.current = false;
  const lingers = (s: Step) => isDone(s) && now - (done.current.get(s.id) ?? 0) < LINGER;
  // A finished chain stays until its last tick has been seen.
  if (mine && !open(mine) && !mine.steps.some(lingers)) mine = undefined;
  const offers = mine ? [] : more.filter(open).slice(0, LINES);

  const just = mine?.steps.filter(lingers) ?? [];
  const todo = [...trouble, ...(mine?.steps ?? [])]
    .filter((s) => !isDone(s))
    .slice(0, Math.max(1, LINES - just.length));
  const inHand = todo[0];
  const shown = [...trouble, ...(mine?.steps ?? [])].filter((s) => todo.includes(s) || just.includes(s));

  useEffect(() => {
    if (ticked) desk.sound("done");
    desk.step = folded ? null : (inHand ?? null);
    for (const el of document.querySelectorAll<HTMLElement>("[data-for]"))
      el.classList.toggle("lit", !!desk.step?.lights && el.dataset.for === desk.step.lights);
  });

  const fold = () => {
    localStorage.setItem(FOLD, folded ? "open" : "folded");
    setFolded(!folded);
  };
  return (
    <section id="todo" aria-label="To do">
      <header>
        <Tip text={folded ? "Show what to do next" : "Hide the list"}>
          <button
            aria-expanded={!folded}
            aria-pressed={!wrong}
            onClick={wrong && !folded ? () => look(false) : fold}
          >
            {mine?.title ?? "To do"}
          </button>
        </Tip>
        <Tip text="The worst things wrong right now">
          <button
            aria-pressed={wrong}
            onClick={() => {
              if (folded) fold();
              look(folded || !wrong);
            }}
          >
            Issues{bad.length > 0 && <b className="count">{Math.min(bad.length, MOST)}</b>}
          </button>
        </Tip>
        {mine && !folded && !wrong && (
          <Tip text="Follow something else">
            <button className="other" onClick={() => pick(null)}>
              {OTHER}
            </button>
          </Tip>
        )}
      </header>
      {!folded && wrong && (
        <ul>
          {bad.slice(0, MOST).map((i, n) => (
            <li key={i.id} className={`issue ${i.grave >= GRAVE ? "urgent" : ""}`}>
              <span className="dim">{n + 1}</span>
              <Tip text={i.how}>
                <button onClick={() => (ask(i.id), i.go())}>
                  <b>
                    <Rich text={i.title} />
                  </b>
                  {i === told && <p>{i.how}</p>}
                </button>
              </Tip>
            </li>
          ))}
          {!bad.length && <li className="ask">Nothing is wrong just now</li>}
        </ul>
      )}
      {!folded && !wrong && (
        <ul>
          {shown.map((s) => (
            <Line key={s.id} step={s} done={isDone(s)} how={s === inHand} urgent={trouble.includes(s)} />
          ))}
          {offers.length > 0 && <li className="ask">{NEXT}</li>}
          {offers.map((c) => (
            <li key={c.id} className="offer">
              <button onClick={() => pick(c.id)}>
                <b>{c.title}</b>
                <span className="dim">{c.why}</span>
              </button>
            </li>
          ))}
          <Line step={goal} done={isDone(goal)} />
        </ul>
      )}
    </section>
  );
}

function Line({ step, done, how, urgent }: { step: Step; done: boolean; how?: boolean; urgent?: boolean }) {
  const desk = useDesk();
  const { where, have, want } = step;
  const text = (
    <button disabled={!where} onClick={() => where && desk.goTo(where.x, where.z)}>
      <b>
        <Rich text={step.title} />
      </b>
      {want > 1 && (
        <span className="dim">
          {" "}
          {done ? want : have} of {want}
        </span>
      )}
      {how && <p>{step.how}</p>}
    </button>
  );
  return (
    <li className={`${done ? "done" : ""} ${urgent ? "urgent" : ""}`}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="1.5" y="1.5" width="13" height="13" rx="2" />
        {done && <path d="M4 8.300l2.800 2.900L12.300 4.800" />}
      </svg>
      {where ? <Tip text="Look there">{text}</Tip> : text}
    </li>
  );
}
