// A real browser on the real GPU. Software rendering would tell us nothing about frame time.
import { chromium } from "playwright";

export const URL = process.env.CNA_URL ?? "http://127.0.0.1:4280/";

/** One browser for many pages. Each page has a context of its own, so none sees what another saved. */
export async function launch(args = []) {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", ...args],
  });
  // When a page dies, Playwright only says that it did. The browser knows with which code.
  const inside = await browser.newBrowserCDPSession();
  inside.on("Target.targetCrashed", (e) =>
    console.error(`page crashed: ${e.status}, code 0x${(e.errorCode >>> 0).toString(16)}`),
  );
  await inside.send("Target.setDiscoverTargets", { discover: true });
  /** `plain` draws nothing, which is quicker. `scenario` is the campaign on whose map the page opens. */
  const page = async ({ width = 1600, height = 900, plain = false, scenario } = {}) => {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error" || (m.type() === "warning" && /THREE|WebGL|shader/i.test(m.text())))
        errors.push(m.text());
    });
    if (scenario !== undefined) {
      const trip = JSON.stringify({ scenario });
      await page.addInitScript((trip) => sessionStorage.setItem("africa.trip", trip), trip);
    }
    await page.goto(plain ? `${URL}?plain` : URL);
    await page.waitForFunction(() => window.cna, null, { timeout: 20000 });
    return { page, errors, close: () => context.close() };
  };
  return { browser, page };
}
/** A browser with one page, which draws as often as it can. Several of those would only slow each other down. */
export async function open({ args = [], ...size } = {}) {
  const { browser, page } = await launch(["--disable-frame-rate-limit", "--disable-gpu-vsync", ...args]);
  return { browser, ...(await page(size)) };
}
