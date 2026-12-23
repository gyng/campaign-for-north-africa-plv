// Every unit you have, along the bottom.
import { useRef } from "react";
import { STATES, fullName, percent } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { picture } from "./faces.ts";
import { Gear, Tip } from "./kit.tsx";
import { worry } from "./worry.ts";

export function Strip() {
  const desk = useDesk();
  const { session } = desk;
  const { catalog } = session;
  const all = desk.order();
  /** Each unit's strength when it was last drawn, and how often it has been hit. */
  const known = useRef(new Map<number, { strength: number; hits: number }>());
  const hits = (id: number, strength: number) => {
    const was = known.current.get(id) ?? { strength, hits: 0 };
    if (strength < was.strength - 0.004) was.hits++;
    was.strength = strength;
    known.current.set(id, was);
    return was.hits;
  };
  return (
    <nav
      id="strip"
      aria-label="Units"
      className={all.length > 26 ? "many crowd" : all.length > 15 ? "many" : ""}
    >
      {all.map((u, i) => {
        const bad = worry(u, catalog.states, catalog.brokenAt);
        const key = desk.groups.findIndex((g) => g?.includes(u.id));
        const hit = hits(u.id, u.strength);
        const side = i > 0 && all[i - 1].side !== u.side ? "apart" : "";
        return (
          <Tip
            key={u.id}
            text={
              <>
                <b>{fullName(session, u.id)}</b>
                <br />
                {bad?.text ?? STATES[catalog.states[u.state]]}, {percent(u.strength)} strong
                {u.delegated ? ", led by its commander" : ""}
              </>
            }
          >
            <button
              className={`${side} ${desk.picked.includes(u.id) ? "on" : ""} `}
              aria-label={fullName(session, u.id)}
              onClick={(e) => desk.pick(u.id, e.shiftKey)}
              onDoubleClick={() => desk.goTo(u.x, u.z, 22)}
            >
              <img key={hit} className={hit ? "hit" : ""} src={picture(desk, u)} alt="" draggable={false} />
              {u.delegated > 0 && !session.watching && <Gear on />}
              {(key >= 0 || i < 9) && !session.watching && <kbd>{key >= 0 ? key + 1 : i + 1}</kbd>}
            </button>
          </Tip>
        );
      })}
    </nav>
  );
}
