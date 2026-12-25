// Asks Wikipedia whether every article that the game links to is there, and prints what each is about.
import { HISTORY } from "../web/src/data/calendar.ts";
import { KITS } from "../web/src/data/made/kit.ts";
import * as links from "../web/src/data/made/links.ts";
import { KIT } from "../web/src/data/wiki.ts";

const titles = [
  ...new Set([
    ...Object.values(links).flatMap((p) => Object.values(p)),
    ...Object.values(HISTORY).flatMap((h) => h.flatMap((p) => p.page ?? [])),
    ...[...Object.values(KIT), ...Object.values(KITS).flat()].flatMap(({ guns, at, cars }) =>
      [guns, at, cars].map(([, title]) => title),
    ),
  ]),
];
let bad = 0;
const tongues = Object.groupBy(titles, (t) => /^(it|de|fi|ru|es):/.exec(t)?.[1] ?? "en");
for (const [tongue, all] of Object.entries(tongues))
  await ask(
    tongue,
    all.map((t) => t.replace(/^(it|de|fi|ru|es):/, "")),
  );
process.exit(bad ? 1 : 0);

async function ask(tongue, names) {
  for (let i = 0; i < names.length; i += 40) {
    const query = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      redirects: "1",
      prop: "description|pageprops",
      ppprop: "disambiguation",
      titles: names.slice(i, i + 40).join("|"),
    });
    // Wikipedia turns away whoever asks too fast.
    await new Promise((done) => setTimeout(done, 4000));
    const reply = await fetch(`https://${tongue}.wikipedia.org/w/api.php?${query}`, {
      headers: { "User-Agent": "link-check/1.0" },
    });
    if (!reply.ok) throw new Error(`Wikipedia says ${reply.status}. Try again later.`);
    const { query: found } = await reply.json();
    const from = Object.fromEntries((found.redirects ?? []).map((r) => [r.to, r.from]));
    for (const p of found.pages) {
      const wrong = p.missing || p.pageprops || p.title.startsWith("List of");
      if (wrong) bad++;
      const was = from[p.title] ? `${from[p.title]} -> ` : "";
      console.log(
        `${wrong ? "BAD " : "ok  "} ${was}${p.title}: ${p.missing ? "missing" : (p.description ?? "")}`,
      );
    }
  }
}
