// Two pages in a room: the rooms' own rules, and that both play the same war whatever the line does.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { SETUP, ask, clear, env, page, pass, restart, until } from "./rooms.mjs";
import { SHUT } from "../../web/src/net/protocol.ts";
import { OPS } from "../../web/src/sim/session.ts";

afterEach(clear);
const say = (p, m) => p.do(({ duel }) => duel.room.send(m));
/** A room with two pages in it, before the war. */
async function lobby(setup = {}, lines = {}) {
  const [a, b] = [await page(lines), await page(lines)];
  await a.do(({ duel }) => duel.open({ ...SETUP, ...setup }));
  const { code } = a.duel.room;
  assert.ok(await until(() => a.duel.live));
  b.do(({ duel }) => duel.join(code));
  assert.ok(await until(() => a.duel.here && b.duel.here), "they meet");
  return { a, b, code };
}
async function war(setup, lines) {
  const both = await lobby(setup, lines);
  for (const p of [both.a, both.b]) p.do(({ duel }) => duel.prepare(true));
  assert.ok(await until(() => both.a.duel.playing && both.b.duel.playing), "the war starts");
  return both;
}
const go = (p, speed = 2) => p.do(({ session }) => session.setSpeed(speed));
/** Sends the first units of a page some hexes east or west. */
const march = (p, dx) =>
  p.do(({ session }) => {
    const { cols } = session.catalog;
    for (const u of session.mine.slice(0, 3)) session.send("move", u.id, u.hex + dx + cols);
  });
/** Both pages reported the same war for every turn that both reported, and for at least so many. */
function same(a, b, least) {
  const turns = [...a.seen.keys()].filter((n) => b.seen.has(n));
  for (const n of turns) assert.equal(a.seen.get(n), b.seen.get(n), `turn ${n}`);
  assert.ok(turns.length >= least, `${turns.length} digests`);
  assert.equal(a.duel.splits + b.duel.splits, 0);
  a.seen.clear();
  b.seen.clear();
}

test("a room starts the war when both are ready, and not before", async () => {
  const { a, b, code } = await lobby();
  assert.match(code, /^[A-Z2-9]{6}$/);
  a.do(({ duel }) => duel.prepare(true));
  assert.ok(await until(() => b.duel.ready[1]), "one sees that the other is ready");
  await pass(2000);
  assert.ok(!a.duel.playing && !b.duel.playing, "one alone does not start it");
  b.do(({ duel }) => duel.leave());
  assert.ok(await until(() => a.duel.on && !a.duel.here), "a guest can leave");
  b.do(({ duel }) => duel.join(code));
  assert.ok(await until(() => b.duel.live && b.duel.here), "and somebody can take the place");
  a.do(({ duel }) => duel.prepare(false));
  assert.ok(await until(() => !b.duel.ready[1]));
  b.do(({ duel }) => duel.prepare(true));
  await pass(2000);
  assert.ok(!a.duel.playing && !b.duel.playing, "one can take it back");
  a.do(({ duel }) => duel.prepare(true));
  assert.ok(await until(() => a.duel.playing && b.duel.playing));
  assert.deepEqual([a.session.side, b.session.side], [1, 0]);
  assert.ok(a.session.paused && b.session.paused, "it starts paused");
});

test("both play the same war, over a good line and a bad one", async () => {
  const { a, b } = await war();
  go(b);
  assert.ok(await until(() => !a.session.paused && a.session.speed === 2), "one starts the clock for both");
  march(a, -3);
  march(b, 4);
  assert.ok(b.session.mine[0].goal >= 0, "an own order shows at once");
  await pass(10_000);
  same(a, b, 5);
  for (let i = 0; i < 8; i++) {
    b.do(({ session }) => session.send("pace", session.mine[0].id, i % 2));
    await pass(400);
  }
  assert.ok(b.duel.link.lag < 450, `${b.duel.link.lag} ms`);
  // Late and in bursts, but in order, as over a bad line.
  let toss = 1;
  b.trip = () => ((toss = (toss * 48271) % 2147483647) / 2147483647) ** 3 * 900;
  march(b, -3);
  march(a, 2);
  await pass(20_000);
  same(a, b, 8);
  assert.equal(b.duel.link.pending.length, 0, "every order came back");
});

test("a dropped line and a page that is loaded again come back to the same war", async () => {
  let { a, b, code } = await war();
  go(a, 4);
  march(b, 4);
  await pass(8000);
  a.do(({ duel }) => duel.room.socket.close());
  march(a, -2);
  assert.ok(await until(() => !b.duel.here), "the other is told");
  assert.ok(await until(() => a.duel.live && a.duel.here && b.duel.here), "it comes back");
  assert.match(b.duel.said.map((s) => s.text).join(), /dropped out.*is back/);
  await pass(5000);
  assert.equal(a.duel.link.pending.length, 0, "what was ordered without a line is not lost");
  b.drop();
  b = await page({ storage: b.storage });
  assert.ok(await until(() => b.duel.playing && b.session.hud.tick > 300));
  a.seen.clear();
  march(b, 3);
  await pass(8000);
  same(a, b, 4);
  assert.equal(b.duel.link.pending.length, 0, "orders given after it are carried out");
  // The room itself starts again, as with every release.
  restart(code);
  march(a, 1);
  await pass(8000);
  same(a, b, 4);
});

test("a page whose war went wrong plays it again, once", async () => {
  const { a, b } = await war();
  // As on a slow line: turns are still on their way when the page asks for the past.
  b.trip = () => 400;
  go(a);
  march(a, 2);
  await pass(4000);
  b.session.core.step();
  assert.ok(await until(() => b.duel.splits > 0));
  assert.ok(await until(() => a.duel.playing && b.duel.playing));
  await pass(4000);
  a.seen.clear();
  b.seen.clear();
  await pass(8000);
  assert.deepEqual([a.duel.splits, b.duel.splits], [1, 1]);
  assert.ok(!a.duel.broken && !b.duel.broken);
  a.duel.splits = b.duel.splits = 0;
  same(a, b, 4);
  Object.assign(b.duel, { splits: 1 });
  b.session.core.step();
  assert.ok(await until(() => b.duel.broken), "the second time it says so");
});

test("who may come in, and what they are told", async () => {
  const { a, b, code } = await war();
  const c = await page();
  c.do(({ duel }) => duel.join(code));
  assert.ok(await until(() => /already/.test(c.duel.over ?? "")), "a third player is turned away");
  c.do(({ duel }) => duel.join("ZZZZZZ"));
  assert.ok(await until(() => /closed/.test(c.duel.over ?? "")), "nobody opened that one");
  await c.do(({ duel }) => duel.open({ ...SETUP, build: "another" }));
  assert.ok(await until(() => /version/.test(c.duel.over ?? "")));
  await c.do(({ duel }) => duel.open(SETUP));
  await until(() => c.duel.live);
  const d = await page();
  d.do(({ duel }) => duel.join(c.duel.room.code));
  assert.ok(await until(() => d.duel.here));
  c.do(({ duel }) => duel.leave());
  assert.ok(await until(() => /left/.test(d.duel.over ?? "")), "a guest is told when the room is closed");
  a.do(({ duel }) => duel.say("Hello <b>there</b>"));
  a.do(({ duel }) => duel.say("   "));
  assert.ok(await until(() => b.duel.said.length > 0));
  await pass(500);
  assert.deepEqual(
    b.duel.said.map((s) => [s.side, s.text]),
    [[1, "Hello <b>there</b>"]],
  );
  b.drop();
  assert.ok(await until(() => !a.duel.here), "the other is told of a drop");
  const { tick } = a.session.hud;
  a.do(({ duel }) => duel.alone());
  go(a);
  await pass(1000);
  assert.ok(a.session.hud.tick > tick && !a.duel.on, "one can play on alone");
});

test("the clock waits for a page that is slow", async () => {
  const { a, b } = await war();
  go(a);
  await pass(2000);
  b.trip = () => 0;
  const { advance } = b.session;
  b.session.advance = () => {};
  assert.ok(await until(() => a.duel.held === 0), "the other hears whom it waits for");
  const known = a.duel.link.known;
  await pass(3000);
  assert.equal(a.duel.link.known, known);
  b.session.advance = advance;
  assert.ok(await until(() => a.duel.link.known > known + 20 && a.duel.held < 0));
  a.seen.clear();
  b.seen.clear();
  await pass(4000);
  same(a, b, 2);
});

test("a room listens only to what makes sense", async () => {
  const bad = [
    { t: "order", k: 0, c: [[0, 1]] },
    { t: "at", n: 1e6, d: 0 },
    { t: "from", n: "1" },
    { t: "chat", text: 4 },
    { t: "nonsense" },
  ];
  for (const m of bad) {
    const { a, b } = await war();
    say(b, m);
    assert.ok(await until(() => /stopped listening/.test(b.duel.over ?? "")), JSON.stringify(m));
    assert.ok(a.duel.on);
    clear();
  }
  const { b } = await lobby();
  for (let i = 0; i < 80; i++) say(b, { t: "chat", text: "spam" });
  assert.ok(await until(() => /stopped listening/.test(b.duel.over ?? "")), "too many at once");
  assert.equal(SHUT.rude, 4003);
});

test("orders given while the other is away outlive a room that sleeps", async () => {
  const { a, b, code } = await war();
  go(a);
  await pass(1500);
  b.drop();
  await pass(500);
  march(a, 1);
  await pass(500);
  // Its lines stay open, and nobody tells the page.
  restart(code);
  march(a, 2);
  await pass(2000);
  assert.ok(a.duel.on && !a.duel.over, "the room still listens");
  const back = await page({ storage: b.storage });
  assert.ok(await until(() => back.duel.playing && a.duel.here));
  await pass(6000);
  assert.equal(a.duel.link.pending.length, 0, "every order came back in a turn");
  same(a, back, 4);
});

test("a page that is loaded again gets on with a room that then sleeps", async () => {
  const { a, b, code } = await war();
  go(a);
  await pass(1500);
  b.drop();
  await pass(500);
  march(a, 3);
  await pass(500);
  a.drop();
  const again = await page({ storage: a.storage });
  assert.ok(await until(() => again.duel.playing));
  await pass(1000);
  restart(code);
  march(again, 1);
  await pass(4000);
  assert.ok(again.duel.on && !again.duel.over, "the room still listens");
});

test("a turn that was missed is asked for, and not played as empty", async () => {
  const { a, b } = await war();
  go(a);
  await pass(2000);
  const { link } = b.duel;
  // The next turn is lost on the way.
  const { hear } = link;
  let lost = 0;
  link.hear = (n, c) => (lost++ ? hear.call(link, n, c) : undefined);
  march(a, 2);
  await pass(8000);
  assert.ok(lost > 1);
  assert.equal(b.duel.splits, 0);
  same(a, b, 4);
});

test("a war begun by two is never taken for one that can be saved", async () => {
  const { a, b } = await war();
  go(a);
  await pass(1000);
  assert.ok(a.session.shared);
  b.drop();
  await pass(500);
  a.do(({ duel }) => duel.alone());
  assert.ok(a.session.shared && !a.session.link);
  a.session.begin(1, 0);
  assert.ok(!a.session.shared);
});

test("the door refuses strangers and setups that are not one", async () => {
  const open = (body, headers) => ask("/api/rooms", { method: "POST", body, headers });
  const good = JSON.stringify(SETUP);
  assert.equal((await open(good, { Origin: "http://elsewhere" })).status, 403);
  assert.equal((await open("{", {})).status, 400);
  assert.equal((await open(JSON.stringify({ ...SETUP, side: 2 }), {})).status, 400);
  assert.equal((await open(" ".repeat(5000), {})).status, 413);
  assert.equal((await ask("/api/rooms/abc")).status, 404);
  // Forty rooms a day for one address, and with IPv6 for its whole network.
  const from = (tail) => open(good, { "CF-Connecting-IP": `2001:db8:1:2::${tail}` });
  for (let i = 0; i < 40; i++) assert.equal((await from(i)).status, 200);
  assert.equal((await from("ffff")).status, 429);
  assert.equal((await open(good, { "CF-Connecting-IP": "2001:db8:9::1" })).status, 200);
});

test("an empty room is cleared away", async () => {
  const { a, b, code } = await lobby();
  const state = env.ROOMS.all.get(code);
  await state.object.alarm();
  assert.ok(a.duel.live, "not while somebody is in it");
  a.drop();
  b.drop();
  await pass(100);
  await state.object.alarm();
  assert.ok(state.storage.kv.get("setup"), "not when they left a moment ago");
  await pass(31 * 60_000);
  await state.object.alarm();
  assert.equal(state.storage.kv.get("setup"), undefined);
});

test("a war survives minutes without a line", async () => {
  const { a, b } = await war();
  go(a);
  await pass(1500);
  b.cut();
  await pass(5 * 60_000);
  assert.ok(b.duel.on && !b.duel.over && !a.duel.here, "it goes on calling");
  b.offline = false;
  assert.ok(await until(() => b.duel.live && a.duel.here));
  await pass(3000);
  same(a, b, 4);
});

test("more orders than the room can hold are asked for later", async () => {
  const { a, b } = await war();
  go(a);
  await pass(1500);
  b.cut();
  await pass(500);
  const taken = () => a.duel.link.pending.length;
  for (let i = 0; i < 12; i++) {
    a.do(({ session }) => {
      for (let j = 0; j < 400; j++) session.send("pace", session.mine[0].id, j % 2);
    });
    await pass(300);
  }
  assert.ok(taken() > 4000 && !a.duel.over, "the room still listens");
  b.offline = false;
  assert.ok(await until(() => b.duel.live && a.duel.here));
  assert.ok(await until(() => !taken(), 30_000), `all came back: ${taken()} left`);
  await pass(2000);
  assert.ok(!a.duel.over && !b.duel.over);
  same(a, b, 4);
});

test("a room is gone when its host closes it before the war", async () => {
  const { a, b, code } = await lobby();
  a.do(({ duel }) => duel.quit());
  await pass(500);
  assert.ok(!b.duel.on, "the guest is told");
  const late = await page();
  late.do(({ duel }) => duel.join(code));
  assert.ok(await until(() => /closed/.test(late.duel.over ?? "")));
});

test("the dev menu's orders reach both pages, which both hear of them", async () => {
  const { a, b } = await war();
  const heard = [[], []];
  [a, b].forEach((p, i) => (p.session.onCheat = (side, [op]) => heard[i].push([side, op])));
  go(a);
  await pass(1500);
  a.do(({ session }) => {
    session.send("refit", -1);
    session.send("reveal", session.side, 1);
    session.send("finish", 9, 9);
  });
  assert.ok(await until(() => a.session.over && b.session.over), "the war ends for both");
  const { side } = a.session;
  assert.deepEqual(
    heard[0],
    [OPS.refit, OPS.reveal, OPS.finish].map((op) => [side, op]),
  );
  assert.deepEqual(heard[1], heard[0]);
  assert.ok(b.session.cheats.used);
  same(a, b, 1);
});
