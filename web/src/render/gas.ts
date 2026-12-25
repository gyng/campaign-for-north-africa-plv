// Burning gas, worked out on the graphics card a little further every frame, after the flames of our game Afterpost. It is
// a strip with a few jets side by side, and every fire on the map shows one of them. Nothing is played back.
// Each round carries the gas along, lights the fuel, lifts what is hot, keeps the small eddies, and then evens out the
// pressure, so that what flows into a place also flows out of it.
import * as THREE from "three";

export const JETS = 8;
const [WIDE, HIGH] = [64 * JETS, 128];
/** Rounds in a second, and how often each of them evens out the pressure. */
const [RATE, SETTLE] = [60, 10];

const COMMON = `precision highp float; varying vec2 at; uniform sampler2D gas, press, spill; uniform float time;
const vec2 px = vec2(${(1 / WIDE).toFixed(8)}, ${(1 / HIGH).toFixed(8)});
vec4 g(vec2 o) { return texture2D(gas, at + o * px); }
float p(vec2 o) { return texture2D(press, at + o * px).r; }
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float curl(vec2 o) {
  return 0.5 * (g(o + vec2(1, 0)).y - g(o - vec2(1, 0)).y - g(o + vec2(0, 1)).x + g(o - vec2(0, 1)).x);
}
`;
const FLOW = `void main() {
  vec4 c = texture2D(gas, at - g(vec2(0.0)).xy * px);
  float y = at.y * ${HIGH.toFixed(1)}, x = at.x * ${WIDE.toFixed(1)}, jet = floor(x / 64.0), across = x - jet * 64.0;
  c.x *= 0.96; c.y *= 0.985;
  // Oil and gas come out of the ground under pressure: a narrow jet, which spits.
  float spit = 0.86 + 0.16 * sin(time * (5.0 + 3.0 * hash(jet)) + jet * 1.9) + 0.14 * sin(time * 13.0 + jet * 4.1);
  float mid = 32.0 + 1.6 * sin(time * 2.3 + jet * 2.7);
  float fuel = exp(-pow((across - mid) / 4.6, 2.0)) * exp(-pow((y - 7.0) / 4.0, 2.0));
  float hot = max(c.z, 1.3 * fuel * spit);
  c.y = mix(c.y, 3.3 * spit, 0.55 * fuel) + 0.15 * hot;
  vec2 dir = vec2(abs(curl(vec2(1, 0))) - abs(curl(vec2(-1, 0))), abs(curl(vec2(0, 1))) - abs(curl(vec2(0, -1))));
  float w = curl(vec2(0.0));
  dir /= length(dir) + 1e-4;
  c.xy += 0.4 * vec2(dir.y, -dir.x) * w;
  float ragged = sin(x * 0.37 + time * 9.0) * sin(y * 0.23 - time * 7.0) + sin(x * 0.17 - time * 5.0 + y * 0.19);
  c.x += 0.11 * ragged * step(0.06, hot);
  // The hottest gas shines away most of its heat, and the thin top mixes with cold air.
  float cool = 0.013 + 0.04 * clamp((y - 58.0) / 60.0, 0.0, 1.0);
  hot = max(0.0, hot - cool * (0.45 + 0.75 * hot * hot));
  float side = smoothstep(0.0, 6.0, min(across, 64.0 - across));
  c.xy *= side * smoothstep(0.0, 2.0, y);
  hot *= side * smoothstep(0.0, 8.0, ${HIGH.toFixed(1)} - y);
  gl_FragColor = vec4(clamp(c.xy, -9.0, 9.0), hot, 1.0);
}`;
/** How much flows out of a place. Hot gas swells. */
const SPILL = `void main() {
  float d = 0.5 * (g(vec2(1, 0)).x - g(vec2(-1, 0)).x + g(vec2(0, 1)).y - g(vec2(0, -1)).y);
  gl_FragColor = vec4(d - 0.075 * clamp(g(vec2(0.0)).z - 0.3, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;
const EVEN = `void main() {
  float up = at.y + px.y > 1.0 ? 0.0 : p(vec2(0, 1));
  gl_FragColor = vec4(0.25 * (p(vec2(1, 0)) + p(vec2(-1, 0)) + up + p(vec2(0, -1)) - texture2D(spill, at).r), 0.0, 0.0, 1.0);
}`;
const PUSH = `void main() {
  vec4 c = g(vec2(0.0));
  c.xy -= 0.5 * vec2(p(vec2(1, 0)) - p(vec2(-1, 0)), p(vec2(0, 1)) - p(vec2(0, -1)));
  vec4 near = 0.25 * (g(vec2(1, 0)) + g(vec2(-1, 0)) + g(vec2(0, 1)) + g(vec2(0, -1)));
  c.xy = mix(c.xy, near.xy, 0.08);
  c.z = mix(c.z, near.z, 0.02);
  gl_FragColor = c;
}`;

export class Gas {
  /** Its heat is in blue. */
  readonly live = { value: null as THREE.Texture | null };
  private sheets: THREE.WebGLRenderTarget[] = [];
  private shared = {
    gas: { value: null as THREE.Texture | null },
    press: { value: null as THREE.Texture | null },
    spill: { value: null as THREE.Texture | null },
    time: { value: 0 },
  };
  private passes: THREE.ShaderMaterial[] = [];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private scene = new THREE.Scene();
  private lens = new THREE.Camera();
  private owed = 0;
  /** It comes alight over its first frames. */
  private warming = 80;

  private begin() {
    this.sheets = Array.from({ length: 5 }, () => {
      const t = new THREE.WebGLRenderTarget(WIDE, HIGH, { type: THREE.HalfFloatType, depthBuffer: false });
      t.texture.wrapS = THREE.RepeatWrapping;
      return t;
    });
    this.passes = [FLOW, SPILL, EVEN, PUSH].map(
      (code) =>
        new THREE.ShaderMaterial({
          uniforms: this.shared,
          vertexShader:
            "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
          fragmentShader: COMMON + code,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
          blending: THREE.NoBlending,
        }),
    );
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.shared.gas.value = this.sheets[0].texture;
    this.shared.press.value = this.sheets[2].texture;
    this.shared.spill.value = this.sheets[4].texture;
  }
  private run(renderer: THREE.WebGLRenderer, pass: number, to: THREE.WebGLRenderTarget) {
    this.quad.material = this.passes[pass];
    renderer.setRenderTarget(to);
    renderer.render(this.scene, this.lens);
  }
  private swap(a: number, what: "gas" | "press") {
    const { sheets } = this;
    [sheets[a], sheets[a + 1]] = [sheets[a + 1], sheets[a]];
    this.shared[what].value = sheets[a].texture;
  }
  update(renderer: THREE.WebGLRenderer, dt: number) {
    this.owed = Math.min(this.owed + dt * RATE, 2);
    const extra = Math.min(this.warming, 5);
    let rounds = extra + Math.floor(this.owed);
    if (!rounds) return;
    if (!this.sheets.length) this.begin();
    this.warming -= extra;
    this.owed %= 1;
    const back = renderer.getRenderTarget();
    const { shadowMap } = renderer;
    const shadows = shadowMap.autoUpdate;
    shadowMap.autoUpdate = false;
    for (; rounds > 0; rounds--) {
      this.shared.time.value = (this.shared.time.value + 1 / RATE) % 600;
      this.run(renderer, 0, this.sheets[1]);
      this.swap(0, "gas");
      this.run(renderer, 1, this.sheets[4]);
      for (let i = 0; i < SETTLE; i++) {
        this.run(renderer, 2, this.sheets[3]);
        this.swap(2, "press");
      }
      this.run(renderer, 3, this.sheets[1]);
      this.swap(0, "gas");
    }
    shadowMap.autoUpdate = shadows;
    renderer.setRenderTarget(back);
    this.live.value = this.sheets[0].texture;
  }
}
