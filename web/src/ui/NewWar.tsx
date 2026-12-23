// The menu page that starts a war against the computer: which campaign, which side, which clock.
import { WAR_PAGES } from "../data/wiki.ts";
import { Errata } from "./Errata.tsx";
import { Wiki } from "./Wiki.tsx";
import { Fragment, useState } from "react";
import { readSave } from "../sim/save.ts";
import type { Catalog } from "../sim/core.ts";
import { WATCHER } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { WorldMap } from "./WorldMap.tsx";
import { Choice } from "./kit.tsx";

export type Start = (o: { side: number; strict: boolean; scenario: number; ruleset?: number }) => void;
type Kind = Catalog["scenarios"][number]["kind"];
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
  only,
  value,
  onPick,
}: {
  kinds: readonly Kind[];
  /** Those of one theatre, when a map shows the others. */
  only?: number;
  value: number;
  onPick: (i: number) => void;
}) {
  const { catalog } = useDesk().session;
  return (
    <div className="campaigns" role="radiogroup" aria-label="Campaign">
      {catalog.theatres.map((theatre, t) => {
        const own = catalog.scenarios.flatMap((s, i) =>
          s.theatre === t && kinds.includes(s.kind) && (only ?? t) === t ? [{ s, i }] : [],
        );
        return (
          own.length > 0 && (
            <Fragment key={theatre.key}>
              {catalog.theatres.length > 1 && <h3>{theatre.name}</h3>}
              {own.map(({ s, i }) => (
                <button key={s.key} role="radio" aria-checked={i === value} onClick={() => onPick(i)}>
                  <b>{s.name}</b>
                  <small>
                    {day(s.from)}, about {Math.round((s.stages * catalog.stageSecs) / 60)} minutes
                  </small>
                  {i === value && <span className="dim">{s.about}</span>}
                </button>
              ))}
            </Fragment>
          )
        );
      })}
    </div>
  );
}

export function NewWar({ start, kind }: { start: Start; kind: Kind }) {
  const { session } = useDesk();
  const [scenario, setScenario] = useState(() => session.catalog.scenarios.findIndex((s) => s.kind === kind));
  const [side, setSide] = useState(0);
  const [clock, setClock] = useState(0);
  const [ruleset, setRuleset] = useState(0);
  const lost = !session.demo && !session.over;
  const { scenarios, theatres, rulesets } = session.catalog;
  const { goal, key, name, theatre } = scenarios[scenario];
  const { sides, source } = theatres[theatre];
  const shown = theatres.flatMap((_, t) =>
    scenarios.some((s) => s.theatre === t && s.kind === kind) ? [t] : [],
  );
  return (
    <>
      {shown.length > 1 && (
        <WorldMap
          catalog={session.catalog}
          shown={shown}
          value={theatre}
          onPick={(t) => setScenario(scenarios.findIndex((s) => s.theatre === t && s.kind === kind))}
        />
      )}
      <Campaigns
        kinds={[kind]}
        only={shown.length > 1 ? theatre : undefined}
        value={scenario}
        onPick={setScenario}
      />
      {WAR_PAGES[key] && (
        <p className="dim">
          What really happened: {WAR_PAGES[key]} <Wiki page={WAR_PAGES[key]} /> <Errata of={name} />
        </p>
      )}
      <Choice
        name="Side"
        options={[...sides, "Watch"].map((name) => ({ name }))}
        value={side}
        onPick={setSide}
      />
      <p className="dim">
        {side === WATCHER
          ? "The computer plays both sides. You see everything, and the camera follows the action."
          : goal[side]}
      </p>
      <Choice name="Clock" options={CLOCKS} value={clock} onPick={setClock} />
      <p className="dim">{CLOCKS[clock].about}</p>
      <Choice name="Rules" options={rulesets} value={ruleset} onPick={setRuleset} />
      <p className="dim">{rulesets[ruleset].about}</p>
      <button className="big main" onClick={() => start({ side, strict: clock === 1, scenario, ruleset })}>
        Start
      </button>
      <p className="dim">{source}.</p>
      {(lost || readSave()) && <p className="dim">This replaces the campaign you have now.</p>}
    </>
  );
}
