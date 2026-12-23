// Serves the game and its rooms. A room passes orders and chat between two players and keeps the orders,
// so that somebody who drops out can come back. It knows no rules.
import { DurableObject } from "cloudflare:workers";
import {
  type FromRoom,
  type Given,
  LONG,
  MOST,
  type Order,
  PING,
  PONG,
  SHUT,
  type Setup,
  type ToRoom,
  TURN,
} from "../web/src/net/protocol.ts";

type Env = {
  ROOMS: DurableObjectNamespace<Room>;
  GATE: DurableObjectNamespace<Gate>;
  ASSETS: Fetcher;
  /** Pages that may open rooms, with commas between them. */
  ORIGINS: string;
  OPENING: { limit(o: { key: string }): Promise<{ success: boolean }> };
  JOINING: { limit(o: { key: string }): Promise<{ success: boolean }> };
};
/** `at` is the last turn that the page has played, `k` how many orders it has given. */
/** `stale` is a page that has been told to play again and still reports on the war before that. */
type Seat = { side: number; at: number; k: number; stale?: boolean };

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE = /^[A-HJKMNP-Z2-9]{6}$/;
/** Rooms opened in a day, by everybody together. */
const ROOMS_A_DAY = 300;
/** A room with nobody in it goes after this, and every room after a day. */
const EMPTY = 30 * 60_000;
const OLD = 24 * 3600_000;
/** Bytes in a message, messages in a second and in a burst. */
const BIG = 4096;
const [RATE, BURST] = [15, 60];
/** Turns with orders that are kept, and turns in one message about the past. */
const KEPT = 20_000;
const PIECE = 1500;
/** Turns that a page may be behind before the clock waits for it, and how near it must come again. */
const [FAR, NEAR] = [40, 15];
/** Turns without an order after which the clock stops, until there is one. */
const ASLEEP = 20 * 600;

const random = (n: number) => crypto.getRandomValues(new Uint32Array(n));
const whole = (v: unknown, least: number, most: number): v is number =>
  Number.isInteger(v) && (v as number) >= least && (v as number) <= most;

function readSetup(text: string): Setup | null {
  try {
    const s = JSON.parse(text) as Setup;
    const fine =
      whole(s.scenario, 0, 50) &&
      whole(s.ruleset, 0, 20) &&
      whole(s.side, 0, 1) &&
      typeof s.strict === "boolean" &&
      typeof s.build === "string" &&
      s.build.length <= 40;
    return fine
      ? { scenario: s.scenario, ruleset: s.ruleset, side: s.side, strict: s.strict, build: s.build }
      : null;
  } catch {
    return null;
  }
}
const isOrder = (o: unknown): o is Order =>
  Array.isArray(o) &&
  o.length === 3 &&
  whole(o[0], 0, 255) &&
  o.slice(1).every((v) => whole(v, -(2 ** 31), 2 ** 31 - 1));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    const origin = request.headers.get("Origin") ?? "";
    if (!env.ORIGINS.split(",").includes(origin)) return new Response("Not from here", { status: 403 });
    const headers = { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
    const key = request.headers.get("CF-Connecting-IP") ?? "nobody";
    const busy = () => new Response("Too many", { status: 429, headers });

    if (url.pathname === "/api/rooms" && request.method === "POST") {
      if (!(await env.OPENING.limit({ key })).success) return busy();
      if (Number(request.headers.get("Content-Length") ?? BIG + 1) > BIG)
        return new Response("Too long", { status: 413, headers });
      const setup = readSetup(await request.text());
      if (!setup) return new Response("Not a setup", { status: 400, headers });
      if (!(await env.GATE.getByName("gate").pass())) return busy();
      const code = [...random(6)].map((v) => LETTERS[v % LETTERS.length]).join("");
      await env.ROOMS.getByName(code).open(setup);
      return Response.json({ code }, { headers });
    }
    const code = url.pathname.slice("/api/rooms/".length);
    if (CODE.test(code) && request.headers.get("Upgrade") === "websocket") {
      if (!(await env.JOINING.limit({ key })).success) return busy();
      return env.ROOMS.getByName(code).fetch(request);
    }
    return new Response("Nothing here", { status: 404, headers });
  },
} satisfies ExportedHandler<Env>;

/** Counts the rooms of a day, so that nobody can run up a bill. */
export class Gate extends DurableObject<Env> {
  pass() {
    const { kv } = this.ctx.storage;
    const day = new Date().toISOString().slice(0, 10);
    const was = kv.get<{ day: string; rooms: number }>("today");
    const rooms = was?.day === day ? was.rooms + 1 : 1;
    if (rooms > ROOMS_A_DAY) return false;
    kv.put("today", { day, rooms });
    return true;
  }
}

export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }
  private pace = new WeakMap<WebSocket, { left: number; at: number }>();
  private clock: ReturnType<typeof setInterval> | null = null;
  /** The last turn. Written down whenever the clock stops. */
  private turn = this.ctx.storage.kv.get<number>("turn") ?? -1;
  /** When the next turn is due. */
  private next = 0;
  private quiet = 0;
  private queue: Given[] = [];
  /** What the pages say their war looks like after a turn. */
  private digests = new Map<number, number>();

  open(setup: Setup) {
    const { kv, sql } = this.ctx.storage;
    if (kv.get("setup")) throw new Error("This room is taken");
    kv.put("setup", setup);
    kv.put("seed", random(1)[0] % 1_000_000_000);
    kv.put("opened", Date.now());
    sql.exec("CREATE TABLE turns (n INTEGER PRIMARY KEY, c TEXT)");
    void this.ctx.storage.setAlarm(Date.now() + EMPTY);
  }

  async fetch(request: Request) {
    const [mine, theirs] = Object.values(new WebSocketPair());
    const { kv } = this.ctx.storage;
    const reply = () =>
      new Response(null, { status: 101, webSocket: mine, headers: { "Sec-WebSocket-Protocol": "africa" } });
    const setup = kv.get<Setup>("setup");
    const token = request.headers.get("Sec-WebSocket-Protocol")?.split(",")[1]?.trim() ?? "";
    const tokens = kv.get<(string | null)[]>("tokens") ?? [null, null];
    let side = tokens.indexOf(token);
    let shut = 0;
    if (!setup) shut = SHUT.gone;
    else if (side < 0) {
      // Whoever opened the room comes first and has chosen a side.
      side = tokens[setup.side] === null ? setup.side : 1 - setup.side;
      if (tokens[side] !== null) shut = SHUT.full;
      else {
        tokens[side] = [...random(4)].map((v) => v.toString(16).padStart(8, "0")).join("");
        kv.put("tokens", tokens);
      }
    }
    if (shut || !setup) {
      theirs.accept();
      theirs.close(shut, "");
      return reply();
    }
    for (const old of this.of(side)) {
      this.keep(old);
      old.close(SHUT.twice, "");
    }
    const k = kv.get<number>(`k${side}`) ?? 0;
    this.ctx.acceptWebSocket(theirs, [String(side)]);
    // Until it says how far it is, it is not waited for.
    theirs.serializeAttachment({ side, at: this.turn, k } satisfies Seat);
    this.say(theirs, {
      t: "hello",
      side,
      token: tokens[side] as string,
      seed: kv.get<number>("seed") ?? 1,
      setup,
      here: this.of(1 - side).length > 0,
      k,
    });
    this.tell(1 - side, { t: "peer", here: true });
    return reply();
  }

  webSocketMessage(from: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== "string" || data.length > BIG || !this.fair(from)) return from.close(SHUT.rude, "");
    try {
      if (!this.hear(from, JSON.parse(data) as ToRoom)) from.close(SHUT.rude, "");
    } catch {
      from.close(SHUT.rude, "");
    }
  }
  /** Does what a page asks, or says that it makes no sense. */
  private hear(from: WebSocket, m: ToRoom): boolean {
    const seat = from.deserializeAttachment() as Seat;
    const { side } = seat;
    if (m.t === "chat") {
      if (typeof m.text !== "string") return false;
      const text = m.text.trim().slice(0, LONG);
      if (text) for (const s of [0, 1]) this.tell(s, { t: "chat", side, text });
      return true;
    }
    if (m.t === "order") {
      if (!whole(m.k, 0, 1e9) || !Array.isArray(m.c) || m.c.length > MOST || !m.c.every(isOrder))
        return false;
      if (m.k > seat.k || this.queue.length > MOST * 4) return false;
      // Those that came before are not taken again.
      for (const [op, a, b] of m.c.slice(seat.k - m.k)) this.queue.push([side, op, a, b]);
      from.serializeAttachment({ ...seat, k: Math.max(seat.k, m.k + m.c.length) } satisfies Seat);
      this.quiet = 0;
      this.run();
      return true;
    }
    if (m.t === "at") {
      if (!whole(m.n, 0, this.turn) || !whole(m.d, 0, 2 ** 32)) return false;
      if (seat.stale) return true;
      from.serializeAttachment({ ...seat, at: m.n } satisfies Seat);
      const other = this.digests.get(m.n);
      if (other === undefined) this.digests.set(m.n, m.d);
      else {
        this.digests.delete(m.n);
        if (other !== m.d) {
          this.digests.clear();
          for (const s of [0, 1]) {
            for (const page of this.of(s))
              page.serializeAttachment({
                ...(page.deserializeAttachment() as Seat),
                stale: true,
              } satisfies Seat);
            this.tell(s, { t: "split" });
          }
        }
      }
      if (this.digests.size > 100) this.digests.delete(this.digests.keys().next().value as number);
      if (!this.clock && this.turn - m.n < NEAR) this.run();
      return true;
    }
    if (m.t === "from") {
      if (!whole(m.n, -1, 1e9)) return false;
      this.digests.clear();
      this.past(from, m.n);
      from.serializeAttachment({ ...seat, at: m.n, stale: false } satisfies Seat);
      this.run();
      return true;
    }
    if (m.t === "end") {
      this.tell(1 - side, { t: "end" });
      return true;
    }
    return false;
  }
  webSocketClose(from: WebSocket) {
    this.gone(from);
    // The page waits for this before it calls again.
    from.close();
  }
  webSocketError(from: WebSocket) {
    this.gone(from);
  }
  async alarm() {
    const { kv } = this.ctx.storage;
    const sockets = this.ctx.getWebSockets();
    const old = Date.now() - (kv.get<number>("opened") ?? 0) > OLD;
    if (sockets.length && !old) return void (await this.ctx.storage.setAlarm(Date.now() + EMPTY));
    this.stop();
    for (const s of sockets) s.close(SHUT.gone, "");
    await this.ctx.storage.deleteAll();
  }

  /** Starts the clock, if both are here and neither is far behind. */
  private run() {
    if (this.clock || !this.of(0).length || !this.of(1).length || this.slow(NEAR) >= 0) return;
    this.next = Date.now() + TURN;
    this.clock = setInterval(() => this.beat(), TURN / 2);
  }
  private stop() {
    if (!this.clock) return;
    clearInterval(this.clock);
    this.clock = null;
    this.ctx.storage.kv.put("turn", this.turn);
  }
  /** The timer is rough, so turns go by the time of day. After a long gap only a few are made up for. */
  private beat() {
    const now = Date.now();
    if (now - this.next > TURN * 5) this.next = now;
    for (; this.clock && this.next <= now; this.next += TURN) this.tick();
  }
  private tick() {
    const slow = this.slow(FAR);
    if (slow >= 0) {
      this.stop();
      for (const s of [0, 1]) this.tell(s, { t: "hold", side: slow });
      return;
    }
    if (++this.quiet > ASLEEP) return this.stop();
    const n = ++this.turn;
    const c = this.queue.splice(0, MOST);
    if (c.length) this.ctx.storage.sql.exec("INSERT INTO turns VALUES (?, ?)", n, JSON.stringify(c));
    for (const s of [0, 1]) this.tell(s, c.length ? { t: "turn", n, c } : { t: "turn", n });
    if (n > KEPT * 10) this.stop();
  }
  /** The side that is this many turns behind, or -1. */
  private slow(turns: number) {
    return [0, 1].findIndex((side) =>
      this.of(side).some((s) => this.turn - (s.deserializeAttachment() as Seat).at > turns),
    );
  }
  private past(to: WebSocket, after: number) {
    const rows = [
      ...this.ctx.storage.sql.exec<{ n: number; c: string }>(
        "SELECT n, c FROM turns WHERE n > ? ORDER BY n LIMIT ?",
        after,
        KEPT,
      ),
    ];
    for (let i = 0; i <= rows.length; i += PIECE)
      this.say(to, {
        t: "past",
        turns: rows.slice(i, i + PIECE).map((r) => [r.n, JSON.parse(r.c) as Given[]]),
        n: this.turn,
        done: i + PIECE > rows.length,
      });
  }

  /** An order now and then, a report each second, and a few words. Anything faster is not the game. */
  private fair(from: WebSocket) {
    const now = Date.now();
    const was = this.pace.get(from) ?? { left: BURST, at: now };
    const left = Math.min(BURST, was.left + ((now - was.at) / 1000) * RATE) - 1;
    this.pace.set(from, { left, at: now });
    return left > 0;
  }
  private of(side: number) {
    return this.ctx.getWebSockets(String(side)).filter((s) => s.readyState === WebSocket.OPEN);
  }
  private say(to: WebSocket, m: FromRoom) {
    to.send(JSON.stringify(m));
  }
  private tell(side: number, m: FromRoom) {
    for (const s of this.of(side)) this.say(s, m);
  }
  private keep(from: WebSocket) {
    const { side, k } = from.deserializeAttachment() as Seat;
    const { kv } = this.ctx.storage;
    if (k > (kv.get<number>(`k${side}`) ?? 0)) kv.put(`k${side}`, k);
  }
  private gone(from: WebSocket) {
    // A room that was cleared away has nothing left to write to.
    if (!this.ctx.storage.kv.get("setup")) return;
    this.keep(from);
    const { side } = from.deserializeAttachment() as Seat;
    if (this.of(side).some((s) => s !== from)) return;
    // The war waits for whoever dropped out.
    this.stop();
    this.tell(1 - side, { t: "peer", here: false });
  }
}
