// The pictures in docs/, for the README, the changelog, games.awoo.party and shared links: `npm run pictures`.
// Every picture is of the same wars each time, so a new one shows what is new in the game. Commit them after it.
import { readFileSync, writeFileSync } from "node:fs";
import { CHANGES } from "../web/src/data/changelog.ts";
import { open } from "./browser.mjs";

const { browser, page, errors } = await open({ args: ["--mute-audio"] });
/** Chrome packs the picture, so nothing has to be installed for it. */
async function shot(file, width = 1600) {
  await page.waitForTimeout(1500);
  const png = (await page.screenshot()).toString("base64");
  const webp = await page.evaluate(
    async ([png, width]) => {
      const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const canvas = new OffscreenCanvas(width, Math.round((picture.height * width) / picture.width));
      const g = canvas.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const bytes = new Uint8Array(
        await (await canvas.convertToBlob({ type: "image/webp", quality: 0.82 })).arrayBuffer(),
      );
      return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
    },
    [png, width],
  );
  writeFileSync(`docs/${file}`, Buffer.from(webp, "base64"));
  console.log(`docs/${file}`);
}
/** The same war on every run, played by the computer for some stages and then stopped. */
async function war(key, stages) {
  // A war in another country loads the page again.
  const away = await page.evaluate((key) => {
    const { core, catalog } = window.cna.session;
    const scenario = catalog.scenarios.findIndex((s) => s.key === key);
    if (core.here(scenario)) return false;
    window.cna.start({ side: 2, strict: false, scenario });
    return true;
  }, key);
  if (away) await page.waitForEvent("load");
  await page.waitForFunction((away) => window.cna && !(away && window.cna.session.demo), away);
  await page.evaluate(
    ([key, stages]) => {
      const { session, start, desk } = window.cna;
      const { scenarios, stageSecs, tickHz } = session.catalog;
      const scenario = scenarios.findIndex((s) => s.key === key);
      start({ side: 2, strict: false, scenario });
      session.begin(7, 2, { scenario });
      session.run(Math.round(stages * stageSecs * tickHz));
      session.setPaused(true);
      desk.direct(false);
    },
    [key, stages],
  );
}
const look = (x, z, far) =>
  page.evaluate(
    ([x, z, far]) => (window.cna.desk.goTo(x, z, far), window.cna.world.camera.jump()),
    [x, z, far],
  );
/** The town that the picture is about, and how far away. */
const over = async (town, dx, dz, far) => {
  const [x, z] = await page.evaluate((key) => {
    const { catalog, towns } = window.cna.session;
    const t = towns[catalog.towns.findIndex((t) => t.key === key)];
    return [t.x, t.z];
  }, town);
  await look(x + dx, z + dz, far);
};

await page.setViewportSize({ width: 1280, height: 800 });
await page.waitForTimeout(4000);
await shot("preview.webp", 800);
const title = await page.evaluate(() => document.querySelector("h1.title").outerHTML);

await page.setViewportSize({ width: 1600, height: 900 });
await war("gazala", 1.15);
await over("gazala", 1.5, 3.6, 13.5);
await page.evaluate(() => window.cna.session.setPaused(false));
await page.waitForTimeout(2500);
await shot("battle.webp");
await page.evaluate(() => window.cna.desk.set({ layer: "plan" }));
await over("gazala", 0, 1, 34);
await shot("layers.webp");

await war("singapore", 8);
// Wherever they fight, with some of the road behind them.
await look(
  ...(await page.evaluate(() => {
    const { battles, mine } = window.cna.session;
    const { x, z } = battles[0] ?? mine[0];
    return [x, z + 1, 14];
  })),
);
await page.evaluate(() => window.cna.desk.set({ layer: null }));
await shot("jungle.webp");

// What a link to the repository or the game shows: the title over the battle.
await page.setViewportSize({ width: 1280, height: 640 });
await page.evaluate(
  ({ title, picture }) => {
    const all = Object.assign(document.createElement("div"), { className: "menu" });
    all.style.cssText = `position:fixed;inset:0;z-index:9999;width:auto;max-width:none;max-height:none;margin:0;padding:0;
      background:linear-gradient(90deg,#14130ff2 0%,#14130fd0 34%,#14130f00 66%),
      url(data:image/webp;base64,${picture}) 78% 45%/1560px auto`;
    all.innerHTML = `<div style="position:absolute;left:64px;top:50%;transform:translateY(-50%);width:600px;color:#efe6cf">
      ${title}<p style="font-size:27px;line-height:1.35;margin:26px 0 0;max-width:500px">
      A real-time war about fuel, water and trucks. Free, in your browser.</p></div>`;
    document.body.append(all);
  },
  { title, picture: readFileSync("docs/battle.webp").toString("base64") },
);
await page.waitForTimeout(600);
await page.screenshot({ path: "docs/social.png" });
console.log("docs/social.png");
writeFileSync("docs/pictures.json", `${JSON.stringify({ version: CHANGES[0].version })}\n`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
await browser.close();
