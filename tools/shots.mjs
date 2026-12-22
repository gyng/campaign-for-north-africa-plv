// Pictures for a look at the whole game: `node tools/shots.mjs`. They go to .shots/.
import { mkdirSync } from "node:fs";
import { open } from "./browser.mjs";

mkdirSync(".shots", { recursive: true });
const { browser, page, errors } = await open();
const only = process.argv.slice(2);
const shot = async (name) => {
  if (only.length && !only.includes(name)) return;
  await page.waitForTimeout(900);
  await page.screenshot({ path: `.shots/${name}.png` });
};
/** Runs the war on for some stages, with the computer giving our orders if asked. */
const run = (stages, help = true) =>
  page.evaluate(
    ([stages, help]) => {
      const { session } = window.cna;
      if (help) session.core.computer(session.side, true);
      const ticks = stages * session.catalog.stageSecs * session.catalog.tickHz;
      session.paused = false;
      for (let i = 0; i < ticks / 20; i++) {
        session.debt = 20;
        session.advance(0.0001);
      }
      session.core.computer(session.side, false);
    },
    [stages, help],
  );
const look = (x, z, far) =>
  page.evaluate(
    ([x, z, far]) => (window.cna.world.camera.goTo(x, z, far), window.cna.world.camera.jump()),
    [x, z, far],
  );

await page.waitForTimeout(1200);
await shot("menu");
for (const name of ["New campaign", "Settings", "What changed"]) {
  await page.getByRole("button", { name }).click();
  await shot(`menu-${name.split(" ")[0].toLowerCase()}`);
  await page.locator(".back").click();
}
await page.evaluate(() => {
  window.cna.start({ side: 0, strict: false, scenario: 0 });
  window.cna.session.setPaused(true);
});
await shot("start");
await page.evaluate(() => window.cna.desk.pick(window.cna.session.mine[0].id));
await page.mouse.move(980, 330);
await shot("order");
await run(5);
await page.evaluate(() => {
  const { session, desk, world } = window.cna;
  const u = session.mine.find((u) => u.state === 3 || u.state === 4) ?? session.mine[0];
  desk.pick(u.id);
  world.camera.goTo(u.x, u.z, 16);
  world.camera.jump();
});
await shot("close");
await page.evaluate(() => window.cna.desk.set({ supply: true, panel: "ships" }));
await look(55, 25, 62);
await shot("supply");
await page.evaluate(() => window.cna.desk.set({ supply: false, panel: "air" }));
await look(78, 32, 95);
await shot("far");
await page.evaluate(() => window.cna.desk.set({ panel: "stats" }));
await look(45, 24, 30);
for (const [name, sky] of [
  ["storm", 2],
  ["rain", 3],
]) {
  // Only for the picture: the next tick would put the real weather back.
  await page.evaluate((sky) => {
    const { session, world } = window.cna;
    session.setPaused(true);
    session.hud.sky = sky;
    session.hud.region = Math.floor((world.camera.target.x / session.catalog.cols) * 3);
  }, sky);
  await page.waitForTimeout(2500);
  await shot(name);
}
await page.evaluate(() => {
  window.cna.start({ side: 2, strict: false, scenario: 0 });
  window.cna.desk.open("stats");
});
await run(6, false);
await shot("watch");
await page.evaluate(() => {
  window.cna.start({ side: 0, strict: false, scenario: 0 });
  window.cna.desk.set({ panel: null });
});
await run(38);
await shot("end");
console.log(errors.length ? errors.join("\n") : "no errors");
await browser.close();
