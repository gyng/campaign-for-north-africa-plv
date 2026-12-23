// The whole war once it is over, to look at again: where everybody was, who held what, and what happened when.
import { sideName } from "../data/words.ts";
import type { Session } from "./session.ts";

/** A unit in a still. The order of the sim's `FILM`. */
export type Extra = {
  id: number;
  row: number;
  group: number;
  side: number;
  arm: number;
  x: number;
  z: number;
  share: number;
};
type Still = { time: number; units: Map<number, Extra>; fights: number[]; owner: number[] };
/** Something worth a mark on the line of time. */
export type Turn = { time: number; text: string; side: number; big: boolean; x: number; z: number };

export class Film {
  readonly stills: Still[] = [];
  readonly turns: Turn[] = [];
  /** How much of the towns' worth the first side holds at each still, 0 to 1. */
  readonly balance: number[] = [];
  /** The ground that anybody ever stood on. */
  readonly bounds = { left: Infinity, right: -Infinity, top: Infinity, low: -Infinity };
  /** In stages. */
  readonly start: number;
  readonly end: number;

  constructor(session: Session) {
    const data = session.core.view("film");
    const { grid } = session.territory;
    const { towns, units } = session.catalog;
    const [many, places] = data;
    let at = 2;
    for (let i = 0; i < many; i++) {
      const still: Still = { time: data[at++], units: new Map(), fights: [], owner: [] };
      for (let n = data[at++]; n > 0; n--) {
        const [id, row, group, side, arm, hex, share] = data.subarray(at, (at += 7));
        const [x, z] = grid.centre(hex);
        const { bounds } = this;
        bounds.left = Math.min(bounds.left, x);
        bounds.right = Math.max(bounds.right, x);
        bounds.top = Math.min(bounds.top, z);
        bounds.low = Math.max(bounds.low, z);
        still.units.set(id, { id, row, group, side, arm, x, z, share });
      }
      const fights = data[at++];
      still.fights = Array.from(data.subarray(at, (at += fights)));
      still.owner = Array.from(data.subarray(at, (at += places)));
      this.stills.push(still);
    }
    this.start = this.stills[0]?.time ?? 0;
    this.end = this.stills.at(-1)?.time ?? 0;

    const weight = towns.map((t) => t.size ** 2);
    const all = weight.reduce((a, b) => a + b, 0);
    this.stills.forEach((still, i) => {
      this.balance.push(still.owner.reduce((sum, o, t) => sum + (o === 0 ? weight[t] : 0), 0) / all);
      const before = this.stills[i - 1];
      if (!before) return;
      const { time } = still;
      still.owner.forEach((side, t) => {
        if (side === before.owner[t] || side > 1) return;
        const [x, z] = grid.centre(towns[t].hex);
        const who = sideName(side);
        const text = `${who[0].toUpperCase()}${who.slice(1)} ${who === "the Allies" ? "take" : "takes"} ${towns[t].name}.`;
        this.turns.push({ time, text, side, big: towns[t].size > 2, x, z });
      });
    });
    // Whoever is in one still and not in the next was lost, unless orders took it away.
    this.stills.forEach((still, i) => {
      const before = this.stills[i - 1];
      for (const u of before?.units.values() ?? []) {
        const { leaves, name } = units[u.row];
        if (still.units.has(u.id) || u.group || (leaves && still.time >= leaves)) continue;
        this.turns.push({ ...u, time: still.time, text: `${name} is lost.`, side: 1 - u.side, big: false });
      }
    });
    this.turns.sort((a, b) => a.time - b.time);
  }
  /** The last still at this time. */
  private before(time: number) {
    let [low, high] = [0, this.stills.length - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.stills[middle].time <= time) low = middle;
      else high = middle - 1;
    }
    return low;
  }
  /** Everybody at any time. Between two stills they are on their way. */
  at(time: number) {
    const i = this.before(time);
    const [from, to] = [this.stills[i], this.stills[Math.min(i + 1, this.stills.length - 1)]];
    const t = to.time > from.time ? Math.min((time - from.time) / (to.time - from.time), 1) : 0;
    const units = [...from.units.values()].map((u) => {
      const next = to.units.get(u.id);
      // Far off in one go is another front, or a ship. Nobody slides over the whole map.
      if (!next || Math.hypot(next.x - u.x, next.z - u.z) > 12) return u;
      return { ...u, x: u.x + (next.x - u.x) * t, z: u.z + (next.z - u.z) * t };
    });
    return { still: i, units, fights: from.fights, owner: from.owner };
  }
}
