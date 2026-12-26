// The menu page for two players: open a room and send the link, or go into one with its code.
import { useState } from "react";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";
import { Briefing, CLOCKS, Campaigns, Options, Sides, type Steps, Terms } from "./NewWar.tsx";

const BOTH = ["campaign", "skirmish"] as const;
const CODE = /[A-HJKMNP-Z2-9]{6}$/;
export const invited = () => CODE.exec(location.hash.toUpperCase())?.[0] ?? "";

export function DuelPage({ picked, pick }: Steps) {
  const desk = useDesk();
  const { duel } = desk;
  const [side, setSide] = useState(0);
  const [code, setCode] = useState(invited);
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);
  /** The campaign whose options are open. */
  const [options, setOptions] = useState<number | null>(null);

  if (duel.playing) return <AtWar />;
  if (duel.room) return <Lobby />;
  const open = async (scenario: number) => {
    setBusy(true);
    setWrong("");
    const { clock, ruleset, help } = desk.terms(scenario);
    try {
      await duel.open({ scenario, ruleset, help, side, strict: clock === 1, build: __BUILD__ });
    } catch (e) {
      setWrong(e instanceof TypeError ? "The room server does not answer." : (e as Error).message);
    }
    setBusy(false);
  };
  const problem = wrong || duel.over;
  if (picked !== null && options === picked)
    return <Options scenario={picked} onDone={() => setOptions(null)} />;
  if (picked !== null)
    return (
      <>
        <Briefing scenario={picked} />
        <Sides scenario={picked} value={side} onPick={setSide} />
        <Terms scenario={picked} onOpen={() => setOptions(picked)} />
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
          if (!CODE.test(code)) return;
          duel.join(code);
          // Used up. Else the menu would open here for ever.
          history.replaceState(null, "", location.pathname + location.search);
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
      <Campaigns kinds={BOTH} onPick={pick} />
    </>
  );
}

/** The way back to a war that goes on behind the menu, and out of it. */
function AtWar() {
  const desk = useDesk();
  const [sure, ask] = useState(false);
  return (
    <>
      <p>Your war against the other player goes on.</p>
      <button className="big main" onClick={() => desk.set({ menu: false })}>
        Back to the war
      </button>
      <button className="big" onClick={() => (sure ? desk.duel.quit() : ask(true))}>
        {sure ? "Yes, end it for both" : "Leave the war"}
      </button>
    </>
  );
}

/** The room before the war: who is there, what will be played, and a button for each to say that they are ready. */
function Lobby() {
  const desk = useDesk();
  const { duel, session } = desk;
  const [copied, setCopied] = useState(false);
  const { code } = duel.room ?? {};
  if (!duel.live || !duel.setup) return <p>Calling the room.</p>;
  const { side, setup, here } = duel;
  const { scenarios, theatres, rulesets } = session.catalog;
  const war = scenarios[setup.scenario];
  const { sides, flags } = theatres[war.theatre];
  const link = `${location.origin}${location.pathname}#join=${code}`;
  const state = (s: number) => (s !== side && !here ? "Not here yet" : duel.ready[s] ? "Ready" : "Not ready");
  const mine = duel.ready[side];
  return (
    <>
      <Briefing scenario={setup.scenario} />
      <ul className="lobby">
        {[side, 1 - side].map((s) => (
          <li key={s} className={duel.ready[s] ? "ready" : ""}>
            <img src={`./flags/${flags[s]}.webp`} alt="" />
            <span>
              {s === side ? "You" : "Them"}
              <small>
                {sides[s]}. {war.goal[s]}.
              </small>
            </span>
            <b role="status">{state(s)}</b>
          </li>
        ))}
      </ul>
      <p className="dim">
        {CLOCKS[setup.strict ? 1 : 0].name}, {rulesets[setup.ruleset].name.toLowerCase()} rules
        {setup.help > 0 && `, handicap for ${sides[setup.help - 1]}`}
      </p>
      {!here && (
        <div className="invite">
          <span className="code">{code}</span>
          <button
            className="link"
            onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}
          >
            {copied ? "Copied" : "Copy the link for them"}
          </button>
        </div>
      )}
      <button className={`big ${mine ? "" : "main"}`} aria-pressed={mine} onClick={() => duel.prepare(!mine)}>
        {mine ? "Wait, not ready" : "Ready"}
      </button>
      <button className="big" onClick={() => duel.quit()}>
        {side === setup.side ? "Close the room" : "Leave the room"}
      </button>
      {mine && (
        <p className="dim">
          {here ? "It starts when they are ready too." : "It starts when they come and are ready."}
        </p>
      )}
    </>
  );
}
