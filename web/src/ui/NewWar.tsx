// The menu page that starts a war against the computer: which campaign, which side, which clock.
import { WAR_PAGES } from "../data/wiki.ts";
import { Errata } from "./Errata.tsx";
import { Wiki } from "./Wiki.tsx";
import { useState } from "react";
import { readSave } from "../sim/save.ts";
import { WATCHER } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Choice } from "./kit.tsx";

export type Start = (o: { side: number; strict: boolean; scenario: number }) => void;
type Kind = "campaign" | "skirmish" | "lesson";
const WHO = [{ name: "Axis" }, { name: "Commonwealth" }, { name: "Watch" }] as const;
export const CLOCKS = [
  { name: "Pausable", about: "Stop the clock to think and give orders." },
  { name: "Full real time", about: "No pause, and one speed." },
] as const;

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** One line for each campaign, and what the picked one is about. */
export function Campaigns({
  kinds,
  value,
  onPick,
}: {
  kinds: readonly Kind[];
  value: number;
  onPick: (i: number) => void;
}) {
  const { catalog } = useDesk().session;
  return (
    <div className="campaigns" role="radiogroup" aria-label="Campaign">
      {catalog.scenarios.map(
        (s, i) =>
          kinds.includes(s.kind) && (
            <button key={s.key} role="radio" aria-checked={i === value} onClick={() => onPick(i)}>
              <b>{s.name}</b>
              <small>
                {day(s.from)}, about {Math.round((s.stages * catalog.stageSecs) / 60)} minutes
              </small>
              {i === value && <span className="dim">{s.about}</span>}
            </button>
          ),
      )}
    </div>
  );
}

export function NewWar({ start, kind }: { start: Start; kind: Kind }) {
  const { session } = useDesk();
  const [scenario, setScenario] = useState(() => session.catalog.scenarios.findIndex((s) => s.kind === kind));
  const [side, setSide] = useState(0);
  const [clock, setClock] = useState(0);
  const lost = !session.demo && !session.over;
  const { goal, key, name } = session.catalog.scenarios[scenario];
  return (
    <>
      <Campaigns kinds={[kind]} value={scenario} onPick={setScenario} />
      {WAR_PAGES[key] && (
        <p className="dim">
          What really happened: {WAR_PAGES[key]} <Wiki page={WAR_PAGES[key]} /> <Errata of={name} />
        </p>
      )}
      <Choice name="Side" options={WHO} value={side} onPick={setSide} />
      <p className="dim">
        {side === WATCHER
          ? "The computer plays both sides. You see everything, and the camera follows the action."
          : goal[side]}
      </p>
      <Choice name="Clock" options={CLOCKS} value={clock} onPick={setClock} />
      <p className="dim">{CLOCKS[clock].about}</p>
      <button className="big main" onClick={() => start({ side, strict: clock === 1, scenario })}>
        Start
      </button>
      {(lost || readSave()) && <p className="dim">This replaces the campaign you have now.</p>}
    </>
  );
}
