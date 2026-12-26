// A unit's name, in the language that the player chose for names.
import { native } from "../data/native.ts";
import { fullName } from "../data/words.ts";
import { useDesk } from "./desk.ts";

/** `bdi` lets a long name wrap, and keeps Arabic from turning round what stands beside it. The English name is the tooltip. */
export function UnitName({ id }: { id: number }) {
  const { session } = useDesk();
  const own = native(session, id);
  const english = fullName(session, id);
  if (!own) return <bdi>{english}</bdi>;
  return (
    <bdi lang={own.lang} title={english}>
      {own.text}
    </bdi>
  );
}
/** The English name under the other one, if that is shown. */
export function InEnglish({ id }: { id: number }) {
  const { session } = useDesk();
  return native(session, id) && <small className="english">{fullName(session, id)}</small>;
}
/** The first lines of a tooltip about a unit. */
export function TipName({ id }: { id: number }) {
  return (
    <div>
      <b>
        <UnitName id={id} />
      </b>
      <InEnglish id={id} />
    </div>
  );
}
