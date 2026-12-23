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
    ...boats([-0.22, 0], 0.47, 0.23, "#e2dcc8"),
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
/** A turret by itself, on its barbette, looking along +x. It turns on the ship. */
function turret(colour: string, wide: number) {
  const parts = [
    rod(0.12, 0.12, [0, -0.05, 0], colour),
    box([0.3, 0.085, wide], [-0.03, 0.045, 0], colour),
    box([0.07, 0.06, wide * 0.86], [0.15, 0.035, 0], colour),
    // Rangefinder ears, a hatch and the sights.
    box([0.05, 0.035, wide + 0.05], [-0.1, 0.07, 0], colour),
    box([0.05, 0.012, 0.05], [-0.05, 0.093, 0.05], "#4a5560"),
    box([0.03, 0.02, 0.03], [0.06, 0.095, -0.05], "#4a5560"),
  ];
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
/** Its guns, which slide back when they fire. */
function barrels(guns: number) {
  const parts = [];
  for (let i = 0; i < guns; i++) {
    const z = (i - (guns - 1) / 2) * 0.07;
    parts.push(
      rod(0.02, 0.14, [0.22, 0.05, z], "#59646b", -1.45),
      rod(0.0135, 0.34, [0.36, 0.067, z], "#3a4248", -1.45),
      rod(0.016, 0.03, [0.52, 0.086, z], "#2d3236", -1.45),
    );
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
type Place = [along: number, up: number, way: 1 | -1];
/** Mounts, models and funnels of the ships that fight. `guns` is how many shells of a broadside are shown. */
const armed = (turretName: string, barrelName: string, mounts: Place[], funnels: number[], guns: number) => ({
  turret: turretName,
  barrels: barrelName,
  mounts,
  funnels,
  guns,
});
export const WARSHIPS = {
  queen: armed(
    "twinTurret",
    "twinBarrels",
    [
      [1.28, 0.27, 1],
      [0.92, 0.37, 1],
      [-0.98, 0.37, -1],
      [-1.34, 0.27, -1],
    ],
    [0.08],
    8,
  ),
  carolina: armed(
    "tripleTurret",
    "tripleBarrels",
    [
      [1.32, 0.29, 1],
      [0.92, 0.4, 1],
      [-1.08, 0.29, -1],
    ],
    [0.12, -0.24],
    9,
  ),
};
/** Boats in their davits on both sides. */
const boats = (at: number[], y: number, z: number, colour = "#b9b39c") =>
  at.flatMap((x) =>
    [-1, 1].flatMap((side) => [
      box([0.16, 0.035, 0.05], [x, y, side * z], colour),
      box([0.12, 0.012, 0.035], [x, y + 0.022, side * z], "#7a6a50"),
    ]),
  );
/** Light guns against aircraft, pointing up on both sides. */
const flak = (at: number[], y: number, z: number) =>
  at.flatMap((x) =>
    [-1, 1].flatMap((side) => [
      rod(0.03, 0.02, [x, y, side * z], "#5d686f"),
      tinted(
        new THREE.CylinderGeometry(0.006, 0.006, 0.09, 4)
          .rotateX(side * 0.7)
          .translate(x, y + 0.04, side * (z + 0.03)),
        "#3a4248",
      ),
    ]),
  );

/** Queen Elizabeth class as rebuilt in the thirties, such as Warspite and Valiant at Alexandria: 196 m long and 32 m wide,
 * four twin 15-inch turrets, one funnel, a bridge like a block of flats, and a hangar behind it. */
function queen() {
  const [hull, deck, house] = ["#7d878c", "#9a8a6c", "#8d979b"];
  const parts = [
    plan(-1.9, 1.88, 0.3, -0.1, 0.03, "#5a2b24"),
    plan(-1.9, 1.93, 0.28, 0.03, 0.2, hull),
    plan(-1.86, 1.86, 0.24, 0.2, 0.22, deck),
    // The bulges below the armour.
    box([2.1, 0.07, 0.62], [0, 0, 0], hull),
    box([1.35, 0.11, 0.42], [-0.02, 0.27, 0], house),
    box([0.34, 0.34, 0.28], [0.46, 0.48, 0], house),
    box([0.26, 0.1, 0.34], [0.48, 0.68, 0], house),
    box([0.27, 0.025, 0.35], [0.48, 0.69, 0], "#39424a"),
    rod(0.05, 0.05, [0.44, 0.76, 0], house),
    rod(0.012, 0.55, [0.32, 0.95, 0], "#4a5258"),
    rod(0.1, 0.42, [0.08, 0.52, 0], hull),
    rod(0.103, 0.05, [0.08, 0.72, 0], "#2d3236"),
    box([0.3, 0.17, 0.36], [-0.2, 0.41, 0], house),
    box([0.2, 0.2, 0.18], [-0.56, 0.41, 0], house),
    rod(0.012, 0.6, [-0.52, 0.8, 0], "#4a5258"),
    // The barbettes that lift the inner turrets over the outer ones.
    rod(0.13, 0.12, [0.92, 0.28, 0], house),
    rod(0.13, 0.12, [-0.98, 0.28, 0], house),
    box([0.2, 0.02, 0.012], [0.32, 1.0, 0], "#4a5258"),
    ...boats([-0.34, -0.72], 0.36, 0.23),
    ...flak([0.24, -0.06, -0.44], 0.34, 0.2),
  ];
  // Four 6-inch guns on each side.
  for (const side of [-1, 1])
    for (const x of [0.5, 0.3, 0.1, -0.1])
      parts.push(
        tinted(
          new THREE.CylinderGeometry(0.01, 0.01, 0.14, 5).rotateX(1.5).translate(x, 0.24, side * 0.26),
          "#3a4248",
        ),
      );
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
/** North Carolina class: 222 m long and 33 m wide, three triple 16-inch turrets, two funnels and a slim tower, with
 * five double mounts of 5-inch guns on each side. */
function carolina() {
  const [hull, upper, house, deck] = ["#3e4d61", "#76838d", "#7f8b94", "#46566a"];
  const parts = [
    plan(-2.15, 2.12, 0.31, -0.1, 0.03, "#5a2b24"),
    // Dark blue up to the lowest point of the deck, and light grey above.
    plan(-2.15, 2.18, 0.31, 0.03, 0.17, hull),
    plan(-2.13, 2.16, 0.3, 0.17, 0.22, upper),
    plan(-2.1, 2.1, 0.27, 0.22, 0.235, deck),
    box([1.4, 0.13, 0.42], [-0.1, 0.29, 0], house),
    box([0.9, 0.09, 0.3], [-0.1, 0.4, 0], house),
    box([0.2, 0.24, 0.2], [0.5, 0.45, 0], house),
    rod(0.075, 0.55, [0.4, 0.68, 0], house),
    box([0.16, 0.05, 0.22], [0.4, 0.94, 0], "#4a5560"),
    rod(0.012, 0.3, [0.38, 1.1, 0], "#4a5258"),
    box([0.03, 0.12, 0.16], [0.38, 1.12, 0], "#4a5560"),
    rod(0.085, 0.36, [0.12, 0.58, 0], house, 0.04),
    rod(0.088, 0.05, [0.113, 0.75, 0], "#2d3236", 0.04),
    rod(0.085, 0.36, [-0.24, 0.58, 0], house, 0.04),
    rod(0.088, 0.05, [-0.247, 0.75, 0], "#2d3236", 0.04),
    box([0.18, 0.22, 0.18], [-0.56, 0.46, 0], house),
    rod(0.05, 0.16, [-0.56, 0.62, 0], house),
    rod(0.13, 0.14, [0.92, 0.3, 0], house),
    ...flak([0.66, 0.32, 0.08, -0.14, -0.36, -0.68, -1.5, -1.7], 0.26, 0.17),
    ...flak([-0.05], 0.46, 0.12),
    // Two catapults and a crane at the stern.
    ...[-1, 1].map((s) => box([0.34, 0.03, 0.04], [-1.88, 0.26, s * 0.13], "#5d686f")),
    rod(0.012, 0.2, [-2.08, 0.32, 0], "#4a5258"),
  ];
  for (const side of [-1, 1])
    for (const x of [0.42, 0.2, -0.02, -0.24, -0.46]) {
      parts.push(box([0.1, 0.07, 0.08], [x, 0.38, side * 0.21], house));
      parts.push(box([0.02, 0.02, 0.12], [x, 0.4, side * 0.28], "#3a4248"));
    }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
/** Liberty ship: 134.6 m long and 17.3 wide, five holds, three masts, and one house in the middle, all in grey. */
function liberty() {
  const [hull, house] = ["#5c676e", "#717c82"];
  const parts = [
    plan(-1.3, 1.3, 0.18, -0.1, 0.04, "#5a2b24"),
    plan(-1.3, 1.33, 0.18, 0.04, 0.22, hull),
    plan(-1.26, 1.26, 0.16, 0.22, 0.24, "#6d6a5e"),
    plan(0.96, 1.36, 0.14, 0.22, 0.28, hull),
    box([0.42, 0.2, 0.32], [0, 0.34, 0], house),
    box([0.24, 0.1, 0.34], [0.07, 0.48, 0], house),
    rod(0.055, 0.26, [-0.06, 0.6, 0], "#4b555b"),
    ...boats([-0.12, 0.1], 0.45, 0.18, "#8a9296"),
    box([0.18, 0.1, 0.22], [-1.14, 0.29, 0], house),
    // A gun at either end.
    rod(0.05, 0.05, [-1.16, 0.37, 0], hull),
    rod(0.05, 0.05, [1.12, 0.31, 0], hull),
  ];
  for (const x of [0.88, 0.58, 0.32, -0.4, -0.78])
    parts.push(box([0.18, 0.04, 0.18], [x, 0.26, 0], "#5f6343"));
  for (const x of [0.73, 0.44, -0.58]) {
    parts.push(rod(0.014, 0.62, [x, 0.54, 0], "#4a5258"));
    for (const way of [-1, 1])
      parts.push(rod(0.008, 0.34, [x + way * 0.11, 0.42, 0], "#4a5258", way * -0.75));
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
/** A gunboat of the Yangtze flotilla, after Ataka: 68 m long and 10 wide, low in the water, with awnings over the deck. */
function gunboat() {
  const [hull, deck, house] = ["#8d979b", "#8b6f4e", "#9aa3a6"];
  const parts = [
    plan(-1.1, 1.1, 0.2, -0.06, 0.12, hull),
    plan(-1.07, 1.06, 0.18, 0.12, 0.135, deck),
    box([1.1, 0.12, 0.3], [-0.1, 0.19, 0], house),
    box([1.2, 0.015, 0.36], [-0.16, 0.265, 0], "#d6cfb8"),
    box([0.2, 0.16, 0.24], [0.36, 0.33, 0], house),
    box([0.22, 0.02, 0.28], [0.36, 0.42, 0], "#d6cfb8"),
    rod(0.05, 0.3, [0.05, 0.42, 0], house),
    rod(0.052, 0.04, [0.05, 0.56, 0], "#2d3236"),
    rod(0.01, 0.55, [0.24, 0.6, 0], "#4a5258"),
    rod(0.01, 0.4, [-0.5, 0.46, 0], "#4a5258"),
  ];
  for (const [x, way] of [
    [0.7, 1],
    [-0.84, -1],
  ])
    parts.push(
      box([0.1, 0.09, 0.13], [x, 0.18, 0], house),
      rod(0.012, 0.22, [x + way * 0.14, 0.21, 0], "#3a4248", way * -1.4),
    );
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
/** A river junk with three battened sails, as they carried most of what China moved by water. */
function junk() {
  const [wood, dark, sail] = ["#7a5636", "#4e3825", "#a9713f"];
  const parts = [
    plan(-0.8, 0.8, 0.2, -0.06, 0.1, dark),
    plan(-0.8, 0.84, 0.22, 0.1, 0.18, wood),
    box([0.42, 0.14, 0.38], [-0.62, 0.24, 0], wood),
    box([0.3, 0.08, 0.36], [-0.7, 0.34, 0], dark),
    box([0.4, 0.08, 0.24], [0, 0.21, 0], "#8c7a55"),
  ];
  for (const [x, tall, wide] of [
    [0.58, 0.62, 0.34],
    [0.08, 0.95, 0.52],
    [-0.52, 0.6, 0.3],
  ]) {
    parts.push(rod(0.014, tall + 0.2, [x, 0.18 + tall / 2, 0], dark));
    for (let i = 0; i < 5; i++) {
      const w = wide * (1 - i * 0.07);
      const y = 0.32 + (tall * (i + 0.5)) / 6;
      parts.push(box([w, tall / 6 - 0.012, 0.012], [x - w * 0.18, y, 0.03], sail));
      parts.push(box([w * 1.03, 0.012, 0.018], [x - w * 0.18, y + tall / 12, 0.03], dark));
    }
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
export const SHIPS = {
  ship: freighter(),
  liberty: liberty(),
  lander: lander(),
  gunboat: gunboat(),
  junk: junk(),
  queen: queen(),
  carolina: carolina(),
  twinTurret: turret("#8d979b", 0.23),
  twinBarrels: barrels(2),
  tripleTurret: turret("#7f8b94", 0.29),
  tripleBarrels: barrels(3),
};
