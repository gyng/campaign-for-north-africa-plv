// A war between two people: the line to the room, the two pages in step, and what they say to each other.
import type { Session } from "../sim/session.ts";
import { Lockstep } from "./lockstep.ts";
import { type FromRoom, MOST, type Ready, type Setup } from "./protocol.ts";
import { openRoom, Room, seat } from "./room.ts";

export type Said = { id: number; side: number; text: string };
/** A line of the game's own among what the players say. */
export const NOBODY = -1;
const LINES = 60;

export class Duel {
  readonly session: Session;
  room: Room | null = null;
  setup: Setup | null = null;
  side = 0;
  /** The other player is connected. */
  here = false;
  /** Our own line is up. */
  live = false;
  /** Who is ready, by side. The war starts when both are. */
  ready: Ready = [false, false];
  private started = false;
  /** Why it ended, if it did. */
  over: string | null = null;
  said: Said[] = [];
  /** False when the page leaves for another map, and will come back into the room. */
  onStart: (setup: Setup, seed: number, side: number) => boolean = () => true;
  onSaid: () => void = () => {};
  /** The two wars differ, and playing them again did not help. */
  broken = false;
  private step: Lockstep | null = null;
  /** Whose slow page the clock waits for, or -1. */
  held = -1;
  private splits = 0;
  private seed = 1;
  private begun = false;
  private touch: () => void;
  private ids = 0;

  constructor(session: Session, touch: () => void) {
    this.session = session;
    this.touch = touch;
    // A hidden page gets no frames, and the other player would wait for it. A worker's clock keeps going.
    const beat = new Blob(["setInterval(() => postMessage(0), 100)"], { type: "text/javascript" });
    const clock = new Worker(URL.createObjectURL(beat));
    clock.onmessage = () => document.hidden && this.begun && session.advance(0.1);
  }

  /** In a room, with or without the other player. */
  get on() {
    return !!this.room;
  }
  /** The war runs, and both sides are people. */
  get playing() {
    return !!this.room && this.begun;
  }
  get link() {
    return this.step;
  }

  async open(setup: Setup) {
    const code = await openRoom(setup);
    this.join(code);
  }
  /** The room this tab was in before it was loaded again. */
  get before() {
    return seat()?.code ?? null;
  }
  join(code: string) {
    this.leave();
    this.over = null;
    this.said = [];
    const room = new Room(code);
    this.room = room;
    room.onMessage = (m) => {
      this.hear(m);
      this.touch();
    };
    room.onDrop = (why) => {
      this.live = this.here = false;
      if (why) this.finish(why);
      this.touch();
    };
    room.call();
    this.touch();
  }
  say(text: string) {
    return !!this.room?.send({ t: "chat", text });
  }
  /** The room starts the war when both are. */
  prepare(on: boolean) {
    this.room?.send({ t: "ready", on });
  }
  /** Leaves by hand. Nobody would lead the other side of a war that has begun. */
  quit() {
    const { begun } = this;
    this.leave();
    if (begun) this.onQuit();
  }
  onQuit: () => void = () => {};
  /** Ends it for both. */
  leave() {
    this.said = [];
    if (!this.room) return;
    this.room.send({ t: "end" });
    this.close();
  }
  /** Plays on against the computer, when the other player has gone. */
  alone() {
    this.session.solo(1 - this.side);
    this.close();
  }

  private close() {
    this.room?.close();
    this.room = this.step = this.session.link = null;
    this.live = this.here = this.begun = this.started = this.broken = false;
    this.ready = [false, false];
    this.held = -1;
    this.splits = 0;
    this.touch();
  }
  private finish(why: string) {
    this.over = why;
    this.note(why);
    if (!this.begun) this.close();
  }
  /** A line of the game's own, for this player. */
  note(text: string) {
    this.said = [...this.said.slice(1 - LINES), { id: ++this.ids, side: NOBODY, text }];
  }
  private hear(m: FromRoom) {
    const { step } = this;
    if (m.t === "hello") {
      // Before anything is made of it: another version may have campaigns that this page has never heard of.
      const { scenarios, rulesets } = this.session.catalog;
      if (m.setup.build !== __BUILD__ || !scenarios[m.setup.scenario] || !rulesets[m.setup.ruleset])
        return this.finish("The other player has another version. Load the page again.");
      Object.assign(this, { side: m.side, setup: m.setup, seed: m.seed, live: true, here: m.here });
      Object.assign(this, { ready: m.ready, started: m.started });
      this.step ??= new Lockstep(m.side, {
        order: (k, c) => {
          for (let i = 0; i < c.length; i += MOST)
            this.room?.send({ t: "order", k: k + i, c: c.slice(i, i + MOST) });
        },
        at: (n, d) => this.room?.send({ t: "at", n, d }),
        from: (n) => this.room?.send({ t: "from", n }),
        digest: () => this.session.core.digest(),
      });
      this.step.again(m.k);
      this.step.ask();
    } else if (m.t === "past") {
      step?.recall(m.turns, m.n, m.done);
      if (m.done) this.begin();
    } else if (m.t === "peer") {
      if (this.begun && m.here !== this.here)
        this.note(m.here ? "The other player is back." : "The other player has dropped out.");
      if (!this.begun && m.here && !this.here) this.onSaid();
      this.here = m.here;
    } else if (m.t === "ready") {
      if (m.ready[1 - this.side] && !this.ready[1 - this.side]) this.onSaid();
      this.ready = m.ready;
    } else if (m.t === "start") {
      this.started = true;
      this.begin();
    } else if (m.t === "turn") {
      this.held = -1;
      step?.hear(m.n, m.c);
    } else if (m.t === "again") {
      step?.again(m.k);
    } else if (m.t === "hold") {
      this.held = m.side;
    } else if (m.t === "split") {
      // It should never happen. Once, playing it all again puts it right.
      if (!step || this.splits++) return void (this.broken = true);
      step.rewind();
      this.begun = false;
      step.ask();
    } else if (m.t === "chat") {
      this.said = [...this.said.slice(1 - LINES), { id: ++this.ids, side: m.side, text: m.text }];
      if (m.side !== this.side) this.onSaid();
    } else if (m.t === "end") {
      this.here = false;
      this.finish("The other player has left.");
    }
  }
  /** Starts when both are ready, or picks up a war that had begun. */
  private begin() {
    if (this.begun || !this.started || !this.setup || !this.step || !this.room) return;
    this.begun = this.room.steady = true;
    if (!this.onStart(this.setup, this.seed, this.side)) return;
    this.step.wake();
    this.session.link = this.step;
  }
}
