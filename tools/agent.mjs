// Plays a few days through the MCP server, as an AI model would, and checks what it answers.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const server = spawn(process.execPath, [fileURLToPath(new URL("mcp.mjs", import.meta.url))], {
  stdio: ["pipe", "pipe", "inherit"],
});
const waiting = new Map();
createInterface({ input: server.stdout }).on("line", (l) => {
  const reply = JSON.parse(l);
  waiting.get(reply.id)?.(reply);
});
let id = 0;
const ask = (method, params) =>
  new Promise((done) => {
    waiting.set(++id, done);
    server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });
const call = async (name, args = {}) => {
  const { result, error } = await ask("tools/call", { name, arguments: args });
  return { text: result?.content[0].text ?? error.message, bad: !result || result.isError };
};
let failed = 0;
const check = (what, ok, said = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : `\n${said}`}`);
};

const hello = await ask("initialize", { protocolVersion: "2025-06-18", capabilities: {} });
check("it says hello", hello.result?.protocolVersion === "2025-06-18");
const { tools } = (await ask("tools/list")).result;
check(
  "descriptions are short",
  tools.every((t) => t.description.length <= 500 && t.name.length <= 30),
);
check("no war yet, and it says so", (await call("look")).bad);
check(
  "a wrong scenario lists the right ones",
  /alamein/.test((await call("new_war", { scenario: "x" })).text),
);
let said = await call("new_war", { scenario: "race", side: "axis" });
check("a war begins", !said.bad && /5th Light Division/.test(said.text), said.text);
said = await call("forecast", { unit: "5th Light", to: "Mersa Brega" });
check(
  "a forecast has a time and odds",
  / h\.|days\./.test(said.text) && /attack/i.test(said.text),
  said.text,
);
said = await call("order", {
  orders: [
    { unit: "5th Light Division", do: "push", to: "Mersa Brega" },
    { unit: "Ariete", do: "move", to: "40 km south of Agedabia" },
    { unit: "Nobody", do: "halt" },
  ],
});
check("good orders count beside a bad one", said.text.split("REFUSED").length === 2, said.text);
said = await call("advance", { days: 6, through: true });
check("time passes, with news", said.text.startsWith("6.0 days") && /NEWS/.test(said.text), said.text);
said = await call("look", { focus: "units" });
check("the division has moved", !/5th Light Division: \w+ at El Agheila/.test(said.text), said.text);
check("an unknown method is an error", (await ask("nope")).error?.code === -32601);
server.kill();
process.exit(failed ? 1 : 0);
