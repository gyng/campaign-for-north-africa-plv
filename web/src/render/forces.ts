// Which miniatures stand for a unit, and where each of them belongs in its formation.
import type { Nation } from "../data/look.ts";
import type { Unit } from "../sim/session.ts";
import type { Theatre, UnitKind } from "../sim/core.ts";
import type { ModelName } from "./models.ts";

export type Kind = "tank" | "car" | "men" | "truck" | "gun" | "at";
export type Post = { kind: Kind; n: number; model: ModelName };
/** Forward, to the right, and whether it is towed behind the one before. */
export type Slot = { f: number; r: number; towed?: boolean };

/** Lorries, guns, anti-tank guns and armoured cars of each nation. */
type Kit = Record<Nation, ModelName>;
const TRUCK: Kit = {
  german: "opel",
  italian: "lancia",
  commonwealth: "cmp",
  japanese: "type94",
  american: "cmp",
  chinese: "gaz",
  soviet: "gaz",
  northkorean: "gaz",
  northvietnamese: "zil157",
  finnish: "sledge",
};
const GUN: Kit = {
  german: "lefh18",
  italian: "gun75Italian",
  commonwealth: "pounder25",
  japanese: "type38",
  american: "pounder25",
  chinese: "mountain75",
  soviet: "f22",
  northkorean: "f22",
  northvietnamese: "m46",
  finnish: "type38",
};
const AT: Kit = {
  german: "pak38",
  italian: "gun47",
  commonwealth: "pounder2",
  japanese: "type94Gun",
  american: "pak38",
  chinese: "pak36",
  soviet: "gun45",
  northkorean: "gun45",
  northvietnamese: "gun57",
  finnish: "pak36",
};
const CAR: Kit = {
  german: "sdkfz222",
  italian: "ab41",
  commonwealth: "marmon",
  japanese: "tankette",
  american: "marmon",
  chinese: "sdkfz222",
  soviet: "ba10",
  northkorean: "jeep",
  northvietnamese: "k63",
  finnish: "ba10",
};
/** What they had in Holland in 1944, where it differs. */
const WEST: { truck: Partial<Kit>; gun: Partial<Kit>; car: Partial<Kit>; at: Partial<Kit> } = {
  truck: { american: "jeep" },
  gun: { american: "pack75" },
  at: { german: "pak40", commonwealth: "gun57", american: "gun57" },
  // Scouts of the armoured divisions had light tanks beside their cars.
  car: { commonwealth: "stuart", american: "jeep" },
};
/** The same for Kyushu in 1945. What came over the beaches came in lorries that swim. */
const PACIFIC: typeof WEST = {
  truck: { american: "dukw" },
  gun: { american: "howitzer" },
  at: { american: "gun57" },
  car: { american: "stuart" },
};
/** And for Korea in 1950. The guns of the Chinese came over the hills on mules. */
const RIDGES: typeof WEST = {
  truck: { american: "gmc", commonwealth: "gmc", chinese: "mules" },
  gun: { american: "howitzer" },
  at: { american: "gun57", commonwealth: "gun57" },
  car: { american: "jeep", commonwealth: "jeep" },
};
/** And for 1931, with what was left over from the World War on both sides. */
const THIRTIES: typeof WEST = {
  truck: { american: "libertyTruck", commonwealth: "fordAA" },
  gun: { american: "french75", commonwealth: "pounder18" },
  at: { american: "gun37", commonwealth: "gun37" },
  car: { american: "scoutCar", commonwealth: "scoutCar" },
};
/** And for Vietnam in 1972, where South Vietnam had American arms. Men with recoilless guns stand for its few anti-tank guns. */
const MONSOON: typeof WEST = {
  truck: { american: "m35" },
  gun: { american: "howitzer" },
  at: { american: "gun57" },
  car: { american: "m113" },
};
const LATE: Record<string, typeof WEST> = {
  polder: WEST,
  island: PACIFIC,
  ridges: RIDGES,
  maple: THIRTIES,
  monsoon: MONSOON,
};
/** What they had in the hills round Imphal, where it differs: guns that mules could carry, and the 6-pounder. */
const HILLS: { gun: Partial<Kit>; at: Partial<Kit> } = {
  gun: { commonwealth: "howitzer37", japanese: "mountain75" },
  at: { commonwealth: "gun57" },
};
/** In Malaya the second lorry of a brigade is a carrier: each of its battalions had some ten of them. Only the Argylls, in the 12th
 * Brigade, and the Volunteers had the old Lanchesters. */
const LANCHESTERS = /^(indian12|volunteers)$/;
/** Came from the sky, with a jeep for a lorry. */
const airborne = (name: string) => /Parachute|Glider|Airlanding/.test(name);
const FOOT = 2;
const ARMOUR = 0;
const RECON = 3;

function tankOf(name: string, n: number): ModelName {
  if (/^m1917/i.test(name)) return "m1917";
  if (/carden/i.test(name)) return "carden";
  if (/vickers medium/i.test(name)) return "medium";
  // Divisions had a company of T-54s or PT-76s with the carriers of their infantry.
  if (/t-54/i.test(name)) return n % 4 === 3 ? "k63" : "t54";
  if (/pt-76/i.test(name)) return n % 3 === 2 ? "k63" : "pt76";
  if (/m41/i.test(name)) return n % 3 === 2 ? "m113" : "m41";
  if (/m48/i.test(name)) return n % 4 === 3 ? "m113" : "m48";
  if (/m113/i.test(name)) return "m113";
  if (/panther/i.test(name)) return "panther";
  if (/tiger/i.test(name)) return "tiger";
  if (/su-76/i.test(name)) return "su76";
  if (/t-34-85/i.test(name)) return "t3485";
  if (/chaffee/i.test(name)) return "chaffee";
  if (/centurion/i.test(name)) return "centurion";
  if (/m4a3e8/i.test(name)) return n % 3 === 2 ? "pershing" : "easy8";
  if (/pershing/i.test(name)) return n % 4 === 3 ? "pershing" : "sherman";
  if (/chi-nu/i.test(name)) return n % 3 === 2 ? "chiha" : "chinu";
  if (/firefly/i.test(name)) return n % 4 === 3 ? "firefly" : "sherman";
  if (/^stug/i.test(name)) return "stug";
  if (/stug/i.test(name)) return n % 3 === 2 ? "stug" : "panzer4Late";
  if (/38\(t\)/.test(name)) return n % 4 === 3 ? "panzer4" : "panzer38";
  if (/long panzer/i.test(name)) return n % 4 === 3 ? "panzer4Long" : "panzer3";
  if (/panzer/i.test(name)) return n % 4 === 3 ? "panzer4" : "panzer3";
  if (/m13/i.test(name)) return "m13";
  // A company of light tanks went ahead of the mediums.
  if (/chi-ha/i.test(name)) return n % 4 === 3 ? "hago" : "chiha";
  if (/ha-go/i.test(name)) return "hago";
  if (/crusader/i.test(name)) return "crusader";
  if (/matilda/i.test(name)) return "matilda";
  if (/valentine/i.test(name)) return "valentine";
  if (/stuart/i.test(name)) return "stuart";
  if (/^lee$/i.test(name)) return "lee";
  if (/grant/i.test(name)) return n % 3 === 2 ? "stuart" : "grant";
  if (/type 89/i.test(name)) return n % 4 === 3 ? "tankette" : "type89";
  if (/bt-7/i.test(name)) return n % 2 ? "t26" : "bt7";
  if (/t-28/i.test(name)) return n % 3 === 2 ? "t26" : "t28";
  // The T-26 was built after it.
  if (/t-26|vickers 6/i.test(name)) return "t26";
  if (/sherman/i.test(name)) return n % 3 === 2 ? "crusader" : "sherman";
  if (/t-34/i.test(name)) return n % 3 === 2 ? "kv1" : "t34";
  return n % 3 === 2 ? "a10" : "a13";
}
/** The first Germans landed in Africa in the middle of February 1941. */
const GERMANS = "1941-02-15";
/** The lorries of a side: those of its own nation, and in Africa Italian ones among the German, or alone before those came. On the tracks to Imphal
 * most of Japan's supply went by mule and ox, and some of the other side's by mule. */
export const truckOf = (nation: Nation, id: number, { key, look }: Theatre, day: string): ModelName => {
  if (key === "burma" && (nation === "japanese" ? id % 3 : id % 3 === 2)) return "mules";
  if (look === "island" && nation === "american") return "dukw";
  if (look === "monsoon") return nation === "northvietnamese" ? "zil157" : "m35";
  if (look === "ridges" && nation !== "northkorean") return id % 4 === 3 ? "jeep" : "gmc";
  if (look === "maple") return nation === "american" ? "libertyTruck" : "fordAA";
  if (nation === "finnish") return id % 3 === 0 ? "fordAA" : "sledge";
  return nation === "german" && look === "desert" && (id % 2 || day < GERMANS) ? "lancia" : TRUCK[nation];
};
/** What guards, and what attacks what is on the ground. */
type Air = { fighter: ModelName; bomber: ModelName };
const alone = (model: ModelName): Air => ({ fighter: model, bomber: model });
/** The first Hurricanes at Singapore fought on 20 January 1942. The bombers had begun to leave for Sumatra on the 18th, and
 * those that went out to Endau on the 26th were mostly Vildebeests. */
const HURRICANES = "1942-01-20";
const LAST_BIPLANES = "1942-01-24";
/** The aircraft of a side on a day such as 1941-03-24. The Japanese Navy did much of the fighting over the Yangtze, and
 * Soviet pilots flew for China. Kyushu lay within reach of the Mitchells on Okinawa. */
export function airOf(nation: Nation, { key, look }: Theatre, day: string): Air {
  // Phantoms guarded, and the slow Skyraiders and Dragonflies of South Vietnam did most of the work near the ground.
  if (look === "monsoon")
    return nation === "american"
      ? { fighter: "phantom", bomber: day < "1972-07" ? "skyraider" : "dragonfly" }
      : alone("mig21");
  // Jets guarded, and Mustangs of the war before did most of the work near the ground.
  if (look === "ridges")
    return nation === "american"
      ? { fighter: "shooting", bomber: "mustang" }
      : { fighter: "yak9", bomber: "il10" };
  if (look === "island")
    return nation === "japanese"
      ? { fighter: "ki84", bomber: "ki67" }
      : { fighter: "corsair", bomber: "b25" };
  if (key === "malaya")
    return nation === "japanese"
      ? { fighter: "ki43", bomber: "ki21" }
      : {
          fighter: day < HURRICANES ? "buffalo" : "hurricane",
          bomber: day < LAST_BIPLANES ? "blenheim" : "vildebeest",
        };
  if (look === "maple")
    return nation === "american"
      ? { fighter: "p12", bomber: "keystone" }
      : { fighter: "siskin", bomber: "atlas" };
  if (nation === "japanese") return alone(key === "china" ? "a5m" : "ki43");
  if (nation === "chinese") return alone("i16");
  if (nation === "finnish") return { fighter: "fokker", bomber: "blenheimBare" };
  if (nation === "soviet" && look === "taiga") return { fighter: "polikarpov", bomber: "sb2" };
  if (nation === "soviet") return { fighter: "polikarpov", bomber: "il2" };
  const allied = nation === "commonwealth" || nation === "american";
  if (look === "polder") return alone(allied ? "typhoon" : "fw190");
  // Vengeances bombed, and Hurricanes did everything else.
  if (allied && key === "burma") return { fighter: "hurricaneEast", bomber: "vengeance" };
  if (allied) return alone("hurricane");
  if (look === "steppe") return { fighter: "bf109East", bomber: "stukaEast" };
  return day < GERMANS ? alone("cr42") : { fighter: "bf109", bomber: "stuka" };
}

/** The most telling miniatures come first, so a few of them still look like the unit. */
export function roster(
  u: Unit,
  { nation, name, key: unit }: UnitKind,
  tank: string,
  { key, look }: Theatre,
  day: string,
): Post[] {
  const west = LATE[look];
  const hills = key === "burma" ? HILLS : undefined;
  const malaya = key === "malaya" && nation === "commonwealth";
  const light = look === "polder" && u.side === 1 && airborne(name);
  const tracks = look === "polder" && nation === "german" && u.arm === ARMOUR;
  const some = (v: number, each: number, most: number) => (v > 0.5 ? Math.min(Math.ceil(v / each), most) : 0);
  // On foot in Russia, the German army had horses for most of its wagons and guns.
  const drawn = nation === "german" && u.arm === FOOT && look === "steppe";
  const cart: ModelName = drawn ? "wagon" : hills && u.arm === FOOT ? "mules" : TRUCK[nation];
  // Pak 38s were still rare in the first summer in Russia, and the desert had 6-pounders from the summer of 1942.
  const at: ModelName | undefined =
    look === "steppe" && nation === "german"
      ? "pak36"
      : look === "desert" && nation === "commonwealth" && day > "1942-07"
        ? "gun57"
        : undefined;
  const count: [Kind, number, (n: number) => ModelName][] = [
    ["tank", some(u.tanks, 5, 6), (n) => tankOf(tank, n)],
    [
      "men",
      some(u.men, u.arm === FOOT ? 3 : 4, u.arm === FOOT ? 9 : u.arm === ARMOUR ? 3 : 6),
      () => "axisWalker",
    ],
    [
      "car",
      some(u.cars, 2, 2),
      () =>
        light ? "jeep" : malaya && LANCHESTERS.test(unit) ? "lanchester" : (west?.car[nation] ?? CAR[nation]),
    ],
    [
      "truck",
      drawn ? 2 : u.arm === FOOT ? 1 : some(u.men, 8, 2),
      (n) =>
        light ? "jeep" : tracks ? "sdkfz251" : malaya && n % 2 ? "carrier" : (west?.truck[nation] ?? cart),
    ],
    [
      "gun",
      some(u.guns, 3, 2),
      () =>
        light
          ? "pack75"
          : (west?.gun[nation] ?? (u.arm === FOOT ? hills?.gun[nation] : undefined) ?? GUN[nation]),
    ],
    [
      "at",
      some(u.at, 3, 2),
      (n) =>
        west && nation === "german" && n % 2
          ? "flak88"
          : (west?.at[nation] ?? hills?.at[nation] ?? at ?? AT[nation]),
    ],
  ];
  // One of its own sort leads: a lorry for men in lorries, an armoured car for scouts.
  const lead: Kind = u.arm === ARMOUR ? "tank" : u.arm === FOOT ? "men" : u.arm === RECON ? "car" : "truck";
  count.sort((a, b) => Number(b[0] === lead) - Number(a[0] === lead));
  const list: Post[] = [];
  for (let n = 0; n < 9; n++)
    for (const [kind, many, model] of count) if (n < many) list.push({ kind, n, model: model(n) });
  return list;
}
/** Only the divisions that Germans had trained wore the German helmet in China. */
const HELMETS = /^(army(2|18|52|71|74)|div200)$/;
export function manOf(
  { nation, people, name, side, key }: UnitKind,
  n: number,
  fights: boolean,
  { key: country, look }: Theatre,
  rides = false,
): ModelName {
  if (rides && look === "maple") return nation === "american" ? "trooper" : "dragoon";
  if (rides && !fights) return "japaneseRider";
  const west = look === "polder" && side === 1;
  // Long trousers against mosquitoes and leeches. One battalion in three was Gurkha, and Chindits wore their hat too.
  const felt =
    country === "burma" && (key.startsWith("chindit") || (key.startsWith("indian") && n % 3 === 0));
  if (look === "maple") return `tommy${!fights ? "Walker" : n % 4 === 1 ? "Team" : "Kneeler"}`;
  const own: Partial<Record<Nation, string>> = {
    commonwealth: felt ? "slouch" : west || country === "burma" || look === "ridges" ? "tommy" : "allied",
    japanese: "japanese",
    soviet: look === "taiga" ? "winter" : "soviet",
    finnish: "finn",
    chinese: look === "ridges" ? "volunteer" : HELMETS.test(key) ? "axis" : "chinese",
    northkorean: "korean",
    // The men of the National Liberation Front had soft hats, but by 1972 about half of those in its divisions were from the North.
    northvietnamese: people === "nlf" && n % 2 ? "bush" : "pith",
    ...(look === "monsoon" && { american: "arvn" }),
  };
  // The infantry of 1945 looked like the paratroops of the year before.
  const who =
    (west && airborne(name)) || ((look === "island" || look === "ridges") && nation === "american")
      ? "para"
      : (own[nation] ?? "axis");
  return `${who}${!fights ? "Walker" : n % 4 === 1 ? "Team" : "Kneeler"}` as ModelName;
}

/** Numbers of one's own for each unit and post, so no line is quite straight. */
export const odd = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};
const ORDER: Kind[] = ["car", "tank", "men", "truck", "gun", "at"];
const sorted = (posts: Post[]) =>
  posts.toSorted((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.n - b.n);

/** Loose rows, for a halt and for open desert. */
export function block(posts: Post[]): Map<Post, Slot> {
  const rows: { of: Post[]; deep: number; gap: number }[] = [];
  let last = "";
  for (const p of sorted(posts)) {
    const sort = p.kind === "men" ? "men" : p.kind === "tank" || p.kind === "car" ? "front" : "rear";
    const row = rows.at(-1);
    if (row && last === sort && row.of.length < (sort === "men" ? 6 : 4)) row.of.push(p);
    else rows.push({ of: [p], deep: sort === "men" ? 0.2 : 0.33, gap: sort === "men" ? 0.15 : 0.28 });
    last = sort;
  }
  const all = rows.reduce((sum, r) => sum + r.deep, 0);
  const made = new Map<Post, Slot>();
  let f = all / 2;
  rows.forEach(({ of, deep, gap }, i) => {
    f -= deep / 2;
    of.forEach((p, k) => made.set(p, { f, r: (k - (of.length - 1) / 2) * gap + (i % 2) * 0.09 - 0.045 }));
    f -= deep / 2;
  });
  return made;
}
/** A column on a road: tanks and lorries one behind the other on both sides of it, guns in tow. */
export function column(posts: Post[]): Map<Post, Slot> {
  const guns = posts.filter((p) => p.kind === "gun" || p.kind === "at");
  const made = new Map<Post, Slot>();
  let f = 0.35;
  let men = 0;
  for (const p of sorted(posts)) {
    if (guns.includes(p)) continue;
    if (p.kind === "men") {
      made.set(p, { f, r: men++ % 2 ? 0.07 : -0.07 });
      f -= men % 2 ? 0.02 : 0.11;
      continue;
    }
    const r = made.size % 2 ? 0.045 : -0.045;
    made.set(p, { f, r });
    f -= 0.31;
    const gun = p.kind === "truck" ? guns.shift() : undefined;
    if (gun) {
      made.set(gun, { f: f + 0.06, r, towed: true });
      f -= 0.24;
    }
  }
  for (const p of guns) {
    made.set(p, { f, r: 0, towed: true });
    f -= 0.25;
  }
  const squeeze = Math.min(1, 2.4 / (0.35 - f));
  for (const s of made.values()) s.f = 0.35 - (0.35 - s.f) * squeeze;
  return made;
}
/** A line facing the enemy: tanks and men in front, anti-tank guns on the wings, field guns and one lorry behind. */
export function line(posts: Post[]): Map<Post, Slot> {
  const made = new Map<Post, Slot>();
  const of = (kind: Kind) => posts.filter((p) => p.kind === kind);
  const spread = (list: Post[], f: number, gap: number, shift = 0) =>
    list.forEach((p, i) => {
      const r = (i - (list.length - 1) / 2) * gap + shift;
      made.set(p, { f: f - r * r * 0.12, r });
    });
  const tanks = of("tank");
  const first = tanks.length > 4 ? Math.ceil(tanks.length / 2) : tanks.length;
  spread(tanks.slice(0, first), 0.26, 0.31);
  spread(tanks.slice(first), 0, 0.31, 0.15);
  spread(of("men"), tanks.length ? 0.16 : 0.26, tanks.length ? 0.27 : 0.15, tanks.length ? 0.13 : 0);
  of("at").forEach((p, i) => made.set(p, { f: 0.12, r: (i % 2 ? -1 : 1) * (tanks.length ? 0.74 : 0.6) }));
  of("car").forEach((p, i) => made.set(p, { f: 0.06, r: (i % 2 ? 1 : -1) * 0.84 }));
  spread(of("gun"), -0.3, 0.42);
  spread(of("truck").slice(0, 1), -0.56, 0.36, 0.12);
  return made;
}
