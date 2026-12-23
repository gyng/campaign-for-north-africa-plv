// Many copies of the models. Refilled every frame: `clear`, `add` or `put`, then `done`.
import * as THREE from "three";
import { CAMO } from "../data/look.ts";
import { MODELS, type ModelName } from "./models.ts";

type Set_ = { mesh: THREE.InstancedMesh; state: THREE.InstancedBufferAttribute | null; used: number };

/** One in the desert, where paint is sand coloured and patterned. Green countries set it to zero. */
export const DRY = { value: 1 };

/** Paint for vehicles: a pattern in the vehicle's own metres, dust on the low parts, and soot on a wreck. */
function coated() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const uniforms = {
    slate: { value: new THREE.Color(CAMO.slate) },
    silver: { value: new THREE.Color(CAMO.silver) },
    green: { value: new THREE.Color(CAMO.green) },
    sand: { value: new THREE.Color(CAMO.sand) },
    earth: { value: new THREE.Color(CAMO.earth) },
    stripe: { value: new THREE.Color(CAMO.stripe) },
    dry: DRY,
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec2 paint; attribute float state;
        varying vec3 own; varying vec3 hue; varying float pattern; varying float soot;`,
      )
      .replace(
        "#include <color_vertex>",
        "vColor = vec4(color, 1.0); hue = instanceColor.rgb; pattern = paint.x; own = position; soot = max(-state, 0.0);",
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = position; transformed.x -= paint.y * max(state, 0.0);",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 slate, silver, green, sand, earth, stripe; uniform float dry;
        varying vec3 own; varying vec3 hue; varying float pattern; varying float soot;
        float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973) + 0.17); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float blot(vec3 p) {
          vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `vec3 coat = hue;
        if (pattern > 4.5) {
          // Japanese: soft patches of brown and green, and a yellow line that winds across them.
          vec3 at = own * vec3(0.8, 1.3, 0.9);
          coat = mix(hue, earth, 0.75 * smoothstep(0.5, 0.56, blot(at + 3.0)));
          coat = mix(coat, green, 0.8 * smoothstep(0.52, 0.58, blot(at + 11.0)));
          float wind = abs(own.x - 0.2 + 0.45 * sin(own.y * 2.6 + own.z * 2.2));
          float level = abs(own.y - 1.15 + 0.18 * sin(own.x * 2.1 + own.z));
          coat = mix(coat, stripe, 0.75 * (1.0 - smoothstep(0.045, 0.075, min(wind, level))));
        } else if (pattern > 3.5) {
          if (dry > 0.5)
          // Sand brushed thinly over grey.
          coat = mix(hue, sand, 0.6 * smoothstep(0.46, 0.66, blot(own * vec3(1.1, 2.2, 1.6))));
        } else if (pattern > 2.5) {
          coat = mix(hue, green, 0.8 * smoothstep(0.5, 0.58, blot(own * vec3(1.5, 2.4, 1.8) + 5.0)));
        } else if (pattern > 1.5 && dry > 0.5) {
          // Caunter: straight-edged bands that run down the side.
          float band = fract((own.x * 0.8 + own.y * 0.95 + abs(own.z) * 0.35 + 1.1) / 4.4);
          coat = band < 0.2 ? mix(hue, silver, 0.85) : band < 0.45 ? mix(hue, slate, 0.8) : hue;
        }
        diffuseColor.rgb *= vColor.rgb * mix(vec3(1.0), coat, step(0.5, pattern));
        float low = (1.0 - smoothstep(0.1, 1.3, own.y)) * step(0.01, own.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, sand, low * (0.12 + 0.18 * dry));
        float burnt = soot * smoothstep(0.1, 0.45, blot(own * 1.7) + soot * 0.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.019, 0.017), burnt * 0.94);`,
      );
  };
  return m;
}

export class Crowd {
  readonly group = new THREE.Group();
  private sets = new Map<ModelName, Set_>();
  private at = new THREE.Object3D();
  private tint = new THREE.Color();
  private most: number;

  constructor(most: number, names: ModelName[]) {
    this.most = most;
    const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
    const paint = coated();
    for (const name of names) {
      const painted = !!MODELS[name].getAttribute("paint");
      // The buffers of one crowd are its own, so the shape is not shared with another.
      const g = painted ? MODELS[name].clone() : MODELS[name];
      const mesh = new THREE.InstancedMesh(g, painted ? paint : plain, most);
      let state: THREE.InstancedBufferAttribute | null = null;
      if (painted) {
        state = new THREE.InstancedBufferAttribute(new Float32Array(most), 1);
        state.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute("state", state);
      }
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.setColorAt(0, this.tint);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.visible = false;
      this.sets.set(name, { mesh, state, used: 0 });
      this.group.add(mesh);
    }
  }
  clear() {
    for (const s of this.sets.values()) s.used = 0;
  }
  add(
    name: ModelName,
    x: number,
    y: number,
    z: number,
    turn: number,
    scale: number,
    colour: string | THREE.Color,
  ) {
    this.at.position.set(x, y, z);
    this.at.rotation.set(0, turn, 0);
    this.at.scale.setScalar(scale);
    this.at.updateMatrix();
    this.put(name, this.at.matrix, colour);
  }
  /** `state` is how far the barrel is back, in metres, or below zero how burnt it is. */
  put(name: ModelName, matrix: THREE.Matrix4, colour: string | THREE.Color, state = 0) {
    const s = this.sets.get(name);
    if (!s || s.used >= this.most) return;
    s.mesh.setMatrixAt(s.used, matrix);
    s.mesh.setColorAt(s.used, this.tint.set(colour));
    s.state?.setX(s.used, state);
    s.used++;
  }
  done() {
    for (const { mesh, state, used } of this.sets.values()) {
      mesh.count = used;
      mesh.visible = used > 0;
      if (!used) continue;
      for (const a of [mesh.instanceMatrix, mesh.instanceColor, state]) {
        if (!a) continue;
        a.clearUpdateRanges();
        a.addUpdateRange(0, used * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }
  /** Triangles drawn now, for a look at the cost. */
  get triangles() {
    let sum = 0;
    for (const { mesh, used } of this.sets.values())
      sum += (used * mesh.geometry.getAttribute("position").count) / 3;
    return sum;
  }
}
