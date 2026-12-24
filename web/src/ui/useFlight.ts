// The newspaper as a thing in the room: it is unfolded when it is opened, its leaves turn over, and it is folded up again.
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { calm } from "../render/spring.ts";
import { useDesk } from "./desk.ts";
import { type Box, type Flight, fly } from "./flight.ts";
import { pressing } from "./pressing.ts";

/** Milliseconds without a change before the page is taken as a picture for the next move. */
const QUIET = 500;
/** The paper opens after this long, whatever is still missing. */
const LATEST = 4000;

const pageIn = (room: HTMLElement | null) => room?.querySelector<HTMLElement>("main.newspaper") ?? null;
function boxOf(page: HTMLElement): Box {
  const { left, top, width, height } = page.getBoundingClientRect();
  // The frame around a page that is turned a little is larger than the page.
  const { a, b } = new DOMMatrix(getComputedStyle(page).transform);
  // `Sheet.tsx` draws it larger from outside.
  const { parentElement: around } = page;
  const size = around ? around.getBoundingClientRect().width / around.offsetWidth : 1;
  return {
    x: left + width / 2,
    y: top + height / 2,
    wide: page.offsetWidth * size,
    high: page.offsetHeight * size,
    size,
    turn: Math.atan2(b, a),
  };
}

/** `set` when the page can be seen. `leaf` changes with the page itself, and `prints` with the pictures on it. */
export function useFlight(room: RefObject<HTMLElement | null>, set: boolean, leaf: string, prints: string) {
  const desk = useDesk();
  /** False while the sheet that opens has not come to rest. */
  const [landed, land] = useState(false);
  const opening = useRef<Flight | null>(null);
  /** The page as it was last seen, for the next move. */
  const taken = useRef<{ leaf: string; picture: HTMLCanvasElement } | null>(null);
  const now = useRef(leaf);
  now.current = leaf;

  const leave = useCallback(
    (move: "next" | "last" | "close") => {
      const [page, last] = [pageIn(room.current), taken.current];
      const ready = page && last && last.leaf === now.current && !calm.matches && !document.hidden;
      const flight = ready ? fly(move, last.picture, boxOf(page), desk.lamp) : null;
      // What was being opened is not there any more.
      if (!flight) opening.current?.end();
      room.current?.toggleAttribute("data-plain", !flight);
    },
    [room, desk],
  );
  // It comes in folded at once. What is on it follows.
  useLayoutEffect(() => {
    const page = pageIn(room.current);
    const flight =
      page && !calm.matches && !document.hidden ? fly("open", null, boxOf(page), desk.lamp) : null;
    room.current?.toggleAttribute("data-plain", !flight);
    if (!flight) return land(true);
    opening.current = flight;
    void flight.done.then(() => {
      opening.current = null;
      land(true);
    });
    const slow = setTimeout(flight.end, LATEST);
    return () => {
      clearTimeout(slow);
      // Closed before it was open.
      if (opening.current) flight.end();
      else leave("close");
    };
  }, [room, desk, leave]);
  useEffect(() => {
    const [flight, page] = [opening.current, pageIn(room.current)];
    if (!flight) return;
    // The front pages were laid out instead.
    if (!page) return flight.end();
    if (!set) return;
    let gone = false;
    let printed = false;
    // The map on the page is drawn a moment after its type is here.
    const soon = setTimeout(() => {
      pressing(page).then(
        (picture) => {
          if (gone) return;
          printed = true;
          flight.print(picture, () => boxOf(page));
          taken.current = { leaf, picture };
        },
        (e) => {
          console.warn("The page cannot be taken as a picture.", e);
          flight.end();
        },
      );
    }, 60);
    return () => {
      gone = true;
      clearTimeout(soon);
      // Another page has come under the sheet, for example in another language.
      if (printed) flight.end();
    };
  }, [room, set, leaf]);
  // At rest, it is made ready for the next move.
  useEffect(() => {
    if (!landed || !set || calm.matches) return;
    let gone = false;
    let later = 0;
    const take = () => {
      const page = pageIn(room.current);
      if (!page) return;
      const turn = later;
      pressing(page).then(
        (picture) => {
          if (!gone && turn === later) taken.current = { leaf, picture };
        },
        () => {},
      );
    };
    const soon = () => {
      clearTimeout(later);
      later = window.setTimeout(take, QUIET);
    };
    // In a window of another size the page is laid out anew.
    const resized = () => {
      taken.current = null;
      soon();
    };
    soon();
    addEventListener("resize", resized);
    return () => {
      gone = true;
      clearTimeout(later);
      removeEventListener("resize", resized);
    };
  }, [room, landed, set, leaf, prints]);
  return { landed, leave };
}
