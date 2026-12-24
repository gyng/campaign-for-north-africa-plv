// A page to read: it can be made larger and pulled about, and a finger turns to the next one.
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const SIZES = [1, 1.25, 1.5, 2, 2.5, 3];
/** What a double click goes to. */
const CLOSE = 2;
/** Pixels of the mouse that make a pull, and of a finger that turn the page. */
const [PULL, SWIPE] = [4, 70];
/** How far a wheel with Ctrl goes for the next size. */
const ROLL = 40;
type Point = { x: number; y: number };

/** `room` is what scrolls, and `page` changes with the issue. */
export function useSheet(room: RefObject<HTMLElement | null>, page: string, turn: (by: number) => void) {
  const sheet = useRef<HTMLDivElement>(null);
  const [{ size, wide, high }, set] = useState({ size: 1, wide: 0, high: 0 });
  /** The place on the paper that has to stay where it is on the screen. */
  const hold = useRef<{ on: Point; at: Point } | null>(null);
  const now = useRef(size);
  now.current = size;

  const zoom = useCallback((to: number, at: Point = { x: innerWidth / 2, y: innerHeight / 2 }) => {
    const el = sheet.current;
    if (!el || to === now.current) return;
    const box = el.getBoundingClientRect();
    hold.current = { on: { x: (at.x - box.left) / now.current, y: (at.y - box.top) / now.current }, at };
    // The page keeps its lines: it is laid out once, and then drawn larger.
    set({ size: to, wide: box.width / now.current, high: box.height / now.current });
  }, []);
  const step = useCallback(
    (by: 1 | -1, at?: Point) => {
      const next = by > 0 ? SIZES.find((s) => s > now.current) : SIZES.findLast((s) => s < now.current);
      if (next) zoom(next, at);
    },
    [zoom],
  );
  useLayoutEffect(() => {
    const [el, box, held] = [sheet.current, room.current, hold.current];
    hold.current = null;
    if (!el || !box || !held) return;
    const { left, top } = el.getBoundingClientRect();
    box.scrollBy({
      left: left + held.on.x * size - held.at.x,
      top: top + held.on.y * size - held.at.y,
      behavior: "instant",
    });
  }, [room, size]);
  // Another issue has another length.
  useLayoutEffect(() => {
    room.current?.scrollTo({ top: 0, behavior: "instant" });
    const el = sheet.current?.firstElementChild;
    if (!(el instanceof HTMLElement)) return;
    const watch = new ResizeObserver(() => {
      if (now.current > 1) set((s) => (s.high === el.offsetHeight ? s : { ...s, high: el.offsetHeight }));
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [room, page]);

  useEffect(() => {
    const el = room.current;
    if (!el) return;
    let from: (Point & { left: number; top: number; id: number; touch: boolean }) | null = null;
    let pulled = false;
    let rolled = 0;
    const wheel = (e: WheelEvent) => {
      // Two fingers on a touch pad come as a wheel with Ctrl.
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      // A notch of a wheel is about a hundred, and a pinch comes in many small parts.
      rolled =
        Math.sign(rolled) === Math.sign(e.deltaY) || !rolled
          ? rolled + e.deltaY * (e.deltaMode ? 33 : 1)
          : e.deltaY;
      if (Math.abs(rolled) < ROLL) return;
      step(rolled < 0 ? 1 : -1, { x: e.clientX, y: e.clientY });
      rolled = 0;
    };
    const onSheet = (e: Event) => e.target instanceof Node && !!sheet.current?.contains(e.target);
    const down = (e: PointerEvent) => {
      pulled = false;
      if (!e.isPrimary || e.button || !onSheet(e)) return;
      const touch = e.pointerType === "touch";
      from = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, id: e.pointerId, touch };
    };
    const move = (e: PointerEvent) => {
      if (!from || from.touch || from.id !== e.pointerId || now.current === 1) return;
      const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
      if (!pulled && Math.hypot(dx, dy) < PULL) return;
      pulled = true;
      el.scrollTo({ left: from.left - dx, top: from.top - dy, behavior: "instant" });
    };
    const up = (e: PointerEvent) => {
      if (from?.touch && from.id === e.pointerId && now.current === 1) {
        const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
        if (Math.abs(dx) > SWIPE && Math.abs(dy) < Math.abs(dx) / 2) turn(dx < 0 ? 1 : -1);
      }
      from = null;
    };
    const stop = () => (from = null);
    // Letting go after a pull is no click on a headline.
    const click = (e: MouseEvent) => {
      if (pulled) e.stopPropagation();
      pulled = false;
    };
    const twice = (e: MouseEvent) => {
      if (!onSheet(e) || (e.target as Element).closest("button, a")) return;
      zoom(now.current > 1 ? 1 : CLOSE, { x: e.clientX, y: e.clientY });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", down);
    el.addEventListener("click", click, true);
    el.addEventListener("dblclick", twice);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", stop);
    return () => {
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("click", click, true);
      el.removeEventListener("dblclick", twice);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", stop);
    };
  }, [room, step, zoom, turn]);

  const large = size > 1;
  const wrap = (children: ReactNode) => (
    <div
      className="sheet"
      ref={sheet}
      data-large={large || undefined}
      style={large ? { width: wide * size, height: high * size } : undefined}
    >
      <div style={large ? { width: wide, transform: `scale(${size})`, transformOrigin: "0 0" } : undefined}>
        {children}
      </div>
    </div>
  );
  return { size, most: SIZES[SIZES.length - 1], step, zoom, wrap };
}
