// Lets node run what was written for a page and for Cloudflare. Import it before those files.
import { registerHooks } from "node:module";

globalThis.__BUILD__ = "test";
registerHooks({
  resolve: (name, context, next) =>
    name === "cloudflare:workers"
      ? {
          url: "data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}",
          shortCircuit: true,
        }
      : next(name, context),
  load(url, context, next) {
    const file = next(url, context);
    // Vite puts this in for a page.
    if (url.endsWith("/net/room.ts")) file.source = `import.meta.env = {}; ${file.source}`;
    return file;
  },
});
