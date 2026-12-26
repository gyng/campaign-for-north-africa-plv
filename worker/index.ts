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
  type Ready,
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
/** `at` is the last turn that the page has played. */
/** `stale` is a page that has been told to play again and still reports on the war before that. */
type Seat = { side: number; at: number; stale?: boolean };

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE = /^[A-HJKMNP-Z2-9]{6}$/;
/** Rooms opened in a day, by everybody together. */
const ROOMS_A_DAY = 300;
/** And by one address, so that nobody can use up everybody's. */
const MINE_A_DAY = 40;
/** A room with nobody in it goes after this, and every room after a day. */
const EMPTY = 30 * 60_000;
const OLD = 24 * 3600_000;
/** Bytes in a message, messages in a second and in a burst. */
const BIG = 4096;
const [RATE, BURST] = [15, 60];
/** Orders of one side in a whole war. Nobody comes near that by playing. */
const GAME = 100_000;
/** Turns in one message about the past. */
const PIECE = 1500;
/** Turns that a running clock is written down ahead. After a cut, both pages play up to that many empty ones. */
const AHEAD = 30;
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
      whole(s.help ?? 0, 0, 2) &&
      whole(s.side, 0, 1) &&
      typeof s.strict === "boolean" &&
      typeof s.build === "string" &&
      s.build.length <= 40;
    return fine
      ? {
          scenario: s.scenario,
          ruleset: s.ruleset,
          help: s.help ?? 0,
          side: s.side,
          strict: s.strict,
          build: s.build,
        }
      : null;
  } catch {
    return null;
  }
}
/** Somebody with IPv6 has a whole network of addresses, so its first half counts as one. */
function network(address: string) {
  if (!address.includes(":")) return address;
  const [head, tail] = address.split("::");
  const parts = head.split(":").filter(Boolean);
  if (tail !== undefined) {
    const rest = tail.split(":").filter(Boolean);
    while (parts.length + rest.length < 8) parts.push("0");
    parts.push(...rest);
  }
  return parts
    .slice(0, 4)
    .map((p) => p.replace(/^0+(?=.)/, "").toLowerCase())
    .join(":");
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
    if (!origin || !env.ORIGINS.split(",").includes(origin))
      return new Response("Not from here", { status: 403 });
    const headers = { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
    const key = network(request.headers.get("CF-Connecting-IP") ?? "nobody");
    const busy = () => new Response("Too many", { status: 429, headers });

    if (url.pathname === "/api/rooms" && request.method === "POST") {
      if (!(await env.OPENING.limit({ key })).success) return busy();
      if (Number(request.headers.get("Content-Length") ?? BIG + 1) > BIG)
        return new Response("Too long", { status: 413, headers });
      const setup = readSetup(await request.text());
      if (!setup) return new Response("Not a setup", { status: 400, headers });
      if (!(await env.GATE.getByName("gate").pass(key))) return busy();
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
  /** Addresses are kept only as hashes, with a salt that is thrown away with the day. */
  async pass(address: string) {
    const { kv } = this.ctx.storage;
    const day = new Date().toISOString().slice(0, 10);
    type Today = { day: string; rooms: number; salt: string; by: Record<string, number> };
    const read = (): Today => {
      const was = kv.get<Today>("today");
      return was?.day === day && was.by ? was : { day, rooms: 0, salt: random(4).join(), by: {} };
    };
    const { salt } = read();
    kv.put("today", { ...read(), salt });
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + address));
    const who = [...new Uint8Array(hash).slice(0, 8)].map((v) => v.toString(16).padStart(2, "0")).join("");
    // Somebody else may have come by in the meantime.
    const today = read();
    const mine = (today.by[who] ?? 0) + 1;
    if (today.rooms >= ROOMS_A_DAY || mine > MINE_A_DAY) return false;
    kv.put("today", { ...today, rooms: today.rooms + 1, by: { ...today.by, [who]: mine } });
    return true;
  }
}

export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    const { sql } = ctx.storage;
    if (![...sql.exec("SELECT name FROM sqlite_master WHERE name = 'turns'")].length) return;
    // What was taken but had no turn yet is lost with the room, and the pages send it again.
    for (const { c } of sql.exec<{ c: string }>("SELECT c FROM turns"))
      for (const [side] of JSON.parse(c) as Given[]) this.taken[side]++;
    // A room that nobody plays in is put to sleep with its lines open, so the pages have not noticed.
    for (const side of [0, 1]) this.tell(side, { t: "again", k: this.taken[side] });
  }
  /** Orders taken from each side. */
  private taken = [0, 0];
  private pace = new WeakMap<WebSocket, { left: number; at: number }>();
  private clock: ReturnType<typeof setInterval> | null = null;
  /** The last turn. */
  private turn = this.ctx.storage.kv.get<number>("turn") ?? -1;
  /**
   * The turn that is written down: the last one when the clock stops, and one still to come while it runs. A room
   * that is cut off, as by a new release, starts again from there. So it never gives out a turn twice, and the turns
   * it skipped had no orders in them.
   */
  private noted = this.turn;
  /** When the next turn is due. */
  private next = 0;
  private quiet = 0;
  private queue: Given[] = [];
  /** Orders were turned away because the queue was full. */
  private full = false;
  /** Before the war, who is ready. Rooms from before there was such a thing have turns already. */
  private ready = this.ctx.storage.kv.get<Ready>("ready") ?? [false, false];
  private started = this.ctx.storage.kv.get<boolean>("started") ?? this.turn >= 0;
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
    for (const old of this.of(side)) old.close(SHUT.twice, "");
    const k = this.taken[side];
    this.ctx.acceptWebSocket(theirs, [String(side)]);
    // Until it says how far it is, it is not waited for.
    theirs.serializeAttachment({ side, at: this.turn } satisfies Seat);
    this.say(theirs, {
      t: "hello",
      side,
      token: tokens[side] as string,
      seed: kv.get<number>("seed") ?? 1,
      setup,
      here: this.of(1 - side).length > 0,
      k,
      ready: this.ready,
      started: this.started,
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
    if (m.t === "ready") {
      if (typeof m.on !== "boolean") return false;
      if (!this.started) this.set(side, m.on);
      return true;
    }
    if (m.t === "order") {
      if (!this.started) return false;
      if (!whole(m.k, 0, 1e9) || !Array.isArray(m.c) || m.c.length > MOST || !m.c.every(isOrder))
        return false;
      const k = this.taken[side];
      if (k > GAME) return false;
      // While the clock stands, orders pile up. The rest is asked for again when there is room.
      if (this.queue.length > MOST * 4) return (this.full = true);
      // Those before it were lost with a room that slept.
      if (m.k > k) {
        this.say(from, { t: "again", k });
        return true;
      }
      // Those that came before are not taken again.
      for (const [op, a, b] of m.c.slice(k - m.k)) {
        this.queue.push([side, op, a, b]);
        this.taken[side]++;
      }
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
      // Before the war, only whoever opened the room can close it. Somebody else can come in place of the other.
      const host = side === this.ctx.storage.kv.get<Setup>("setup")?.side;
      if (this.started || host) this.tell(1 - side, { t: "end" });
      // Nobody is to wait here for a host who will not come.
      if (!this.started && host) this.clear();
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
    // The last one may have left only a moment ago.
    const left = (kv.get<number>("emptied") ?? 0) + EMPTY - Date.now();
    if (left > 1000 && !old) return void (await this.ctx.storage.setAlarm(Date.now() + left));
    await this.clear();
  }
  /** Throws the room away, and whoever is in it out. */
  private clear() {
    this.stop();
    const sockets = this.ctx.getWebSockets();
    const done = this.ctx.storage.deleteAll();
    for (const s of sockets) s.close(SHUT.gone, "");
    return done;
  }

  private set(side: number, on: boolean) {
    const { kv } = this.ctx.storage;
    this.ready[side] = on;
    kv.put("ready", this.ready);
    for (const s of [0, 1]) this.tell(s, { t: "ready", ready: this.ready });
    if (!this.ready.every(Boolean) || !this.of(0).length || !this.of(1).length) return;
    this.started = true;
    kv.put("started", true);
    for (const s of [0, 1]) this.tell(s, { t: "start" });
    this.run();
  }

  /** Starts the clock, if both are here and neither is far behind. */
  private run() {
    if (!this.started || this.clock || !this.of(0).length || !this.of(1).length || this.slow(NEAR) >= 0)
      return;
    this.next = Date.now() + TURN;
    this.clock = setInterval(() => this.beat(), TURN / 2);
  }
  private stop() {
    if (!this.clock) return;
    clearInterval(this.clock);
    this.clock = null;
    this.note(this.turn);
  }
  private note(turn: number) {
    this.noted = turn;
    this.ctx.storage.kv.put("turn", turn);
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
    if (n > this.noted) this.note(n + AHEAD);
    const c = this.queue.splice(0, MOST);
    if (this.full && this.queue.length <= MOST) {
      this.full = false;
      for (const s of [0, 1]) this.tell(s, { t: "again", k: this.taken[s] });
    }
    if (c.length) this.ctx.storage.sql.exec("INSERT INTO turns VALUES (?, ?)", n, JSON.stringify(c));
    for (const s of [0, 1]) this.tell(s, c.length ? { t: "turn", n, c } : { t: "turn", n });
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
        "SELECT n, c FROM turns WHERE n > ? ORDER BY n",
        after,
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
  private gone(from: WebSocket) {
    // A room that was cleared away has nothing left to write to.
    if (!this.ctx.storage.kv.get("setup")) return;
    const { side } = from.deserializeAttachment() as Seat;
    if (this.of(side).some((s) => s !== from)) return;
    if (!this.of(1 - side).length) this.ctx.storage.kv.put("emptied", Date.now());
    // The war waits for whoever dropped out.
    this.stop();
    this.tell(1 - side, { t: "peer", here: false });
    if (this.started) return;
    this.set(side, false);
    const { kv } = this.ctx.storage;
    const tokens = kv.get<(string | null)[]>("tokens");
    // The seat of a guest who left is free for the next one.
    if (!tokens || side === kv.get<Setup>("setup")?.side) return;
    tokens[side] = null;
    kv.put("tokens", tokens);
  }
}
