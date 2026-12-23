import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

/** The page swaps in a new sim, or an edited rules file, without a reload. A rules file needs no build. */
const hotCore: Plugin = {
  name: "hot-core",
  configureServer(server) {
    server.watcher.add("data");
    server.middlewares.use("/rules.toml", (_, reply) => {
      const read = (dir: string) =>
        readdirSync(dir)
          .filter((f) => f.endsWith(".toml"))
          .map((f) => readFileSync(`${dir}/${f}`, "utf8"))
          .join("\n");
      // In the order that the sim has them, or a save would open another campaign.
      const sim = readFileSync("crates/sim/src/data/mod.rs", "utf8");
      const theatres = [...sim.matchAll(/^\s+\(?"(\w+)",\s+files!\(/gm)].map((m) => m[1]);
      reply.end([read("data"), ...theatres.map((t) => `#### ${t}\n${read(`data/${t}`)}`)].join("\n"));
    });
    server.watcher.on("change", (file) => {
      if (/africa\.wasm$|\.toml$/.test(file)) server.ws.send({ type: "custom", event: "core" });
    });
  },
};

/** The same rules and the same sim have the same name, on whatever computer they were built. */
function build() {
  const hash = createHash("sha256");
  const files = ["data", "crates/sim/src", "crates/wasm/src"].flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: "utf8" }).map((f) => `${dir}/${f.replaceAll("\\", "/")}`),
  );
  for (const f of files.filter((f) => /\.(rs|toml)$/.test(f)).sort())
    hash.update(readFileSync(f, "utf8").replaceAll("\r\n", "\n"));
  return hash.digest("hex").slice(0, 16);
}

export default defineConfig({
  define: { __BUILD__: JSON.stringify(build()) },
  root: "web",
  base: "./",
  plugins: [hotCore],
  server: { host: "127.0.0.1", port: 4280, strictPort: true },
  build: { outDir: "../dist", emptyOutDir: true, target: "esnext", chunkSizeWarningLimit: 900 },
});
