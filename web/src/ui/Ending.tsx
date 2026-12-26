// The end of a war: who won and why, what it cost both sides, and how it went.
import { useMemo, useState } from "react";
import { SIDES, dayOf, ending, nearest, percent, sideName } from "../data/words.ts";
import { harvest, isWild } from "../data/wild.ts";
import type { Entry } from "../data/log.ts";
import type { Session, Tally } from "../sim/session.ts";
import { Colours } from "./Colours.tsx";
import { useDesk } from "./desk.ts";
import { savedWar } from "./resume.ts";
import type { Start } from "./NewWar.tsx";
import { Replay } from "./Replay.tsx";
import { Stats } from "./StatsPanel.tsx";

const COUNTED: [Tally, string][] = [
  ["towns", "Towns taken"],
  ["beaten", "Whole units lost"],
  ["retreats", "Retreats"],
  ["trucksLost", "Truck points lost"],
];

/** Both sides next to each other. */
function Table() {
  const { session } = useDesk();
  const { hud } = session;
  // Points of whole units that were lost. A watcher sees the first side as "ours".
  const own = session.side === 1 ? 1 : 0;
  const points = own ? [hud.killed, hud.lost] : [hud.lost, hud.killed];
  const rows = COUNTED.map(([key, name]): [string, number, number] => [name, hud[`${key}0`], hud[`${key}1`]]);
  if (isWild(session)) {
    const { towns } = session.catalog;
    const eaten = towns.filter((t, i) => t.wheat > 0 && session.towns[i].wheat <= 0.02).length;
    const left = Math.round(harvest(session) * 100);
    rows.splice(0, 9, ["Farms saved, farms eaten", towns.filter((t) => t.wheat > 0).length - eaten, eaten]);
    rows.push(["Wheat, in a hundred", left, 100 - left]);
  } else rows.splice(2, 0, ["Strength points lost with them", points[0], points[1]]);
  const { men } = session.catalog.scenarios[session.scenario];
  if (hud.away0 || hud.away1) rows.push(["Men taken off by ships", hud.away0 * men, hud.away1 * men]);
  return (
    <table className="tally">
      <thead>
        <tr>
          <td />
          {SIDES.map((name, s) => (
            <th key={name} scope="col">
              <img src={`./flags/${session.flags[s]}.webp`} alt="" />
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...values]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {values.map((v, s) => (
              <td key={SIDES[s]}>{Math.round(v).toLocaleString("en-GB")}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The fight that went on longest, in a line. */
function fought(session: Session, { fight, x, z }: Entry) {
  if (!fight) return "";
  const units = (n: number) => `${n} unit${n > 1 ? "s" : ""}`;
  const [a, d] = fight.hurt.map((v) => Math.round(v));
  return `The longest fight was near ${nearest(session, { x, z }).name}: ${units(Math.max(fight.from.length, 1))} against ${Math.max(fight.to.length, 1)}, for ${fight.rounds} rounds. The attackers lost ${a}%, the defenders ${d}%.`;
}

/** Campaigns where the result also asks how many were lost. */
const LOSSES_COUNT = ["grenada", "iwo", "afghan"];

export function Ending({ start, leave }: { start: Start; leave: () => void }) {
  const { session, log, apm, duel } = useDesk();
  const { hud, mine, watching } = session;
  const end = ending(session);
  const [replaying, replay] = useState(false);
  const won = watching || hud.over > 0 === (session.side === 0);
  const left = mine.reduce((sum, u) => sum + u.strength, 0) / Math.max(mine.length, 1);
  const days = dayOf(hud.stage, hud.part);
  // The fight with the most rounds, if there was one worth the name.
  const longest = log.entries.reduce<(typeof log.entries)[number] | null>(
    (best, e) => ((e.fight?.rounds ?? 0) > (best?.fight?.rounds ?? 2) ? e : best),
    null,
  );
  const { side, strict, scenario, ruleset, help, scene } = session;
  // After a war that is not saved, such as one of two players, a campaign of before may still be there.
  const saved = useMemo(() => !!savedWar(session), [session]);
  const replayAs = (as: number) => start({ side: as, strict, scenario, ruleset, help });
  const tabs = (
    <footer>
      <nav role="tablist" aria-label="The end of the war">
        {["Result", "Replay"].map((name, i) => (
          <button key={name} role="tab" aria-selected={replaying === !!i} onClick={() => replay(!!i)}>
            {name}
          </button>
        ))}
      </nav>
      <div className="row">
        {!duel.on && saved && <p className="dim">Another war replaces the campaign you have now.</p>}
        {!duel.on && !watching && (
          <button className="big" onClick={() => replayAs(1 - side)}>
            Play {sideName(1 - side)}
          </button>
        )}
        {!duel.on && (
          <button className="big" onClick={() => replayAs(side)}>
            {watching ? "Watch another" : "Play again"}
          </button>
        )}
        <button className="big main" onClick={leave}>
          Back to the menu
        </button>
      </div>
    </footer>
  );
  if (replaying)
    return (
      <div className="veil end watching">
        <Replay />
        {tabs}
      </div>
    );
  return (
    <div className="veil end">
      <Colours session={session} />
      <div className="menu">
        <h1>{end.title}</h1>
        <p className={won ? "good" : "bad"}>{end.about}</p>
        {!watching && scene.endings.length > 0 && (
          <p>
            Your goal: {scene.goal[side]}.{!LOSSES_COUNT.includes(scene.key) && " Losses do not count."}
          </p>
        )}
        <p>
          {days} days.{" "}
          {mine.length
            ? `${mine.length} ${watching ? "" : "of your "}units left, at ${percent(left)} strength.`
            : "None of your units are left."}
          {apm.orders > 0 && ` You gave ${apm.orders} orders, ${apm.mean} actions a minute.`}
        </p>
        {hud.mood >= 0 && (
          <p>
            {percent(hud.mood)} of the people are for {sideName(0)}, and {percent(hud.patience)} of the
            patience at home is left. The army from abroad lost about{" "}
            {(Math.round((hud.menLost * scene.men) / 100) * 100).toLocaleString("en-GB")} men.
          </p>
        )}
        {session.cheats.used && <p className="dim">The dev menu was used in this war.</p>}
        {longest && <p className="dim">{fought(session, longest)}</p>}
      </div>
      <Table />
      <Stats />
      {tabs}
    </div>
  );
}
