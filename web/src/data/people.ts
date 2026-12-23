// The player's own commander ("axis", "commonwealth") and who led each unit between 24 March and 18 June 1941,
// or on the day it arrives. Ranks are those held then. Units whose commander is not established are left out,
// and people without a free photograph have only a name.
// Photographs lie in public/people. Each was only cropped, scaled and toned; that is a change the CC BY-SA licence
// asks us to state, so show it with the credit.
import { PHOTOS } from "./photos.ts";

export type Person = {
  name: string;
  rank: string;
  photo?: Photo;
  /** Whose orders he follows, where that is worth telling. */
  under?: string;
  /** Who leads the army in the field for him. */
  field?: string;
};
export type Photo = { file: string; credit: string; licence: string; source: string };

const PD = "Public domain";
const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const AWM = "https://www.awm.gov.au/collection/";

export const PEOPLE: Record<string, Person> = {
  axis: {
    name: "Erwin Rommel",
    rank: "Lieutenant General",
    photo: {
      file: "axis.webp",
      credit: "Valtingojer / Narodowe Archiwum Cyfrowe",
      licence: PD,
      source: COMMONS + "Rommel_Erwin_(2-2013).jpg",
    },
  },
  commonwealth: {
    name: "Archibald Wavell",
    rank: "General",
    photo: {
      file: "commonwealth.webp",
      credit: "James Jarche, No 1 Army Film & Photographic Unit / Imperial War Museums, E 5448",
      licence: PD,
      source: COMMONS + "British_Generals_1939-1945_E5448.jpg",
    },
  },

  // Relieved on 16 May by Heinrich Kirchheim.
  light5: {
    name: "Johannes Streich",
    rank: "Major General",
    photo: {
      file: "light5.webp",
      credit: "Bundesarchiv, Bild 146-1993-095-33A / CC-BY-SA 3.0",
      licence: "CC BY-SA 3.0 DE",
      source: COMMONS + "Bundesarchiv_Bild_146-1993-095-33A,_Johannes_Streich.jpg",
    },
  },
  recon3: {
    name: "Irnfried von Wechmar",
    rank: "Lieutenant Colonel",
    photo: {
      file: "recon3.webp",
      credit: "Gessl / Narodowe Archiwum Cyfrowe",
      licence: PD,
      source:
        COMMONS +
        "Dow%C3%B3dca_batalionu_rozpoznawczego_Freiherr_von_Wechmar_podczas_rozmowy_z_oficerami_(2-2037).jpg",
    },
  },
  // Wounded on 13 May; Maximilian von Herff stood in, then Walter Neumann-Silkow from 26 May.
  panzer15: {
    name: "Hans-Karl von Esebeck",
    rank: "Major General",
    photo: {
      file: "panzer15.webp",
      credit: "Unknown author / Narodowe Archiwum Cyfrowe",
      licence: PD,
      source: COMMONS + "Hans-Karl_Freiherr_von_Esebeck.jpg",
    },
  },

  ariete: {
    name: "Ettore Baldassarre",
    rank: "Major General",
    photo: {
      file: "ariete.webp",
      credit: "Unknown author",
      licence: PD,
      source: "https://en.wikipedia.org/wiki/File:Ettore_Baldassarre.jpg",
    },
  },
  brescia: { name: "Bortolo Zambon", rank: "Major General" },
  trento: {
    name: "Luigi Nuvoloni",
    rank: "Major General",
    photo: {
      file: "trento.webp",
      credit: "Unknown author",
      licence: PD,
      source: "https://it.wikipedia.org/wiki/File:Luigi_Nuvoloni_generale.jpg",
    },
  },
  bologna: { name: "Mario Marghinotti", rank: "Major General" },
  // Until 20 April; Umberto Marchesi stood in, then Antonio Franceschini from 18 May.
  pavia: { name: "Pietro Zaglio", rank: "Brigadier General" },
  savona: { name: "Pietro Maggiani", rank: "Major General" },

  // Captured in early April, died of wounds on 10 April.
  armd3: { name: "Reginald Rimington", rank: "Brigadier" },
  support2: { name: "Henry Latham", rank: "Brigadier" },
  indian3: { name: "Edward Vaughan", rank: "Brigadier" },
  aus18: {
    name: "George Wootten",
    rank: "Brigadier",
    photo: {
      file: "aus18.webp",
      credit: "Australian War Memorial, 085558",
      licence: PD,
      source: AWM + "085558",
    },
  },
  aus20: {
    name: "John Murray",
    rank: "Brigadier",
    photo: {
      file: "aus20.webp",
      credit: "Thomas Fisher / Australian War Memorial, 020805",
      licence: PD,
      source: AWM + "C5169",
    },
  },
  aus24: {
    name: "Arthur Godfrey",
    rank: "Brigadier",
    photo: {
      file: "aus24.webp",
      credit: "Thomas Fisher / Australian War Memorial, 020726",
      licence: PD,
      source: AWM + "C5091",
    },
  },
  aus26: {
    name: "Raymond Tovell",
    rank: "Brigadier",
    photo: {
      file: "aus26.webp",
      credit: "Thomas Fisher / Australian War Memorial, 020802",
      licence: PD,
      source: AWM + "020802",
    },
  },
  guards22: { name: "Ian Erskine", rank: "Brigadier" },
  support7: {
    name: "William Gott",
    rank: "Brigadier",
    photo: {
      file: "support7.webp",
      credit: "William George Vanderson / Imperial War Museums, E 2623",
      licence: PD,
      source: COMMONS + "Lieutenant_General_Gott.jpg",
    },
  },
  indian11: { name: "Reginald Savory", rank: "Brigadier" },
  armd7: { name: "Hugh Russell", rank: "Brigadier" },
  polish: {
    name: "Stanisław Kopański",
    rank: "Brigadier General",
    photo: {
      file: "polish.webp",
      credit: "Unknown author",
      licence: PD,
      source: COMMONS + "Kopanski_Stanislaw.jpg",
    },
  },
  armd4: { name: "Alexander Gatehouse", rank: "Brigadier" },
  south1: {
    name: "Dan Pienaar",
    rank: "Brigadier",
    photo: {
      file: "south1.webp",
      credit: "Official photographer / Springbok Record",
      licence: PD,
      source: COMMONS + "MajGenDanPienaar1942.JPG",
    },
  },
};

const as = (known: string, rank: string): Person => ({ ...PEOPLE[known], rank });
const all = (rank: string, names: Record<string, string>): Record<string, Person> =>
  Object.fromEntries(Object.entries(names).map(([key, name]) => [key, { name, rank }]));

/** German corps commanders, with the army or panzer group they came under. */
const under = (chief: string, names: Record<string, string>): Record<string, Person> =>
  Object.fromEntries(
    Object.entries(names).map(([key, name]) => [key, { name, rank: "General", under: chief }]),
  );

/** Those of one rank under one chief. */
const led = (chief: string, rank: string, names: Record<string, string>): Record<string, Person> =>
  Object.fromEntries(Object.entries(names).map(([key, name]) => [key, { name, rank, under: chief }]));

/** The other campaigns, by key. A unit left out there has nobody, even if it is known in the first campaign. */
const LATER: Record<string, Record<string, Person>> = {
  compass: {
    ...all("Major General", {
      libyan2: "Armando Pescatori",
      libyan1: "Luigi Sibille",
      blackshirt4: "Fabio Merzari",
      cirene: "Alessandro de Guidi",
      marmarica: "Ruggero Tracchia",
      blackshirt1: "Antonio Antonelli",
      blackshirt2: "Francesco Argentino",
      sirte: "Vincenzo della Mura",
      sabratha: "Guido della Bona",
    }),
    ...all("Brigadier General", {
      maletti: "Pietro Maletti",
      babini: "Valentino Babini",
    }),
    ...all("Brigadier", {
      armd4: "John Caunter",
      armd7: "Hugh Russell",
      indian5: "Wilfrid Lloyd",
      indian11: "Reginald Savory",
      british16: "Cyril Lomax",
      selby: "Arthur Selby",
      aus16: "Arthur Allen",
      aus17: "Stanley Savige",
      aus19: "Horace Robertson",
    }),
    ...all("Lieutenant Colonel", { hussars11: "John Combe", rtr7: "Roy Jerram" }),
    axis: { name: "Rodolfo Graziani", rank: "Marshal" },
    commonwealth: PEOPLE.commonwealth,
    support7: PEOPLE.support7,
  },
  crusader: {
    ...all("Major General", {
      panzer15: "Walter Neumann-Silkow",
      panzer21: "Johann von Ravenstein",
      light90: "Max Sümmermann",
      bardia: "Artur Schmitt",
      savona: "Fedele de Giorgis",
      bologna: "Alessandro Gloria",
      brescia: "Bortolo Zambon",
      inf70: "Ronald Scobie",
      south1: "George Brink",
      south2: "Isaac de Villiers",
      nz2: "Bernard Freyberg",
      indian4: "Frank Messervy",
      trieste: "Alessandro Piazzoni",
    }),
    ...all("Brigadier General", {
      ariete: "Mario Balotta",
      pavia: "Antonio Franceschini",
    }),
    ...all("Brigadier", {
      tank32: "Arthur Willison",
      armd7: "George Davy",
      armd22: "John Scott-Cockburn",
      armd4: "Alexander Gatehouse",
      support7: "Jock Campbell",
      guards22: "John Marriott",
      tank1: "Harry Watkins",
      indian29: "Denys Reid",
      armd2: "Raymond Briggs",
    }),
    axis: as("axis", "General"),
    commonwealth: { name: "Claude Auchinleck", rank: "General" },
    recon3: PEOPLE.recon3,
    polish: PEOPLE.polish,
  },
  gazala: {
    ...all("Major General", {
      panzer15: "Gustav von Vaerst",
      panzer21: "Georg von Bismarck",
      light90: "Ulrich Kleemann",
      inf50: "William Ramsden",
      south2: "Hendrik Klopper",
      indian5: "Harold Briggs",
      indian10: "Thomas Rees",
      ariete: "Giuseppe de Stefanis",
      sabratha: "Mario Soldarelli",
      littorio: "Gervasio Bitossi",
    }),
    ...all("Brigadier General", {
      trieste: "Arnaldo Azzi",
      brescia: "Giacomo Lombardi",
      french1: "Pierre Kœnig",
    }),
    ...all("Lieutenant General", { aus9: "Leslie Morshead", nz2: "Bernard Freyberg" }),
    ...all("Brigadier", {
      british150: "Cecil Haydon",
      indian3: "Anthony Filose",
      motor7: "Callum Renton",
      armd4: "George Richards",
      armd2: "Raymond Briggs",
      armd22: "William Carr",
      guards201: "John Marriott",
      tank1: "William O'Carroll",
      tank32: "Arthur Willison",
      indian29: "Denys Reid",
      indian11: "Andrew Anderson",
    }),
    axis: as("axis", "Colonel General"),
    commonwealth: { name: "Claude Auchinleck", rank: "General" },
    south1: as("south1", "Major General"),
  },
  alamein: {
    ...all("Major General", {
      panzer21: "Heinz von Randow",
      light90: "Theodor von Sponeck",
      light164: "Carl-Hans Lungershausen",
      ramcke: "Bernhard Ramcke",
      inf51: "Douglas Wimberley",
      indian4: "Francis Tuker",
      inf50: "John Nichols",
      inf44: "Ivor Hughes",
      panzer15: "Gustav von Vaerst",
      ariete: "Francesco Arena",
      littorio: "Gervasio Bitossi",
      brescia: "Brunetto Brunetti",
      folgore: "Enrico Frattini",
    }),
    ...all("Brigadier General", {
      trieste: "Francesco La Ferla",
      pavia: "Nazzareno Scattaglia",
      french1: "Pierre Kœnig",
    }),
    trento: { name: "Giorgio Masina", rank: "General" },
    ...all("Lieutenant General", {
      commonwealth: "Bernard Montgomery",
      aus9: "Leslie Morshead",
      nz2: "Bernard Freyberg",
    }),
    ...all("Brigadier", {
      armd9: "John Currie",
      armd22: "Philip Roberts",
      armd4: "Mark Roddick",
      armd2: "Arthur Fisher",
      motor7: "Thomas Bosvile",
      armd8: "Edward Custance",
      armd24: "Arthur Kenchington",
    }),
    axis: as("axis", "Field Marshal"),
    south1: as("south1", "Major General"),
  },
  // Those in command when the campaign began, or when the unit arrived.
  singapore: {
    ...all("Colonel", {
      inf11: "Tsunahiko Watanabe",
      inf41: "Kanichi Okabe",
      inf21: "Noriyoshi Harada",
      inf42: "Tadao Ando",
      inf55: "Hiroshi Koba",
      inf56: "Yoshio Nasu",
      guards4: "Kentaro Kunishi",
      guards5: "Hideo Iwakuro",
    }),
    ...all("Lieutenant Colonel", {
      guns18: "Katsutoshi Takasu",
      krohcol: "Henry Moorhead",
      cavalry3: "Julian de Wilton",
    }),
    ...all("Brigadier", {
      indian6: "William Lay",
      indian15: "Kenneth Garrett",
      indian28: "William Carpendale",
      indian8: "Billy Key",
      indian22: "Gordon Painter",
      indian12: "Archibald Paris",
      volunteers: "Robert Moir",
      penang: "Cyril Lyon",
      aus22: "Harold Taylor",
      aus27: "Duncan Maxwell",
      malaya1: "George Williams",
      malaya2: "Francis Fraser",
      indian45: "Herbert Duncan",
      indian44: "George Ballentine",
      british53: "Cecil Duke",
    }),
    british18: { name: "Merton Beckwith-Smith", rank: "Major General" },
    axis: { name: "Tomoyuki Yamashita", rank: "Lieutenant General" },
    commonwealth: { name: "Arthur Percival", rank: "Lieutenant General" },
  },
  // Commands from the order of battle on Wikipedia, ranks from generals.dk.
  wuhan: {
    ...all("Lieutenant General", {
      hada: "Juichi Hada",
      div6: "Shiro Inaba",
      div116: "Yoshishige Shimizu",
      div106: "Junrokuro Matsuura",
      div101: "Masayoshi Ito",
      div9: "Ryosuke Yoshizumi",
      div27: "Masaharu Homma",
      div10: "Yoshio Shinozuka",
      div13: "Rippei Ogisu",
      div3: "Susumu Fujita",
      div16: "Keisuke Fujie",
      matang: "Li Yunheng",
      div26: "Liu Yuqing",
      army8: "Li Yutang",
      army25: "Wang Jingjiu",
      army31: "Wei Yunsong",
      army7: "Zhang Gan",
      army2: "Li Yannian",
      army94: "Guo Chan",
      army4: "Ou Zhen",
      army68: "Liu Ruming",
      wang30: "Wang Lingji",
      div200: "Du Yuming",
      army48: "Zhang Yichun",
      army74: "Yu Jishi",
      army52: "Guan Linzheng",
      army66: "Ye Zhao",
      army59: "Zhang Zizhong",
      army71: "Song Xilian",
      army1: "Hu Zongnan",
    }),
    ...all("General", {
      axis: "Shunroku Hata",
      commonwealth: "Chen Cheng",
      yang27: "Yang Sen",
      xu26: "Xu Yuanquan",
      army51: "Yu Xuezhong",
      sun2: "Sun Lianzhong",
    }),
    ...all("Major General", { suzuki: "Harumatsu Suzuki", army18: "Huang Wei" }),
  },
  // After Wikipedia in English and Japanese. Major generals led two of the columns that are regiments here.
  imphal: {
    axis: { name: "Renya Mutaguchi", rank: "Lieutenant General" },
    ...led("Motoso Yanagida, 33rd Division", "Colonel", {
      inf214: "Takanobu Sakuma",
      inf215: "Masahiko Sasahara",
    }),
    ...led("Motoso Yanagida, 33rd Division", "Major General", { inf213: "Tsunoru Yamamoto" }),
    ...led("Tsunoru Yamamoto, Yamamoto Force", "Lieutenant Colonel", {
      tank14: "Nobuo Ueda",
      guns3: "Kazuo Mitsui",
    }),
    ...led("Masafumi Yamauchi, 15th Division", "Colonel", {
      inf51: "Kimio Omoto",
      inf60: "Hiroshi Matsumura",
      inf67: "Kanji Yanagisawa",
    }),
    ...led("Kotoku Sato, 31st Division", "Major General", { inf58: "Shigesaburo Miyazaki" }),
    ...led("Mohammed Zaman Kiani, 1st Division", "Colonel", {
      subhas: "Shah Nawaz Khan",
      gandhi: "Inayat Kiani",
      azad: "Gulzara Singh",
    }),
    commonwealth: { name: "William Slim", rank: "Lieutenant General" },
    ...led("Punch Cowan, 17th Indian Division", "Brigadier", { indian48: "Ronald Cameron" }),
    ...led("Douglas Gracey, 20th Indian Division", "Brigadier", {
      indian32: "David Mackenzie",
      indian80: "Stuart Greeves",
      indian100: "William James",
    }),
    ...led("Ouvry Roberts, 23rd Indian Division", "Brigadier", {
      indian1: "A. King",
      indian37: "P. C. Marindin",
      indian49: "F. Esse",
    }),
    ...led("Geoffry Scoones, IV Corps", "Brigadier", { para50: "Maxwell Hope-Thomson" }),
    ...led("Harold Briggs, 5th Indian Division", "Brigadier", {
      indian123: "Geoffrey Evans",
      indian9: "Joseph Salomons",
      indian161: "Dermot Warren",
    }),
    ...led("John Grover, 2nd Division", "Brigadier", {
      british4: "William Goschen",
      british5: "Victor Hawkins",
    }),
    ...led("Frank Messervy, 7th Indian Division", "Brigadier", {
      indian33: "Frederick Loftus-Tottenham",
      indian89: "W. A. Crowther",
    }),
    ...led("Orde Wingate, Special Force", "Brigadier", {
      chindit23: "Lancelot Perowne",
      chindit77: "Michael Calvert",
      chindit111: "Walter Lentaigne",
    }),
    assam: { name: "William Brown", rank: "Lieutenant Colonel" },
    kohima: { name: "Hugh Richards", rank: "Colonel" },
  },
  // Ranks after generals.dk and Wikipedia, December 2026. Every German corps commander here was a full general (General der
  // Infanterie and so on), but for Schaal, who became one on 1 October.
  barbarossa: {
    axis: { name: "Fedor von Bock", rank: "Field Marshal" },
    leader: { name: "Heinz Guderian", rank: "Colonel General" },
    ...under("Heinz Guderian, Panzer Group 2", {
      pz24: "Leo Geyr von Schweppenburg",
      pz46: "Heinrich von Vietinghoff",
      pz47: "Joachim Lemelsen",
      corps12: "Walther Schroth",
    }),
    ...under("Hermann Hoth, Panzer Group 3", { pz39: "Rudolf Schmidt", pz57: "Adolf-Friedrich Kuntzen" }),
    ...under("Günther von Kluge, 4th Army", {
      corps7: "Wilhelm Fahrmbacher",
      corps9: "Hermann Geyer",
      corps13: "Hans Felber",
      corps43: "Gotthard Heinrici",
    }),
    ...under("Adolf Strauss, 9th Army", {
      corps5: "Richard Ruoff",
      corps6: "Otto-Wilhelm Förster",
      corps8: "Walter Heitz",
      corps20: "Friedrich Materna",
      corps42: "Walter Kuntze",
    }),
    ...under("Fedor von Bock, Army Group Centre", { corps53: "Karl Weisenberger" }),
    ...under("Erich Hoepner, Panzer Group 4", { pz40: "Georg Stumme" }),
    ...under("Hermann Hoth, Panzer Group 3", { pz41: "Georg-Hans Reinhardt" }),
    pz56: { name: "Ferdinand Schaal", rank: "Lieutenant General", under: "Hermann Hoth, Panzer Group 3" },
    commonwealth: { name: "Dmitry Pavlov", rank: "Army General" },
    ...all("Lieutenant General", {
      army3: "Vasily Kuznetsov",
      army11: "Vasily Morozov",
      army13: "Pyotr Filatov",
      army22: "Filipp Yershakov",
      army21: "Vasily Gerasimenko",
      army20: "Pavel Kurochkin",
      army19: "Ivan Konev",
      army16: "Mikhail Lukin",
      army24: "Stepan Kalinin",
      army49: "Ivan Zakharkin",
      army33: "Mikhail Yefremov",
      army10b: "Filipp Golikov",
      shock1: "Vasily Kuznetsov",
    }),
    ...all("Major General", {
      army10: "Konstantin Golubev",
      army4: "Aleksandr Korobkov",
      mech6: "Mikhail Khatskilevich",
      mech14: "Stepan Oborin",
      rifle21: "Vladimir Borisov",
      mech7: "Vasily Vinogradov",
      mech5: "Ilya Alekseyenko",
      yartsevo: "Konstantin Rokossovsky",
      army30: "Vasily Khomenko",
      army43: "Pyotr Sobennikov",
      army50: "Mikhail Petrov",
      guards1: "Dmitry Lelyushenko",
      army5: "Leonid Govorov",
    }),
    rifle78: { name: "Afanasy Beloborodov", rank: "Colonel" },
  },
};
/** Who took over from the player's commander, and from what day of the real war. */
const AFTER: Record<string, Record<string, { from: string; who: Person }[]>> = {
  barbarossa: {
    commonwealth: [
      { from: "1941-07-02", who: { name: "Semyon Timoshenko", rank: "Marshal of the Soviet Union" } },
      { from: "1941-09-12", who: { name: "Ivan Konev", rank: "Colonel General" } },
      { from: "1941-10-10", who: { name: "Georgy Zhukov", rank: "Army General" } },
    ],
  },
};
/** The whole desert war. After Wikipedia's articles on each man and on the Eighth Army, read in December 2026. */
AFTER.full = {
  axis: [
    // Graziani was dismissed that day.
    { from: "1941-02-11", who: { name: "Italo Gariboldi", rank: "General" } },
    { from: "1941-07-19", who: { name: "Ettore Bastico", rank: "General" } },
    // The Panzer Army Africa gets its name. On paper he still came under Bastico.
    { from: "1942-01-30", who: { ...as("axis", "Colonel General"), under: "Ettore Bastico" } },
    { from: "1942-06-22", who: { ...as("axis", "Field Marshal"), under: "Ettore Bastico" } },
  ],
  commonwealth: [
    // O'Connor had gone to Cairo. We did not look up who led the desert army until the Eighth was formed.
    { from: "1941-02-11", who: PEOPLE.commonwealth },
    { from: "1941-07-05", who: { name: "Claude Auchinleck", rank: "General" } },
    { from: "1941-09-24", who: { name: "Claude Auchinleck", rank: "General", field: "Alan Cunningham" } },
    { from: "1941-11-26", who: { name: "Claude Auchinleck", rank: "General", field: "Neil Ritchie" } },
    // He took the army over himself.
    { from: "1942-06-25", who: { name: "Claude Auchinleck", rank: "General" } },
    { from: "1942-08-15", who: { name: "Harold Alexander", rank: "General", field: "Bernard Montgomery" } },
  ],
};
/** Who led each unit in the whole war: whoever did in the last campaign above that had begun by then. */
const CAMPAIGNS = [
  ["1940-09-25", "compass"],
  ["1941-03-24", "race"],
  ["1941-11-18", "crusader"],
  ["1942-05-26", "gazala"],
  ["1942-10-23", "alamein"],
] as const;
/** Units that go by another key there, or whose key means a brigade in one campaign and a division in another. */
const SAME: Record<string, { as?: string; only?: readonly string[] }> = {
  indian5: { only: ["compass"] },
  indian5b: { as: "indian5", only: ["gazala"] },
  indian4b: { as: "indian4", only: ["alamein"] },
  nz2b: { as: "nz2" },
  british150b: { as: "british150" },
  south1: { only: ["crusader", "gazala", "alamein"] },
};
const FULL: Record<string, Person> = {
  axis: { name: "Rodolfo Graziani", rank: "Marshal" },
  commonwealth: { ...PEOPLE.commonwealth, field: "Richard O'Connor" },
  leader: PEOPLE.axis,
};
function overall(key: string, date: string): Person | undefined {
  const { as: other = key, only } = SAME[key] ?? {};
  const found = CAMPAIGNS.flatMap(([from, war]) => {
    const who = (war === "race" ? PEOPLE : LATER[war])[
      key === "panzer21" && war === "race" ? "light5" : other
    ];
    return who && (!only || only.includes(war)) ? [{ from, who }] : [];
  });
  // Before that nobody is known, so it is the first who is.
  return (found.findLast((f) => f.from <= date) ?? found[0])?.who;
}
/** Holland, September 1944. SS ranks are given as those of the army that they matched. */
const HOLLAND: Record<string, Person> = {
  axis: { name: "Walter Model", rank: "Field Marshal" },
  commonwealth: { name: "Bernard Montgomery", rank: "Field Marshal" },
  ...all("Lieutenant General", {
    erdmann: "Wolfgang Erdmann",
    chill: "Kurt Chill",
    line59: "Walter Poppe",
    line245: "Erwin Sander",
    tettau: "Hans von Tettau",
    div406: "Gerd Scherbening",
  }),
  ...all("Major General", {
    ss10: "Heinz Harmel",
    div180: "Bernhard Klosterkemper",
    inf43: "Ivor Thomas",
    inf50: "Douglas Graham",
    armd11: "Philip Roberts",
    inf3: "Lashmer Whistler",
    scot15: "Colin Barber",
    welsh53: "Robert Ross",
  }),
  ...all("Brigadier", {
    guards5: "Norman Gwatkin",
    guards32: "George Johnson",
    armd8: "Erroll Prior-Palmer",
    para1: "Gerald Lathbury",
    land1: "Philip Hicks",
    para4: "John Hackett",
  }),
  ...all("Colonel", {
    walther: "Erich Walther",
    henke: "Fritz Henke",
    dutch: "Albert de Ruyter van Steveninck",
    para501: "Howard Johnson",
    para506: "Robert Sink",
    glider327: "Joseph Harper",
    para504: "Reuben Tucker",
    para505: "William Ekman",
    para508: "Roy Lindquist",
    glider325: "Charles Billingslea",
  }),
  ...all("Lieutenant Colonel", { ss9: "Walter Harzer", para502: "John Michaelis" }),
  ...all("Major", {
    krafft: "Sepp Krafft",
    becker: "Karl-Heinz Becker",
    pz107: "Berndt-Joachim von Maltzahn",
    tiger506: "Eberhard Lange",
  }),
  recon9: { name: "Viktor Gräbner", rank: "Captain" },
  polish: { name: "Stanisław Sosabowski", rank: "Brigadier General" },
};
LATER.garden = HOLLAND;
/** Who would have led on Kyushu: those in post in August 1945, after Wikipedia in English and Japanese. */
LATER.olympic = {
  axis: { name: "Walter Krueger", rank: "General" },
  commonwealth: { name: "Isamu Yokoyama", rank: "Lieutenant General" },
  ...under("Harry Schmidt, V Amphibious Corps", {
    mar2: "LeRoy Hunt",
    mar3: "Graves Erskine",
    mar5: "Thomas Bourke",
  }),
  ...under("Charles Hall, XI Corps", {
    cav1: "William Chase",
    us43: "Leonard Wing",
    americal: "William Arnold",
  }),
  ...under("Innis Swift, I Corps", { us25: "Charles Mullins", us33: "Percy Clarkson", us41: "Jens Doe" }),
  ...under("Charles Ryder, IX Corps", { us81: "Paul Mueller", us98: "Arthur Harper" }),
  ...all("Major General", { us77: "Andrew Bruce", abn11: "Joseph Swing" }),
  ...all("Brigadier General", { us40: "Donald Myers", rct158: "Hanford MacNider" }),
  ...under("Kanji Nishihara, 57th Army", {
    jp156: "Keishichiro Higuchi",
    jp86: "Wataro Yoshinaka",
    jp25: "Reizo Kato",
  }),
  ...under("Mitsuo Nakazawa, 40th Army", {
    jp303: "Eikuma Ishida",
    jp206: "Hide Iwakiri",
    jp146: "Fumio Tsuboshima",
    jp77: "Masayasu Nakayama",
  }),
  ...all("Lieutenant General", { jp216: "Ryoji Nakano", jp57: "Masao Yano" }),
  ...all("Major General", { jp154: "Akisaburo Futami", jp212: "Tokutaro Sakurai" }),
};
/** Small fights use the people of spring 1941, but for these. */
const SMALL: Record<string, Record<string, Person | undefined>> = {
  passes: {
    panzer15: { name: "Walter Neumann-Silkow", rank: "Major General" },
    light5: { name: "Johann von Ravenstein", rank: "Major General" },
    halfaya: { name: "Wilhelm Bach", rank: "Captain" },
    trento: undefined,
  },
  derna: { ponath: { name: "Gustav Ponath", rank: "Lieutenant Colonel" } },
};
/** The photographs of everybody, by name: who has one in one campaign has it in all. */
export const KNOWN: Record<string, Photo> = {
  ...PHOTOS,
  ...Object.fromEntries(Object.values(PEOPLE).flatMap((p) => (p.photo ? [[p.name, p.photo]] : []))),
};

/** Who a key stands for in one scenario, by the scenario's key. With a date, whoever had taken over by then. */
export function personIn(scenario: string, key: string, date = ""): Person | undefined {
  const small = SMALL[scenario];
  const later = AFTER[scenario]?.[key]?.findLast((a) => a.from <= date)?.who;
  const first =
    scenario === "full"
      ? (FULL[key] ?? overall(key, date))
      : LATER[scenario]
        ? LATER[scenario][key]
        : small && key in small
          ? small[key]
          : PEOPLE[key];
  const who = later ?? first;
  return who && { photo: KNOWN[who.name], ...who };
}
