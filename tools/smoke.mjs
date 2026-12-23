// Plays the opening through the real controls, then checks what only a browser can get wrong.
// Starts its own server if none is up, and stops it again.
import { spawn, spawnSync } from "node:child_process";
import { utimesSync } from "node:fs";
import { open, URL } from "./browser.mjs";

const up = () =>
  fetch(URL).then(
    (r) => r.ok,
    () => false,
  );
let server;
if (!(await up())) {
  server = spawn("node", ["tools/dev.mjs"], { stdio: "ignore" });
  for (let i = 0; i < 120 && !(await up()); i++) await new Promise((done) => setTimeout(done, 500));
}
let failed = 0;
const check = (name, ok, more = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${more}`);
};
const { browser, page, errors } = await open();
try {
  const tick = () => page.evaluate(() => window.cna.session.hud.tick);
  const unit = (id) => page.evaluate((id) => ({ ...window.cna.session.units.get(id) }), id);
  /** Where a town is on screen. */
  const town = (key) =>
    page.evaluate((key) => {
      const { session, world } = window.cna;
      const t = session.towns[session.catalog.towns.findIndex((t) => t.key === key)];
      return world.camera.screen(t.x, 0, t.z).slice(0, 2);
    }, key);

  await page.getByRole("button", { name: "New campaign" }).click();
  await page.getByRole("button", { name: "Race for Tobruk" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(1500);
  check("a war starts from the menu", (await tick()) > 5);
  await page.evaluate(() => cna.desk.set({ plans: true, spy: true }));
  await page.waitForTimeout(600);
  check("the generals' plans are on the map", (await page.locator("#labels .why").count()) > 2);
  await page.evaluate(() => cna.desk.set({ plans: false, spy: false }));

  /** Where a unit's counter is on screen. */
  const counter = (id) =>
    page.evaluate((id) => {
      const { counters, camera } = window.cna.world;
      const p = counters.placed.get(id);
      return camera.screen(p.x, p.mesh.position.y, p.z).slice(0, 2);
    }, id);
  await page.mouse.click(...(await counter(0)));
  await page.waitForSelector(".card");
  check(
    "a click on a counter opens its card",
    (await page.locator(".card h2").innerText()).includes("5th Light"),
  );
  await page.keyboard.press("Space");
  const held = await tick();
  await page.waitForTimeout(400);
  check("Space pauses", (await tick()) === held);

  const at = await town("agedabia");
  await page.mouse.move(...at);
  await page.waitForSelector(".forecast");
  check("the pointer shows a forecast", (await page.locator(".forecast").innerText()).includes("days"));
  await page.mouse.click(...at, { button: "right" });
  check("a right click gives an order while paused", (await unit(0)).goal >= 0);
  const from = (await unit(0)).hex;
  await page.evaluate(() => window.cna.session.setSpeed(4));
  await page.waitForTimeout(3500);
  check("the unit sets off", (await unit(0)).hex !== from);

  const further = await town("benghazi");
  await page.keyboard.down("Shift");
  await page.mouse.click(...(further[1] > 60 ? further : [700, 700]), { button: "right" });
  await page.keyboard.up("Shift");
  check("Shift adds a second stop", (await unit(0)).last >= 0);
  await page.keyboard.press("t");
  check("T hands a unit to its commander", (await unit(0)).delegated === 1);
  await page.keyboard.press("t");
  await page.keyboard.press("Escape");
  await page.mouse.move(150, 420);
  await page.mouse.down();
  await page.mouse.move(1250, 760, { steps: 8 });
  await page.mouse.up();
  check("a box picks several", (await page.evaluate(() => window.cna.desk.picked.length)) > 1);
  await page.mouse.dblclick(...(await counter(0)));
  const picked = await page.evaluate(() => window.cna.desk.units.map((u) => u.arm));
  check("a double click picks all of a kind", picked.length > 1 && new Set(picked).size === 1, picked.join());
  check(
    "the to-do list ticks things off",
    (await page.evaluate(() => JSON.parse(localStorage.getItem("africa.learnt")).includes("several"))) &&
      (await page.locator("#todo li.done").count()) > 0,
  );
  check("the staff give advice", (await page.locator("#advisor p").innerText()).length > 20);

  await page.getByRole("button", { name: "Supply", exact: true }).click();
  check("supply shows the dumps", (await page.locator(".dump").count()) > 0);
  const own = await page.evaluate(() => {
    const { session, desk } = window.cna;
    const d = [...session.dumps.values()].find((d) => d.side === session.side && d.base === 0);
    desk.goTo(d.x, d.z, 30);
    return d.id;
  });
  await page.waitForTimeout(1500);
  const box = await page.locator(`[data-dump="${own}"]`).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.getByRole("radio", { name: "First", exact: true }).click();
  check(
    "a dump takes a priority",
    await page.evaluate(() => window.cna.session.dumps.get(window.cna.desk.dump).priority === 2),
  );
  await page.getByRole("button", { name: "Aircraft", exact: true }).click();
  const roads = await page.evaluate(() => window.cna.session.hud.roads);
  await page.getByRole("button", { name: "Fewer: Cover" }).click();
  await page.getByRole("button", { name: "More: Roads" }).click();
  check("a wing changes its job", (await page.evaluate(() => window.cna.session.hud.roads)) === roads + 1);
  const auto = () => page.evaluate(() => window.cna.session.hud.autoAir);
  const by = await auto();
  await page.keyboard.press("t");
  check("T hands over the open panel", (await auto()) !== by);
  await page.getByRole("button", { name: /Issues/ }).click({ timeout: 3000 });
  check("the issues are listed", (await page.locator("#todo .issue, #todo .ask").count()) > 0);
  await page.getByRole("button", { name: /Issues/ }).click();
  await page.keyboard.press("i");
  await page.getByRole("tab", { name: "Units" }).click();
  check("every number is under the hood", (await page.locator(".hood tbody tr").count()) > 3);
  await page.keyboard.press("Escape");
  await page.keyboard.press("e");
  check("the log has entries", (await page.locator(".log .entries li").count()) > 0);
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const { session, desk } = window.cna;
    const t = session.towns[session.catalog.towns.findIndex((t) => t.key === "tobruk")];
    desk.goTo(t.x, t.z, 26);
  });
  await page.waitForTimeout(1500);
  const place = await page.locator(".town", { hasText: "Tobruk" }).boundingBox();
  await page.mouse.click(place.x + place.width / 2, place.y + 8);
  check("a town opens its card", (await page.locator(".card h2").innerText()).includes("Tobruk"));
  await page.keyboard.press("Escape");

  // Touch a rules file, then a sim file. Each time the war should carry on where it was. A built copy cannot swap.
  for (const [what, file] of [
    ["a data edit", "data/rules.toml"],
    ["a sim edit", "crates/sim/src/air.rs"],
  ].slice(process.env.CNA_URL ? 2 : 0)) {
    const was = [await tick(), (await unit(0)).row];
    await page.evaluate(() => (window.oldCore = window.cna.session.core));
    utimesSync(file, new Date(), new Date());
    const start = Date.now();
    await page.waitForFunction(() => window.cna.session.core !== window.oldCore, null, { timeout: 60000 });
    const now = [await tick(), (await unit(0)).row];
    check(
      `${what} swaps in and keeps the war`,
      now[0] >= was[0] && now[1] === was[1],
      `${Date.now() - start} ms`,
    );
  }

  // The save is the seed and the orders. Loading it has to give the same war.
  const same = await page.evaluate(() => {
    const { session } = window.cna;
    session.setPaused(true);
    // The order of the units in the list may change, so the sim itself says whether it is the same.
    const before = session.core.digest();
    session.load(JSON.parse(JSON.stringify(session.save)));
    return before === session.core.digest();
  });
  check("a save loads the same war", same);

  await page.evaluate(() => window.cna.start({ side: 0, strict: true, scenario: 0 }));
  await page.keyboard.press("Space");
  const strict = await tick();
  await page.waitForTimeout(500);
  check(
    "full real time has no pause",
    (await tick()) > strict && (await page.getByLabel("Pause").count()) === 0,
  );

  await page.evaluate(() => window.cna.start({ side: 1, strict: false, scenario: 0 }));
  await page.waitForTimeout(300);
  check("the Commonwealth can be played", (await page.locator("#strip button").count()) > 4);

  await page.evaluate(() => window.cna.start({ side: 2, strict: false, scenario: 0 }));
  await page.keyboard.press("n");
  await page.waitForTimeout(600);
  await page.locator(".stats figure").first().waitFor({ timeout: 8000 });
  const both = await page.evaluate(() => new Set(window.cna.session.mine.map((u) => u.side)).size);
  check(
    "a watcher sees both sides",
    both === 2 && (await page.locator(".stats figure").count()) === 4,
    `${both} sides, ${await page.locator(".stats figure").count()} graphs, ${await page.evaluate(() => window.cna.desk.panel)}`,
  );

  // The last tick comes right after another one, when the page would otherwise skip a refresh.
  const told = await page.evaluate(() => {
    const { session, desk, start } = window.cna;
    start({
      side: 0,
      strict: false,
      scenario: session.catalog.scenarios.findIndex((s) => s.key === "derna"),
    });
    session.core.computer(0, true);
    for (;;) {
      desk.touch();
      const before = desk.now();
      session.run(1);
      if (session.over) return desk.now() > before;
    }
  });
  check("the page hears of the end of a war", told);
  const result = page.locator(".end .tally tbody tr");
  await result
    .first()
    .waitFor({ timeout: 4000 })
    .catch(() => {});
  check("the end of a war shows what it cost", (await result.count()) === 5, `${await result.count()} rows`);

  await page.getByRole("tab", { name: "Replay" }).click();
  await page.waitForTimeout(1500);
  const reel = await page.evaluate(() => {
    const { reel } = window.cna.desk;
    return reel && [reel.time > reel.film.start, reel.film.stills.length, reel.film.turns.length];
  });
  check("the war can be watched again", reel?.[0] && reel[1] > 20, `${reel}`);
  await page.getByRole("tab", { name: "Result" }).click();
  await page.waitForTimeout(200);
  check("and left again", await page.evaluate(() => window.cna.desk.reel === null));

  // Each campaign, those on other maps last, because the page loads again for them.
  const campaigns = await page.evaluate(() =>
    window.cna.session.catalog.scenarios.flatMap((s, scenario) =>
      s.kind === "draft" ? [] : [{ key: s.key, scenario, theatre: s.theatre }],
    ),
  );
  for (const { key, scenario, theatre } of campaigns) {
    const before = errors.length;
    const away = await page.evaluate((s) => !window.cna.session.core.here(s), scenario);
    const there = away ? page.waitForEvent("load") : null;
    await page.evaluate((scenario) => window.cna.start({ side: 2, strict: false, scenario }), scenario);
    await there;
    await page.waitForFunction(
      (key) => window.cna?.session.scene.key === key && !window.cna.session.demo,
      key,
    );
    await page.waitForTimeout(700);
    const units = await page.evaluate(() => window.cna.session.units.size);
    check(
      `${key} can be watched`,
      units > 0 && errors.length === before,
      `theatre ${theatre}, ${units} units`,
    );
  }

  check("nothing went wrong in the console", errors.length === 0, errors.join("\n"));
} finally {
  await browser.close();
  if (server) {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"]);
    else server.kill();
  }
}
process.exit(failed ? 1 : 0);
