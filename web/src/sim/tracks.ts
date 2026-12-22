// How things have gone lately, for the small graphs. It only watches, so saves do not need it.
import type { Session } from "./session.ts";

/** Moments kept, and how many there are in a stage. */
export const [KEPT, EACH] = [40, 8];

export class Tracks {
  private rows = new Map<string, number[]>();

  clear() {
    this.rows.clear();
  }
  /** What is known now goes at the end of each row. A row that got nothing new is over. */
  note(session: Session) {
    const fresh = new Set<string>();
    const add = (key: string, value: number) => {
      const row = this.rows.get(key) ?? [];
      row.push(value);
      if (row.length > KEPT) row.shift();
      this.rows.set(key, row);
      fresh.add(key);
    };
    for (const u of session.mine) {
      add(`strength:${u.id}`, u.strength);
      add(`cohesion:${u.id}`, u.cohesion);
    }
    for (const d of session.dumps.values())
      if (session.watching || d.side === session.side)
        for (const good of ["fuel", "ammo", "stores", "water"] as const) add(`${good}:${d.id}`, d[good]);
    for (const b of session.battles) if (b.rounds) add(`edge:${b.hex}:${b.side}`, b.edge);
    for (const key of this.rows.keys()) if (!fresh.has(key)) this.rows.delete(key);
  }
  of(key: string): readonly number[] {
    return this.rows.get(key) ?? [];
  }
}
