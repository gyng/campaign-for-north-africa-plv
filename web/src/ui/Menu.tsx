// The front page, over a war that the computer plays against itself.
import { ArrowLeft } from "lucide-react";
import { type ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import { CHANGES, dayOf, kindsOf } from "../data/changelog.ts";
import { date } from "../data/words.ts";
import { Credits } from "./Credits.tsx";
import { WATCHER, placeOf } from "../sim/session.ts";
import { t } from "../lang/index.ts";
import { type Desk, useDesk } from "./desk.ts";
import { resume, savedWar } from "./resume.ts";
import { Keys } from "./KeysPanel.tsx";
import { Beta } from "./Beta.tsx";
import { About } from "./About.tsx";
import { DuelPage, invited } from "./DuelPage.tsx";
import { Marker } from "./Marker.tsx";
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
/** Where the menu opens. A room goes before a link to a campaign. */
function opening({ duel, offer, session }: Desk): { page: Page; picked: number | null } {
  if (invited() || (duel.on && !duel.playing)) return { page: "duel", picked: null };
  if (!offer) return { page: "home", picked: null };
  const war = session.catalog.scenarios[offer.scenario];
  return { page: war?.kind === "skirmish" ? "skirmish" : "new", picked: war ? offer.scenario : null };
}
export function Menu({ start }: { start: Start }) {
  const desk = useDesk();
  const [first] = useState(() => opening(desk));
  const [page, setPage] = useState(first.page);
  const [picked, setPicked] = useState(first.picked);
  const pick = (scenario: number | null) => {
    // Whoever goes elsewhere has their own settings again.
    desk.offer = null;
    setPicked(scenario);
  };
  const turn = (to: Page) => {
    pick(null);
    setPage(to);
  };
  const back = () => (picked === null ? turn("home") : pick(null));
  useEffect(() => {
    if (page === "home") return;
    const press = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).matches?.("input, textarea");
      if (e.code === "Escape" && !desk.hood && !typing) back();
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
              <ArrowLeft size={18} /> <h2>{title && t(title)}</h2>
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
        <button onClick={() => turn("changes")}>{t("What changed")}</button>
        <button onClick={() => desk.set({ hood: true })}>{t("Under the hood")}</button>
        <button onClick={() => turn("credits")}>{t("Credits")}</button>
        <button onClick={() => turn("about")}>{t("About")}</button>
        <a href={GAMES} target="_blank" rel="noreferrer">
          {t("More games")}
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
  const { demo } = session;
  // A long war is a long save, and this page is drawn again several times a second.
  const save = useMemo(() => (demo ? savedWar(session) : null), [demo, session]);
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
        <span>
          North Afrika
          <Marker />
        </span>
        <small>Pasta la Vista Edition</small>
      </h1>
      {(running || save) && (
        <button className="item" onClick={() => void resume(desk)}>
          {t("Continue")}
          <small>
            {side === WATCHER ? t("Watching") : sides[side]}, {date(stage, 0, scene.from, days)}
          </small>
        </button>
      )}
      {session.over && !demo && (
        <button className="item" onClick={() => desk.set({ menu: false })}>
          {t("Result")}
        </button>
      )}
      <Item to="new">{t("New campaign")}</Item>
      <Item to="skirmish">{t("Skirmish")}</Item>
      <Item to="duel">{t("Two players")}</Item>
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
        {t("Tutorial")}
        <small>{t("4 minutes")}</small>
      </button>
      <Item to="settings">{t("Settings")}</Item>
      <Item to="keys">{t("Keys")}</Item>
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
