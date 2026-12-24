// What the two sides of War Plan Red had in 1931. Real sizes: M1917 tank 5.0 m long, 1.79 wide and 2.31 high; Carden Loyd
// Mk VI 2.46 x 1.75 x 1.22; Vickers Medium Mk II 5.33 x 2.78 x 2.69; 18-pounder with a barrel of 2.34 and wheels of 1.42;
// French 75 of 1897 with a barrel of 2.72; 37 mm gun of 1916 on a tripod; Liberty lorry 6.8 long. Boeing P-12 6.1 long and
// 9.1 span, Keystone B-3A 14.9 and 22.8, Siskin IIIA 7.7 and 10.1, Atlas 8.7 and 12.1.
import { GLASS, Kit, PLAIN, RUBBER, STEEL, WOOD, both, circle, mirror } from "./kit.ts";
import { mounted } from "./men.ts";
import { blades, flank, onSides, onWings, panel, roundel, starDisc } from "./planes.ts";
import { type Mount } from "./tanks.ts";
import { bed, tilt } from "./wheels.ts";

/** The American Renault: a big wheel in front, a body like a boat, and a tail to climb out of trenches. */
function m1917() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 0.72;
    k.track(
      [
        [1.55, 0.78, 0.62],
        [-1.45, 0.62, 0.36],
        [0.9, 0.24, 0.2],
        [-1.1, 0.22, 0.18],
      ],
      z,
      0.34,
      30,
    );
    k.wheel(1.55, 0.78, z, 0.6, 0.2, s, 0.12, WOOD).wheel(-1.45, 0.62, z, 0.35, 0.22, s, 0.14);
    k.side(
      [
        [1.0, 0.3],
        [0.95, 0.62],
        [-1.0, 0.62],
        [-1.15, 0.3],
      ],
      z - 0.12,
      z + 0.12,
      0.82,
    );
    for (const x of [0.75, 0.4, 0.05, -0.3, -0.65, -1.0]) k.wheel(x, 0.24, z, 0.15, 0.24, s, 0.1);
    k.box(2.3, 0.08, 0.1, -0.1, 1.06, z, 0.8);
  }
  k.hull([
    [1.75, 0.72, 0.36],
    [1.3, 0.42, 0.42],
    [-1.6, 0.42, 0.5],
    [-1.75, 1.05, 0.46],
    [-0.75, 1.42, 0.5],
    [0.72, 1.5, 0.5],
    [0.95, 1.06, 0.42],
  ]);
  // The louvres of the engine, its silencer, and the skid at the tail.
  for (const x of [-1.5, -1.3, -1.1]) k.box(0.06, 0.05, 0.7, x, 1.17 + (x + 1.5) * 0.4, 0, 0.62);
  k.rod([-1.5, 0.98, 0.56], [-0.7, 1.1, 0.56], 0.09, 0.09, 8, STEEL, true);
  for (const s of both) k.rod([-1.6, 0.75, s * 0.42], [-2.6, 0.5, s * 0.3], 0.05, 0.05, 4, 0.7);
  k.side(
    [
      [-2.0, 0.72],
      [-2.75, 0.62],
      [-2.7, 0.3],
      [-2.0, 0.42],
    ],
    -0.34,
    0.34,
    0.78,
  );
  return k;
}
function m1917Turret() {
  const k = new Kit(PLAIN);
  k.loft(
    circle(0.62, 8, 0.5),
    [
      [0, 1],
      [0.5, 0.86],
      [0.6, 0.62],
    ],
    1,
  );
  k.loft(circle(0.24, 8), [
    [0.58, 1],
    [0.74, 0.9],
    [0.78, 0.5],
  ]);
  k.box(0.14, 0.34, 0.4, 0.6, 0.27, 0, 0.85);
  k.slides = true;
  k.rod([0.62, 0.28, 0], [1.2, 0.28, 0], 0.055, 0.04, 8, STEEL, true);
  return k;
}
/** Two men sit in an open box as high as a table, with a machine gun. */
function carden() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 0.72;
    k.track(
      [
        [0.95, 0.42, 0.22],
        [-0.95, 0.38, 0.2],
        [0.55, 0.16, 0.14],
        [-0.6, 0.16, 0.14],
      ],
      z,
      0.2,
      22,
    );
    for (const x of [0.55, 0.18, -0.2, -0.58]) k.wheel(x, 0.17, z, 0.14, 0.14, s, 0.2);
    k.wheel(0.95, 0.42, z, 0.2, 0.12, s, 0.12).wheel(-0.95, 0.38, z, 0.18, 0.12, s, 0.12);
    k.box(1.9, 0.05, 0.24, 0, 0.68, z, 0.88);
  }
  k.hull([
    [1.18, 0.5, 0.5],
    [0.95, 0.24, 0.56],
    [-1.0, 0.24, 0.6],
    [-1.1, 0.92, 0.6],
    [-0.45, 1.0, 0.62],
    [0.4, 1.08, 0.62],
    [0.62, 0.74, 0.6],
  ]);
  k.box(0.8, 0.04, 1.02, -0.05, 1.06, 0, 0.35);
  // The heads and shoulders of driver and gunner, in the helmets of 1917.
  for (const s of both) {
    k.loft(
      circle(0.17, 6),
      [
        [0.98, 1],
        [1.12, 1.05],
        [1.2, 0.55],
      ],
      "#77704f",
      [-0.12, s * 0.28],
    );
    k.ball(-0.1, 1.3, s * 0.28, 0.1, "#b98563", 1.1);
    k.loft(
      circle(0.19, 9),
      [
        [1.35, 1],
        [1.39, 0.74],
        [1.47, 0.5],
        [1.49, 0.2],
      ],
      0.8,
      [-0.1, s * 0.28],
    );
  }
  k.box(0.36, 0.13, 0.12, 0.42, 1.18, 0.28, STEEL);
  k.rod([0.55, 1.19, 0.28], [1.25, 1.21, 0.28], 0.055, 0.05, 7, "#5f6347", true);
  k.box(0.5, 0.2, 0.9, -1.0, 0.86, 0, 0.7);
  return k;
}
/** Britain's tank from 1925 on: tall, on many small wheels behind a skirt. */
function medium() {
  const k = new Kit(PLAIN);
  for (const s of both) {
    const z = s * 1.1;
    k.track(
      [
        [2.2, 0.62, 0.3],
        [-2.2, 0.6, 0.3],
        [1.7, 0.2, 0.18],
        [-1.7, 0.2, 0.18],
      ],
      z,
      0.42,
      34,
    );
    for (let i = 0; i < 9; i++) k.wheel(1.6 - i * 0.4, 0.22, z, 0.17, 0.3, s, 0.16);
    // The skirt, with doors to get at the springs.
    k.side(
      [
        [2.1, 0.44],
        [2.3, 0.86],
        [-2.35, 0.86],
        [-2.1, 0.44],
      ],
      s * 1.32 - 0.03,
      s * 1.32 + 0.03,
      0.92,
    );
    for (const x of [1.2, 0.2, -0.8]) k.box(0.5, 0.26, 0.03, x, 0.64, s * 1.36, 0.78);
    k.box(4.5, 0.06, 0.5, 0, 0.92, z, 0.86);
  }
  k.hull([
    [2.5, 0.6, 0.86],
    [2.2, 0.4, 0.86],
    [-2.5, 0.4, 0.86],
    [-2.66, 1.4, 0.92],
    [0.9, 1.66, 0.96],
    [1.1, 1.3, 0.94],
    [2.4, 1.05, 0.9],
  ]);
  k.box(0.6, 0.5, 0.62, 1.32, 1.42, 0.38, 0.95).box(0.05, 0.12, 0.36, 1.64, 1.5, 0.38, GLASS);
  for (const s of both) k.rod([0.4, 1.36, s * 0.96], [0.9, 1.36, s * 1.2], 0.05, 0.04, 6, STEEL, true);
  k.rod([-2.4, 1.24, 0.98], [-1.0, 1.24, 0.98], 0.1, 0.1, 8, STEEL, true);
  return k;
}
function mediumTurret() {
  const k = new Kit(PLAIN);
  k.loft(
    mirror([
      [0.85, 0.42],
      [0.55, 0.78],
      [-0.6, 0.78],
      [-0.9, 0.4],
    ]),
    [
      [0, 1],
      [0.5, 1],
      [0.8, 0.8],
      [0.84, 0.7],
    ],
  );
  k.loft(
    circle(0.26, 8),
    [
      [0.8, 1],
      [1.0, 0.92],
    ],
    0.9,
    [-0.3, 0],
  );
  k.box(0.2, 0.36, 0.5, 0.88, 0.36, 0, 0.86);
  k.slides = true;
  k.rod([0.95, 0.36, 0], [2.25, 0.36, 0], 0.07, 0.05, 8, STEEL, true);
  return k;
}
/** A high wheel with spokes, as field guns had before they went behind lorries. */
function spokes(k: Kit, x: number, r: number, z: number, s: number, coat = WOOD) {
  for (let i = 0; i < 14; i++) {
    const [a, b] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2];
    const at = (t: number, far: number): [number, number, number] => [
      x + Math.cos(t) * far,
      r + Math.sin(t) * far,
      z,
    ];
    k.rod(at(a, r - 0.05), at(b, r - 0.05), 0.045, 0.045, 4, coat);
    if (i % 2) k.rod(at(a, 0.08), at(a, r - 0.06), 0.028, 0.022, 4, coat);
  }
  k.rod([x, r, z - s * 0.06], [x, r, z + s * 0.12], 0.1, 0.07, 8, STEEL, true);
}
/** An 18-pounder, or the French 75 with its long thin barrel over a longer slide. */
function field(long: number, r: number, thick: number, french: boolean) {
  const k = new Kit(PLAIN);
  for (const s of both) spokes(k, 0, r, s * 0.8, s, french ? "#6f6644" : "#77704f");
  k.rod([0, r, -0.8], [0, r, 0.8], 0.06, 0.06, 6, 0.75);
  // A single trail: a tube under the British gun, two cheeks that close behind on the French one.
  if (french) for (const s of both) k.rod([0.1, r, s * 0.24], [-2.3, 0.2, s * 0.1], 0.07, 0.05, 5, 0.86);
  else k.rod([0.1, r, 0], [-2.5, 0.2, 0], 0.11, 0.08, 7, 0.86);
  k.box(0.12, 0.3, 0.34, french ? -2.35 : -2.55, 0.18, 0, 0.7);
  k.side(
    [
      [0.3, 0.34],
      [0.36, r + 0.12],
      [0.2, r + 0.72],
      [0.16, r + 0.72],
      [0.32, r + 0.12],
      [0.26, 0.34],
    ],
    -0.72,
    0.72,
    0.95,
  );
  k.box(1.1, 0.16, 0.2, -0.1, r + 0.18, 0, 0.82);
  for (const s of both) k.box(0.3, 0.05, 0.26, -0.7, r - 0.06, s * 0.36, 0.8);
  k.slides = true;
  const y = r + 0.32;
  k.box(0.32, 0.24, 0.24, -0.62, y, 0, STEEL);
  k.rod([-0.5, y, 0], [0.5, y + 0.03, 0], thick * 1.35, thick * 1.2, 8, 0.8);
  k.rod([0.5, y + 0.03, 0], [long - 0.62, y + 0.09, 0], thick * 1.1, thick * 0.8, 8, 0.76, true);
  // The recoil spring lies on top of the British barrel, and below the French one.
  const up = french ? -0.16 : 0.15;
  k.rod([-0.3, y + up, 0], [french ? 1.35 : 0.95, y + up + 0.05, 0], 0.07, 0.06, 7, 0.84, true);
  return k;
}
/** The one-pounder that the infantry carried about against machine guns. Nothing better against tanks was at hand. */
function gun37() {
  const k = new Kit(PLAIN);
  for (const [x, z] of [
    [0.55, 0],
    [-0.75, 0.42],
    [-0.75, -0.42],
  ])
    k.rod([0, 0.52, 0], [x, 0.03, z], 0.045, 0.035, 5, 0.8);
  k.box(0.3, 0.18, 0.2, 0, 0.58, 0, 0.86);
  k.slides = true;
  k.box(0.24, 0.16, 0.16, -0.26, 0.72, 0, STEEL);
  k.rod([-0.2, 0.72, 0], [0.72, 0.75, 0], 0.065, 0.045, 8, STEEL, true);
  return k;
}
/** The Liberty lorry of 1917, still what the army had: a square bonnet, solid tyres and a canvas top. */
function libertyTruck() {
  const k = new Kit(PLAIN);
  for (const [x, twin] of [
    [1.95, false],
    [-1.75, true],
  ] as const)
    for (const s of both) {
      const z = s * 0.82;
      k.wheel(x, 0.5, z, 0.5, twin ? 0.34 : 0.18, s, 0.16, "#7a7350");
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        k.rod(
          [x, 0.5, z + s * (twin ? 0.2 : 0.12)],
          [x + Math.cos(a) * 0.36, 0.5 + Math.sin(a) * 0.36, z + s * (twin ? 0.2 : 0.12)],
          0.04,
          0.03,
          4,
          0.6,
        );
      }
    }
  k.box(6.0, 0.2, 0.74, -0.25, 0.82, 0, RUBBER);
  k.hull([
    [2.55, 0.8, 0.42],
    [2.55, 1.6, 0.42],
    [2.4, 1.68, 0.4],
    [1.35, 1.72, 0.44],
    [1.35, 0.8, 0.46],
  ]);
  k.box(0.08, 0.72, 0.8, 2.6, 1.2, 0, STEEL).box(0.1, 0.14, 1.6, 2.82, 0.72, 0, 0.7);
  for (const s of both) {
    k.rod([2.5, 1.36, s * 0.62], [2.66, 1.36, s * 0.62], 0.13, 0.15, 8, "#d8d2b8", true);
    k.box(1.2, 0.05, 0.3, 1.95, 1.08, s * 0.82, 0.9);
  }
  // An open cab: a seat, a wheel, a roof of canvas on four posts.
  k.box(0.7, 0.4, 1.5, 0.55, 1.2, 0, 0.72).box(0.12, 0.5, 1.5, 0.24, 1.6, 0, 0.7);
  k.rod([1.24, 1.5, 0.36], [1.12, 1.66, 0.36], 0.22, 0.22, 9, RUBBER, true);
  for (const x of [1.3, 0.2])
    for (const s of both) k.rod([x, 1.1, s * 0.8], [x, 2.3, s * 0.78], 0.03, 0.03, 4, STEEL);
  k.box(1.35, 0.07, 1.7, 0.72, 2.32, 0, "#8d8660");
  bed(k, -3.2, 0.1, 1.08, 1.0);
  tilt(k, -3.15, 0.05, 1.4, 2.62, 0.98, "#a29a70", "#857d58");
  return k;
}
/** The Ford AA, of which Canada built its own: farmers and dairies had more of them than any army, and lent them. */
function fordAA() {
  const k = new Kit(PLAIN);
  for (const [x, twin] of [
    [1.75, false],
    [-1.55, true],
  ] as const)
    for (const s of both) k.wheel(x, 0.42, s * 0.74, 0.42, twin ? 0.3 : 0.16, s, 0.2, "#3f4038");
  k.box(4.9, 0.14, 0.6, -0.2, 0.68, 0, RUBBER);
  k.hull(
    [
      [2.15, 0.66, 0.36],
      [2.15, 1.3, 0.36],
      [1.0, 1.42, 0.46],
      [1.0, 0.66, 0.46],
    ],
    0.95,
  );
  k.box(0.05, 0.56, 0.6, 2.18, 1.0, 0, STEEL).box(0.08, 0.07, 1.5, 2.42, 0.58, 0, STEEL);
  for (const s of both) {
    k.rod([2.2, 1.12, s * 0.5], [2.36, 1.12, s * 0.5], 0.12, 0.14, 8, "#d8d2b8", true);
    k.box(1.1, 0.05, 0.3, 1.7, 0.9, s * 0.74, RUBBER);
  }
  // A closed cab with a visor, and a body of planks with stakes.
  k.box(1.0, 1.24, 1.3, 0.5, 1.36, 0, 0.95).box(1.2, 0.08, 1.4, 0.54, 2.02, 0, 0.72);
  k.box(0.03, 0.42, 1.06, 1.01, 1.7, 0, GLASS);
  for (const s of both) k.box(0.6, 0.42, 0.03, 0.52, 1.7, s * 0.66, GLASS);
  k.box(2.8, 0.1, 1.7, -1.45, 1.02, 0, WOOD);
  for (const s of both) {
    for (const x of [-0.15, -1.0, -1.9, -2.8]) k.box(0.07, 0.72, 0.05, x, 1.38, s * 0.82, WOOD);
    for (const y of [1.22, 1.44, 1.66]) k.box(2.8, 0.12, 0.04, -1.45, y, s * 0.84, "#8a7350");
  }
  for (const x of [-0.1, -2.82])
    for (const y of [1.22, 1.44, 1.66]) k.box(0.04, 0.12, 1.66, x, y, 0, "#8a7350");
  // Boxes and sacks.
  k.box(0.8, 0.42, 0.9, -0.75, 1.3, 0.1, "#7c6a48").box(0.9, 0.5, 1.1, -1.95, 1.34, -0.05, "#8d8262");
  return k;
}
/** A scouting car as the Mechanized Force had them: the frame of a big saloon under thin plates, with an open turret. */
function scoutCar() {
  const k = new Kit(PLAIN);
  for (const x of [1.6, -1.6]) for (const s of both) k.wheel(x, 0.42, s * 0.8, 0.42, 0.2, s, 0.3, "#8d8a6c");
  k.hull([
    [2.35, 0.62, 0.44],
    [2.3, 1.16, 0.44],
    [1.0, 1.3, 0.62],
    [0.6, 1.86, 0.66],
    [-0.9, 1.86, 0.66],
    [-1.3, 1.4, 0.7],
    [-2.4, 1.3, 0.66],
    [-2.45, 0.6, 0.66],
  ]);
  k.box(0.04, 0.12, 0.8, 0.86, 1.62, 0, GLASS);
  for (const s of both) {
    k.box(1.0, 0.06, 0.32, 1.6, 0.96, s * 0.8, 0.86).box(1.0, 0.06, 0.32, -1.6, 0.96, s * 0.82, 0.86);
    k.box(1.7, 0.06, 0.24, 0, 0.62, s * 0.8, 0.7);
    k.rod([2.2, 1.04, s * 0.6], [2.36, 1.04, s * 0.6], 0.12, 0.14, 8, "#d8d2b8", true);
  }
  k.rod([-2.42, 0.95, 0], [-2.58, 0.95, 0], 0.4, 0.4, 10, RUBBER, true);
  return k;
}
function scoutCarTurret() {
  const k = new Kit(PLAIN);
  k.loft(circle(0.5, 8, 0.5), [
    [0, 1],
    [0.34, 0.92],
  ]);
  k.box(0.7, 0.02, 0.7, 0, 0.35, 0, 0.3);
  k.slides = true;
  k.rod([0.3, 0.42, 0], [1.1, 0.44, 0], 0.045, 0.03, 6, STEEL, true);
  return k;
}

/** Struts between two wings, and the wires that cross between them. */
function struts(k: Kit, x: number, z: number, low: number, high: number, deep: number, step = 0) {
  for (const s of both) {
    for (const dx of [0, -deep])
      k.rod([x + dx, low, s * z], [x + dx + step, high, s * z], 0.045, 0.045, 4, "#d9d3bd");
    k.rod([x, low, s * z], [x - deep + step, high, s * z], 0.012, 0.012, 3, STEEL);
  }
}
/** Two wheels on their legs under the nose. */
function legs(k: Kit, x: number, z: number, y: number, r: number, from: number) {
  for (const s of both) {
    k.rod([x, from, s * 0.4], [x, y, s * z], 0.05, 0.04, 5, STEEL);
    k.rod([x - 0.8, from, s * 0.4], [x, y, s * z], 0.04, 0.03, 4, STEEL);
    k.wheel(x, y, s * z, r, 0.14, s, 0.32, 0.8);
  }
  k.rod([x, y, -z], [x, y, z], 0.03, 0.03, 4, STEEL);
}
const YELLOW = "#d9a62e";
const OLIVE = "#5f6340";
/** Red and white stripes behind a blue one, as on the rudders of the Army from 1927 on. */
function stripes(k: Kit, x: number, y0: number, y1: number, long: number) {
  k.box(long * 0.3, y1 - y0, 0.11, x, (y0 + y1) / 2, 0, "#2f4a86");
  for (let i = 0; i < 7; i++) {
    const high = (y1 - y0) / 7;
    k.box(long * 0.7, high, 0.11, x - long * 0.5, y0 + (i + 0.5) * high, 0, i % 2 ? "#efe9da" : "#b5322a");
  }
}
/** The chief fighter of the Army Air Corps: short, round and quick, with yellow wings. */
function p12() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [2.45, 0, 0.42, 0.42],
      [2.1, 0, 0.56, 0.56],
      [0.8, 0.04, 0.6, 0.52],
      [-0.6, 0.1, 0.52, 0.42],
      [-2.2, 0.16, 0.28, 0.2],
      [-3.2, 0.2, 0.1, 0.07],
    ],
    10,
    OLIVE,
  );
  // Nine cylinders stand out bare round the nose.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const [y, z] = [Math.cos(a), Math.sin(a)];
    k.rod([2.2, y * 0.34, z * 0.34], [2.2, y * 0.74, z * 0.74], 0.11, 0.09, 6, "#6b6a63", true);
  }
  k.rod([2.45, 0, 0], [2.8, 0, 0], 0.2, 0.06, 8, STEEL);
  blades(k, 2.7, 0, 1.35, 2);
  const top: Parameters<typeof panel>[1][] = [
    [1.5, 0.05, 0.98, 0, 0.14],
    [1.35, 0.1, 1.0, 4.1, 0.1],
    [0.95, 0.35, 1.0, 4.56, 0.04],
  ];
  panel(k, top[0], top[1], YELLOW);
  panel(k, top[1], top[2], YELLOW);
  panel(k, [0.75, -0.45, -0.42, 0.3, 0.12], [0.6, -0.4, -0.36, 3.6, 0.08], YELLOW);
  panel(k, [0.6, -0.4, -0.36, 3.6, 0.08], [0.3, -0.2, -0.36, 4.0, 0.03], YELLOW);
  onWings(k, top[0], top[1], starDisc(0.5, 0.7, 3.4));
  struts(k, 0.5, 2.7, -0.36, 0.96, 0.75, 0.68);
  for (const s of both) k.rod([0.9, 0.5, s * 0.3], [0.8, 0.94, s * 0.5], 0.035, 0.035, 4, "#d9d3bd");
  k.box(0.6, 0.05, 0.36, -0.35, 0.58, 0, RUBBER).ball(-0.35, 0.74, 0, 0.14, "#5a4030");
  k.box(0.05, 0.22, 0.34, 0.02, 0.68, 0, GLASS);
  k.hull(
    [
      [-0.68, 0.5, 0.2],
      [-0.72, 0.84, 0.12],
      [-2.0, 0.42, 0.1],
    ],
    OLIVE,
  );
  legs(k, 1.25, 0.8, -1.05, 0.34, -0.3);
  panel(k, [-2.2, -3.0, 0.24, 0.06, 0.08], [-2.45, -2.95, 0.24, 1.35, 0.04], YELLOW);
  k.side(
    [
      [-2.1, 0.3],
      [-2.6, 1.1],
      [-2.8, 1.1],
      [-2.8, 0.2],
    ],
    -0.04,
    0.04,
    OLIVE,
  );
  stripes(k, -2.88, 0.12, 1.1, 0.5);
  return k;
}
/** The Army's bomber: two engines between two great wings, and five men mostly in the open air. */
function keystone() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [6.6, -0.1, 0.5, 0.42],
      [6.2, 0, 0.78, 0.62],
      [2.5, 0.05, 0.9, 0.7],
      [-2.5, 0.15, 0.75, 0.55],
      [-6.0, 0.35, 0.38, 0.28],
      [-7.8, 0.45, 0.16, 0.1],
    ],
    8,
    OLIVE,
  );
  // A gunner in the nose, two pilots, and one more gunner behind the wings.
  for (const [x, z, y] of [
    [5.9, 0, 0.8],
    [4.2, 0.32, 0.94],
    [4.2, -0.32, 0.94],
    [-2.7, 0, 0.92],
  ]) {
    k.box(0.7, 0.06, 0.5, x, y, z, RUBBER).ball(x, y + 0.2, z, 0.16, "#5a4030");
  }
  for (const [x, way] of [
    [6.1, 1],
    [-3.0, -1],
  ])
    k.rod([x, 1.1, 0.12], [x + way * 0.9, 1.25, 0.12], 0.035, 0.03, 4, STEEL);
  k.box(0.06, 0.3, 1.0, 4.65, 1.1, 0, GLASS);
  const wing = (y: number) => {
    const [a, b, c]: Parameters<typeof panel>[1][] = [
      [2.9, 0.1, y, 0.3, 0.32],
      [2.9, 0.1, y + 0.12, 9.9, 0.24],
      [2.3, 0.6, y + 0.13, 11.4, 0.08],
    ];
    panel(k, a, b, YELLOW);
    panel(k, b, c, YELLOW);
    return [a, b] as const;
  };
  wing(-0.55);
  const [a, b] = wing(1.95);
  onWings(k, a, b, starDisc(1.05, 1.5, 8.7));
  for (const z of [2.6, 6.2, 9.2]) struts(k, 2.4, z, -0.5, 2.05, 1.7);
  for (const s of both) {
    const z = s * 2.6;
    k.tube(
      [
        [3.9, 0.72, 0.42, 0.42],
        [3.4, 0.72, 0.5, 0.5],
        [1.0, 0.72, 0.4, 0.36],
        [-0.4, 0.72, 0.1, 0.1],
      ],
      8,
      OLIVE,
      z,
    );
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * Math.PI * 2;
      const [dy, dz] = [Math.cos(t), Math.sin(t)];
      k.rod(
        [3.65, 0.72 + dy * 0.3, z + dz * 0.3],
        [3.65, 0.72 + dy * 0.74, z + dz * 0.74],
        0.12,
        0.1,
        5,
        "#6b6a63",
        true,
      );
    }
    for (const t of [0.5, 0.5 + Math.PI])
      k.rod([4.1, 0.72, z], [4.08, 0.72 + Math.cos(t) * 1.6, z + Math.sin(t) * 1.6], 0.12, 0.06, 4, STEEL);
    for (const dx of [0, -1.4]) k.rod([2.2 + dx, -0.6, z], [1.7, -1.75, z], 0.08, 0.07, 5, STEEL);
    k.wheel(1.7, -1.8, z, 0.62, 0.3, s, 0.34, 0.8);
  }
  panel(k, [-5.7, -7.5, 0.7, 0.2, 0.18], [-6.2, -7.4, 0.7, 3.7, 0.08], YELLOW);
  k.side(
    [
      [-5.6, 0.7],
      [-6.6, 2.6],
      [-7.1, 2.6],
      [-7.1, 0.5],
    ],
    -0.06,
    0.06,
    OLIVE,
  );
  stripes(k, -7.3, 0.4, 2.6, 1.0);
  return k;
}
const SILVER = "#b9bfbd";
/** The fighter of the RCAF, and in the summer of 1931 its display team as well. */
function siskin() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [2.95, 0, 0.36, 0.36],
      [2.5, 0, 0.5, 0.48],
      [0.8, 0.05, 0.66, 0.46],
      [-0.8, 0.1, 0.6, 0.4],
      [-2.8, 0.18, 0.32, 0.2],
      [-4.2, 0.22, 0.12, 0.07],
    ],
    9,
    SILVER,
  );
  // Two rows of seven cylinders.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const [y, z, x] = [Math.cos(a), Math.sin(a), i % 2 ? 2.62 : 2.3];
    k.rod([x, y * 0.36, z * 0.36], [x, y * 0.68, z * 0.68], 0.1, 0.08, 5, "#55544e", true);
  }
  k.rod([2.95, 0, 0], [3.3, 0, 0], 0.2, 0.05, 8, STEEL);
  blades(k, 3.15, 0, 1.45, 2);
  const [a, b, c]: Parameters<typeof panel>[1][] = [
    [1.8, 0.0, 1.22, 0, 0.17],
    [1.75, 0.05, 1.34, 4.5, 0.13],
    [1.3, 0.4, 1.35, 5.05, 0.05],
  ];
  panel(k, a, b, SILVER);
  panel(k, b, c, SILVER);
  // The lower wing is hardly half as large, and one strut like a V goes up from it.
  panel(k, [0.7, -0.2, -0.42, 0.3, 0.12], [0.6, -0.15, -0.3, 3.7, 0.08], SILVER);
  onWings(k, a, b, roundel(0.7, 0.9, 3.7));
  for (const s of both) {
    k.rod([0.25, -0.33, s * 3.0], [1.5, 1.28, s * 3.2], 0.045, 0.045, 4, "#d9d3bd");
    k.rod([0.25, -0.33, s * 3.0], [0.3, 1.28, s * 3.2], 0.045, 0.045, 4, "#d9d3bd");
    for (const x of [1.4, 0.4]) k.rod([x, 0.55, s * 0.32], [x + 0.1, 1.2, s * 0.6], 0.035, 0.035, 4, STEEL);
  }
  k.box(0.6, 0.05, 0.36, -0.5, 0.7, 0, RUBBER).ball(-0.5, 0.86, 0, 0.14, "#5a4030");
  k.box(0.05, 0.22, 0.34, -0.1, 0.82, 0, GLASS);
  onSides(k, flank(0.36, -1.8, 0.14), 0.36, 0.1, -1.8);
  legs(k, 1.5, 0.85, -1.4, 0.38, -0.35);
  panel(k, [-3.0, -4.0, 0.3, 0.06, 0.1], [-3.2, -3.95, 0.3, 1.6, 0.05], SILVER);
  k.side(
    [
      [-2.9, 0.36],
      [-3.5, 1.35],
      [-4.1, 1.35],
      [-4.4, 0.15],
    ],
    -0.045,
    0.045,
    SILVER,
  );
  return k;
}
/** For the army: it looks for guns, drops small bombs, and picks up messages with a hook. */
function atlas() {
  const k = new Kit(PLAIN);
  k.tube(
    [
      [3.3, 0, 0.36, 0.36],
      [2.8, 0, 0.52, 0.5],
      [1.0, 0.05, 0.72, 0.52],
      [-1.2, 0.1, 0.66, 0.46],
      [-3.4, 0.2, 0.34, 0.22],
      [-4.9, 0.26, 0.12, 0.07],
    ],
    9,
    SILVER,
  );
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const [y, z, x] = [Math.cos(a), Math.sin(a), i % 2 ? 2.95 : 2.62];
    k.rod([x, y * 0.36, z * 0.36], [x, y * 0.7, z * 0.7], 0.1, 0.08, 5, "#55544e", true);
  }
  k.rod([3.3, 0, 0], [3.65, 0, 0], 0.2, 0.05, 8, STEEL);
  blades(k, 3.5, 0, 1.6, 2);
  const [a, b, c]: Parameters<typeof panel>[1][] = [
    [2.0, 0.2, 1.4, 0, 0.18],
    [1.5, -0.2, 1.5, 5.4, 0.14],
    [1.0, 0.1, 1.5, 6.03, 0.05],
  ];
  panel(k, a, b, SILVER);
  panel(k, b, c, SILVER);
  panel(k, [1.0, -0.6, -0.5, 0.4, 0.14], [0.6, -0.8, -0.35, 5.0, 0.08], SILVER);
  onWings(k, a, b, roundel(0.8, 0.75, 4.4));
  struts(k, 0.7, 3.9, -0.38, 1.44, 1.05, 0.75);
  for (const [x, y] of [
    [-0.2, 0.78],
    [-1.4, 0.74],
  ])
    k.box(0.62, 0.05, 0.42, x, y, 0, RUBBER).ball(x, y + 0.18, 0, 0.15, "#5a4030");
  k.rod([-1.7, 0.95, 0], [-2.5, 1.2, 0], 0.035, 0.03, 4, STEEL);
  onSides(k, flank(0.4, -2.5, 0.16), 0.36, 0.1, -2.5);
  legs(k, 1.6, 0.95, -1.5, 0.42, -0.4);
  panel(k, [-3.6, -4.7, 0.36, 0.06, 0.12], [-3.85, -4.65, 0.36, 1.9, 0.05], SILVER);
  k.side(
    [
      [-3.5, 0.42],
      [-4.2, 1.6],
      [-4.8, 1.6],
      [-5.1, 0.2],
    ],
    -0.045,
    0.045,
    SILVER,
  );
  return k;
}

export const NORTH = {
  m1917: m1917(),
  m1917Turret: m1917Turret(),
  carden: carden(),
  medium: medium(),
  mediumTurret: mediumTurret(),
  pounder18: field(2.34, 0.71, 0.085, false),
  french75: field(2.72, 0.67, 0.07, true),
  gun37: gun37(),
  libertyTruck: libertyTruck(),
  fordAA: fordAA(),
  scoutCar: scoutCar(),
  scoutCarTurret: scoutCarTurret(),
  trooper: mounted("slouch"),
  dragoon: mounted("bowl"),
  p12: p12(),
  keystone: keystone(),
  siskin: siskin(),
  atlas: atlas(),
};
export const NORTH_MOUNTS: Record<string, Mount> = {
  m1917: { x: 0.15, y: 1.48, muzzle: 1.2, rise: 0.28 },
  medium: { x: -0.25, y: 1.62, muzzle: 2.25, rise: 0.36 },
  scoutCar: { x: -0.2, y: 1.84, muzzle: 1.1, rise: 0.42 },
  pounder18: { x: 0, y: 0, muzzle: 1.72, rise: 1.12 },
  french75: { x: 0, y: 0, muzzle: 2.1, rise: 1.08 },
  gun37: { x: 0, y: 0, muzzle: 0.72, rise: 0.75 },
};
