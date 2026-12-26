// What the aircraft bomb, in a campaign with an air war. See bombing.rs.
import { Bomb, Info } from "lucide-react";
import { days, mention, percent } from "../data/words.ts";
import { Raid } from "./AirWar.tsx";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { Rich } from "./Rich.tsx";

const RULES =
  "Strike aircraft bomb one enemy unit, and help in fights. Units on the move lose most. Digging in, forts and towns protect. Air defences keep some of your wings in repair, and wings on cover destroy them. Without tankers, few wings reach targets far behind the front.";

/** The target, and what the enemy's guns do to the wings. */
export function Target() {
  const desk = useDesk();
  const { hud } = desk.session;
  if (!hud.airWar || !hud.wings) return null;
  return (
    <>
      <h3 className="aim">
        Target{" "}
        <Tip text={RULES}>
          <button className="link" aria-label="How bombing works">
            <Info size={15} />
          </button>
        </Tip>
      </h3>
      <p>
        {hud.target < 0 ? (
          "None in sight"
        ) : (
          <>
            <Rich text={mention(hud.target)} /> <b>−{percent(hud.harm)}</b> in {days(1)}
          </>
        )}
      </p>
      <p className="dim">{hud.chosen ? "Your choice" : "Picked by the staff"}</p>
      {hud.chosen > 0 && !desk.session.watching && (
        <button className="link" onClick={() => desk.send("bomb", -1)}>
          Let the staff pick
        </button>
      )}
      <p>
        Wings in repair <b>{percent(hud.mending)}</b>
      </p>
      <p>
        Enemy air defences <b>{percent(hud.foeFlak)}</b>
      </p>
    </>
  );
}

/** Sends the aircraft against a unit of the enemy. */
export function Strike({ id }: { id: number }) {
  const desk = useDesk();
  const { session } = desk;
  const { hud } = session;
  if (hud.airfields) return <Raid aim="unit" at={id} name="Bomb it" />;
  if (session.watching || !hud.airWar || !hud.wings) return null;
  if (hud.target === id && hud.chosen)
    return (
      <p className="dim">
        Our aircraft bomb it: −{percent(hud.harm)} in {days(1)}.{" "}
        <button className="link" onClick={() => desk.send("bomb", -1)}>
          Stop
        </button>
      </p>
    );
  return (
    <button className="big" disabled={hud.strike < 1} onClick={() => desk.send("bomb", id)}>
      <Bomb size={15} /> {hud.strike < 1 ? "No wings on strikes" : "Bomb it"}
    </button>
  );
}
