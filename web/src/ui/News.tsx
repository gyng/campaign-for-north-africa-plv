// One line of news at a time, in the bottom left corner.
import { useEffect, useRef } from "react";
import { type Desk, useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { Rich } from "./Rich.tsx";

type Line = Desk["news"][number];
/** Seconds between two lines of news, so there is time to read each. */
const READ = 3.2;
const ON_SHOW = 7;

/** The newest news that matters, one at a time. Losses and gains go before everything else. */
function useHeadline(): Line | null {
  const { news, wars } = useDesk();
  const shown = useRef<{ line: Line; at: number; war: number } | null>(null);
  const now = performance.now() / 1000;
  const was = shown.current?.war === wars ? shown.current : null;
  if (!was || now - was.at > READ) {
    const fresh = news.filter((n) => n.id > (was?.line.id ?? 0));
    const line =
      fresh.findLast((n) => n.tone === "bad") ?? fresh.findLast((n) => n.tone === "good") ?? fresh.at(-1);
    // The others are older news by the time this one goes.
    if (line) shown.current = { line: { ...line, id: fresh.at(-1)?.id ?? line.id }, at: now, war: wars };
  }
  const { current } = shown;
  return current && current.war === wars && now - current.at < ON_SHOW ? current.line : null;
}

/** Good and bad news come with a small live view of the place. */
function Item({ line }: { line: Line }) {
  const desk = useDesk();
  const frame = useRef<HTMLCanvasElement>(null);
  const { x, z, at } = line;
  const view = at && line.tone !== "plain";
  useEffect(() => {
    if (!at) return;
    desk.headline = { x, z };
    if (view) desk.pip("news", frame.current, { x, z });
    return () => {
      desk.headline = null;
      desk.pip("news", null);
    };
  }, [desk, at, view, x, z]);
  if (!at)
    return (
      <p className="news">
        <Rich text={line.text} />
      </p>
    );
  return (
    <Tip text="Go there" keys="G">
      <button className={`news ${line.tone}`} onClick={() => desk.goTo(x, z, 24)}>
        {view && <canvas className="pip" ref={frame} />}
        <span>
          <Rich text={line.text} />
        </span>
        <kbd>G</kbd>
      </button>
    </Tip>
  );
}

export function News() {
  const line = useHeadline();
  return (
    <div id="news" role="log">
      {line && <Item key={line.id} line={line} />}
    </div>
  );
}
