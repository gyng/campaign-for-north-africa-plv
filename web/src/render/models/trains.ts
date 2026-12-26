// Locomotives and wagons, in metres. They face +x, stand on the rails at y = 0, and their middle is at x = 0.
// Wheel arrangements and rough sizes follow the real classes. Colours are the usual ones of each railway: for most of
// these engines we know no picture in colour from the year.
import { type Coat, Kit, STEEL } from "./kit.ts";

const BLACK = "#262523";
const SOOT = "#1b1a19";
const RED = "#8e2f22";
const GREY = "#4c4e4d";

type Engine = {
  /** Wheels before, under and behind the boiler, on each side. */
  lead: number;
  drive: number;
  trail: number;
  /** Radius of a driving wheel. */
  wheel: number;
  /** Radius of the boiler, and the height of its middle. */
  boiler: [r: number, y: number];
  paint?: Coat;
  wheels?: Coat;
  /** Plates beside the chimney that lift the smoke. */
  ears?: boolean;
  /** Water in tanks beside the boiler, and no tender. */
  tanks?: boolean;
  /** A lamp on the smokebox, and a grid that pushes cattle off the line. */
  lamp?: boolean;
  grid?: boolean;
  /** Half the width of the cab. */
  wide?: number;
  /** A diesel, and how long it is: a box with a cab at each end. It has no boiler. */
  diesel?: number;
};
export const LONG = (e: Engine) =>
  e.diesel ?? 2 + e.lead * 1.05 + e.drive * (e.wheel * 2 + 0.14) + e.trail * 1.2;

/** A diesel with a cab at both ends, on two bogies. */
function diesel({ diesel: long = 16, paint = "#7e2a24", wheel, drive }: Engine) {
  const kit = new Kit();
  const half = long / 2;
  for (const end of [1, -1])
    for (let k = 0; k < drive; k++)
      for (const s of [1, -1])
        kit.wheel(end * (half - 2.6 - k * (wheel * 2 + 0.55)), wheel, s * 0.8, wheel, 0.16, s, 0.14, GREY);
  kit.box(long - 1, 0.5, 2.5, 0, 1.12, 0, SOOT);
  kit.box(3, 0.7, 2.3, 0, 0.75, 0, SOOT);
  // The body: a plain lower part, a pale band, and windows and grilles above it.
  kit.box(long - 1.6, 1.15, 2.96, 0, 1.92, 0, paint);
  kit.box(long - 1.6, 0.16, 3.0, 0, 2.55, 0, "#d9cfb4");
  kit.box(long - 2.6, 0.95, 2.9, 0, 3.08, 0, paint);
  vault(kit, -half + 1.25, half - 1.25, 1.45, 3.54, 0.42, "#6d6c67");
  for (const end of [1, -1]) {
    const x = end * (half - 0.8);
    kit.hull(
      [
        [x - end * 0.9, 1.35, 1.42],
        [x, 1.35, 1.4],
        [x + end * 0.25, 2.5, 1.36],
        [x - end * 0.45, 3.6, 1.24],
        [x - end * 0.9, 3.6, 1.32],
      ],
      paint,
    );
    // The windscreen lies on the slope of the front.
    kit.hull(
      [
        [x + end * 0.2, 2.66, 1.12],
        [x - end * 0.32, 3.48, 1.02],
        [x - end * 0.5, 3.4, 1.02],
        [x + end * 0.02, 2.6, 1.12],
      ],
      "#20262a",
    );
    kit.box(0.14, 0.45, 2.6, end * (half - 0.45), 1.05, 0, SOOT);
    for (const s of [1, -1]) {
      kit.rod([end * (half - 0.5), 1.05, s * 0.85], [end * half, 1.05, s * 0.85], 0.2, 0.22, 8, STEEL);
      kit.box(0.1, 0.24, 0.24, end * (half - 0.55), 1.75, s * 1.0, "#ece6cf");
      kit.box(0.7, 0.6, 0.05, end * (half - 2.1), 3.1, s * 1.46, "#20262a");
    }
  }
  for (const s of [1, -1])
    for (const x of [-0.24, -0.08, 0.08, 0.24])
      kit.box(long * 0.1, 0.55, 0.05, x * long, 3.1, s * 1.46, "#4d4b47");
  kit.box(1.4, 0.2, 0.8, 0, 4.0, 0, SOOT);
  return kit.done();
}
function engine(e: Engine) {
  if (e.diesel) return diesel(e);
  const kit = new Kit();
  const { paint = BLACK, wheels = GREY, wide = 1.4 } = e;
  const [r, y] = e.boiler;
  const [front, back] = [LONG(e) / 2, -LONG(e) / 2];
  const deck = Math.min(e.wheel * 2 + 0.1, y - r * 0.55);
  // Wheels, with the rod that joins the big ones.
  let x = front - 1.15;
  const axle = (r: number, step: number) => {
    x -= step / 2;
    for (const s of [1, -1]) kit.wheel(x, r, s * 0.8, r, 0.16, s, 0.14, wheels);
    x -= step / 2;
    return x + step / 2;
  };
  for (let k = 0; k < e.lead; k++) axle(0.44, 1.05);
  const spots = Array.from({ length: e.drive }, () => axle(e.wheel, e.wheel * 2 + 0.14));
  for (let k = 0; k < e.trail; k++) axle(0.52, 1.2);
  const [one, last] = [spots[0], spots[spots.length - 1]];
  for (const s of [1, -1]) {
    kit.box(one - last + 0.3, 0.13, 0.07, (one + last) / 2, e.wheel * 0.72, s * 1.0, STEEL);
    // Cylinder and piston.
    kit.box(1.05, 0.62, 0.5, front - 1.35, e.wheel + 0.12, s * 1.08, paint);
    kit.box(
      front - 1.8 - (one - 0.5),
      0.09,
      0.07,
      (front - 1.8 + one - 0.5) / 2,
      e.wheel + 0.05,
      s * 1.06,
      STEEL,
    );
    kit.box(LONG(e) - 2.4, 0.08, 0.55, (front + back) / 2 + 0.6, deck, s * 1.1, paint);
    kit.rod([front - 0.1, 1.02, s * 0.85], [front + 0.3, 1.02, s * 0.85], 0.17, 0.2, 8, STEEL);
  }
  kit.box(LONG(e) - 0.4, 0.42, 1.0, 0, 0.95, 0, SOOT);
  kit.box(0.14, 0.5, 2.5, front - 0.1, 1.02, 0, RED);
  // Boiler, smokebox and firebox.
  const cab = back + 1.9;
  kit.rod([cab, y, 0], [front - 0.75, y, 0], r, r, 12, paint);
  kit.rod([front - 2.1, y, 0], [front - 0.55, y, 0], r * 1.05, r * 1.05, 12, SOOT, true);
  kit.rod([front - 0.55, y, 0], [front - 0.42, y, 0], r * 0.82, r * 0.6, 12, SOOT);
  kit.box(1.9, r * 1.5, Math.min(r * 1.9, 2.2), cab + 0.9, y - r * 0.55, 0, paint);
  for (let k = 1; k < 4; k++) {
    const at = cab + ((front - 2.3 - cab) * k) / 4;
    kit.rod([at, y, 0], [at + 0.07, y, 0], r * 1.025, r * 1.025, 12, "#3b3936", true);
  }
  const top = y + r;
  const funnel = Math.min(4.15 - top, 0.95);
  kit.rod([front - 1.35, top - 0.15, 0], [front - 1.35, top + funnel, 0], 0.26, 0.33, 9, SOOT);
  for (const [at, wide] of [
    [0.36, 0.36],
    [0.62, 0.32],
  ])
    kit.ball(cab + (front - cab) * at, top, 0, wide, paint, 1.1);
  // The cab: a front with windows, two sides, and a roof that is a little round.
  const roof = Math.min(top + 0.75, 3.75);
  for (const s of [1, -1]) {
    kit.box(1.75, 1.15, 0.07, back + 1.0, deck + 0.6, s * wide, paint);
    kit.box(0.35, roof - deck - 1.1, 0.07, back + 1.7, (roof + deck + 1.15) / 2, s * wide, paint);
    kit.box(0.2, roof - deck - 1.1, 0.07, back + 0.25, (roof + deck + 1.15) / 2, s * wide, paint);
  }
  kit.box(0.08, roof - deck, wide * 2, back + 1.88, (roof + deck) / 2, 0, paint);
  vault(kit, back - 0.1, back + 2.1, wide + 0.12, roof, 0.28, SOOT);
  if (e.ears) for (const s of [1, -1]) kit.box(1.5, 1.35, 0.06, front - 1.1, y + 0.35, s * (r + 0.42), paint);
  if (e.tanks)
    for (const s of [1, -1])
      kit.box(front - 2.4 - cab, 1.25, 0.6, (front - 2.4 + cab) / 2, deck + 0.68, s * 1.08, paint);
  if (e.lamp) kit.rod([front - 0.6, top + 0.12, 0], [front - 0.2, top + 0.12, 0], 0.2, 0.24, 8, "#d8cfae");
  if (e.grid)
    kit.hull(
      [
        [front + 0.75, 0.2, 0.15],
        [front, 0.2, 1.15],
        [front, 0.85, 1.05],
      ],
      SOOT,
    );
  return kit.done();
}
/** A roof that is part of a round, from one end to the other. */
function vault(kit: Kit, x0: number, x1: number, half: number, y: number, up: number, coat: Coat) {
  const ribs = [1, 0.62, 0.22, -0.22, -0.62, -1].map((t): [number, number] => [
    y + up * (1 - t * t),
    t * half,
  ]);
  for (let k = 1; k < ribs.length; k++) {
    const [[ya, za], [yb, zb]] = [ribs[k - 1], ribs[k]];
    kit.quad([x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], coat);
  }
  for (let k = 1; k < ribs.length - 1; k++) {
    const [[ya, za], [yb, zb], [yc, zc]] = [ribs[0], ribs[k], ribs[k + 1]];
    kit.tri([x1, ya, za], [x1, yc, zc], [x1, yb, zb], coat);
    kit.tri([x0, ya, za], [x0, yb, zb], [x0, yc, zc], coat);
  }
}
/** The frame and wheels of a wagon: two axles, or a bogie at each end. */
function under(kit: Kit, long: number, bogies: boolean) {
  const spots = bogies
    ? [-1, 1].flatMap((s) => [s * (long / 2 - 2.3), s * (long / 2 - 0.9)])
    : [-long * 0.28, long * 0.28];
  for (const x of spots) for (const s of [1, -1]) kit.wheel(x, 0.46, s * 0.78, 0.46, 0.14, s, 0.16, GREY);
  kit.box(long, 0.24, 1.9, 0, 1.02, 0, SOOT);
  for (const x of [-1, 1])
    for (const s of [1, -1])
      kit.rod(
        [x * (long / 2 - 0.05), 1.02, s * 0.85],
        [x * (long / 2 + 0.28), 1.02, s * 0.85],
        0.14,
        0.17,
        6,
        STEEL,
      );
}
function tender(long: number, paint: Coat, wheels: Coat = GREY, coal = "#1d1c1c") {
  const kit = new Kit();
  under(kit, long, long > 6.5);
  for (const s of [1, -1]) kit.wheel(0, 0.46, s * 0.78, 0.46, 0.14, s, 0.16, wheels);
  kit.box(long - 0.2, 1.5, 2.7, 0, 1.85, 0, paint);
  kit.box(long * 0.62, 0.45, 2.5, long * 0.14, 2.8, 0, paint);
  kit.loft(
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ],
    [
      [3.0, 1.15],
      [3.45, 0.4],
    ],
    coal,
    [long * 0.14, 0],
  );
  return kit.done();
}

type Stock = { long: number; body: string; roof: string; bogies?: boolean };
/** A covered wagon, with boards, a sliding door on each side and iron ribs. */
function van({ long, body, roof, bogies = false }: Stock) {
  const kit = new Kit();
  under(kit, long, bogies);
  kit.box(long - 0.1, 2.15, 2.6, 0, 2.2, 0, body);
  vault(kit, -long / 2, long / 2, 1.42, 3.27, 0.42, roof);
  for (const s of [1, -1]) {
    kit.box(1.7, 1.95, 0.08, 0, 2.18, s * 1.33, body);
    for (const x of [-0.88, 0.88]) kit.box(0.08, 2.1, 0.12, x, 2.2, s * 1.33, SOOT);
    for (const x of [-long / 2 + 0.12, long / 2 - 0.12]) kit.box(0.1, 2.1, 0.08, x, 2.2, s * 1.33, SOOT);
    kit.box(long - 0.1, 0.07, 0.06, 0, 1.7, s * 1.32, SOOT);
  }
  return kit.done();
}
/** An open wagon, with coal in it or empty. */
function open({ long, body, bogies = false }: Stock, full: boolean) {
  const kit = new Kit();
  under(kit, long, bogies);
  for (const s of [1, -1]) {
    kit.box(long - 0.1, 1.1, 0.1, 0, 1.7, s * 1.3, body);
    kit.box(0.1, 1.1, 2.6, s * (long / 2 - 0.1), 1.7, 0, body);
    for (const x of [-long * 0.3, 0, long * 0.3]) kit.box(0.09, 1.1, 0.16, x, 1.7, s * 1.3, SOOT);
  }
  kit.box(long - 0.3, 0.1, 2.5, 0, full ? 1.9 : 1.25, 0, full ? "#201f1f" : "#5e4c39");
  if (full)
    for (const x of [-long * 0.24, long * 0.24])
      kit.loft(
        [
          [long * 0.22, 1.1],
          [-long * 0.22, 1.1],
          [-long * 0.22, -1.1],
          [long * 0.22, -1.1],
        ],
        [
          [1.9, 1],
          [2.5, 0.35],
        ],
        "#242323",
        [x, 0],
      );
  return kit.done();
}
/** A flat wagon with stores under canvas, or with a tank. */
function flat({ long, bogies = false }: Stock, load: "stores" | "tank" | null) {
  const kit = new Kit();
  under(kit, long, bogies);
  kit.box(long, 0.12, 2.6, 0, 1.2, 0, "#66523c");
  if (load === "stores") {
    kit.loft(
      [
        [long * 0.4, 1.15],
        [-long * 0.4, 1.15],
        [-long * 0.4, -1.15],
        [long * 0.4, -1.15],
      ],
      [
        [1.26, 1],
        [2.2, 1],
        [2.75, 0.55],
      ],
      "#7b7455",
      [0, 0],
    );
    for (const x of [-long * 0.2, long * 0.2]) kit.box(0.06, 1.0, 2.36, x, 1.76, 0, "#4c4836");
  }
  if (load === "tank") {
    for (const s of [1, -1]) kit.box(4.6, 0.75, 0.42, 0, 1.64, s * 1.0, "#3a362f");
    kit.box(4.4, 0.7, 1.7, 0, 2.05, 0);
    kit.loft(
      [
        [1.05, 0.8],
        [-0.95, 0.8],
        [-0.95, -0.8],
        [1.05, -0.8],
      ],
      [
        [2.4, 1],
        [2.95, 0.8],
      ],
      0.95,
      [-0.1, 0],
    );
    kit.rod([0.8, 2.68, 0], [3.0, 2.68, 0], 0.07, 0.06, 6, 0.8);
  }
  return kit.done();
}
/** A round tank for fuel. */
function tanker({ long, bogies = false }: Stock, colour: string) {
  const kit = new Kit();
  under(kit, long, bogies);
  kit.rod([-long / 2 + 0.35, 2.2, 0], [long / 2 - 0.35, 2.2, 0], 1.02, 1.02, 12, colour, true);
  kit.rod([0, 3.1, 0], [0, 3.55, 0], 0.36, 0.33, 8, colour);
  for (const x of [-long * 0.27, long * 0.27]) kit.box(0.16, 1.2, 2.14, x, 1.7, 0, SOOT);
  return kit.done();
}

/** The engines. See the notes in `TRAINS` for where each ran. */
const ENGINES = {
  /** LMS 8F, 2-8-0. */
  stanier: { lead: 1, drive: 4, trail: 0, wheel: 0.72, boiler: [0.88, 2.65] },
  /** A plain 2-6-0. */
  mogul: { lead: 1, drive: 3, trail: 0, wheel: 0.8, boiler: [0.78, 2.5] },
  /** A small Italian 2-6-0 with side tanks. */
  italian: {
    lead: 1,
    drive: 3,
    trail: 0,
    wheel: 0.5,
    boiler: [0.62, 2.05],
    tanks: true,
    wheels: RED,
    wide: 1.2,
  },
  /** FMSR class O, 4-6-2. */
  pacific: {
    lead: 2,
    drive: 3,
    trail: 1,
    wheel: 0.69,
    boiler: [0.74, 2.3],
    lamp: true,
    grid: true,
    wide: 1.25,
  },
  /** JNR C56, 2-6-0. */
  c56: { lead: 1, drive: 3, trail: 0, wheel: 0.7, boiler: [0.66, 2.2], lamp: true, grid: true, wide: 1.25 },
  /** Indian YD, 2-8-2. */
  yd: { lead: 1, drive: 4, trail: 1, wheel: 0.61, boiler: [0.74, 2.3], lamp: true, grid: true, wide: 1.25 },
  /** German class 50, 2-10-0. */
  br50: {
    lead: 1,
    drive: 5,
    trail: 0,
    wheel: 0.7,
    boiler: [0.89, 3.05],
    wheels: RED,
    ears: true,
    lamp: true,
  },
  /** War Department 2-8-0. */
  austerity: {
    lead: 1,
    drive: 4,
    trail: 0,
    wheel: 0.72,
    boiler: [0.86, 2.65],
    paint: "#4b4a35",
    wheels: "#3e3d2e",
  },
  /** JNR 9600, 2-8-0, with its boiler high above small wheels. */
  j9600: { lead: 1, drive: 4, trail: 0, wheel: 0.62, boiler: [0.8, 2.6], lamp: true, wide: 1.3 },
  /** A 2-8-2 as both railways of Canada and those of New England had for goods. */
  mikado: {
    lead: 1,
    drive: 4,
    trail: 1,
    wheel: 0.8,
    boiler: [0.98, 2.95],
    lamp: true,
    grid: true,
    wide: 1.5,
  },
  /** Class KF, 4-8-4. */
  kf: { lead: 2, drive: 4, trail: 2, wheel: 0.87, boiler: [1.0, 3.0], lamp: true, wide: 1.5 },
  /** Prussian G 10, later class 57, 0-10-0. */
  g10: { lead: 0, drive: 5, trail: 0, wheel: 0.7, boiler: [0.8, 2.65], wheels: RED, lamp: true },
  /** Russian class E, 0-10-0. */
  e: {
    lead: 0,
    drive: 5,
    trail: 0,
    wheel: 0.66,
    boiler: [0.9, 2.95],
    paint: "#28302a",
    wheels: RED,
    lamp: true,
    wide: 1.55,
  },
  /** The Mikado of the Korean railways, 2-8-2, built for the standard gauge from 1927 on. */
  mika: { lead: 1, drive: 4, trail: 1, wheel: 0.7, boiler: [0.92, 2.75], lamp: true, grid: true, wide: 1.5 },
  /** Finnish class Tk3, 2-8-0. */
  tk3: { lead: 1, drive: 4, trail: 0, wheel: 0.64, boiler: [0.72, 2.45], lamp: true, wide: 1.4 },
  /** JNR D51, 2-8-2. */
  d51: { lead: 1, drive: 4, trail: 1, wheel: 0.7, boiler: [0.82, 2.55], ears: true, lamp: true, wide: 1.35 },
  /** Diesels of the two German railways: DB class 218, 16.4 m long, and DR class 132, built at Luhansk, 20.6 m long. */
  db218: { diesel: 16.4, lead: 0, drive: 2, trail: 0, wheel: 0.5, boiler: [0, 0] },
  dr132: { diesel: 20.6, lead: 0, drive: 3, trail: 0, wheel: 0.52, boiler: [0, 0], paint: "#93352b" },
} satisfies Record<string, Engine>;
type EngineName = keyof typeof ENGINES;

const EUROPE: Stock = { long: 8.4, body: "#6b3d2c", roof: "#77756d" };
const BRITAIN: Stock = { long: 6.4, body: "#6f6e69", roof: "#b9b5a6" };
const SOVIET: Stock = { long: 7.2, body: "#7a3a2a", roof: "#5f6a5c" };
const JAPAN: Stock = { long: 7.2, body: "#4b423a", roof: "#6a6760" };
const COLONY: Stock = { long: 9.2, body: "#73706a", roof: "#a9a79b", bogies: true };
const AMERICA: Stock = { long: 11, body: "#7d3f30", roof: "#55524d", bogies: true };
const MODERN: Stock = { long: 10.6, body: "#6e3b2c", roof: "#8b8a84" };
const CHINA: Stock = { long: 9.6, body: "#5b3b30", roof: "#6d6a63", bogies: true };

/** The last is painted on the wagons: the railway, and a number that we made up. */
type Set_ = [engine: EngineName, tender: number, stock: Stock, text: string];
/**
 * The trains of each side in each theatre, the first side first.
 * - africa: LMS 8Fs worked in Egypt from the end of 1941. Before that a 2-6-0 stands for Egypt's own engines. The Italian
 *   lines at Benghazi were short and narrow, and their engine here is a guess.
 * - malaya: class O was the newest of the Malay States. Japan ran what it took.
 * - burma: Japan brought C56s and set them to the metre gauge. The YD was the goods engine of British days.
 * - holland: Dutch railwaymen went on strike on 17 September 1944, and Germans ran the trains. Which classes is a guess.
 * - china: Japan sent 251 of its 9600s, changed to the standard gauge. The KF was built for the line from Canton to Hankow.
 * - russia: the E was the most common engine of the country. Germany relaid the lines and brought its own.
 * - canada: goods engines with eight driving wheels were usual on both sides of the frontier. The model is of no one class.
 * - kyushu: the D51 pulled Japan's goods trains.
 * - vietnam: the railway of South Vietnam ran small American diesels. We have no model of one, so an engine of the metre gauge from the
 *   colonies stands for them. No trains of the North reach this map.
 * - normandy: the Americans brought engines with eight driving wheels, much like the British austerity, and used French wagons.
 * - luzon: the Manila Railroad had engines from Britain and America. Japan ran what it took. Which classes is a guess.
 * - finland: the Tk3 was the usual goods engine of the Finnish State Railways, and both countries have the same gauge.
 * - fulda: most lines in the west of the map were electric by 1985, and the goods trains of the army would have run without the wire.
 *   Both engines were common there. A tank on a wagon is the one of the 1940s.
 * - rhine: the Americans ran their engines with eight driving wheels as far as the railheads. The British austerity stands for them.
 * - korea: both sides ran the engines that the railway had before the country was divided.
 */
export const TRAINS: Record<string, [Set_, Set_]> = {
  africa: [
    ["italian", 0, { ...EUROPE, long: 7 }, "F.S.|1 042 617"],
    ["stanier", 6.2, BRITAIN, "E.S.R.|18342"],
  ],
  malaya: [
    ["pacific", 6.6, COLONY, "F.M.S.R.|7214"],
    ["pacific", 6.6, COLONY, "F.M.S.R.|7214"],
  ],
  island: [
    ["pacific", 6.6, COLONY, "F.M.S.R.|7214"],
    ["pacific", 6.6, COLONY, "F.M.S.R.|7214"],
  ],
  // The state railways of Western Australia had the same narrow gauge, and Pacifics of their own.
  emu: [
    ["pacific", 6.6, COLONY, "W.A.G.R.|4312"],
    ["pacific", 6.6, COLONY, "W.A.G.R.|4312"],
  ],
  burma: [
    ["c56", 5.6, COLONY, "B.R.|21408"],
    ["yd", 6.6, COLONY, "B.R.|21408"],
  ],
  holland: [
    ["br50", 7.4, EUROPE, "Deutsche Reichsbahn|Kassel 23 817"],
    ["austerity", 6.4, BRITAIN, "W.D.|70318"],
  ],
  china: [
    ["j9600", 6, JAPAN, "ワム|23817"],
    ["kf", 9, CHINA, "粤漢鐵路|1038"],
  ],
  russia: [
    ["g10", 6.4, EUROPE, "Deutsche Reichsbahn|Kassel 23 817"],
    ["e", 7, SOVIET, "НКПС|615-204"],
  ],
  canada: [
    ["mikado", 9, AMERICA, "B & M|72 418"],
    ["mikado", 9, { ...AMERICA, body: "#8a4a34" }, "CANADIAN NATIONAL|481 206"],
  ],
  kyushu: [
    ["d51", 7, JAPAN, "ワム|23817"],
    ["d51", 7, JAPAN, "ワム|23817"],
  ],
  vietnam: [
    ["yd", 6.6, COLONY, "VN|20417"],
    ["yd", 6.6, COLONY, "HXVN|20417"],
  ],
  korea: [
    ["mika", 7.4, CHINA, "조선|20 417"],
    ["mika", 7.4, CHINA, "KNR|20417"],
  ],
  luzon: [
    ["pacific", 6.6, COLONY, "M.R.R.|1041"],
    ["pacific", 6.6, COLONY, "M.R.R.|1041"],
  ],
  fulda: [
    ["dr132", 0, { ...MODERN, body: "#5f3a2d" }, "DR|21 50 104"],
    ["db218", 0, MODERN, "DB|21 80 137"],
  ],
  finland: [
    ["e", 7, SOVIET, "НКПС|615-204"],
    ["tk3", 6, { ...SOVIET, body: "#7d4030" }, "V. R.|G 41 208"],
  ],
  rhine: [
    ["austerity", 6.4, EUROPE, "U.S.A. T.C.|217 604"],
    ["br50", 7.4, EUROPE, "Deutsche Reichsbahn|Kassel 23 817"],
  ],
  normandy: [
    ["austerity", 6.4, EUROPE, "S.N.C.F.|217 604"],
    ["br50", 7.4, EUROPE, "Deutsche Reichsbahn|Kassel 23 817"],
  ],
};
export const EARLY: Set_ = ["mogul", 5.8, BRITAIN, "E.S.R.|18342"];

export const CARS = [
  "engine",
  "tender",
  "van",
  "coal",
  "open",
  "stores",
  "flat",
  "panzer",
  "tanker",
] as const;
export type Car = (typeof CARS)[number];
/** Every vehicle of a set, with its length over the buffers. */
export function rake([name, coal, stock]: Set_): Record<
  Car,
  { shape: ReturnType<typeof van>; long: number } | null
> {
  const e: Engine = ENGINES[name];
  const long = stock.long + 0.75;
  const of = (shape: ReturnType<typeof van>) => ({ shape, long });
  return {
    engine: { shape: engine(e), long: LONG(e) + 0.7 },
    tender: coal ? { shape: tender(coal, e.paint ?? BLACK, e.wheels), long: coal + 0.6 } : null,
    van: of(van(stock)),
    coal: of(open(stock, true)),
    open: of(open(stock, false)),
    stores: of(flat(stock, "stores")),
    flat: of(flat(stock, null)),
    panzer: of(flat({ ...stock, long: Math.max(stock.long, 7) }, "tank")),
    tanker: of(tanker(stock, stock.body === JAPAN.body ? "#2d2c2b" : "#54524c")),
  };
}
/** Where the chimney is: from the middle of the engine, and its height. */
export function chimney([name]: Set_): [x: number, y: number] {
  const e: Engine = ENGINES[name];
  return e.diesel ? [0, 4.2] : [LONG(e) / 2 - 1.35, 4.2];
}
/** Whether it burns oil, and gives no steam. */
export const isDiesel = ([name]: Set_) => "diesel" in ENGINES[name];
