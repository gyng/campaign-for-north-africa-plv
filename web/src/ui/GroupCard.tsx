// Several units at once: what they add up to, how each one does, and orders for all of them.
import { X } from "lucide-react";
import { birds } from "../data/wild.ts";
import { STATES, shortName } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { Delegate } from "./Delegate.tsx";
import { useDesk } from "./desk.ts";
import { Gear, Tip } from "./kit.tsx";
import { Orders } from "./Orders.tsx";
import { sign } from "./sign.ts";
import { TipName } from "./UnitName.tsx";
import { worry } from "./worry.ts";

const GOODS = ["fuel", "ammo", "stores", "water"] as const;
const FORCE = [
  ["men", "infantry"],
  ["tanks", "tanks"],
  ["guns", "guns"],
  ["at", "anti-tank"],
  ["cars", "armoured cars"],
] as const;

function Row({ u }: { u: Unit }) {
  const desk = useDesk();
  const { session } = desk;
  const { catalog } = session;
  const bad = worry(u, catalog.states, catalog.brokenAt);
  const drop = () => desk.pickAll(desk.picked.filter((id) => id !== u.id));
  return (
    <li>
      <Tip
        text={
          <>
            <TipName id={u.id} />
            Click to pick only this one. Shift-click to leave it out.
          </>
        }
      >
        <button className="one" onClick={(e) => (e.shiftKey ? drop() : desk.pick(u.id))}>
          <span className="unit-name">
            {/* Our own drawing, with nothing in it that anybody typed. */}
            <span dangerouslySetInnerHTML={{ __html: sign(session, u.id, desk.settings.signs) }} />
            {shortName(session, u)}
          </span>
          <small className={bad?.alarm ? "bad" : "dim"}>{bad?.text ?? STATES[catalog.states[u.state]]}</small>
          {u.delegated > 0 && <Gear on size={12} />}
          <span className="num">
            {u.cohesion > 0 ? "+" : ""}
            {Math.round(u.cohesion)}
          </span>
          <span className="carried">
            {GOODS.map((k) => (
              <b
                key={k}
                className={k}
                style={{ "--v": `${Math.round(u[k] * 100)}%` } as React.CSSProperties}
              />
            ))}
          </span>
        </button>
      </Tip>
      <button className="leave" aria-label={`Leave out ${shortName(session, u)}`} onClick={drop}>
        <X size={13} />
      </button>
    </li>
  );
}

export function GroupCard() {
  const desk = useDesk();
  const { units, session } = desk;
  const force = FORCE.map(([k, name]) => [Math.round(units.reduce((sum, u) => sum + u[k], 0)), name] as const)
    .filter(([n]) => n > 0)
    .map(([n, name]) => `${n} ${name}`);
  const wild = units.filter((u) => session.catalog.units[u.row].wild);
  if (wild.length) force.splice(0, 9, `${birds(wild.reduce((sum, u) => sum + u.men, 0))} emus`);
  const kept = desk.groups.findIndex((g) => g?.join() === desk.picked.join());
  return (
    <section className="card">
      <Delegate />
      <h2>{kept >= 0 ? `Group ${kept + 1}` : `${units.length} units`}</h2>
      <p className="dim">{force.join(", ")}</p>
      <ul className="members">
        {units.map((u) => (
          <Row key={u.id} u={u} />
        ))}
      </ul>
      {!session.watching && <Orders units={units} />}
      {kept < 0 && !session.watching && (
        <p className="dim">
          <kbd>Ctrl + 1 to 9</kbd> keeps them as a group
        </p>
      )}
    </section>
  );
}
