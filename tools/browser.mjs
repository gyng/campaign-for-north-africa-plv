// A real browser on the real GPU. Software rendering would tell us nothing about frame time.
import { chromium } from "playwright";

export const URL = process.env.CNA_URL ?? "http://127.0.0.1:4280/";

export async function open({ width = 1600, height = 900, args = [] } = {}) {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-angle=d3d11",
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--disable-frame-rate-limit",
      "--disable-gpu-vsync",
      ...args,
    ],
  });
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error" || (m.type() === "warning" && /THREE|WebGL|shader/i.test(m.text())))
      errors.push(m.text());
  });
  await page.goto(URL);
  await page.waitForFunction(() => window.cna, null, { timeout: 20000 });
  return { browser, page, errors };
}
