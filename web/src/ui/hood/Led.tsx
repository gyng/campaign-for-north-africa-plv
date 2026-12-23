// A unit's commander: the face, or a drawn officer where there is no photograph.
import type { Unit } from "../../sim/session.ts";
import { today } from "../../data/words.ts";
import { useDesk } from "../desk.ts";
import { Portrait, leaderOf } from "../Portrait.tsx";

export function Led({ u }: { u: Unit }) {
  const { session } = useDesk();
  const { catalog, scene } = session;
  const who = leaderOf(scene.key, catalog.units[u.row], u, today(session));
  return (
    <span className="face">
      <Portrait of={who} size="tiny" />
    </span>
  );
}
