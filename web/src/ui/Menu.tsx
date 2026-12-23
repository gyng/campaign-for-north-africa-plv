// The front page, over a war that the computer plays against itself.
import { ArrowLeft } from "lucide-react";
import { type ReactNode, createContext, useContext, useEffect, useState } from "react";
import { CHANGES, dayOf, kindsOf } from "../data/changelog.ts";
import { date } from "../data/words.ts";
import { Credits } from "./Credits.tsx";
import { WATCHER, placeOf } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { resume, savedWar } from "./resume.ts";
import { Keys } from "./KeysPanel.tsx";
import { Beta } from "./Beta.tsx";
import { About } from "./About.tsx";
import { DuelPage, invited } from "./DuelPage.tsx";
import { NewWar, type Start } from "./NewWar.tsx";
import { GAMES } from "../data/links.ts";
import { SettingsList } from "./SettingsList.tsx";

type Page = "home" | "new" | "skirmish" | "duel" | "about" | "settings" | "keys" | "changes" | "credits";
const TITLES = {
  new: "New campaign",
  skirmish: "Skirmish",
  duel: "Two players",
  about: "About",
  settings: "Settings",
  keys: "Keys",
  changes: "Changes",
  credits: "Credits",
};
export function Menu({ start }: { start: Start }) {
  const desk = useDesk();
  const [page, setPage] = useState<Page>(invited() || desk.duel.on ? "duel" : "home");
  const [picked, pick] = useState<number | null>(null);
  const turn = (to: Page) => {
    pick(null);
    setPage(to);
  };
  const back = () => (picked === null ? turn("home") : pick(null));
  useEffect(() => {
    if (page === "home") return;
    const press = (e: KeyboardEvent) => {
      if (e.code === "Escape" && !desk.hood) back();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  });
  const steps = { picked, pick };
  // A guest comes into the room without having picked a war.
  const war = page === "duel" && desk.duel.setup && desk.duel.on ? desk.duel.setup.scenario : picked;
  const title = war === null ? page !== "home" && TITLES[page] : desk.session.catalog.scenarios[war].name;
  return (
    <div className="veil">
      <div className="menu">
        {page === "home" ? (
          <Turn value={turn}>
            <Home start={start} />
          </Turn>
        ) : (
          <>
            <button className="back" onClick={back}>
              <ArrowLeft size={18} /> <h2>{title}</h2>
            </button>
            {page === "new" && <NewWar start={start} kind="campaign" {...steps} />}
            {page === "skirmish" && <NewWar start={start} kind="skirmish" {...steps} />}
            {page === "duel" && <DuelPage {...steps} />}
            {page === "about" && <About />}
            {page === "settings" && <SettingsList />}
            {page === "keys" && <Keys />}
            {page === "changes" && <Changes />}
            {page === "credits" && <Credits />}
          </>
        )}
      </div>
      <Beta>
        <button onClick={() => turn("changes")}>What changed</button>
        <button onClick={() => desk.set({ hood: true })}>Under the hood</button>
        <button onClick={() => turn("credits")}>Credits</button>
        <button onClick={() => turn("about")}>About</button>
        <a href={GAMES} target="_blank" rel="noreferrer">
          More games
        </a>
      </Beta>
    </div>
  );
}

const Turn = createContext<(page: Page) => void>(() => {});
function Item({ to, children }: { to: Page; children: ReactNode }) {
  const turn = useContext(Turn);
  return (
    <button className="item" onClick={() => turn(to)}>
      {children}
    </button>
  );
}

function Home({ start }: { start: Start }) {
  const desk = useDesk();
  const { session } = desk;
  const save = session.demo ? savedWar(session) : null;
  const running = !session.demo && !session.over;
  const { tickHz, stageSecs } = session.catalog;
  const side = save?.side ?? session.side;
  const { scenarios, theatres } = session.catalog;
  const scene = save ? scenarios[placeOf(save, session.catalog)] : session.scene;
  const { sides, days } = theatres[scene.theatre];
  const stage = save ? save.tick / tickHz / stageSecs : session.hud.stage + session.hud.part;
  return (
    <>
      <p className="boast">
        A super-detailed, intensive simulation
        <br />
        specially designed for maximum pasta realism
      </p>
      <h1 className="title">
        <span>The Campaign for </span>
        <span>North Afrika</span>
        <small>Pasta la Vista Edition</small>
      </h1>
      {(running || save) && (
        <button className="item" onClick={() => void resume(desk)}>
          Continue
          <small>
            {side === WATCHER ? "Watching" : sides[side]}, {date(stage, 0, scene.from, days)}
          </small>
        </button>
      )}
      <Item to="new">New campaign</Item>
      <Item to="skirmish">Skirmish</Item>
      <Item to="duel">Two players</Item>
      <button
        className="item"
        onClick={() =>
          start({
            side: 0,
            strict: false,
            scenario: session.catalog.scenarios.findIndex((s) => s.kind === "lesson"),
          })
        }
      >
        Tutorial
        <small>4 minutes</small>
      </button>
      <Item to="settings">Settings</Item>
      <Item to="keys">Keys</Item>
    </>
  );
}

function Changes() {
  return CHANGES.map((c) => (
    <section key={c.version}>
      <h3>
        {c.title}{" "}
        <span className="dim">
          {c.version}, {dayOf(c)}
        </span>
      </h3>
      {c.summary && <p>{c.summary}</p>}
      {kindsOf(c).map(({ kind, lines }) => (
        <div key={kind}>
          <h4>{kind}</h4>
          <ul>
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  ));
}
