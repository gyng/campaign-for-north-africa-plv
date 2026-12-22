// What lies in each dump, how long it lasts, and the trucks that fill it.
import { BASES, PRIORITIES, days, tons, whereabouts } from "../../data/words.ts";
import type { Dump } from "../../sim/session.ts";
import { useDesk } from "../desk.ts";
import { Went } from "./Went.tsx";
import { type Column, Table } from "./Table.tsx";

const GOODS = [
  ["fuel", "needFuel"],
  ["ammo", "needAmmo"],
  ["stores", "needStores"],
  ["water", "needWater"],
] as const;

export function Supply() {
  const desk = useDesk();
  const { session } = desk;
  const { catalog, hud, watching, side } = session;
  const dumps = [...session.dumps.values()].filter((d) => watching || d.side === side);
  const name = (d: Dump) => {
    const town = catalog.towns[d.town]?.name;
    return town ? `${town}, ${BASES[d.base]}` : `Dump ${whereabouts(session, d)}`;
  };
  const columns: Column<Dump>[] = [
    {
      name: "Dump",
      cell: (d) => (
        <button
          onClick={() => {
            desk.set({ hood: false, menu: false });
            desk.pickDump(d.id);
            desk.goTo(d.x, d.z);
          }}
        >
          {name(d)}
        </button>
      ),
    },
    {
      name: "Filled from",
      cell: (d) => {
        const from = session.dumps.get(d.source);
        return from ? name(from) : "–";
      },
    },
    { name: "Turn for trucks", cell: (d) => PRIORITIES[d.priority]?.name ?? "–" },
    {
      name: "Columns",
      about: "Truck columns on this route, of those it could use.",
      number: true,
      cell: (d) => `${d.have} of ${d.want}`,
    },
    { name: "Units", about: "Units that draw on it.", number: true, cell: (d) => d.units },
    ...GOODS.map(([good, need], i): Column<Dump> => ({
      name: catalog.goods[i],
      about: "What lies there, and how long it lasts the units that draw on it.",
      number: true,
      cell: (d) => (
        <>
          <Went row={session.tracks.of(`${good}:${d.id}`)} text={tons} now={d[good]} />{" "}
          <span className="dim">{d[need] > 0.5 && d[good] >= 5 ? days(d[good] / d[need]) : ""}</span>
        </>
      ),
    })),
  ];
  const facts = [
    `${Math.round(hud.trucks)} truck points, ${Math.round(hud.idle)} of them idle`,
    `Each lifts ${catalog.lift} t, and ${catalog.columnTrucks} make a column`,
    `A unit draws on a dump within ${catalog.reach} points of truck effort`,
  ];
  return (
    <>
      {!watching && <p className="dim">{facts.join(". ")}.</p>}
      <Table rows={dumps} id={(d) => d.id} columns={columns} />
    </>
  );
}
