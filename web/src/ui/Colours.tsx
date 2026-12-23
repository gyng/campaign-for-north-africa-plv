// The flags of everybody who fought, waving on their poles behind the end of a war. The winners' fly higher.
import { useEffect, useMemo, useRef } from "react";
import type { Session } from "../sim/session.ts";
import { flagOf } from "./Flag.tsx";
import { calm } from "../render/spring.ts";

type Pole = { flag: string; won: boolean };
/** Each country once, the first side on the left. */
function poles({ catalog, scenario, hud }: Session): Pole[] {
  return [0, 1].flatMap((side) => {
    const own = catalog.units.filter((u) => u.scenario === scenario && u.side === side);
    const won = hud.over > 0 === (side === 0);
    return [...new Set(own.map(flagOf))].map((flag) => ({ flag, won }));
  });
}

/** Points along a flag and down it. */
const [ALONG, DOWN] = [28, 10];
const VERTEX = `
attribute vec2 spot;
uniform vec4 place;
uniform vec2 room;
uniform float time, pole;
varying vec2 on;
varying float lean;
void main() {
  // place: the top of the pole, the length of the flag and its height, in pixels.
  vec2 p;
  if (pole > .5) {
    p = place.xy + vec2((spot.x - 1.) * place.z, spot.y * place.w);
    lean = spot.x * 2. - 1.;
  } else {
    // Held at the pole, and freer the further from it.
    float free = spot.x * (1.6 - .6 * spot.x);
    float a = spot.x * 7. - time, b = spot.x * 12.5 + spot.y * 2.6 - time * 1.7;
    p = place.xy + vec2(spot.x * place.z * (.95 - .03 * sin(time * .6)), spot.y * place.w);
    p.y += place.w * free * (.085 * sin(a) + .03 * sin(b) + .07 * spot.x);
    p.x += place.w * free * .035 * cos(b + spot.y);
    lean = free * (cos(a) + .55 * cos(b));
  }
  on = spot;
  gl_Position = vec4(p.x / room.x * 2. - 1., 1. - p.y / room.y * 2., 0., 1.);
}`;
const FRAGMENT = `
precision highp float;
uniform sampler2D cloth;
uniform float pole, bright;
varying vec2 on;
varying float lean;
void main() {
  vec3 colour = vec3(.42, .3, .18) * (1. - .55 * lean * lean);
  if (pole < .5) {
    colour = texture2D(cloth, on).rgb;
    // Wool, not a screen, and folds that catch the light.
    colour = mix(vec3(dot(colour, vec3(.3, .59, .11))), colour, .85) * vec3(.94, .9, .82);
    colour *= .78 + .3 * lean;
    vec2 rim = min(on, 1. - on) * vec2(60., 36.);
    colour *= .72 + .28 * smoothstep(0., 1.2, min(rim.x, rim.y));
  }
  gl_FragColor = vec4(colour * bright, bright);
}`;

const load = (flag: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const picture = new Image();
    picture.onload = () => done(picture);
    picture.onerror = fail;
    picture.src = `./flags/${flag}.webp`;
  });

/** Draws them until the function that comes back is called. */
function fly(canvas: HTMLCanvasElement, all: Pole[], pictures: HTMLImageElement[]) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true });
  const program = gl?.createProgram();
  if (!gl || !program) return () => {};
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return () => {};
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return () => {};
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const [spots, faces]: number[][] = [[], []];
  for (let j = 0; j <= DOWN; j++)
    for (let i = 0; i <= ALONG; i++) {
      spots.push(i / ALONG, j / DOWN);
      const at = j * (ALONG + 1) + i;
      if (i < ALONG && j < DOWN)
        faces.push(at, at + 1, at + ALONG + 1, at + ALONG + 1, at + 1, at + ALONG + 2);
    }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spots), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const spot = gl.getAttribLocation(program, "spot");
  gl.enableVertexAttribArray(spot);
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);
  const cloths = pictures.map((picture) => {
    const cloth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, cloth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return cloth;
  });
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [place, room, time, pole, bright] = ["place", "room", "time", "pole", "bright"].map(at);
  const dense = Math.min(devicePixelRatio, 1.5);
  const started = performance.now();
  let frame = 0;
  const draw = () => {
    const [w, h] = [innerWidth, innerHeight];
    const [pw, ph] = [Math.round(w * dense), Math.round(h * dense)];
    if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph];
    gl.viewport(0, 0, pw, ph);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(room, w, h);
    const now = calm.matches ? 2 : (performance.now() - started) / 1000;
    // In a row along the top, as big as fits, with every flag a little over the pole of the next.
    const step = Math.min(w / (all.length + 0.15), 236);
    const long = step * 1.06;
    const first = (w - step * all.length) / 2;
    all.forEach(({ won }, i) => {
      const high = (long * pictures[i].naturalHeight) / pictures[i].naturalWidth;
      const x = first + step * i;
      const y = 26 + (won ? 0 : long * 0.2) + (i % 2) * long * 0.06;
      gl.uniform1f(bright, won ? 0.85 : 0.5);
      gl.uniform1f(pole, 1);
      gl.uniform4f(place, x, y - 14, 6, h);
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(pole, 0);
      // Each has a wind of its own.
      gl.uniform1f(time, now * (2.3 + (i % 3) * 0.18) + i * 1.7);
      gl.uniform4f(place, x, y, long, high);
      gl.bindTexture(gl.TEXTURE_2D, cloths[i]);
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    });
    if (!calm.matches) frame = requestAnimationFrame(draw);
  };
  draw();
  addEventListener("resize", draw);
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("resize", draw);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

export function Colours({ session }: { session: Session }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const all = useMemo(() => poles(session), [session]);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let on = true;
    let stop = () => {};
    Promise.all(all.map((p) => load(p.flag))).then(
      (pictures) => {
        if (on) stop = fly(canvas, all, pictures);
      },
      () => {},
    );
    return () => {
      on = false;
      stop();
    };
  }, [all]);
  return <canvas ref={ref} className="colours" aria-hidden="true" />;
}
