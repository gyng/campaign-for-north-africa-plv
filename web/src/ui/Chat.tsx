// What two players say to each other, bottom left. Enter opens it.
import { useEffect, useRef, useState } from "react";
import { NOBODY } from "../net/duel.ts";
import { LONG } from "../net/protocol.ts";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";

/** Lines on show while nobody types. */
const [FEW, MANY] = [4, 12];

export function Chat() {
  const desk = useDesk();
  const { duel } = desk;
  const [open, setOpen] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [text, write] = useState("");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    desk.talk = () => field.current?.focus();
    return () => void (desk.talk = () => {});
  }, [desk]);
  if (!duel.on && !duel.said.length) return null;
  // Before the war the room may be about another country than the map behind the menu.
  const { scenarios, theatres } = desk.session.catalog;
  const { sides } = theatres[scenarios[duel.setup?.scenario ?? desk.session.scenario].theatre];
  const lines = duel.said.filter((l) => !quiet || l.side === NOBODY).slice(open ? -MANY : -FEW);
  return (
    <section id="chat" aria-label="Chat" className={open ? "open" : ""}>
      <ul role="log">
        {lines.map((l) => (
          <li key={l.id} className={l.side === NOBODY ? "dim" : `side${l.side}`}>
            {l.side !== NOBODY && <b>{l.side === duel.side ? "You" : sides[l.side]}</b>} {l.text}
          </li>
        ))}
      </ul>
      {duel.on && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // With the line down it stays in the field, to be sent later.
            if (text.trim() && !duel.say(text)) return;
            write("");
            field.current?.blur();
          }}
        >
          <input
            ref={field}
            value={text}
            maxLength={LONG}
            placeholder="Enter to talk"
            aria-label="Say something to the other player"
            autoComplete="off"
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") e.currentTarget.blur();
            }}
          />
          {duel.link && duel.link.lag > 0 && (
            <Tip text="Time from an order of yours to its effect, for both of you">
              <span className="dim">{Math.round(duel.link.lag)} ms</span>
            </Tip>
          )}
          <Tip text={quiet ? "Show what the other player says" : "Hide what the other player says"}>
            <button type="button" className="link" onClick={() => setQuiet(!quiet)}>
              {quiet ? "Unmute" : "Mute"}
            </button>
          </Tip>
        </form>
      )}
    </section>
  );
}
