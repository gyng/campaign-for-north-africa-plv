// The line to the room. It calls again by itself when it drops.
import { type FromRoom, PING, PONG, SHUT, type Setup, type ToRoom } from "./protocol.ts";

/** Where rooms are. The page itself may be served from somewhere else. */
const HOST = import.meta.env.DEV
  ? "http://127.0.0.1:8787"
  : ((import.meta.env.VITE_ROOMS as string | undefined) ??
    "https://dev.campaignfornorthafrika.games.awoo.party");
const KEY = "africa.room";
const TRIES = 12;
/** Milliseconds between two pings, and of silence after which the line is dead. */
const [EVERY, DEAD] = [3000, 8000];
const WHY: Record<number, string> = {
  [SHUT.full]: "Two people are playing there already.",
  [SHUT.gone]: "That room is closed.",
  [SHUT.rude]: "The room stopped listening to this page.",
  [SHUT.twice]: "This war is open in another tab.",
};

export type Seat = { code: string; token: string };
export const seat = (): Seat | null => JSON.parse(sessionStorage.getItem(KEY) ?? "null");
const leaveSeat = () => sessionStorage.removeItem(KEY);

/** Opens a new room and gives its code. */
export async function openRoom(setup: Setup): Promise<string> {
  const reply = await fetch(`${HOST}/api/rooms`, { method: "POST", body: JSON.stringify(setup) });
  if (reply.status === 429) throw new Error("Too many rooms are open. Try again later.");
  if (!reply.ok) throw new Error("No room could be opened.");
  return ((await reply.json()) as { code: string }).code;
}

export class Room {
  readonly code: string;
  onMessage: (m: FromRoom) => void = () => {};
  /** Why it is over, or nothing while it still tries. */
  onDrop: (why: string | null) => void = () => {};
  private socket: WebSocket | null = null;
  private tries = 0;
  private shut = false;
  /** A war is on, so it calls until the room answers, however long that takes. */
  steady = false;
  private timer = 0;
  private pulse = 0;
  private heard = 0;

  constructor(code: string) {
    this.code = code;
  }
  get live() {
    return this.socket?.readyState === WebSocket.OPEN;
  }
  call() {
    const mine = seat();
    const token = mine?.code === this.code ? mine.token : "";
    const socket = new WebSocket(`${HOST.replace(/^http/, "ws")}/api/rooms/${this.code}`, [
      "africa",
      token || "new",
    ]);
    this.socket = socket;
    this.heard = performance.now();
    clearInterval(this.pulse);
    this.pulse = window.setInterval(() => {
      if (performance.now() - this.heard > DEAD) return this.lost(0);
      if (this.live) socket.send(PING);
    }, EVERY);
    socket.onmessage = (e) => {
      this.heard = performance.now();
      if (e.data === PONG) return;
      const m = JSON.parse(String(e.data)) as FromRoom;
      if (m.t === "hello") {
        this.tries = 0;
        sessionStorage.setItem(KEY, JSON.stringify({ code: this.code, token: m.token }));
      }
      this.onMessage(m);
    };
    socket.onclose = (e) => socket === this.socket && this.lost(e.code);
  }
  private lost(code: number) {
    if (this.shut) return;
    clearInterval(this.pulse);
    const old = this.socket;
    this.socket = null;
    old?.close();
    const why = WHY[code] ?? (++this.tries > TRIES && !this.steady ? "The room does not answer." : null);
    if (why) this.close();
    else this.timer = window.setTimeout(() => this.call(), Math.min(400 * 2 ** this.tries, 8000));
    this.onDrop(why);
  }
  /** Whether it went out. Orders that did not are sent again when the line is back. */
  send(m: ToRoom) {
    if (this.live) this.socket?.send(JSON.stringify(m));
    return this.live;
  }
  close() {
    this.shut = true;
    clearTimeout(this.timer);
    clearInterval(this.pulse);
    this.socket?.close();
    leaveSeat();
  }
}
