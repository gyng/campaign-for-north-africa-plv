// Every issue of the newspaper so far, as small front pages.
import { useEffect, useMemo, useRef } from "react";
import { capital, issue, latest, masthead, weekOf } from "../data/paper.ts";
import { dateline } from "../data/tongues.ts";
import { period } from "../data/words.ts";
import type { Press } from "../lang/press/press.ts";
import { Say } from "./Advert.tsx";
import { DULL } from "./album.ts";
import { useDesk } from "./desk.ts";
import { picturesFor } from "./Paper.tsx";

export function Shelf({ at, press, open }: { at: number; press: Press; open: (issue: number) => void }) {
  const desk = useDesk();
  const { session, album, log } = desk;
  const { name, style } = masthead(session);
  const newest = latest(session);
  const here = useRef<HTMLButtonElement>(null);
  useEffect(() => void here.current?.scrollIntoView({ block: "center" }), []);
  // The arrows go from one front page to the next, and Enter opens it.
  const all = useRef<HTMLDivElement>(null);
  useEffect(() => {
    here.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      const list = [...(all.current?.querySelectorAll<HTMLElement>(".cover") ?? [])];
      const row = list.filter((c) => c.offsetTop === list[0].offsetTop).length;
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row }[e.key];
      const from = Math.max(list.indexOf(document.activeElement as HTMLElement), 0);
      const to = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : by && from + by;
      if (to === undefined) return;
      e.preventDefault();
      list[to]?.focus({ preventScroll: true });
      list[to]?.scrollIntoView({ block: "nearest" });
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const covers = useMemo(
    () => Array.from({ length: newest + 1 }, (_, n) => issue(session, log.entries, n, press)),
    // The log only grows.
    // oxlint-disable-next-line react/exhaustive-deps
    [session, newest, log.entries.length, press],
  );
  return (
    <div
      className="shelf"
      ref={all}
      data-style={style}
      style={{ "--letters": [...name].length } as React.CSSProperties}
    >
      {covers.map((page) => {
        const [first] = picturesFor(album.prints, page, desk.issueOf);
        const print =
          first ?? album.prints.findLast((p) => desk.issueOf(p) === page.number && p.detail > DULL);
        const day = new Date(Date.parse(session.scene.from) + page.days[1] * 86400000);
        return (
          <div className="issue" key={page.number}>
            <button
              className="cover"
              aria-describedby={`week-${page.number}`}
              ref={page.number === at ? here : null}
              aria-current={page.number === at || undefined}
              onClick={() => open(page.number)}
            >
              <h1>{name}</h1>
              <p>
                <Say>{dateline(style, day)}</Say>
              </p>
              {print && <img src={print.url} alt="" loading="lazy" />}
              <h2>{page.lead?.head}</h2>
              {!print && page.lead && <p className="text">{page.lead.text}</p>}
              {page.stories.slice(0, 2).map((s) => (
                <h3 key={s.key}>{s.head}</h3>
              ))}
            </button>
            <p className="week" id={`week-${page.number}`}>
              <b>{`${capital(period())} ${page.number + 1}`}</b> {weekOf(session, page.number)}
            </p>
          </div>
        );
      })}
    </div>
  );
}
