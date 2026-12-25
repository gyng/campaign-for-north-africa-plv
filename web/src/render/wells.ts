// The oil wells of Kuwait that Iraqi engineers blew up in February 1991, and the wall of sand along the border. More than
// 600 wells burned, and the last was put out in November. A fire here stands for about twenty. The page does nothing for them
// in a frame but give the time: each puff finds its own place in the shader.
import * as THREE from "three";
import type { Session } from "../sim/session.ts";
import type { Ground } from "./ground.ts";
import { dice } from "./noise.ts";

/** Fires by the oil field that they stand in: how many, and how far out in hexes. */
const FIELDS: Partial<Record<string, Record<string, [count: number, wide: number]>>> = {
  gulf: { burgan: [17, 1.9], gudair: [4, 1.0], manaqish: [3, 0.7], rawdatayn: [6, 1.3], wafra: [3, 0.9] },
};
/** Puffs of smoke and tongues of flame at each. */
const [PUFFS, FLAMES] = [12, 3];
/** Most were lit from the 22nd to the 24th. This share burns when the war begins, and all of them after a day and a half. */
const [LIT, ALL] = [0.6, 1.5];
/** The wall of sand: half its foot, how high, and how long a piece of it is, in hexes. */
const [FOOT, HIGH, PIECE] = [0.055, 0.03, 0.16];
/** Roads and tracks go through it. */
const GAP = 0.09;

export class Wells {
  readonly group = new THREE.Group();
  private count = 0;
  private uniforms = {
    time: { value: 0 },
    zoom: { value: 1 },
    light: { value: new THREE.Color(1, 1, 1) },
    night: { value: 0 },
  };
  private shape = new THREE.BufferGeometry();

  constructor(session: Session, ground: Ground) {
    const { catalog } = session;
    const fields = FIELDS[session.theatre.key];
    if (!fields) return;
    const roll = dice(1991);
    const fires: [x: number, y: number, z: number][] = [];
    // The first of each field before the second of any, so that all of them burn from the start.
    const spots = Object.entries(fields).flatMap(([key, [count, wide]]) => {
      const home = session.towns[catalog.towns.findIndex((t) => t.key === key)];
      if (!home) return [];
      const kept: [number, number][] = [];
      for (let k = 0; k < 200 && kept.length < count; k++) {
        const [a, r] = [roll() * Math.PI * 2, 0.35 + Math.sqrt(roll()) * wide];
        const [x, z] = [home.x + Math.cos(a) * r, home.z + Math.sin(a) * r * 1.2];
        const free = ground.height(x, z) > 0.014 && ground.land.wayOff(x, z) > 0.1;
        if (free && kept.every(([u, v]) => Math.hypot(u - x, v - z) > 0.42)) kept.push([x, z]);
      }
      return kept.map((at, i) => ({ at, i: i / count }));
    });
    for (const { at } of spots.toSorted((a, b) => a.i - b.i))
      fires.push([at[0], ground.height(...at), at[1]]);
    this.count = fires.length;
    this.group.add(this.smoke(fires), this.berm(session, ground));
  }

  private smoke(fires: [number, number, number][]) {
    const each = PUFFS + FLAMES;
    const at = new Float32Array(fires.length * each * 3);
    const own = new Float32Array(fires.length * each * 3);
    fires.forEach((p, f) => {
      for (let k = 0; k < each; k++) {
        const i = (f * each + k) * 3;
        at.set(p, i);
        // Its place in the plume or in the flame, which of the two it is, and a number of its own.
        const flame = k < FLAMES;
        own.set([flame ? k / FLAMES : (k - FLAMES) / PUFFS, flame ? 1 : 0, (f * 7.31 + k * 3.17) % 10], i);
      }
    });
    this.shape.setAttribute("position", new THREE.BufferAttribute(at, 3));
    this.shape.setAttribute("own", new THREE.BufferAttribute(own, 3));
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 own; uniform float time, zoom; varying float age, flame, odd;
        void main() {
          odd = own.z; flame = own.y;
          age = fract(own.x + time * (flame > 0.5 ? 0.9 : 0.035) + odd * 0.013);
          vec3 p = position;
          float size;
          if (flame > 0.5) { p.y += 0.02 + age * 0.15; size = 0.13 * (1.0 - age * 0.6); }
          else {
            // Up at first, and then away to the south-east under the lid of cold air.
            float up = 1.0 - exp(-age * 4.5);
            p.y += 0.1 + up * 0.62;
            p.x += age * age * 2.7 + age * 0.35 + sin(odd * 5.0 + age * 6.0) * 0.07 * age;
            p.z += age * age * 1.5 + age * 0.16 + cos(odd * 3.0 + age * 5.0) * 0.07 * age;
            size = 0.2 + age * 0.95;
          }
          vec4 q = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(size * zoom / -q.z, 1.5, 260.0);
          gl_Position = projectionMatrix * q;
        }`,
      fragmentShader: `uniform vec3 light; uniform float night; varying float age, flame, odd;
        void main() {
          vec2 at = gl_PointCoord - 0.5;
          float d = length(at) * 2.0;
          float a; vec3 c;
          if (flame > 0.5) {
            a = smoothstep(1.0, 0.0, d) * (1.0 - age);
            c = mix(vec3(1.0, 0.72, 0.28), vec3(0.95, 0.25, 0.06), clamp(d + age, 0.0, 1.0));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
            gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.35);
            return;
          }
          float lump = sin(at.x * 11.0 + odd * 4.0) * sin(at.y * 9.0 + odd * 2.3);
          a = smoothstep(1.0, 0.15, d + lump * 0.16) * smoothstep(0.0, 0.05, age) * pow(1.0 - age, 1.25) * 0.72;
          if (a < 0.01) discard;
          c = mix(vec3(0.028, 0.026, 0.024), vec3(0.13, 0.125, 0.12), age) * light * (1.0 + dot(at, vec2(-0.6, -0.7)));
          // Lit from below by its own fire, which showed most at night.
          c += vec3(0.5, 0.15, 0.03) * smoothstep(0.16, 0.0, age) * (0.35 + night);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a);
        }`,
    });
    const points = new THREE.Points(this.shape, material);
    points.frustumCulled = false;
    points.renderOrder = 4;
    return points;
  }

  /** The wall that the Saudis and the Iraqis had pushed up along the whole of the border, twice as high as a man. */
  private berm(session: Session, ground: Ground) {
    const at: number[] = [];
    const { width, depth } = ground;
    for (const { kind, points } of session.catalog.borders) {
      if (kind !== "frontier") continue;
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = [points[i - 1], points[i]];
        const long = Math.hypot(bx - ax, bz - az);
        const n = Math.ceil(long / PIECE);
        if (!n) continue;
        const [nx, nz] = [(-(bz - az) / long) * FOOT, ((bx - ax) / long) * FOOT];
        for (let k = 0; k < n; k++) {
          const [x, z, u, v] = [k / n, k / n, (k + 1) / n, (k + 1) / n].map((t, j) =>
            j % 2 ? az + (bz - az) * t : ax + (bx - ax) * t,
          );
          // Not along the border with Iran, and not beyond the map.
          if (x < 0 || z < 0 || u > width || v > depth || (x > width * 0.8 && z < depth * 0.4)) continue;
          const [low, next] = [ground.height(x, z), ground.height(u, v)];
          if (low < 0.013 || next < 0.013 || ground.land.wayOff((x + u) / 2, (z + v) / 2) < GAP) continue;
          const [p, q] = [
            [x, low + HIGH, z],
            [u, next + HIGH, v],
          ];
          for (const s of [1, -1]) {
            const a = [x + nx * s, ground.height(x + nx * s, z + nz * s) - 0.004, z + nz * s];
            const b = [u + nx * s, ground.height(u + nx * s, v + nz * s) - 0.004, v + nz * s];
            if (s > 0) at.push(...p, ...a, ...b, ...p, ...b, ...q);
            else at.push(...p, ...b, ...a, ...p, ...q, ...b);
          }
        }
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(
      shape,
      new THREE.MeshStandardMaterial({ color: ground.land.country.land.plainA, roughness: 1 }),
    );
    mesh.receiveShadow = true;
    return mesh;
  }

  /** `day` is how much of the war has gone, in days, and `height` that of the picture in pixels. */
  update(
    dt: number,
    day: number,
    height: number,
    lens: THREE.PerspectiveCamera,
    light: THREE.Color,
    night: number,
  ) {
    if (!this.count) return;
    const { time, zoom, light: lit, night: dark } = this.uniforms;
    time.value += dt;
    zoom.value = height / (2 * Math.tan((lens.fov * Math.PI) / 360));
    lit.value.copy(light);
    dark.value = night;
    const burning = Math.round(this.count * Math.min(LIT + ((1 - LIT) * day) / ALL, 1));
    this.shape.setDrawRange(0, burning * (PUFFS + FLAMES));
  }
}
