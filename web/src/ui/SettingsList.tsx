import { percent } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Choice, Slider, Switch } from "./kit.tsx";
import { PIECES, SIGNS, type Settings } from "./settings.ts";

const SHOWN = [
  { name: "Models", about: "Miniatures at any distance, and no counters." },
  { name: "Counters", about: "Only counters, as on a staff map." },
  { name: "Both", about: "Counters, with miniatures beside them when you are close." },
];
const DRAWN = [
  { name: "NATO", about: "The boxes that armies and board games use today." },
  { name: "Each its own", about: "What each army's own staff drew in the war. The Keys page explains them." },
  { name: "German", about: "Flags on a pole, as German staffs drew them, for everybody." },
  { name: "British", about: "The flags of the British manual of 1943, for everybody." },
  { name: "Japanese", about: "The circles and stars of the Japanese army, for everybody." },
  { name: "American", about: "The American boxes of 1943, which NATO took over, for everybody." },
  { name: "Soviet", about: "The headquarters flags of the Red Army, for everybody." },
];
const SWITCHES: [keyof Settings, string, string][] = [
  ["voices", "Unit voices", "Your units answer and report by radio in their own language, with subtitles."],
  ["away", "Pause when you look away", "Stops the clock while another window or tab is in front."],
  ["wary", "Pause on bad news", "Stops the clock when a unit breaks, a town falls or a dump is lost."],
  ["advice", "Advice from your staff", "One thing worth knowing now, above the to-do list."],
  [
    "info",
    "Unit details on the map",
    "Cohesion, fuel, ammunition and water above each of your units, and what lies in your dumps.",
  ],
  [
    "classic",
    "Classic RTS keys",
    "A attacks, S halts and D holds. The arrow keys move the map instead of W A S D.",
  ],
  ["edge", "Move the map at the screen's edge", "Put the mouse against a side of the screen."],
  ["weather", "Sand, rain and clouds", "Only the picture. Weather still slows armies and grounds aircraft."],
  ["day", "Day and night", "Only the picture. The light moves on by itself while the war runs."],
  ["shadows", "Shadows", "Turn off for a slower graphics card."],
  ["sharp", "Full resolution", "Turn off for a slower graphics card."],
];

export function SettingsList() {
  const desk = useDesk();
  const { settings } = desk;
  return (
    <div className="settings">
      <div className="pieces">
        <span>Units</span>
        <Choice
          name="Units"
          options={SHOWN}
          value={PIECES.indexOf(settings.pieces)}
          onPick={(i) => desk.choose({ pieces: PIECES[i] })}
        />
        <span>Counter signs</span>
        <Choice
          name="Counter signs"
          options={DRAWN}
          value={SIGNS.indexOf(settings.signs)}
          onPick={(i) => desk.choose({ signs: SIGNS[i] })}
        />
      </div>
      <Slider
        name="Sound"
        value={settings.volume}
        text={percent(settings.volume)}
        onChange={(volume) => desk.choose({ volume })}
      />
      {SWITCHES.map(([key, name, tip]) => (
        <Switch
          key={key}
          name={name}
          tip={tip}
          on={!!settings[key]}
          onChange={(on) => desk.choose({ [key]: on })}
        />
      ))}
      <button className="big" onClick={desk.forget}>
        Teach me the basics again
      </button>
    </div>
  );
}
