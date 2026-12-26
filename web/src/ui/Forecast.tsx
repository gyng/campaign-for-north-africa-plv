// What an order would do, beside the pointer.
import { days, mention } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { useDesk, usePointer } from "./desk.ts";
import { Rich } from "./Rich.tsx";
import { FACTORS, chance, expect } from "./odds.ts";

export function Forecast() {
  const desk = usePointer();
  const { hover, session } = desk;
  const u = desk.units[0];
  if (!hover || !u || hover.hex === u.hex) return null;
  if (desk.flying) return <Flight />;
  const { plan, odds } = hover;
  const style = {
    left: Math.min(hover.px + 20, innerWidth - 250),
    top: Math.min(hover.py + 20, innerHeight - 130),
  };
  if (!plan)
    return (
      <div className="forecast bad" style={style}>
        No way through
      </div>
    );
  const pace = u.allowance * (u.pace ? session.catalog.push : 1);
  const [text, tone] = odds ? chance(odds.total) : ["", ""];
  // Only what tips it: the two or three biggest reasons.
  const why = (sign: number) =>
    FACTORS.filter(([k]) => odds && odds[k] * sign >= 1)
      .sort((a, b) => (odds ? (odds[b[0]] - odds[a[0]]) * sign : 0))
      .slice(0, 2)
      .map(([, name]) => name)
      .join(" and ");

  const round = odds && expect(session.catalog, odds.total, false);
  const fresh = !desk.seen.has("move");
  const costly = plan.effort > u.allowance - u.effort;
  return (
    <div className="forecast" style={style}>
      {odds && <b className={tone}>{text}</b>}
      {odds && why(1) && <span>For you: {why(1)}</span>}
      {odds && why(-1) && <span>Against you: {why(-1)}</span>}
      {round && (
        <span>
          A round costs you {Math.round(round.attacker)}%, them {Math.round(round.defender)}%
        </span>
      )}
      {fresh && (
        <span className="dim">
          <kbd>Right-click</kbd> to {odds ? "attack with" : "send"}{" "}
          {desk.units.length > 1 ? `${desk.units.length} units` : <Rich text={mention(u.id)} />}
          {odds ? "" : " here"}
        </span>
      )}
      <span className={costly && u.pace ? "bad" : ""}>
        {plan.sea
          ? `${days(plan.sea)} by sea`
          : plan.below
            ? `${days(plan.below)} by tunnel, unseen`
            : days(plan.effort / pace)}
        {costly && u.pace ? ", and it will arrive worn out" : ""}
      </span>
    </div>
  );
}

/** How long helicopters would take, beside how long it would walk. */
function Flight() {
  const { hover, units, session } = usePointer();
  if (!hover) return null;
  const { heliFlights, heliPace, heliLoad } = session.catalog;
  const { helis, heliSky } = session.hud;
  const flight = (u: Unit) =>
    ((u.men + u.guns + u.at) *
      heliFlights *
      ((Math.hypot(hover.x - u.x, hover.z - u.z) * 2) / heliPace + heliLoad)) /
    helis;
  const stages = units.reduce((sum, u) => sum + flight(u), 0);
  const [u] = units;
  const style = {
    left: Math.min(hover.px + 20, innerWidth - 250),
    top: Math.min(hover.py + 20, innerHeight - 130),
  };
  return (
    <div className="forecast" style={style}>
      <span className="dim">
        Click to fly {units.length > 1 ? `${units.length} units` : <Rich text={mention(u.id)} />} here
      </span>
      <span>
        {days(stages)} by all {Math.floor(helis)} helicopters
        {heliSky < 1 && " in good weather"}
      </span>
      {hover.plan && <span className="dim">{days(hover.plan.effort / u.allowance)} on foot</span>}
    </div>
  );
}

export function Toast() {
  const { toast } = useDesk();
  return (
    toast && (
      <div key={toast.id} className="toast" role="status">
        {toast.text}
      </div>
    )
  );
}
/** The box being dragged round units. */
export function Box() {
  const { box } = usePointer();
  if (!box) return null;
  const [x, y] = [Math.min(box.x0, box.x1), Math.min(box.y0, box.y1)];
  return (
    <div
      className="box"
      style={{ left: x, top: y, width: Math.abs(box.x1 - box.x0), height: Math.abs(box.y1 - box.y0) }}
    />
  );
}
