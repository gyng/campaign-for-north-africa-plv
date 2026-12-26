// Whose ground each hex is, as far as you know, and what has changed hands in the last week.
import { seasonal } from "../data/words.ts";
import { Grid } from "./hex.ts";
import type { Session } from "./session.ts";

/** Hexes from a town, dump or unit at which its side no longer holds the ground. */
const HOLD = { town: 9, dump: 5, unit: 7 };
/** Looks in a stage, and stages that a change is remembered: seven days, or one season where a stage is a season. */
const [LOOKS, STAGES] = [2, 3];

type Spot = { x: number; z: number; side: number };
/** Whoever and whatever holds ground. */
export type Holders = {
  towns: readonly Spot[];
  dumps: ReadonlyMap<number, Spot>;
  units: ReadonlyMap<number, Spot>;
};

export class Territory {
  /** The side that holds each hex, or -1. */
  readonly side: Int8Array<ArrayBuffer>;
  private best: Float32Array;
  private past: Int8Array[] = [];
  private session: Session;
  readonly grid: Grid;
  readonly terrain: Uint8Array;

  constructor(session: Session) {
    this.session = session;
    this.grid = new Grid(session.catalog);
    this.terrain = session.core.layer("terrain");
    this.side = new Int8Array(this.terrain.length);
    this.best = new Float32Array(this.terrain.length);
  }

  clear() {
    this.past = [];
  }
  /** Called every tick. Now and then it keeps what it sees. */
  note(tick: number) {
    const { stageSecs, tickHz } = this.session.catalog;
    if (tick % Math.round((stageSecs * tickHz) / LOOKS) === 0) this.keep();
  }
  keep() {
    this.look();
    this.past.push(this.side.slice());
    if (this.past.length > LOOKS * (seasonal() ? 1 : STAGES) + 1) this.past.shift();
  }
  /** Every hex goes to the side with the nearest hold on it, now or in a film of the war. */
  look(now: Holders = this.session) {
    const { side, best, terrain } = this;
    side.fill(-1);
    best.fill(1);
    for (const t of now.towns) this.spread(t.x, t.z, t.side, HOLD.town);
    for (const d of now.dumps.values()) this.spread(d.x, d.z, d.side, HOLD.dump);
    for (const u of now.units.values()) this.spread(u.x, u.z, u.side, HOLD.unit);
    for (let h = 0; h < side.length; h++) if (!terrain[h]) side[h] = -1;
  }
  /** Whether a hex was the other side's a week ago, or when the war began. */
  taken(hex: number) {
    const was = this.past[0]?.[hex] ?? -1;
    return was >= 0 && this.side[hex] >= 0 && was !== this.side[hex];
  }
  /** Square kilometres that a side has taken in that time and still holds. */
  area(side: number) {
    let n = 0;
    for (let h = 0; h < this.side.length; h++) if (this.side[h] === side && this.taken(h)) n++;
    return n * this.session.catalog.hexKm ** 2 * Math.sqrt(0.75);
  }
  private spread(x: number, z: number, whose: number, reach: number) {
    const { grid, side, best } = this;
    for (let r = Math.floor((z - reach) / grid.row); r <= (z + reach) / grid.row; r++)
      for (let c = Math.floor(x - reach) - 1; c <= x + reach; c++) {
        const h = grid.hex(c, r);
        if (h < 0) continue;
        const far = Math.hypot(c + 0.5 * (r & 1) - x, r * grid.row - z) / reach;
        if (far >= best[h]) continue;
        best[h] = far;
        side[h] = whose;
      }
  }
}
