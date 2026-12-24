// Runs all checks that need no browser, at once: `node tools/all.mjs`, or `node tools/all.mjs check` for those that
// only read the code. Shows what failed.
import { spawn } from "node:child_process";

const bin = (name) => `node_modules/.bin/${name}`;
const CHECK = {
  "country pages": "node tools/pages.mjs check",
  languages: "node tools/langs.mjs",
  types: `${bin("tsc")} -p .`,
  "worker types": `${bin("tsc")} -p worker`,
  lint: `${bin("oxlint")} web worker tools -D warnings`,
  format: `${bin("oxfmt")} --check web/src worker tools`,
  "rust format": "cargo fmt --check",
  clippy: "cargo clippy -q --all-targets -- -D warnings",
};
const TEST = {
  rules: "cargo test -q",
  // They need the sim for the browser, so it is built first.
  "page, rooms and AI tools":
    'node tools/core.mjs watch && node --test "tools/tests/*.test.mjs" && node tools/agent.mjs',
};
const run = ([name, command]) =>
  new Promise((done) => {
    const start = performance.now();
    const child = spawn(command.replaceAll("/.bin/", process.platform === "win32" ? "\\.bin\\" : "/.bin/"), {
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let said = "";
    for (const s of [child.stdout, child.stderr]) s.on("data", (d) => (said += d));
    child.on("exit", (code) => {
      const took = `${((performance.now() - start) / 1000).toFixed(1)} s`;
      console.log(`${code === 0 ? "ok  " : "FAIL"} ${name} ${took}`);
      if (code !== 0) console.log(said);
      done(code === 0);
    });
  });
const steps = process.argv[2] === "check" ? CHECK : { ...TEST, ...CHECK };
const all = await Promise.all(Object.entries(steps).map(run));
process.exit(all.every(Boolean) ? 0 : 1);
