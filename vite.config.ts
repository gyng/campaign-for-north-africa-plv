import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { write } from "./tools/pages.mjs";

/** The page swaps in a new sim, or an edited rules file, without a reload. A rules file needs no build. */
const hotCore: Plugin = {
  name: "hot-core",
  configureServer(server) {
    server.watcher.add("data");
    server.middlewares.use("/rules.toml", (_, reply) => {
      const read = (files: string[]) => files.map((f) => readFileSync(`data/${f}`, "utf8")).join("\n");
      const common = readdirSync("data").filter((f) => f.endsWith(".toml"));
      // In the order that the sim has them, theatres and files, or a save would open another campaign.
      const sim = readFileSync("crates/sim/src/data/mod.rs", "utf8");
      const theatres = [...sim.matchAll(/^\s+\(?"(\w+)",\s+files!\(([^)]*)\)/gm)].map(
        ([, name, list]) =>
          `#### ${name}\n${read([...list.matchAll(/"([\w/]+)"/g)].map(([, f]) => `${f}.toml`))}`,
      );
      reply.end([read(common), ...theatres].join("\n"));
    });
    server.watcher.on("change", (file) => {
      // What the page says of a country is no rule: the sim does not read it.
      if (/[\\/]page[\\/]\w+\.toml$/.test(file)) return void write();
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
  for (const f of files.filter((f) => /\.(rs|toml)$/.test(f) && !f.includes("/page/")).sort())
    hash.update(readFileSync(f, "utf8").replaceAll("\r\n", "\n"));
  return hash.digest("hex").slice(0, 16);
}

write();
export default defineConfig({
  define: { __BUILD__: JSON.stringify(build()) },
  root: "web",
  base: "./",
  plugins: [hotCore],
  // Another copy of the code can have a port of its own.
  server: {
    host: "127.0.0.1",
    port: Number(new URL(process.env.CNA_URL ?? "http://127.0.0.1:4280/").port),
    strictPort: true,
  },
  build: { outDir: "../dist", emptyOutDir: true, target: "esnext", chunkSizeWarningLimit: 900 },
});
