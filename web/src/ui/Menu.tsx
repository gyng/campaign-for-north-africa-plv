// The front page, over a war that the computer plays against itself.
import { ArrowLeft } from "lucide-react";
import { type ReactNode, useState } from "react";
import { CHANGES, dayOf, kindsOf } from "../data/changelog.ts";
import { SIDES, date, ending, percent } from "../data/words.ts";
import type { Kept } from "../data/log.ts";
import { Credits } from "./Credits.tsx";
import { readLog, readSave } from "../sim/save.ts";
import { WATCHER } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Keys } from "./KeysPanel.tsx";
import { About, Out } from "./About.tsx";
import { DuelPage, invited } from "./DuelPage.tsx";
import { NewWar, type Start } from "./NewWar.tsx";
import { GAMES } from "../data/links.ts";
import { SettingsList } from "./SettingsList.tsx";
import { Busy, Stats } from "./StatsPanel.tsx";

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
  const [page, turn] = useState<Page>(invited() ? "duel" : "home");
  return (
    <div className="veil">
      <div className="menu">
        {page === "home" ? (
          <Home turn={turn} start={start} />
        ) : (
          <>
            <button className="back" onClick={() => turn("home")}>
              <ArrowLeft size={18} /> <h2>{TITLES[page]}</h2>
            </button>
            {page === "new" && <NewWar start={start} kind="campaign" />}
            {page === "skirmish" && <NewWar start={start} kind="skirmish" />}
            {page === "duel" && <DuelPage />}
            {page === "about" && <About />}
            {page === "settings" && <SettingsList />}
            {page === "keys" && <Keys />}
            {page === "changes" && <Changes />}
            {page === "credits" && <Credits />}
          </>
        )}
      </div>
    </div>
  );
}

function Home({ turn, start }: { turn: (page: Page) => void; start: Start }) {
  const desk = useDesk();
  const { session } = desk;
  const save = session.demo ? readSave() : null;
  const running = !session.demo && !session.over;
  const { tickHz, stageSecs } = session.catalog;
  const resume = () => {
    if (save) {
      session.load(save);
      desk.clear();
      desk.log.restore(session, readLog<Kept>());
    }
    desk.set({ menu: false });
    const unit = session.mine[0];
    if (save && unit) desk.goTo(unit.x, unit.z, 34);
    if (!session.link) session.setPaused(false);
  };
  const side = save?.side ?? session.side;
  const when = save
    ? date(save.tick / tickHz / stageSecs, 0, session.catalog.scenarios[save.scenario ?? 0].from)
    : date(session.hud.stage, session.hud.part, session.scene.from);
  const Item = ({ to, children }: { to: Page; children: ReactNode }) => (
    <button className="item" onClick={() => turn(to)}>
      {children}
    </button>
  );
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
        <button className="item" onClick={resume}>
          Continue
          <small>
            {side === WATCHER ? "Watching" : SIDES[side]}, {when}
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
      <p className="version">
        <button className="link" onClick={() => turn("changes")}>
          What changed
        </button>{" "}
        <button className="link" onClick={() => desk.set({ hood: true })}>
          Under the hood
        </button>{" "}
        <button className="link" onClick={() => turn("credits")}>
          Credits
        </button>{" "}
        <button className="link" onClick={() => turn("about")}>
          About
        </button>{" "}
        <Out to={GAMES}>More games</Out>
      </p>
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

export function Ending({ again }: { again: () => void }) {
  const { session } = useDesk();
  const { hud } = session;
  const end = ending(session);
  const won = session.watching || hud.over > 0 === (session.side === 0);
  const left = session.mine.reduce((sum, u) => sum + u.strength, 0) / Math.max(session.mine.length, 1);
  return (
    <div className="veil end">
      <div className="menu">
        <h1>{end.title}</h1>
        <p className={won ? "good" : "bad"}>{end.about}</p>
        <p className="dim">
          {session.mine.length} {session.watching ? "" : "of your "}units left, at {percent(left)} strength
        </p>
        <Stats />
        <Busy />
        <button className="big main" onClick={again}>
          Back to the menu
        </button>
      </div>
    </div>
  );
}
