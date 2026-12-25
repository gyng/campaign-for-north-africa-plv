// A flag over every town, of whoever holds it. When a town falls the old flag comes down and the new one goes up.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Session } from "../sim/session.ts";
import { ALONG, BUNTING, DOWN, KINDS, LONG as METRES, buntings } from "./bunting.ts";
import type { Ground } from "./ground.ts";
import { calm } from "./spring.ts";

/** Pole and cloth, in hexes, for a camera this far away or nearer. Further off they grow, or nobody would see them. */
const [POLE, LONG, DEEP, PLAIN] = [0.62, 0.42, 0.25, 22];
/** Hoists in a second. */
const HOIST = 0.8;

const VERTEX = /* glsl */ `
// Each cloth is two rows: where its points are, and which way they face.
#include <fog_pars_vertex>
uniform sampler2D cloths; uniform vec3 sun;
varying vec2 on; varying vec4 lean; varying vec3 toEye, toSun;
void main() {
  on = vec2(uv.x, 1.0 - uv.y);
  // A town keeps its cloth, and its neighbour has another.
  vec3 pole = instanceMatrix[3].xyz;
  int which = int(mod(floor(pole.x * 3.0) + floor(pole.z * 5.0), ${KINDS}.0));
  vec3 at = texelFetch(cloths, ivec2(gl_VertexID, which * 2), 0).xyz;
  vec4 face = texelFetch(cloths, ivec2(gl_VertexID, which * 2 + 1), 0);
  vec3 p = vec3(at.x, -at.y, at.z) * ${(LONG / METRES).toFixed(5)};
  vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
  mat3 turn = mat3(instanceMatrix);
  lean = vec4(normalize(turn * vec3(face.x, -face.y, face.z)), face.w);
  toEye = cameraPosition - world.xyz;
  toSun = sun;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAGMENT = /* glsl */ `
#include <fog_pars_fragment>
uniform sampler2D map; uniform vec3 sunlight, skylight;
varying vec2 on; varying vec4 lean; varying vec3 toEye, toSun;
${BUNTING}
void main() {
  vec3 dye = texture2D(map, vec2(on.x, 1.0 - on.y)).rgb;
  vec3 eye = normalize(toEye);
  float up = lean.y * (dot(lean.xyz, eye) < 0.0 ? -1.0 : 1.0);
  vec3 colour = bunting(dye, on, lean, eye, toSun, sunlight, skylight * (0.75 + 0.25 * up), 0.0);
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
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
  private light = { sun: new THREE.Color(), sky: new THREE.Color(), from: new THREE.Vector3() };
  private shapes = new THREE.DataTexture(
    new Float32Array(ALONG * DOWN * KINDS * 8),
    ALONG * DOWN,
    KINDS * 2,
    THREE.RGBAFormat,
    THREE.FloatType,
  );

  constructor(session: Session, ground: Ground) {
    [this.session, this.ground] = [session, ground];
    const most = session.catalog.towns.length;
    const sheet = new THREE.PlaneGeometry(1, 1, ALONG - 1, DOWN - 1);
    this.cloths = [0, 1].map(() => {
      const look = new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: THREE.DoubleSide,
        fog: true,
        uniforms: {
          ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
          map: { value: null },
          cloths: { value: this.shapes },
          sun: { value: this.light.from },
          sunlight: { value: this.light.sun },
          skylight: { value: this.light.sky },
        },
      });
      return new THREE.InstancedMesh(sheet, look, most);
    });
    // White paint, and a gilt ball on top.
    const [white, gilt] = [new THREE.Color("#d8d3c4"), new THREE.Color("#c08a2e")];
    const painted = (shape: THREE.BufferGeometry, { r, g, b }: THREE.Color) => {
      const { count } = shape.getAttribute("position");
      const dye = Float32Array.from({ length: count * 3 }, (_, i) => [r, g, b][i % 3]);
      return shape.setAttribute("color", new THREE.BufferAttribute(dye, 3));
    };
    const pole = mergeGeometries([
      painted(new THREE.CylinderGeometry(0.008, 0.012, POLE, 7).translate(0, POLE / 2, 0), white),
      painted(new THREE.SphereGeometry(0.021, 10, 7).translate(0, POLE + 0.016, 0), gilt),
    ]);
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
    this.poles = new THREE.InstancedMesh(pole, paint, most);
    this.poles.castShadow = true;
    for (const mesh of [...this.cloths, this.poles]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }
  /** Which flags fly, which the date decides. The page's small flags change with them. */
  private flown = ["", ""];
  private hoist() {
    this.session.flags.forEach((name, side) => {
      if (this.flown[side] === name) return;
      this.flown[side] = name;
      const file = `./flags/${name}.webp`;
      const map = new THREE.TextureLoader().load(file);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      const { uniforms } = this.cloths[side].material;
      uniforms.map.value?.dispose();
      uniforms.map.value = map;
      const url = new URL(file, document.baseURI);
      document.documentElement.style.setProperty(`--flag${side}`, `url("${url}")`);
    });
  }
  /** The light of the hour: the way to the sun, its colour and power, and the sky. */
  update(dt: number, far: number, from: THREE.Vector3, sun: THREE.Color, power: number, sky: THREE.Color) {
    const { o, up, light } = this;
    this.hoist();
    light.from.copy(from);
    light.sun.copy(sun).multiplyScalar(power * 0.36);
    light.sky.copy(sky).multiplyScalar(0.5);
    const shapes = this.shapes.image.data as Float32Array;
    buntings(calm.matches).forEach(({ at, face }, k) => {
      const row = k * 2 * ALONG * DOWN * 4;
      for (let i = 0, a = 0; a < at.length; i += 4, a += 3) {
        shapes[row + i] = at[a];
        shapes[row + i + 1] = at[a + 1];
        shapes[row + i + 2] = at[a + 2];
      }
      shapes.set(face, row + ALONG * DOWN * 4);
    });
    this.shapes.needsUpdate = true;
    const count = [0, 0];
    const size = Math.max(1, far / PLAIN) ** 0.85;
    this.session.towns.forEach((t, i) => {
      const flag = (up[i] ??= { side: t.side, high: 1 });
      if (flag.side !== t.side) {
        flag.high -= dt * HOIST;
        if (flag.high <= 0) [flag.side, flag.high] = [t.side, 0];
      } else flag.high = Math.min(1, flag.high + dt * HOIST);
      const bare = this.session.vacant(i);
      const grown = bare ? 0 : size * (this.session.catalog.towns[i].size > 1 ? 1.15 : 0.85);
      o.position.set(t.x - 0.3, this.ground.height(t.x - 0.3, t.z - 0.12), t.z - 0.12);
      o.rotation.set(0, -0.12, 0);
      o.scale.setScalar(grown);
      o.updateMatrix();
      this.poles.setMatrixAt(i, o.matrix);
      if (bare || flag.side > 1 || flag.side < 0) return;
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
