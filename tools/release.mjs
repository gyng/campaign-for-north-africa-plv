// Finishes `dist/` for a public host: the changelog as a page, and what games.awoo.party reads about the build.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { CHANGES } from "../web/src/data/changelog.ts";

const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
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
      li { margin: 0.3rem 0; }
    </style>
  </head>
  <body>
    <p><a href="./">Play</a> · <a href="https://github.com/gyng/campaign-for-north-africa-plv">Source</a> · <a href="https://games.awoo.party/">More games</a></p>
    <h1>What changed</h1>
${CHANGES.map(
  (c) => `    <h2>${escape(c.version)} <small>${escape(c.date)}</small></h2>
    <ul>
${c.lines.map((l) => `      <li>${escape(l)}</li>`).join("\n")}
    </ul>`,
).join("\n")}
  </body>
</html>
`;
writeFileSync("dist/changelog.html", page);

copyFileSync("docs/preview.webp", "dist/preview.webp");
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
        { label: "Changelog", url: "changelog.html" },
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
