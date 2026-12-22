// Lines of the log. A click goes to the place.
import { LocateFixed } from "lucide-react";
import type { Entry } from "../data/log.ts";
import { useDesk } from "./desk.ts";
import { Rich } from "./Rich.tsx";

export function Entries({ entries }: { entries: Entry[] }) {
  const desk = useDesk();
  return (
    <ul className="entries">
      {entries.map((e) => (
        <li key={e.id} className={e.tone}>
          <button disabled={!e.at} onClick={() => desk.goTo(e.x, e.z, 26)}>
            <span>
              <Rich text={e.text} />
            </span>
            {e.at && <LocateFixed className="goto" size={15} aria-label="Go there" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
