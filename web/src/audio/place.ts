// Where a war is fought, for the sounds and lines that only fit there.
import type { Place } from "../data/barks.ts";
import type { Session } from "../sim/session.ts";

export const placeOf = (session: Session): Place => session.theatre.look;
