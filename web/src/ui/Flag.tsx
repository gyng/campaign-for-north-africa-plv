// The army's flag, laid over the corner of the screen like a cloth over the corner of the table.
import { FLAGS } from "../data/look.ts";
import { useEffect, useRef, useState } from "react";
import { useDesk } from "./desk.ts";
import type { UnitKind } from "../sim/core.ts";
import { COLS, Cloth, ROWS } from "./cloth.ts";
import { dye, link, net, part } from "./webgl.ts";

const [WIDE, HIGH] = [290, 190];
const SPREAD = { x: 112, y: 28, wide: 250, high: 150, tilt: -0.42 };

const VERTEX = `
attribute vec3 at;
attribute vec2 slope;
attribute vec2 spot;
uniform vec2 room, shift;
varying vec2 on, lean;
void main() {
  // What lies higher is nearer to the eye, and its shadow falls further off.
  vec2 p = at.xy - vec2(0., at.z * .5) + shift * (1. + min(at.z * .05, 1.6));
  gl_Position = vec4(p.x / room.x * 2. - 1., 1. - p.y / room.y * 2., 0., 1.);
  on = spot;
  lean = slope;
}`;
const FRAGMENT = `
precision highp float;
uniform sampler2D cloth;
uniform float shade;
varying vec2 on, lean;
uniform vec2 size;
float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5); }
void main() {
  vec2 q = on * size;
  vec2 rim = min(q, size - q);
  float d = min(rim.x, rim.y);
  if (shade > 0.) {
    gl_FragColor = vec4(0., 0., 0., shade * smoothstep(0., 9., d));
    return;
  }
  vec3 colour = texture2D(cloth, on).rgb;
  // Dyed wool is never as clean as a screen.
  colour = mix(vec3(dot(colour, vec3(.3, .59, .11))), colour, .82) * vec3(.9, .87, .8) + .03;
  // Small creases, too fine for the points.
  vec2 fine = vec2(cos(q.x * .21 + q.y * .13 + sin(q.y * .09) * 2.), cos(q.y * .27 - q.x * .08)) * .11;
  vec3 n = normalize(vec3(-(lean * 1.15 + fine), 1.));
  float light = max(dot(n, normalize(vec3(-.55, -.6, .8))), 0.);
  colour *= .1 + 1.16 * light * light + .12 * light;
  // Threads one way and the other, and a stitched hem.
  float weave = sin(q.x * 3.1) * .5 + sin(q.y * 3.1) * .5;
  colour *= 1. + weave * .025 + (grain(q * 1.7) - .5) * .07;
  float seam = smoothstep(3.2, 3.9, d) * (1. - smoothstep(4.3, 5., d));
  colour *= 1. - seam * .3 - (1. - smoothstep(0., 1.8, d)) * .3;
  float whole = smoothstep(0., .9, d);
  gl_FragColor = vec4(colour * whole, whole);
}`;

function painter(canvas: HTMLCanvasElement, picture: HTMLImageElement) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const program = link(gl, VERTEX, FRAGMENT);
  if (!program) return null;
  const count = COLS * ROWS;
  const corners = net(gl, program, COLS, ROWS);
  const [setAt, setSlope] = [part(gl, program, "at", 3), part(gl, program, "slope", 2)];
  dye(gl, picture);
  gl.uniform2f(gl.getUniformLocation(program, "room"), WIDE, HIGH);
  gl.uniform2f(gl.getUniformLocation(program, "size"), SPREAD.wide, SPREAD.high);
  const [shift, shade] = [gl.getUniformLocation(program, "shift"), gl.getUniformLocation(program, "shade")];
  const slope = new Float32Array(count * 2);
  return ({ at }: Cloth) => {
    for (let i = 0; i < count; i++) {
      const [q, r] = [i % COLS, Math.floor(i / COLS)];
      const [a, b] = [(q ? i - 1 : i) * 3, (q + 1 < COLS ? i + 1 : i) * 3];
      const [c, d] = [(r ? i - COLS : i) * 3, (r + 1 < ROWS ? i + COLS : i) * 3];
      slope[i * 2] = (at[b + 2] - at[a + 2]) / Math.max(Math.hypot(at[b] - at[a], at[b + 1] - at[a + 1]), 2);
      slope[i * 2 + 1] =
        (at[d + 2] - at[c + 2]) / Math.max(Math.hypot(at[d] - at[c], at[d + 1] - at[c + 1]), 2);
    }
    setAt(at);
    setSlope(slope);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [dx, dy, dark] of [
      [5, 9, 0.22],
      [2, 4, 0.3],
      [0, 0, 0],
    ]) {
      gl.uniform2f(shift, dx, dy);
      gl.uniform1f(shade, dark);
      gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
    }
  };
}

/** Lays the cloth out and keeps it moving only while it does. Returns how to take it away. */
function lay(canvas: HTMLCanvasElement, picture: HTMLImageElement) {
  const draw = painter(canvas, picture);
  if (!draw) return () => {};
  const cloth = new Cloth(SPREAD);
  let frame = 0;
  const run = () => {
    frame = cloth.step() ? requestAnimationFrame(run) : 0;
    draw(cloth);
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    while (cloth.step());
    draw(cloth);
    return () => {};
  }
  run();
  const push = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    if (x > WIDE || y > HIGH) return;
    if (cloth.push(x, y, e.movementX, e.movementY) && !frame) frame = requestAnimationFrame(run);
  };
  window.addEventListener("pointermove", push, { passive: true });
  return () => {
    window.removeEventListener("pointermove", push);
    cancelAnimationFrame(frame);
  };
}

/** Pictures of flags. Asked for early, one lies there as soon as the war is on the screen. */
const pictures = new Map<string, HTMLImageElement>();
export function pictureOf(flag: string) {
  let got = pictures.get(flag);
  if (!got) {
    got = new Image();
    // The next one who asks tries again.
    got.onerror = () => pictures.delete(flag);
    got.src = `./flags/${flag}.webp`;
    pictures.set(flag, got);
  }
  return got;
}

export function Flag({ side }: { side: number }) {
  const flag = useDesk().session.flags[side];
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dense = Math.min(Math.ceil(devicePixelRatio), 2);
    [canvas.width, canvas.height] = [WIDE * dense, HIGH * dense];
    const picture = pictureOf(flag);
    let clear = () => {};
    const show = () => void (clear = lay(canvas, picture));
    if (picture.complete && picture.naturalWidth) show();
    else picture.addEventListener("load", show, { once: true });
    return () => {
      picture.removeEventListener("load", show);
      clear();
    };
  }, [flag]);
  // A canvas keeps its context, so each side gets its own.
  return <canvas key={side} ref={ref} className="flag" aria-hidden="true" />;
}

/** Units of the Commonwealth fly their own country's flag. The first letters of their key say which. */
const ABROAD = {
  aus: "australian",
  indian: "indian",
  polish: "polish",
  south: "south",
  nz: "zealand",
  // The Free French of the desert, and the French of 1991.
  french: "french",
  daguet: "tricolour",
  dutch: "dutch",
};
/** Peoples with a flag of their own beside the camp that they fought in. */
const OWN: Record<string, string> = {
  ina: "azad",
  canadian: "canadian",
  southkorean: "southkorean",
  turkish: "turkish",
  volunteer: "volunteer",
  nlf: "nlf",
  southvietnamese: "southvietnamese",
  filipino: "filipino",
  westgerman: "westgerman",
  eastgerman: "eastgerman",
  egyptian: "egyptian",
  syrian: "syrian",
  saudi: "saudi",
  kuwaiti: "kuwaiti",
  australian: "australian",
};
export const flagOf = (kind: UnitKind) => {
  const flag = plainFlag(kind);
  return FLAGS[flag] ?? flag;
};
const plainFlag = ({ key, nation, people }: UnitKind) =>
  OWN[people]
    ? OWN[people]
    : nation === "german"
      ? "axis"
      : [
            "italian",
            "japanese",
            "american",
            "chinese",
            "soviet",
            "northkorean",
            "northvietnamese",
            "finnish",
            "argentine",
            "iraqi",
            "emu",
          ].includes(nation)
        ? nation
        : (Object.entries(ABROAD).find(([start]) => key.startsWith(start))?.[1] ?? "commonwealth");

/** Pictures of flags that have come to rest. Each is laid out once. */
const still = new Map<string, Promise<string>>();
function rested(flag: string) {
  let got = still.get(flag);
  if (!got) {
    got = new Promise((done) => {
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [WIDE * 2, HIGH * 2];
      const picture = new Image();
      picture.onload = () => {
        const draw = painter(canvas, picture);
        if (!draw) return;
        const cloth = new Cloth(SPREAD);
        for (let i = 0; i < 400 && cloth.step(); i++);
        draw(cloth);
        done(canvas.toDataURL());
        canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
      };
      picture.src = `./flags/${flag}.webp`;
    });
    still.set(flag, got);
  }
  return got;
}

/** The flag of a unit, lying still under its commander's picture. */
export function Drape({ kind }: { kind: UnitKind }) {
  const flag = flagOf(kind);
  const [picture, show] = useState<{ flag: string; url: string }>();
  useEffect(() => {
    let on = true;
    void rested(flag).then((url) => on && show({ flag, url }));
    return () => void (on = false);
  }, [flag]);
  return picture?.flag === flag ? <img className="drape" src={picture.url} alt="" /> : null;
}
