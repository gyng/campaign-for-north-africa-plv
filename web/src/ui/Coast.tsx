// Warships off the coast, and small parties that go for the enemy's dumps.
import { Bomb, Ship } from "lucide-react";
import { days, shelling } from "../data/words.ts";
import type { Session } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Switch } from "./kit.tsx";

/** Hexes from the sea that the big guns reach. */
const REACH = 2;
let coast: { of: object; far: Uint8Array; stream: Uint8Array } | null = null;
function near(session: Session, hex: number) {
  if (coast?.of !== session.catalog)
    coast = {
      of: session.catalog,
      far: session.core.layer("fromSea"),
      stream: session.core.layer("stream"),
    };
  // Gunboats stay on their river.
  if (session.theatre.look === "river") return coast.stream[hex] !== 255;
  return coast.far[hex] <= REACH;
}

/** Sends the fleet to shell a place, if there is one and it can. */
export function Shell({ hex }: { hex: number }) {
  const desk = useDesk();
  const { session } = desk;
  const { hud } = session;
  if (session.watching || hud.guns <= 0 || !near(session, hex)) return null;
  const busy = !hud.atCoast && hud.sailing > 0;
  const fleet = session.catalog.things.indexOf("fleet");
  if (session.things.some((t) => t.kind === fleet && t.side === session.side && t.hex === hex))
    return <p className="dim">Our warships are shelling it.</p>;
  return (
    <button className="big" disabled={busy} onClick={() => desk.send("fleet", hex)}>
      <Ship size={15} />{" "}
      {busy
        ? "The fleet is in port"
        : session.theatre.look === "river"
          ? "Shell it from the river"
          : "Shell it from the sea"}
    </button>
  );
}
/** Sends raiders to a dump of the enemy. */
export function Raid({ dump }: { dump: number }) {
  const desk = useDesk();
  const { session } = desk;
  const { hud, catalog } = session;
  if (session.watching || hud.parties < 1) return null;
  const party = catalog.things.indexOf("party");
  const sent = session.things.find((t) => t.kind === party && t.a === dump);
  if (sent) return <p className="dim">Raiders are on their way, {days(sent.b / catalog.stageSecs)} to go.</p>;
  return (
    <button className="big" disabled={hud.ready < 1} onClick={() => desk.send("raid", dump)}>
      <Bomb size={15} /> {hud.ready < 1 ? "No raiders are ready" : "Send raiders"}
    </button>
  );
}

/** What the warships do, and who decides. */
export function Warships() {
  const desk = useDesk();
  const { session } = desk;
  const { hud, catalog } = session;
  const left = days(hud.sailing / catalog.stageSecs);
  if (hud.guns <= 0) return null;
  return (
    <>
      <h3>{session.theatre.look === "river" ? "Gunboats" : "Warships"}</h3>
      {/* Without convoys, the switch at the top of the panel is this one. */}
      {session.cargo && (
        <Switch
          name="The admiral decides"
          tip={`${shelling(session)} Shift and T.`}
          keys="Shift T"
          on={hud.autoFleet > 0}
          onChange={(on) => on && desk.send("fleet", -1)}
        />
      )}
      <p className="dim">
        {hud.atCoast
          ? `${session.theatre.look === "river" ? "Up the river" : "Off the coast"}, ${left} left`
          : hud.sailing > 0
            ? `In port, ${left} left`
            : "Ready"}
      </p>
    </>
  );
}
/** Under the aircraft: the raiders, and who decides. */
export function Raiders() {
  const desk = useDesk();
  const { hud } = desk.session;
  if (hud.parties < 1) return null;
  return (
    <>
      <h3>Raiders</h3>
      <Switch
        name="They pick their targets"
        tip="Small parties that burn supplies far behind the lines. To choose yourself, click a dump of the enemy."
        keys="Shift T"
        on={hud.autoRaids > 0}
        onChange={(on) => on && desk.send("raid", -1)}
      />
      <p className="dim">
        {hud.ready} of {hud.parties} ready
      </p>
    </>
  );
}
