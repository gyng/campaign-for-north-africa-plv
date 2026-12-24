// The war as it is told to somebody who watches, newest first. A click goes to the place.
import { date } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Rich } from "./Rich.tsx";

const SHOWN = 40;

export function StoryList() {
  const desk = useDesk();
  const { story, session } = desk;
  const beats = story.beats.slice(-SHOWN).reverse();
  let day = "";
  return (
    <aside id="story" aria-label="The story so far">
      {story.standing && (
        <p className="standing">
          <small>If it ended now</small>
          {story.standing}
        </p>
      )}
      <ol>
        {beats.map((b) => {
          const on = date(b.stage, b.part, session.scene.from).replace(/ \d+$/, "");
          const first = on !== day;
          day = on;
          return (
            <li key={b.id} className={`w${b.weight} ${b.side < 0 ? "" : `side${b.side}`}`}>
              {first && <small>{on}</small>}
              <button disabled={!b.at} onClick={() => desk.goTo(b.x, b.z, 24)}>
                <span>
                  <Rich text={b.text} />
                </span>
                {b.why && (
                  <span className="dim">
                    <Rich text={b.why} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
