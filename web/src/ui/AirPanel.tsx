import { Minus, Plus } from "lucide-react";
import { bothNames } from "../data/native.ts";
import { MISSIONS, shortName } from "../data/words.ts";
import { JOBS, effect } from "./air.ts";
import { AirWar } from "./AirWar.tsx";
import { Delegate } from "./Delegate.tsx";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { Raiders } from "./Coast.tsx";
import { Target } from "./Target.tsx";

/** How many there are, what they do, and whether that is enough. */
function Helicopters() {
  const { session } = useDesk();
  const { helis, heliSky, heliNeed, flownOut } = session.hud;
  if (helis < 1) return null;
  const wounded = Math.round((flownOut * session.catalog.scenarios[session.scenario].men) / 10) * 10;
  const lifted = session.mine.find((u) => u.lift >= 0);
  const sky = heliSky <= 0 ? "None can fly in this storm" : heliSky < 1 ? "Rain keeps many of them down" : "";
  return (
    <>
      <h3>Helicopters</h3>
      <p>
        {Math.floor(helis)} fit to fly{lifted && ", and all of them move "}
        {lifted && <span title={bothNames(session, lifted.id)}>{shortName(session, lifted)}</span>}
      </p>
      {sky && <p className="bad">{sky}</p>}
      {!lifted && heliSky > 0 && (
        <p className={heliNeed > 1 ? "bad" : "dim"}>
          {heliNeed > 1
            ? `The dumps lack ${heliNeed > 9 ? "far" : `${heliNeed.toFixed(1)} times`} more than they can bring soon`
            : "They bring all that the dumps lack"}
        </p>
      )}
      {wounded > 0 && (
        <Tip text="Some of the men lost in a fight are flown out, and come back to their unit over the next weeks.">
          <p tabIndex={0}>
            Wounded flown out <b>{wounded.toLocaleString("en-GB")}</b>
          </p>
        </Tip>
      )}
    </>
  );
}

export function AirPanel() {
  const desk = useDesk();
  const { hud, catalog } = desk.session;
  if (hud.airfields)
    return (
      <section className={`card airwar ${desk.bombing ? "picking" : ""}`}>
        <Delegate />
        <AirWar />
        <Raiders />
      </section>
    );
  const free = hud.wings - JOBS.reduce((sum, k) => sum + hud[k], 0);
  return (
    <section className="card">
      <Delegate />
      <h2>Aircraft</h2>
      <p className={hud.sky > 1 ? "bad" : "dim"}>
        {hud.sky > 1 ? "The weather keeps two in five on the ground" : `${free} of ${hud.wings} wings free`}
      </p>
      {JOBS.map((k, i) => (
        <div className="job" key={k}>
          <Tip
            text={
              <>
                {MISSIONS[i]}
                <br />
                <b>Now:</b> {effect(catalog, k, hud[k], hud.airWar > 0)}.
              </>
            }
          >
            <span tabIndex={0}>{catalog.missions[i]}</span>
          </Tip>
          <button
            className="icon"
            aria-label={`Fewer: ${catalog.missions[i]}`}
            disabled={hud[k] < 1}
            onClick={() => desk.send("air", i, hud[k] - 1)}
          >
            <Minus />
          </button>
          <b>{hud[k]}</b>
          <button
            className="icon"
            aria-label={`More: ${catalog.missions[i]}`}
            disabled={free < 1}
            onClick={() => desk.send("air", i, hud[k] + 1) && k === "roads" && desk.learn("wing")}
          >
            <Plus />
          </button>
        </div>
      ))}
      <Target />
      <Helicopters />
      <Raiders />
    </section>
  );
}
