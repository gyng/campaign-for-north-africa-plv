// Plays the opening through the real controls, then checks what only a browser can get wrong. What needs no page is
// in tools/tests. Parts run at once in one browser: `node tools/smoke.mjs`, or name some: `node tools/smoke.mjs opening`.
// Starts its own server if none is up, and stops it again.
import { spawn, spawnSync } from "node:child_process";
import { utimesSync } from "node:fs";
import { launch, URL } from "./browser.mjs";

const up = () =>
  fetch(URL).then(
    (r) => r.ok,
    () => false,
  );
let failed = 0;
const check = (name, ok, more = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${more}`);
};

/** What every part asks of its page. */
function hands({ page }) {
  const run = (f, arg) => page.evaluate(f, arg);
  return {
    run,
    tick: () => run(() => cna.session.hud.tick),
    unit: (id) => run((id) => ({ ...cna.session.units.get(id) }), id),
    /** Lets time go by for the page at once, in steps of a twentieth of a second. */
    pass: (seconds) =>
      run((n) => {
        for (let i = 0; i < n; i++) cna.pass(0.05);
      }, seconds * 20),
    /** Whether something becomes so. Panels follow a moment later. */
    soon: (f, arg) =>
      page.waitForFunction(f, arg, { timeout: 5000 }).then(
        () => true,
        () => false,
      ),
    /** Whether so many of these come to be on the page. */
    shows: (locator, least = 1) =>
      locator
        .nth(least - 1)
        .waitFor({ state: "attached", timeout: 5000 })
        .then(
          () => true,
          () => false,
        ),
    button: (name) => page.getByRole("button", { name, exact: true }),
  };
}

/** From the menu to a war, and every control once. */
async function opening(at) {
  const { page } = at;
  const { run, tick, unit, pass, soon, shows, button } = hands(at);
  await page.getByRole("button", { name: "New campaign" }).click();
  await page.getByRole("button", { name: "Race for Tobruk" }).click();
  await button("Start").click();
  check("a war starts from the menu", await soon(() => !cna.session.demo && cna.session.hud.tick > 5));
  await run(() => cna.desk.set({ plans: true, spy: true }));
  await pass(0.5);
  check("the generals' plans are on the map", await shows(page.locator("#labels .why"), 3));
  await run(() => cna.desk.set({ plans: false, spy: false }));

  /** Where a unit's counter and a town are on screen. */
  const counter = (id) =>
    run((id) => {
      const { counters, camera } = cna.world;
      const p = counters.placed.get(id);
      return camera.screen(p.x, p.mesh.position.y, p.z).slice(0, 2);
    }, id);
  const town = (key) =>
    run((key) => {
      const { session, world } = cna;
      const t = session.towns[session.catalog.towns.findIndex((t) => t.key === key)];
      return world.camera.screen(t.x, 0, t.z).slice(0, 2);
    }, key);
  await pass(3);
  await page.mouse.click(...(await counter(0)));
  await page.waitForSelector(".card");
  check(
    "a click on a counter opens its card",
    (await page.locator(".card h2").innerText()).includes("5th Light"),
  );
  await page.keyboard.press("Space");
  const held = await tick();
  await pass(0.5);
  check("Space pauses", (await tick()) === held);

  const goal = await town("agedabia");
  await page.mouse.move(...goal);
  await page.waitForSelector(".forecast");
  check("the pointer shows a forecast", (await page.locator(".forecast").innerText()).includes("days"));
  await page.mouse.click(...goal, { button: "right" });
  check("a right click gives an order while paused", (await unit(0)).goal >= 0);
  const from = (await unit(0)).hex;
  await run(() => cna.session.setSpeed(4));
  await pass(5);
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
  check("a box picks several", (await run(() => cna.desk.picked.length)) > 1);
  await page.mouse.dblclick(...(await counter(0)));
  const picked = await run(() => cna.desk.units.map((u) => u.arm));
  check("a double click picks all of a kind", picked.length > 1 && new Set(picked).size === 1, picked.join());
  check(
    "the to-do list ticks things off",
    (await soon(() => localStorage.getItem("africa.learnt")?.includes("several"))) &&
      (await shows(page.locator("#todo li.done"))),
  );
  check("the staff give advice", (await page.locator("#advisor p").innerText()).length > 20);

  await button("Supply").click();
  check("supply shows the dumps", await shows(page.locator(".dump")));
  const own = await run(() => {
    const { session, desk } = cna;
    const d = [...session.dumps.values()].find((d) => d.side === session.side && d.base === 0);
    desk.goTo(d.x, d.z, 30);
    return d.id;
  });
  await pass(2);
  const middle = async (locator) => {
    const box = await locator.boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  await page.mouse.click(...(await middle(page.locator(`[data-dump="${own}"]`))));
  await page.getByRole("radio", { name: "First", exact: true }).click();
  check("a dump takes a priority", await run(() => cna.session.dumps.get(cna.desk.dump).priority === 2));
  await button("Aircraft").click();
  await page.getByRole("button", { name: "Fewer: Strikes" }).click();
  // Until this click the staff share out the aircraft, and may do so again at any second.
  await soon(() => cna.session.hud.autoAir === 0);
  const roads = await run(() => cna.session.hud.roads);
  await page.getByRole("button", { name: "More: Roads" }).click();
  check("bombers change their job", await soon((n) => cna.session.hud.roads === n, roads + 1));
  const auto = () => run(() => cna.session.hud.autoAir);
  const by = await auto();
  await page.keyboard.press("t");
  check("T hands over the open panel", (await auto()) !== by);
  await page.getByRole("button", { name: /Issues/ }).click({ timeout: 3000 });
  check("the issues are listed", await shows(page.locator("#todo .issue, #todo .ask")));
  await page.getByRole("button", { name: /Issues/ }).click();
  await page.keyboard.press("i");
  await page.getByRole("tab", { name: "Units" }).click();
  check("every number is under the hood", await shows(page.locator(".hood tbody tr"), 4));
  await page.keyboard.press("Escape");
  // The first weeks may be quiet.
  await run(() => {
    for (let i = 0; i < 2000 && !cna.desk.log.entries.length; i++) cna.pass(0.05);
  });
  await page.keyboard.press("e");
  check("the log has entries", await shows(page.locator(".log .entries li")));
  await page.keyboard.press("Escape");
  await run(() => {
    const { session, desk } = cna;
    const t = session.towns[session.catalog.towns.findIndex((t) => t.key === "tobruk")];
    desk.goTo(t.x, t.z, 26);
  });
  await pass(2);
  const place = await page.locator(".town", { hasText: "Tobruk" }).boundingBox();
  await page.mouse.click(place.x + place.width / 2, place.y + 8);
  await page.waitForSelector(".card h2");
  check("a town opens its card", (await page.locator(".card h2").innerText()).includes("Tobruk"));
}

/** Other seats, and the end of a war. */
async function ending(at) {
  const { page } = at;
  const { run, tick, pass, soon, shows } = hands(at);
  await run(() => cna.start({ side: 0, strict: true, scenario: 0 }));
  await page.locator("#strip button").first().waitFor();
  await page.keyboard.press("Space");
  const strict = await tick();
  await pass(0.5);
  check(
    "full real time has no pause",
    (await tick()) > strict && (await page.getByLabel("Pause").count()) === 0,
  );
  await run(() => cna.start({ side: 1, strict: false, scenario: 0 }));
  check(
    "the Commonwealth can be played",
    (await shows(page.locator("#strip button"), 5)) && (await shows(page.getByLabel("Pause"))),
  );
  await run(() => cna.start({ side: 2, strict: false, scenario: 0 }));
  // The graphs begin with the first count, a little way into the war.
  await pass(5);
  await page.keyboard.press("n");
  const graphs = page.locator(".stats figure");
  check(
    "a watcher has the graphs of both sides",
    (await shows(graphs, 4)) && (await graphs.count()) === 4,
    `${await graphs.count()} graphs`,
  );

  // The last tick comes right after another one, when the page would otherwise skip a refresh.
  const told = await run(() => {
    const { session, desk, start } = cna;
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
  const rows = page.locator(".end .tally tbody tr");
  check(
    "the end of a war shows what it cost",
    (await shows(rows, 5)) && (await rows.count()) === 5,
    `${await rows.count()} rows`,
  );
  await page.getByRole("tab", { name: "Replay" }).click();
  check(
    "the war can be watched again",
    await soon(() => {
      const { reel } = cna.desk;
      return reel && reel.time > reel.film.start && reel.film.stills.length > 20;
    }),
  );
  await page.getByRole("tab", { name: "Result" }).click();
  check("and left again", await soon(() => cna.desk.reel === null));
}

/** Every campaign with everything drawn. This is the part that finds a broken shader or a missing model. */
async function drawn(at, theatre) {
  const { errors } = at;
  const { run, pass, soon } = hands(at);
  const campaigns = await run(
    (theatre) =>
      cna.session.catalog.scenarios.flatMap((s, scenario) =>
        s.kind === "draft" || s.theatre !== theatre ? [] : [{ key: s.key, scenario }],
      ),
    theatre,
  );
  for (const { key, scenario } of campaigns) {
    const before = errors.length;
    await run((scenario) => cna.start({ side: 2, strict: false, scenario }), scenario);
    await pass(1);
    // Shaders are made when something is first drawn, so it looks from near and from far.
    const calls = [];
    for (const far of [14, 34, 85]) {
      calls.push(
        await run(async (far) => {
          const { world, session, desk } = cna;
          const { x, z } = session.battles[0] ?? session.mine[0];
          desk.goTo(x, z, far);
          world.camera.jump();
          for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
          return world.renderer.info.render.calls;
        }, far),
      );
    }
    const units = await run(() => cna.session.units.size);
    check(
      `${key} can be watched`,
      units > 0 && calls.every((n) => n > 20) && errors.length === before,
      `theatre ${theatre}, ${units} units, ${calls.join("/")} draws`,
    );
  }
  check(
    `theatre ${theatre} is the one asked for`,
    await soon((t) => cna.session.catalog.theatre === t, theatre),
  );
}

/** What is drawn only when somebody asks for it: each has shaders of its own. */
async function looks(at) {
  const { errors } = at;
  const { run, pass } = hands(at);
  await run(() => cna.start({ side: 0, strict: false, scenario: 0 }));
  await pass(3);
  const seen = (what, f) =>
    run(f).then(async () => {
      const before = errors.length;
      await pass(0.3);
      const calls = await run(async () => {
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        return cna.world.renderer.info.render.calls;
      });
      check(`${what} can be drawn`, calls > 5 && errors.length === before, `${calls} draws`);
    });
  await seen("a unit with its orders and the plans", () => {
    const { desk, session } = cna;
    desk.pick(0);
    session.send("move", 0, session.towns[session.catalog.towns.findIndex((t) => t.key === "tobruk")].hex);
    desk.set({ plans: true, spy: true, supply: true });
  });
  for (const map of ["land", "paper", "both"])
    await seen(`the map as ${map}`, `cna.desk.choose({ map: "${map}", pieces: "models" })`);
  for (const layer of ["plan", "held", "ground", "going", "fed"])
    await seen(`the layer ${layer}`, `cna.desk.set({ layer: "${layer}" })`);
  await seen("only the land", () => cna.desk.set({ layer: null, bare: true }));
  await seen("the menu", () => cna.desk.set({ bare: false, menu: true }));
  const { width, height, shades } = await run(async () => {
    await new Promise(requestAnimationFrame);
    const { renderer } = cna.world;
    // Read in the same frame as it is drawn, because the page keeps no copy of it.
    cna.pass(0.05);
    const copy = new OffscreenCanvas(64, 36);
    const g = copy.getContext("2d");
    g.drawImage(renderer.domElement, 0, 0, 64, 36);
    const { data } = g.getImageData(0, 0, 64, 36);
    const shades = new Set();
    for (let i = 0; i < data.length; i += 4)
      shades.add((data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4));
    return { width: renderer.domElement.width, height: renderer.domElement.height, shades: shades.size };
  });
  check("there is a picture", shades > 20, `${width} by ${height}, ${shades} shades`);
}

/** Touches a rules file, then a sim file. Each time the war should carry on where it was. A built copy cannot swap. */
async function swap(at) {
  const { page } = at;
  const { run, tick, unit, pass } = hands(at);
  await run(() => cna.start({ side: 0, strict: false, scenario: 0 }));
  await pass(5);
  for (const [what, file] of [
    ["a data edit", "data/rules.toml"],
    ["a sim edit", "crates/sim/src/air.rs"],
  ]) {
    const was = [await tick(), (await unit(0)).row];
    await run(() => (window.oldCore = cna.session.core));
    utimesSync(file, new Date(), new Date());
    const start = Date.now();
    await page.waitForFunction(() => cna.session.core !== window.oldCore, null, { timeout: 60000 });
    const now = [await tick(), (await unit(0)).row];
    check(
      `${what} swaps in and keeps the war`,
      now[0] >= was[0] && now[1] === was[1],
      `${Date.now() - start} ms`,
    );
  }
}

let server;
if (!(await up())) {
  server = spawn("node", ["tools/dev.mjs"], { stdio: "ignore" });
  for (let i = 0; i < 600 && !(await up()); i++) await new Promise((done) => setTimeout(done, 100));
}
const { browser, page } = await launch(["--mute-audio"]);
const only = process.argv.slice(2);
let played = 0;
/** Plays one part on a page of its own. */
async function part(name, play, options = {}) {
  if (only.length && !only.some((o) => name.startsWith(o))) return;
  played++;
  const start = performance.now();
  const at = await page(options);
  try {
    await play(at);
  } catch (e) {
    check(`${name} gets to its end`, false, String(e));
  }
  check(`${name}: nothing went wrong in the console`, at.errors.length === 0, at.errors.join("\n"));
  await at.close();
  console.log(`     ${name} took ${((performance.now() - start) / 1000).toFixed(1)} s`);
}
try {
  /** The first campaign of every theatre. */
  const at = await page({ plain: true });
  const firsts = await at.page.evaluate(() => {
    const { scenarios, theatres } = cna.session.catalog;
    return theatres.map((_, t) => scenarios.findIndex((s) => s.theatre === t));
  });
  await at.close();
  const parts = [
    () => part("opening", opening, { plain: true }),
    () => part("ending", ending, { plain: true }),
    () => part("looks", looks),
    ...firsts.map((scenario, t) => () => part(`drawn ${t}`, (at) => drawn(at, t), { scenario })),
  ];
  // More at once only make each other slow: they share one GPU.
  const next = async () => {
    for (let p = parts.shift(); p; p = parts.shift()) await p();
  };
  await Promise.all(Array.from({ length: 4 }, next));
  // An edit swaps the sim in every page, so this one comes alone.
  const dev = await fetch(`${URL}rules.toml`).then((r) => r.ok);
  if (dev) await part("swap", swap, { plain: true });
} finally {
  await browser.close();
  if (server) {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"]);
    else server.kill();
  }
}
if (!played) console.log("FAIL There is no such part.");
process.exit(failed || !played ? 1 : 0);
