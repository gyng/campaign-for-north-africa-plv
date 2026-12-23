// Goes on with a war: the one that waits behind the menu, or the saved one.
import type { Kept } from "../data/log.ts";
import { readLog, readSave } from "../sim/save.ts";
import { placeOf } from "../sim/session.ts";
import { travel } from "../sim/travel.ts";
import type { Desk } from "./desk.ts";

export function resume(desk: Desk) {
  const { session } = desk;
  const save = session.demo ? readSave() : null;
  if (save) {
    const scenario = placeOf(save, session.catalog);
    if (!session.core.here(scenario)) return travel({ scenario, resume: true });
    session.load(save);
    desk.clear();
    desk.log.restore(session, readLog<Kept>());
  }
  desk.set({ menu: false });
  const [unit] = session.mine;
  if (save && unit) desk.goTo(unit.x, unit.z, 34);
  if (!session.link) session.setPaused(false);
}
