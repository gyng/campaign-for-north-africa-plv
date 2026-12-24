// Frame times on the built game, as players get it: `node tools/frames.mjs`. The dev build of React is much slower.
// Name a campaign to measure another map: `node tools/frames.mjs singapore`.
import { freePort, frozen } from "./frozen.mjs";

/** Milliseconds: the middle frame, and the slowest 5%. */
const [MIDDLE, SLOW] = [9, 17];
const { url, stop } = await frozen(await freePort());
process.env.CNA_URL = url;
const { open } = await import("./browser.mjs");
let bad = 0;
try {
  const { browser, page, errors } = await open();
  const [scenario, away] = await page.evaluate((key) => {
    const { core, catalog } = window.cna.session;
    const at = key ? catalog.scenarios.findIndex((s) => s.key === key) : 0;
    return [at, !core.here(at)];
  }, process.argv[2]);
  if (scenario < 0) throw new Error(`no campaign ${process.argv[2]}`);
  // The page loads again for a war on another map.
  const there = away ? page.waitForEvent("load") : null;
  await page.evaluate((scenario) => window.cna.start({ side: 2, strict: false, scenario }), scenario);
  await there;
  await page.waitForFunction(() => window.cna && !window.cna.session.demo);
  await page.waitForTimeout(1500);
  for (const [name, far, panel] of [
    ["close", 14, null],
    ["middle", 34, null],
    ["whole map", 85, null],
    ["whole map with graphs", 85, "stats"],
  ]) {
    const all = await page.evaluate(
      async ([far, panel]) => {
        const { world, session, desk } = window.cna;
        session.setSpeed(4);
        desk.set({ panel });
        const at = session.battles[0] ?? session.mine[0];
        const { cols, rows } = session.catalog;
        const middle = [Math.min(60, cols / 2), Math.min(24, rows / 2)];
        world.camera.goTo(...(far > 60 ? middle : [at.x, at.z]), far);
        await new Promise((done) => setTimeout(done, 1500));
        const times = [];
        let last = performance.now();
        for (let i = 0; i < 400; i++) {
          await new Promise(requestAnimationFrame);
          const now = performance.now();
          times.push(now - last);
          last = now;
        }
        return times.sort((a, b) => a - b);
      },
      [far, panel],
    );
    const ok = all[200] < MIDDLE && all[380] < SLOW;
    if (!ok) bad++;
    console.log(
      `${ok ? "ok  " : "FAIL"} ${name}: ${all[200].toFixed(1)} ms, slowest 5% ${all[380].toFixed(1)} ms`,
    );
  }
  if (errors.length) {
    bad++;
    console.log(errors.join("\n"));
  }
  await browser.close();
} finally {
  stop();
}
process.exit(bad ? 1 : 0);
