// Your staff's advice, beside your own portrait. It changes only when something else matters more.
import { useRef } from "react";
import { type Advice, advice } from "./advice.ts";
import { useDesk } from "./desk.ts";
import { leadsWild } from "../data/wild.ts";
import { today } from "../data/words.ts";
import { Rich } from "./Rich.tsx";
import { Flag } from "./Flag.tsx";
import { personIn } from "../data/people.ts";
import { Portrait } from "./Portrait.tsx";

/** Seconds one piece of advice stays, so it can be read. */
const STAY = 6;

export function Advisor() {
  const desk = useDesk();
  const shown = useRef<{ now: Advice; at: number } | null>(null);
  const next = advice(desk);
  const clock = performance.now() / 1000;
  if (!shown.current || next.id === shown.current.now.id || next.urgent || clock - shown.current.at > STAY)
    shown.current = { now: next, at: next.id === shown.current?.now.id ? shown.current.at : clock };
  const { text, act } = shown.current.now;
  const { session } = desk;
  const you = personIn(session.scene.key, session.side ? "commonwealth" : "axis", today(session));
  return (
    <section id="advisor" aria-label="Advice from your staff">
      <div className="standard">
        <Flag side={desk.session.side} />
        <Portrait of={you} bird={leadsWild(session)} />
      </div>
      <div className="words">
        <p>
          <Rich text={text} />
        </p>
        {act && (
          <button className="link" onClick={act.run}>
            {act.label}
          </button>
        )}
      </div>
    </section>
  );
}
