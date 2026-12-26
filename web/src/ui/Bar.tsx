// The top of the screen: the date in the middle, everything you can open on the right.
import {
  BookOpen,
  ChartLine,
  CircleHelp,
  Clapperboard,
  CloudRain,
  CloudSun,
  MapPin,
  Medal,
  Menu,
  Newspaper,
  Pause,
  Plane,
  ScrollText,
  Play,
  Ship,
  Snowflake,
  Sun,
  Truck,
  Video,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import { DAYS, SKIES, SKY_ABOUT, clock, date, days, period, seasonal, weatherNow } from "../data/words.ts";
import { isWild } from "../data/wild.ts";
import { frosty } from "../data/look.ts";
import { FULL, PACES } from "../sim/session.ts";
import { type Panel, useDesk } from "./desk.ts";
import { Icon, Tip } from "./kit.tsx";

const SKY_ICONS = [CloudSun, Sun, Wind, CloudRain];
export function When() {
  const desk = useDesk();
  const { session } = desk;
  const { hud } = session;
  const frost = hud.sky === 2 && frosty(session.theatre.look);
  const Sky = frost ? Snowflake : (SKY_ICONS[hud.sky] ?? CloudSun);
  return (
    <Tip
      keys="F4"
      text={
        <>
          The hour is local time.
          <br />
          {days(session.scene.stages - hud.stage - hud.part)} left.
          <br />
          {weatherNow(hud.sky, hud.region)}: {SKY_ABOUT[hud.sky]}
        </>
      }
    >
      <h2 id="when">
        <button aria-expanded={desk.panel === "calendar"} onClick={() => desk.open("calendar")}>
          <span className="day">{date(hud.stage, hud.part, session.scene.from)}</span>
          <time>{clock(session)}</time>
          {hud.sky > 0 && <Sky size={18} aria-label={SKIES[hud.sky]} />}
        </button>
      </h2>
    </Tip>
  );
}

/** How long a day takes, or a season in a war of many years. */
const takes = (stageSecs: number) =>
  `${seasonal() ? "A season" : "One day"} takes about ${Math.max(1, Math.round((stageSecs * (seasonal() ? 90 : 1)) / DAYS))} seconds`;
const paceName = (n: number) => (n === FULL ? "Max" : `${n}×`);

export function Tools() {
  const desk = useDesk();
  const { session } = desk;
  const { paused, speed } = session;
  const { hud, watching } = session;
  const paces = session.link ? PACES.filter((n) => n !== FULL) : PACES;
  const open = (panel: Panel) => () => desk.open(panel);
  return (
    <div id="tools">
      {!session.strict && (
        <>
          <Icon
            name={paused ? "Play" : "Pause"}
            keys="Space"
            on={paused}
            onClick={() => session.setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </Icon>
          <Tip text={`Speed. ${takes(session.catalog.stageSecs)} at 1×.`} keys="− +">
            <button
              className="icon speed"
              aria-label={`Speed ${speed} times`}
              onClick={() => session.setSpeed(paces[(paces.indexOf(speed) + 1) % paces.length])}
            >
              {paceName(speed)}
            </button>
          </Tip>
          <div className="paces" role="radiogroup" aria-label="Speed">
            {paces.map((n) => (
              <Tip
                key={n}
                keys="− +"
                text={
                  n === FULL ? "As fast as this computer can." : `${takes(session.catalog.stageSecs / n)}.`
                }
              >
                <button role="radio" aria-checked={speed === n} onClick={() => session.setSpeed(n)}>
                  {paceName(n)}
                </button>
              </Tip>
            ))}
          </div>
        </>
      )}
      <Icon
        name="Supply"
        auto={!watching && hud.autoDumps > 0}
        about="Dumps, truck routes, and who is out of reach."
        keys="F"
        on={desk.supply}
        mark="supply"
        onClick={() => desk.set({ supply: !desk.supply })}
      >
        <Truck />
      </Icon>
      {session.ships && (
        <Icon
          name="Ships"
          auto={!watching && (session.cargo ? hud.autoMix > 0 && hud.autoShips > 0 : hud.autoFleet > 0)}
          about={session.cargo ? "What they carry, and to which port." : "The warships off the coast."}
          keys="V"
          on={desk.panel === "ships"}
          mark="ships"
          onClick={open("ships")}
        >
          <Ship />
        </Icon>
      )}
      {!session.watching && !isWild(session) && (
        <Icon
          name="Aircraft"
          auto={hud.autoAir > 0}
          about="What each wing does."
          keys="B"
          on={desk.panel === "air"}
          mark="air"
          onClick={open("air")}
        >
          <Plane />
        </Icon>
      )}
      {!session.watching && (
        <Icon
          name="Your general"
          auto={session.mine.length > 0 && session.mine.every((u) => u.delegated)}
          about="What the campaign asks for, and what your staff would do."
          keys="."
          on={desk.panel === "staff"}
          mark="staff"
          onClick={open("staff")}
        >
          <Medal />
        </Icon>
      )}
      {session.watching && (
        <Icon
          name="Camera director"
          about="The camera goes where the war is worth watching. Move the map to take it back."
          keys="0"
          on={desk.directed}
          onClick={() => desk.direct(!desk.directed)}
        >
          <Video />
        </Icon>
      )}
      {session.watching && (
        <Icon
          name="Film angles"
          about="The director films from among the men. Turn it off to see everything from above."
          keys="B"
          on={desk.settings.film}
          onClick={() => desk.choose({ film: !desk.settings.film })}
        >
          <Clapperboard />
        </Icon>
      )}
      {session.watching && (
        <Icon
          name="Story"
          about="What happens and why it matters, at the side."
          keys="."
          on={desk.settings.story}
          onClick={() => desk.choose({ story: !desk.settings.story })}
        >
          <BookOpen />
        </Icon>
      )}
      <Icon
        name="Places"
        about="Fights, towns and sights. A click goes there."
        keys=","
        on={desk.panel === "places"}
        onClick={open("places")}
      >
        <MapPin />
      </Icon>
      <Icon
        name="Newspaper"
        about={`The ${period()} as your side's paper tells it.`}
        keys="F7"
        fresh={desk.unread}
        onClick={() => desk.set({ paper: true })}
      >
        <Newspaper />
      </Icon>
      <Icon
        name="Numbers"
        about="How the war has gone so far."
        keys="N"
        on={desk.panel === "stats"}
        onClick={open("stats")}
      >
        <ChartLine />
      </Icon>
      <Icon
        name="Log"
        about="Everything that has happened."
        keys="E"
        on={desk.panel === "log"}
        onClick={open("log")}
      >
        <ScrollText />
      </Icon>
      <Icon name="Keys" keys="?" on={desk.panel === "keys"} onClick={open("keys")}>
        <CircleHelp />
      </Icon>
      <Icon name={desk.muted ? "Sound on" : "Sound off"} keys="M" onClick={desk.mute}>
        {desk.muted ? <VolumeX /> : <Volume2 />}
      </Icon>
      <Icon name="Menu" keys="Esc" onClick={desk.openMenu}>
        <Menu />
      </Icon>
    </div>
  );
}
