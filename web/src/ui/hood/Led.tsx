// A unit's commander: the face, or a drawn officer where there is no photograph.
import type { Unit } from "../../sim/session.ts";
import { useDesk } from "../desk.ts";
import { Portrait, leaderOf } from "../Portrait.tsx";

export function Led({ u }: { u: Unit }) {
  const { catalog, scene } = useDesk().session;
  const who = leaderOf(scene.key, catalog.units[u.row], u);
  return (
    <span className="face">
      <Portrait of={who} size="tiny" />
    </span>
  );
}
