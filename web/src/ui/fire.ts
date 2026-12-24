// The flames behind the swords of a fight. One small shader draws all of them, one after the other, and each is copied
// to its own canvas, so that a map full of fights needs only one more context.
import { calm } from "../render/spring.ts";

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time, heat, odd;
out vec4 colour;
float hash(ivec2 p) {
  uvec2 q = uvec2(p) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  return float((n ^ (n >> 15)) * 2796203u) / 4294967295.0;
}
float noise(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + ivec2(1, 0)), f.x), mix(hash(i + ivec2(0, 1)), hash(i + ivec2(1, 1)), f.x), f.y);
}
vec3 glow(float h) {
  vec3 c = mix(vec3(0.235, 0.03, 0.0), vec3(0.55, 0.086, 0.008), smoothstep(0.0, 0.14, h));
  c = mix(c, vec3(0.84, 0.227, 0.024), smoothstep(0.14, 0.3, h));
  c = mix(c, vec3(0.98, 0.478, 0.07), smoothstep(0.3, 0.5, h));
  c = mix(c, vec3(1.0, 0.737, 0.243), smoothstep(0.5, 0.72, h));
  return mix(c, vec3(1.0, 0.95, 0.68), smoothstep(0.72, 1.05, h));
}
void main() {
  vec2 at = gl_FragCoord.xy / size;
  float x = at.x * 2.0 - 1.0, y = at.y, t = time;
  // Slow air pushes the tips about, quick air the rest.
  x += (noise(vec2(x * 1.5 + odd, y * 2.0 - t * 2.4)) - 0.5) * 0.46 * pow(y, 0.8);
  x += (noise(vec2(x * 5.0 + odd * 3.0, y * 5.0 - t * 5.5)) - 0.5) * 0.18 * sqrt(y);
  y = max(y + (noise(vec2(x * 6.0 - odd, y * 5.0 - t * 5.5)) - 0.5) * 0.1, 0.0);
  // The cells are taller than wide, and longer the higher they are, because hot air gets faster.
  float up = pow(y, 0.8);
  float grain = noise(vec2(x * 4.5 + odd * 5.0, up * 3.0 - t * 3.4)) * 0.55
    + noise(vec2(x * 10.0 - odd * 7.0, up * 6.0 - t * 6.8)) * 0.31
    + noise(vec2(x * 21.0 + odd * 11.0, up * 13.0 - t * 15.0)) * 0.14;
  grain = clamp(0.5 + (grain - 0.5) * 2.1, 0.0, 1.0);
  // Highest in the middle, nothing at the sides.
  float mound = clamp(1.0 - pow(abs(x) / 0.86, 2.4), 0.0, 1.0);
  float high = min(y / ((0.12 + 0.95 * pow(mound, 1.2)) * heat * 0.8), 1.4);
  float h = 1.2 - 0.72 * high - (1.0 - grain) * (0.42 + 0.75 * pow(high, 0.7));
  h = clamp(h, 0.0, 1.2) * min(mound * 5.0, 1.0) * smoothstep(1.0, 0.8, at.y);
  // No straight edge at the foot: it glows out, round as a bed of embers.
  h *= smoothstep(0.0, 0.16, at.y - 0.10 * x * x);
  float a = smoothstep(0.02, 0.36, h);
  colour = vec4(glow(h) * a, a);
}`;
const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;
/** Of one fire, in pixels: twice what the page shows it at, for sharp screens. */
const [WIDE, HIGH] = [176, 132];
/** Frames a second. Fire is no smoother with more. */
const RATE = 30;

function kindle() {
  const canvas = Object.assign(document.createElement("canvas"), { width: WIDE, height: HIGH });
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("fire:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const [size, time, heat, odd] = ["size", "time", "heat", "odd"].map((n) =>
    gl.getUniformLocation(program, n),
  );
  gl.uniform2f(size, WIDE, HIGH);
  return (at: number, strong: number, own: number) => {
    gl.uniform1f(time, at);
    gl.uniform1f(heat, strong);
    gl.uniform1f(odd, own);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return gl.isContextLost() ? null : canvas;
  };
}

let draw: ReturnType<typeof kindle> | undefined;
let clock = 0;
let due = 0;
let lit = 0;
/** All that burn: each has its own number, so that no two are alike. */
const fires = new WeakMap<Element, number>();
const all = document.getElementsByClassName("fire");

/** Once a frame. `dt` is in seconds, 0 while the war is paused: then the flames stand still too. */
export function burn(dt: number) {
  if (!all.length) return;
  const step = calm.matches ? 0 : dt;
  clock += step;
  due += step;
  const next = due >= 1 / RATE;
  if (next) due = 0;
  for (const el of all) {
    const known = fires.get(el);
    if (known !== undefined && !next) continue;
    if (known === undefined) fires.set(el, ++lit);
    draw ??= kindle();
    if (!draw) return;
    const own = fires.get(el)! % 97;
    const heat =
      Number((el.closest(".clash, .bout") as HTMLElement | null)?.style.getPropertyValue("--heat")) || 1;
    const from = draw(clock + own * 7.3, heat, own * 1.37);
    // The graphics card was taken away. The next frame asks for it again.
    if (!from) {
      draw = undefined;
      return;
    }
    const g = (el as HTMLCanvasElement).getContext("2d")!;
    g.clearRect(0, 0, WIDE, HIGH);
    g.drawImage(from, 0, 0);
  }
}
