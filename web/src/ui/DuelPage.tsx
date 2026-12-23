// The menu page for two players: open a room and send the link, or go into one with its code.
import { useState } from "react";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { Briefing, Campaigns, Sides, type Steps, Terms } from "./NewWar.tsx";

const CODE = /[A-HJKMNP-Z2-9]{6}$/;
export const invited = () => CODE.exec(location.hash.toUpperCase())?.[0] ?? "";

export function DuelPage({ picked, pick }: Steps) {
  const desk = useDesk();
  const { duel } = desk;
  const [side, setSide] = useState(0);
  const { clock, ruleset } = desk.settings;
  const { scenarios, theatres } = desk.session.catalog;
  /** The room may be about a campaign on another map than the one behind this page. */
  const sides = theatres[scenarios[duel.setup?.scenario ?? picked ?? 0].theatre].sides;
  const [code, setCode] = useState(invited);
  const [wrong, setWrong] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  if (duel.room) {
    const link = `${location.origin}${location.pathname}#join=${duel.room.code}`;
    return (
      <>
        <p>
          {duel.live
            ? `You play the ${sides[duel.side]}. The war starts when the other player comes.`
            : "Calling the room."}
        </p>
        <p className="code">{duel.room.code}</p>
        <button
          className="big main"
          onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}
        >
          {copied ? "Copied" : "Copy the link for them"}
        </button>
        <button className="big" onClick={() => duel.leave()}>
          Close the room
        </button>
      </>
    );
  }
  const open = async (scenario: number) => {
    setBusy(true);
    setWrong("");
    try {
      await duel.open({ scenario, ruleset, side, strict: clock === 1, build: __BUILD__ });
    } catch (e) {
      setWrong(e instanceof TypeError ? "The room server does not answer." : (e as Error).message);
    }
    setBusy(false);
  };
  const problem = wrong || duel.over;
  if (picked !== null)
    return (
      <>
        <Briefing scenario={picked} />
        <Sides scenario={picked} value={side} onPick={setSide} />
        <Terms />
        <Tip text="Either of you can stop the clock in a pausable war">
          <button className="big main" disabled={busy} onClick={() => void open(picked)}>
            Open a room
          </button>
        </Tip>
        {problem && <p className="bad">{problem}</p>}
      </>
    );
  return (
    <>
      <form
        className="join"
        onSubmit={(e) => {
          e.preventDefault();
          if (CODE.test(code)) duel.join(code);
        }}
      >
        <input
          value={code}
          maxLength={6}
          placeholder="Code"
          aria-label="Code of the room"
          autoComplete="off"
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button className={`big ${code ? "main" : ""}`} disabled={!CODE.test(code)}>
          Join
        </button>
      </form>
      {problem && <p className="bad">{problem}</p>}
      <p className="dim">Or pick a war, and send somebody the link.</p>
      <Campaigns kinds={["campaign", "skirmish"]} onPick={pick} />
    </>
  );
}
