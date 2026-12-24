// Lines of the log. A click goes to the place. A fight also opens to show its rounds.
import { Dices, LocateFixed } from "lucide-react";
import { useState } from "react";
import type { Entry } from "../data/log.ts";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { Rich } from "./Rich.tsx";
import { Rounds } from "./Rounds.tsx";

export function Entries({ entries }: { entries: Entry[] }) {
  const desk = useDesk();
  const [open, setOpen] = useState(-1);
  return (
    <ul className="entries">
      {entries.map((e) => (
        <li key={e.id} className={e.fight?.rolls ? `${e.tone} fought` : e.tone}>
          <button disabled={!e.at} onClick={() => desk.goTo(e.x, e.z, 26)}>
            <span>
              <Rich text={e.text} />
            </span>
            {e.at && <LocateFixed className="goto" size={15} aria-label="Go there" />}
          </button>
          {e.fight?.rolls && (
            <>
              <Tip text="Every round, with its dice">
                <button
                  className="dice"
                  aria-label="Every round, with its dice"
                  aria-expanded={open === e.id}
                  onClick={() => setOpen(open === e.id ? -1 : e.id)}
                >
                  <Dices size={16} />
                </button>
              </Tip>
              {open === e.id && <Rounds fight={e.fight} />}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
