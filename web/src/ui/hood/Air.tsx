// What each job of your aircraft brings, and how the ships have fared.
import { days, percent, tons } from "../../data/words.ts";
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
            { name: "Wings", number: true, cell: (k) => hud[k] },
            {
              name: "What they do",
              cell: (k) => <span className="wrap">{effect(catalog, k, hud[k], hud.airWar > 0)}</span>,
            },
          ]}
        />
        <p className="dim">
          Enemy wings on cover take off {percent(catalog.airCover)} each. In storms and rain, four in ten stay
          down.
        </p>
      </section>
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
