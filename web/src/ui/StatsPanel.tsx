// How the war has gone, as four small graphs that share one pointer.
import { useMemo, useState } from "react";
import { SIDES, date, sideName } from "../data/words.ts";
import { useDesk } from "./desk.ts";

const GRAPHS = [
  { name: "Force in the field", unit: "" },
  { name: "Tons in dumps", unit: " t" },
  { name: "Truck points", unit: "" },
  { name: "Towns held", unit: "" },
] as const;
const [W, H] = [250, 62];
/** Points in a line. A graph is no wider than this, however long the war. */
const POINTS = 400;
/** Moments kept in each stage. */
const EACH = 10;

export function Stats() {
  const desk = useDesk();
  const { session } = desk;
  const { hud } = session;
  const [at, point] = useState<number | null>(null);
  const moment = Math.floor(hud.tick / 60);
  // oxlint-disable-next-line exhaustive-deps
  const data = useMemo(() => session.history(), [session, moment, hud.over]);
  const wide = GRAPHS.length * 2;
  const count = data.length / wide;
  const now = Math.min(at ?? count - 1, count - 1);
  if (count < 1) return <p className="dim">Nothing to show yet</p>;
  // Not below zero, or a crumb that rounding left would show as -0. What is unknown is -1 and stays so.
  const value = (i: number, side: number, g: number) => {
    const v = data[i * wide + side * GRAPHS.length + g];
    return v > -0.5 ? Math.max(v, 0) : v;
  };
  const sides = [0, 1].filter((s) => value(0, s, 0) >= 0);
  const span = Math.max(count - 1, 1);
  const every = Math.max(1, Math.ceil(count / POINTS));
  const shown = Array.from({ length: Math.ceil(count / every) }, (_, i) => i * every);
  if (shown.at(-1) !== count - 1) shown.push(count - 1);
  return (
    <div
      className="stats"
      onPointerMove={(e) => {
        const box = e.currentTarget.querySelector("svg")?.getBoundingClientRect();
        if (box) point(Math.round(Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1) * span));
      }}
      onPointerLeave={() => point(null)}
    >
      <p className="dim">{date(now / EACH, 0, session.scene.from)}</p>
      <p className="legend">
        {sides.map((s) => (
          <span key={s} className={`side${s}`}>
            {SIDES[s]}
          </span>
        ))}
      </p>
      {GRAPHS.map(({ name, unit }, g) => {
        let most = 1;
        let any = false;
        for (let i = 0; i < count; i++)
          for (const s of sides) {
            any ||= value(i, s, g) > 0;
            most = Math.max(most, value(i, s, g));
          }
        // A war without trucks needs no graph of them.
        if (!any) return null;
        const spot = (i: number, s: number) => [(i / span) * W, H - 3 - (value(i, s, g) / most) * (H - 8)];
        const line = (s: number) =>
          shown
            .map((i) =>
              spot(i, s)
                .map((v) => v.toFixed(1))
                .join(","),
            )
            .join(" ");
        const text = sides.map(
          (s) => `${SIDES[s]} ${Math.round(value(now, s, g)).toLocaleString("en-GB")}${unit}`,
        );
        return (
          <figure key={name}>
            <figcaption>
              <span>{name}</span>
              <span>
                {sides.map((s) => (
                  <b key={s} className={`side${s}`}>
                    {Math.round(value(now, s, g)).toLocaleString("en-GB")}
                    {unit}
                  </b>
                ))}
              </span>
            </figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}: ${text.join(", ")}`}>
              <line className="base" x1={0} x2={W} y1={H - 3} y2={H - 3} />
              <line className="cross" x1={(now / span) * W} x2={(now / span) * W} y1={0} y2={H - 3} />
              {sides.map((s) => (
                <polyline key={s} className={`side${s}`} points={line(s)} />
              ))}
              {sides.map((s) => {
                const [x, y] = spot(now, s);
                return <circle key={s} className={`side${s}`} cx={x} cy={y} r={4} />;
              })}
            </svg>
          </figure>
        );
      })}
      {sides.length < 2 && <p className="dim">Theirs show when the war is over</p>}
      {/* The end of the war has a table that says it for both. */}
      {!hud.over && (
        <p className="dim">
          {Math.round(hud.lost)} points lost with whole units
          {session.watching ? ` by ${sideName(0)}, ${Math.round(hud.killed)} by ${sideName(1)}` : ""}
        </p>
      )}
    </div>
  );
}

/** How fast the player gives orders. */
export function Busy() {
  const { apm, session } = useDesk();
  if (session.watching) return null;
  const rows = [
    ["Now", apm.now],
    ["Average", apm.mean],
    ["Peak", apm.peak],
    ["Orders given", apm.orders],
  ] as const;
  return (
    <section className="busy">
      <h3>Actions a minute</h3>
      <dl>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function StatsPanel() {
  const desk = useDesk();
  return (
    <section className="card">
      <h2>Numbers</h2>
      <Stats />
      <Busy />
      <button className="link" onClick={() => desk.set({ hood: true })}>
        Under the hood
      </button>
    </section>
  );
}
