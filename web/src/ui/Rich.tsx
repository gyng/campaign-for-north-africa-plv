// Text that names units: each name comes with a small counter.
import { fullName } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { sign } from "./sign.ts";

/** Writes out every `{id}` that `mention` left in a text. */
export function Rich({ text }: { text: string }) {
  const { session, settings } = useDesk();
  return text.split(/(\{\d+\})/).map((part, i) => {
    const id = /^\{(\d+)\}$/.exec(part)?.[1];
    if (!id) return part;
    return (
      // The parts of one sentence never change places.
      // oxlint-disable-next-line react/no-array-index-key
      <span key={i} className="unit-name">
        {/* Our own drawing, with nothing in it that anybody typed. */}
        <span dangerouslySetInnerHTML={{ __html: sign(session, Number(id), settings.signs) }} />
        {fullName(session, Number(id))}
      </span>
    );
  });
}
