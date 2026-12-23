// The end of a war: a row of poles that runs off into the distance, with the flags of the side that won.
import { useEffect, useRef } from "react";
import { ALONG, BUNTING, DOWN, KINDS, LONG, TALL, buntings } from "../render/bunting.ts";
import { calm } from "../render/spring.ts";
import type { Session } from "../sim/session.ts";
import { flagOf } from "./Flag.tsx";

/** Poles in the row. The flags come round again until each has one. */
const POLES = 14;
/** How much further off the last pole is than the first. */
const AWAY = 1.35;

/** The countries of the side that won, each once. */
function victors({ catalog, scenario, hud }: Session) {
  const won = hud.over > 0 ? 0 : 1;
  const own = catalog.units.filter((u) => u.scenario === scenario && u.side === won);
  return [...new Set(own.map(flagOf))];
}

const VERTEX = `
precision highp float;
attribute vec2 spot;
attribute vec3 at;
attribute vec4 face;
uniform vec2 room, top;
uniform float kind, thick, metre, squat;
varying vec2 on;
varying vec4 lean;
// The row is seen from the side, so the flags fly a little away from the eye.
const vec2 TURN = vec2(.88, .47);
vec3 seen(vec3 p) { return vec3(p.x * TURN.x + p.z * TURN.y, p.y, p.z * TURN.x - p.x * TURN.y); }
void main() {
  vec2 p;
  float deep = 0.;
  on = spot;
  lean = vec4(0., 0., 1., 0.);
  if (kind < .5) {
    vec3 q = seen(vec3(at.x, at.y * mix(1., squat, .7), at.z));
    // What comes towards the eye is a little lower and larger.
    p = top + vec2(thick * .5, 0.) + (q.xy + vec2(0., q.z * .1)) * metre * (1. + q.z * .035);
    lean = vec4(seen(face.xyz), face.w);
    // Where a flag folds over itself, the nearer part covers the other.
    deep = -q.z * .2;
  } else if (kind < 1.5) p = top + vec2((spot.x - .5) * thick, spot.y * room.y * 1.4 - metre * .3);
  else p = top + vec2(spot.x - .5, spot.y - 1.) * thick * 2.6 - vec2(0., metre * .28);
  gl_Position = vec4(p.x / room.x * 2. - 1., 1. - p.y / room.y * 2., deep, 1.);
}`;
const FRAGMENT = `
precision highp float;
uniform sampler2D picture;
uniform float kind, dim, metre;
varying vec2 on;
varying vec4 lean;
// A low sun on the left and behind the row, and the sky.
const vec3 SUN = vec3(-.62, -.52, .59);
${BUNTING}
void main() {
  vec3 colour;
  float whole = 1.;
  if (kind < .5) {
    vec3 dye = texture2D(picture, on).rgb;
    float up = -normalize(lean.xyz).y * (lean.z < 0. ? -1. : 1.);
    vec3 sky = vec3(.34, .37, .42) * (.62 + .38 * up);
    colour = bunting(dye * dye, on, lean, vec3(0., 0., 1.), SUN, vec3(1.5, 1.36, 1.13), sky, clamp(metre / 90., 0., 1.));
  }
  else if (kind < 1.5) {
    // White paint on a round pole, with the sky on its dark side.
    float x = on.x * 2. - 1.;
    vec3 n = vec3(x, 0., sqrt(max(1. - x * x, 0.)));
    float sun = max(dot(n, normalize(SUN * vec3(1., 0., 1.))), 0.);
    colour = vec3(.78, .76, .7) * (vec3(.16, .18, .21) + vec3(1., .92, .78) * sun) + pow(sun, 30.) * .25;
  } else {
    // Gilt, with the horizon mirrored in it.
    vec2 q = on * 2. - 1.;
    float r = dot(q, q);
    vec3 n = vec3(q, sqrt(max(1. - r, 0.)));
    float sun = max(dot(n, SUN), 0.);
    float up = -n.y;
    vec3 mirror = mix(vec3(.13, .08, .03), vec3(.8, .72, .55), smoothstep(-.1, .5, up));
    colour = vec3(.95, .62, .17) * (mirror * .65 + sun * .55) + vec3(1., .88, .6) * pow(sun, 40.) * 1.6;
    whole = 1. - smoothstep(.86, 1., r);
  }
  // Bright parts fade out softly, as on film.
  colour = sqrt(colour / (1. + colour * .28));
  // Air lies between, the more so further off.
  colour = mix(vec3(.13, .12, .095), colour, dim);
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
  for (let j = 0; j < DOWN; j++)
    for (let i = 0; i < ALONG; i++) {
      spots.push(i / (ALONG - 1), j / (DOWN - 1));
      const at = j * ALONG + i;
      if (i + 1 < ALONG && j + 1 < DOWN)
        faces.push(at, at + 1, at + ALONG, at + ALONG, at + 1, at + ALONG + 1);
    }
  /** Points of the net, or those of a cloth, which are new in every frame. */
  const part = (name: string, size: number) => {
    const buffer = gl.createBuffer();
    const where = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(where);
    gl.vertexAttribPointer(where, size, gl.FLOAT, false, 0, 0);
    return (data: Float32Array) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    };
  };
  part("spot", 2)(new Float32Array(spots));
  const [setAt, setFace] = [part("at", 3), part("face", 4)];
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const dyes = pictures.map((picture) => {
    const cloth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, cloth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return cloth;
  });
  const names = ["room", "top", "kind", "thick", "dim", "metre", "squat"] as const;
  const [room, top, kind, thick, dim, metre, squat] = names.map((n) => gl.getUniformLocation(program, n));
  const dense = Math.min(devicePixelRatio, 1.5);
  let frame = 0;
  const paint = () => {
    const cloths = buntings(calm.matches);
    const [w, h] = [innerWidth, innerHeight];
    const [pw, ph] = [Math.round(w * dense), Math.round(h * dense)];
    if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph];
    gl.viewport(0, 0, pw, ph);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(room, w, h);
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
      gl.uniform2f(top, x, y);
      gl.uniform1f(metre, (long / LONG) * near);
      // Some flags are less high than the cloth.
      gl.uniform1f(squat, pictures[n].naturalHeight / pictures[n].naturalWidth / TALL);
      gl.uniform1f(thick, Math.max(h * 0.0135 * near, 3));
      gl.uniform1f(dim, 0.35 + 0.65 * near);
      const draw = (what: number) => {
        gl.uniform1f(kind, what);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      };
      draw(1);
      draw(2);
      const cloth = cloths[(i * 3) % KINDS];
      setAt(cloth.at);
      setFace(cloth.face);
      gl.bindTexture(gl.TEXTURE_2D, dyes[n]);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      draw(0);
      gl.disable(gl.DEPTH_TEST);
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
