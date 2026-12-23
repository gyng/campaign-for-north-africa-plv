// A finger in the lunch: the pasta gives way and springs back, and the wine goes round in its glass.
import * as THREE from "three";

/** Presses that show at the same time. */
const PRESSES = 4;
/** The spring of cooked pasta: how stiff, how fast it comes to rest, and how deep a press goes. */
const [STIFF, REST, DEEP] = [70, 5.5, 0.85];
/** What a stir adds to the swirl, the most there is, and what part is left after a second. */
const [STIR, WILD, LEFT] = [0.7, 1.5, 0.55];
/** Radians a second at a swirl of 1. */
const TURNS = 8;

/** Where, and how deep now. */
const dents = Array.from({ length: PRESSES }, () => new THREE.Vector3(0, 0, 0));
const speeds = new Float32Array(PRESSES);
/** How long since each was held down. */
const held = new Float32Array(PRESSES);
let next = 0;
/** The swirl, and how far round it is. */
const swirl = new THREE.Vector2();

export function press(x: number, z: number) {
  dents[next].set(x, z, 0);
  speeds[next] = 0;
  held[next] = 0.14;
  next = (next + 1) % PRESSES;
}
export function stir() {
  swirl.x = Math.min(swirl.x + STIR, WILD);
}
export function play(dt: number) {
  // Small steps, or a slow frame would throw the pasta off the plate.
  const steps = Math.max(1, Math.ceil(dt / 0.012));
  const h = Math.min(dt, 0.1) / steps;
  for (let i = 0; i < PRESSES; i++)
    for (let k = 0; k < steps; k++) {
      held[i] = Math.max(0, held[i] - h);
      const to = held[i] > 0 ? DEEP : 0;
      const pull = held[i] > 0 ? STIFF * 5 : STIFF;
      speeds[i] += ((to - dents[i].z) * pull - speeds[i] * (held[i] > 0 ? 26 : REST)) * h;
      dents[i].z += speeds[i] * h;
    }
  swirl.x *= LEFT ** dt;
  if (swirl.x < 0.004) swirl.x = 0;
  swirl.y = (swirl.y + swirl.x * TURNS * dt) % (Math.PI * 2);
}

/** Food that gives way. It lies on `floor`. */
export function soft(m: THREE.Material, floor: number) {
  m.onBeforeCompile = (s) => {
    s.uniforms.dents = { value: dents };
    s.uniforms.floor_ = { value: floor };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 dents[${PRESSES}];
        uniform float floor_;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        for (int i = 0; i < ${PRESSES}; i++) {
          vec2 off = position.xz - dents[i].xy;
          float deep = dents[i].z * exp(-dot(off, off) / 0.8);
          objectNormal.xz -= off * 1.6 * deep * max(position.y - floor_, 0.0) * max(objectNormal.y, 0.0);
        }
        objectNormal = normalize(objectNormal);`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        for (int i = 0; i < ${PRESSES}; i++) {
          vec2 off = position.xz - dents[i].xy;
          float far = dot(off, off);
          float high = max(transformed.y - floor_, 0.0);
          // Down under the finger, and out and up around it.
          transformed.y -= high * 0.8 * dents[i].z * exp(-far / 0.8);
          transformed.y += high * 0.28 * dents[i].z * exp(-(far - 2.0) * (far - 2.0) / 1.6);
          transformed.xz += off * 0.42 * dents[i].z * exp(-far / 1.1);
        }`,
      );
  };
}

/** Wine that goes round: low in the middle, high at the glass, with the light drawn out in a spiral. */
export function liquid(m: THREE.Material, level: number) {
  m.onBeforeCompile = (s) => {
    s.uniforms.swirl = { value: swirl };
    s.uniforms.level = { value: level };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec2 swirl;
        uniform float level;
        varying vec3 sip;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        float skin = smoothstep(level - 0.15, level - 0.01, position.y);
        float ring = length(position.xz);
        float tide = sin(atan(position.z, position.x) - swirl.y);
        objectNormal.xz -= position.xz * 1.1 * swirl.x * skin * max(objectNormal.y, 0.0);
        objectNormal = normalize(objectNormal);`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        sip = vec3(position.xz, skin);
        transformed.y += skin * swirl.x * (0.5 * ring * ring - 0.3 + 0.13 * ring * tide);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec2 swirl;
        varying vec3 sip;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float reach = length(sip.xy);
        float arm = sin(2.0 * atan(sip.y, sip.x) + reach * 6.0 - 2.0 * swirl.y);
        diffuseColor.rgb += vec3(0.34, 0.03, 0.06) * smoothstep(0.35, 1.0, arm) * smoothstep(0.05, 0.4, reach)
          * min(swirl.x, 1.0) * smoothstep(0.8, 1.0, sip.z);`,
      );
  };
}
