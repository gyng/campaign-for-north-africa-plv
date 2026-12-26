// What each job of your aircraft brings, and how the ships have fared.
import { SIDES, days, percent, tons } from "../../data/words.ts";
import { fieldName } from "../AirWar.tsx";
import { JOBS, effect } from "../air.ts";
import { useDesk } from "../desk.ts";
import { Table } from "./Table.tsx";

export function Air() {
  const { session } = useDesk();
  const { catalog, hud, side } = session;
  const ships: [string, string][] = !session.theatre.fleet
    ? []
    : [
        ["At sea now", `${tons(hud.atSea)}, due in ${days(hud.toShips)}`],
        ["Landed so far", tons(hud.landed)],
        ["Sunk so far", tons(hud.sunk)],
        ["Sunk on the way to Tripoli", percent(hud.riskTripoli)],
        ["To Benghazi", percent(hud.riskNear)],
        ["To Tobruk", percent(hud.riskFar)],
      ];
  return (
    <div className="columns">
      <section>
        <h3>Aircraft</h3>
        <Table
          rows={[...JOBS]}
          id={(k) => k}
          columns={[
            { name: "Job", cell: (k) => catalog.missions[JOBS.indexOf(k)] },
            hud.airfields
              ? { name: "Share", number: true, cell: (k) => `${hud[k] * 10}%` }
              : { name: "Wings", number: true, cell: (k) => hud[k] },
            {
              name: "What they do",
              cell: (k) => (
                <span className="wrap">
                  {effect(
                    catalog,
                    k,
                    hud.airfields ? hud[`fly${JOBS.indexOf(k)}` as "fly0"] : hud[k],
                    hud.airWar > 0,
                    hud.airfields > 0,
                  )}
                </span>
              ),
            },
          ]}
        />
        <p className="dim">
          {hud.airfields
            ? "What they do over the front. In storms and rain, four in ten stay down."
            : `Enemy wings on cover take off ${percent(catalog.airCover)} each. In storms and rain, four in ten stay down.`}
        </p>
      </section>
      {hud.airfields > 0 && (
        <section>
          <h3>Airfields</h3>
          <Table
            rows={session.airfields.filter((f) => f.open >= 0)}
            id={(f) => f.row}
            columns={[
              { name: "Field", cell: (f) => fieldName(session, f) },
              { name: "Side", cell: (f) => SIDES[f.side] },
              { name: "Fighters", number: true, cell: (f) => Math.round(f.fighters) },
              { name: "Bombers", number: true, cell: (f) => Math.round(f.bombers) },
              { name: "Fit", number: true, cell: (f) => percent(f.open ? f.fit : 0) },
            ]}
          />
        </section>
      )}
      {side !== 1 && (
        <section>
          <h3>Ships</h3>
          <Table
            rows={ships}
            id={([k]) => k}
            columns={[
              { name: "", cell: ([k]) => k },
              { name: "", number: true, cell: ([, v]) => v },
            ]}
          />
        </section>
      )}
    </div>
  );
}
