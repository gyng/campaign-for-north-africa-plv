// Noise for the shaders that work out the land once, when the map is made.
export const NOISE = /* glsl */ `
uvec2 mixed(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  return v ^ (v >> 16u);
}
vec2 hash(ivec2 p) { return vec2(mixed(uvec2(p + 32768))) / 4294967295.0; }
/** About -0.7 to 0.7. */
float noise(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec4 d;
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1);
    float a = hash(i + o).x * 6.2831853;
    d[k] = dot(vec2(cos(a), sin(a)), f - vec2(o));
  }
  return mix(mix(d.x, d.y, u.x), mix(d.z, d.w, u.x), u.y);
}
const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p, int n) {
  float sum = 0.0, size = 1.0;
  for (int i = 0; i < n; i++) { sum += noise(p) * size; p = TURN * p * 2.03 + 17.1; size *= 0.5; }
  return sum;
}
/** Sharp crests and round valleys, 0 to 1. Each finer layer keeps to the crests of the last. */
float ridges(vec2 p, int n) {
  float sum = 0.0, size = 0.55, keep = 1.0, all = 0.0;
  for (int i = 0; i < n; i++) {
    float r = 1.0 - min(abs(noise(p)) * 2.1, 1.0);
    r *= r;
    sum += r * size * keep; all += size;
    keep = clamp(r * 1.4, 0.0, 1.0);
    p = TURN * p * 2.07 + 31.7; size *= 0.5;
  }
  return sum / all;
}
`;
