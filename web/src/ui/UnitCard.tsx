import { TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { birds, isWild, roundsOf } from "../data/wild.ts";
import { seenBy } from "../data/log.ts";
import { Grid } from "../sim/hex.ts";
import type { UnitKind } from "../sim/core.ts";
import { Portrait, leaderOf } from "./Portrait.tsx";
import { native } from "../data/native.ts";
import {
  STATES,
  dayName,
  dayOf,
  days,
  fullName,
  mention,
  percent,
  today,
  tons,
  whereabouts,
} from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { Delegate } from "./Delegate.tsx";
import { FightBrief } from "./FightBrief.tsx";
import { flagOf } from "../data/flags.ts";
import { personIn } from "../data/people.ts";
import { Drape } from "./Flag.tsx";
import { GroupCard } from "./GroupCard.tsx";
import { AtWork, Orders } from "./Orders.tsx";
import { PERSON_PAGES, TANK_PAGES, kitOf, unitPage } from "../data/wiki.ts";
import { useDesk } from "./desk.ts";
import { InEnglish, UnitName } from "./UnitName.tsx";
import { Way } from "./hood/Way.tsx";
import { given, task, thought } from "./thought.ts";
import { Rank } from "./Rank.tsx";
import { Wiki } from "./Wiki.tsx";
import { Shell } from "./Coast.tsx";
import { Strike } from "./Target.tsx";
import { Errata } from "./Errata.tsx";
import { Entries } from "./Entries.tsx";
import { Meter, Tip } from "./kit.tsx";

/** How many lines of its log a unit shows. */
const RECENT = 2;
const FORCE = [
  ["men", "Infantry"],
  ["tanks", "tanks"],
  ["guns", "guns"],
  ["at", "anti-tank"],
  ["cars", "armoured cars"],
] as const;

/** What it has, line by line: the make, and for tanks what the rules think of it. */
function Force({ u, exact }: { u: Unit; exact: boolean }) {
  const { session } = useDesk();
  const { catalog, theatre } = session;
  const kit = kitOf(catalog.units[u.row].nation, theatre, today(session));
  const tank = catalog.tankRules[u.tank];
  if (catalog.units[u.row].wild)
    return (
      <ul className="kit">
        <li>
          <b />
          <span>
            {`${exact ? "" : "About "}${birds(u.men)} emus`} <Wiki page="Emu" />
          </span>
          <small>unarmed</small>
        </li>
      </ul>
    );
  const rows = FORCE.filter(([k]) => u[k] >= 0.5).map(([k, name]) => {
    const n = Math.round(u[k]);
    const count = `${exact ? "" : "~"}${n}`;
    if (k === "men") return { k, count, name, page: undefined, about: "" };
    if (k !== "tanks") return { k, count, name: kit[k][0], page: kit[k][1], about: name };
    return {
      k,
      count,
      name: tank.name === "Cruiser" ? "Cruiser tanks" : tank.name,
      page: TANK_PAGES[tank.name],
      about: `gun ${tank.gun}, armour ${tank.armour}`,
    };
  });
  // There was one gun in each party, whatever its strength in points.
  if (isWild(session))
    return (
      <ul className="kit">
        <li>
          <b>{u.guns > 0 ? "1" : ""}</b>
          <span>
            {u.guns > 0 ? "Lewis gun, with its crew" : "Settlers with rifles"}{" "}
            <Wiki page={u.guns > 0 ? "Lewis gun" : undefined} />
          </span>
        </li>
      </ul>
    );
  if (!rows.length) return <p className="dim">Hardly anyone left</p>;
  return (
    <ul className="kit">
      {rows.map(({ k, count, name, page, about }) => (
        <li key={k}>
          <b>{count}</b>
          <span>
            {name} <Wiki page={page} /> {k === "tanks" && <Errata of={tank.name} />}
          </span>
          {k === "tanks" ? (
            <Tip
              text={
                <>
                  <b>{tank.name}</b>
                  <br />
                  Gun {tank.gun} and armour {tank.armour} of 7. Attack {tank.attack}, defence {tank.defence}.
                  <br />
                  Fuel {tank.fuel} for each step. Breakdowns {tank.wear} times the usual.
                </>
              }
            >
              <small tabIndex={0}>{about}</small>
            </Tip>
          ) : (
            <small>{about}</small>
          )}
        </li>
      ))}
      {u.broken >= 0.5 && (
        <li>
          <b>{Math.round(u.broken)}</b>
          <span>in repair</span>
        </li>
      )}
    </ul>
  );
}

/** What it is worth in a fight. */
function Worth({ u }: { u: Unit }) {
  const { catalog, theatre } = useDesk().session;
  const leader = theatre.leader && `, and ${theatre.leader} adds ${catalog.rommel}`;
  const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}`;
  const facts = [
    ["Attack", u.attack.toFixed(0), "Steps it brings to an attack, before shelling."],
    ["Defence", u.defence.toFixed(0), "Steps it brings when attacked. Half without water."],
    ["Anti-tank", u.antiTank.toFixed(0), "Fire that knocks out tanks each round, before their armour."],
    [
      "Morale",
      signed(u.spirit),
      `Its own is ${signed(u.morale + u.learned)}. Cohesion moves it${leader}. In a fight the difference between the two sides counts.`,
    ],
  ];
  return (
    <dl className="worth">
      {facts.map(([name, value, about]) => (
        <Tip key={name} text={about}>
          <div tabIndex={0}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        </Tip>
      ))}
    </dl>
  );
}

/** What it carries, and how long that lasts. */
function Goods({ u }: { u: Unit }) {
  const { session } = useDesk();
  const { catalog } = session;
  const { carry } = catalog.rules;
  const rows = [
    ["fuel", u.burns > 0 ? days(u.fuel * carry[0]) : "Walks", "How long it can march on what it carries."],
    [
      "ammo",
      isWild(session) ? `${roundsOf(session, u)} rounds` : `${Math.floor(u.ammo * carry[1])} rounds`,
      isWild(session) ? "What it can still fire." : "Rounds of a fight it has shells for.",
    ],
    ["stores", days(u.stores * carry[2]), "How long its food and spares last."],
    ["water", days(u.water * carry[3]), "How long it lasts. Half as long in the heat."],
  ] as const;
  return (
    <div className="goods">
      {rows.map(([k, text, about], i) =>
        catalog.units[u.row].wild && k !== "water" ? null : (
          <Meter
            key={k}
            name={catalog.goods[i]}
            value={u[k]}
            text={text}
            tone={k}
            title={`${about} It has ${percent(u[k])} of a full load.`}
          />
        ),
      )}
    </div>
  );
}

/** The dump that feeds it. */
function Source({ u }: { u: Unit }) {
  const desk = useDesk();
  const dump = desk.session.dumps.get(u.dump);
  if (!dump)
    return (
      <p className="bad row">
        <TriangleAlert size={14} /> Out of reach of any dump
      </p>
    );
  return (
    <Tip text={`This dump feeds it. It holds ${tons(dump.fuel)} of fuel for ${dump.units} units. Open it.`}>
      <button className="link source" onClick={() => desk.pickDump(dump.id)}>
        Dump {whereabouts(desk.session, dump)}
      </button>
    </Tip>
  );
}

/** What it does now, where that takes it, and when it gets there. */
function Status({ u }: { u: Unit }) {
  const desk = useDesk();
  const { session } = desk;
  const { catalog } = session;
  const grid = useMemo(() => new Grid(catalog), [catalog]);
  const state = catalog.states[u.state];
  const last = u.last >= 0 ? u.last : u.goal;
  // The way is worked out again only when it enters another hex.
  const effort = useMemo(
    () => (last >= 0 && last !== u.hex ? session.core.plan(u.id, last)?.effort : undefined),
    [session, u.id, u.hex, last],
  );
  // The fight has its own place, just below.
  if (session.fightOf(u)) return null;
  if (session.fleeing(u))
    return <p className="status bad">{catalog.units[u.row].wild ? "Running" : "Falling back"}</p>;
  if (u.lift >= 0) {
    const [x, z] = grid.centre(u.lift);
    const to = whereabouts(session, { x, z }).replace(/^(at|near) /, "");
    return (
      <Tip text="Look at where they take it. No goods fly to any dump until all of it is there.">
        <button className="status" onClick={() => desk.goTo(x, z)}>
          <span>
            {session.hud.heliSky > 0 ? `Flying to ${to}` : `Waits for the sky to clear, bound for ${to}`}
          </span>
          <small>{percent(u.lifted)}</small>
        </button>
      </Tip>
    );
  }
  const tone = ["noFuel", "noWater", "broken"].includes(state) ? "bad" : "";
  const more = `${u.wait > 0 ? `, ${Math.ceil(u.wait)} s` : ""}${u.dug > 1 ? ", well dug in" : u.dug > 0 ? ", dug in" : ""}`;
  if (effort === undefined)
    return (
      <p className={`status ${tone}`}>
        {STATES[state]}
        {more}
      </p>
    );
  const [x, z] = grid.centre(last);
  const pace = u.allowance * (u.pace ? catalog.push : 1);
  const to = whereabouts(session, { x, z }).replace(/^(at|near) /, "");
  return (
    <Tip text="Look at where it is going">
      <button className={`status ${tone}`} onClick={() => desk.goTo(x, z)}>
        <span>
          {state === "moving" ? `Moving to ${to}` : `${STATES[state]}, bound for ${to}`}
          {more}
        </span>
        <small>{days(effort / pace)}</small>
      </button>
    </Tip>
  );
}

/** What its commander was given to do and why they do what they do, when they act by themselves. */
function Commander({ u }: { u: Unit }) {
  const desk = useDesk();
  const { session } = desk;
  const grid = useMemo(() => new Grid(session.catalog), [session.catalog]);
  if (!u.delegated && !session.watching) return null;
  const mind = (session.watching ? desk.minds() : session.minds()).find((m) => m.side === u.side);
  const note = mind?.notes.find((n) => n.id === u.id);
  if (!mind || !note) return null;
  const [does, why] = thought(session, grid, note);
  const reason = given(session, mind, note);
  return (
    <div className="commander">
      <p>
        <small>Task</small>
        <span>
          {task(session, grid, u.side, note.task, note.hex)}{" "}
          {note.task !== note.hex && <Way grid={grid} from={note.hex} to={note.task} />}
          {reason && <small>{reason}</small>}
        </span>
      </p>
      <p>
        <small>Decides</small>
        <span>
          {does}
          {why && <small>{why}</small>}
        </span>
      </p>
    </div>
  );
}

/** Days ahead that a unit is told of what is coming for it. */
const AHEAD = 28;
/** New tanks, or orders for another front, once they are near. */
function Coming({ kind }: { kind: UnitKind }) {
  const { catalog, scene, hud } = useDesk().session;
  const near = (stage: number) => stage > hud.stage && dayOf(stage) - dayOf(hud.stage) <= AHEAD;
  const on = (stage: number) => dayName(scene.from, dayOf(stage), { day: "numeric", month: "long" });
  const tanks = kind.rearm.find(([stage]) => near(stage));
  return (
    <>
      {near(kind.leaves) && (
        <p className="dim">Leaves for another front on {on(kind.leaves)}, or when it is out of the fight.</p>
      )}
      {tanks && (
        <p className="dim">
          New tanks on {on(tanks[0])}: {catalog.tanks[tanks[1]]}.
        </p>
      )}
    </>
  );
}

/** The last few things that happened to it. */
function Recent({ id }: { id: number }) {
  const desk = useDesk();
  const own = desk.log.entries.filter((e) => e.text.includes(mention(id))).slice(-RECENT);
  if (!own.length) return null;
  return (
    <section className="recent">
      <h3>Lately</h3>
      <Entries entries={own.reverse().map((e) => seenBy(e, id))} />
    </section>
  );
}

/** From which morale of its own a unit has been called what. */
const GRADES = [
  [2.5, "Veteran"],
  [1.5, "Seasoned"],
  [-0.5, "Trained"],
  [-9, "Inexperienced"],
] as const;
/** Traits by name, each with what it does. */
function Traits({ rows }: { rows: number[] }) {
  const { traits } = useDesk().session.catalog;
  return rows.map((i) => (
    <Tip key={i} text={traits[i].about}>
      <span tabIndex={0}>{traits[i].name}</span>
    </Tip>
  ));
}
/** What it is known for. */
function Known({ kind, u }: { kind: UnitKind; u: Unit }) {
  if (kind.wild) return null;
  const own = u.morale + u.learned;
  const grade = GRADES.find(([from]) => own >= from)![1];
  const gained =
    u.learned >= 0.05 ? ` ${u.learned.toFixed(1)} of it was gained in fights. New men thin that out.` : "";
  return (
    <p className="known">
      <Tip text={`Morale of its own: ${own.toFixed(1)}.${gained}`}>
        <span tabIndex={0}>{grade}</span>
      </Tip>
      <Traits rows={kind.traits} />
    </p>
  );
}
/** The commander of its whole side, and what holds for every unit under that command. */
function Chief({ u }: { u: Unit }) {
  const { session } = useDesk();
  const rows = session.catalog.leads[u.side];
  const chief = personIn(session.scene.key, u.side ? "commonwealth" : "axis", today(session));
  if (!rows.length || !chief) return null;
  return (
    <p className="known chief">
      <Tip text="Commands the whole side. This holds for all its units.">
        <span tabIndex={0}>{chief.name}</span>
      </Tip>
      <Traits rows={rows} />
    </p>
  );
}

/** Who leads it, beside its name. A battlegroup has only an officer nobody wrote down. */
function Leader({ kind, u, children }: { kind: UnitKind; u: Unit; children: ReactNode }) {
  const { session } = useDesk();
  const { scene, catalog } = session;
  const who = leaderOf(scene.key, kind, u, today(session));
  return (
    <header className="leader">
      <Drape kind={kind} />
      <Portrait of={who} size="small" bird={kind.wild} />
      <div>
        {children}
        <Known kind={kind} u={u} />
        {who && (
          <p className="dim who">
            <span>
              <Rank
                rank={who.rank}
                nation={
                  u.led > 0
                    ? "german"
                    : kind.nation === "soviet" && scene.from > "1946"
                      ? "sovietlate"
                      : kind.nation
                }
                flag={flagOf(kind)}
              />{" "}
              {who.rank}
            </span>
            <span>
              {who.name} <Wiki page={PERSON_PAGES[who.name]} /> <Errata of={who.name} />
            </span>
          </p>
        )}
        {who && !u.group && kind.chief.length > 0 && (
          <p className="known">
            <Traits rows={kind.chief} />
          </p>
        )}
        {u.led > 0 && <p className="good">Morale +{catalog.rommel}, acts on orders at once</p>}
      </div>
    </header>
  );
}

/** A small live view that follows the unit. A click takes the map there. */
function Live({ u }: { u: Unit }) {
  const desk = useDesk();
  const frame = useRef<HTMLCanvasElement>(null);
  const { id } = u;
  const where = whereabouts(desk.session, u);
  useEffect(() => {
    desk.pip("unit", frame.current, { unit: id });
    return () => desk.pip("unit", null);
  }, [desk, id]);
  return (
    <Tip text="Look at it" keys="C">
      <button className="view" onClick={() => desk.goTo(u.x, u.z, 16)}>
        <canvas ref={frame} className="pip live" />
        <span>{where.charAt(0).toUpperCase() + where.slice(1)}</span>
      </button>
    </Tip>
  );
}

/** Its name. The last word stays on one line with the marks behind it. */
function Title({ kind, u }: { kind: UnitKind; u: Unit }) {
  const { session } = useDesk();
  const own = native(session, u.id);
  const english = fullName(session, u.id);
  // Arabic runs the other way, and stays in one piece.
  const words = own?.lang === "ar" ? [own.text, ""] : (own?.text ?? english).split(" ");
  const last = words.pop();
  return (
    <h2>
      <bdi lang={own?.lang}>{words.join(" ")}</bdi>{" "}
      <span className="nowrap">
        <bdi lang={own?.lang}>{last}</bdi>{" "}
        {!u.group && <Wiki page={unitPage(session.theatre.key, kind.name)} />}{" "}
        {!u.group && <Errata of={kind.name} at={session.theatre.key} />}
      </span>
      <InEnglish id={u.id} />
    </h2>
  );
}

export function UnitCard() {
  const desk = useDesk();
  const { session } = desk;
  const { catalog } = session;
  const units = desk.units;
  if (units.length > 1) return <GroupCard />;
  const u = units[0] ?? session.units.get(desk.picked[0] ?? -1);
  if (!u) return null;
  const kind = catalog.units[u.row];
  // What we know in full: our own, or everyone for a watcher.
  if (u.fuel < 0)
    return (
      <section className={`card ${kind.nation}`}>
        <Leader kind={kind} u={u}>
          <Title kind={kind} u={u} />
        </Leader>
        <p className="dim">{u.seen ? "Enemy" : `Enemy, last seen ${whereabouts(session, u)}`}</p>
        {u.seen > 0 && <FightBrief u={u} />}
        {u.seen > 0 && <Live u={u} />}
        {u.scouted > 0 && <p className="good">Counted by a patrol</p>}
        <Force u={u} exact={u.scouted > 0} />
        {u.seen > 0 && <Strike id={u.id} />}
        <Shell hex={u.hex} />
        <Recent id={u.id} />
      </section>
    );
  if (u.fake)
    return (
      <section className={`card ${kind.nation}`}>
        <h2>
          <UnitName id={u.id} />
          <InEnglish id={u.id} />
        </h2>
        <p className="dim">
          Canvas and wood. The enemy sees a tank battalion here, until a patrol or an attack comes close.
        </p>
        <Live u={u} />
      </section>
    );
  const { territory } = session;
  const span = catalog.best - catalog.brokenAt;
  const shaky = u.cohesion < catalog.brokenAt * 0.45;
  const spent = u.effort / u.allowance;
  return (
    <section className={`card ${kind.nation}`}>
      <Delegate />
      <Leader kind={kind} u={u}>
        <Title kind={kind} u={u} />
      </Leader>
      <Chief u={u} />
      <Status u={u} />
      <AtWork u={u} />
      {u.train > 0 && (
        <p className="dim">
          {catalog.tunnels.side === u.side
            ? "In a tunnel. The enemy does not see it."
            : territory.terrain[territory.grid.at(u.x, u.z)]
              ? "On a train. It marches on from the station."
              : "On board ship. It goes ashore where it lands."}
        </p>
      )}
      {u.green > 0 && (
        <p className="dim">
          Still green. {u.green >= 0.95 ? "A point" : `${percent(u.green)} of a point`} of morale to gain by
          resting in a big town far from the enemy.
        </p>
      )}
      <Commander u={u} />
      <FightBrief u={u} />
      {!session.watching && <Orders units={units} />}
      <Live u={u} />
      <Force u={u} exact />
      {!isWild(session) && <Worth u={u} />}
      <Meter
        name="Cohesion"
        value={(u.cohesion - catalog.brokenAt) / span}
        zero={-catalog.brokenAt / span}
        text={`${u.cohesion > 0 ? "+" : ""}${Math.round(u.cohesion)}`}
        tone={shaky ? "ammo" : ""}
        title={`How well it holds together. At ${catalog.brokenAt} it ${kind.wild ? "leaves the district for good" : "breaks"}. Rest brings it back.`}
      />
      <Meter
        name="Effort left"
        value={1 - spent}
        text={`${Math.round(u.allowance - u.effort)}`}
        tone={spent > 0.9 ? "ammo" : ""}
        title="Moving and fighting use it up, and it comes back with time. Going below zero costs cohesion."
      />
      <Goods u={u} />
      {!kind.wild && <Source u={u} />}
      {u.jam > 0 && <p className="bad">Jammed, for about {Math.ceil(u.jam)} s</p>}
      <Coming kind={kind} />
      <Recent id={u.id} />
    </section>
  );
}
