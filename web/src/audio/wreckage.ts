// Finds what has just come down on the map: houses in a town that is fought for, and roads and bridges that were blown up. The sim
// has no event for either.
import type { RUINS } from "../data/sound.ts";
import type { Session } from "../sim/session.ts";

export type Wreck = { what: keyof typeof RUINS; x: number; z: number };
/** The share of a town's houses that comes down before one is heard, and that is a whole street at once. */
const [SOME, STREET] = [0.02, 0.12];
/** Seconds between two of them, wherever they are. */
const WAIT = 5;

export class Wreckage {
  private rubble: number[] = [];
  private broken = new Set<number>();
  private wait = 0;

  /** `fresh` when the war is another one or has jumped: what lies in ruins then is no news. The most that came down first. */
  look(
    session: Pick<Session, "towns" | "things" | "catalog">,
    fresh: boolean,
    dt: number,
    near: (x: number, z: number) => number,
  ): Wreck | null {
    const { towns, things, catalog } = session;
    const kind = catalog.things.indexOf("broken");
    const gone = things.filter((t) => t.kind === kind);
    const blown = gone.filter((t) => !this.broken.has(t.hex));
    this.broken = new Set(gone.map((t) => t.hex));
    this.wait -= dt;
    if (fresh || this.rubble.length !== towns.length) {
      this.rubble = towns.map((t) => t.rubble);
      this.wait = 0;
      return null;
    }
    // Several go at once, and one bang is enough for them.
    const bridge = blown.toSorted((a, b) => near(b.x, b.z) - near(a.x, a.z))[0];
    if (bridge) return { what: "blown", x: bridge.x, z: bridge.z };
    if (this.wait > 0) return null;
    const more = towns.map((t, i) => t.rubble - this.rubble[i]);
    // The nearest of those where something came down. The others are not told later.
    const fell = towns.flatMap((t, i) => (more[i] >= SOME ? [{ t, more: more[i] }] : []));
    if (!fell.length) return null;
    const { t, more: much } = fell.toSorted((a, b) => near(b.t.x, b.t.z) - near(a.t.x, a.t.z))[0];
    for (const f of fell) this.rubble[towns.indexOf(f.t)] = f.t.rubble;
    this.wait = WAIT;
    return { what: much >= STREET ? "collapse" : "fall", x: t.x, z: t.z };
  }
}
