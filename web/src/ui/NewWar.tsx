// The menu page that starts a war against the computer: which campaign, and which side. The clock and the rules are
// behind one line, because most players never change them.
import { SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { WAR_PAGES } from "../data/wiki.ts";
import type { Catalog } from "../sim/core.ts";
import { type Skill, type Temper, WATCHER } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Errata } from "./Errata.tsx";
import { Choice, Switch, Steady } from "./kit.tsx";
import { linkTo } from "./link.ts";
import { savedWar } from "./resume.ts";
import { Share } from "./Share.tsx";
import { Wiki } from "./Wiki.tsx";
import { WorldMap } from "./WorldMap.tsx";

export type Start = (o: {
  side: number;
  strict: boolean;
  scenario: number;
  ruleset?: number;
  seed?: number;
  /** The computer's general. Without these it is the one in the settings. */
  skill?: Skill;
  temper?: Temper | "any";
}) => void;
type Kind = Catalog["scenarios"][number]["kind"];
export const CLOCKS = [
  { name: "Pausable", about: "Stop the clock to think and give orders." },
  { name: "Full real time", about: "No pause, and one speed." },
] as const;

/** The computer's rank, with its badge in a box of 40 by 32: stripes, a crown, or a star in laurels. */
export const LEVELS = [
  {
    skill: "easy",
    name: "Corporal",
    level: "Easy",
    about: "Sends its units in one by one, and forgets to guard its towns.",
    badge: <path className="cut" d="M9 17l11-8 11 8M9 25l11-8 11 8" />,
  },
  {
    skill: "normal",
    name: "Major",
    level: "Normal",
    about: "Weighs its odds, attacks with several units, and guards what matters.",
    badge: (
      <>
        <path d="M8 22L5 10l7.5 5L20 5l7.5 10L35 10l-3 12zM8.5 24h23v4h-23z" />
        <circle cx="5" cy="8.5" r="2" />
        <circle cx="20" cy="4" r="2.2" />
        <circle cx="35" cy="8.5" r="2" />
      </>
    ),
  },
  {
    skill: "hard",
    name: "General",
    level: "Hard",
    about: "Sticks to its orders until they have had time to work. It wins more often for it.",
    badge: (
      <>
        <path d="M20 5.5l2.7 6.2 6.7.6-5.100 4.400 1.5 6.600-5.800-3.5-5.800 3.5 1.5-6.600-5.100-4.400 6.7-.6z" />
        <path className="twig" d="M17 29C8 27 3.5 19 6 8M23 29c9-2 13.5-10 11-21" />
        <path d="M5.5 12l-3.5-3 .5 5zM5.600 18l-4.300-1.5 2 4.5zM8.5 23.5l-4.600.2 3.5 3.300zM34.5 12l3.5-3-.5 5zM34.400 18l4.300-1.5-2 4.5zM31.5 23.5l4.600.2-3.5 3.300z" />
      </>
    ),
  },
] as const;
export const SORTS = [
  { temper: "any", name: "Any", about: "You find out in the field." },
  { temper: "steady", name: "Steady", about: "Attacks when the odds are good." },
  { temper: "bold", name: "Bold", about: "Attacks early and leaves little behind." },
  { temper: "careful", name: "Careful", about: "Guards its towns and attacks only when it is sure." },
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
  const { key, name, about, from, to, theatre, origin } = scenarios[scenario];
  return (
    <p>
      {about}
      {"\u00a0"}
      <Wiki page={WAR_PAGES[key]} /> <Errata of={name} />
      <small>
        {theatres[theatre].name}, {day(from)} to {day(to)}. {origin || theatres[theatre].source}.
      </small>
    </p>
  );
}

const WATCH = "The computer plays both sides, and the camera follows the story.";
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
  const told = goal.map((g) => `${g}.`);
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
      <Steady texts={watch ? [...told, WATCH] : told} now={value} />
    </div>
  );
}

/** The clock and the rules, as one line that opens. What was chosen last stays. */
export function Terms({ rival = false }: { rival?: boolean }) {
  const desk = useDesk();
  const { clock, ruleset, temper } = desk.terms;
  const sort = SORTS.findIndex((s) => s.temper === temper);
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
      {rival && (
        <>
          <Choice
            name="Enemy general"
            options={SORTS}
            value={sort}
            onPick={(i) => desk.agree({ temper: SORTS[i].temper })}
          />
          <Steady texts={SORTS.map((s) => s.about)} now={sort} />
        </>
      )}
      <Choice name="Clock" options={CLOCKS} value={clock} onPick={(i) => desk.agree({ clock: i ? 1 : 0 })} />
      <Steady texts={CLOCKS.map((c) => c.about)} now={clock} />
      <Choice name="Rules" options={rulesets} value={ruleset} onPick={(ruleset) => desk.agree({ ruleset })} />
      <Steady texts={rulesets.map((r) => r.about)} now={ruleset} />
    </div>
  );
}

/** How good the computer is. */
function Level() {
  const desk = useDesk();
  const { skill } = desk.terms;
  return (
    <div className="terms ranks">
      <div role="radiogroup" aria-label="Difficulty">
        {LEVELS.map((l) => (
          <button
            key={l.skill}
            role="radio"
            aria-checked={skill === l.skill}
            onClick={() => desk.agree({ skill: l.skill })}
          >
            <svg viewBox="0 0 40 32" aria-hidden="true">
              {l.badge}
            </svg>
            {l.name}
            <small>{l.level}</small>
          </button>
        ))}
      </div>
      <Steady texts={LEVELS.map((l) => l.about)} now={LEVELS.findIndex((l) => l.skill === skill)} />
    </div>
  );
}

/** The menu keeps what was picked, so that its way back leads to the list first. */
export type Steps = { picked: number | null; pick: (scenario: number) => void };

export function NewWar({ start, kind, picked, pick }: Steps & { start: Start; kind: Kind }) {
  const { session, terms, offer } = useDesk();
  const [side, setSide] = useState(offer?.side ?? 0);
  const [same, setSame] = useState(offer?.seed !== undefined);
  const [number] = useState(offer?.seed ?? Math.floor(Math.random() * 1e9));
  const { demo } = session;
  const saved = useMemo(() => demo && !!savedWar(session), [demo, session]);
  if (picked === null) return <Campaigns kinds={[kind]} onPick={pick} />;
  const lost = !session.demo && !session.over;
  const seed = same ? number : undefined;
  const { clock, ...others } = terms;
  const war = { side, strict: clock === 1, scenario: picked, seed, ...others };
  const { catalog } = session;
  return (
    <>
      <Briefing scenario={picked} />
      <Sides scenario={picked} watch value={side} onPick={setSide} />
      <Level />
      <Terms rival />
      <button className="big main" onClick={() => start(war)}>
        Start
      </button>
      <div className="share">
        <Share
          title={catalog.scenarios[picked].name}
          link={linkTo({ scenario: picked, side, terms, seed }, catalog, location.href)}
        />
        <Switch
          name="Same war for everybody"
          tip="Puts the seed in the link. The same seed and the same orders give the same war."
          on={same}
          onChange={setSame}
        />
      </div>
      {(lost || saved) && <p className="dim">This replaces the campaign you have now.</p>}
    </>
  );
}
