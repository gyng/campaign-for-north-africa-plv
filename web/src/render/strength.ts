// What a graphics card is good for, by its name. Browsers that hide the name get everything.
/** Drawn without a graphics card at all. */
const NONE = /swiftshader|llvmpipe|basic render|software/i;
/** Chips that share the memory of the processor, and those in phones. Intel's Arc is a card of its own. */
const SMALL =
  /intel(?!.*\barc\b)|mali|adreno|powervr|videocore|radeon(\(tm\))? (graphics|vega)|radeon(\(tm\))? \d+m\b/i;

export function strengthOf(name: string) {
  return NONE.test(name) ? "few" : SMALL.test(name) ? "fewer" : "all";
}
export function strength(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const more = gl.getExtension("WEBGL_debug_renderer_info");
  return strengthOf(String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}
