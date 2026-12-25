// Takes photographs of the war, without the counters, names and panels.
import { Camera, Download, Newspaper, X } from "lucide-react";
import { useState } from "react";
import { FILMS, type Film } from "./album.ts";
import { useDesk } from "./desk.ts";
import { period } from "../data/words.ts";
import { Choice, Icon, Slider } from "./kit.tsx";

const NAMES = Object.keys(FILMS) as Film[];

export function PhotoMode() {
  const desk = useDesk();
  const { view, album } = desk;
  const [flash, setFlash] = useState(0);
  const mine = album.prints.filter((p) => p.own).slice(-6);
  const shoot = () => {
    setFlash(flash + 1);
    desk.sound("shutter");
    void desk.shoot();
  };
  return (
    <>
      {flash > 0 && <div key={flash} className="shutter" />}
      <section id="photo" aria-label="Camera">
        {mine.length > 0 && (
          <ul>
            {mine.map((p) => (
              <li key={p.id}>
                <a
                  href={p.url}
                  download={`pasta-la-vista-${p.where.toLowerCase().replaceAll(" ", "-")}-${p.id}.png`}
                >
                  <img src={p.url} alt={`Near ${p.where}`} />
                  <Download size={14} aria-label="Save" />
                </a>
              </li>
            ))}
          </ul>
        )}
        <div>
          <Slider
            name="Turn"
            value={view.turn}
            text={`${Math.round((view.turn - 0.5) * 360)}°`}
            onChange={(v) => desk.look3d({ turn: v })}
          />
          <Slider
            name="Height"
            value={view.lift}
            text={view.lift < 0.25 ? "Low" : view.lift < 0.7 ? "Middle" : "High"}
            onChange={(v) => desk.look3d({ lift: v })}
          />
          <Choice
            name="Film"
            options={NAMES.map((n) => ({ name: FILMS[n].name }))}
            value={NAMES.indexOf(desk.film)}
            onPick={(i) => desk.set({ film: NAMES[i] })}
          />
          <button className="big" onClick={shoot}>
            <Camera size={18} /> Take it <kbd>Enter</kbd>
          </button>
          <Icon
            name="Newspaper"
            about={`Your last picture of a ${period()} goes on its front page.`}
            keys="F7"
            onClick={() => desk.set({ photo: false, paper: true })}
          >
            <Newspaper size={16} />
          </Icon>
          <Icon name="Put the camera away" keys="Esc" onClick={() => desk.set({ photo: false })}>
            <X size={16} />
          </Icon>
        </div>
      </section>
    </>
  );
}
