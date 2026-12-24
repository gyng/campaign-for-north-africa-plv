// How much is drawn: three levels, or what the player picked piece by piece. Without a choice the name of the graphics
// card decides.
export const LEVELS = ["low", "medium", "high"] as const;
type Level = (typeof LEVELS)[number];
export const QUALITIES = ["auto", ...LEVELS] as const;
export const SCALES = [0.5, 0.75, 1] as const;
export const SHADES = ["off", "low", "high"] as const;
export const TREES = ["few", "fewer", "all"] as const;
export const SMOKE = ["less", "all"] as const;
export type Graphics = {
  /** The share of the screen's own points, each way. */
  scale: (typeof SCALES)[number];
  shadows: (typeof SHADES)[number];
  trees: (typeof TREES)[number];
  smoke: (typeof SMOKE)[number];
};
/** `own` is for whoever changed one of the parts. */
export type Quality = (typeof QUALITIES)[number] | "own";

export function graphicsAt(level: Level): Graphics {
  // A screen with fine points has so many of them that three in four are still sharp.
  const fine = globalThis.devicePixelRatio > 1.4;
  if (level === "high") return { scale: 1, shadows: "high", trees: "all", smoke: "all" };
  if (level === "medium") return { scale: fine ? 0.75 : 1, shadows: "low", trees: "fewer", smoke: "all" };
  return { scale: fine ? 0.5 : 0.75, shadows: "off", trees: "few", smoke: "less" };
}
/** What this machine is likely to draw with ease. */
let able: Level = "high";
export const levelOf = (quality: Quality) => (quality === "auto" ? able : quality);
/** What to draw, whichever way it was chosen. */
export function graphicsOf(s: Graphics & { quality: Quality }): Graphics {
  const level = levelOf(s.quality);
  return level === "own" ? s : graphicsAt(level);
}

/** Drawn without a graphics card at all. */
const NONE = /swiftshader|llvmpipe|basic render|software/i;
/** Chips that share the memory of the processor, and those in phones. Intel's Arc is a card of its own. */
const SMALL =
  /intel(?!.*\barc\b)|mali|adreno|powervr|videocore|radeon(\(tm\))? (graphics|vega)|radeon(\(tm\))? \d+m\b/i;

export function strengthOf(name: string) {
  return NONE.test(name) ? "low" : SMALL.test(name) ? "medium" : "high";
}
/** Browsers that hide the name of the card get everything. */
export function meet(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const more = gl.getExtension("WEBGL_debug_renderer_info");
  able = strengthOf(String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}
