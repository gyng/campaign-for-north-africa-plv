// An MCP server that plays the game without a screen, over stdio: `node tools/mcp.mjs`. One JSON-RPC message a line.
// The tools are those of web/src/agent/tools.ts. Node runs the TypeScript as it is.
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { GUIDE, Wrong, state, toolsFor } from "../web/src/agent/tools.ts";
import { Core } from "../web/src/sim/core.ts";
import { Session } from "../web/src/sim/session.ts";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const WASM = fileURLToPath(new URL("../web/public/africa.wasm", import.meta.url));
let file;
try {
  file = readFileSync(WASM);
} catch {
  console.error("The sim is not built yet. Run `npm run core` once, which needs Rust.");
  process.exit(1);
}
const session = new Session(await Core.from(file));
session.roams = true;
const start = (scenario, side) => session.begin((Math.random() * 1e9) | 0, side, { scenario });
const tools = toolsFor({ session, start });

/** What the model wants to remember. It is kept beside the war and never changes it. */
const NOTES_MOST = 16_000;
let notes = {};
const NOTES = {
  name: "notes",
  description:
    "Your own notes, for when the war outlasts your memory. Read them all, or write one under a key such as plan, lessons or threats. An empty text removes it. They are saved with the war.",
  inputSchema: {
    type: "object",
    properties: {
      key: { type: "string", description: "Leave out to read all" },
      text: { type: "string", description: "Leave out to read this one" },
    },
    additionalProperties: false,
  },
  run: ({ key, text }) => {
    if (key === undefined)
      return (
        Object.entries(notes)
          .map(([k, t]) => `## ${k}\n${t}`)
          .join("\n\n") || "No notes yet."
      );
    if (text === undefined) {
      if (!Object.hasOwn(notes, key))
        throw new Wrong(`No note "${key}". There are: ${Object.keys(notes).join(", ") || "none"}.`);
      return notes[key];
    }
    const next = Object.fromEntries([
      ...Object.entries(notes).filter(([k]) => k !== String(key)),
      ...(text ? [[String(key), String(text)]] : []),
    ]);
    const long = JSON.stringify(next).length;
    if (long > NOTES_MOST)
      throw new Wrong(
        `That makes ${long} characters, and ${NOTES_MOST} is the most. Shorten or remove a note first.`,
      );
    notes = next;
    return `Kept. ${long} of ${NOTES_MOST} characters used.`;
  },
};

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
      writeFileSync(path, JSON.stringify({ ...session.save, notes }), { flag: "wx" });
      return `Saved to ${path}.`;
    }
    let read;
    try {
      read = JSON.parse(readFileSync(path, "utf8")) ?? {};
    } catch (e) {
      // What the parser says would quote the file.
      throw new Wrong(e.code === "ENOENT" ? `There is no file ${path}.` : "That is no save of this game.");
    }
    const { notes: kept, ...save } = read;
    if (!Array.isArray(save.log)) throw new Wrong("That is no save of this game.");
    const texts = Object.entries(kept ?? {}).filter(([, t]) => typeof t === "string");
    notes = JSON.stringify(texts).length > 2 * NOTES_MOST ? {} : Object.fromEntries(texts);
    session.load(save);
    return `Loaded. ${tools[0].run({})}`;
  },
};
tools.push(NOTES, SAVE);

const PLAY = {
  name: "play",
  title: "Play a campaign",
  description: "Play one campaign from start to end.",
  arguments: [
    { name: "scenario", description: "Key of a campaign, such as race", required: false },
    { name: "side", description: "Name of the side", required: false },
  ],
};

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
    capabilities: { tools: {}, prompts: {} },
    serverInfo: { name: "north-afrika", title: "The Campaign for North Afrika", version },
    instructions: GUIDE,
  }),
  ping: () => ({}),
  "prompts/list": () => ({ prompts: [PLAY] }),
  "prompts/get": ({ name, arguments: { scenario = "race", side = "" } = {} }) => {
    if (name !== PLAY.name) throw Object.assign(new Error(`There is no prompt "${name}".`), { code: -32602 });
    const text = `Start the campaign "${scenario}"${side ? ` as ${side}` : ""} with new_war and play it to its end. Then say how it went and what you would do differently.\n\n${GUIDE}`;
    return { description: PLAY.description, messages: [{ role: "user", content: { type: "text", text } }] };
  },
  "tools/list": () => ({ tools: shown }),
  "tools/call": ({ name, arguments: args = {} }) => {
    const tool = tools.find((t) => t.name === name);
    if (!tool) throw Object.assign(new Error(`There is no tool "${name}".`), { code: -32602 });
    const said = (text, isError = false) => ({
      content: [{ type: "text", text }],
      // For programs. Not as structuredContent: some clients then show the model that and drop the text.
      _meta: { "north-afrika/state": state(session) },
      isError,
    });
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
