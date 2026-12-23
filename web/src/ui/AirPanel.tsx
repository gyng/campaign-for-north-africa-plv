import { Minus, Plus } from "lucide-react";
import { MISSIONS } from "../data/words.ts";
import { JOBS, effect } from "./air.ts";
import { Delegate } from "./Delegate.tsx";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { Raiders } from "./Coast.tsx";

export function AirPanel() {
  const desk = useDesk();
  const { hud, catalog } = desk.session;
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
                <b>Now:</b> {effect(catalog, k, hud[k])}.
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
      <Raiders />
    </section>
  );
}
