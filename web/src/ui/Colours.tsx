// The end of a war: a row of poles that runs off into the distance, with the flags of the side that won.
import { useEffect, useRef } from "react";
import { calm } from "../render/spring.ts";
import type { Session } from "../sim/session.ts";
import { flagOf } from "./Flag.tsx";

/** Poles in the row. The flags come round again until each has one. */
const POLES = 14;
/** How much further off the last pole is than the first. */
const AWAY = 1.35;
/** Points along a flag and down it. */
const [ALONG, DOWN] = [36, 12];

/** The countries of the side that won, each once. */
function victors({ catalog, scenario, hud }: Session) {
  const won = hud.over > 0 ? 0 : 1;
  const own = catalog.units.filter((u) => u.scenario === scenario && u.side === won);
  return [...new Set(own.map(flagOf))];
}

const VERTEX = `
precision highp float;
attribute vec2 spot;
uniform vec2 room, top, size;
uniform float time, kind, thick;
varying vec2 on;
varying vec3 lean;
// Where a point of the cloth is: it leaves the pole slanting down, hangs steeper towards the end, and folds as it goes.
vec3 cloth(vec2 s) {
  float gust = sin(time * .5) * .5 + sin(time * .23 + 1.) * .5;
  float a = .3 - .1 * gust + .16 * (1. - s.y), b = .62 - .2 * gust;
  float far = a + b * s.x;
  vec2 hang = vec2(sin(far) - sin(a), cos(a) - cos(far)) / b;
  float free = s.x * (1.7 - .7 * s.x);
  float turn = s.x * 10.5 + s.y * 2.2 - time * 2.6, ripple = s.x * 19. - s.y * 4. - time * 4.1;
  float z = free * (.115 * sin(turn) + .035 * sin(ripple));
  // Folds take up length.
  vec2 p = vec2(hang.x * size.x * .9, hang.y * size.x + s.y * size.y * (1. - .07 * free));
  p += size.x * z * vec2(.32, -.3);
  return vec3(p, z * size.x);
}
void main() {
  vec2 p;
  on = spot;
  lean = vec3(0., 0., 1.);
  if (kind < .5) {
    vec3 at = cloth(spot);
    vec3 u = cloth(spot + vec2(.012, 0.)) - at, v = cloth(spot + vec2(0., .012)) - at;
    lean = normalize(cross(u, v));
    p = top + at.xy;
  } else if (kind < 1.5) p = top + vec2((spot.x - .5) * thick, spot.y * room.y * 1.4 - size.y * .16);
  else p = top + vec2(spot.x - .5, spot.y - 1.) * thick * 2.6 - vec2(0., size.y * .15);
  gl_Position = vec4(p.x / room.x * 2. - 1., 1. - p.y / room.y * 2., 0., 1.);
}`;
const FRAGMENT = `
precision highp float;
uniform sampler2D picture;
uniform float kind, dim;
varying vec2 on;
varying vec3 lean;
void main() {
  vec3 light = normalize(vec3(-.45, -.55, .75));
  vec3 colour;
  float whole = 1.;
  if (kind < .5) {
    colour = texture2D(picture, on).rgb;
    // Dyed wool, not a screen.
    colour = mix(vec3(dot(colour, vec3(.3, .59, .11))), colour, .86) * vec3(.97, .93, .86) + .015;
    float lit = dot(normalize(lean), light);
    // The far side of a fold is lit through the cloth.
    colour *= .34 + .82 * max(lit, 0.) + .3 * max(-lit, 0.);
    vec2 rim = min(on, 1. - on) * vec2(150., 90.);
    colour *= .75 + .25 * smoothstep(0., 2.5, min(rim.x, rim.y));
  } else if (kind < 1.5) {
    // White paint on a round pole.
    float x = on.x * 2. - 1.;
    colour = vec3(.93, .91, .86) * (.3 + .75 * max(dot(vec3(x, 0., sqrt(max(1. - x * x, 0.))), light), 0.));
  } else {
    vec2 q = on * 2. - 1.;
    float r = dot(q, q);
    vec3 n = vec3(q, sqrt(max(1. - r, 0.)));
    float shine = max(dot(n, light), 0.);
    colour = vec3(.83, .6, .2) * (.25 + .8 * shine) + vec3(1., .9, .62) * pow(shine, 24.) * .8;
    whole = 1. - smoothstep(.86, 1., r);
  }
  // Air lies between, the more so further off.
  colour = mix(vec3(.12, .11, .085), colour, dim);
  gl_FragColor = vec4(colour * whole, whole);
}`;

const load = (flag: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const picture = new Image();
    picture.onload = () => done(picture);
    picture.onerror = fail;
    picture.src = `./flags/${flag}.webp`;
  });

/** Draws them until the function that comes back is called. */
function fly(canvas: HTMLCanvasElement, pictures: HTMLImageElement[]) {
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
  const names = ["room", "top", "size", "time", "kind", "thick", "dim"] as const;
  const [room, top, size, time, kind, thick, dim] = names.map((n) => gl.getUniformLocation(program, n));
  const dense = Math.min(devicePixelRatio, 1.5);
  const started = performance.now();
  let frame = 0;
  const paint = () => {
    const [w, h] = [innerWidth, innerHeight];
    const [pw, ph] = [Math.round(w * dense), Math.round(h * dense)];
    if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph];
    gl.viewport(0, 0, pw, ph);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(room, w, h);
    const now = calm.matches ? 3 : (performance.now() - started) / 1000 + 3;
    // The eye is low, so that the tops come down towards the horizon.
    const horizon = h * 0.6;
    const long = Math.min(h * 0.34, w * 0.21);
    // The furthest first, because each hangs before the next.
    for (let i = POLES - 1; i >= 0; i--) {
      const t = i / (POLES - 1);
      const near = 1 / (1 + AWAY * t);
      // A straight row, as the eye sees it: from the left edge to the right one.
      const x = w * (0.015 + (0.955 * (1 + AWAY) - 0.015) * t) * near;
      const y = horizon - h * 0.535 * near;
      const n = i % pictures.length;
      const high = (long * pictures[n].naturalHeight) / pictures[n].naturalWidth;
      gl.uniform2f(top, x, y);
      gl.uniform2f(size, long * near, high * near);
      gl.uniform1f(thick, Math.max(h * 0.0135 * near, 3));
      gl.uniform1f(dim, 0.35 + 0.65 * near);
      const draw = (what: number) => {
        gl.uniform1f(kind, what);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      };
      draw(1);
      draw(2);
      // The same wind comes down the row, a little later at each.
      gl.uniform1f(time, now - i * 0.37 + Math.sin(i * 12.9) * 1.2);
      gl.bindTexture(gl.TEXTURE_2D, cloths[n]);
      draw(0);
    }
  };
  const run = () => {
    paint();
    if (!calm.matches) frame = requestAnimationFrame(run);
  };
  run();
  addEventListener("resize", paint);
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("resize", paint);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

export function Colours({ session }: { session: Session }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let on = true;
    let stop = () => {};
    Promise.all(victors(session).map(load)).then(
      (pictures) => {
        if (on) stop = fly(canvas, pictures);
      },
      // Without them the end of the war still says all it has to say.
      () => {},
    );
    return () => {
      on = false;
      stop();
    };
  }, [session]);
  return <canvas ref={ref} className="colours" aria-hidden="true" />;
}
