import type { ReactNode } from "react";
import { percent } from "../data/words.ts";
import { LANGUAGES, t } from "../lang/index.ts";
import { useDesk } from "./desk.ts";
import { Choice, Slider, Switch, Tip } from "./kit.tsx";
import { PIECES, SIGNS, type Settings, type Signs, TREES } from "./settings.ts";
import { icon } from "./sign.ts";

const SHOWN = [
  { name: "Models", about: "Miniatures at any distance, and no counters." },
  { name: "Counters", about: "Only counters, as on a staff map." },
  { name: "Both", about: "Counters, with miniatures beside them when you are close." },
];
const WOODS = [
  { name: "Automatic", about: "Goes by the name of your graphics card." },
  { name: "All", about: "Every tree." },
  {
    name: "Fewer",
    about: "Two trees in three, which get simpler sooner. For a laptop without a graphics card.",
  },
  { name: "Few", about: "One tree in three, a little bigger. For the slowest machines." },
];
const DRAWN: Record<Signs, { name: string; about: string }> = {
  nato: { name: "NATO", about: "The boxes that armies and board games use today." },
  period: {
    name: "Each its own",
    about: "What each army's own staff drew in the war. The Keys page explains them.",
  },
  german: { name: "German", about: "Flags on a pole, as German staffs drew them, for everybody." },
  british: { name: "British", about: "The flags of the British manual of 1943, for everybody." },
  japanese: { name: "Japanese", about: "The circles and stars of the Japanese army, for everybody." },
  american: {
    name: "American",
    about: "The American boxes of 1943, which NATO took over, for everybody.",
  },
  soviet: { name: "Soviet", about: "The headquarters flags of the Red Army, for everybody." },
};
/** The settings that are on or off. */
type Flip = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
type Row = readonly [key: Flip, name: string, about: string];
const MAP: Row[] = [
  [
    "info",
    "Unit details",
    "Cohesion, fuel, ammunition and water above each of your units, and what lies in your dumps.",
  ],
  ["weather", "Sand, rain and clouds", "Only the picture. Weather still slows armies and grounds aircraft."],
  ["day", "Day and night", "Only the picture. The light moves on by itself while the war runs."],
];
const HELP: Row[] = [
  ["advice", "Advice from your staff", "One thing worth knowing now, above the to-do list."],
  ["away", "Pause when you look away", "Stops the clock while another window or tab is in front."],
  ["wary", "Pause on bad news", "Stops the clock when a unit breaks, a town falls or a dump is lost."],
];
const HANDS: Row[] = [
  [
    "classic",
    "Classic RTS keys",
    "A attacks, S halts and D holds. The arrow keys move the map instead of W A S D.",
  ],
  [
    "pointers",
    "Drawn pointers",
    "The pointer shows what a click would do. Turn off for your system's own, at the size you set there.",
  ],
  ["edge", "Scroll at the screen's edge", "Put the mouse against a side of the screen to move the map."],
];
const GRAPHICS: Row[] = [
  ["shadows", "Shadows", "Turn off for a slower graphics card."],
  ["sharp", "Full resolution", "Turn off for a slower graphics card."],
];

function Part({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section>
      <h3>{t(name)}</h3>
      {children}
    </section>
  );
}

/** Each kind of sign, with a tank division drawn in it. */
function SignPicker() {
  const desk = useDesk();
  const { signs } = desk.settings;
  const nations = desk.session.theatre.nations;
  return (
    <div className="sign-picker" role="radiogroup" aria-label="Signs on the counters">
      {SIGNS.map((kind) => (
        <Tip key={kind} text={DRAWN[kind].about}>
          <button role="radio" aria-checked={kind === signs} onClick={() => desk.choose({ signs: kind })}>
            <span>
              {/* Two armies side by side show best what "its own" means. */}
              {(kind === "period" ? nations : nations.slice(0, 1)).map((nation) => (
                // Our own drawing, with nothing in it that anybody typed.
                <span
                  key={nation}
                  dangerouslySetInnerHTML={{
                    __html: icon({ signs: kind, nation, symbol: "armour", size: "XX" }),
                  }}
                />
              ))}
            </span>
            {DRAWN[kind].name}
          </button>
        </Tip>
      ))}
    </div>
  );
}

export function SettingsList() {
  const desk = useDesk();
  const { settings } = desk;
  const flips = (rows: Row[]) =>
    rows.map(([key, name, about]) => (
      <Switch
        key={key}
        name={name}
        tip={about}
        on={settings[key]}
        onChange={(on) => desk.choose({ [key]: on })}
      />
    ));
  return (
    <div className="settings">
      <Part name="Language">
        <Choice
          name="Language"
          options={LANGUAGES}
          value={LANGUAGES.findIndex((l) => l.key === settings.language)}
          onPick={(i) => desk.choose({ language: LANGUAGES[i].key })}
        />
        {settings.language !== "en" && (
          <p className="dim">Only a start: what has no translation yet is in English.</p>
        )}
      </Part>
      <Part name="Units">
        <Choice
          name="Units on the map"
          options={SHOWN}
          value={PIECES.indexOf(settings.pieces)}
          onPick={(i) => desk.choose({ pieces: PIECES[i] })}
        />
        {settings.pieces !== "models" && <SignPicker />}
      </Part>
      <Part name="Map">{flips(MAP)}</Part>
      <Part name="Sound">
        <Slider
          name="Volume"
          value={settings.volume}
          text={percent(settings.volume)}
          onChange={(volume) => desk.choose({ volume })}
        />
        {flips([["voices", "Unit voices", "Your units answer in their own language, with subtitles."]])}
      </Part>
      <Part name="Help">
        {flips(HELP)}
        <button className="link" onClick={desk.forget}>
          {t("Teach me the basics again")}
        </button>
      </Part>
      <Part name="Controls">{flips(HANDS)}</Part>
      <Part name="Graphics">
        <p>{t("Trees")}</p>
        <Choice
          name="Trees"
          options={WOODS}
          value={TREES.indexOf(settings.trees)}
          onPick={(i) => desk.choose({ trees: TREES[i] })}
        />
        {flips(GRAPHICS)}
      </Part>
    </div>
  );
}
