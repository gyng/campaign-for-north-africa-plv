import { days, percent, tons } from "../data/words.ts";
import { Delegate } from "./Delegate.tsx";
import { Warships } from "./Coast.tsx";
import { useDesk } from "./desk.ts";
import { Slider } from "./kit.tsx";

export function ShipsPanel() {
  const { session } = useDesk();
  return (
    <section className="card">
      <Delegate />
      <h2>Ships</h2>
      {session.cargo && <Convoys />}
      <Warships />
    </section>
  );
}
function Convoys() {
  const desk = useDesk();
  const { session } = desk;
  const { hud, catalog, towns } = session;
  const ports = catalog.towns
    .map((t, i) => ({ ...t, ...towns[i], i }))
    .filter((t) => t.port > 0 && t.side === 0 && t.size < 4);
  const rest = 1 - towns.reduce((sum, t) => sum + t.ships, 0);
  const mix = (fuel: number, ammo: number) =>
    desk.send("mix", Math.round(fuel * 100), Math.round(Math.min(ammo, 1 - fuel) * 100));
  return (
    <>
      <p>
        {tons(hud.atSea)} due in {days(hud.toShips)}
      </p>
      {hud.landed > 0 && (
        <p className="dim">
          Last time {tons(hud.landed)} landed and {tons(hud.sunk)} sank
        </p>
      )}
      <h3>Cargo</h3>
      <Slider
        name="Fuel"
        value={hud.fuelMix}
        text={percent(hud.fuelMix)}
        onChange={(v) => mix(v, hud.ammoMix)}
      />
      <Slider
        name="Ammunition"
        value={hud.ammoMix}
        text={percent(hud.ammoMix)}
        onChange={(v) => mix(hud.fuelMix, v)}
      />
      <div className="slide">
        <span>Stores</span>
        <span className="dim">the rest</span>
        <span>{percent(hud.storesMix)}</span>
      </div>
      <h3>Ports</h3>
      {ports.map((t) => (
        <Slider
          key={t.i}
          name={t.name}
          value={t.ships}
          text={percent(t.ships)}
          onChange={(v) => desk.send("ship", t.i, Math.round(v * 100))}
        />
      ))}
      <div className="slide">
        <span>{session.theatre.edge}</span>
        <span className="dim">{percent(hud.riskTripoli)} sunk, long drive</span>
        <span>{percent(rest)}</span>
      </div>
    </>
  );
}
