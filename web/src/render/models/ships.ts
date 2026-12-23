// A freighter of the time, 2.6 long, bow at +x, waterline at y = 0.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function tinted(g: THREE.BufferGeometry, colour: string) {
  const flat = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(colour);
  const n = flat.getAttribute("position").count;
  flat.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3),
  );
  flat.deleteAttribute("uv");
  return flat;
}
/** A deck plan with a pointed bow and a round stern, made as tall as from `low` to `high`. */
function plan(stern: number, bow: number, wide: number, low: number, high: number, colour: string) {
  const s = new THREE.Shape();
  s.moveTo(stern + 0.12, -wide);
  s.lineTo(bow - 0.55, -wide);
  s.quadraticCurveTo(bow - 0.2, -wide * 0.8, bow, 0);
  s.quadraticCurveTo(bow - 0.2, wide * 0.8, bow - 0.55, wide);
  s.lineTo(stern + 0.12, wide);
  s.quadraticCurveTo(stern - 0.06, 0, stern + 0.12, -wide);
  const g = new THREE.ExtrudeGeometry(s, { depth: high - low, bevelEnabled: false, curveSegments: 5 });
  return tinted(g.rotateX(-Math.PI / 2).translate(0, low, 0), colour);
}
const box = (size: [number, number, number], at: [number, number, number], colour: string) =>
  tinted(new THREE.BoxGeometry(...size).translate(...at), colour);
const rod = (radius: number, tall: number, at: [number, number, number], colour: string, lean = 0) =>
  tinted(new THREE.CylinderGeometry(radius, radius, tall, 8).rotateZ(lean).translate(...at), colour);

function freighter() {
  const parts = [
    plan(-1.3, 1.3, 0.24, -0.1, 0.05, "#6b2f25"),
    plan(-1.3, 1.32, 0.25, 0.05, 0.24, "#4a5258"),
    plan(-1.26, 1.24, 0.22, 0.24, 0.26, "#8d7a5c"),
    plan(0.72, 1.36, 0.2, 0.24, 0.34, "#4a5258"),
    box([0.42, 0.13, 0.38], [-1, 0.31, 0], "#4a5258"),
    box([0.5, 0.18, 0.4], [-0.1, 0.34, 0], "#c9c5b4"),
    box([0.24, 0.14, 0.44], [0.03, 0.49, 0], "#d8d4c4"),
    box([0.25, 0.04, 0.45], [0.03, 0.5, 0], "#39424a"),
    rod(0.075, 0.34, [-0.2, 0.58, 0], "#3a3f42", 0.08),
    rod(0.078, 0.07, [-0.205, 0.66, 0], "#a5402c", 0.08),
  ];
  for (const x of [0.38, 0.68, -0.52, -0.76]) parts.push(box([0.2, 0.05, 0.24], [x, 0.28, 0], "#a08a62"));
  for (const x of [0.53, -0.64]) {
    parts.push(rod(0.014, 0.75, [x, 0.6, 0], "#c0a877"));
    for (const way of [-1, 1])
      parts.push(rod(0.009, 0.42, [x + way * 0.13, 0.46, 0], "#c0a877", way * -0.75));
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
/** A landing ship for tanks: 100 m long, with its bridge aft and doors in the bow that open on the beach. */
function lander() {
  const parts = [
    plan(-1.3, 1.3, 0.21, -0.1, 0.14, "#59656c"),
    box([2.2, 0.05, 0.4], [-0.1, 0.16, 0], "#46525a"),
    box([0.46, 0.13, 0.36], [-0.98, 0.25, 0], "#6b777d"),
    box([0.24, 0.12, 0.26], [-0.98, 0.36, 0], "#7b878c"),
    rod(0.012, 0.3, [-0.98, 0.55, 0], "#4a5258"),
    rod(0.04, 0.12, [-1.16, 0.4, 0], "#3a3f42"),
  ];
  for (const s of [-1, 1]) {
    // The doors stand open, with the ramp between them.
    parts.push(box([0.2, 0.2, 0.03], [1.32, 0.06, s * 0.17], "#59656c"));
    for (const x of [0.75, 0.3, -0.3]) parts.push(box([0.3, 0.05, 0.12], [x, 0.21, s * 0.1], "#5f6343"));
    for (const x of [0.98, -1.24]) parts.push(rod(0.045, 0.05, [x, 0.21, s * 0.11], "#39424a"));
  }
  parts.push(box([0.34, 0.02, 0.22], [1.38, -0.01, 0], "#46525a"));
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
export const SHIPS = { ship: freighter(), lander: lander() };
