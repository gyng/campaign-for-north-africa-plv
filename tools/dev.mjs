// Vite, plus a watcher that rebuilds the sim. The page swaps the new sim in and replays the
// run so far, so a rule change shows up in the fight you were already in.
import { watch } from "node:fs";
import { createServer } from "vite";
import { buildCore } from "./core.mjs";

if (!buildCore("watch")) process.exit(1);
const server = await createServer();
await server.listen();
server.printUrls();

let timer;
watch("crates", { recursive: true }, (_, file) => {
  if (!file?.endsWith(".rs")) return;
  clearTimeout(timer);
  timer = setTimeout(() => buildCore("watch"), 60);
});
