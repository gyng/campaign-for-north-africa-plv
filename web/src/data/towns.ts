// What the towns of a country have that others built on the same kind of land do not, by the key of its theatre. Most have nothing.
// The planner in render/land/town.ts puts them up.
import type { Building } from "../render/land/town.ts";

/** Ways to build that belong to a region and not to a kind of land. */
export type StyleName = "malaya" | "luzon" | "karelia" | "auge" | "plain";
/** A part of the map, in hexes. */
type Box = { left?: number; right?: number; top?: number; bottom?: number };
export const within = (box: Box | undefined, x: number, z: number) =>
  !!box &&
  x > (box.left ?? -Infinity) &&
  x < (box.right ?? Infinity) &&
  z > (box.top ?? -Infinity) &&
  z < (box.bottom ?? Infinity);

/** Places in a desert where nobody lived, by the keys of their towns. */
export type Camps = { airfields: string[]; oilfields: string[]; barren: string[] };
/** Everything below names towns by their keys. */
export type Townscape = {
  /** How they are built, if not as on all land of that look, and what people pray in. */
  style?: StyleName;
  holy?: Building;
  /** Towns that are built in another way, by name or else by where they are. Farms go by where they are. */
  others?: { style: StyleName; towns?: string[]; box?: Box; /** In the greater towns. */ holy?: Building }[];
  /** What stands at places that were not towns: how big, which way it faces, and whether it stands alone. */
  sites?: Record<string, [what: Building, size: number, turn: number, alone: boolean]>;
  caves?: string[];
  runways?: string[];
  /** A small fort stands beside each fortified town. */
  outposts?: true;
  /** Only rocks on top, and nothing at all. */
  hills?: string[];
  empty?: string[];
  camps?: Camps;
  /** Landing beaches. Behind an empty one nobody lived. */
  beaches?: Record<string, "lived" | "empty">;
  /** Forts without walls. */
  openForts?: true;
  /** Bunkers stand round fortified towns. */
  bunkers?: true;
  /** Towns with coal mines. */
  pits?: string[];
  /** How much of the middle of a town lies in ruins, and what was left standing among the ashes. Without that it is rubble. */
  ruins?: Record<string, number>;
  stood?: Building;
  /** An island of ash: how big its strips are and which way they run, and the villages. */
  ashen?: { strips: Record<string, [size: number, turn: number]>; villages: string[] };
  /** Tin dredges on ponds in the valleys. */
  dredges?: true;
};

export const TOWNSCAPES: Record<string, Townscape> = {
  malaya: { style: "malaya", dredges: true },
  island: { style: "malaya" },
  // Fort Stotsenburg had barracks and a parade ground, and no walls.
  luzon: { style: "luzon", openForts: true },
  burma: { holy: "zedi" },
  finland: {
    // Soviet towns, in the winter of 1939. The great cities among them keep the look of the rest of Russia.
    others: [
      {
        style: "karelia",
        holy: "domes",
        towns: [
          "leningrad",
          "kronstadt",
          "beloostrov",
          "vaskelovo",
          "volkhovstroy",
          "lodeynoye",
          "olonets",
          "vidlitsa",
          "vedlozero",
          "petrozavodsk",
          "medgora",
          "porosozero",
          "reboly",
          "rugozero",
          "kochkoma",
          "soroka",
          "kem",
          "ukhta",
          "voknavolok",
          "kontokki",
        ],
      },
    ],
    // The Mannerheim Line had villages in it.
    bunkers: true,
  },
  normandy: {
    // East of the Dives the walls were of timber and clay.
    others: [
      {
        style: "auge",
        towns: ["lisieux", "vimoutiers", "pontleveque", "bernay", "troarn", "laigle", "mortagne"],
        box: { left: 36, bottom: 32 },
      },
    ],
    // Nobody had a harbour there on 6 June 1944. The two that got one were towed over: see render/mulberry.ts.
    beaches: {
      utah: "empty",
      omaha: "lived",
      arromanches: "lived",
      courseulles: "lived",
      ouistreham: "lived",
    },
  },
  rhine: {
    // Red brick north of the Sieg and west of the Harz.
    others: [{ style: "plain", box: { right: 45, bottom: 38 } }],
    pits: ["essen", "dortmund", "duisburg", "dorsten", "hamm"],
    // By February 1945, about: nine tenths of the old town of Cologne, nearly all of Jülich and Düren. After the articles of the
    // towns, and an estimate for many. What was bombed later is not in it, and neither are the towns that came through: see the
    // calendar.
    ruins: {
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
    },
  },
  kyushu: {
    // Burnt down by November 1945, about. Kagoshima lost 44 percent in one night of June and 93 by August, Nobeoka and Oita most of
    // the town, Kumamoto and Fukuoka a fifth but in the middle. The others are estimates.
    ruins: {
      kagoshima: 0.9,
      nobeoka: 0.75,
      oita: 0.7,
      fukuoka: 0.6,
      sasebo: 0.6,
      kumamoto: 0.55,
      miyakonojo: 0.5,
      miyazaki: 0.5,
      omuta: 0.5,
      nagasaki: 0.5,
      kurume: 0.4,
    },
    // Storehouses had been built for that.
    stood: "kura",
  },
  grenada: {
    sites: {
      salines: ["salines", 0.3, 0.12, true],
      rupert: ["fortrupert", 0.2, 0.4, true],
      frederick: ["fortfrederick", 0.2, 1.2, true],
      govhouse: ["governor", 0.17, -0.5, true],
      trueblue: ["campus", 0.19, 0.2, true],
      grandanse: ["campus", 0.19, -0.6, true],
      calivigny: ["wards", 0.2, 0.3, false],
      richmond: ["wards", 0.17, 1.4, true],
    },
  },
  falklands: {
    hills: [
      "sapper",
      "wireless",
      "tumbledown",
      "william",
      "longdon",
      "twosisters",
      "harriet",
      "kent",
      "challenger",
      "fanning",
    ],
    empty: ["airport", "camilla", "swan"],
  },
  cassino: { empty: ["abbey"] },
  iwo: {
    ashen: {
      strips: {
        chidori: [0.26, 0.85],
        airfieldtwo: [0.26, 0.85],
        airfieldthree: [0.2, 0.2],
      },
      villages: ["nishi", "motoyama", "kita", "minami", "higashi"],
    },
  },
  afghan: {
    // The bases of the resistance, and the two great Soviet airfields.
    caves: ["zhawar", "torabora", "jaji", "marmul", "sharafat", "kamdesh"],
    runways: ["bagramfield", "shindand"],
    outposts: true,
  },
  gulf: {
    // Airfields, oil fields, and names that soldiers gave to empty ground.
    camps: {
      airfields: ["jaber", "salem", "airport", "jalibah", "tallil"],
      oilfields: ["burgan", "gudair", "manaqish", "rawdatayn", "rumaila", "wafra"],
      barren: [
        "easting",
        "ridge",
        "mutla",
        "cobra",
        "causeway",
        "echo",
        "khanjar",
        "abraq",
        "ruqi",
        "salmi",
        "abdali",
      ],
    },
  },
};
