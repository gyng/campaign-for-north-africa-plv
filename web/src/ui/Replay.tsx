// The war again, on the map: a line of time with who held how much, the towns that fell, and the buttons to run it.
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { date } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Icon } from "./kit.tsx";
import { PACES, Reel } from "./reel.ts";

/** The line, in units of its drawing. */
const [WIDE, HIGH] = [1000, 46];
/** Looks at the clock in a second. */
const LOOKS = 20;
/** Stages for which the last thing that happened stays in view. */
const FRESH = 4;

export function Replay() {
  const desk = useDesk();
  const { session } = desk;
  const reel = useMemo(() => new Reel(session), [session]);
  const { film } = reel;
  const [, look] = useState(0);
  useEffect(() => {
    desk.set({ reel });
    const clock = setInterval(() => look((n) => n + 1), 1000 / LOOKS);
    const press = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      e.stopPropagation();
      reel.toggle();
    };
    addEventListener("keydown", press, true);
    return () => {
      desk.set({ reel: null });
      clearInterval(clock);
      removeEventListener("keydown", press, true);
    };
  }, [desk, reel]);

  const long = film.end - film.start || 1;
  const at = (time: number) => ((time - film.start) / long) * WIDE;
  const area = useMemo(() => {
    const points = film.stills.map(
      (s, i) => `${at(s.time).toFixed(1)} ${((1 - film.balance[i]) * HIGH).toFixed(1)}`,
    );
    return `M0 ${HIGH}L${points.join("L")}L${WIDE} ${HIGH}Z`;
    // oxlint-disable-next-line exhaustive-deps
  }, [film]);
  const last = film.turns.findLast((t) => t.time <= reel.time && t.big);
  const small = film.turns.findLast((t) => t.time <= reel.time);
  // The town of note, unless something has happened since that is more recent by far.
  const said = last && reel.time - last.time < FRESH ? last : small;
  const now = Math.floor(reel.time);
  const day = date(now, reel.time - now, session.scene.from);
  return (
    <div className="replay">
      <p>
        <b>{day}</b>
        {said && reel.time - said.time < FRESH * 2 && <span className={`side${said.side}`}>{said.text}</span>}
      </p>
      <div>
        <Icon name="The last town that fell" onClick={() => reel.jump(-1)}>
          <SkipBack size={18} />
        </Icon>
        <Icon name={reel.playing ? "Pause" : "Play"} keys="Space" onClick={() => reel.toggle()}>
          {reel.playing ? <Pause size={20} /> : <Play size={20} />}
        </Icon>
        <Icon name="The next town that fell" onClick={() => reel.jump(1)}>
          <SkipForward size={18} />
        </Icon>
        <button
          className="pace"
          aria-label="Speed"
          onClick={() => {
            reel.pace = (reel.pace + 1) % PACES.length;
          }}
        >
          {PACES[reel.pace]}×
        </button>
        <div className="time">
          <svg viewBox={`0 0 ${WIDE} ${HIGH}`} preserveAspectRatio="none" aria-hidden="true">
            <rect className="side1" width={WIDE} height={HIGH} />
            <path className="side0" d={area} />
            {film.turns
              .filter((t) => t.big)
              .map((t) => (
                <line key={`${t.time}${t.text}`} x1={at(t.time)} x2={at(t.time)} y1={0} y2={HIGH} />
              ))}
          </svg>
          <i style={{ left: `${at(reel.time) / (WIDE / 100)}%` }} />
          <input
            type="range"
            aria-label="Time"
            aria-valuetext={day}
            min={film.start}
            max={film.end}
            step={long / 1000}
            value={reel.time}
            onChange={(e) => {
              reel.playing = false;
              reel.seek(Number(e.target.value));
            }}
          />
        </div>
      </div>
    </div>
  );
}
