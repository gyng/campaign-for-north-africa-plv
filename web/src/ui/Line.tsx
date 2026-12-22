// Trouble with the line to the other player, under the date.
import { useDesk } from "./desk.ts";

/** Seconds that a turn may be late before anybody is told. */
const LATE = 1.5;

export function Line() {
  const desk = useDesk();
  const { duel, session } = desk;
  if (!duel.playing || session.over) return null;
  const { broken } = duel;
  const what = broken
    ? "The two maps no longer match. This should not happen."
    : duel.over
      ? duel.over
      : !duel.live
        ? "Your line is down. Calling again."
        : !duel.here
          ? "The other player has dropped out. The war waits."
          : duel.held === duel.side
            ? "Your computer or line is slow. The war waits for you."
            : duel.held >= 0
              ? "The other player's computer or line is slow. The war waits."
              : session.late > LATE
                ? "Nothing comes from the room."
                : null;
  if (!what) return null;
  const free = broken || duel.over || !duel.here;
  return (
    <div id="line" role="status">
      <p>{what}</p>
      {free && (
        <button className="big" onClick={() => duel.alone()}>
          Play on against the computer
        </button>
      )}
    </div>
  );
}
