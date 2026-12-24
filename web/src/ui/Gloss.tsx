// What a piece of a foreign newspaper says in English, in a card beside it. The page itself stays as it is printed.
import { MapPin } from "lucide-react";
import { type RefObject, useEffect, useState } from "react";

type Shown = { text: string; entry: number; x: number; y: number; kept: boolean; of: string };
/** Milliseconds that the mouse rests on a piece before its card comes. */
const REST = 350;
const EDGE = 170;

/** Pixels under a headline that was chosen with the keyboard. */
const BELOW = 8;

/** Everything in `room` with `data-plain` has a card: under a resting mouse, and after a click until the next one. */
export function Gloss({ room, go }: { room: RefObject<HTMLElement | null>; go: (entry: number) => void }) {
  const [shown, show] = useState<Shown | null>(null);
  useEffect(() => {
    const el = room.current;
    if (!el) return;
    let timer = 0;
    /** What the card of the last click is about. */
    let last: string | null = null;
    const cardOf = (e: MouseEvent, kept: boolean): Shown | null => {
      const of = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-plain]") : null;
      const { plain, entry } = of?.dataset ?? {};
      return of && plain
        ? { text: plain, entry: Number(entry ?? 0), x: e.clientX, y: e.clientY, kept, of: plain }
        : null;
    };
    const move = (e: PointerEvent) => {
      clearTimeout(timer);
      if (e.pointerType === "touch" || e.buttons) return;
      const next = cardOf(e, false);
      show((s) => (s?.kept || s?.of === next?.of ? s : null));
      if (next) timer = window.setTimeout(() => show((s) => (s?.kept || s?.of === next.of ? s : next)), REST);
    };
    const click = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest("a, .gloss, nav")) return;
      clearTimeout(timer);
      const next = cardOf(e, true);
      // A key has no place on the page, but the headline has.
      if (next && !e.detail && e.target instanceof Element) {
        const { left, width, bottom } = e.target.getBoundingClientRect();
        [next.x, next.y] = [left + width / 2, bottom - BELOW];
      }
      const again = last === next?.of;
      last = again ? null : (next?.of ?? null);
      show(again ? null : next);
    };
    const away = () => {
      clearTimeout(timer);
      last = null;
      show(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !last) return;
      // Only the card goes, and the paper stays.
      e.stopImmediatePropagation();
      away();
    };
    addEventListener("keydown", key, true);
    el.addEventListener("pointermove", move);
    el.addEventListener("click", click);
    el.addEventListener("scroll", away);
    return () => {
      clearTimeout(timer);
      removeEventListener("keydown", key, true);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("click", click);
      el.removeEventListener("scroll", away);
    };
  }, [room]);
  if (!shown) return null;
  const { text, entry, x, y, kept } = shown;
  const low = y > innerHeight * 0.6;
  return (
    <div
      className="gloss"
      lang="en"
      role="status"
      data-kept={kept || undefined}
      style={{
        left: Math.min(Math.max(x, EDGE), innerWidth - EDGE),
        ...(low ? { bottom: innerHeight - y + 16 } : { top: y + 20 }),
      }}
    >
      {text}
      {kept && entry > 0 && (
        <button onClick={() => go(entry)}>
          <MapPin size={14} /> Show it on the map
        </button>
      )}
    </div>
  );
}
