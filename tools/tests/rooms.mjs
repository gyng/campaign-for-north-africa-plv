// The room server and pages in it, in one process: the real worker/index.ts and web/src/net, on a made-up clock and
// made-up lines. A minute of play takes well under a second, and goes the same way every time.
import "./hooks.mjs";
import { AsyncLocalStorage } from "node:async_hooks";
import { DatabaseSync } from "node:sqlite";
import { core } from "./war.mjs";
import { Session } from "../../web/src/sim/session.ts";

/** Time stands still but for `pass`. What was asked for later waits in `due`. */
let [now, ids] = [1_000_000, 0];
const due = new Map();
const later =
  (every) =>
  (f, ms = 0) => {
    const run = AsyncLocalStorage.bind(f);
    due.set(++ids, { at: now + ms, every: every ? ms : 0, run });
    return ids;
  };
const never = (id) => void due.delete(id);
const real = { setImmediate: globalThis.setImmediate };
globalThis.setTimeout = later(false);
globalThis.setInterval = later(true);
globalThis.clearTimeout = globalThis.clearInterval = never;
Date.now = performance.now = () => now;

/** Lets promises run. Hashes and requests are worked out elsewhere, so it waits for the event loop. */
const settle = () => new Promise((done) => real.setImmediate(done));
export async function pass(ms) {
  const end = now + ms;
  for (;;) {
    let next = null;
    for (const [id, t] of due) if (t.at <= end && (!next || t.at < next[1].at)) next = [id, t];
    if (!next) break;
    const [id, t] = next;
    now = Math.max(now, t.at);
    if (t.every) t.at += t.every;
    else due.delete(id);
    t.run();
    await settle();
  }
  now = end;
}
/** Sims that no page uses any more. A new one takes a third of a second. */
const spare = [];
const used = [];
/** Closes every page and room, or those of one test would play on in the next. */
export function clear() {
  due.clear();
  spare.push(...used.splice(0));
}
/** Waits until something is so, for at most that long on the made-up clock. */
export async function until(f, ms = 15_000) {
  for (let i = 0; i < ms / 50 && !f(); i++) {
    await settle();
    await pass(50);
  }
  return !!f();
}

// ---- The room's side: what Cloudflare has.

/** One end of a line. What is sent arrives after `trip` milliseconds, in order. */
class Socket {
  static OPEN = 1;
  readyState = 1;
  trip = () => 0;
  last = 0;
  tags = [];
  accept() {}
  send(data) {
    if (this.readyState !== 1) throw new Error("the line is closed");
    this.post(() => this.other.hear(String(data)));
  }
  post(f) {
    this.last = Math.max(this.last, now + this.trip());
    setTimeout(f, this.last - now);
  }
  close(code = 1005) {
    if (this.readyState !== 1) return;
    this.readyState = 3;
    this.post(() => this.other.shut(code));
  }
  serializeAttachment(v) {
    this.note = structuredClone(v);
  }
  deserializeAttachment() {
    return structuredClone(this.note);
  }
}
globalThis.WebSocketPair = class {
  constructor() {
    [this[0], this[1]] = [new Socket(), new Socket()];
    [this[0].other, this[1].other] = [this[1], this[0]];
  }
};
globalThis.WebSocketRequestResponsePair = class {
  constructor(request, response) {
    Object.assign(this, { request, response });
  }
};
const NodeResponse = globalThis.Response;
globalThis.Response = class extends NodeResponse {
  constructor(body, init) {
    // Node has no answers that open a line.
    super(body, init?.status === 101 ? {} : init);
    if (init?.webSocket) this.webSocket = init.webSocket;
  }
};

const { default: worker, Room: RoomObject, Gate } = await import("../../worker/index.ts");

/** What one durable object has: its storage and its lines. */
class State {
  sockets = [];
  constructor() {
    const db = new DatabaseSync(":memory:");
    const all = new Map();
    this.storage = {
      kv: {
        get: (k) => structuredClone(all.get(k)),
        put: (k, v) => void all.set(k, structuredClone(v)),
      },
      sql: { exec: (text, ...values) => db.prepare(text).all(...values) },
      setAlarm: async (at) => void (this.alarm = at),
      deleteAll: async () => all.clear(),
    };
  }
  setWebSocketAutoResponse({ request, response }) {
    this.auto = [request, response];
  }
  acceptWebSocket(socket, tags) {
    const [ask, answer] = this.auto;
    socket.tags = tags;
    socket.hear = (m) => (m === ask ? socket.send(answer) : this.object.webSocketMessage(socket, m));
    socket.shut = (code) => {
      // Still open for the room, which answers by closing it too.
      this.sockets = this.sockets.filter((s) => s !== socket);
      this.object.webSocketClose(socket, code);
    };
    this.sockets.push(socket);
  }
  getWebSockets(tag) {
    return this.sockets.filter((s) => !tag || s.tags.includes(tag));
  }
}
/** The objects of one kind by name, made when they are first asked for. */
const objects = (Kind, env) => {
  const all = new Map();
  return {
    all,
    getByName(name) {
      if (!all.has(name)) {
        const state = new State();
        state.object = new Kind(state, env);
        all.set(name, state);
      }
      return all.get(name).object;
    },
  };
};
const free = { limit: async () => ({ success: true }) };
export const env = { ORIGINS: "http://page", OPENING: free, JOINING: free };
env.ROOMS = objects(RoomObject, env);
env.GATE = objects(Gate, env);
/** Cloudflare may put a room to sleep and wake it: only its storage and its lines stay. */
export function restart(code) {
  const state = env.ROOMS.all.get(code);
  state.object.stop();
  state.object = new RoomObject(state, env);
}
export const ask = (path, { method = "GET", headers = {}, body = "" } = {}) =>
  worker.fetch(
    {
      url: `http://rooms${path}`,
      method,
      headers: new Headers({ Origin: "http://page", "Content-Length": String(body.length), ...headers }),
      text: async () => body,
    },
    env,
  );

// ---- The page's side: what a browser has. Each page has its own.

const here = new AsyncLocalStorage();
const store = () => here.getStore().storage;
globalThis.sessionStorage = {
  getItem: (k) => store().get(k) ?? null,
  setItem: (k, v) => void store().set(k, v),
  removeItem: (k) => void store().delete(k),
};
globalThis.window = globalThis;
globalThis.document = { hidden: false };
globalThis.Worker = class {};
globalThis.fetch = (url, o) => ask(new URL(url).pathname, o);
globalThis.WebSocket = class extends Socket {
  constructor(url, protocols) {
    super();
    this.readyState = 0;
    this.trip = here.getStore().up;
    const { down, offline } = here.getStore();
    if (offline) return void setTimeout(() => this.shut(1006), 20);
    const headers = { Upgrade: "websocket", "Sec-WebSocket-Protocol": protocols.join(", ") };
    void ask(new URL(url).pathname, { headers }).then(({ webSocket: end }) => {
      this.readyState = 1;
      // The room holds the end that the page's end is joined to.
      this.other = end.other;
      this.other.other = this;
      this.other.trip = down;
    });
  }
  hear(data) {
    this.onmessage?.({ data });
  }
  shut(code) {
    this.readyState = 3;
    this.onclose?.({ code });
  }
};
const { Duel } = await import("../../web/src/net/duel.ts");

/** A page that plays. `storage` is that of its tab, so another page with the same one is the tab after a reload. */
export async function page({ storage = new Map(), trip = () => 20 } = {}) {
  const p = { storage, trip, up: () => p.trip(), down: () => p.trip() };
  const run = (f) => here.run(p, f);
  const sim = spare.pop() ?? (await core());
  used.push(sim);
  p.session = new Session(sim);
  p.session.begin(1, 0);
  p.heard = 0;
  p.seen = new Map();
  run(() => {
    p.duel = new Duel(p.session, () => {});
    p.duel.onSaid = () => p.heard++;
    p.duel.onStart = (setup, seed, side) => {
      p.session.meet(setup, seed, side);
      // Every digest that this page sends, by turn.
      const { line } = p.duel.link;
      const { at } = line;
      if (!line.watched) Object.assign(line, { watched: true, at: (n, d) => (p.seen.set(n, d), at(n, d)) });
      return true;
    };
    if (p.duel.before) p.duel.join(p.duel.before);
    p.frames = setInterval(() => p.session.advance(1 / 60), 1000 / 60);
  });
  p.do = (f) => run(() => f(p));
  /** The router is off, until `offline` is false again. */
  p.cut = () => {
    p.offline = true;
    run(() => p.duel.room.lost(0));
  };
  /** The tab goes away without a word, as in a reload or a crash. */
  p.drop = () => {
    never(p.frames);
    const { room } = p.duel;
    clearInterval(room.pulse);
    room.shut = true;
    room.socket?.close();
  };
  return p;
}
export const SETUP = { scenario: 0, ruleset: 0, help: 0, side: 1, strict: false, build: __BUILD__ };
