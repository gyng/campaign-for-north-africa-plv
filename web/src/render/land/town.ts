// Lays out the towns: rows of houses along their streets, a square with a mosque or a church, a station, a harbour, a fort
// or a well, and defences. Also the landmarks, and in a wet country the farms and the bridges.
import * as THREE from "three";
import type { Look } from "../../data/look.ts";
import type { TownKind } from "../../sim/core.ts";
import type { Ground } from "../ground.ts";
import { dice } from "../noise.ts";
import { townReach } from "./bake.ts";
import { BUILDINGS } from "./buildings.ts";
import { VIETNAM } from "./vietnam.ts";
import { EAST } from "./east.ts";
import { COARSE, EDGE, type Point } from "./frame.ts";
import { LANDMARKS, MONUMENTS } from "./monuments.ts";
import { SKETCHES } from "../../data/streets.ts";
import { type Pattern, Plan, type Street, type Crossing } from "./plan.ts";
import { along, type Yard } from "./rails.ts";
import { NORTH_HOUSES, NORTH_MONUMENTS } from "./north.ts";
import { RAILWAY } from "./railway.ts";
import { TAIGA_HOUSES, TAIGA_MONUMENTS } from "./taiga.ts";
import { BOCAGE_HOUSES, BOCAGE_MONUMENTS } from "./bocage.ts";
import { IWO_MONUMENTS } from "./iwo.ts";
import { HINDUKUSH_HOUSES, HINDUKUSH_MONUMENTS } from "./hindukush.ts";
import { GRENADA_HOUSES, GRENADA_MONUMENTS } from "./grenada.ts";
import { GULF_HOUSES, GULF_MONUMENTS } from "./gulf.ts";
import { ISLAND_MONUMENTS } from "./singapore.ts";
import { UPLAND_HOUSES, UPLAND_MONUMENTS } from "./upland.ts";
import { RHINELAND_HOUSES, RHINELAND_MONUMENTS } from "./rhineland.ts";
import { STONY_HOUSES, STONY_MONUMENTS } from "./cassino.ts";
import { AEGEAN_HOUSES, AEGEAN_MONUMENTS } from "./aegean.ts";
import { PEAT_HOUSES, PEAT_MONUMENTS } from "./peat.ts";
import type { Copy } from "./stand.ts";
import type { WayKind } from "./ways.ts";

export const SHAPES = {
  ...BUILDINGS,
  ...EAST,
  ...MONUMENTS,
  ...RAILWAY,
  ...NORTH_HOUSES,
  ...NORTH_MONUMENTS,
  ...VIETNAM,
  ...TAIGA_HOUSES,
  ...TAIGA_MONUMENTS,
  ...PEAT_HOUSES,
  ...PEAT_MONUMENTS,
  ...BOCAGE_HOUSES,
  ...BOCAGE_MONUMENTS,
  ...GULF_HOUSES,
  ...GULF_MONUMENTS,
  ...ISLAND_MONUMENTS,
  ...UPLAND_HOUSES,
  ...UPLAND_MONUMENTS,
  ...RHINELAND_HOUSES,
  ...RHINELAND_MONUMENTS,
  ...STONY_HOUSES,
  ...STONY_MONUMENTS,
  ...AEGEAN_HOUSES,
  ...AEGEAN_MONUMENTS,
  ...GRENADA_HOUSES,
  ...GRENADA_MONUMENTS,
  ...IWO_MONUMENTS,
  ...HINDUKUSH_HOUSES,
  ...HINDUKUSH_MONUMENTS,
};
export type Building = keyof typeof SHAPES;

/** The most houses for each size of town. */
const HOUSES = [6, 20, 90, 260, 620];
const HOUSE = 0.088;
/** How far out the defences of a fortress run, in hexes. */
const RING = [0, 0.75, 1, 1.45];
const WIRE = 0.1;
const DRY = 0.014;

/** From the middle of a road, or of a railway, to the houses. */
const KERB = 0.066;
/** Chinese cities whose walls still stood in 1938. */
const WALLED = ["Nanking", "Soochow", "Anking", "Hofei", "Sinyang", "Shaohing", "Hweichow"];

/** What stands in the middle of a town and round it, each with the chance of it and those before. */
type Shares = [Building, number][];
type Style = {
  /** The streets of a village, a town and a city. */
  plans: [Pattern, Pattern, Pattern];
  /** What stands in the very middle of a city. */
  core: Shares;
  inner: Shares;
  outer: Shares;
  holy: Building;
  /** The least size of a town with a church or a mosque. */
  from: number;
  /** One more in towns of this size and up. */
  also?: [Building, number][];
  farms: Shares;
};
const STYLES: Record<Look, Style> = {
  desert: {
    plans: ["ribbon", "lanes", "lanes"],
    core: [
      ["flats", 0.6],
      ["tall", 0.85],
      ["store", 1],
    ],
    inner: [
      ["tall", 0.5],
      ["court", 0.72],
      ["store", 0.85],
      ["small", 1],
    ],
    outer: [
      ["small", 0.68],
      ["court", 0.86],
      ["tall", 1],
    ],
    holy: "mosque",
    from: 2,
    farms: [],
  },
  gravel: {
    plans: ["ribbon", "grid", "grid"],
    core: [
      ["estate", 0.6],
      ["flats", 0.85],
      ["tall", 1],
    ],
    inner: [
      ["walled", 0.35],
      ["tall", 0.65],
      ["estate", 0.8],
      ["court", 1],
    ],
    outer: [
      ["walled", 0.3],
      ["small", 0.7],
      ["court", 0.9],
      ["tall", 1],
    ],
    holy: "mosque",
    from: 2,
    farms: [],
  },
  jungle: {
    plans: ["ribbon", "grid", "grid"],
    core: [
      ["shops", 0.7],
      ["flats", 1],
    ],
    inner: [
      ["shops", 0.72],
      ["bungalow", 0.86],
      ["hut", 1],
    ],
    outer: [
      ["hut", 0.7],
      ["bungalow", 0.86],
      ["shops", 1],
    ],
    holy: "masjid",
    from: 2,
    also: [["offices", 3]],
    farms: [["hut", 1]],
  },
  polder: {
    plans: ["ribbon", "rings", "rings"],
    core: [
      ["gables", 0.92],
      ["offices", 1],
    ],
    inner: [
      ["gables", 0.6],
      ["brick", 1],
    ],
    outer: [
      ["brick", 0.75],
      ["gables", 0.88],
      ["farm", 1],
    ],
    holy: "kirk",
    from: 1,
    also: [
      ["mill", 1],
      ["works", 3],
    ],
    farms: [
      ["farm", 0.75],
      ["brick", 1],
    ],
  },
  river: {
    plans: ["ribbon", "grid", "grid"],
    core: [
      ["hall", 0.5],
      ["yard", 0.8],
      ["flats", 1],
    ],
    inner: [
      ["yard", 0.45],
      ["hall", 1],
    ],
    outer: [
      ["hall", 0.5],
      ["yard", 1],
    ],
    holy: "pagoda",
    from: 2,
    also: [["offices", 3]],
    farms: [
      ["yard", 0.45],
      ["hall", 1],
    ],
  },
  // Low houses of wood under grey tiles, white storehouses, a temple, and concrete only in the cities.
  island: {
    plans: ["ribbon", "grid", "grid"],
    core: [
      ["machiya", 0.76],
      ["kura", 0.88],
      ["flats", 1],
    ],
    inner: [
      ["machiya", 0.7],
      ["yashiki", 0.9],
      ["kura", 1],
    ],
    outer: [
      ["yashiki", 0.5],
      ["machiya", 0.72],
      ["minka", 0.94],
      ["kura", 1],
    ],
    holy: "tera",
    from: 2,
    also: [["works", 3]],
    farms: [
      ["minka", 0.75],
      ["yashiki", 1],
    ],
  },
  // Korea: thatch in the villages, courts under grey tiles in the towns, and the offices that Japan left in the cities.
  ridges: {
    plans: ["ribbon", "lanes", "grid"],
    core: [
      ["offices", 0.4],
      ["flats", 0.7],
      ["hanok", 1],
    ],
    inner: [
      ["hanok", 0.72],
      ["thatch", 1],
    ],
    outer: [
      ["thatch", 0.7],
      ["hanok", 1],
    ],
    holy: "gatehouse",
    from: 3,
    also: [["works", 3]],
    farms: [
      ["thatch", 0.92],
      ["hanok", 1],
    ],
  },
  // Rows of brick in the cities, painted boards round them, red barns, and grain on its way to Europe.
  maple: {
    plans: ["ribbon", "grid", "grid"],
    core: [
      ["skyblock", 0.45],
      ["rowhouse", 0.9],
      ["offices", 1],
    ],
    inner: [
      ["rowhouse", 0.6],
      ["clapboard", 1],
    ],
    outer: [
      ["clapboard", 0.86],
      ["rowhouse", 0.94],
      ["redbarn", 1],
    ],
    holy: "steeple",
    from: 1,
    also: [
      ["works", 3],
      ["elevator", 4],
    ],
    farms: [
      ["redbarn", 0.5],
      ["clapboard", 1],
    ],
  },
  // Vietnam: narrow houses with shops in the towns, villas and offices of the French, palm leaves and tiles in the villages.
  monsoon: {
    plans: ["ribbon", "grid", "grid"],
    core: [
      ["narrow", 0.7],
      ["villa", 0.82],
      ["flats", 1],
    ],
    inner: [
      ["narrow", 0.6],
      ["tiled", 0.82],
      ["villa", 0.92],
      ["thatched", 1],
    ],
    outer: [
      ["thatched", 0.56],
      ["tiled", 0.92],
      ["narrow", 1],
    ],
    holy: "chua",
    from: 2,
    also: [
      ["parish", 2],
      ["offices", 3],
    ],
    farms: [
      ["thatched", 0.72],
      ["tiled", 1],
    ],
  },
  // Houses of logs and boards, a church of wood with its bell tower apart, and stone only in the cities.
  taiga: {
    plans: ["ribbon", "grid", "grid"],
    core: [
      ["jugend", 0.7],
      ["puutalo", 1],
    ],
    inner: [
      ["puutalo", 0.72],
      ["jugend", 0.8],
      ["tupa", 1],
    ],
    outer: [
      ["tupa", 0.55],
      ["puutalo", 0.8],
      ["lato", 0.9],
      ["hirsi", 1],
    ],
    holy: "puukirkko",
    from: 1,
    also: [["works", 3]],
    farms: [
      ["tupa", 0.42],
      ["hirsi", 0.72],
      ["lato", 1],
    ],
  },
  // Falklands: white walls, coloured iron roofs, and a long shed for the wool.
  peat: {
    plans: ["ribbon", "ribbon", "grid"],
    core: [
      ["cottage", 0.4],
      ["tinhouse", 1],
    ],
    inner: [
      ["tinhouse", 0.7],
      ["cottage", 0.95],
      ["woolshed", 1],
    ],
    outer: [
      ["tinhouse", 0.7],
      ["cottage", 0.8],
      ["woolshed", 1],
    ],
    holy: "hall1",
    from: 1,
    farms: [["tinhouse", 1]],
  },
  // Normandy: stone and slate in the towns, long farms in the hedgerows.
  bocage: {
    plans: ["ribbon", "ribbon", "rings"],
    core: [
      ["maison", 0.94],
      ["offices", 1],
    ],
    inner: [
      ["maison", 0.75],
      ["longere", 1],
    ],
    outer: [
      ["longere", 0.62],
      ["maison", 0.84],
      ["ferme", 1],
    ],
    holy: "clocher",
    from: 1,
    also: [["works", 3]],
    farms: [
      ["longere", 0.6],
      ["ferme", 1],
    ],
  },
  // Hesse: timber frames in the villages and round the market places, and what was built after the bombs in the towns.
  upland: {
    plans: ["ribbon", "ribbon", "rings"],
    core: [
      ["buero", 0.3],
      ["wohnblock", 0.72],
      ["fachwerk3", 1],
    ],
    inner: [
      ["fachwerk3", 0.32],
      ["putz", 0.72],
      ["wohnblock", 0.88],
      ["fachwerk", 1],
    ],
    outer: [
      ["putz", 0.55],
      ["fachwerk", 0.9],
      ["hof", 1],
    ],
    holy: "dorfkirche",
    from: 1,
    also: [["works", 3]],
    farms: [
      ["hof", 0.55],
      ["fachwerk", 1],
    ],
  },
  // From the Meuse to the Elbe: tenements in the cities, and timber frames in the villages of the hills.
  rhineland: {
    plans: ["ribbon", "ribbon", "rings"],
    core: [
      ["mietshaus", 0.85],
      ["offices", 0.93],
      ["fachwerk3", 1],
    ],
    inner: [
      ["mietshaus", 0.45],
      ["putz", 0.7],
      ["fachwerk3", 1],
    ],
    outer: [
      ["putz", 0.45],
      ["fachwerk", 0.85],
      ["hof", 1],
    ],
    holy: "dorfkirche",
    from: 1,
    also: [["works", 3]],
    farms: [
      ["hof", 0.55],
      ["fachwerk", 1],
    ],
  },
  // Walled yards of rammed earth in the plains, a bazaar in the middle, and a few concrete blocks of the 1960s in the cities.
  hindukush: {
    plans: ["ribbon", "lanes", "lanes"],
    core: [
      ["dukan", 0.5],
      ["flats", 0.7],
      ["terraced", 1],
    ],
    inner: [
      ["qala", 0.45],
      ["terraced", 0.75],
      ["dukan", 1],
    ],
    outer: [
      ["qala", 0.8],
      ["terraced", 1],
    ],
    holy: "masjidak",
    from: 1,
    also: [["mosque", 3]],
    farms: [["qala", 1]],
  },
  // Southern Lazio: limestone under low roofs of round tiles, in tight villages on the hills.
  stony: {
    plans: ["ribbon", "lanes", "lanes"],
    core: [["palazzo", 1]],
    inner: [
      ["palazzo", 0.55],
      ["casa", 1],
    ],
    outer: [
      ["casa", 0.75],
      ["casale", 1],
    ],
    holy: "chiesa",
    from: 1,
    farms: [
      ["casale", 0.7],
      ["casa", 1],
    ],
  },
  // Crete: white cubes with flat roofs, and houses with tiles and shutters in the towns by the sea.
  aegean: {
    plans: ["lanes", "lanes", "ribbon"],
    core: [["archontiko", 1]],
    inner: [
      ["archontiko", 0.5],
      ["spiti", 1],
    ],
    outer: [
      ["spiti", 0.75],
      ["metochi", 1],
    ],
    holy: "ekklisia",
    from: 1,
    farms: [
      ["metochi", 0.65],
      ["spiti", 1],
    ],
  },
  // Grenada: painted boards on posts, and shops under red tiles by the harbour.
  // Iwo Jima has no town that this draws: see `ashen`.
  ash: {
    plans: ["ribbon", "ribbon", "ribbon"],
    core: [["ashes", 1]],
    inner: [["ashes", 1]],
    outer: [["ashes", 1]],
    holy: "ashes",
    from: 9,
    farms: [["ashes", 1]],
  },
  volcano: {
    plans: ["ribbon", "ribbon", "lanes"],
    core: [["carenage", 1]],
    inner: [
      ["carenage", 0.45],
      ["gallery", 0.75],
      ["chattel", 1],
    ],
    outer: [
      ["chattel", 0.66],
      ["gallery", 1],
    ],
    holy: "anglican",
    from: 2,
    farms: [
      ["chattel", 0.8],
      ["gallery", 1],
    ],
  },
  // The wheat belt: boards under iron, along one street, with a hall that was church and dance floor in turn.
  wheatbelt: {
    plans: ["ribbon", "ribbon", "grid"],
    core: [["tinhouse", 1]],
    inner: [
      ["tinhouse", 0.7],
      ["cottage", 0.9],
      ["woolshed", 1],
    ],
    outer: [
      ["tinhouse", 0.75],
      ["cottage", 0.9],
      ["woolshed", 1],
    ],
    holy: "hall1",
    from: 1,
    farms: [["tinhouse", 1]],
  },
  steppe: {
    plans: ["ribbon", "rings", "rings"],
    core: [
      ["offices", 0.6],
      ["flats", 1],
    ],
    inner: [
      ["izba", 0.55],
      ["offices", 0.8],
      ["barn", 1],
    ],
    outer: [
      ["izba", 0.85],
      ["barn", 1],
    ],
    holy: "domes",
    from: 1,
    also: [["works", 3]],
    farms: [
      ["izba", 0.7],
      ["barn", 1],
    ],
  },
};
/** Malaya, whose towns were Chinese at heart and whose villages were Malay. */
const MALAYA: Style = {
  ...STYLES.jungle,
  core: [
    ["terrace3", 0.55],
    ["terrace", 0.9],
    ["flats", 1],
  ],
  inner: [
    ["terrace", 0.78],
    ["bungalow", 0.9],
    ["kampong", 1],
  ],
  outer: [
    ["kampong", 0.72],
    ["bungalow", 0.86],
    ["terrace", 1],
  ],
  also: [
    ["joss", 2],
    ["offices", 3],
  ],
  farms: [["kampong", 1]],
};
/** Luzon: a square with a stone church in every town, and houses of wood and palm leaves round it. */
const LUZON: Style = {
  ...STYLES.jungle,
  core: [
    ["terrace3", 0.35],
    ["terrace", 0.6],
    ["flats", 0.8],
    ["offices", 1],
  ],
  inner: [
    ["bungalow", 0.5],
    ["terrace", 0.7],
    ["kampong", 1],
  ],
  outer: [
    ["kampong", 0.8],
    ["bungalow", 1],
  ],
  holy: "simbahan",
  from: 1,
  also: [["offices", 3]],
  farms: [["kampong", 1]],
};
/** East of the frontier of 1939: Karelian and Russian villages of bare logs, with chapels of wood. */
const KARELIA: Style = {
  ...STYLES.taiga,
  core: STYLES.steppe.core,
  inner: [
    ["izba", 0.5],
    ["hirsi", 0.8],
    ["offices", 1],
  ],
  outer: [
    ["hirsi", 0.5],
    ["izba", 0.88],
    ["lato", 1],
  ],
  holy: "tsasouna",
};
/** East of the Dives the walls were of timber and clay. */
const AUGE: Style = {
  ...STYLES.bocage,
  core: [
    ["colombage", 0.6],
    ["maison", 1],
  ],
  inner: [
    ["colombage", 0.7],
    ["maison", 1],
  ],
  outer: [
    ["colombage", 0.7],
    ["longere", 1],
  ],
  farms: [
    ["colombage", 0.7],
    ["longere", 1],
  ],
};
/** The plain of the lower Rhine and Westphalia, and the north: red brick, and great farms. */
const PLAIN: Style = {
  ...STYLES.rhineland,
  core: [
    ["mietshaus", 0.8],
    ["gables", 0.92],
    ["offices", 1],
  ],
  inner: [
    ["mietshaus", 0.4],
    ["brick", 0.85],
    ["gables", 1],
  ],
  outer: [
    ["brick", 0.75],
    ["farm", 1],
  ],
  holy: "kirk",
  farms: [
    ["farm", 0.6],
    ["brick", 1],
  ],
};
/** Whether a place on the map of the Rhine lies there: north of the Sieg and west of the Harz. */
const bricks = (x: number, z: number) => z < 38 && x < 45;
const PITS = /^(essen|dortmund|duisburg|dorsten|hamm)$/;
const TIMBER = /^(lisieux|vimoutiers|pontleveque|bernay|troarn|laigle|mortagne)$/;
/** The beaches of 6 June 1944, where nobody had a harbour. The two that got one were towed over: see render/mulberry.ts. */
export const BEACHES = /^(utah|omaha|arromanches|courseulles|ouistreham)$/;
/** Places on the Falklands where nobody lived. The hills among them have only rocks on top. */
const HILLS = /^(sapper|wireless|tumbledown|william|longdon|twosisters|harriet|kent|challenger|fanning)$/;
const EMPTY = /^(airport|camilla|swan)$/;
/** What stands at places on Grenada that were not towns: how big, which way it faces, and whether it stands alone. */
const SITES: Record<string, [what: Building, size: number, turn: number, alone: boolean]> = {
  salines: ["salines", 0.3, 0.12, true],
  rupert: ["fortrupert", 0.2, 0.4, true],
  frederick: ["fortfrederick", 0.2, 1.2, true],
  govhouse: ["governor", 0.17, -0.5, true],
  trueblue: ["campus", 0.19, 0.2, true],
  grandanse: ["campus", 0.19, -0.6, true],
  calivigny: ["wards", 0.2, 0.3, false],
  richmond: ["wards", 0.17, 1.4, true],
};
/** The airfields of Iwo Jima: how big a strip is and which way it runs. */
const STRIPS: Record<string, [size: number, turn: number]> = {
  chidori: [0.26, 0.85],
  airfieldtwo: [0.26, 0.85],
  airfieldthree: [0.2, 0.2],
};
const VILLAGES = /^(nishi|motoyama|kita|minami|higashi)$/;
/** The bases of the resistance, and the two great Soviet airfields. */
const CAVES = /^(zhawar|torabora|jaji|marmul|sharafat|kamdesh)$/;
const RUNWAYS = /^(bagramfield|shindand)$/;
/** Places in the desert of 1991 where nobody lived: airfields, oil fields, and names that soldiers gave to empty ground. */
const AIRFIELDS = /^(jaber|salem|airport|jalibah|tallil)$/;
const OILFIELDS = /^(burgan|gudair|manaqish|rawdatayn|rumaila|wafra)$/;
const BARREN = /^(easting|ridge|mutla|cobra|causeway|echo|khanjar|abraq|ruqi|salmi|abdali)$/;
/** Soviet towns by their keys, in the winter of 1939. The great cities among them keep the look of the rest of Russia. */
const EASTERN =
  /^(leningrad|kronstadt|beloostrov|vaskelovo|volkhovstroy|lodeynoye|olonets|vidlitsa|vedlozero|petrozavodsk|medgora|porosozero|reboly|rugozero|kochkoma|soroka|kem|ukhta|voknavolok|kontokki)$/;
/**
 * How much of the middle of a city had burnt down by November 1945, about. Kagoshima lost 44 percent in one night of June and 93
 * by August, Nobeoka and Oita most of the town, Kumamoto and Fukuoka a fifth but in the middle. The others are estimates.
 */
const BURNT: Record<string, number> = {
  Kagoshima: 0.9,
  Nobeoka: 0.75,
  Oita: 0.7,
  Fukuoka: 0.6,
  Sasebo: 0.6,
  Kumamoto: 0.55,
  Miyakonojo: 0.5,
  Miyazaki: 0.5,
  Omuta: 0.5,
  Nagasaki: 0.5,
  Kurume: 0.4,
};
/**
 * How much of the middle of a German town lay in ruins by February 1945, about: nine tenths of the old town of Cologne, nearly all
 * of Jülich and Düren. After the articles of the towns, and an estimate for many. What was bombed later is not in it, and neither are
 * the towns that came through: see the calendar.
 */
const RUINED: Record<string, number> = {
  juelich: 0.95,
  dueren: 0.95,
  kleve_r: 0.85,
  emmerich: 0.9,
  goch_r: 0.7,
  geldern: 0.5,
  xanten: 0.3,
  wesel: 0.6,
  aachen: 0.6,
  geilenkirchen: 0.4,
  heinsberg: 0.5,
  eschweiler: 0.4,
  cologne: 0.85,
  bonn_r: 0.35,
  koblenz_r: 0.75,
  mainz_r: 0.65,
  bitburg: 0.7,
  pruem: 0.7,
  trier: 0.4,
  saarbruecken: 0.6,
  saarlautern: 0.7,
  euskirchen: 0.4,
  krefeld: 0.5,
  gladbach: 0.55,
  neuss: 0.35,
  duesseldorf: 0.55,
  duisburg: 0.7,
  essen: 0.75,
  dortmund: 0.75,
  wuppertal: 0.55,
  hamm: 0.6,
  muenster: 0.7,
  osnabrueck: 0.6,
  siegen_r: 0.7,
  giessen_r: 0.7,
  frankfurt_r: 0.65,
  darmstadt_r: 0.8,
  mannheim: 0.6,
  ludwigshafen: 0.65,
  karlsruhe: 0.4,
  heilbronn: 0.8,
  aschaffenburg_r: 0.4,
  nuremberg: 0.7,
  schweinfurt_r: 0.5,
  kassel_r: 0.85,
  hannover: 0.75,
  braunschweig: 0.75,
  bremen: 0.6,
  bielefeld: 0.4,
  magdeburg: 0.7,
  leipzig: 0.35,
  arnhem_r: 0.35,
  nijmegen_r: 0.3,
  venlo_r: 0.3,
};
/** Houses with walls in colours of their own, which are only a little lighter or darker. */
const OWN: Building[] = ["machiya", "yashiki", "minka", "kura", "ashes"];
/** Beside a house. */
const SIZES: Partial<Record<Building, number>> = {
  court: 0.85,
  shops: 0.85,
  gables: 0.9,
  offices: 1.1,
  farm: 0.85,
  hall: 0.95,
  yard: 0.95,
  terrace: 0.92,
  terrace3: 0.92,
  rowhouse: 0.9,
  redbarn: 0.95,
  narrow: 0.92,
  villa: 1.05,
  hof: 0.85,
  mietshaus: 1.02,
  wohnblock: 0.95,
};
const SPANS: Record<WayKind, Building> = { road: "bridge", track: "planks", rail: "girders" };
const STATIONS: Record<Look, Building> = {
  desert: "stopDesert",
  jungle: "stopJungle",
  polder: "stopPolder",
  gravel: "stopDesert",
  river: "stopRiver",
  island: "stopIsland",
  // Built by the same railway men from Japan.
  ridges: "stopIsland",
  // Built by the French, with walls and tiles like those of Malaya.
  monsoon: "stopJungle",
  steppe: "stopSteppe",
  maple: "stopMaple",
  taiga: "stopTaiga",
  // There were no railways.
  peat: "stopTaiga",
  volcano: "stopTaiga",
  ash: "stopTaiga",
  bocage: "stopPolder",
  upland: "stopPolder",
  rhineland: "stopPolder",
  stony: "stopDesert",
  // There were no railways, but for the ends of two Soviet lines.
  hindukush: "stopSteppe",
  // There were no railways.
  aegean: "stopDesert",
  wheatbelt: "stopTaiga",
};
/** Half the width of a dredge with its pond, in hexes. */
const DREDGE = 0.19;
/** Hexes in a span of a bridge, about. */
const SPAN = 0.15;
const pick = (from: Shares, luck: number) =>
  (from.find(([, upTo]) => luck < upTo) ?? from[from.length - 1])[0];

export type Laid = Map<Building, Copy[]>;
export type Marks = Map<string, { x: number; z: number; r: number; inside: boolean }>;
type Size = { w: number; d: number };

/** A landmark that stands: its size is that of one unit of its model, in hexes. */
export type Built = { shape: string; x: number; y: number; z: number; turn: number; size: number };

/** Countries with a style of their own on land that they share. */
const HOME: Partial<Record<string, Style>> = { malaya: MALAYA, island: MALAYA, luzon: LUZON };
export class Planner {
  readonly laid: Laid = new Map();
  /** The side streets of all towns. */
  readonly streets: Street[] = [];
  private ground: Ground;
  private white = new THREE.Color("#ffffff");
  private style: Style;
  private holy: Building;
  private theatre: string;
  /** Where each landmark stands, by its name, and how wide it is from its middle. */
  readonly marks: Marks = new Map();
  /** Where each shape of a landmark stands. */
  readonly built: Built[] = [];
  /** Landmarks that have another shape once they lie in ruins. */
  readonly falls: { whole: Building; ruin: Building; x: number; z: number }[] = [];
  /** Landmarks take their place before any house. */
  private kept: { x: number; z: number; r: number }[] = [];
  private sizes = new Map<Building, Size>();

  constructor(ground: Ground, theatre: string) {
    [this.ground, this.theatre] = [ground, theatre];
    this.style = HOME[theatre] ?? STYLES[ground.land.look];
    this.holy = theatre === "burma" ? "zedi" : this.style.holy;
  }
  private dry(x: number, z: number) {
    return this.ground.height(x, z) > DRY && this.ground.land.bank(x, z, true) > 0.03;
  }
  /** The front and the depth of a building of size 1. */
  private size(what: Building) {
    let s = this.sizes.get(what);
    if (!s) {
      const g = SHAPES[what](this.ground.land.country.town);
      g.computeBoundingBox();
      const { min, max } = g.boundingBox as THREE.Box3;
      s = { w: Math.max(max.x, -min.x) * 2, d: Math.max(max.z, -min.z) * 2 };
      g.dispose();
      this.sizes.set(what, s);
    }
    return s;
  }
  /** Rivers too small for the map that run through a town. */
  readonly channels: Street[] = [];
  private spanned: Point[] = [];
  private put(
    what: Building,
    x: number,
    z: number,
    turn: number,
    size: number,
    colour = this.white,
    y?: number,
  ) {
    const list = this.laid.get(what) ?? [];
    this.laid.set(what, list);
    list.push({ x, y: y ?? this.ground.height(x, z), z, turn, size, colour });
  }

  /** Puts up what the map names, as near to its true place as there is room for it. */
  landmarks(names: { text: string; points: Point[] }[], towns: Map<string, Point>) {
    const { land } = this.ground;
    for (const { text, points } of names) {
      const mark = LANDMARKS[text];
      if (!mark) continue;
      const home = towns.get(mark.town ?? "");
      const [x, z] = home ? [home[0] + (mark.off?.[0] ?? 0), home[1] + (mark.off?.[1] ?? 0)] : points[0];
      const { shape, size, turn = 0 } = mark;
      if (mark.bridge) {
        const far = (b: { x: number; z: number }) => Math.hypot(b.x - x, b.z - z);
        const [over] = land.bridges.filter((b) => b.kind === "road").toSorted((a, b) => far(a) - far(b));
        // The model is as long as its bridge, and has to stay as narrow as the road.
        if (over && far(over) < 2) {
          this.put(shape, over.x, over.z, over.turn, over.long * 1.25, undefined, over.y);
          this.marks.set(text, { x: over.x, z: over.z, r: 0.3, inside: false });
        }
        continue;
      }
      const { w, d } = this.size(shape);
      const r = (Math.max(w, d) / 2) * size;
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const plot = [-0.5, -0.25, 0, 0.25, 0.5].flatMap((u) =>
        [-0.5, -0.25, 0, 0.25, 0.5].map((v): Point => {
          const [a, b] = [u * w * size, v * d * size];
          return [cos * a + sin * b, cos * b - sin * a];
        }),
      );
      // Out from the true place in a spiral.
      for (let k = 0; k < 900; k++) {
        const [a, off] = [k * 2.4, 0.035 * Math.sqrt(k)];
        const [px, pz] = [x + Math.cos(a) * off, z + Math.sin(a) * off];
        if (this.kept.some((o) => Math.hypot(o.x - px, o.z - pz) < o.r + r + 0.02)) continue;
        if (!plot.every(([u, v]) => this.dry(px + u, pz + v) && land.wayOff(px + u, pz + v) > 0.05)) continue;
        this.kept.push({ x: px, z: pz, r: r + (mark.apart ?? 0) });
        this.put(shape, px, pz, turn, size);
        if (mark.ruin) {
          this.put(mark.ruin, px, pz, turn, size);
          this.falls.push({ whole: shape, ruin: mark.ruin, x: px, z: pz });
        }
        this.built.push({ shape, x: px, y: this.ground.height(px, pz), z: pz, turn, size });
        const inside = !!home || [...towns.values()].some(([tx, tz]) => Math.hypot(tx - px, tz - pz) < 0.6);
        this.marks.set(text, { x: px, z: pz, r, inside });
        break;
      }
    }
  }

  /** Builds one town, and gives back where its ships lie. */
  town(t: TownKind, x: number, z: number, seed: number): Point | null {
    if (this.theatre === "finland") {
      this.style = EASTERN.test(t.key) ? KARELIA : STYLES.taiga;
      this.holy = t.size > 2 && EASTERN.test(t.key) ? "domes" : this.style.holy;
    }
    if (this.theatre === "normandy") this.style = TIMBER.test(t.key) ? AUGE : STYLES.bocage;
    if (this.theatre === "rhine") {
      this.style = bricks(x, z) ? PLAIN : STYLES.rhineland;
      this.holy = this.style.holy;
    }
    const roll = dice(seed * 977 + 5);
    const { land } = this.ground;
    if (this.theatre === "iwo") {
      this.ashen(t, x, z, roll);
      return null;
    }
    const site = this.theatre === "grenada" ? SITES[t.key] : undefined;
    if (site) {
      this.site(site[0], x, z, site[1], site[2]);
      if (site[3]) return null;
    }
    if (land.look === "hindukush") {
      if (CAVES.test(t.key)) this.site("caves", x, z, 0.24, roll() * 3);
      else if (RUNWAYS.test(t.key)) this.site("afghanfield", x + 0.32, z + 0.24, 0.13, 1.3);
      else if (t.fort > 0) this.site("zastava", x - 0.42, z - 0.3, 0.16, roll() * 3);
    }
    // On a bare hill there are rocks, if nothing else was built on it.
    if (t.bare)
      return this.kept.some((o) => Math.hypot(o.x - x, o.z - z) < 0.5) ? null : this.summit(x, z, roll);
    if (land.look === "stony" && t.key === "abbey") return null;
    if (land.look === "peat" && HILLS.test(t.key)) return this.summit(x, z, roll);
    if (land.look === "peat" && EMPTY.test(t.key)) return null;
    // The farms and the dams there are drawn by wheat.ts.
    if (land.look === "wheatbelt" && (t.wheat > 0 || t.oasis)) return null;
    if (land.look === "gravel" && this.camped(t.key, x, z, roll)) return null;
    const beach = this.theatre === "normandy" && BEACHES.test(t.key);
    if (beach) this.surf(x, z, roll);
    // Nobody lived behind Utah Beach.
    if (beach && t.key === "utah") return null;
    // Streets follow the road.
    let street = 0.3 + roll();
    let least = 9;
    for (let a = 0; a < 24; a++) {
      const turn = (a / 24) * Math.PI;
      const off = land.wayOff(x + Math.cos(turn) * 0.45, z + Math.sin(turn) * 0.45);
      if (off < least) [least, street] = [off, turn];
    }
    const size = Math.min(t.size, 4);
    const reach = townReach(size) * 1.2;
    const jetty = land.look === "peat";
    const bay = t.port > 0 || jetty ? this.findBay(x, z) : null;
    const desert = land.look === "desert";
    const watered = desert && (t.name.startsWith("Bir") || t.oasis);
    const taken: Point[] = this.kept.filter((o) => Math.hypot(o.x - x, o.z - z) < 1).map((o) => [o.x, o.z]);
    const plan = new Plan(x, z, reach * 1.5 + 0.2);
    const sketch = SKETCHES[t.key];
    if (sketch) plan.flood(sketch, reach);
    for (const c of plan.channels) taken.push(...c.points);
    for (const o of this.kept) plan.fill(o.x, o.z, o.r);
    // Tents and crates of a supply dump stand here. See `Places.update`.
    if (t.size > 1) plan.fill(...this.ground.camp(x, z), 0.16);
    const yard = this.ground.ways.rails.yards.find((y) => y.hex === t.hex);
    if (yard) this.station(yard, plan);
    const middle = (what: Building, room: number, size: number) => {
      const [px, pz] = this.beside(x, z, room, taken);
      const { w, d } = this.size(what);
      this.put(what, px, pz, -street, size);
      plan.fill(px, pz, (Math.max(w, d) / 2) * size + 0.012);
    };
    // Fort Stotsenburg on Luzon had barracks and a parade ground, and no walls.
    if (t.name.startsWith("Fort") && this.theatre !== "luzon") middle("fort", 0.17, 0.13);
    if (watered) middle("well", 0.1, 0.11);
    if (t.size >= this.style.from || watered) middle(this.holy, 0.13, 0.1);
    if (t.size > 1 && land.look !== "peat") middle("market", 0.12, 0.13);
    // The Mannerheim Line had villages in it, and its bunkers stood round them.
    if (this.theatre === "finland" && t.fort > 0)
      for (let k = 0; k < Math.min(t.fort, 3) + 1; k++) middle("bunker", 0.24 + 0.1 * k, 0.13);
    for (const [what, least] of this.style.also ?? []) if (t.size >= least) middle(what, 0.13, 0.095);
    if (this.theatre === "rhine" && PITS.test(t.key))
      for (let k = 0; k < Math.min(t.size, 3); k++) middle("zeche", 0.3 + 0.12 * k, 0.12);

    const free = (px: number, pz: number) => this.dry(px, pz) && land.wayOff(px, pz) > 0.045;
    const walled = WALLED.includes(t.name);
    if (walled) this.ramparts(x, z, street, reach, plan);
    // The roads of the map are its main streets.
    for (const { kind, points } of this.ground.ways.lines) {
      if (kind === "rail") continue;
      const near = points.filter(([px, pz]) => Math.hypot(px - x, pz - z) < reach * 1.25);
      if (near.length < 2) continue;
      const line = near.slice(1).flatMap(([bx, bz], i) => {
        const [ax, az] = near[i];
        const n = Math.max(Math.round(Math.hypot(bx - ax, bz - az) / 0.03), 1);
        return Array.from({ length: n }, (_, k): Point => [
          ax + ((bx - ax) * k) / n,
          az + ((bz - az) * k) / n,
        ]);
      });
      plan.street(line, KERB, false, () => true);
    }
    if (sketch) this.span(plan.trace(sketch, reach, roll, free), plan);
    else plan.lay(this.style.plans[size < 2 ? 0 : size < 3 ? 1 : 2], reach, street, roll, free);
    plan.pave();
    // The river of the town ends where the sea begins.
    for (const c of plan.channels) {
      const end = c.points.findLastIndex(([px, pz]) => this.dry(px, pz));
      this.channels.push({ ...c, points: c.points.slice(0, end + 3) });
    }
    if (bay && size > 1) this.sheds(x, z, bay, plan, size);
    const homes = this.rows(
      plan,
      x,
      z,
      size,
      reach,
      roll,
      land.look === "island" ? (BURNT[t.name] ?? 0) : this.theatre === "rhine" ? (RUINED[t.key] ?? 0) : 0,
      sketch?.dense,
    );
    // A street ends at its last house.
    const lived = ([px, pz]: Point) => homes.some(([hx, hz]) => Math.hypot(hx - px, hz - pz) < 0.13);
    for (const s of plan.streets) {
      if (!s.drawn) continue;
      const first = s.points.findIndex(lived);
      if (first >= 0)
        this.streets.push({ ...s, points: s.points.slice(first, s.points.findLastIndex(lived) + 1) });
    }
    if (bay && jetty) this.landing(x, z, bay);
    else if (beach) return bay;
    else if (bay) this.harbour(t, x, z, bay, roll);
    if (t.fort > 0 && t.port > 0 && t.size < 4) this.defences(x, z, RING[Math.min(t.fort, 3)], roll);
    return t.port > 0 ? bay : null;
  }

  /** What stood where nobody lived, or nothing for a real town. */
  private camped(key: string, x: number, z: number, roll: () => number) {
    const free = (px: number, pz: number, r: number) =>
      [0, 1, 2, 3, 4, 5].every((k) => {
        const [qx, qz] = [px + Math.cos(k * 1.047) * r, pz + Math.sin(k * 1.047) * r];
        return this.dry(qx, qz) && this.ground.land.wayOff(qx, qz) > 0.05;
      });
    const near = (what: Building, size: number, r: number, turn = roll() * 3.14) => {
      for (let k = 0; k < 60; k++) {
        const [a, off] = [k * 2.4 + roll(), 0.16 + 0.06 * Math.sqrt(k)];
        const [px, pz] = [x + Math.cos(a) * off, z + Math.sin(a) * off];
        if (!free(px, pz, r) || this.kept.some((o) => Math.hypot(o.x - px, o.z - pz) < o.r + r)) continue;
        this.kept.push({ x: px, z: pz, r });
        this.put(what, px, pz, turn, size);
        return;
      }
    };
    if (AIRFIELDS.test(key)) {
      const turn = key === "airport" ? 1.1 : 0.4 + roll();
      near("runway", 0.13, 0.36, turn);
      for (let k = 0; k < 7; k++) near("shelter", 0.055, 0.045, turn + (k % 2 ? 0 : Math.PI));
      return true;
    }
    if (OILFIELDS.test(key)) {
      near("tankfarm", 0.15, 0.15);
      for (let k = 0; k < 3; k++) near("gathering", 0.1, 0.08);
      return key !== "wafra";
    }
    return BARREN.test(key);
  }
  /** What stood on Iwo Jima: strips, bunkers, caves in the hills, and the remains of villages. */
  private ashen(t: TownKind, x: number, z: number, roll: () => number) {
    const strip = STRIPS[t.key];
    if (strip) this.site("ashstrip", x, z, ...strip);
    if (t.key === "sulphur") this.site("sulphurmine", x, z, 0.2, 0.4);
    const near = (what: Building, size: number, out: number, turn: number) => {
      const r = 0.7 * size;
      for (let k = 0; k < 90; k++) {
        const [a, off] = [k * 2.4 + roll(), out + 0.05 * Math.sqrt(k)];
        const [px, pz] = [x + Math.cos(a) * off, z + Math.sin(a) * off];
        const [ex, ez] = [px + r, pz + r];
        if (!this.dry(px, pz) || !this.dry(ex, ez) || this.ground.land.wayOff(px, pz) < r + 0.02) continue;
        if (this.kept.some((o) => Math.hypot(o.x - px, o.z - pz) < o.r + r)) continue;
        this.kept.push({ x: px, z: pz, r });
        this.put(what, px, pz, turn, size);
        return;
      }
    };
    const village = VILLAGES.test(t.key);
    if (village) for (let k = 0; k < 7; k++) near("levelled", 0.1 + roll() * 0.04, 0.12, roll() * 3);
    // Slits looked down to the beaches in the south, and in the north to the hill next to them.
    for (let k = 0; k < Math.round(t.fort * 2); k++)
      near("pillbox", 0.1, village ? 0.34 : 0.16, -0.4 + roll() * 0.8);
    if (t.bare && t.fort >= 1)
      for (let k = 0; k < 3; k++) near("cavemouth", 0.15 + roll() * 0.05, 0.1, roll() * 1.6 - 0.8);
  }
  /** One building with nothing on its plot, as near to its place as the roads and the sea let it. */
  private site(what: Building, x: number, z: number, size: number, turn: number) {
    const { w, d } = this.size(what);
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const plot = [-0.5, -0.25, 0, 0.25, 0.5].flatMap((u) =>
      [-0.5, 0, 0.5].map((v): Point => [
        cos * u * w * size + sin * v * d * size,
        cos * v * d * size - sin * u * w * size,
      ]),
    );
    for (let k = 0; k < 500; k++) {
      const [a, off] = [k * 2.4, 0.035 * Math.sqrt(k)];
      const [px, pz] = [x + Math.cos(a) * off, z + Math.sin(a) * off];
      if (!plot.every(([u, v]) => this.dry(px + u, pz + v) && this.ground.land.wayOff(px + u, pz + v) > 0.04))
        continue;
      const top = Math.max(...plot.map(([u, v]) => this.ground.height(px + u, pz + v)));
      this.kept.push({ x: px, z: pz, r: (Math.min(Math.max(w, d), 2.5) / 2) * size });
      this.put(what, px, pz, turn, size, undefined, top);
      return;
    }
  }
  /** The top of a hill: a few crags in a line. */
  private summit(x: number, z: number, roll: () => number) {
    const turn = -0.25 + roll() * 0.5;
    for (let k = 0; k < 4; k++) {
      const off = (k - 1.5) * 0.2;
      const [px, pz] = [x + Math.cos(turn) * off, z - Math.sin(turn) * off + (roll() - 0.5) * 0.1];
      if (this.ground.land.wayOff(px, pz) > 0.05)
        this.put("crag", px, pz, turn + (roll() - 0.5) * 0.6, 0.11 + roll() * 0.05);
    }
    return null;
  }
  /** Rows of obstacles where the tide comes in, on every piece of shore close by. */
  private surf(x: number, z: number, roll: () => number) {
    const done: Point[] = [];
    for (let k = 0; k < 900; k++) {
      const [a, r] = [roll() * 6.28, 0.25 + roll() * 1.3];
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      const at = (dx: number, dz: number) => this.ground.height(px + dx, pz + dz);
      if (Math.abs(at(0, 0) + 0.004) > 0.006 || done.some((o) => Math.hypot(o[0] - px, o[1] - pz) < 0.26))
        continue;
      const [dx, dz] = [at(0.08, 0) - at(-0.08, 0), at(0, 0.08) - at(0, -0.08)];
      // Flat ground that is as low is a marsh, and not a beach.
      if (Math.hypot(dx, dz) < 0.004) continue;
      done.push([px, pz]);
      // They stood along the water. The stakes were furthest out.
      this.put("obstacles", px, pz, Math.atan2(-dx, -dz), 0.1, undefined, 0);
    }
  }
  /** A jetty, from the last dry ground on the way to the water. */
  private landing(x: number, z: number, bay: Point) {
    const long = Math.hypot(bay[0] - x, bay[1] - z) || 1;
    // A farm stood by its jetty. One further off belongs to somebody else.
    if (long > 1.6) return;
    const [dx, dz] = [(bay[0] - x) / long, (bay[1] - z) / long];
    let [px, pz] = [x, z];
    for (let k = 0; k < 80 && this.dry(px, pz); k++) [px, pz] = [px + dx * 0.02, pz + dz * 0.02];
    this.put("jetty", px - dx * 0.03, pz - dz * 0.03, -Math.atan2(dz, dx), 0.14, this.wall(0.4, "jetty"), 0);
  }

  /** Houses along both sides of every street, close together in the middle and far apart at the edge. */
  private rows(
    plan: Plan,
    x: number,
    z: number,
    size: number,
    reach: number,
    roll: () => number,
    burnt = 0,
    dense = 1,
  ) {
    const { core, inner, outer } = this.style;
    const { land } = this.ground;
    const fits = (px: number, pz: number) => this.dry(px, pz) && land.wayOff(px, pz) > 0.045;
    // Every place on a street where a house could begin, from the middle of the town outwards.
    const fronts = plan.streets.flatMap(({ points, half }) =>
      points.slice(1).flatMap(([bx, bz], i) => {
        const [ax, az] = points[i];
        const long = Math.hypot(bx - ax, bz - az) || 1;
        const [nx, nz] = [-(bz - az) / long, (bx - ax) / long];
        const far = Math.hypot(bx - x, bz - z) / reach;
        const steps = Math.max(Math.round(long / 0.017), 1);
        return Array.from({ length: steps * 2 }, (_, k) => {
          const [t, s] = [(k >> 1) / steps, k & 1 ? 1 : -1];
          return { x: bx + (ax - bx) * t, z: bz + (az - bz) * t, nx: nx * s, nz: nz * s, half, far };
        });
      }),
    );
    fronts.sort((a, b) => a.far - b.far);
    const homes: Point[] = [];
    for (const f of fronts) {
      if (homes.length >= HOUSES[size]) break;
      const edge = f.far / dense + (roll() - 0.5) * 0.35;
      // Gaps between the houses grow towards the fields.
      if (edge > 0.7 && roll() < 0.55 + (edge - 0.7)) continue;
      if (size < 2 && roll() < 0.75) continue;
      const shares = size > 2 && edge < 0.36 ? core : size > 1 && edge < 0.66 ? inner : outer;
      // Fire took the middle first, and jumped over some streets.
      const lost = burnt > 0 && edge < 0.35 + burnt * 0.6 && roll() < burnt;
      // Storehouses were left standing, because they had been built for that.
      const stump = () => (land.look !== "island" ? "truemmer" : roll() < 0.1 ? "kura" : "ashes");
      const what = lost ? stump() : pick(shares, roll());
      const scale = HOUSE * (0.86 + roll() * 0.24) * (SIZES[what] ?? 1);
      const { w, d } = this.size(what);
      const back = f.half + (d * scale) / 2 + (edge > 0.7 ? roll() * 0.03 : 0);
      const [px, pz] = [f.x + f.nx * back, f.z + f.nz * back];
      // Its door looks at the street.
      const turn = Math.atan2(-f.nx, -f.nz);
      if (!plan.take(px, pz, turn, w * scale, d * scale, fits)) continue;
      this.put(what, px, pz, turn, scale, this.wall(roll(), what));
      homes.push([px, pz]);
    }
    return homes;
  }

  /** The station: its hall on the side of the town, platforms between the tracks, and goods and coal beyond them. */
  private station({ main, out, tracks, stub, size }: Yard, plan: Plan) {
    const { land } = this.ground;
    const scale = 0.12;
    for (const line of [main, ...tracks]) for (const p of line) plan.fill(...p, 0.042);
    const ok = (x: number, z: number) => this.dry(x, z);
    const mid = (main.length - 1) / 2;
    /** Puts something beside the main line: `u` along it from the middle, -1 to 1, and `off` away from the town. */
    const place = (what: Building, u: number, off: number, face: 1 | -1, size = scale, free = false) => {
      const i = Math.round(mid * (1 + u));
      if (!main[i]) return false;
      const [dx, dz] = along(main, i);
      const [x, z] = [main[i][0] - dz * out * off, main[i][1] + dx * out * off];
      // It faces the track.
      const turn = Math.atan2(dz * out * face, -dx * out * face);
      const { w, d } = this.size(what);
      if (!ok(x, z) || (!free && !plan.take(x, z, turn, w * size, d * size, ok))) return false;
      this.put(what, x, z, turn, size);
      return true;
    };
    const halt = size < 2;
    const hall = STATIONS[land.look];
    const big = halt ? 0.075 : size > 3 ? 0.15 : scale;
    const back = 0.044 + 0.5 * big;
    // On a bend it needs to stand further back.
    const spots = [0, 0.012, 0.026].flatMap((more) => [0, 0.2, -0.2, 0.4, -0.4, 0.6].map((u) => [u, more]));
    spots.some(([u, more]) => place(hall, u, -back - more, 1, big));
    if (halt) return;
    // The island between the first two tracks.
    if (tracks.length) {
      const long = main.length * 0.03;
      const n = Math.max(Math.floor((long * 0.5) / scale), 1);
      for (let k = 0; k < n; k++) {
        const u = (((k + 0.5) / n - 0.5) * n * scale * 2) / long;
        place(
          size > 2 && Math.abs(k + 0.5 - n / 2) < n / 3 ? "shelter" : "platform",
          u,
          0.065,
          1,
          scale,
          true,
        );
      }
    }
    const far = tracks.length ? [0, 0.13, 0.205, 0.28][tracks.length] : 0;
    if (size > 2 && tracks.length) place("footbridge", 0.3, 0.062, 1, 0.11, true);
    place("goods", -0.3, far + 0.085, -1);
    place("tower", 0.62, far + 0.07, -1, 0.1);
    place("coal", 0.3, far + 0.075, -1, 0.11);
    for (const u of [-0.96, 0.96]) place("signal", u, -0.058, 1, 0.12, true);
    const last = tracks[tracks.length - 1];
    if (stub && last) {
      const i = last.length - 1;
      const [dx, dz] = along(last, i);
      this.put("buffer", ...last[i], -Math.atan2(dz, dx), 0.13);
    }
    if (size > 3) {
      place("turntable", 0.82, far + 0.13, -1, 0.15);
      place("roundhouse", -0.75, far + 0.12, -1, 0.17);
    }
  }

  /** Long sheds behind the quay. */
  private sheds(x: number, z: number, bay: Point, plan: Plan, size: number) {
    const long = Math.hypot(bay[0] - x, bay[1] - z) || 1;
    const [dx, dz] = [(bay[0] - x) / long, (bay[1] - z) / long];
    const turn = Math.atan2(dx, dz);
    const { w, d } = this.size("shed");
    const scale = 0.1;
    const ok = (a: number, b: number) => this.dry(a, b) && this.ground.land.wayOff(a, b) > 0.045;
    for (let k = 0; k < size + 1; k++) {
      const off = (k - size / 2) * w * scale * 1.12;
      let [px, pz] = [x - dz * off, z + dx * off];
      for (let i = 0; i < 50 && this.dry(px + dx * 0.12, pz + dz * 0.12); i++)
        [px, pz] = [px + dx * 0.03, pz + dz * 0.03];
      for (let i = 0; i < 4; i++, px -= dx * 0.03, pz -= dz * 0.03)
        if (plan.take(px, pz, turn, w * scale, d * scale, ok)) {
          this.put("shed", px, pz, turn, scale);
          break;
        }
    }
  }

  /** A wall in a square with a gate wherever a road goes through. */
  private ramparts(x: number, z: number, street: number, reach: number, plan: Plan) {
    const { land } = this.ground;
    const half = reach * 0.8;
    const n = Math.round((half * 2) / 0.085);
    for (let side = 0; side < 4; side++) {
      const a = street + (side * Math.PI) / 2;
      const [cos, sin] = [Math.cos(a), Math.sin(a)];
      let gate = -9;
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * half * 2;
        const [px, pz] = [x + cos * u - sin * half, z + sin * u + cos * half];
        if (!this.dry(px, pz)) continue;
        plan.fill(px, pz, 0.035);
        const off = land.wayOff(px, pz);
        if (off < 0.07 || k === Math.floor(n / 2)) {
          if (k - gate > 3) this.put("gate", px, pz, -a, 0.12);
          if (k - gate > 3) gate = k;
        } else if (k - gate > 1) this.put("rampart", px, pz, -a, 0.085 * 1.02);
      }
    }
  }

  private wall(luck: number, what: Building) {
    if (OWN.includes(what)) return new THREE.Color().setScalar(0.82 + luck * 0.18);
    const { walls } = this.ground.land.country.town;
    return new THREE.Color(walls[Math.floor(luck * walls.length)]);
  }

  /** Farms and hamlets on the open land and between the fields. */
  farms() {
    if (this.theatre === "finland") this.style = STYLES.taiga;
    if (this.theatre === "normandy") this.style = STYLES.bocage;
    if (this.theatre === "rhine") this.style = STYLES.rhineland;
    const { land } = this.ground;
    const { green } = land.country;
    if (!green) return;
    const roll = dice(4243);
    const { nx, nz, kindA, kindB, kindC } = land.coarse;
    const often = green.farms / (COARSE * COARSE);
    for (let i = 0; i < nx * nz; i++) {
      if (roll() > often) continue;
      const at = i * 4;
      const wild = kindA[at] * 0.6 + kindA[at + 1] + kindA[at + 2] + kindA[at + 3] + kindB[at + 2];
      if (wild + (kindC ? kindC[at] + kindC[at + 1] + kindC[at + 3] : 0) > 0.35) continue;
      const [x, z] = [(i % nx) / COARSE - EDGE, Math.floor(i / nx) / COARSE - EDGE];
      if (x < 0 || z < 0 || x > this.ground.width - 1 || z > this.ground.depth - 1) continue;
      if (land.mark(x, z, 1) > 0 || Math.abs(land.mark(x, z, 2)) > 0.3) continue;
      const turn = roll() * 6.28;
      const houses = 1 + Math.floor(roll() * roll() * 5);
      for (let k = 0; k < houses; k++) {
        const [px, pz] = [x + Math.cos(turn + k * 2.2) * 0.12 * k, z + Math.sin(turn + k * 2.2) * 0.12 * k];
        if (!this.dry(px, pz) || !this.dry(px, pz + 0.05) || land.wayOff(px, pz) < 0.1) continue;
        const timber = this.theatre === "normandy" && x > 36 && z < 32;
        const flat = this.theatre === "rhine" && bricks(x, z);
        const what = pick((timber ? AUGE : flat ? PLAIN : this.style).farms, roll());
        const size = HOUSE * (0.85 + roll() * 0.25) * (SIZES[what] ?? 1);
        this.put(what, px, pz, turn + Math.floor(roll() * 2) * 1.57, size, this.wall(roll(), what));
      }
    }
  }
  /** Malaya's tin came from ponds in the valleys, with a dredge on each. */
  dredges() {
    if (this.theatre !== "malaya") return;
    const { land } = this.ground;
    const roll = dice(1938);
    const { nx, nz, kindB } = land.coarse;
    const done: Point[] = [];
    for (let i = 0; i < nx * nz; i++) {
      if (kindB[i * 4 + 1] < 0.7 || roll() > 0.12) continue;
      const [x, z] = [(i % nx) / COARSE - EDGE, Math.floor(i / nx) / COARSE - EDGE];
      if (land.mark(x, z, 1) > 0 || land.wayOff(x, z) < 0.4) continue;
      if (done.some(([a, b]) => Math.hypot(a - x, b - z) < 1.3)) continue;
      const shore = Array.from({ length: 8 }, (_, k): Point => [
        x + Math.cos(k * 0.785) * DREDGE,
        z + Math.sin(k * 0.785) * DREDGE,
      ]);
      if (!shore.every(([a, b]) => this.dry(a, b))) continue;
      const high = shore.map(([a, b]) => this.ground.height(a, b));
      if (Math.max(...high) - Math.min(...high) > DREDGE * 0.14) continue;
      done.push([x, z]);
      this.put("dredge", x, z, roll() * 6.28, DREDGE, undefined, Math.max(...high) + 0.002);
    }
  }
  /** Stone bridges for the streets of a town, where no way of the map has one already. */
  private span(crossings: Crossing[], plan: Plan) {
    const { land } = this.ground;
    for (const { from, to } of crossings) {
      const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      // A street also breaks off at a road or a house.
      if ((this.dry(x, z) && !plan.wet(x, z)) || land.bridges.some((b) => Math.hypot(b.x - x, b.z - z) < 0.3))
        continue;
      if (this.spanned.some((b) => Math.hypot(b[0] - x, b[1] - z) < 0.2)) continue;
      this.spanned.push([x, z]);
      const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
      const long = Math.hypot(dx, dz);
      // Only a corner of the bank.
      if (long < 0.14) continue;
      const n = Math.max(Math.round(long / 0.1), 2);
      const y = Math.max(this.ground.height(...from), this.ground.height(...to), 0.024) + 0.006;
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        const [px, pz] = [from[0] + dx * u, from[1] + dz * u];
        this.put("arches", px, pz, -Math.atan2(dz, dx), long / n, undefined, y);
      }
    }
  }
  bridges() {
    for (const { kind, x, z, turn, long, y } of this.ground.land.bridges) {
      const n = Math.max(Math.round(long / SPAN), 1);
      const [cos, sin] = [Math.cos(turn), -Math.sin(turn)];
      for (let k = 0; k < n; k++) {
        const off = ((k + 0.5) / n - 0.5) * long;
        this.put(SPANS[kind], x + cos * off, z + sin * off, turn, long / n, undefined, y);
      }
    }
  }

  /** A free spot near the middle, off the road. */
  private beside(x: number, z: number, room: number, taken: Point[]): Point {
    let best: Point = [x, z];
    let score = -9;
    for (let k = 0; k < 60; k++) {
      const [a, r] = [k * 2.4, 0.08 + k * 0.005];
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      const free = Math.min(1, ...taken.map(([ax, az]) => Math.hypot(ax - px, az - pz) / 0.3));
      const s =
        Math.min(this.ground.land.wayOff(px, pz) / room, 1.2) + free + (this.dry(px, pz) ? 0 : -5) - r;
      if (s > score) [best, score] = [[px, pz], s];
    }
    taken.push(best);
    return best;
  }

  /** The nearest open water. */
  private findBay(x: number, z: number): Point | null {
    for (let r = 0.4; r < 3; r += 0.1)
      for (let a = 0; a < 32; a++) {
        const [cos, sin] = [Math.cos(a / 5.09), Math.sin(a / 5.09)];
        const [px, pz] = [x + cos * r, z + sin * r];
        const sea = (r: number) => this.ground.height(px + cos * r, pz + sin * r) <= DRY;
        if (sea(0) && sea(0.35) && !(Math.abs(this.ground.land.bank(px, pz) + 0.12) < 0.12)) return [px, pz];
      }
    return null;
  }

  /** Moles that reach out and bend round the ships, a light at the end of each, and cranes on the quay. */
  private harbour(t: TownKind, x: number, z: number, bay: Point, roll: () => number) {
    const long = Math.hypot(bay[0] - x, bay[1] - z) || 1;
    const [dx, dz] = [(bay[0] - x) / long, (bay[1] - z) / long];
    const arms = t.size > 2 ? [-1, 1] : [1];
    for (const side of arms) {
      const wide = (0.3 + t.size * 0.05) * side;
      // From the land outwards until there is water.
      let [px, pz] = [x + dz * -wide, z + dx * wide];
      for (let k = 0; k < 40 && this.dry(px, pz); k++) [px, pz] = [px + dx * 0.05, pz + dz * 0.05];
      [px, pz] = [px - dx * 0.08, pz - dz * 0.08];
      let turn = Math.atan2(dz, dx);
      const steps = 6 + t.size;
      for (let k = 0; k < steps; k++) {
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        [px, pz] = [px + cos * 0.045, pz + sin * 0.045];
        this.put("mole", px, pz, -turn, 0.09, undefined, 0.012);
        [px, pz] = [px + cos * 0.045, pz + sin * 0.045];
        if (k > 2) turn -= 0.3 * side;
      }
      this.put("light", px, pz, 0, 0.085, undefined, 0.012);
    }
    for (let k = 0; k < Math.min(1 + t.levels / 2, 4); k++) {
      const off = (k - Math.min(t.levels / 4, 1.5)) * 0.13;
      let [px, pz] = [x + dx * 0.05 - dz * off, z + dz * 0.05 + dx * off];
      for (let i = 0; i < 40 && this.dry(px + dx * 0.05, pz + dz * 0.05); i++)
        [px, pz] = [px + dx * 0.04, pz + dz * 0.04];
      if (this.dry(px, pz)) this.put("crane", px, pz, -Math.atan2(dz, dx) + (roll() - 0.5) * 0.5, 0.1);
    }
  }

  /** Wire from shore to shore with strongpoints behind it. The roads go through. */
  private defences(x: number, z: number, ring: number, roll: () => number) {
    const n = Math.round((ring * Math.PI * 2) / WIRE);
    const spot = (i: number): Point => {
      const a = (i / n) * Math.PI * 2;
      const r = ring * (1 + 0.07 * Math.sin(a * 5 + x) + 0.04 * Math.sin(a * 11));
      return [x + Math.cos(a) * r, z + Math.sin(a) * r];
    };
    for (let i = 0; i < n; i++) {
      const [a, b] = [spot(i), spot(i + 1)];
      const [px, pz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!this.dry(...a) || !this.dry(...b)) continue;
      if (this.ground.land.wayOff(px, pz) > 0.09)
        this.put("wire", px, pz, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]));
      if (i % 6 !== 2) continue;
      const [qx, qz] = [px + (x - px) * 0.08, pz + (z - pz) * 0.08];
      if (this.dry(qx, qz) && this.ground.land.wayOff(qx, qz) > 0.12)
        this.put("post", qx, qz, Math.atan2(-(pz - z), px - x) + roll() - 0.5, 0.085);
    }
  }
}
