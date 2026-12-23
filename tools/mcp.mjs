// An MCP server that plays the game without a screen, over stdio: `node tools/mcp.mjs`. One JSON-RPC message a line.
// The tools are those of web/src/agent/tools.ts. Node runs the TypeScript as it is.
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { GUIDE, Wrong, toolsFor } from "../web/src/agent/tools.ts";
import { Core } from "../web/src/sim/core.ts";
import { settle } from "../web/src/data/words.ts";
import { Session } from "../web/src/sim/session.ts";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const WASM = fileURLToPath(new URL("../web/public/africa.wasm", import.meta.url));
let file;
try {
  file = readFileSync(WASM);
} catch {
  console.error("The sim is not built yet. Run `npm run core` once, which needs Rust.");
  process.exit(1);
}
const session = new Session(await Core.from(file));
settle(session.catalog);
const start = (scenario, side) => session.begin((Math.random() * 1e9) | 0, side, { scenario });
const tools = toolsFor({ session, start });

const SAVE = {
  name: "save",
  description: "Write the war to a JSON file, or read one back. The file holds the seed and every order.",
  inputSchema: {
    type: "object",
    properties: {
      op: { type: "string", enum: ["write", "read"] },
      path: { type: "string", description: "A file that ends in .json" },
    },
    required: ["op", "path"],
    additionalProperties: false,
  },
  run: ({ op, path }) => {
    if (!/\.json$/i.test(String(path))) throw new Wrong("path must end in .json.");
    if (op === "write") {
      if (session.demo) throw new Wrong("No war is being played.");
      // Never over a file that is there already.
      writeFileSync(path, JSON.stringify(session.save), { flag: "wx" });
      return `Saved to ${path}.`;
    }
    const save = JSON.parse(readFileSync(path, "utf8"));
    if (!Array.isArray(save.log)) throw new Wrong("That is no save of this game.");
    session.load(save);
    return `Loaded. ${tools[0].run({})}`;
  },
};
tools.push(SAVE);

const shown = tools.map(({ name, description, inputSchema, safe, drastic }) => ({
  name,
  description,
  inputSchema,
  annotations: { readOnlyHint: !!safe, destructiveHint: !!drastic, openWorldHint: false },
}));
const say = (id, body) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, ...body })}\n`);
const METHODS = {
  initialize: ({ protocolVersion }) => ({
    protocolVersion: VERSIONS.includes(protocolVersion) ? protocolVersion : VERSIONS[0],
    capabilities: { tools: {} },
    serverInfo: { name: "north-afrika", title: "The Campaign for North Afrika", version: "0.3.0" },
    instructions: GUIDE,
  }),
  ping: () => ({}),
  "tools/list": () => ({ tools: shown }),
  "tools/call": ({ name, arguments: args = {} }) => {
    const tool = tools.find((t) => t.name === name);
    if (!tool) throw Object.assign(new Error(`There is no tool "${name}".`), { code: -32602 });
    const said = (text, isError = false) => ({ content: [{ type: "text", text }], isError });
    try {
      return said(tool.run(args));
    } catch (e) {
      // A mistake of the model's, or of the file system: it reads why and can try again.
      if (e instanceof Wrong || e.code || e instanceof SyntaxError) return said(e.message, true);
      throw e;
    }
  },
};
for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  let asked;
  try {
    asked = JSON.parse(line);
  } catch {
    say(null, { error: { code: -32700, message: "That is not JSON." } });
    continue;
  }
  const { id, method, params } = asked;
  // Notifications get no answer.
  if (id === undefined) continue;
  const does = Object.hasOwn(METHODS, method) ? METHODS[method] : null;
  if (!does) say(id, { error: { code: -32601, message: `There is no method "${method}".` } });
  else
    try {
      say(id, { result: does(params ?? {}) });
    } catch (e) {
      say(id, { error: { code: e.code ?? -32603, message: e.message } });
    }
}
