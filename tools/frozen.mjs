// A built copy of the game on its own port, which no edit can reload: `node tools/frozen.mjs [port]`.
// Name a tool to run it on the copy: `node tools/frozen.mjs 4297 tools/shots.mjs start far`.
import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { createServer as plug } from "node:net";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

/** A port that nobody has. Other copies of the game may have the usual ones. */
export const freePort = () =>
  new Promise((done) => {
    const s = plug().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });
/** Builds the page and serves it. Gives back its address and a way to stop it. */
export async function frozen(port) {
  const out = join(tmpdir(), `africa-${port}`);
  const build = ["node_modules/vite/bin/vite.js", "build", "--outDir", out, "--emptyOutDir"];
  const built = spawnSync("node", build, { stdio: ["ignore", "ignore", "pipe"], encoding: "utf8" });
  if (built.status !== 0)
    throw new Error(`the build failed
${built.stderr}`);
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/[\\/]$/, "");
    const file = join(out, path || "index.html");
    if (!file.startsWith(out) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  await new Promise((done) => server.listen(port, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${port}/`, stop: () => server.close() };
}
if (process.argv[1]?.endsWith("frozen.mjs")) {
  const [port = 4297, tool, ...rest] = process.argv.slice(2);
  const { url } = await frozen(Number(port));
  console.log(url);
  if (tool) {
    const env = { ...process.env, CNA_URL: url };
    spawn("node", [tool, ...rest], { stdio: "inherit", env }).on("exit", (code) => process.exit(code ?? 1));
  }
}
