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
const map = await call("look", { focus: "map", near: "El Agheila" });
check("a map has a legend", /MAP round/.test(map.text) && /El Agheila \(/.test(map.text), map.text);
const plan = await call("look", { focus: "staff" });
check("the staff has a plan", /YOUR STAFF WOULD/.test(plan.text) && /5th Light/.test(plan.text), plan.text);
const list = await call("forecast", { unit: "5th Light" });
check("a unit has a list of targets", /could go for/.test(list.text) && /away/.test(list.text), list.text);
said = await call("advance", { days: 1, until: ["nonsense"] });
check("a wrong until lists the right ones", said.bad && /arrival/.test(said.text), said.text);
await call("notes", { key: "plan", text: "Take Tobruk." });
check("notes are kept", (await call("notes")).text.includes("Take Tobruk."));
check("too much is refused", (await call("notes", { key: "x", text: "y".repeat(20_000) })).bad);
const rear = await call("look", { focus: "rear" });
check("look tells of mines, forts and raiders", /MINES, FORTS/.test(rear.text), rear.text);
said = await call("order", {
  orders: [
    { do: "shell", to: "Tobruk" },
    { do: "raid", to: "Mersa Matruh" },
  ],
});
check("a side without a fleet cannot shell", /REFUSED.*fleet/i.test(said.text), said.text);
said = await call("order", { orders: [{ unit: "5th Light", do: "clear_mines" }] });
check("work without a reason is refused", /REFUSED/.test(said.text), said.text);
const wrong = { orders: [{ unit: "Nobody", do: "halt" }] };
for (let i = 0; i < 2; i++) await call("order", wrong);
check("a loop of refusals is pointed out", /3 times/.test((await call("order", wrong)).text));
const { result: full } = await ask("tools/call", { name: "look", arguments: {} });
const facts = full._meta["north-afrika/state"];
check(
  "nothing hides the text from the model",
  !("structuredContent" in full) && !tools.some((t) => t.outputSchema),
);
check("answers have facts for programs", facts.playing && facts.scenario === "race", JSON.stringify(facts));
await call("new_war", { scenario: "gazala", side: "axis", rules: "standard" });
await call("order", { orders: [{ do: "bomb", to: "airfield at Gazala" }] });
await call("advance", { days: 1 });
const air = await call("look", { focus: "air" });
check(
  "bombers go for an airfield",
  /AIR: you have \d+ fighters/.test(air.text) && /go for the field .*Gazala.*your choice/.test(air.text),
  air.text,
);
check("there is a prompt", (await ask("prompts/get", { name: "play" })).result?.messages.length === 1);
if (process.argv.includes("show")) console.log([map, plan, list].map((m) => m.text).join("\n\n"));
check("an unknown method is an error", (await ask("nope")).error?.code === -32601);
server.kill();
process.exit(failed ? 1 : 0);
