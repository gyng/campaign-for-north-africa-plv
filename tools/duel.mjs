// Two pages play each other through a room on this computer: `VITE_ROOMS=http://127.0.0.1:8787 node tools/frozen.mjs 4297 tools/duel.mjs`.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const url = process.env.CNA_URL ?? "http://127.0.0.1:4297/";
mkdirSync("dist", { recursive: true });
const rooms = spawn(
  "npx",
  [
    "wrangler",
    "dev",
    "--port",
    "8787",
    "--var",
    `ORIGINS:${new URL(url).origin}`,
    "--show-interactive-dev-session=false",
    // Rooms left behind by a test that was stopped can crash the local server, so each test starts with none.
    "--persist-to",
    `"${mkdtempSync(join(tmpdir(), "africa-rooms-"))}"`,
  ],
  { shell: true, stdio: "pipe" },
);
let told = "";
for (const s of [rooms.stdout, rooms.stderr]) s.on("data", (d) => (told += d));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let wrong = 0;
const check = (name, ok, more = "") => {
  if (!ok) wrong++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${more}`);
};
const until = async (page, f, ms = 15000) =>
  page.waitForFunction(f, null, { timeout: ms }).then(
    () => true,
    () => false,
  );
let browser;
try {
  for (let i = 0; i < 80 && !/Ready on/.test(told); i++) await wait(500);
  if (!/Ready on/.test(told)) throw new Error(told);
  browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--mute-audio"] });
  const errors = [];
  const open = async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(url);
    await until(page, () => window.cna);
    return page;
  };
  const [a, b] = [await open(), await open()];
  const code = await a.evaluate(async () => {
    const { duel } = cna.desk;
    const build = cna.build;
    await duel.open({ scenario: 0, ruleset: 0, side: 1, strict: false, build });
    return duel.room.code;
  });
  check("a room opens", /^[A-Z2-9]{6}$/.test(code), code);
  const duel = (page, f) => page.evaluate(f);
  await b.evaluate((code) => cna.desk.duel.join(code), code);
  check("the room tells who is here", await until(a, () => cna.desk.duel.here));
  await duel(a, () => cna.desk.duel.prepare(true));
  check("one sees that the other is ready", await until(b, () => cna.desk.duel.ready[1]));
  await wait(700);
  check(
    "one alone does not start it",
    !(await a.evaluate(() => cna.desk.duel.playing)) && !(await b.evaluate(() => cna.desk.duel.playing)),
  );
  await duel(b, () => cna.desk.duel.leave());
  check("a guest can leave", await until(a, () => cna.desk.duel.on && !cna.desk.duel.here));
  await b.evaluate((code) => cna.desk.duel.join(code), code);
  check("and somebody can take the place", await until(b, () => cna.desk.duel.live && cna.desk.duel.here));
  await duel(a, () => cna.desk.duel.prepare(false));
  await duel(b, () => cna.desk.duel.prepare(true));
  await wait(700);
  check("one can take it back", !(await b.evaluate(() => cna.desk.duel.playing)));
  await a.screenshot({ path: ".shots/lobby.png" });
  await duel(a, () => cna.desk.duel.prepare(true));
  check(
    "both are in the war",
    (await until(a, () => cna.desk.duel.playing)) && (await until(b, () => cna.desk.duel.playing)),
  );
  check(
    "the sides differ",
    (await a.evaluate(() => cna.session.side)) === 1 && (await b.evaluate(() => cna.session.side)) === 0,
  );
  check("it starts paused", await a.evaluate(() => cna.session.paused));

  /** Every digest that a page sends, by turn. */
  const listen = (page) =>
    page.evaluate(() => {
      window.seen = {};
      const { link } = cna.desk.duel;
      const { at } = link.line;
      link.line.at = (n, d) => ((window.seen[n] = d), at(n, d));
    });
  const same = async () => {
    const [x, y] = [await a.evaluate(() => window.seen), await b.evaluate(() => window.seen)];
    const both = Object.keys(x).filter((n) => n in y);
    return { count: both.length, equal: both.every((n) => x[n] === y[n]) };
  };
  await listen(a);
  await listen(b);
  await b.evaluate(() => cna.session.setSpeed(2));
  check(
    "one player starts the clock for both",
    await until(a, () => !cna.session.paused && cna.session.speed === 2),
  );
  const move = (page, dx) =>
    page.evaluate((dx) => {
      const { session, world } = cna;
      for (const u of session.mine.slice(0, 3)) session.send("move", u.id, world.grid.at(u.x + dx, u.z + 1));
    }, dx);
  await move(a, -3);
  await move(b, 4);
  check("an own order shows at once", await b.evaluate(() => cna.session.mine[0].goal >= 0));
  await wait(6000);
  let s = await same();
  check("the two wars are the same", s.equal && s.count > 3, `${s.count} digests`);
  for (let i = 0; i < 8; i++) {
    await b.evaluate((i) => cna.session.send("pace", cna.session.mine[0].id, i % 2), i);
    await wait(400);
  }
  const lag = await b.evaluate(() => cna.desk.duel.link.lag);
  check("orders take effect soon", lag < 450, `${Math.round(lag)} ms`);
  // Turns reach one of them late and in bursts, in their order, as over a bad line.
  await b.evaluate(() => {
    const { link } = cna.desk.duel;
    const hear = link.hear.bind(link);
    let due = 0;
    const queue = [];
    window.bad = true;
    link.hear = (n, c) => {
      due = Math.max(due, performance.now() + (window.bad ? Math.random() ** 3 * 900 : 0));
      // One queue, because two timers may go off in the wrong order, and a real line never does that.
      queue.push([n, c]);
      setTimeout(() => hear(...queue.shift()), due - performance.now());
    };
    window.seen = {};
  });
  await a.evaluate(() => void (window.seen = {}));
  await move(b, -3);
  await move(a, 2);
  await wait(6000);
  s = await same();
  check("over a bad line they stay the same", s.equal && s.count > 2, `${s.count} digests`);
  await b.evaluate(() => {
    window.bad = false;
  });
  await wait(1000);

  await a.evaluate(() => cna.desk.duel.say("Hello <b>there</b>"));
  check(
    "chat arrives as plain text",
    await until(b, () => document.querySelector("#chat")?.textContent.includes("<b>there</b>")),
  );
  await b.screenshot({ path: ".shots/duel.png" });

  await a.evaluate(() => cna.desk.duel.room.socket.close());
  await move(a, -2);
  await wait(4000);
  check("a dropped line comes back", await a.evaluate(() => cna.desk.duel.live && cna.desk.duel.here));
  await b.reload();
  await until(b, () => window.cna?.desk.duel.playing);
  await wait(3000);
  await listen(b);
  await move(b, 3);
  await wait(6000);
  s = await same();
  check("after a reload it is the same war", s.equal && s.count > 2, `${s.count} digests`);
  // An own order leaves the list only when the room has sent it back in a turn.
  await wait(1000);
  const left = await b.evaluate(() => cna.desk.duel.link.pending.length);
  check("orders given after a reload are carried out", !left, `${left} left`);
  check(
    "nobody saw them differ",
    !(await a.evaluate(() => cna.desk.duel.broken || cna.desk.duel.splits > 0)),
  );

  // As on a slow line: turns are still on their way when the page asks for the past.
  await b.evaluate(() => {
    const { room } = cna.desk.duel;
    const send = room.send.bind(room);
    room.send = (m) => (m.t === "from" ? setTimeout(() => send(m), 400) : send(m));
    cna.session.core.step();
  });
  await until(b, () => cna.desk.duel.splits > 0);
  await until(b, () => cna.desk.duel.playing);
  await wait(5000);
  check(
    "a page that went wrong is put right",
    await b.evaluate(() => cna.desk.duel.splits === 1 && !cna.desk.duel.broken),
  );
  await listen(a);
  await listen(b);
  await wait(4000);
  s = await same();
  check("and is the same again", s.equal && s.count > 1, `${s.count} digests`);

  const c = await open();
  await c.evaluate((code) => cna.desk.duel.join(code), code);
  check("a third player is turned away", await until(c, () => /already/.test(cna.desk.duel.over ?? "")));
  const other = await c.evaluate(async () => {
    const { duel } = cna.desk;
    await duel.open({ scenario: 0, ruleset: 0, side: 0, strict: false, build: cna.build });
    return duel.room.code;
  });
  const d = await open();
  await d.evaluate((code) => cna.desk.duel.join(code), other);
  await until(d, () => cna.desk.duel.here);
  await c.evaluate(() => cna.desk.duel.leave());
  check(
    "a guest is told when the room is closed",
    await until(d, () => /left/.test(cna.desk.duel.over ?? "")),
  );
  await b.context().close();
  check("the other is told of a drop", await until(a, () => !cna.desk.duel.here));
  await a.evaluate(() => cna.desk.duel.alone());
  await a.evaluate(() => (window.before = cna.session.hud.tick));
  check("one can play on alone", await until(a, () => cna.session.hud.tick > window.before));
  check("no errors", !errors.length, errors.slice(0, 3).join(" | "));
} finally {
  await browser?.close();
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(rooms.pid), "/t", "/f"]);
  else rooms.kill();
}
process.exit(wrong ? 1 : 0);
