// Squadrons: the list in the ships panel, and the card of one.
import { Anchor, Crosshair, ShieldHalf } from "lucide-react";
import { days, nearest, percent, sideName } from "../data/words.ts";
import type { Session, Squadron } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Meter, Switch, Tip } from "./kit.tsx";

/** What it does now, in a few words. */
export function duty(session: Session, s: Squadron) {
  const { catalog, grid } = session;
  if (s.fights) return "In a fight";
  if (s.port) return s.wait > 0 ? `In port, ${days(s.wait / catalog.stageSecs)} left` : "In port, ready";
  if (s.task < 0) return "At sea";
  const [x, z] = grid.centre(Math.max(s.goal, 0));
  const near = nearest(session, { x, z }).name;
  return {
    home: "On its way to port",
    cover: `Covers the water near ${near}`,
    hunt: "Hunts enemy ships",
    shell: `Shells the coast near ${near}`,
  }[catalog.tasks[s.task]];
}

export function Squadrons() {
  const desk = useDesk();
  const { session } = desk;
  const all = [...session.squadrons.values()];
  const own = all.filter((s) => session.watching || s.side === session.side);
  const seen = all.filter((s) => !own.includes(s));
  const list = (some: Squadron[]) => (
    <ul className="squadrons">
      {some.map((s) => (
        <li key={s.id}>
          <button onClick={() => desk.inspect("ships", s.id)}>
            <span>{session.catalog.squadrons[s.row].name}</span>
            <span className="num">{percent(s.hull)}</span>
            <span className="dim">{duty(session, s)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <h3>Squadrons</h3>
      {own.length ? list(own) : <p className="dim">None left</p>}
      {seen.length > 0 && <h3>Enemy ships in sight</h3>}
      {list(seen)}
    </>
  );
}

export function SquadronCard({ id }: { id: number }) {
  const desk = useDesk();
  const { session } = desk;
  const { catalog } = session;
  const s = session.squadrons.get(id);
  if (!s)
    return (
      <section className="card">
        <h2>Squadron</h2>
        <p className="dim">Out of sight, or gone.</p>
      </section>
    );
  const kind = catalog.squadrons[s.row];
  const own = s.side === session.side;
  const busy = s.port > 0 && s.wait > 0;
  return (
    <section className="card">
      <h2>
        <Tip text="Look at it">
          <button onClick={() => desk.goTo(s.x, s.z, 20)}>{kind.name}</button>
        </Tip>
      </h2>
      <p>{sideName(s.side)}</p>
      <Meter
        name="Ships"
        value={s.hull}
        text={percent(s.hull)}
        title="Below half it breaks off and makes for port, where it is mended."
      />
      <p className="dim">{duty(session, s)}</p>
      {own && !s.port && s.task > 0 && <p className="dim">{days(s.wait / catalog.stageSecs)} of fuel left</p>}
      {own && (
        <>
          <Tip text="Right-click water to cover it, or a place on the coast to shell it.">
            <h3>Orders</h3>
          </Tip>
          <div className="sails">
            <button className="big" disabled={busy} onClick={() => desk.sail("cover", s.hex)}>
              <ShieldHalf size={15} /> Cover this water
            </button>
            <button className="big" disabled={busy} onClick={() => desk.sail("hunt")}>
              <Crosshair size={15} /> Hunt ships
            </button>
            <button className="big" disabled={s.port > 0} onClick={() => desk.sail("home")}>
              <Anchor size={15} /> Go to port
            </button>
          </div>
          <Switch
            name="The admiral decides"
            tip="For all squadrons. An order from you takes one back."
            on={!s.own}
            onChange={(on) => on && desk.send("sail", -1)}
          />
        </>
      )}
    </section>
  );
}
