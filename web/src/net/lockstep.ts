// The turns as they come from the room, and how fast to play them. A few are kept in hand so that a late one does
// not stop the war. How many follows from how unevenly they come: more at once when the line gets worse, fewer
// only after it has been good for a while.
import { type Given, type Order, REPORT, TURN } from "./protocol.ts";

/** Turns of which the times of arrival are kept. */
const WINDOW = 60;
/** Milliseconds without a turn that are a stop and not a bad line. */
const GAP = 1500;
/** The share of turns that must come in time. */
const USUAL = 0.94;
/** Least and most turns in hand. */
const [LEAST, MOST] = [0.4, 6];
/** How much slower or faster the war may run to get there. */
const [SLOWER, FASTER] = [0.06, 0.3];
/** Turns behind from which a page hurries. */
const BEHIND = 12;
/** Orders on their way at one time. The room holds a few hundred while its clock stands, and more wait here. */
const ON_THE_WAY = 400;

type Line = {
  order(k: number, c: Order[]): void;
  at(n: number, d: number): void;
  /** Asks for every turn after `n`. */
  from(n: number): void;
  digest(): number;
};

export class Lockstep {
  readonly side: number;
  /** The last turn played, and the last one that came. */
  done = -1;
  known = -1;
  /** Own orders that have not come back in a turn yet. */
  pending: Order[] = [];
  /** Milliseconds from an order to its turn, lately. */
  lag = 0;
  private turns = new Map<number, Given[]>();
  private late: number[] = [];
  /** Orders given so far, and those that came back. */
  private given = 0;
  private back = 0;
  /** And those that went to the room. */
  private sent = 0;
  /** Own orders met since the war was last begun. When it is played again, they came back long ago. */
  private met = 0;
  private times: number[] = [];
  private unsent = false;
  /** Rewound, and the war has not begun again. Turns that come now are kept but not played. */
  private resting = false;
  private line: Line;

  constructor(side: number, line: Line) {
    this.side = side;
    this.line = line;
  }

  order(o: Order) {
    this.pending.push(o);
    this.times.push(performance.now());
    this.given++;
    // Everything ordered in one go travels together.
    if (this.unsent) return;
    this.unsent = true;
    queueMicrotask(() => {
      this.unsent = false;
      this.send();
    });
  }
  private send() {
    const most = Math.min(this.given, this.back + ON_THE_WAY);
    if (this.sent >= most) return;
    const from = this.sent;
    this.sent = most;
    this.line.order(from, this.pending.slice(from - this.back, most - this.back));
  }
  /** The line is back, and the room has this many of our orders. The others go again. */
  again(k: number) {
    // After a reload the room knows of orders that this page does not. New ones are counted on from there.
    if (this.given < k) this.given = this.back = k;
    // A room that slept has forgotten what it had put in no turn yet. If this page has forgotten it too, it is gone.
    else if (k < this.back) [this.given, this.back] = [k + this.pending.length, k];
    this.sent = k;
    this.send();
  }
  /** Turns between the last known one and now are on their way. */
  private asking = false;
  ask() {
    this.asking = true;
    this.line.from(this.known);
  }
  hear(n: number, c: Given[] = []) {
    if (n <= this.known) return;
    // One was missed. Played without it, the two wars would part. What is asked for has this one in it too.
    if (n > this.known + 1) return void (this.asking || this.ask());
    this.known = n;
    if (c.length) this.turns.set(n, c);
    // When the clock has stood still, the old times mean nothing.
    const late = performance.now() - n * TURN;
    if (late - (this.late.at(-1) ?? late) > GAP) this.late = [];
    this.late.push(late);
    if (this.late.length > WINDOW) this.late.shift();
  }
  /** The past comes in pieces, and counts when the last one is here. */
  recall(past: readonly (readonly [number, Given[]])[], n: number, done = true) {
    for (const [at, c] of past) if (at > this.done) this.turns.set(at, c);
    if (!done) return;
    this.asking = false;
    this.known = Math.max(this.known, n);
    this.late = [];
  }
  /** Plays the war again from the first turn. */
  rewind() {
    this.done = this.known = -1;
    this.met = 0;
    this.turns.clear();
    this.late = [];
    this.resting = true;
  }
  /** The war stands at its beginning, with its past at hand. */
  wake() {
    this.resting = false;
  }

  get ready() {
    return this.known - this.done;
  }
  get behind() {
    return this.ready > BEHIND;
  }
  /** How fast to run, close to 1. */
  get rate() {
    // One very late turn is a hiccup. Waiting longer for all the others would not help.
    const late = this.late.toSorted((a, b) => a - b);
    const uneven = late.length > 1 ? (late[Math.floor((late.length - 1) * USUAL)] - late[0]) / TURN : 0;
    const want = Math.min(MOST, LEAST + uneven);
    return 1 + Math.max(-SLOWER, Math.min(FASTER, (this.ready - want) * 0.08));
  }
  /** The orders of the next turn, or nothing if it is not here. */
  take(): Given[] | null {
    if (this.resting || this.ready < 1) return null;
    const n = ++this.done;
    const c = this.turns.get(n) ?? [];
    this.turns.delete(n);
    return c;
  }
  /** One of our orders took effect. */
  settle() {
    if (++this.met <= this.back) return;
    this.pending.shift();
    this.back++;
    // A good many at a time, since the room counts messages.
    if (this.sent - this.back <= ON_THE_WAY / 2) this.send();
    const since = performance.now() - (this.times.shift() ?? 0);
    this.lag += (since - this.lag) * (this.lag ? 0.2 : 1);
  }
  played() {
    if (!this.resting && this.done >= 0 && this.done % REPORT === 0)
      this.line.at(this.done, this.line.digest());
  }
}
