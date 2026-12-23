// The menu page that starts a war against the computer: which campaign, and which side. The clock and the rules are
// behind one line, because most players never change them.
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { WAR_PAGES } from "../data/wiki.ts";
import type { Catalog } from "../sim/core.ts";
import { readSave } from "../sim/save.ts";
import { WATCHER } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Errata } from "./Errata.tsx";
import { Choice, Tip } from "./kit.tsx";
import { Wiki } from "./Wiki.tsx";
import { WorldMap } from "./WorldMap.tsx";

export type Start = (o: { side: number; strict: boolean; scenario: number; ruleset?: number }) => void;
type Kind = Catalog["scenarios"][number]["kind"];
const CLOCKS = [
  { name: "Pausable", about: "Stop the clock to think and give orders." },
  { name: "Full real time", about: "No pause, and one speed." },
] as const;

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/** How long a war takes at normal speed. */
const length = (minutes: number) =>
  minutes < 120 ? `${Math.round(minutes)} min` : `${Math.round(minutes / 30) / 2} hours`;

/** The first step: every campaign by country, and a map of the world that shows where each one is. */
export function Campaigns({ kinds, onPick }: { kinds: readonly Kind[]; onPick: (scenario: number) => void }) {
  const { catalog } = useDesk().session;
  /** The country in hand, on the map and in the list. */
  const [here, setHere] = useState<number | null>(null);
  const countries = catalog.theatres
    .map(({ name }, t) => ({
      name,
      t,
      wars: catalog.scenarios.flatMap((s, i) =>
        s.theatre === t && kinds.includes(s.kind) ? [{ s, i }] : [],
      ),
    }))
    .filter((c) => c.wars.length);
  const many = countries.length > 1;
  return (
    <div className="campaigns">
      {many && (
        <WorldMap
          catalog={catalog}
          shown={countries.map((c) => c.t)}
          value={here}
          onHover={setHere}
          onPick={(t) => {
            setHere(t);
            const wars = countries.find((c) => c.t === t)?.wars ?? [];
            if (wars.length === 1) onPick(wars[0].i);
          }}
        />
      )}
      {countries.map(({ name, t, wars }) => (
        <section
          key={name}
          className={here === t ? "here" : ""}
          onPointerEnter={() => setHere(t)}
          onFocus={() => setHere(t)}
        >
          {many && <h3>{name}</h3>}
          {wars.map(({ s, i }) => (
            <button key={s.key} onClick={() => onPick(i)}>
              {s.name}
              <small>
                {day(s.from)}, {length((s.stages * catalog.stageSecs) / 60)}
              </small>
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}

/** What the second step says about the campaign that was picked. */
export function Briefing({ scenario }: { scenario: number }) {
  const { scenarios, theatres } = useDesk().session.catalog;
  const { key, name, about, from, to, theatre } = scenarios[scenario];
  return (
    <p>
      {about}
      {"\u00a0"}
      <Wiki page={WAR_PAGES[key]} /> <Errata of={name} />
      <Tip text={theatres[theatre].source}>
        <small>
          {theatres[theatre].name}, {day(from)} to {day(to)}
        </small>
      </Tip>
    </p>
  );
}

/** Whose side to take: a flag, a name, and below them what that side has to do. */
export function Sides({
  scenario,
  watch = false,
  value,
  onPick,
}: {
  scenario: number;
  watch?: boolean;
  value: number;
  onPick: (side: number) => void;
}) {
  const { scenarios, theatres } = useDesk().session.catalog;
  const { goal, theatre } = scenarios[scenario];
  const { sides, flags } = theatres[theatre];
  return (
    <div className="sides">
      <div role="radiogroup" aria-label="Side">
        {sides.map((name, i) => (
          <button key={name} role="radio" aria-checked={value === i} onClick={() => onPick(i)}>
            <img src={`./flags/${flags[i]}.webp`} alt="" />
            {name}
          </button>
        ))}
        {watch && (
          <button role="radio" aria-checked={value === WATCHER} onClick={() => onPick(WATCHER)}>
            Watch
          </button>
        )}
      </div>
      <p>
        {value === WATCHER
          ? "The computer plays both sides, and the camera follows the action."
          : goal[value]}
        .
      </p>
    </div>
  );
}

/** The clock and the rules, as one line that opens. What was chosen last stays. */
export function Terms() {
  const desk = useDesk();
  const { clock, ruleset } = desk.settings;
  const { rulesets } = desk.session.catalog;
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button className="terms" onClick={() => setOpen(true)}>
        <SlidersHorizontal size={14} />
        {CLOCKS[clock].name}, {rulesets[ruleset].name.toLowerCase()} rules
      </button>
    );
  return (
    <div className="terms">
      <Choice name="Clock" options={CLOCKS} value={clock} onPick={(i) => desk.choose({ clock: i ? 1 : 0 })} />
      <p>{CLOCKS[clock].about}</p>
      <Choice
        name="Rules"
        options={rulesets}
        value={ruleset}
        onPick={(ruleset) => desk.choose({ ruleset })}
      />
      <p>{rulesets[ruleset].about}</p>
    </div>
  );
}

/** The menu keeps what was picked, so that its way back leads to the list first. */
export type Steps = { picked: number | null; pick: (scenario: number) => void };

export function NewWar({ start, kind, picked, pick }: Steps & { start: Start; kind: Kind }) {
  const { session, settings } = useDesk();
  const [side, setSide] = useState(0);
  if (picked === null) return <Campaigns kinds={[kind]} onPick={pick} />;
  const lost = !session.demo && !session.over;
  const war = { side, strict: settings.clock === 1, scenario: picked, ruleset: settings.ruleset };
  return (
    <>
      <Briefing scenario={picked} />
      <Sides scenario={picked} watch value={side} onPick={setSide} />
      <Terms />
      <button className="big main" onClick={() => start(war)}>
        Start
      </button>
      {(lost || readSave()) && <p className="dim">This replaces the campaign you have now.</p>}
    </>
  );
}
