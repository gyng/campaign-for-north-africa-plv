// Everything that happened in a war, for the log. A fight is one line, however many rounds it has.
import type { GameEvent, Session } from "../sim/session.ts";
import { isWild, shots } from "./wild.ts";
import { type News, mention, nearest, news } from "./words.ts";

export type Kind = "fights" | "supply" | "other";
export type Entry = {
  id: number;
  stage: number;
  part: number;
  kind: Kind;
  text: string;
  tone: News["tone"];
  x: number;
  z: number;
  /** The kind of event. Older saves have none. */
  type?: string;
  /** It has a place to go to. */
  at: boolean;
  /** See `News`. */
  head?: string;
  fight?: {
    hex: number;
    tick: number;
    rounds: number;
    hurt: [number, number];
    from: number[];
    to: number[];
    side?: number;
    /** The rounds, oldest first, and `rounds` says how many there were. Older saves have none. */
    rolls?: Roll[];
  };
};
/** A round of a fight: the advantage, losses in percent, and three dice from 0 to 1. Short, because saves keep it. */
export type Roll = [
  edge: number,
  costAttacker: number,
  costDefender: number,
  diceAttacker: number,
  diceDefender: number,
  diceStay: number,
  /** What the last die had to reach. When we must not know it: -1 if the defenders stood, -2 if they had to go. */
  need: number,
];
type Name = [id: number, row: number, group: number, arm: number];
export type Kept = { entries: Entry[]; names: Name[] };

const MOST = 600;
/** What the calendar tells of the weeks gone by. A long war has far more of the rest, and these must not go with it. */
export const LASTING = new Set([
  "town",
  "arrived",
  "left",
  "rearmed",
  "happened",
  "destroyed",
  "surrendered",
  "ships",
  "over",
  "quit",
]);
/** Rounds of one fight that are kept. Few last as long. */
const ROLLS = 40;
/** Ticks without a round after which a fight is over. */
const OVER = 150;
const KINDS: Record<string, Kind> = {
  retreat: "fights",
  destroyed: "fights",
  surrendered: "fights",
  quit: "fights",
  jammed: "fights",
  town: "fights",
  dumpTaken: "supply",
  dumpFounded: "supply",
  dumpBlown: "supply",
  columnLost: "supply",
  ships: "supply",
  noFuel: "supply",
  noAmmo: "supply",
  noWater: "supply",
  noFood: "supply",
  noPasta: "supply",
  portHit: "supply",
  well: "supply",
  raid: "supply",
  mines: "fights",
  fleet: "fights",
  cut: "supply",
  robbed: "supply",
  flownIn: "supply",
  helisLost: "supply",
  bombed: "fights",
  fieldHit: "fights",
  fieldLost: "fights",
  seaFight: "fights",
  shipsLost: "fights",
};
const list = (ids: number[]) =>
  ids.length ? ids.map(mention).join(ids.length > 2 ? ", " : " and ") : "An enemy unit";

/** An entry as one unit saw it: a fight says whom it met and how that went. */
export function seenBy(e: Entry, id: number): Entry {
  if (!e.fight) return e;
  const { from, to, hurt } = e.fight;
  const attacked = from.includes(id);
  const [foes, own, theirs] = attacked ? [to, hurt[0], hurt[1]] : [from, hurt[1], hurt[0]];
  const more = foes.length > 1 ? ` and ${foes.length - 1} more` : "";
  const who = foes.length ? mention(foes[0]) + more : "an enemy unit";
  const text = `Lost ${Math.round(own)}% ${attacked ? "attacking" : "to"} ${who}. They lost ${Math.round(theirs)}%.`;
  return { ...e, text };
}

export class Log {
  entries: Entry[] = [];

  hear(s: Session, e: GameEvent) {
    if (e.type === "round") return this.round(s, e);
    const n = news(s, e);
    if (n) this.add(s, { ...n, kind: KINDS[e.type] ?? "other", type: e.type });
  }
  private add(s: Session, e: Omit<Entry, "id" | "stage" | "part">) {
    const id = (this.entries.at(-1)?.id ?? 0) + 1;
    this.entries.push({ ...e, id, stage: s.hud.stage, part: s.hud.part });
    this.count();
  }
  private static passes = (e: Entry) => !e.type || !LASTING.has(e.type);
  /** Lets the oldest go. Called for every new entry, so there is never more than one too many. */
  private count() {
    if (this.entries.length <= MOST) return;
    if (this.entries.filter(Log.passes).length > MOST)
      this.entries.splice(this.entries.findIndex(Log.passes), 1);
  }
  /** What is known of the latest fight there. */
  fightAt(hex: number, side?: number) {
    return this.entries.findLast((n) => n.fight?.hex === hex && (side === undefined || n.fight.side === side))
      ?.fight;
  }
  private round(s: Session, e: GameEvent) {
    const { tick } = s.hud;
    const all = s.attackers(e);
    const side = e.rolled?.side ?? s.battles.find((b) => b.hex === e.hex)?.side ?? all[0]?.side;
    // Both sides may attack out of the same hexes.
    const from = all.filter((u) => u.side === side).map((u) => u.id);
    const to = [...s.units.values()].filter((u) => u.hex === e.hex && u.side !== side).map((u) => u.id);
    let entry = this.entries.findLast(
      (n) => n.fight?.hex === e.hex && n.fight.side === side && tick - n.fight.tick < OVER,
    );
    if (!entry?.fight) {
      const fight = { hex: e.hex, tick, rounds: 0, hurt: [0, 0] as [number, number], from, to, side };
      this.add(s, { kind: "fights", text: "", tone: "plain", x: e.x, z: e.z, at: true, fight });
      entry = this.entries[this.entries.length - 1];
    }
    const fight = entry.fight as NonNullable<Entry["fight"]>;
    fight.tick = tick;
    fight.rounds++;
    if (e.rolled) {
      const r = e.rolled;
      const short = [
        r.edge,
        r.costAttacker,
        r.costDefender,
        r.diceAttacker,
        r.diceDefender,
        r.diceStay,
        r.needStay,
      ];
      fight.rolls = [...(fight.rolls ?? []), short.map((v) => Math.round(v * 1000) / 1000) as Roll].slice(
        -ROLLS,
      );
    }
    // Each round takes its share of what the one before has left.
    fight.hurt[0] = 100 - (100 - fight.hurt[0]) * (1 - e.a / 100);
    fight.hurt[1] = 100 - (100 - fight.hurt[1]) * (1 - e.b / 100);
    fight.from = [...new Set([...fight.from, ...from])];
    fight.to = [...new Set([...fight.to, ...to])];
    const [a, d] = fight.hurt.map((v) => Math.round(v));
    const much = fight.rounds > 1 ? `${fight.rounds} rounds` : "1 round";
    if (isWild(s)) {
      entry.text = shots(list(fight.from), list(fight.to), nearest(s, e).name, fight.rounds, d);
      return;
    }
    entry.text = `${list(fight.from)} against ${list(fight.to)} near ${nearest(s, e).name}. ${much}: attackers lose ${a}%, defenders ${d}%.`;
  }

  keep(s: Session): Kept {
    return {
      entries: this.entries,
      names: [...s.names].map(([id, n]): Name => [id, n.row, n.group, n.arm]),
    };
  }
  restore(s: Session, kept: Kept | null) {
    this.entries = kept?.entries ?? [];
    for (const [id, row, group, arm] of kept?.names ?? [])
      if (!s.names.has(id)) s.names.set(id, { row, group, arm });
  }
}
