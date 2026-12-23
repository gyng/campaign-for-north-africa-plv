// Finishes `dist/` for a public host: the changelog as a page, and what games.awoo.party reads about the build.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { CHANGES, dayOf, kindsOf } from "../web/src/data/changelog.ts";

const shown = JSON.parse(readFileSync("docs/pictures.json", "utf8")).version;
if (shown !== CHANGES[0].version) {
  console.error(
    `The pictures in docs/ show ${shown}. Run \`npm run pictures\`, look at them and commit them.`,
  );
  process.exit(1);
}

const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const entry = (c) => {
  const kinds = kindsOf(c);
  const many = kinds.flatMap((k) => k.lines).length >= 4;
  if (many && !(c.title && c.summary)) console.warn(`Version ${c.version} needs a title and a summary`);
  return [
    `    <h2>${escape(c.title)} <small>${escape(c.version)}, <time datetime="${c.date}">${dayOf(c)}</time></small></h2>`,
    c.summary && `    <p>${escape(c.summary)}</p>`,
    c.picture && `    <img src="news/${c.version}.webp" alt="${escape(c.picture.alt)}" loading="lazy" />`,
    ...kinds.map(
      ({ kind, lines }) =>
        `    <h3>${kind}</h3>\n    <ul>\n${lines.map((l) => `      <li>${escape(l)}</li>`).join("\n")}\n    </ul>`,
    ),
  ]
    .filter(Boolean)
    .join("\n");
};
const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>What changed in The Campaign for North Afrika: Pasta la Vista Edition</title>
    <meta name="description" content="Every version of The Campaign for North Afrika: Pasta la Vista Edition, the newest first." />
    <link rel="icon" href="./icon.svg" />
    <style>
      body { max-width: 42rem; margin: 3rem auto; padding: 0 1.2rem; background: #1b1a15; color: #efe6cf; font: 16px/1.55 system-ui, sans-serif; }
      a { color: #ffcf5c; }
      h2 { margin-top: 2.2rem; }
      h2 small { color: #b3a98f; font-weight: 400; font-size: 1rem; }
      h3 { margin: 1.4rem 0 0.3rem; font-size: 1rem; color: #ffcf5c; }
      ul { margin: 0; padding-left: 1.2rem; }
      img { max-width: 100%; border-radius: 6px; }
      li { margin: 0.3rem 0; }
    </style>
  </head>
  <body>
    <p><a href="./">Play</a> · <a href="https://github.com/gyng/campaign-for-north-africa-plv">Source</a> · <a href="https://games.awoo.party/">More games</a></p>
    <h1>What changed</h1>
${CHANGES.map(entry).join("\n")}
  </body>
</html>
`;
writeFileSync("dist/changelog.html", page);
writeFileSync(
  "dist/changelog.json",
  JSON.stringify({
    days: CHANGES.map((c) => ({
      date: c.date,
      version: c.version,
      title: c.title,
      summary: c.summary,
      groups: kindsOf(c).map(({ kind, lines }) => ({
        label: kind,
        entries: lines.map((text) => ({ text })),
      })),
    })),
  }),
);
mkdirSync("dist/news", { recursive: true });
for (const c of CHANGES) if (c.picture) copyFileSync(`docs/${c.picture.file}`, `dist/news/${c.version}.webp`);

copyFileSync("docs/preview.webp", "dist/preview.webp");
copyFileSync("docs/social.png", "dist/social.png");
const mark = createHash("sha256").update(readFileSync("docs/preview.webp")).digest("hex").slice(0, 12);
writeFileSync(
  "dist/meta.json",
  JSON.stringify(
    {
      schemaVersion: 1,
      updatedAt: `${new Date().toISOString().split(".")[0]}Z`,
      version: CHANGES[0].version,
      commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
      links: [
        { label: "Play", url: "./" },
        { label: "Mirror", url: "https://dev.campaignfornorthafrika.games.awoo.party/" },
        { label: "Changelog", url: "changelog" },
        { label: "Source", url: "https://github.com/gyng/campaign-for-north-africa-plv" },
      ],
      previewImage: {
        url: `preview.webp?v=${mark}`,
        alt: "Axis and Commonwealth counters clash near Tobruk on a desert map table, with supply routes behind them",
      },
    },
    null,
    2,
  ),
);
console.log(`dist is ready: ${CHANGES[0].version}`);
