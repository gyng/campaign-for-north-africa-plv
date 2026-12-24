// Draws the newspaper while it moves: unfolded, turned over and folded up, in the light of the day outside.
// It lies over the page like glass. When the sheet is flat, it looks just as the page does, and then the page takes over.
import { Broadsheet, type Move, NET } from "../render/broadsheet.ts";
import { EDGE } from "./pressing.ts";

/** Where the page is on the screen, in pixels: its middle, its size, how much larger it is drawn, and how far it is turned. */
export type Box = { x: number; y: number; wide: number; high: number; size: number; turn: number };
/** The light of the day, 0 to 1. */
export type Lamp = { r: number; g: number; b: number };

/** From the table to the eye, in pixels. */
const EYE = 1700;
/** Texels of the shadows. */
const DARK = 1024;
/** Milliseconds in which the page takes over from the sheet. */
const FADE = 130;

const LIGHT = `
// Over the reader's left shoulder. y runs down.
const vec3 SUN = vec3(-.44, -.5, .746);
uniform float tall;
/** Where the sun sees a point, 0 to 1. Large z is near the sun. */
vec3 lit(vec3 p) {
  vec3 r = normalize(cross(vec3(0., 1., 0.), SUN));
  return vec3(dot(p, r), dot(p, cross(SUN, r)), dot(p, SUN)) / (3.2 + tall) + .5;
}`;
const VERTEX = `#version 300 es
precision highp float;
in vec2 spot;
in vec3 at;
in vec4 face;
uniform vec2 room, middle;
uniform float wide, turn, ground, sun;
out vec2 on;
out vec3 here;
out vec4 lean;
${LIGHT}
void main() {
  on = spot;
  here = ground > .5 ? vec3((spot - .5) * vec2(5., 4. * tall), 0.) : at;
  lean = face;
  if (sun > .5) {
    vec3 q = lit(here);
    gl_Position = vec4(q.xy * 2. - 1., 1. - q.z * 2., 1.);
    return;
  }
  vec2 p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * here.xy;
  float eye = ${EYE}. / wide;
  float w = max((eye - here.z) / eye, .05);
  vec2 q = middle + p * wide / w;
  gl_Position = vec4((q.x / room.x * 2. - 1.) * w, (1. - q.y / room.y * 2.) * w, -here.z * .4 * w, w);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D page;
uniform highp sampler2D dark;
uniform float ground, sun, shown, printed;
uniform vec3 lamp;
in vec2 on;
in vec3 here;
in vec4 lean;
out vec4 colour;
${LIGHT}
const vec3 PAPER = vec3(.878, .823, .69);
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
/** How much of the sun is covered, softer the further off the cover is. */
float shade(vec3 p, float near) {
  vec3 q = lit(p);
  float spin = noise(gl_FragCoord.xy) * 6.283;
  float away = 0., found = 0., sum = 0.;
  for (int i = 0; i < 10; i++) {
    float a = spin + float(i) * 2.4, r = sqrt((float(i) + .5) / 10.) * .02;
    float d = 1. - texture(dark, q.xy + vec2(cos(a), sin(a)) * r).r;
    if (d > q.z + near) { away += d - q.z; found++; }
  }
  if (found < 1.) return 0.;
  float wide_ = clamp(away / found * .22, .0012, .035);
  for (int i = 0; i < 18; i++) {
    float a = spin + float(i) * 2.4, r = sqrt((float(i) + .5) / 18.) * wide_;
    sum += step(q.z + near, 1. - texture(dark, q.xy + vec2(cos(a), sin(a)) * r).r);
  }
  return sum / 18.;
}
void main() {
  if (ground > .5) {
    vec2 rim = abs(on - .5) * 2.;
    float a = shade(here, .002) * .5 * shown * (1. - smoothstep(.8, 1., max(rim.x, rim.y)));
    colour = vec4(0., 0., 0., a);
    return;
  }
  vec3 n = normalize(lean.xyz);
  bool front = gl_FrontFacing;
  vec4 ink = texture(page, on);
  float whole = mix(1., ink.a, printed);
  if (whole < .4) discard;
  if (sun > .5) { colour = vec4(1.); return; }
  vec3 own = mix(PAPER, ink.rgb / max(ink.a, .01), printed);
  vec4 other = textureLod(page, vec2(1. - on.x, on.y), 0.);
  // The back is printed too, and each side shows through a little.
  vec3 back = mix(PAPER, other.a > .5 ? other.rgb / other.a : PAPER, printed * .82) * .97;
  vec3 look = front ? own : back * mix(vec3(1.), own / PAPER, .1);
  if (!front) n = -n;
  float to = dot(n, SUN);
  float flat_ = SUN.z;
  float covered = shade(here + n * .006, .004);
  float direct = max(to, 0.) * (1. - covered);
  // Newsprint is thin: with the sun behind it, it glows.
  vec3 glow = vec3(1., .86, .62) * max(-to, 0.) * .42;
  vec3 warm = lamp / max(dot(lamp, vec3(.33)), .01);
  float sky = .44 + .2 * n.z - .14 * n.y;
  vec3 light = vec3(.86, .94, 1.06) * sky + warm * (direct * 1.05 + glow);
  vec3 still = vec3(.86, .94, 1.06) * .64 + warm * flat_ * 1.05;
  vec3 rate = light / still;
  // In a bend there is less light, and on a ridge the edge of the fibres catches it.
  rate *= 1. + clamp((front ? lean.w : -lean.w) * .5, -.22, .12);
  // A little shine where the paper is seen from the side.
  float shine = pow(max(dot(reflect(-SUN, n), vec3(0., 0., 1.)), 0.), 14.);
  float rest = pow(max(reflect(-SUN, vec3(0., 0., 1.)).z, 0.), 14.);
  vec3 c = look * pow(clamp(rate, 0., 2.), vec3(.4545)) + (shine - rest) * .05;
  float a = whole * shown;
  colour = vec4(clamp(c, 0., 1.) * a, a);
}`;

type Names =
  | "room"
  | "middle"
  | "wide"
  | "turn"
  | "ground"
  | "sun"
  | "tall"
  | "page"
  | "dark"
  | "shown"
  | "printed"
  | "lamp";

class Glass {
  readonly canvas = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private to: Record<Names, WebGLUniformLocation | null>;
  private page: WebGLTexture;
  private dark: WebGLTexture;
  private well: WebGLFramebuffer;
  private points: [at: WebGLBuffer, face: WebGLBuffer];

  constructor() {
    const gl = this.canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
    if (!gl) throw new Error("no WebGL for the newspaper");
    this.gl = gl;
    this.canvas.className = "moving-paper";
    this.canvas.ariaHidden = "true";
    const program = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(kind) as WebGLShader;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(
        gl
          .getAttachedShaders(program)
          ?.map((s) => gl.getShaderInfoLog(s))
          .join("") || "no newspaper",
      );
    gl.useProgram(program);
    const names: Names[] = [
      "room",
      "middle",
      "wide",
      "turn",
      "ground",
      "sun",
      "tall",
      "page",
      "dark",
      "shown",
      "printed",
      "lamp",
    ];
    this.to = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) as typeof this.to;
    const [spots, faces]: number[][] = [[], []];
    for (let j = 0; j < NET; j++)
      for (let i = 0; i < NET; i++) {
        spots.push(i / (NET - 1), j / (NET - 1));
        const a = j * NET + i;
        if (i + 1 < NET && j + 1 < NET) faces.push(a, a + NET, a + 1, a + 1, a + NET, a + NET + 1);
      }
    const part = (name: string, size: number) => {
      const buffer = gl.createBuffer();
      const where = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(where);
      gl.vertexAttribPointer(where, size, gl.FLOAT, false, 0, 0);
      return buffer;
    };
    part("spot", 2);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spots), gl.STATIC_DRAW);
    this.points = [part("at", 3), part("face", 4)];
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
    this.page = gl.createTexture();
    this.dark = gl.createTexture();
    this.well = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.dark);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, DARK, DARK);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.well);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.dark, 0);
    gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.print(null);
  }
  get lost() {
    return this.gl.isContextLost();
  }
  /** What is on the paper. */
  print(picture: HTMLCanvasElement | null) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.page);
    if (picture) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.uniform1f(this.to.printed, picture ? 1 : 0);
  }
  draw(sheet: Broadsheet, { x, y, wide, high, turn }: Box, lamp: Lamp) {
    const { gl, to, canvas } = this;
    const dense = Math.min(devicePixelRatio, 2);
    const [w, h] = [Math.round(innerWidth * dense), Math.round(innerHeight * dense)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    for (const [i, data] of [sheet.at, sheet.face].entries()) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.points[i]);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    }
    gl.uniform2f(to.room, innerWidth, innerHeight);
    gl.uniform2f(to.middle, x, y);
    gl.uniform1f(to.wide, wide);
    gl.uniform1f(to.tall, high / wide);
    gl.uniform1f(to.turn, turn);
    gl.uniform1f(to.shown, sheet.shown);
    gl.uniform3f(to.lamp, lamp.r, lamp.g, lamp.b);
    gl.uniform1i(to.page, 0);
    const all = (NET - 1) ** 2 * 6;
    const paint = (ground: number) => {
      gl.uniform1f(to.ground, ground);
      gl.drawElements(gl.TRIANGLES, all, gl.UNSIGNED_SHORT, 0);
    };
    gl.enable(gl.DEPTH_TEST);
    // First as the sun sees it. Nothing may be read from what is drawn on.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.well);
    gl.viewport(0, 0, DARK, DARK);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(to.dark, 2);
    gl.uniform1f(to.sun, 1);
    paint(0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.uniform1i(to.dark, 1);
    gl.uniform1f(to.sun, 0);
    // The shadow on the table, or on the page below.
    gl.depthMask(false);
    paint(1);
    gl.depthMask(true);
    paint(0);
  }
}

let glass: Glass | null = null;
let broken = false;
let ending: (() => void) | null = null;

/** A sheet that moves. `print` says what is on it, which one that opens waits for. */
export type Flight = {
  print(picture: HTMLCanvasElement, box: () => Box): void;
  end(): void;
  done: Promise<void>;
};

/** Sets a sheet in motion, or gives nothing if this browser cannot. Only one moves at a time. */
export function fly(
  move: Move,
  picture: HTMLCanvasElement | null,
  box: Box,
  lamp: () => Lamp,
): Flight | null {
  if (broken) return null;
  if (glass?.lost) glass = null;
  ending?.();
  try {
    glass ??= new Glass();
    glass.print(picture);
  } catch (e) {
    console.warn("The newspaper does not move here.", e);
    broken = true;
    return null;
  }
  const it = glass;
  const around = (b: Box): Box => {
    const edge = EDGE * 2 * b.size;
    return { ...b, wide: b.wide + edge, high: b.high + edge };
  };
  let place = around(box);
  const sheet = new Broadsheet(move, place.high / place.wide, (innerHeight / 2 - place.y) / place.wide);
  /** The page may be moved while the sheet comes down on it. */
  let under: (() => Box) | null = null;
  let frame = 0;
  let last = performance.now();
  let landed: () => void = () => {};
  const done = new Promise<void>((ok) => (landed = ok));
  const { canvas } = it;
  const { style } = canvas;
  style.transition = "none";
  style.opacity = "1";
  const away = () => {
    if (ending !== end) return;
    ending = null;
    canvas.remove();
  };
  function end() {
    cancelAnimationFrame(frame);
    away();
    landed();
  }
  const paint = (now: number) => {
    // A page that takes long to print does not make it jump.
    sheet.go(Math.min((now - last) / 1000, 0.05));
    last = now;
    if (under) place = around(under());
    it.draw(sheet, place, lamp());
    if (!sheet.over) return void (frame = requestAnimationFrame(paint));
    landed();
    if (move !== "open") return away();
    // The page is under it by now.
    frame = requestAnimationFrame(() => {
      style.transition = `opacity ${FADE}ms`;
      style.opacity = "0";
      setTimeout(away, FADE + 30);
    });
  };
  ending = end;
  document.body.append(canvas);
  paint(last);
  return {
    print(what, where) {
      if (ending !== end) return;
      under = where;
      place = around(where());
      it.print(what);
      sheet.release(place.high / place.wide);
    },
    end,
    done,
  };
}
