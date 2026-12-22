// A flag over every town, of whoever holds it. When a town falls the old flag comes down and the new one goes up.
import * as THREE from "three";
import type { Session } from "../sim/session.ts";
import type { Ground } from "./ground.ts";

const FILES = ["axis", "commonwealth"] as const;
/** Pole and cloth, in hexes, for a camera this far away or nearer. Further off they grow, or nobody would see them. */
const [POLE, LONG, DEEP, PLAIN] = [0.62, 0.42, 0.25, 22];
/** Hoists in a second. */
const HOIST = 0.8;

const VERTEX = /* glsl */ `
uniform float time;
varying vec2 cloth; varying float fold;
void main() {
  cloth = uv;
  // The cloth hangs from the pole, so it moves most at the far end.
  vec4 at = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float free = uv.x, beat = time * 5.2 + at.x * 1.7;
  float wave = sin(uv.x * 7.5 - beat) + 0.4 * sin(uv.x * 13.0 + uv.y * 3.0 - beat * 1.6);
  vec3 p = position;
  p.z += wave * free * 0.11;
  p.y -= free * free * 0.13 + 0.03 * free * sin(beat * 0.7);
  p.x *= 0.95;
  fold = (cos(uv.x * 7.5 - beat) * 7.5 + 5.2 * cos(uv.x * 13.0 + uv.y * 3.0 - beat * 1.6)) * free * 0.11;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D map; uniform vec3 light;
varying vec2 cloth; varying float fold;
void main() {
  vec3 dye = texture2D(map, cloth).rgb;
  float weave = 0.97 + 0.03 * sin(cloth.x * 260.0) * sin(cloth.y * 160.0);
  gl_FragColor = vec4(dye * light * weave * clamp(0.86 - fold * 0.42, 0.45, 1.25), 1.0);
  #include <colorspace_fragment>
}`;

export class Flags {
  readonly group = new THREE.Group();
  private cloths: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[];
  private poles: THREE.InstancedMesh;
  /** Whose flag is up at each town, and how far, 0 to 1. */
  private up: { side: number; high: number }[] = [];
  private session: Session;
  private ground: Ground;
  private o = new THREE.Object3D();
  private light = new THREE.Color();

  constructor(session: Session, ground: Ground) {
    [this.session, this.ground] = [session, ground];
    const most = session.catalog.towns.length;
    const sheet = new THREE.PlaneGeometry(LONG, DEEP, 14, 4).translate(LONG / 2, -DEEP / 2, 0);
    const loader = new THREE.TextureLoader();
    this.cloths = FILES.map((name) => {
      const map = loader.load(`./flags/${name}.webp`);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      const { time } = ground.uniforms;
      const look = new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: THREE.DoubleSide,
        uniforms: { map: { value: map }, time, light: { value: this.light } },
      });
      return new THREE.InstancedMesh(sheet, look, most);
    });
    const pole = new THREE.CylinderGeometry(0.008, 0.012, POLE, 6).translate(0, POLE / 2, 0);
    this.poles = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ color: "#6b5137" }), most);
    this.poles.castShadow = true;
    for (const mesh of [...this.cloths, this.poles]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }
  /** `sun` and `fill` are the light of the hour. */
  update(dt: number, far: number, sun: THREE.Color, power: number, fill: THREE.Color) {
    const { o, up } = this;
    this.light.copy(fill).multiplyScalar(0.35);
    const k = power * 0.24;
    this.light.r += sun.r * k;
    this.light.g += sun.g * k;
    this.light.b += sun.b * k;
    const count = [0, 0];
    const size = Math.max(1, far / PLAIN) ** 0.85;
    this.session.towns.forEach((t, i) => {
      const flag = (up[i] ??= { side: t.side, high: 1 });
      if (flag.side !== t.side) {
        flag.high -= dt * HOIST;
        if (flag.high <= 0) [flag.side, flag.high] = [t.side, 0];
      } else flag.high = Math.min(1, flag.high + dt * HOIST);
      const grown = size * (this.session.catalog.towns[i].size > 1 ? 1.15 : 0.85);
      o.position.set(t.x - 0.3, this.ground.height(t.x - 0.3, t.z - 0.12), t.z - 0.12);
      o.rotation.set(0, -0.12, 0);
      o.scale.setScalar(grown);
      o.updateMatrix();
      this.poles.setMatrixAt(i, o.matrix);
      if (flag.side > 1 || flag.side < 0) return;
      // It runs up fast, goes a little too far, and settles.
      const left = flag.high - 1;
      const high = flag.side === t.side ? 1 + 2.7 * left ** 3 + 1.7 * left ** 2 : flag.high;
      o.position.y += grown * (DEEP + (POLE - DEEP) * high);
      o.updateMatrix();
      this.cloths[flag.side].setMatrixAt(count[flag.side]++, o.matrix);
    });
    this.poles.count = this.session.towns.length;
    this.poles.instanceMatrix.needsUpdate = true;
    this.cloths.forEach((mesh, side) => {
      mesh.count = count[side];
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}
