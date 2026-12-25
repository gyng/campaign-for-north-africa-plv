// The campaign page's map of the world, with a frame round each country that has a war to play.
import { FRAME, INSET, TALL, WIDE, spot } from "../data/atlas.ts";
import { COASTS, FAR_COASTS } from "../data/coasts.ts";
import type { Catalog } from "../sim/core.ts";

/** Lines of the net, every so many degrees. */
const NET = 20;
const steps = (from: number, to: number) => {
  const first = Math.ceil(from / NET) * NET;
  return Array.from({ length: Math.floor((to - first) / NET) + 1 }, (_, i) => first + i * NET);
};
const [WEST, SOUTH, EAST, NORTH] = FRAME;
/** A small country still needs a frame that can be seen and clicked, in units of the drawing. */
const LEAST = 34;

/** Where a name goes that has a neighbour below its frame: Kyushu, Malaya, North Africa, and the three in the west of Europe. */
const BESIDE: Partial<Record<string, "up" | "west" | "east" | "east clear">> = {
  korea: "up",
  vietnam: "up",
  falklands: "up",
  holland: "up",
  gulf: "up",
  normandy: "west",
  fulda: "east",
  // The island lies on the corner of Malaya, whose name ends where this one begins.
  malaya: "west",
  island: "east clear",
};
export function WorldMap({
  catalog,
  shown,
  value,
  onPick,
  onHover,
}: {
  catalog: Catalog;
  /** Theatres with something to play. */
  shown: number[];
  value: number | null;
  onPick: (theatre: number) => void;
  onHover: (theatre: number) => void;
}) {
  return (
    <div className="world" role="radiogroup" aria-label="Where">
      <svg viewBox={`0 0 ${WIDE} ${TALL}`} aria-hidden="true">
        <path className="coast wide" d={COASTS} />
        <path className="coast" d={COASTS} />
        <path className="land" d={COASTS} />
        <g className="net">
          {steps(WEST, EAST).map((lon) => (
            <line key={lon} x1={spot(lon, 0)[0]} x2={spot(lon, 0)[0]} y1={0} y2={TALL} />
          ))}
          {steps(SOUTH, NORTH).map((lat) => (
            <line key={lat} x1={0} x2={WIDE} y1={spot(0, lat)[1]} y2={spot(0, lat)[1]} />
          ))}
        </g>
        <clipPath id="far-south">
          <rect x={INSET.at[0]} y={INSET.at[1]} width={INSET.wide} height={INSET.tall} rx={3} />
        </clipPath>
        <g className="inset">
          <rect x={INSET.at[0]} y={INSET.at[1]} width={INSET.wide} height={INSET.tall} rx={3} />
          <path className="land" d={FAR_COASTS} clipPath="url(#far-south)" />
        </g>
      </svg>
      {shown.map((t) => {
        const { key, name, frame } = catalog.theatres[t];
        const [left, bottom] = spot(frame[0], frame[1]);
        const [right, top] = spot(frame[2], frame[3]);
        const [wide, tall] = [Math.max(right - left, LEAST), Math.max(bottom - top, LEAST)];
        const wars = catalog.scenarios.filter((s) => s.theatre === t && s.kind === "campaign");
        const years = wars.flatMap((s) => [s.from.slice(0, 4), s.to.slice(0, 4)]).toSorted();
        const [first, last] = [years[0], years[years.length - 1]];
        return (
          <button
            key={name}
            role="radio"
            className={BESIDE[key] ?? ""}
            aria-checked={t === value}
            onClick={() => onPick(t)}
            onPointerEnter={() => onHover(t)}
            onFocus={() => onHover(t)}
            style={{
              left: `${(((left + right) / 2 - wide / 2) / WIDE) * 100}%`,
              top: `${(((top + bottom) / 2 - tall / 2) / TALL) * 100}%`,
              width: `${(wide / WIDE) * 100}%`,
              height: `${(tall / TALL) * 100}%`,
            }}
          >
            <span>
              <b>{name}</b>
              <small>{first === last ? first : `${first} to ${last}`}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
