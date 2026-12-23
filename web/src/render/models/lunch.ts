// Lunch: spaghetti al ragù on the staff's china. One unit is about 3.3 cm.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { dice, noise, rough } from "../noise.ts";
import { soft } from "./fun.ts";
import { bend, dye, levels, pinch, still } from "./still.ts";
import { steam } from "./steam.ts";

type Spot = [number, number];
const COOKED = 0.05;
const STRANDS = 130;
/** Half the width of the mound, and its height above the plate. */
const [WIDE, HIGH] = [2.35, 1.25];
const FLOOR = 0.27;
const tone = (hex: string) => new THREE.Color(hex);
const [WHEAT, BUTTER, OILY, RED, DARK] = ["#e8c67c", "#f0d595", "#d98a3a", "#a32a10", "#5c1608"].map(tone);

const mound = (x: number, z: number) => {
  const r = Math.hypot(x, z) / WIDE;
  return FLOOR + HIGH * Math.max(0, 1 - r * r) ** 0.8 * (0.86 + 0.28 * noise(x * 1.1 + 9, z * 1.1 + 4));
};
/** How far the sauce has run, by direction. Below 1 is under it. */
const spread = (x: number, z: number) => {
  const a = Math.atan2(z, x);
  return Math.hypot(x, z) / (0.95 + 0.75 * noise(Math.cos(a) * 1.8 + 5, Math.sin(a) * 1.8 + 5));
};
/** Long strands that wind around the plate and lie over one another. */
function strands(fine: boolean) {
  const roll = dice(1940);
  const made: THREE.BufferGeometry[] = [];
  for (let i = 0; i < STRANDS; i++) {
    const layer = i / STRANDS;
    const loose = i % 9 === 0;
    let turn = roll() * Math.PI * 2;
    const size = 0.5 + roll() * 0.95;
    const off = roll() * (WIDE - size) * 0.95;
    const way = roll() * Math.PI * 2;
    const centre: Spot = [Math.cos(way) * off, Math.sin(way) * off];
    const [sway, phase] = [0.12 + roll() * 0.2, roll() * 9];
    const spin = roll() < 0.75 ? 1 : -1;
    const steps = 20 + Math.floor(roll() * 10);
    const line: THREE.Vector3[] = [];
    for (let k = 0; k < steps; k++) {
      const end = loose ? Math.max(0, k - steps + 7) * 0.2 : 0;
      const r = size * (1 + sway * Math.sin(k * 0.5 + phase)) + end;
      const x = centre[0] + Math.cos(turn) * r;
      const z = centre[1] + Math.sin(turn) * r * 0.92;
      const under = mound(x, z) - FLOOR;
      const lift = 0.05 * Math.sin(k * 1.3 + phase * 3);
      const rest = FLOOR + COOKED + Math.max(0, Math.hypot(x, z) - 2.4) * 0.3;
      line.push(new THREE.Vector3(x, Math.max(rest, rest + under * (0.72 + 0.34 * layer) + lift), z));
      turn += (spin * 0.33) / size ** 0.6;
    }
    const tint = roll();
    const tube = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(line),
      Math.round(steps * (fine ? 1.15 : 0.7)),
      COOKED * (0.92 + roll() * 0.16) * (fine ? 1.04 : 1.4),
      fine ? 4 : 3,
    );
    // From further away, half of them, thicker, look the same.
    if (!fine && i % 2) continue;
    pinch(tube);
    dye(tube, (x, y, z, c) => {
      const near = spread(x, z) + noise(x * 5, z * 5) * 0.35;
      c.copy(WHEAT).lerp(BUTTER, tint);
      c.lerp(OILY, THREE.MathUtils.smoothstep(1.95 - near, 0, 0.9) * 0.85);
      c.lerp(RED, THREE.MathUtils.smoothstep(1.35 - near, 0, 0.4) * 0.75);
      // Light does not reach down between them.
      const deep = mound(x, z) - y;
      c.multiplyScalar(1 - 0.6 * THREE.MathUtils.smoothstep(deep, 0.02, 0.35));
    });
    made.push(tube);
  }
  return mergeGeometries(made);
}
/** What shows between the strands. */
function heart() {
  const disc = new THREE.RingGeometry(0.001, WIDE * 0.86, 24, 4).rotateX(-Math.PI / 2);
  return bend(disc, (v) => {
    v.y = FLOOR + (mound(v.x, v.z) - FLOOR) * 0.74;
  });
}
function sauce(fine: boolean) {
  const g = new THREE.RingGeometry(0.001, 1, fine ? 48 : 24, fine ? 14 : 6).rotateX(-Math.PI / 2);
  bend(g, (v) => {
    const r = Math.hypot(v.x, v.z);
    const reach = 1 / Math.max(spread(v.x / Math.max(r, 1e-4), v.z / Math.max(r, 1e-4)), 1e-4);
    [v.x, v.z] = [v.x * reach, v.z * reach];
    const thick = Math.sqrt(Math.max(0, 1 - r ** 5));
    const lumps = rough(v.x * 4 + 3, v.z * 4 + 8, 3) * 0.3 + noise(v.x * 11, v.z * 11) * 0.05;
    v.y = mound(v.x, v.z) - 0.1 + thick * (0.1 + lumps);
  });
  return dye(g, (x, _, z, c) => {
    const rim = THREE.MathUtils.smoothstep(spread(x, z), 0.75, 1);
    c.copy(RED).lerp(DARK, rough(x * 5, z * 5, 3) * 0.9);
    c.lerp(OILY, rim * 0.3);
  });
}
const top = (x: number, z: number) => mound(x, z) + 0.1 + rough(x * 4 + 3, z * 4 + 8, 3) * 0.24;

function mince(fine: boolean) {
  const roll = dice(52);
  const made: THREE.BufferGeometry[] = [];
  while (made.length < (fine ? 190 : 60)) {
    const [x, z] = [(roll() - 0.5) * 3.2, (roll() - 0.5) * 3.2];
    if (spread(x, z) > 0.93) continue;
    const seed = roll() * 50;
    const size = (0.035 + roll() ** 2 * 0.075) * (fine ? 1 : 1.5);
    const g = new THREE.SphereGeometry(size, fine ? 6 : 4, fine ? 4 : 3);
    bend(g, (v) =>
      v.multiplyScalar(0.65 + 0.7 * noise((v.x * 9) / size / 6 + seed, ((v.y + v.z) * 9) / size / 6 + seed)),
    );
    const shade = roll();
    dye(g, (_x, _y, _z, c) => c.set("#6a2410").lerp(tone("#94482a"), shade));
    g.rotateY(roll() * 6).translate(x, top(x, z) - size * 0.3, z);
    made.push(g);
  }
  return mergeGeometries(made);
}
/** Grated cheese, most of it on the sauce. */
function cheese(fine: boolean) {
  const roll = dice(526);
  const made: THREE.BufferGeometry[] = [];
  for (let i = 0; i < (fine ? 240 : 100); i++) {
    const [a, r] = [roll() * Math.PI * 2, roll() ** 0.8 * 1.5];
    const [x, z] = [Math.cos(a) * r + 0.15, Math.sin(a) * r];
    const g = new THREE.TetrahedronGeometry(1).scale(0.022 + roll() * 0.05, 0.01, fine ? 0.012 : 0.02);
    g.rotateZ((roll() - 0.5) * 0.9).rotateY(roll() * 6);
    made.push(g.translate(x, (spread(x, z) < 1 ? top(x, z) : mound(x, z)) + 0.05, z));
  }
  return mergeGeometries(made);
}
function basil(fine: boolean) {
  const leaf = (length: number, turn: number, x: number, z: number) => {
    const g = new THREE.PlaneGeometry(1, 1, fine ? 8 : 4, fine ? 14 : 6).rotateX(-Math.PI / 2);
    bend(g, (v) => {
      const along = v.z + 0.5;
      const half = Math.sin(Math.PI * along ** 0.8) * 0.3 * length + 0.006;
      const side = v.x * 2;
      const vein = Math.abs(Math.sin((along * 6 - Math.abs(side) * 1.6) * Math.PI)) * 0.022;
      v.set(
        side * half,
        Math.abs(side) ** 1.5 * 0.13 - (along - 0.45) ** 2 * 0.5 * length + vein,
        v.z * length,
      );
    });
    dye(g, (px, _, _z, c) => c.set("#2f5f1e").lerp(tone("#7fa650"), Math.max(0, 0.6 - Math.abs(px) * 22)));
    return g
      .rotateX(-0.12)
      .rotateY(turn)
      .translate(x, top(0, 0) + 0.24, z);
  };
  return mergeGeometries([
    leaf(0.95, 0.7, 0.18, 0.12),
    leaf(0.75, -1.5, -0.3, -0.1),
    leaf(0.5, 2.6, 0.12, -0.32),
  ]);
}
/** Thrown a little uneven: a foot, a well, a wide rim and a rolled lip. */
function plate(fine: boolean) {
  const side: Spot[] = [
    [0.01, 0.07],
    [1.6, 0.07],
    [2.2, 0.06],
    [2.28, 0],
    [2.42, 0],
    [2.52, 0.08],
    [2.8, 0.18],
    [3.2, 0.36],
    [3.7, 0.5],
    [4.02, 0.59],
    [4.11, 0.64],
    [4.13, 0.69],
    [4.09, 0.735],
    [4.02, 0.735],
    [3.9, 0.7],
    [3.6, 0.635],
    [3.25, 0.575],
    [3, 0.52],
    [2.82, 0.43],
    [2.66, 0.33],
    [2.48, 0.27],
    [2.2, 0.245],
    [1.5, 0.24],
    [0.01, 0.24],
  ];
  const line = new THREE.SplineCurve(side.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(fine ? 36 : 18);
  for (const p of line) p.x = Math.max(p.x, 0.001);
  const g = new THREE.LatheGeometry(line, fine ? 72 : 40);
  return bend(g, (v) => {
    const a = Math.atan2(v.z, v.x);
    const far = Math.hypot(v.x, v.z) / 4.1;
    v.y += (0.018 * Math.sin(a * 2 + 1) + 0.01 * Math.sin(a * 3)) * far ** 2;
  });
}
/** Years of use: painted lines worn thin, fine cracks in the glaze, knife marks, and chips along the lip. */
const WORN = `
  varying vec3 here;
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float crack(vec2 p) {
    p += 0.35 * vec2(n2(p * 2.0), n2(p * 2.0 + 7.0));
    vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y); float d = length(o + vec2(h2(i + o), h2(i + o + 19.0)) - f);
      if (d < a) { b = a; a = d; } else b = min(b, d);
    }
    return b - a;
  }
  float cut(vec2 p, float turn, float seed) {
    p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
    float row = floor(p.y * 5.0), off = h2(vec2(row, seed));
    float y = (fract(p.y * 5.0) - 0.2 - 0.6 * off) / 5.0 + 0.03 * sin(p.x * 0.8 + off * 6.0);
    float at = abs(p.x - (off - 0.5) * 5.0), wide = max(fwidth(p.y), 0.004);
    return (1.0 - smoothstep(wide * 0.5, wide * 1.6, abs(y))) * (1.0 - smoothstep(0.3 + off * 0.6, 0.6 + off, at));
  }
  float band(float r, float at, float half_) {
    float soft = fwidth(r) + 0.006;
    return 1.0 - smoothstep(half_ - soft * 0.5, half_ + soft * 0.5, abs(r - at));
  }`;
function glaze(m: THREE.Material) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 here;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nhere = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${WORN}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 at = here.xz;
        float r = length(at), a = atan(at.y, at.x);
        float face = step(0.2, here.y) * step(r, 4.12);
        float near_ = 1.0 - smoothstep(0.004, 0.02, fwidth(r));
        vec3 clay = mix(vec3(0.80, 0.765, 0.68), vec3(0.87, 0.84, 0.765), n2(at * 0.9 + 4.0));
        clay *= 0.97 + 0.03 * n2(at * 14.0);
        clay = mix(clay, vec3(0.42, 0.33, 0.22), 0.7 * step(0.985, h2(floor(at * 26.0))) * smoothstep(0.35, 0.1, length(fract(at * 26.0) - 0.5)) * near_);
        float fine = 1.0 - smoothstep(0.0, 0.035, crack(at * 3.2));
        clay = mix(clay, vec3(0.50, 0.41, 0.29), fine * 0.3 * smoothstep(0.42, 0.7, n2(at * 0.8 + 11.0)) * near_);
        float hand = 0.012 * sin(a * 5.0) + 0.012 * (n2(vec2(a * 9.0, 2.0)) - 0.5);
        float paint_ = max(band(r + hand, 3.9, 0.05), band(r + hand * 0.6, 3.72, 0.014));
        paint_ *= 0.78 + 0.22 * n2(vec2(a * 14.0, r * 9.0));
        paint_ *= smoothstep(0.04, 0.24, n2(vec2(a * 5.0, r * 5.0) + 3.0));
        clay = mix(clay, vec3(0.055, 0.115, 0.26), paint_ * face * 0.92);
        float knife = max(cut(at, 0.5, 1.0), max(cut(at + 0.3, 0.9, 5.0), cut(at - 0.4, -0.35, 9.0))) * step(r, 2.75) * face;
        clay = mix(clay, vec3(0.46, 0.45, 0.42), knife * 0.35);
        float chip = smoothstep(0.80, 0.86, n2(vec2(a * 8.0, 4.0)) + 0.12 * n2(at * 12.0)) * smoothstep(4.03, 4.09, r + 0.05 * n2(at * 16.0));
        clay = mix(clay, vec3(0.52, 0.40, 0.28), chip);
        // The food keeps the light off the well, and leaves oil around itself.
        float edge = r - 2.35 - 0.3 * n2(vec2(a * 2.5, 1.0));
        clay *= mix(0.3, 1.0, smoothstep(-0.35, 0.45, edge)) * face + (1.0 - face);
        float oil = smoothstep(0.5, 0.0, edge) * smoothstep(0.35, 0.7, n2(at * 2.4 + 2.0)) * face;
        clay = mix(clay, clay * vec3(1.0, 0.72, 0.38), oil * 0.7);
        diffuseColor.rgb = clay;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor + 0.12 * n2(here.xz * 3.0), 0.9, max(chip, knife * 0.5));`,
      );
  };
}
/** Drips and a smear, where someone has started. */
function drips() {
  const roll = dice(9);
  const made: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const [a, r] = [0.2 + roll() * 1.5, 2.55 + roll() * 0.95];
    const size = 0.025 + roll() ** 3 * 0.09;
    const g = new THREE.SphereGeometry(size, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(
      1,
      0.22,
      0.75 + roll() * 0.4,
    );
    const y = r < 2.75 ? 0.3 + (r - 2.55) * 0.5 : 0.4 + (r - 2.75) * 0.3;
    made.push(g.rotateY(roll() * 6).translate(Math.cos(a) * r, y + 0.005, Math.sin(a) * r));
  }
  return mergeGeometries(made);
}
/** One outline with four tines, bent like a real one. */
function fork(fine: boolean) {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 3.1);
  s.bezierCurveTo(-0.3, 1.8, -0.1, 0.6, -0.075, -0.6);
  s.bezierCurveTo(-0.09, -1.1, -0.36, -1.1, -0.37, -1.6);
  const [tine, gap] = [0.11, 0.1];
  for (let i = 0; i < 4; i++) {
    const x = -0.37 + i * (tine + gap);
    s.lineTo(x, -1.9);
    s.lineTo(x + 0.025, -3.2);
    s.quadraticCurveTo(x + tine / 2, -3.32, x + tine - 0.025, -3.2);
    s.lineTo(x + tine, -1.95);
    if (i < 3) s.quadraticCurveTo(x + tine + gap / 2, -1.83, x + tine + gap, -1.95);
  }
  s.lineTo(0.37, -1.6);
  s.bezierCurveTo(0.36, -1.1, 0.09, -1.1, 0.075, -0.6);
  s.bezierCurveTo(0.1, 0.6, 0.3, 1.8, 0.17, 3.1);
  s.quadraticCurveTo(0, 3.3, -0.17, 3.1);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.022,
    bevelSegments: fine ? 2 : 1,
    curveSegments: fine ? 8 : 3,
  });
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position;
  // The neck rises, the bowl dips and the points come up again.
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    p.setY(
      i,
      p.getY(i) + 0.08 + 0.3 * Math.exp(-((z + 0.75) ** 2) / 0.7) + (z < -1.7 ? (z + 1.7) ** 2 * 0.12 : 0),
    );
  }
  g.computeVertexNormals();
  return g;
}
/** Folded linen under the fork. */
function napkin(fine: boolean) {
  // Forty across, so that the stripes fall on whole columns.
  const g = new THREE.BoxGeometry(2.5, 0.1, 7.6, 40, 1, fine ? 16 : 4);
  dye(g, (x, _, z, c) => {
    const stripe = Math.abs(Math.abs(x) - 0.95) < 0.06;
    c.set(stripe ? "#8d3b2c" : "#d9d0ba").multiplyScalar(0.93 + 0.07 * noise(x * 40, z * 40));
  });
  return bend(g, (v) => {
    if (v.y > 0) v.y += rough(v.x * 0.9 + 2, v.z * 0.5 + 6, 3) * 0.12;
    v.x += (noise(v.z * 0.7, 3) - 0.5) * 0.14;
  });
}
function serve(fine: boolean) {
  const { group, add } = still();
  const china = add(plate(fine), {
    roughness: 0.32,
    clearcoat: 0.7,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.2,
  });
  glaze(china.material);
  const food = (...of: Parameters<typeof add>) => soft(add(...of).material, FLOOR);
  food(heart(), { color: "#b58440", roughness: 0.8 }, false);
  food(strands(fine), { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  food(sauce(fine), { roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  food(mince(fine), { roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 });
  food(cheese(fine), { color: "#f3e3b4", roughness: 0.75 }, false);
  food(basil(fine), { roughness: 0.5, side: THREE.DoubleSide });
  add(drips(), { color: "#a8431a", roughness: 0.3, clearcoat: 0.4 }, false);
  const cloth = add(napkin(fine), { roughness: 0.95, envMapIntensity: 0.05 });
  cloth.position.set(5.7, 0.05, 0.2);
  cloth.rotation.y = -0.06;
  const steel = add(fork(fine), { color: "#c9c7c0", roughness: 0.24, metalness: 0.9, envMapIntensity: 0.75 });
  steel.position.set(5.65, 0.24, 0.3);
  steel.rotation.y = -0.1;
  return group;
}

export function lunch() {
  const group = new THREE.Group();
  group.add(levels(serve));
  const hot = steam(4.6, 7.5);
  hot.position.set(0, FLOOR + HIGH * 0.7, 0);
  group.add(hot);
  return group;
}

/** Whether a ray in the plate's own space meets the pasta, and where. */
export function pasta(ray: THREE.Ray) {
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(FLOOR + HIGH * 0.6));
  const at = ray.intersectPlane(level, new THREE.Vector3());
  return at && Math.hypot(at.x, at.z) < WIDE ? at : null;
}
