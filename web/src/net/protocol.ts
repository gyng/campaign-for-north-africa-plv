// What the page and the room say to each other. Each page runs the whole war itself, and the same orders in the
// same turns give the same war. The room owns the clock: it puts the orders it has into a turn ten times a second
// and tells both. So nobody waits for a slow line but the one who has it.
export type Order = [op: number, a: number, b: number];
/** An order in a turn, with the side that gave it. */
export type Given = [side: number, op: number, a: number, b: number];
/** Milliseconds in a turn. */
export const TURN = 100;
/** Turns between two reports of how far a page is, with a digest of its war. */
export const REPORT = 10;
/** Orders in one message. */
export const MOST = 100;
/** Letters in a chat line. */
export const LONG = 200;
/** Orders for the clock, which both players share. The sim never sees them. */
export const PAUSE = 100;
export const SPEED = 101;

/** To notice a line that is dead without saying so. */
export const [PING, PONG] = ["ping", "pong"];

export type Setup = {
  scenario: number;
  ruleset: number;
  /** The side with a handicap in its favour, from 1. 0 is nobody. */
  help: number;
  /** Full real time: no pause and one speed. */
  strict: boolean;
  /** The side of the player who opened the room. */
  side: number;
  /** Both must play by the same rules, so both need the same build of the sim. */
  build: string;
};
export type Ready = [boolean, boolean];
export type ToRoom =
  /** `k` counts the first of these orders, so that one sent twice is taken once. */
  | { t: "order"; k: number; c: Order[] }
  | { t: "at"; n: number; d: number }
  /** Send everything after turn `n`. */
  | { t: "from"; n: number }
  | { t: "chat"; text: string }
  /** Before the war: it starts when both are. */
  | { t: "ready"; on: boolean }
  | { t: "end" };
export type FromRoom =
  | {
      t: "hello";
      side: number;
      token: string;
      seed: number;
      setup: Setup;
      /** The other player is connected. */
      here: boolean;
      /** Orders of ours that the room has. */
      k: number;
      /** Who is ready, by side, and whether the war has started. */
      ready: Ready;
      started: boolean;
    }
  /** Turns that had orders in them, and the last turn there was. */
  | { t: "past"; turns: [n: number, c: Given[]][]; n: number; done: boolean }
  | { t: "turn"; n: number; c?: Given[] }
  /** The room slept or started anew. It has this many of our orders, and wants the others again. */
  | { t: "again"; k: number }
  | { t: "peer"; here: boolean }
  | { t: "ready"; ready: Ready }
  /** Both were ready. */
  | { t: "start" }
  /** The clock stands still until a slow page has caught up. */
  | { t: "hold"; side: number }
  /** The two wars differ. Both play it again from the start. */
  | { t: "split" }
  | { t: "chat"; side: number; text: string }
  | { t: "end" };

/** Why the room shut the door, as codes of a closed socket. */
export const SHUT = { full: 4001, gone: 4002, rude: 4003, twice: 4004 } as const;
