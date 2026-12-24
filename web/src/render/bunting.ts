// Flags, on the map and at the end of a war: how they move, and what they are made of.
// They move as cloth does: points that keep their distance to each other, pulled down by their weight and pushed by the wind.
// In metres and seconds. x runs away from the pole, y down, and z towards the eye.

/** Points along the flag and down it. */
export const [ALONG, DOWN] = [20, 12];
/** Its length, and its height as a share of that. */
export const LONG = 3;
export const TALL = 0.6;
const GRAVITY = 9.8;
/** Half the weight of air over that of the cloth: how hard wind pushes on it. */
const PUSH = 2.6;
/** Share of the speed that a step keeps. Air and threads take the rest. */
const KEEP = 0.982;
/** Steps in a second, and how often each step pulls the threads back to their length. */
const [RATE, PULLS] = [60, 4];

class Bunting {
  /** x, y and z of each point, now and one step ago. */
  readonly at = new Float32Array(ALONG * DOWN * 3);
  /** The way each point faces, and how deep in a fold it lies, above zero on a crest. */
  readonly face = new Float32Array(ALONG * DOWN * 4);
  private was = new Float32Array(ALONG * DOWN * 3);
  private push = new Float32Array(ALONG * DOWN * 3);
  /** Threads: the first place of two points in `at`, the distance they keep, and the share of an error that each of
   * them puts right in one go. Points on the pole put nothing right. */
  private ends: Int32Array;
  private pulls: Float32Array;
  private time: number;
  private rest = 0;
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
    this.time = seed * 7.3;
    const [dx, dy] = [LONG / (ALONG - 1), (LONG * TALL) / (DOWN - 1)];
    const [ends, pulls]: number[][] = [[], []];
    const tie = (a: number, i: number, j: number, long: number, stiff: number) => {
      if (i < 0 || i >= ALONG || j >= DOWN) return;
      const b = j * ALONG + i;
      const [heldA, heldB] = [a % ALONG === 0, b % ALONG === 0];
      if (heldA && heldB) return;
      const share = heldA || heldB ? stiff : stiff / 2;
      ends.push(a * 3, b * 3);
      pulls.push(long, heldA ? 0 : share, heldB ? 0 : share);
    };
    for (let j = 0; j < DOWN; j++)
      for (let i = 0; i < ALONG; i++) {
        const a = j * ALONG + i;
        // It starts half way down, so that it has settled before anybody looks.
        this.at.set(
          [i * dx * 0.8, j * dy + i * dx * 0.5, (Math.sin(i * 0.5 + seed) * 0.15 * i) / ALONG],
          a * 3,
        );
        tie(a, i + 1, j, dx, 1);
        tie(a, i, j + 1, dy, 1);
        // Woven cloth gives way on the slant, and hardly minds being bent.
        const slant = Math.hypot(dx, dy);
        tie(a, i + 1, j + 1, slant, 0.25);
        tie(a, i - 1, j + 1, slant, 0.25);
        tie(a, i + 2, j, dx * 2, 0.05);
        tie(a, i, j + 2, dy * 2, 0.05);
      }
    [this.ends, this.pulls] = [new Int32Array(ends), new Float32Array(pulls)];
    this.was.set(this.at);
    for (let i = 0; i < 160; i++) this.step();
    this.turn();
  }

  /** Lets some seconds go by. */
  go(seconds: number) {
    this.rest = Math.min(this.rest + seconds * RATE, 6);
    for (; this.rest >= 1; this.rest--) this.step();
    this.turn();
  }

  // These two run hundreds of times a frame, so they make no arrays and call nothing that is slow.
  private step() {
    const { at, was, push, seed } = this;
    const dt = 1 / RATE;
    const t = (this.time += dt);
    // Gusts that come and go, and swing a little to either side.
    const gust = 4.5 + 1.3 * Math.sin(t * 0.63 + seed) + 0.9 * Math.sin(t * 1.47 + seed * 2.1);
    const sway = 0.9 * Math.sin(t * 0.8 + seed * 1.3);
    push.fill(0);
    for (let j = 0; j + 1 < DOWN; j++)
      for (let i = 0; i + 1 < ALONG; i++) {
        const a = (j * ALONG + i) * 3;
        const b = a + 3;
        const c = a + ALONG * 3;
        const d = c + 3;
        // The patch between four points, by its two diagonals.
        const px = at[d] - at[a];
        const py = at[d + 1] - at[a + 1];
        const pz = at[d + 2] - at[a + 2];
        const qx = at[c] - at[b];
        const qy = at[c + 1] - at[b + 1];
        const qz = at[c + 2] - at[b + 2];
        let nx = py * qz - pz * qy;
        let ny = pz * qx - px * qz;
        let nz = px * qy - py * qx;
        const area = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= area;
        ny /= area;
        nz /= area;
        // Whirls that the pole sheds run along the cloth, one side after the other.
        const far = i / ALONG;
        const whirl = Math.sin(at[a] * 3.4 - t * 11 + j * 0.16 + seed) * (0.6 + 2.6 * far);
        const small = Math.sin(at[a] * 7.7 - t * 19 - j * 0.45 + seed * 3) * 0.9 * far;
        const vx = gust - (at[a] - was[a]) * RATE;
        const vy = 0.3 * small - (at[a + 1] - was[a + 1]) * RATE;
        const vz = sway + whirl + small - (at[a + 2] - was[a + 2]) * RATE;
        const f = (PUSH * (vx * nx + vy * ny + vz * nz) * Math.sqrt(vx * vx + vy * vy + vz * vz)) / 4;
        const fx = f * nx + vx * 0.11;
        const fy = f * ny;
        const fz = f * nz;
        push[a] += fx;
        push[a + 1] += fy;
        push[a + 2] += fz;
        push[b] += fx;
        push[b + 1] += fy;
        push[b + 2] += fz;
        push[c] += fx;
        push[c + 1] += fy;
        push[c + 2] += fz;
        push[d] += fx;
        push[d + 1] += fy;
        push[d + 2] += fz;
      }
    // The first column is laced to the pole.
    for (let j = 0; j < DOWN; j++)
      for (let k = (j * ALONG + 1) * 3; k < (j + 1) * ALONG * 3; k++) {
        const now = at[k];
        at[k] = now + (now - was[k]) * KEEP + (push[k] + (k % 3 === 1 ? GRAVITY : 0)) * dt * dt;
        was[k] = now;
      }
    for (let i = 0; i < PULLS; i++) this.pull();
  }
  /** Brings threads that have got too long or too short back to their length. */
  private pull() {
    const { at, ends, pulls } = this;
    for (let i = 0, k = 0; i < ends.length; i += 2, k += 3) {
      const a = ends[i];
      const b = ends[i + 1];
      const x = at[b] - at[a];
      const y = at[b + 1] - at[a + 1];
      const z = at[b + 2] - at[a + 2];
      const off = 1 - pulls[k] / (Math.sqrt(x * x + y * y + z * z) || 1);
      const p = off * pulls[k + 1];
      const q = off * pulls[k + 2];
      at[a] += x * p;
      at[a + 1] += y * p;
      at[a + 2] += z * p;
      at[b] -= x * q;
      at[b + 1] -= y * q;
      at[b + 2] -= z * q;
    }
  }
  /** Works out which way each point faces, for the light. */
  private turn() {
    const { at, face } = this;
    for (let j = 0; j < DOWN; j++)
      for (let i = 0; i < ALONG; i++) {
        const k = (j * ALONG + i) * 3;
        const l = i ? k - 3 : k;
        const r = i + 1 < ALONG ? k + 3 : k;
        const u = j ? k - ALONG * 3 : k;
        const d = j + 1 < DOWN ? k + ALONG * 3 : k;
        const ax = at[r] - at[l];
        const ay = at[r + 1] - at[l + 1];
        const az = at[r + 2] - at[l + 2];
        const bx = at[d] - at[u];
        const by = at[d + 1] - at[u + 1];
        const bz = at[d + 2] - at[u + 2];
        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        const all = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        // Against the middle of its neighbours along the flag, which is the way that folds run.
        const deep =
          l === k || r === k
            ? 0
            : (at[k] - (at[l] + at[r]) / 2) * nx +
              (at[k + 1] - (at[l + 1] + at[r + 1]) / 2) * ny +
              (at[k + 2] - (at[l + 2] + at[r + 2]) / 2) * nz;
        const to = (j * ALONG + i) * 4;
        face[to] = nx / all;
        face[to + 1] = ny / all;
        face[to + 2] = nz / all;
        face[to + 3] = (deep / all) * 40;
      }
  }
}

/** How many are worked out. Every flag is one of these, and neighbours are not the same one. */
export const KINDS = 4;
let all: Bunting[] | null = null;
let last = 0;
/** The cloths as they hang now. Whoever asks first in a frame moves them on. */
export function buntings(still = false): readonly Pick<Bunting, "at" | "face">[] {
  all ??= Array.from({ length: KINDS }, (_, i) => new Bunting(i * 1.7 + 1));
  const now = performance.now();
  const gone = (now - last) / 1000;
  if (gone < 0.004) return all;
  last = now;
  if (!still) for (const flag of all) flag.go(Math.min(gone, 0.05));
  return all;
}

/** The colour of the cloth under a light, for both shaders. All of it is linear. */
export const BUNTING = /* glsl */ `
float hash_(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float soft_(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash_(i), hash_(i + vec2(1., 0.)), f.x), mix(hash_(i + vec2(0., 1.)), hash_(i + vec2(1., 1.)), f.x), f.y);
}
// on: 0 to 1 along it and down it. lean: the way it faces and how deep it lies in a fold. eye: the way to the eye.
// sun: the way to the light. fine: 1 where single threads can be seen.
vec3 bunting(vec3 dye, vec2 on, vec4 lean, vec3 eye, vec3 sun, vec3 sunlight, vec3 skylight, float fine) {
  vec2 all = vec2(${LONG}., ${LONG}. * ${TALL}), q = on * all;
  // Dyed wool: a little faded, and never the same everywhere.
  dye = mix(vec3(dot(dye, vec3(.3, .59, .11))), dye, .9) * vec3(1., .96, .88) + .006;
  dye *= .93 + .12 * soft_(q * 2.3) + .05 * soft_(q * 9.);
  // Metres to the nearest edge.
  vec2 rim = min(q, all - q);
  float near = min(rim.x, rim.y);
  vec3 n = normalize(lean.xyz);
  // Small creases that the cloth's own points are too far apart for. They run along the pull.
  float crease = soft_(vec2(q.x * 1.6 + q.y * 1.1, (q.y - q.x * .35) * 7.)) - .5;
  float weave = sin(q.x * 210.) * sin(q.y * 210.);
  n = normalize(n + vec3(weave * .05 * fine, crease * .3, 0.));
  float side = dot(n, eye) < 0. ? -1. : 1.;
  float lit = dot(n, sun);
  // On the far side the light comes through, and takes the colour of the dye twice.
  float front = max(lit * side, 0.), through = max(-lit * side, 0.);
  float fold = clamp(1. + lean.w * .22 * side, .5, 1.25);
  vec3 sky = skylight * fold, light = sunlight * front * fold;
  vec3 colour = dye * (sky + light) + dye * dye * sunlight * vec3(.7, .62, .5) * through;
  // Wool has a dull sheen where it turns away.
  float edge = pow(1. - abs(dot(n, eye)), 3.);
  colour += (dye * .5 + .04) * edge * (.4 * skylight + .3 * light);
  // Hems: cloth folded over lets no light through, and has two rows of stitches.
  float hem = 1. - smoothstep(.052, .058, near);
  colour *= 1. - hem * (.1 + .25 * through);
  float stitch = step(.35, fract((rim.x < rim.y ? q.y : q.x) * 24.));
  for (int k = 0; k < 2; k++)
    colour *= 1. - (1. - smoothstep(.002, .006, abs(near - (.016 + .032 * float(k))))) * (.18 + .22 * stitch) * fine;
  // A band of canvas along the pole, with a brass eye at each end.
  colour = mix(colour, vec3(.62, .57, .45) * (sky + light * .7), 1. - smoothstep(.085, .09, q.x));
  float ring = length(vec2(q.x - .045, rim.y - .07));
  colour = mix(colour, vec3(.5, .34, .1) * (.7 * sky + light), (1. - smoothstep(.026, .031, ring)) * fine);
  return mix(colour, vec3(.02), (1. - smoothstep(.011, .016, ring)) * fine);
}
`;
