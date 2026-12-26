// A unit's name, in the language that the player chose for names.
import { native } from "../data/native.ts";
import { fullName } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";

/** `bdi` lets a long name wrap, and keeps Arabic from turning round what stands beside it. */
function Name({ id, tip }: { id: number; tip?: boolean }) {
  const { session, settings } = useDesk();
  const own = native(session, id);
  const english = fullName(session, id);
  if (!own) return <bdi>{english}</bdi>;
  const name = <bdi lang={own.lang}>{own.text}</bdi>;
  return tip && !reads(settings.language, own.lang) ? <Tip text={english}>{name}</Tip> : name;
}
/** Whoever plays in a language needs no English for its names. */
const reads = (language: string, lang: string) => lang.split("-")[0] === language;
/** The name, with the English one as its tooltip. */
export const UnitName = ({ id }: { id: number }) => <Name id={id} tip />;
/** The English name under the other one, if that is shown. */
export function InEnglish({ id }: { id: number }) {
  const { session, settings } = useDesk();
  const own = native(session, id);
  return (
    own && !reads(settings.language, own.lang) && <small className="english">{fullName(session, id)}</small>
  );
}
/** The first lines of a tooltip about a unit. */
export function TipName({ id }: { id: number }) {
  return (
    <div>
      <b>
        <Name id={id} />
      </b>
      <InEnglish id={id} />
    </div>
  );
}
