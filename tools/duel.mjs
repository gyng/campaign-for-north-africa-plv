// Two pages play each other through a real room server: `node tools/duel.mjs`. The rules of the rooms, bad lines and
// the like are in tools/tests/duel.test.mjs, which needs neither. This is for what they leave out: that the page, the
// browser's sockets and storage, and the worker work together.
// It serves the page and the rooms itself. With CNA_URL it plays on that page, which has to be built with VITE_ROOMS,
// and starts rooms there if nobody has.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { freePort, frozen } from "./frozen.mjs";

let wrong = 0;
const check = (name, ok, more = "") => {
  if (!ok) wrong++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${more}`);
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const up = (url) =>
  fetch(url).then(
    () => true,
    () => false,
  );

if (process.env.CNA_URL && !process.env.VITE_ROOMS)
  throw new Error("say with VITE_ROOMS where the page looks for rooms");
const ROOMS = (process.env.VITE_ROOMS ??= `http://127.0.0.1:${await freePort()}`);
const given = process.env.CNA_URL;
const url = (process.env.CNA_URL ??= `http://127.0.0.1:${await freePort()}/`);
let rooms;
let told = "";
if (!(await up(ROOMS))) {
  const command = [
    "npx",
    "wrangler",
    "dev",
    "--port",
    new URL(ROOMS).port,
    "--inspector-port",
    "0",
    "--var",
    `ORIGINS:${new URL(url).origin}`,
    "--show-interactive-dev-session=false",
    // Rooms left behind by a test that was stopped can crash the local server, so each test starts with none.
    "--persist-to",
    `"${mkdtempSync(join(tmpdir(), "africa-rooms-"))}"`,
  ];
  rooms = spawn(command.join(" "), { shell: true, stdio: "pipe" });
  for (const s of [rooms.stdout, rooms.stderr]) s.on("data", (d) => (told += d));
}
// The rooms start up while the page is built.
const served = given ? null : await frozen(Number(new URL(url).port));
// Read only now, because it looks for the address of the page.
const { launch } = await import("./browser.mjs");
const until = (page, f, arg = null, timeout = 20000) =>
  page.waitForFunction(f, arg, { timeout, polling: 50 }).then(
    () => true,
    () => false,
  );
let browser;
try {
  for (let i = 0; i < 900 && !(await up(ROOMS)); i++) await wait(100);
  if (!(await up(ROOMS))) throw new Error(`no rooms at ${ROOMS}\n${told}`);
  const all = await launch(["--mute-audio"]);
  browser = all.browser;
  mkdirSync(".shots", { recursive: true });
  const small = { width: 1280, height: 720, plain: true };
  // One of them draws, so that a war against somebody is seen with everything on.
  const [one, two, three] = await Promise.all([
    all.page({ ...small, plain: false }),
    all.page(small),
    all.page(small),
  ]);
  const [a, b, c] = [one.page, two.page, three.page];
  const code = await a.evaluate(async () => {
    const { duel } = cna.desk;
    await duel.open({ scenario: 0, ruleset: 0, help: 0, side: 1, strict: false, build: cna.build });
    return duel.room.code;
  });
  check("a room opens", /^[A-Z2-9]{6}$/.test(code), code);
  const join = (page) => page.evaluate((code) => cna.desk.duel.join(code), code);
  await join(b);
  check(
    "both see that the other is here",
    (await until(a, () => cna.desk.duel.here)) && (await until(b, () => cna.desk.duel.here)),
  );
  await a.screenshot({ path: ".shots/lobby.png" });
  for (const p of [a, b]) await p.evaluate(() => cna.desk.duel.prepare(true));
  check(
    "both are in the war",
    (await until(a, () => cna.desk.duel.playing)) && (await until(b, () => cna.desk.duel.playing)),
  );
  const seat = () => ({ side: cna.session.side, paused: cna.session.paused });
  const seats = [await a.evaluate(seat), await b.evaluate(seat)];
  check("on its own side each, and paused", seats[0].side === 1 && seats[1].side === 0 && seats[0].paused);

  /** Notes from now on every digest that a page sends, by turn. */
  const listen = (page) =>
    page.evaluate(() => {
      window.seen = {};
      const { link } = cna.desk.duel;
      if (link.heard) return;
      link.heard = true;
      const { at } = link.line;
      link.line.at = (n, d) => ((window.seen[n] = d), at(n, d));
    });
  /** Waits until both have sent so many digests of the same turns, and compares them. */
  const same = async (name, least) => {
    await listen(a);
    await listen(b);
    let both = [];
    let [x, y] = [{}, {}];
    for (let i = 0; i < 300 && both.length < least; i++) {
      await wait(100);
      [x, y] = [await a.evaluate(() => window.seen), await b.evaluate(() => window.seen)];
      both = Object.keys(x).filter((n) => n in y);
    }
    check(name, both.length >= least && both.every((n) => x[n] === y[n]), `${both.length} digests`);
  };
  const march = (page, dx) =>
    page.evaluate((dx) => {
      const { session, world } = cna;
      for (const u of session.mine.slice(0, 3)) session.send("move", u.id, world.grid.at(u.x + dx, u.z + 1));
      return session.mine[0].goal >= 0;
    }, dx);
  await b.evaluate(() => cna.session.setSpeed(2));
  check(
    "one player starts the clock for both",
    await until(a, () => !cna.session.paused && cna.session.speed === 2),
  );
  await march(a, -3);
  check("an own order shows at once", await march(b, 4));
  await same("the two wars are the same", 4);

  await a.evaluate(() => cna.desk.duel.say("Hello <b>there</b>"));
  check(
    "chat arrives as plain text",
    await until(b, () => document.querySelector("#chat")?.textContent.includes("<b>there</b>")),
  );
  // By hand, for the console is a part of the page that nothing else opens.
  await a.keyboard.press("Backquote");
  await a.fill(".dev input", "skip 1");
  await a.press(".dev input", "Enter");
  check(
    "the console says what it cannot do in this war",
    await until(a, () => /Not against/.test(document.querySelector(".dev .bad")?.textContent)),
  );
  await a.fill(".dev input", "refit all");
  await a.press(".dev input", "Enter");
  const heard = () => {
    const chat = document.querySelector("#chat")?.textContent ?? "";
    return /opened the dev menu/.test(chat) && /used the dev menu: units made fresh/.test(chat);
  };
  check("both hear of the dev menu", (await until(a, heard)) && (await until(b, heard)));
  await a.screenshot({ path: ".shots/duel.png" });
  await a.keyboard.press("Escape");
  check("and Esc closes it", await until(a, () => !document.querySelector(".dev")));

  await a.evaluate(() => {
    window.old = cna.desk.duel.room.socket;
    window.old.close();
  });
  await march(a, -2);
  check(
    "a dropped line comes back, with the orders given meanwhile",
    await until(a, () => {
      const { live, here, link, room } = cna.desk.duel;
      return room.socket !== window.old && live && here && !link.pending.length;
    }),
  );
  await b.reload();
  check(
    "a page that is loaded again is back in the war",
    await until(b, () => window.cna?.desk.duel.playing),
  );
  await march(b, 3);
  await same("and plays the same one", 3);
  // An own order leaves the list only when the room has sent it back in a turn.
  check(
    "orders given after a reload are carried out",
    await until(b, () => !cna.desk.duel.link.pending.length),
  );

  await join(c);
  check("a third player is turned away", await until(c, () => /already/.test(cna.desk.duel.over ?? "")));
  await two.close();
  check("the other is told of a drop", await until(a, () => !cna.desk.duel.here));
  check(
    "nobody saw them differ",
    !(await a.evaluate(() => cna.desk.duel.broken || cna.desk.duel.splits > 0)),
  );
  const errors = [one, two, three].flatMap((p) => p.errors);
  check("no errors", !errors.length, errors.slice(0, 3).join(" | "));
} finally {
  await browser?.close();
  served?.stop();
  if (rooms && process.platform === "win32") spawnSync("taskkill", ["/pid", String(rooms.pid), "/t", "/f"]);
  else rooms?.kill();
}
process.exit(wrong ? 1 : 0);
