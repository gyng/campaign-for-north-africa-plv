// Goes on with a war: the one that waits behind the menu, or the saved one.
import type { Kept } from "../data/log.ts";
import { readLog, readSave } from "../sim/save.ts";
import { placeOf } from "../sim/session.ts";
import { travel } from "../sim/travel.ts";
import type { Desk } from "./desk.ts";
import { cover, loaded, loading } from "./loading.ts";

/** The saved war, if this version still has its campaign. */
export function savedWar({ catalog }: Desk["session"]) {
  const save = readSave();
  return save && placeOf(save, catalog) >= 0 ? save : null;
}

const WAITING = "Going through the war diary";
/** Ticks from which a save takes long enough to say so: about a month of the war. */
const LONG = 8000;

export async function resume(desk: Desk, saved = desk.session.demo) {
  const { session } = desk;
  const save = saved ? savedWar(session) : null;
  if (save) {
    const scenario = placeOf(save, session.catalog);
    if (!session.core.here(scenario)) return travel({ scenario, resume: true });
    if (save.tick > LONG) {
      cover();
      await loading(0, WAITING);
      await session.loadSlowly(save, (share) => loading(share, WAITING));
      loaded();
    } else session.load(save);
    desk.clear();
    desk.log.restore(session, readLog<Kept>());
  }
  desk.set({ menu: false });
  const [unit] = session.mine;
  if (save && unit) desk.goTo(unit.x, unit.z, 34);
  if (!session.link) session.setPaused(false);
}
