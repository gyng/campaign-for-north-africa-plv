// Cards for what is neither a unit nor a dump: towns, fights and truck columns.
import { SIDES, mention, percent, sideName, tons } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { townPage } from "../data/wiki.ts";
import { Errata } from "./Errata.tsx";
import { Wiki } from "./Wiki.tsx";
import { TownField } from "./AirWar.tsx";
import { Shell } from "./Coast.tsx";
import { SquadronCard } from "./Squadrons.tsx";
import { useDesk } from "./desk.ts";
import { Meter, Tip } from "./kit.tsx";
import { FightSums } from "./FightSums.tsx";
import { Rounds } from "./Rounds.tsx";
import { Clash } from "./Tug.tsx";
import { flagOf } from "../data/flags.ts";
import { Rich } from "./Rich.tsx";

function Units({ list }: { list: Unit[] }) {
  const desk = useDesk();
  return (
    <ul className="units">
      {list.map((u) => (
        <li key={u.id}>
          <button onClick={() => desk.pick(u.id)}>
            <img
              className="pennant"
              src={`./flags/${flagOf(desk.session.catalog.units[u.id])}.webp`}
              alt=""
            />
            <Rich text={mention(u.id)} />
          </button>
        </li>
      ))}
    </ul>
  );
}

const AND = new Intl.ListFormat("en-GB");

function Town({ id }: { id: number }) {
  const desk = useDesk();
  const { session } = desk;
  const [t, kind] = [session.towns[id], session.catalog.towns[id]];
  const here = [...session.units.values()].filter((u) => u.hex === t.hex);
  const dump = [...session.dumps.values()].find((d) => d.town === id);
  const well = session.things.find((w) => w.hex === t.hex && session.catalog.things[w.kind] === "well");
  const { tunnels } = session.catalog;
  const linked = tunnels.pairs
    .filter((p) => p.includes(id))
    .map(([a, b]) => session.catalog.towns[a === id ? b : a].name);
  // Iwo Jima has no wells. The garrison lived on rain.
  const store = session.theatre.key === "iwo" ? "Cistern" : "Well";
  const seen = session.watching || t.side === session.side || session.sight[t.hex] > 0;
  return (
    <section className="card">
      <h2>
        <Tip text="Look at it">
          <button onClick={() => desk.goTo(t.x, t.z, 24)}>{kind.name}</button>
        </Tip>{" "}
        <Wiki page={townPage(session.theatre.key, kind.name)} />{" "}
        <Errata of={kind.name} at={session.theatre.key} />
      </h2>
      <p>{session.vacant(id) ? "No soldiers in it" : `Held by ${sideName(t.side)}`}</p>
      {kind.port > 0 && (
        <Meter
          name="Port"
          value={t.level / Math.max(kind.levels, 1)}
          text={`${tons((kind.port * t.level) / Math.max(kind.levels, 1))}`}
          title="What it can land in a stage, a little over two days. Bombs and demolition lower it, and it is mended with time."
        />
      )}
      {kind.fort > 0 && (
        <p className="dim">Forts: {kind.fort}. Each step makes an attack here one step harder.</p>
      )}
      {(session.watching || tunnels.side === session.side) && linked.length > 0 && (
        <p className="dim">
          Tunnels to {AND.format(linked)}. Men on foot go through unseen, as long as {sideName(tunnels.side)}{" "}
          holds both ends.
        </p>
      )}
      {kind.streets > 0 && (
        <p className="dim">
          {["", "Some streets", "Dense streets", "Very dense streets"][kind.streets]}
          {t.rubble >= 0.05 && `, ${Math.round(t.rubble * 100)}% in ruins`}
        </p>
      )}
      {kind.oasis && <p className="dim">Its wells give water.</p>}
      {well && well.b > 0 && <p className="bad">The {store.toLowerCase()} is spoiled</p>}
      {well && !well.b && (
        <Meter
          name={store}
          value={well.a}
          text={percent(well.a)}
          tone="water"
          title="Units here drink from it. It fills up again with time, and at once in the rain."
        />
      )}
      {session.hud.airfields > 0 && <TownField id={id} />}
      {t.side !== session.side && <Shell hex={t.hex} />}
      <h3>Units here</h3>
      {here.length ? <Units list={here} /> : <p className="dim">{seen ? "None" : "Out of sight"}</p>}
      {dump && (dump.side === session.side || session.watching) && (
        <button className="link" onClick={() => desk.pickDump(dump.id)}>
          Open its dump
        </button>
      )}
    </section>
  );
}

function Fight({ hex }: { hex: number }) {
  const desk = useDesk();
  const { session } = desk;
  const b = session.battles.find((f) => f.hex === hex);
  const past = desk.log.fightAt(hex);
  if (!b)
    return (
      <section className="card">
        <h2>Fight</h2>
        {past?.rolls ? (
          <Rounds fight={past} over />
        ) : (
          <p className="dim">It is over. The log has how it went.</p>
        )}
      </section>
    );
  const told = desk.log.fightAt(hex, b.side);
  const from = session.attackers(b).filter((u) => u.side === b.side);
  const to = [...session.units.values()].filter((u) => u.side !== b.side && u.hex === hex);
  return (
    <section className="card">
      <h2>Fight</h2>
      <Clash b={b} />
      {!b.rounds && <p className="dim">About to start.</p>}
      {b.rounds > 0 && told && (
        <>
          <h3>Round by round</h3>
          <Rounds fight={told} bare />
        </>
      )}
      <h3>Attackers</h3>
      <Units list={from} />
      <h3>Defenders</h3>
      <Units list={to} />
      <h3>How it adds up</h3>
      <FightSums b={b} />
      <button className="link" onClick={() => desk.set({ hood: true })}>
        Under the hood
      </button>
    </section>
  );
}

function Column({ id }: { id: number }) {
  const { session } = useDesk();
  const c = session.columns.find((k) => k.id === id);
  if (!c)
    return (
      <section className="card">
        <h2>Truck column</h2>
        <p className="dim">It has arrived, or it is lost.</p>
      </section>
    );
  const to = session.dumps.get(c.to);
  const town = to && session.catalog.towns[to.town]?.name;
  return (
    <section className="card">
      <h2>Truck column</h2>
      <p>{c.side === session.side || session.watching ? SIDES[c.side] : "Enemy"}</p>
      <p className="dim">
        {Math.round(c.trucks)} truck points, {c.loaded ? "loaded" : "on the way back empty"}
        {to ? `, for ${town ?? "a field dump"}` : ""}.
      </p>
    </section>
  );
}

export function LookCard() {
  const { look } = useDesk();
  if (look?.what === "town") return <Town id={look.id} />;
  if (look?.what === "fight") return <Fight hex={look.id} />;
  if (look?.what === "ships") return <SquadronCard id={look.id} />;
  return look ? <Column id={look.id} /> : null;
}
