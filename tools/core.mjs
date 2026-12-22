// Builds the sim for the browser: `node tools/core.mjs watch|release`.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";

export function buildCore(profile) {
  const args = ["build", "-q", "-p", "cna-wasm", "--target", "wasm32-unknown-unknown"];
  const start = performance.now();
  const { status } = spawnSync("cargo", [...args, "--profile", profile], { stdio: "inherit" });
  if (status !== 0) return false;
  mkdirSync("web/public", { recursive: true });
  const out = process.env.CARGO_TARGET_DIR ?? "target";
  copyFileSync(`${out}/wasm32-unknown-unknown/${profile}/cna_wasm.wasm`, "web/public/africa.wasm");
  console.log(`core ${profile}: ${((performance.now() - start) / 1000).toFixed(1)} s`);
  return true;
}

if (process.argv[1]?.endsWith("core.mjs") && !buildCore(process.argv[2] ?? "watch")) process.exit(1);
