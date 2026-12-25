// Big fires that burn for days: the flame, its smoke, and its light on the ground, all in one draw. `gas.ts` works out the
// flames. The page does nothing for a fire in a frame: each piece finds its own place in the shader.
import * as THREE from "three";
import { Gas, JETS } from "./gas.ts";
import { dice } from "./noise.ts";

/** `size` is how high the flame stands, in hexes, and `smoke` how thick its smoke is, from 0 to 1. */
export type Fire = { x: number; y: number; z: number; size: number; smoke: number };
const PUFFS = 22;
/** From further off than this the gas stands still: nobody sees it move. */
const STILL = 70;

/** Billows for the smoke: noise that repeats, in four sizes laid over each other. */
function billows() {
  const n = 128;
  const roll = dice(77);
  const data = new Uint8Array(n * n);
  const sum = new Float32Array(n * n);
  for (const [cells, much] of [
    [4, 0.5],
    [8, 0.27],
    [16, 0.15],
    [32, 0.08],
  ]) {
    const grid = Float32Array.from({ length: cells * cells }, roll);
    const ease = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const [u, v] = [(x / n) * cells, (y / n) * cells];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [a, b] = [ease(u - i), ease(v - j)];
        const at = (p: number, q: number) => grid[(q % cells) * cells + (p % cells)];
        const low = at(i, j) * (1 - a) + at(i + 1, j) * a;
        const high = at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a;
        sum[y * n + x] += (low * (1 - b) + high * b) * much;
      }
  }
  sum.forEach((v, i) => (data[i] = Math.min(Math.max((v - 0.5) * 1.7 + 0.5, 0), 1) * 255));
  const map = new THREE.DataTexture(data, n, n, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const VERTEX = `attribute vec4 place, look; uniform float time, big, burning; uniform vec2 wind;
varying vec2 at; varying float age, seed, much; flat varying int kind;
void main() {
  at = uv; seed = look.y; much = look.z; kind = int(look.w + 0.5); age = 0.0;
  float rank = floor(look.y);
  vec3 p = place.xyz;
  float size = place.w;
  vec2 q = position.xy;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  // A flame stands on the ground, but leans back enough to be seen from above.
  vec3 back = normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.45));
  if (kind == 0) {
    up = back;
    float high = q.y + 0.5;
    if (fract(seed * 7.31) < 0.5) q.x = -q.x;
    float gust = 0.75 + 0.35 * sin(time * 1.9 + rank) + 0.2 * sin(time * 4.3 + rank * 3.0);
    p.xz += wind * gust * high * high * size * big * 0.34;
    p += (right * q.x * 0.62 + up * high) * size * big;
  } else if (kind == 1) {
    age = fract(look.x + time * 0.03 + fract(seed) * 0.013);
    float rise = 1.0 - exp(-age * 4.2);
    float turn = seed * 5.0 + age * 5.0;
    // Up at first, and then away under the lid of cold air.
    float far = age * 1.1 + age * age * 6.2;
    // From the tip of the flame.
    p += back * size * big * 0.72;
    p.xz += wind * size * big * 0.18;
    p.y += size * rise * 1.7;
    p.xz += wind * far * size + vec2(sin(turn), cos(turn * 0.8)) * 0.3 * age * size;
    float wide = size * (0.4 * big + age * 2.7);
    float spin = seed * 2.4 + age * (fract(seed * 3.7) - 0.5) * 2.0;
    q = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q;
    at = q + 0.5;
    p += (right * q.x + up * q.y) * wide;
  } else {
    // Its light on the sand, or its glare in the lens.
    if (kind == 2) p += vec3(q.x, 0.012, -q.y) * size * big * 2.6;
    else p += (vec3(0.0, 0.42, 0.0) + right * q.x * 2.1 + up * q.y * 2.1) * size * big;
  }
  vec4 seen = viewMatrix * vec4(p, 1.0);
  // Glare lies over what stands in it, and nothing cuts a flame at its foot.
  if (kind != 1) seen.xyz *= 1.0 - min(0.3, 0.3 * size / length(seen.xyz));
  gl_Position = rank < burning ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAGMENT = `uniform sampler2D gas, billow; uniform vec3 light; uniform float night, time;
varying vec2 at; varying float age, seed, much; flat varying int kind;
// The colour of glowing soot as a screen shows it, as bright as Planck's law makes it in red light.
vec3 soot(float h) {
  float kelvin = mix(1000.0, 2050.0, h), up = (kelvin - 1000.0) / 1000.0;
  return vec3(1.0, mix(0.04, 0.25, up), 0.012 * up * up) * exp(14388.0 / 0.61 * (1.0 / 1900.0 - 1.0 / kelvin));
}
vec3 film(float h) {
  vec3 e = soot(clamp(h, 0.0, 1.0)) * mix(6.0, 7.5, night);
  vec3 c = e / e.r * (1.0 - exp(-1.4 * e.r));
  c = mix(c, vec3(1.05, 0.4, 0.055), 0.9 * smoothstep(1.2, 5.0, e.r));
  return mix(c, vec3(1.15, 1.0, 0.74), smoothstep(6.0, 14.0, e.r));
}
void main() {
  vec2 p = at * 2.0 - 1.0;
  float a, veil = 1.0; vec3 tone;
  if (kind == 1) {
    vec2 q = p * 0.16 + vec2(seed * 0.37, seed * 0.61);
    float body = texture2D(billow, q - vec2(0.0, age * 0.5)).r;
    float small = texture2D(billow, q * 3.1 + body * 0.12 - vec2(0.0, age)).r;
    float d = 1.0 - length(p) + (body - 0.5) * 0.9 + (small - 0.5) * 0.5;
    a = smoothstep(0.08, 0.6, d) * (1.0 - smoothstep(0.7, 1.0, length(p)));
    a *= much * smoothstep(0.0, 0.04, age) * pow(1.0 - age, 1.1) * 0.9;
    if (a < 0.008) discard;
    // Black from the oil, a little grey where the sky lights the top of a billow, and red under it near the fire.
    float top = smoothstep(-0.8, 0.9, dot(p, vec2(-0.35, 0.9)) + (small - 0.5) * 1.8);
    tone = mix(vec3(0.010, 0.009, 0.008), vec3(0.105, 0.098, 0.09), (body * 0.5 + small * 0.5) * top + age * 0.25) * light;
    tone += vec3(0.62, 0.15, 0.025) * mix(0.55, 1.0, night) * (1.0 - smoothstep(0.0, 0.13, age)) * (1.0 - top) * smoothstep(0.2, 0.8, d);
  } else if (kind == 0) {
    float jet = floor(fract(seed * 3.77) * ${JETS}.0);
    float h = texture2D(gas, vec2((jet + clamp(at.x, 0.02, 0.98)) / ${JETS}.0, at.y * 0.95 + 0.035)).z;
    h *= smoothstep(0.0, 0.05, at.y);
    a = (1.0 - exp(-7.0 * h * h)) * much;
    tone = film(h * 1.12);
    veil = mix(0.35, 0.92, smoothstep(0.2, 0.7, h));
  } else {
    float d = max(0.0, 1.0 - length(p));
    float beat = 0.88 + 0.12 * sin(time * 7.0 + seed * 3.0) * sin(time * 3.1 + seed);
    a = kind == 2 ? d * d * mix(0.34, 0.8, night) : (0.5 * d * d * d + 0.5 * pow(d, 6.0)) * mix(0.16, 0.42, night);
    a *= beat * much; tone = vec3(1.0, 0.36, 0.07); veil = 0.0;
  }
  gl_FragColor = vec4(tone, 1.0);
  #include <colorspace_fragment>
  // Only now, as a part of a colour is not the colour of a part.
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * veil);
}`;

export class Flames {
  readonly mesh: THREE.Mesh;
  private gas = new Gas();
  private uniforms = {
    time: { value: 0 },
    big: { value: 1 },
    burning: { value: 0 },
    wind: { value: new THREE.Vector2(0.86, 0.5) },
    light: { value: new THREE.Color(1, 1, 1) },
    night: { value: 0 },
    billow: { value: billows() },
    gas: this.gas.live,
  };

  /** Those that burn first come first. */
  constructor(fires: Fire[]) {
    const plane = new THREE.PlaneGeometry();
    const shape = new THREE.InstancedBufferGeometry();
    for (const name of ["position", "uv"]) shape.setAttribute(name, plane.getAttribute(name));
    shape.setIndex(plane.getIndex());
    const [place, look]: number[][] = [[], []];
    const roll = dice(1991);
    const put = (f: Fire, rank: number, phase: number, much: number, kind: number) => {
      place.push(f.x, f.y, f.z, f.size);
      // The whole part of the seed is the rank of the fire.
      look.push(phase, rank + roll() * 0.98, much, kind);
    };
    // Light on the ground, then smoke, and the flames shine through it.
    fires.forEach((f, i) => put(f, i, 0, 1, 2));
    for (let k = 0; k < PUFFS; k++) fires.forEach((f, i) => f.smoke > 0 && put(f, i, k / PUFFS, f.smoke, 1));
    fires.forEach((f, i) => put(f, i, 0, 1, 0));
    fires.forEach((f, i) => put(f, i, 0, 1, 3));
    shape.setAttribute("place", new THREE.InstancedBufferAttribute(new Float32Array(place), 4));
    shape.setAttribute("look", new THREE.InstancedBufferAttribute(new Float32Array(look), 4));
    this.mesh = new THREE.Mesh(
      shape,
      new THREE.ShaderMaterial({
        name: "flames",
        uniforms: this.uniforms,
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        // Half of the flames are mirrored, which turns their backs to the lens.
        side: THREE.DoubleSide,
        // Fire adds light and smoke takes it away, so both fit in one draw.
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  /** `burning` of them are alight, and all are drawn `big` times their size. */
  update(
    renderer: THREE.WebGLRenderer,
    dt: number,
    burning: number,
    far: number,
    big: number,
    light: THREE.Color,
    night: number,
  ) {
    const u = this.uniforms;
    u.time.value += dt;
    u.burning.value = burning;
    u.big.value = big;
    u.light.value.copy(light);
    u.night.value = night;
    if (far < STILL || !this.gas.live.value) this.gas.update(renderer, dt);
  }
}
