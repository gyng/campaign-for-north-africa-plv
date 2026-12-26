import { Tooltip } from "radix-ui";
import { hint } from "../data/touch.ts";
import { Advisor } from "./Advisor.tsx";
import { AirPanel } from "./AirPanel.tsx";
import { Tools, When } from "./Bar.tsx";
import { CalendarPanel } from "./CalendarPanel.tsx";
import { Delegate } from "./Delegate.tsx";
import { useDesk } from "./desk.ts";
import { Dev } from "./dev/Dev.tsx";
import { DumpCard } from "./DumpCard.tsx";
import { Banner } from "./Banner.tsx";
import { Beta } from "./Beta.tsx";
import { Chat } from "./Chat.tsx";
import { Lesson } from "./Lesson.tsx";
import { Line } from "./Line.tsx";
import type { Start } from "./NewWar.tsx";
import { Box, Forecast, Toast } from "./Forecast.tsx";
import { Hood } from "./hood/Hood.tsx";
import { KeysPanel } from "./KeysPanel.tsx";
import { Hearts } from "./Hearts.tsx";
import { Wheat } from "./Wheat.tsx";
import { LogPanel } from "./LogPanel.tsx";
import { LookCard } from "./LookCard.tsx";
import { Ending } from "./Ending.tsx";
import { Menu } from "./Menu.tsx";
import { Layers } from "./Layers.tsx";
import { Meter } from "./Meter.tsx";
import { MiniMap } from "./MiniMap.tsx";
import { News } from "./News.tsx";
import { Paper } from "./Paper.tsx";
import { PhotoMode } from "./PhotoMode.tsx";
import { PlacesPanel } from "./PlacesPanel.tsx";
import { ShipsPanel } from "./ShipsPanel.tsx";
import { StaffPanel } from "./StaffPanel.tsx";
import { StatsPanel } from "./StatsPanel.tsx";
import { StoryList } from "./StoryList.tsx";
import { Strip } from "./Strip.tsx";
import { Subtitle } from "./Subtitle.tsx";
import { Todo } from "./Todo.tsx";
import { UnitCard } from "./UnitCard.tsx";

const PANELS = {
  air: AirPanel,
  ships: ShipsPanel,
  staff: StaffPanel,
  places: PlacesPanel,
  stats: StatsPanel,
  keys: KeysPanel,
  log: LogPanel,
  calendar: CalendarPanel,
};

/** One thing at a time on the right: an open panel, a dump, or the unit picked. */
function Right() {
  const desk = useDesk();
  const Panel = desk.panel && PANELS[desk.panel];
  if (!Panel && desk.look) return <LookCard />;
  // The supply view has no panel of its own, only its switch.
  if (!Panel && desk.supply && desk.dump === null && !desk.picked.length && !desk.session.watching)
    return (
      <section className="card">
        <Delegate />
        <h2>Supply</h2>
        <p className="dim">{hint("Click a dump to see what it holds.")}</p>
      </section>
    );
  return Panel ? <Panel /> : desk.dump === null ? <UnitCard /> : <DumpCard />;
}

export function App({ start, demo }: { start: Start; demo: () => void }) {
  const desk = useDesk();
  const page = desk.menu ? (
    <Menu start={start} />
  ) : desk.session.over ? (
    <Ending key={desk.wars} start={start} leave={demo} />
  ) : desk.photo ? (
    <PhotoMode />
  ) : desk.bare ? (
    <Layers />
  ) : (
    <>
      {desk.session.lesson && <Lesson key={`l${desk.wars}`} start={start} />}
      {!desk.session.watching && !desk.session.lesson && (
        <div id="left">
          {desk.settings.advice && <Advisor key={`a${desk.wars}`} />}
          <Todo key={desk.wars} />
        </div>
      )}
      <When />
      <Wheat />
      <Hearts />
      <Banner />
      <Line />
      {desk.session.watching && desk.settings.story ? <StoryList /> : <News />}
      <Tools />
      <Right />
      <Strip />
      <Layers />
      <MiniMap />
      <Subtitle />
      <Toast />
      <Box />
      <Forecast />
    </>
  );
  // Gears stand still while the clock does.
  document.body.classList.toggle("still", desk.session.paused);
  document.body.classList.toggle("duel", desk.duel.on);
  document.body.classList.toggle("replaying", !!desk.reel);
  document.body.classList.toggle("bare", desk.bare && !desk.menu);
  const camera = desk.photo && !desk.menu;
  document.body.classList.toggle("photo", camera);
  document.body.classList.toggle("low", desk.low && !desk.menu);
  document.body.dataset.film = camera ? desk.film : "";
  return (
    <Tooltip.Provider delayDuration={350}>
      {page}
      {!(desk.menu && !desk.duel.on) && <Chat />}
      {!desk.menu && !desk.bare && !camera && <Beta />}
      {desk.settings.meter && <Meter />}
      {desk.hood && <Hood />}
      {desk.dev && <Dev start={start} />}
      {desk.paper && <Paper />}
    </Tooltip.Provider>
  );
}
