// Who a line is about: a side by its flag, and a unit by its counter.
import { bothNames } from "../../data/native.ts";
import { SIDES } from "../../data/words.ts";
import { useDesk } from "../desk.ts";
import { signFor } from "../sign.ts";

export function Pennant({ side }: { side: number }) {
  const { flags } = useDesk().session.theatre;
  return <img className="pennant" src={`./flags/${flags[side]}.webp`} alt={SIDES[side]} />;
}

/** A unit that needs no full name, because the counter says what it is. */
export function Name({
  of,
  text,
}: {
  of: { id: number; row: number; group: number; arm: number };
  text: string;
}) {
  const { session, settings } = useDesk();
  return (
    <span className="unit-name" title={bothNames(session, of.id)}>
      <span dangerouslySetInnerHTML={{ __html: signFor(session, of, settings.signs) }} />
      {text}
    </span>
  );
}
