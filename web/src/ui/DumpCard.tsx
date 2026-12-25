import { Bomb } from "lucide-react";
import { isDesert } from "../data/look.ts";
import { BASES, PRIORITIES, tons } from "../data/words.ts";
import { hold } from "./chain.ts";
import { Raid } from "./Coast.tsx";
import { Delegate } from "./Delegate.tsx";
import { useDesk } from "./desk.ts";
import { Choice, Icon, Meter } from "./kit.tsx";

const NEEDS = { fuel: "needFuel", ammo: "needAmmo", stores: "needStores", water: "needWater" } as const;

export function DumpCard() {
  const desk = useDesk();
  const { session } = desk;
  const { catalog } = session;
  const d = session.dumps.get(desk.dump ?? -1);
  if (!d) return null;
  const town = catalog.towns[d.town]?.name;
  const mine = d.side === session.side;
  const from = session.dumps.get(d.source);
  const source = from && (catalog.towns[from.town]?.name ?? "the dump behind it");
  return (
    <section className="card">
      <Delegate />
      <h2>
        {town
          ? `${town} ${BASES[d.base].toLowerCase()}`
          : isDesert(session.theatre.look)
            ? "Desert dump"
            : "Field dump"}
      </h2>
      {!mine && !session.watching && <p className="dim">Enemy</p>}
      {!mine && <Raid dump={d.id} />}
      {source && (
        <p className="dim">
          Trucks load at {source}. {d.have} of {d.want} columns.
        </p>
      )}
      {d.flown > 0 && (
        <p className="dim">
          {Math.max(1, Math.round(d.flown))} helicopter{d.flown < 1.5 ? "" : "s"} from{" "}
          {catalog.towns[session.dumps.get(d.flownFrom)?.town ?? -1]?.name ?? "the ships"} at work for it
        </p>
      )}
      {mine && source && hold(session, d) && <p className="bad">{hold(session, d)}</p>}
      {mine && !source && d.base === 0 && <p className="bad">No safe road to any port or depot</p>}
      {(mine || session.watching) &&
        (["fuel", "ammo", "stores", "water"] as const).map((k, i) => (
          <Meter
            key={k}
            name={catalog.goods[i]}
            value={d[k] / Math.max(d[NEEDS[k]] * 3, 250)}
            text={tons(d[k])}
            tone={k}
            title={`Units use about ${tons(d[NEEDS[k]])} every two or three days`}
          />
        ))}
      {mine && (
        <>
          <Choice
            mark="priority"
            name={session.hud.helis >= 1 ? "Trucks and helicopters for this dump" : "Trucks for this dump"}
            options={PRIORITIES}
            value={d.priority}
            onPick={(i) => desk.send("priority", d.id, i)}
          />
          <div className="icons">
            <Icon
              name="Blow it up, so the enemy gets nothing. A port stops working too"
              onClick={() => desk.send("blow", d.id) && desk.drop()}
            >
              <Bomb />
            </Icon>
          </div>
        </>
      )}
    </section>
  );
}
