// Three steps that make the land, each a picture worked out by the graphics card.
// 1 what is where, and the bare height. 2 gullies, wadis, dunes and roadbeds. 3 slopes and shade.
import { NOISE } from "./noise.glsl.ts";
import { BANK } from "./rivers.ts";

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
uniform float fine, edge;
uniform vec2 map;
/** Where this point is on the map. */
vec2 here() { return floor(gl_FragCoord.xy) / fine - edge; }
/** Where a place is in a picture with this many points to a hex. */
vec2 within(sampler2D t, float density, vec2 p) { return ((p + edge) * density + 0.5) / vec2(textureSize(t, 0)); }
`;

/** A wet country has more kinds of ground, and lower plains. `lie` is how high plains and hills stand. */
export const bareOf = (green: boolean) => /* glsl */ `
${HEAD}
layout(location = 0) out vec4 ground;
layout(location = 1) out vec4 kindA;
layout(location = 2) out vec4 kindB;
${green ? "#define GREEN\nlayout(location = 3) out vec4 kindC;\nuniform vec2 lie;" : ""}
/** How many hexes high the highest letter of the real heights stands, or 0. */
uniform float highest;
uniform sampler2D hexes, cliffs;
uniform float coarse;
${NOISE}
const float ROW = 0.8660254;

void main() {
  vec2 p = here();
  vec2 bend = vec2(fbm(p * 0.55 + 3.0, 3), fbm(p * 0.55 + 47.0, 3));
  vec2 fray = vec2(fbm(p * 2.3 + 11.0, 3), fbm(p * 2.3 + 71.0, 3));
  // The lookup is bent, so no hex edge shows.
  vec2 q = clamp(p + bend * 0.5 + fray * 0.14, vec2(0.0), map - vec2(0.6, 0.9));
  ivec2 size = textureSize(hexes, 0);
  int r0 = int(round(q.y / ROW));
  float w[15];
  for (int i = 0; i < 15; i++) w[i] = 0.0;
  float low = 1.0, rise = 0.0;
  float land = 0.0, all = 0.0, dry = 0.0, middle = -1.0;
  for (int j = -2; j <= 2; j++) {
    int r = r0 + j;
    if (r < 0 || r >= size.y) continue;
    float shift = 0.5 * float(r & 1);
    int c0 = int(round(q.x - shift));
    for (int i = -2; i <= 2; i++) {
      int c = c0 + i;
      if (c < 0 || c >= size.x) continue;
      vec2 hex = texelFetch(hexes, ivec2(c, r), 0).rg;
      int t = int(hex.r * 255.0 + 0.5);
      vec2 heart = vec2(float(c) + shift, float(r) * ROW);
      vec2 d = heart - q;
      float d2 = dot(d, d), a = exp(-d2 * 1.7), b = exp(-d2 * 1.8);
      all += a;
      land += a * (t == 0 ? -0.42 : 0.32);
      if (t == 0) {
        low = min(low, -0.2 * (1.0 - length(heart - p) / 0.55));
        continue;
      }
      dry += b;
      w[t] += b;
      rise += b * hex.g;
      // The heart of a land hex is always land, because units stand there.
      middle = max(middle, 0.2 * (1.0 - length(heart - p) / 0.45));
    }
  }
  land = land / all + fbm(p * 0.8 + 25.0, 2) * 0.1 + fbm(p * 2.6 + 5.0, 4) * 0.12;
#ifdef GREEN
  // A lake of one hex is still a lake.
  land = min(land, low);
#endif
  land = max(land, middle);
  for (int i = 0; i < 15; i++) w[i] /= max(dry, 1e-4);
  float gravel = w[2], rough = w[3], mountain = w[4], sand = w[5], marsh = w[6], delta = w[7], cliff = w[8], wadi = w[9];

  float swell = fbm(p * 0.16 + 9.0, 3);
  float knoll = fbm(p * 0.9 + 21.0, 4);
  float fold = ridges(p * 0.62 + bend * 0.7 + 5.0, 4);
  float even = 1.0 - max(marsh, delta);
  float plain = 0.12 + swell * 0.1 + knoll * 0.05 + gravel * (0.02 + 0.06 * max(knoll, 0.0));
#ifdef GREEN
  float jungle = w[10], wood = w[11], paddy = w[12];
  plain = plain * lie.x + (jungle * 0.05 + wood * 0.02) * (0.5 + max(fold, 0.0));
  even = min(even, 1.0 - paddy * 0.85);
#endif
  float h = mix(0.035, plain, even);
  // Hills rise from a sharp foot.
  float hills = smoothstep(0.22, 0.62, rough + mountain + cliff * 0.4) * (1.0 - cliff * 0.5);
  float top = smoothstep(0.25, 0.7, mountain);
  h += hills * (0.12 + 0.3 * fold) + top * (0.2 + 0.24 * fold);
  float calm = plain * even + hills * 0.22 + top * 0.3;
#ifdef GREEN
  h = mix(0.035, plain, even) + (h - mix(0.035, plain, even)) * lie.y;
  calm = plain * even + (calm - plain * even) * lie.y;
#endif

  rise *= highest / max(dry, 1e-4);
  h += rise;
  calm += rise;

  // A cliff: steps down on one side, and a long slow fall on the other. Gullies eat into its edge.
  vec4 near = texture(cliffs, within(cliffs, coarse, p));
  float bays = ridges(p * 1.6 + bend + 40.0, 3);
  float d = near.r + bend.x * 0.35 + fray.y * 0.18 - bays * 0.36 + 0.16;
  float falls = exp(-max(d, 0.0) * 0.42);
  float steps = 0.55 * smoothstep(-0.03, 0.07, d) + 0.3 * smoothstep(-0.24, -0.15, d) + 0.15 * smoothstep(-0.6, -0.24, d);
  h += near.g * steps * falls * 0.56;
  calm += near.g * smoothstep(-0.75, 0.6, near.r) * falls * 0.5;
  h -= wadi * 0.04;

  float rock = clamp(rough + mountain + cliff, 0.0, 1.0);
  float shore = smoothstep(0.0, mix(0.3, 0.1, rock), land);
  vec2 rims = min(p + 0.5, map - 0.5 - p);
  float rim = smoothstep(0.0, 0.9, min(rims.x, rims.y));
  h = land > 0.0 ? 0.018 + shore * rim * max(h, 0.012) : 0.0;
  calm = land > 0.0 ? 0.018 + shore * rim * max(calm, 0.012) : 0.0;
  ground = vec4(h, land, calm, near.g * smoothstep(-0.9, -0.2, d) * smoothstep(0.7, 0.0, d));
  kindA = vec4(rough, mountain, sand, marsh);
  kindB = vec4(delta, gravel, cliff, near.b);
#ifdef GREEN
  // Rain falls everywhere here, so there is room for the rice.
  kindB.a = paddy;
  kindC = vec4(jungle, wood, paddy, w[13] + w[14]);
#endif
}`;

export const carvedOf = (green: boolean) => /* glsl */ `
${HEAD}
${green ? "#define GREEN\nuniform sampler2D water;\nuniform float waters;" : ""}
layout(location = 0) out vec4 tall;
uniform sampler2D ground, kindA, kindB, ways, marks;
uniform float wayReach, marksFine;
${NOISE}
/** Which way the wind lines the dunes up. */
const vec2 CREST = vec2(0.36, 0.933);

/** Channels that run down a slope: height, and how it changes. After the erosion noise of Clay John and Felix Westin. */
vec3 gully(vec2 p, vec2 down) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p), side = vec2(-down.y, down.x) * 4.6;
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int k = 0; k < 16; k++) {
    ivec2 o = ivec2(k & 3, k >> 2) - 1;
    vec2 to = vec2(o) - f + hash(i + o);
    float w = exp(-dot(to, to) * 2.0), turn = dot(to, side);
    sum += vec3(cos(turn), sin(turn) * side) * w;
    all += w;
  }
  return sum / all;
}
/** Waves with crests along one way, which fork as real dunes do. Gives the turn of the wave and how sure it is. */
vec2 waves(vec2 p, float pace) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p), sum = vec2(0.0);
  for (int k = 0; k < 25; k++) {
    ivec2 o = ivec2(k % 5, k / 5) - 2;
    vec2 h = hash(i + o), to = f - vec2(o) - h;
    float turn = 6.2831853 * (pace * to.x + h.y * 7.31);
    sum += exp(-dot(to, to) * 2.2) * vec2(cos(turn), sin(turn));
  }
  return vec2(atan(sum.y, sum.x) / 6.2831853 + 0.5, min(length(sum) * 1.1, 1.0));
}
/** A long back to the wind and a steep face in its lee. */
float dune(vec2 wave) {
  float t = fract(wave.x);
  float up = t < 0.7 ? t / 0.7 : (1.0 - t) / 0.3;
  return up * (0.55 + 0.45 * up) * wave.y;
}
vec4 bare(vec2 p) { return texture(ground, within(ground, fine, p)); }

void main() {
  vec2 p = here(), uv = within(ground, fine, p);
  vec4 g = texture(ground, uv);
  vec4 way = texture(ways, uv) * wayReach;
  float off = min(way.r, min(way.b, way.a));
  // A road never runs through the sea. The beach is carried out under it.
  g.g = max(g.g, 0.14 - off);
  if (g.g <= 0.0) { tall = vec4(0.0, g.g, 0.0, 0.0); return; }
  vec4 a = texture(kindA, uv), b = texture(kindB, uv);
  vec4 mark = texture(marks, within(marks, marksFine, p));
  float h = g.r;
  float rock = clamp(a.x + a.y + b.z, 0.0, 1.0);
  const float E = 0.14;
  vec2 slope = vec2(bare(p + vec2(E, 0)).r - bare(p - vec2(E, 0)).r, bare(p + vec2(0, E)).r - bare(p - vec2(0, E)).r) / (2.0 * E);

  // Water has cut every slope. The finer gullies follow the bigger ones.
  float steep = length(slope), size = 0.085, pace = 1.9;
  float cut = smoothstep(0.06, 0.45, steep) * (0.3 + 0.7 * rock) * (1.0 - a.z);
  vec2 s = slope;
  for (int i = 0; i < 3; i++) {
    vec3 e = gully(p * pace + float(i) * 13.7, s / (length(s) + 0.12));
    h += (e.x - 0.25) * size * cut;
    s += e.yz * size * pace * cut;
    size *= 0.52; pace *= 1.95;
  }
  h += fbm(p * 5.1, 3) * (0.012 + 0.02 * rock) * (1.0 - a.w) * (1.0 - b.x) * (1.0 - a.z * 0.7);

  // Beds of dry rivers cut to a share of what stands above the sea.
#ifdef GREEN
  float bed = smoothstep(0.0, 1.0, mark.r) * 0.35;
#else
  float bed = smoothstep(0.0, 1.0, mark.r);
#endif
  h = mix(h, min(h, 0.02 + (h - 0.02) * 0.24), bed * (1.0 - a.z));

  vec2 across = vec2(CREST.y, -CREST.x);
  vec2 drift = p + vec2(fbm(p * 0.35 + 60.0, 2), fbm(p * 0.35 + 90.0, 2)) * 0.7;
  float sea = smoothstep(0.25, 0.75, a.z);
  if (sea > 0.0) {
    float big = dune(waves(vec2(dot(drift, across), dot(drift, CREST) * 0.3) * 0.85, 1.75));
    float small = dune(waves(vec2(dot(drift, normalize(CREST - across * 0.5)), dot(drift, normalize(across + CREST * 0.5)) * 0.5) * 2.1 + 30.0, 1.4));
    float field = 0.55 + 0.9 * fbm(p * 0.3 + 5.0, 2) + 0.2;
    h += sea * (big * 0.17 * clamp(field, 0.25, 1.2) + small * 0.03 * (1.0 - big * 0.8));
  }
  // Roads, tracks and towns lie on ground that has been smoothed.
  float on = 1.0 - smoothstep(0.05, 0.3, off);
  h = mix(h, max(g.b * (1.0 - 0.5 * bed), 0.02), max(on * 0.92, smoothstep(0.0, 1.0, mark.g) * 0.8));
#ifdef GREEN
  // A river lies as low as the sea, and its valley opens out from the banks.
  float bank = mix(${BANK[0].toFixed(2)}, ${BANK[1].toFixed(2)}, texture(water, within(water, waters, p)).g);
  if (bank <= 0.0) { tall = vec4(0.0, g.g, 0.0, 0.0); return; }
  h = min(h, 0.016 + 0.02 * smoothstep(0.0, 0.05, bank) + bank * 0.55 + smoothstep(0.3, 0.9, bank) * 0.9);
#endif
  tall = vec4(max(h, 0.016), g.g, 0.0, 0.0);
}`;

/** The slope each way, how open the sky is, and how hollow the ground. */
export const SHADED = /* glsl */ `
${HEAD}
layout(location = 0) out vec4 relief;
uniform sampler2D tall;
float at(ivec2 p) { return texelFetch(tall, clamp(p, ivec2(0), textureSize(tall, 0) - 1), 0).r; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float h = at(p);
  vec2 slope = vec2(at(p + ivec2(1, 0)) - at(p - ivec2(1, 0)), at(p + ivec2(0, 1)) - at(p - ivec2(0, 1))) * fine * 0.5;
  float shut = 0.0, mean = 0.0;
  for (int k = 0; k < 24; k++) {
    float turn = float(k) * 2.399963, far = 1.5 + float(k) * 0.6;
    float up = at(p + ivec2(round(vec2(cos(turn), sin(turn)) * far))) - h;
    shut += clamp(up * fine / far, 0.0, 1.4);
    mean += up;
  }
  relief = vec4(slope, 1.0 - min(shut / 24.0 * 1.5, 0.85), mean / 24.0);
}`;

/** For a wet country: how far any water is, and how far the rivers, then land above zero, and the faces of cliffs. */
export const SHORES = /* glsl */ `
${HEAD}
layout(location = 0) out vec4 shores;
uniform sampler2D ground, water;
uniform float grounds;
void main() {
  vec4 g = texture(ground, within(ground, grounds, here()));
  shores = vec4(texelFetch(water, ivec2(gl_FragCoord.xy), 0).rg, g.g, g.a);
}`;

/** Four heights side by side in each point, so that reading them back is quick. */
export const PACKED = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 four;
uniform sampler2D tall;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  int n = textureSize(tall, 0).x;
  vec4 h;
  for (int i = 0; i < 4; i++) h[i] = texelFetch(tall, ivec2(min(p.x * 4 + i, n - 1), p.y), 0).r;
  four = h;
}`;
