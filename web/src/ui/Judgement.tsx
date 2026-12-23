// What a general makes of the war as a whole. Shown under the hood, and on the card of your own staff.
import type { Mind, Session } from "../sim/session.ts";
import { Meter } from "./kit.tsx";

export const points = (v: number) => Math.round(v);
/** How much stronger than a guard it must be to like a town. `GUARD` in brain.rs is the same. */
export const TOO_STRONG = 1.3;

const MOODS: Record<Mind["mood"], string> = {
  forward: "Goes forward",
  weak: "Holds its line",
  buildsUp: "Gathers strength",
  sits: "Stays where it is",
};
function because(m: Mind) {
  const [free, dare] = [points(m.free), points(m.dare)];
  if (m.mood === "sits") return "Those are its orders for now.";
  if (m.mood === "buildsUp") return "It fills up its units and dumps before the next push.";
  if (!m.dare) return "It knows of nobody in its way.";
  return m.mood === "forward"
    ? `It has ${free} attack points to spare. That is enough against the enemies it knows of, for which it asks ${dare}.`
    : `It has ${free} attack points to spare, and asks for ${dare} against the enemies it knows of.`;
}
/** How the war would end, as the campaign tells it: `end` is seen from this side. */
const endings = [3, 2, 1, -1, -2, -3];
const AND = new Intl.ListFormat("en-GB");
export function Aim({ m, session, own }: { m: Mind; session: Session; own?: boolean }) {
  const { catalog, scene } = session;
  const tell = (end: number) => scene.endings[endings.indexOf(m.side ? -end : end)];
  const list = (all: number[]) => AND.format(all.map((t) => catalog.towns[t].name));
  if (!scene.endings.length || !m.now) return null;
  return (
    <dl className="aim">
      <dt>If the war ended now</dt>
      <dd>
        <b className={m.now > 0 ? "good" : "bad"}>
          {own ? `You ${m.now > 0 ? "win" : "lose"}` : m.now > 0 ? "It wins" : "It loses"}.
        </b>{" "}
        {tell(m.now)}
      </dd>
      {m.take.length > 0 && (
        <>
          <dt>What it wants</dt>
          <dd>
            <b>{list(m.take)}.</b> Then: {tell(m.best)}
          </dd>
        </>
      )}
      {m.keep.length > 0 && (
        <>
          <dt>What it must not lose</dt>
          <dd>
            <b>{list(m.keep)}.</b> The enemy needs {m.keep.length > 1 ? "them" : "it"} to do better.
          </dd>
        </>
      )}
    </dl>
  );
}
/** Why it wants a town: for the end of the war, or on the way there. */
export function reason(m: Mind, town: number) {
  if (m.take.includes(town))
    return m.now < 0 && m.best > 0 ? "It needs it to win." : "It makes for a better end.";
  return m.take.length ? "On the way to what it needs, or worth having." : "Worth having.";
}

/** What it has, against what it asks for before it moves. */
function Confidence({ m }: { m: Mind }) {
  if (!m.dare || m.mood === "sits") return null;
  const share = m.free / m.dare;
  const word = share >= 1.5 ? "High" : share >= 1 ? "Fair" : share >= 0.7 ? "Low" : "Very low";
  return (
    <Meter
      name="Confidence"
      value={share / 2}
      zero={0.5}
      text={word}
      tone={share < 1 ? "ammo" : ""}
      title="Its attack points, against those it asks for. In the middle it has just enough."
    />
  );
}

export function Mood({ m }: { m: Mind }) {
  return (
    <div className="mood">
      <strong>{MOODS[m.mood]}</strong>
      <p>{because(m)}</p>
      <Confidence m={m} />
    </div>
  );
}
