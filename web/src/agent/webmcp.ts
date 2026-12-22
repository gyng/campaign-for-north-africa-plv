// WebMCP: a browser with an AI agent in it can play the war on this page. In Chrome it is still an origin trial, and
// elsewhere it does not exist, so all of this is optional. https://developer.chrome.com/docs/ai/webmcp
import { type Host, toolsFor } from "./tools.ts";

type Offer = {
  name: string;
  description: string;
  inputSchema: object;
  annotations: { readOnlyHint: boolean; consequentialHint: boolean; untrustedContentHint: boolean };
  execute: (input: Record<string, unknown>) => Promise<string>;
};
type Context = { registerTool: (tool: Offer, options?: { signal?: AbortSignal }) => unknown };

/** Offers the tools for as long as `on` says so. Returns a way to look again. */
export function offerTools(host: Host, on: () => boolean) {
  const context = (document as { modelContext?: Context }).modelContext;
  let stop: AbortController | null = null;
  return () => {
    if (!context || on() === !!stop) return;
    if (stop) {
      stop.abort();
      stop = null;
      return;
    }
    stop = new AbortController();
    const { signal } = stop;
    for (const { name, description, inputSchema, safe, drastic, run } of toolsFor(host)) {
      const offer: Offer = {
        name,
        description,
        inputSchema,
        annotations: { readOnlyHint: !!safe, consequentialHint: !!drastic, untrustedContentHint: false },
        execute: async (input) => run(input ?? {}),
      };
      void Promise.resolve(context.registerTool(offer, { signal })).catch(() => {});
    }
  };
}
