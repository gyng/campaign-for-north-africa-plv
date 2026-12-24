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
      libyan1: "Giovanni Cerio",
      blackshirt4: "Fabio Merzari",
      marmarica: "Ruggero Tracchia",
      blackshirt1: "Francesco Antonelli",
      blackshirt2: "Francesco Argentino",
      sirte: "Vincenzo della Mura",
      sabratha: "Guido della Bona",
    }),
    ...all("Brigadier General", {
      maletti: "Pietro Maletti",
      babini: "Valentino Babini",
      cirene: "Alessandro de Guidi",
      catanzaro: "Giuseppe Amico",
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
    commonwealth: { ...PEOPLE.commonwealth, field: "Richard O'Connor" },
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
      trento: "Giuseppe de Stefanis",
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
    commonwealth: { name: "Claude Auchinleck", rank: "General", field: "Alan Cunningham" },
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
      trento: "Francesco Scotti",
      pavia: "Arturo Torriano",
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
    commonwealth: { name: "Claude Auchinleck", rank: "General", field: "Neil Ritchie" },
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
      bologna: "Alessandro Gloria",
      folgore: "Enrico Frattini",
    }),
    ...all("Brigadier General", {
      trieste: "Francesco La Ferla",
      trento: "Giorgio Masina",
      pavia: "Nazzareno Scattaglia",
      french1: "Pierre Kœnig",
    }),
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
    // Rommel was ill in Austria when the battle began. Stumme died on its first day.
    axis: { ...as("axis", "Field Marshal"), field: "Georg Stumme" },
    south1: as("south1", "Major General"),
  },
  // Those in command when the campaign began, or when the unit arrived, after Kirby's official history, Palmer and Wikipedia
  // in English and Japanese. Kunishi took the 4th Guards over on 2 January. Where we have only a surname, it stands alone.
  singapore: {
    ...led("Takuro Matsui, 5th Division", "Colonel", {
      inf11: "Tsunahiko Watanabe",
      inf41: "Kanichi Okabe",
      inf21: "Noriyoshi Harada",
      inf42: "Tadao Ando",
    }),
    ...led("Takuro Matsui, 5th Division", "Lieutenant Colonel", { recon5: "Shizuo Saeki" }),
    ...led("Takuma Nishimura, Imperial Guards Division", "Colonel", {
      guards4: "Masaki",
      guards5: "Hideo Iwakuro",
    }),
    ...led("Renya Mutaguchi, 18th Division", "Colonel", { inf55: "Hiroshi Koba", inf114: "Kohisa" }),
    ...led("Hiroshi Takumi, Takumi Detachment", "Colonel", { inf56: "Yoshio Nasu" }),
    ...all("Colonel", { tank1: "Mukaida", tank6: "Kawamura", tank14: "Kita" }),
    guns18: { name: "Katsutoshi Takasu", rank: "Lieutenant Colonel" },
    ...led("David Murray-Lyon, 11th Indian Division", "Lieutenant Colonel", {
      krohcol: "Henry Moorhead",
      cavalry3: "Julian de Wilton",
    }),
    ...led("David Murray-Lyon, 11th Indian Division", "Brigadier", {
      indian6: "William Lay",
      indian15: "Kenneth Garrett",
      indian28: "William Carpendale",
    }),
    ...led("Arthur Barstow, 9th Indian Division", "Brigadier", {
      indian8: "Billy Key",
      indian22: "Gordon Painter",
    }),
    ...led("Lewis Heath, III Indian Corps", "Brigadier", { volunteers: "Robert Moir", penang: "Cyril Lyon" }),
    ...led("Gordon Bennett, 8th Australian Division", "Brigadier", {
      aus22: "Harold Taylor",
      aus27: "Duncan Maxwell",
    }),
    ...led("Keith Simmons, Singapore Fortress", "Brigadier", {
      malaya1: "George Williams",
      malaya2: "Francis Fraser",
    }),
    ...led("Merton Beckwith-Smith, 18th Division", "Brigadier", { british53: "Cecil Duke" }),
    ...all("Brigadier", {
      indian12: "Archibald Paris",
      indian45: "Herbert Duncan",
      indian44: "George Ballentine",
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
    }),
    // Hu had given the army itself to others by then.
    ...led("Hu Zongnan, 17th Corps", "Lieutenant General", { army1: "Tao Zhiyue" }),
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
  // After Kirby's official history, vol. 3, and Wikipedia in English and Japanese. Major generals led two of the columns that
  // are regiments here.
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
    ...led("Kotoku Sato, 31st Division", "Colonel", { inf124: "Miyamoto", inf138: "Torikai" }),
    mixed24: { name: "Yoshihide Hayashi", rank: "Major General" },
    ...led("Mohammed Zaman Kiani, 1st Division", "Colonel", {
      subhas: "Shah Nawaz Khan",
      gandhi: "Inayat Kiani",
      azad: "Gulzara Singh",
    }),
    commonwealth: { name: "William Slim", rank: "Lieutenant General" },
    ...led("Punch Cowan, 17th Indian Division", "Brigadier", {
      indian48: "Ronald Cameron",
      indian63: "G. W. S. Burton",
    }),
    ...led("Douglas Gracey, 20th Indian Division", "Brigadier", {
      indian32: "David Mackenzie",
      indian80: "Stuart Greeves",
      indian100: "William James",
    }),
    ...led("Ouvry Roberts, 23rd Indian Division", "Brigadier", {
      indian1: "R. C. McCay",
      indian37: "H. V. Collingridge",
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
      british6: "J. D. Shapland",
    }),
    ...led("Frank Messervy, 7th Indian Division", "Brigadier", {
      indian33: "Frederick Loftus-Tottenham",
      indian89: "W. A. Crowther",
      indian114: "M. R. Roberts",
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
      army20: "Fyodor Remezov",
      army19: "Ivan Konev",
      army16: "Mikhail Lukin",
      army24: "Stepan Kalinin",
      army43: "Ivan Zakharkin",
      army49: "Ivan Zakharkin",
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
      army50: "Mikhail Petrov",
      guards1: "Dmitry Lelyushenko",
      army5: "Dmitry Lelyushenko",
    }),
    army33: { name: "Dmitry Onuprienko", rank: "Kombrig" },
    rifle78: { name: "Afanasy Beloborodov", rank: "Colonel" },
  },
};
type Next = { from: string; who: Person };
const next = (from: string, name: string, rank: string, chief?: string): Next => ({
  from,
  who: { name, rank, ...(chief && { under: chief }) },
});
const MAJOR = "Major General";
const LIEUTENANT = "Lieutenant General";
/** Who took over from a commander, and from what day of the real war. */
const AFTER: Record<string, Record<string, Next[]>> = {
  // Soviet armies after the lists of commanders in the Russian and English articles on each, which mostly agree to the
  // day. Whoever led an army for less than four days is left out. German corps after the lists in German and English.
  barbarossa: {
    army3: [next("1941-08-25", "Yakov Kreizer", MAJOR)],
    // Aleksandr Korobkov was arrested that day and shot on 22 July.
    army4: [next("1941-07-08", "Leonid Sandalov", "Colonel")],
    // Pyotr Filatov was mortally wounded.
    army13: [
      next("1941-07-08", "Fyodor Remezov", LIEUTENANT),
      next("1941-07-14", "Vasily Gerasimenko", LIEUTENANT),
      next("1941-07-27", "Konstantin Golubev", MAJOR),
      next("1941-08-31", "Avksenty Gorodnyansky", MAJOR),
    ],
    army16: [
      next("1941-08-10", "Konstantin Rokossovsky", MAJOR),
      next("1941-09-11", "Konstantin Rokossovsky", LIEUTENANT),
    ],
    army19: [next("1941-09-12", "Mikhail Lukin", LIEUTENANT), next("1941-10-20", "Ivan Boldin", LIEUTENANT)],
    army20: [
      next("1941-07-06", "Pavel Kurochkin", LIEUTENANT),
      next("1941-08-08", "Mikhail Lukin", LIEUTENANT),
      next("1941-09-11", "Filipp Yershakov", LIEUTENANT),
    ],
    army21: [
      next("1941-07-06", "Semyon Budyonny", "Marshal of the Soviet Union"),
      next("1941-07-10", "Fyodor Kuznetsov", "Colonel General"),
      next("1941-07-26", "Mikhail Yefremov", LIEUTENANT),
      next("1941-08-07", "Vasily Gordov", MAJOR),
      next("1941-08-25", "Vasily Kuznetsov", LIEUTENANT),
      next("1941-09-26", "Yakov Cherevichenko", "Colonel General"),
      next("1941-10-15", "Vasily Gordov", MAJOR),
    ],
    army22: [
      next("1941-08-28", "Vasily Yushkevich", MAJOR),
      next("1941-10-19", "Vladimir Vostrukhov", MAJOR),
    ],
    // Killed in October in the pocket at Vyazma.
    army24: [next("1941-07-15", "Konstantin Rakutin", MAJOR)],
    army30: [next("1941-11-18", "Dmitry Lelyushenko", MAJOR)],
    army33: [next("1941-10-25", "Mikhail Yefremov", LIEUTENANT)],
    army43: [
      next("1941-08-08", "Pavel Kurochkin", LIEUTENANT),
      next("1941-08-22", "Dmitry Seleznev", MAJOR),
      next("1941-09-05", "Pyotr Sobennikov", MAJOR),
      next("1941-10-10", "Stepan Akimov", LIEUTENANT),
      next("1941-10-17", "Konstantin Golubev", MAJOR),
    ],
    army5: [next("1941-10-18", "Leonid Govorov", MAJOR)],
    army50: [next("1941-10-13", "Arkady Yermakov", MAJOR), next("1941-11-22", "Ivan Boldin", LIEUTENANT)],
    // The corps became the 26th Army.
    guards1: [next("1941-10-10", "Aleksey Kurkin", MAJOR)],
    pz39: [next("1941-11-11", "Hans-Jürgen von Arnim", LIEUTENANT)],
    pz41: [
      next("1941-10-05", "Otto-Ernst Ottenbacher", LIEUTENANT, "Georg-Hans Reinhardt, Panzer Group 3"),
      next("1941-11-01", "Walter Model", "General", "Georg-Hans Reinhardt, Panzer Group 3"),
    ],
    pz56: [
      next("1941-10-01", "Ferdinand Schaal", "General", "Hermann Hoth, Panzer Group 3"),
      next("1941-10-05", "Ferdinand Schaal", "General", "Georg-Hans Reinhardt, Panzer Group 3"),
    ],
    pz57: [next("1941-11-15", "Friedrich Kirchner", LIEUTENANT)],
    corps53: [next("1941-12-01", "Walther Fischer von Weikersthal", "General")],
    commonwealth: [
      { from: "1941-06-30", who: { name: "Andrey Yeremenko", rank: "Lieutenant General" } },
      { from: "1941-07-02", who: { name: "Semyon Timoshenko", rank: "Marshal of the Soviet Union" } },
      { from: "1941-09-12", who: { name: "Ivan Konev", rank: "Colonel General" } },
      { from: "1941-10-10", who: { name: "Georgy Zhukov", rank: "Army General" } },
    ],
  },
};
/**
 * The desert. Dates after the lists of commanders in Wikipedia's articles on each division and brigade (for the Italians
 * from the army's historical office, for the British from Joslen) and after generals.dk, read in December 2026. Whoever only
 * filled in for some days is left out, and so is everybody whose first day we do not know.
 */
AFTER.race = {
  light5: [
    next("1941-05-16", "Heinrich Kirchheim", "Major General"),
    next("1941-05-31", "Johann von Ravenstein", "Major General"),
  ],
  panzer15: [
    next("1941-05-13", "Maximilian von Herff", "Colonel"),
    next("1941-05-26", "Walter Neumann-Silkow", "Major General"),
  ],
  pavia: [
    next("1941-04-21", "Umberto Marchesi", "Brigadier General"),
    next("1941-05-18", "Antonio Franceschini", "Brigadier General"),
  ],
  armd3: [
    next("1941-04-08", "Henry Drew", "Lieutenant Colonel"),
    next("1941-06-02", "George Davy", "Colonel"),
  ],
};
AFTER.crusader = {
  // Ravenstein was captured on 29 November, Neumann-Silkow mortally wounded on 6 December, Sümmermann killed on the 10th.
  panzer21: [next("1941-12-01", "Karl Böttcher", "Major General")],
  panzer15: [
    next("1941-12-06", "Erwin Menny", "Colonel"),
    next("1941-12-09", "Gustav von Vaerst", "Major General"),
  ],
  light90: [next("1941-12-10", "Richard Veith", "Major General")],
  trieste: [next("1941-12-11", "Arnaldo Azzi", "Brigadier General")],
  brescia: [next("1942-01-02", "Giacomo Lombardi", "Brigadier General")],
  commonwealth: [
    { from: "1941-11-26", who: { name: "Claude Auchinleck", rank: "General", field: "Neil Ritchie" } },
  ],
};
AFTER.gazala = {
  panzer15: [next("1942-05-28", "Eduard Crasemann", "Colonel")],
  ariete: [next("1942-06-28", "Francesco Arena", "Brigadier General")],
  littorio: [next("1942-07-08", "Emilio Becuzzi", "Brigadier General")],
  guards201: [next("1942-06-17", "George Johnson", "Brigadier")],
  armd22: [next("1942-07-07", "Arthur Fisher", "Brigadier")],
  axis: [{ from: "1942-06-22", who: as("axis", "Field Marshal") }],
  // He took the army over himself.
  commonwealth: [{ from: "1942-06-25", who: { name: "Claude Auchinleck", rank: "General" } }],
};
AFTER.alamein = {
  axis: [{ from: "1942-10-25", who: as("axis", "Field Marshal") }],
};
/** Changes between those campaigns, for the whole war. After Wikipedia's articles on each man and on the Eighth Army. */
AFTER.full = {
  axis: [
    // Graziani was dismissed that day.
    { from: "1941-02-11", who: { name: "Italo Gariboldi", rank: "General" } },
    { from: "1941-07-19", who: { name: "Ettore Bastico", rank: "General" } },
    // The Panzer Army Africa gets its name. On paper he still came under Bastico.
    { from: "1942-01-30", who: { ...as("axis", "Colonel General"), under: "Ettore Bastico" } },
    { from: "1942-06-22", who: { ...as("axis", "Field Marshal"), under: "Ettore Bastico" } },
    // He went home on sick leave, and came back two days after the battle had begun.
    {
      from: "1942-09-23",
      who: { ...as("axis", "Field Marshal"), under: "Ettore Bastico", field: "Georg Stumme" },
    },
    { from: "1942-10-25", who: { ...as("axis", "Field Marshal"), under: "Ettore Bastico" } },
  ],
  commonwealth: [
    // O'Connor had gone to Cairo, and Maitland Wilson had Cyrenaica for some weeks.
    { from: "1941-02-11", who: PEOPLE.commonwealth },
    // Captured on 6 April, with O'Connor. The dates are from appendix 8 of the British official history, volume II.
    { from: "1941-02-27", who: { ...PEOPLE.commonwealth, field: "Philip Neame" } },
    { from: "1941-04-07", who: PEOPLE.commonwealth },
    { from: "1941-04-14", who: { ...PEOPLE.commonwealth, field: "Noel Beresford-Peirse" } },
    {
      from: "1941-07-05",
      who: { name: "Claude Auchinleck", rank: "General", field: "Noel Beresford-Peirse" },
    },
    { from: "1941-09-24", who: { name: "Claude Auchinleck", rank: "General", field: "Alan Cunningham" } },
    { from: "1941-11-26", who: { name: "Claude Auchinleck", rank: "General", field: "Neil Ritchie" } },
    // He took the army over himself.
    { from: "1942-06-25", who: { name: "Claude Auchinleck", rank: "General" } },
    { from: "1942-08-15", who: { name: "Harold Alexander", rank: "General", field: "Bernard Montgomery" } },
  ],
  catanzaro: [
    next("1940-09-25", "Lorenzo Mugnai", "Brigadier General"),
    next("1940-12-06", "Giuseppe Amico", "Brigadier General"),
  ],
  ariete: [
    next("1941-07-11", "Ismaele Di Nisio", "Brigadier General"),
    next("1941-07-22", "Mario Balotta", "Brigadier General"),
    next("1942-01-20", "Giuseppe de Stefanis", "Major General"),
    next("1942-07-26", "Adolfo Infante", "Major General"),
    next("1942-09-17", "Francesco Arena", "Major General"),
  ],
  trento: [
    next("1941-08-26", "Giuseppe de Stefanis", "Major General"),
    next("1942-01-20", "Carlo Gotti", "Brigadier General"),
    next("1942-02-18", "Francesco Scotti", "Brigadier General"),
    next("1942-10-14", "Giorgio Masina", "Brigadier General"),
  ],
  brescia: [
    next("1942-07-17", "Dino Parri", "Major General"),
    next("1942-08-16", "Giovanni Battista Oxilia", "Major General"),
    next("1942-09-09", "Alessandro Predieri", "Major General"),
    next("1942-10-19", "Brunetto Brunetti", "Major General"),
  ],
  pavia: [
    next("1942-04-09", "Arturo Torriano", "Brigadier General"),
    next("1942-09-21", "Nazzareno Scattaglia", "Brigadier General"),
  ],
  bologna: [next("1941-09-04", "Alessandro Gloria", "Major General")],
  savona: [next("1941-11-04", "Fedele de Giorgis", "Major General")],
  sabratha: [next("1941-05-26", "Mario Soldarelli", "Brigadier General")],
  trieste: [next("1942-07-31", "Francesco La Ferla", "Brigadier General")],
  littorio: [
    next("1942-08-01", "Carlo Ceriana-Mayneri", "Major General"),
    next("1942-09-21", "Gervasio Bitossi", "Major General"),
  ],
  pistoia: [next("1942-07-21", "Giuseppe Falugi", "Brigadier General")],
  // Bismarck was killed on 31 August 1942.
  panzer21: [
    next("1942-02-11", "Georg von Bismarck", "Major General"),
    next("1942-09-18", "Heinz von Randow", "Major General"),
  ],
  panzer15: [
    next("1942-07-15", "Heinz von Randow", "Major General"),
    next("1942-08-25", "Gustav von Vaerst", "Major General"),
  ],
  light90: [next("1942-04-10", "Ulrich Kleemann", "Major General")],
  support7: [next("1941-09-12", "Jock Campbell", "Brigadier")],
  hussars11: [next("1941-04-03", "W. I. Leetham", "Lieutenant Colonel")],
  guards22: [next("1941-10-20", "John Marriott", "Brigadier")],
  armd22: [
    next("1942-02-08", "William Carr", "Brigadier"),
    next("1942-07-27", "Philip Roberts", "Brigadier"),
  ],
  armd23: [next("1942-07-31", "George Richards", "Brigadier")],
  south1: [next("1942-03-10", "Dan Pienaar", "Major General")],
  south2: [next("1942-05-14", "Hendrik Klopper", "Major General")],
};
/** Who led each unit in the whole war: whoever took it over last, in a campaign above or between two of them. */
const CAMPAIGNS = [
  ["1940-09-25", "compass"],
  ["1941-03-24", "race"],
  ["1941-11-18", "crusader"],
  ["1942-05-26", "gazala"],
  ["1942-10-23", "alamein"],
] as const;
/** Units that go by another key there (`late`: only from Gazala on), or whose key means a brigade in one campaign and a division in another. */
const SAME: Record<string, { as?: string; late?: string; only?: readonly string[] }> = {
  indian5: { only: ["compass"] },
  indian5b: { as: "indian5", only: ["gazala"] },
  indian4b: { as: "indian4", only: ["alamein"] },
  nz2b: { as: "nz2" },
  guards22: { late: "guards201" },
  british150b: { as: "british150" },
  south1: { only: ["crusader", "gazala", "alamein"] },
};
const FULL: Record<string, Person> = {
  axis: { name: "Rodolfo Graziani", rank: "Marshal" },
  commonwealth: { ...PEOPLE.commonwealth, field: "Richard O'Connor" },
  leader: PEOPLE.axis,
  nz4: { name: "Edward Puttick", rank: "Brigadier" },
  armd1: { name: "Harold Charrington", rank: "Brigadier" },
};
/** Those who had a unit before the first of the changes above. */
const EARLIER: Record<string, Person> = {
  pistoia: { name: "Guglielmo Negro", rank: "Major General" },
  fascisti: { name: "Ismaele Di Nisio", rank: "Brigadier General" },
};
function overall(key: string, date: string): Person | undefined {
  const { as: other = key, late, only } = SAME[key] ?? {};
  const found = CAMPAIGNS.flatMap(([from, war]) => {
    if (only && !only.includes(war)) return [];
    const there = key === "panzer21" && war === "race" ? "light5" : late && war === "gazala" ? late : other;
    const who = (war === "race" ? PEOPLE : LATER[war])[there];
    return [...(who ? [{ from, who }] : []), ...(AFTER[war]?.[there] ?? [])];
  });
  // Before that nobody is known, so it is the first who is. A change between two campaigns says who came, not who went.
  const first = found[0]?.who ?? EARLIER[key];
  const all = [...found, ...(AFTER.full?.[key] ?? [])].sort((a, b) =>
    a.from < b.from ? -1 : a.from > b.from ? 1 : 0,
  );
  return all.findLast((f) => f.from <= date)?.who ?? first;
}
/** Holland, September 1944. SS ranks are given as those of the army that they matched. */
const HOLLAND: Record<string, Person> = {
  axis: { name: "Walter Model", rank: "Field Marshal" },
  commonwealth: { name: "Bernard Montgomery", rank: "Field Marshal" },
  ...all("Lieutenant General", {
    // He led the training division to the front. Bernhard Klosterkemper took it over on 27 September.
    div180: "Herbert Lemke",
    erdmann: "Wolfgang Erdmann",
    chill: "Kurt Chill",
    line59: "Walter Poppe",
    line245: "Erwin Sander",
    tettau: "Hans von Tettau",
    div406: "Gerd Scherbening",
  }),
  ...all("Major General", {
    ss10: "Heinz Harmel",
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
    knaust: "Hans-Peter Knaust",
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
    jp303: "Eiguma Ishida",
    jp206: "Hide Iwakiri",
    jp146: "Fumio Tsuboshima",
    jp77: "Masayasu Nakayama",
  }),
  ...all("Lieutenant General", { jp216: "Ryoji Nakano", jp57: "Masao Yano" }),
  ...all("Major General", { jp154: "Akisaburo Futami", jp212: "Tokutaro Sakurai" }),
};
/** Korea, 1950, after Wikipedia. The North Korean list is that of August, and some divisions had others in June. The
 * Chinese army had no ranks then. */
LATER.korea = {
  axis: { name: "Kim Chaek", rank: "General" },
  commonwealth: { name: "Chae Byong-duk", rank: "Major General" },
  ...all("Major General", {
    nk1: "Hong Rim",
    nk2: "Lee Chong-song",
    nk3: "Lee Yong-ho",
    nk4: "Lee Kwon-mu",
    nk5: "Ma Sang-chol",
    nk6: "Pang Ho-san",
    nk7: "Paek Nak-chil",
    nk8: "Oh Paek-ryong",
    nk9: "Kim Tae-mo",
    nk10: "Kim Tae-hong",
    nk12: "Choe In",
    nk13: "Choe Yong-jin",
    nk105: "Ryu Kyong-su",
  }),
  nk766: { name: "Oh Jin-woo", rank: "Senior Colonel" },
  ...led("Peng Dehuai", "Commander", {
    cn38: "Liang Xingchu",
    cn39: "Wu Xinquan",
    cn40: "Wen Yucheng",
    cn42: "Wu Ruilin",
    cn50: "Zeng Zesheng",
    cn66: "Xiao Xinhuai",
  }),
  ...led("Song Shilun, 9th Army Group", "Commander", {
    cn20: "Zhang Yixiang",
    cn26: "Zhang Renchu",
    cn27: "Peng Deqing",
  }),
  ...all("Colonel", { rok1: "Paik Sun-yup", rok6: "Kim Jong-oh", rok8: "Lee Song-ga" }),
  ...all("Brigadier General", { rok2: "Lee Hyung-geun", rok7: "Yu Jae-hung" }),
  rok5: { name: "Lee Eung-joon", rank: "Major General" },
  ...all("Major General", {
    us24: "William Dean",
    us25: "William Kean",
    cav1: "Hobart Gay",
    us2: "Laurence Keiser",
    us3: "Robert Soule",
  }),
  ...led("Edward Almond, X Corps", "Major General", { mar1: "Oliver Smith", us7: "David Barr" }),
  mar1b: { name: "Edward Craig", rank: "Brigadier General" },
  abn187: { name: "Frank Bowen", rank: "Colonel" },
  tur1: { name: "Tahsin Yazıcı", rank: "Brigadier General" },
  ...all("Brigadier", { uk27: "Basil Coad", uk29: "Thomas Brodie" }),
};
AFTER.korea = {
  // The Chinese crossed the Yalu on the evening of 19 October.
  axis: [next("1950-10-19", "Peng Dehuai", "Commander")],
  // The United Nations Command came on 7 July. Walton Walker led its army in the field.
  commonwealth: [
    {
      from: "1950-07-07",
      who: { name: "Douglas MacArthur", rank: "General of the Army", field: "Walton Walker" },
    },
  ],
  // William Dean was missing after Taejon and a prisoner from August on.
  us24: [next("1950-07-22", "John Church", MAJOR)],
  rok1: [next("1950-08-01", "Paik Sun-yup", "Brigadier General")],
  // We have the names for August, but not the days.
  rok3: [next("1950-08-01", "Lee Jun-sik", "Brigadier General")],
  rokcap: [
    next("1950-08-01", "Kim Suk-won", "Brigadier General"),
    next("1950-09-01", "Song Yo-chan", "Brigadier General"),
  ],
};
/** Who would have led in July 1931: those in post then, after Wikipedia. The two at the top planned for this war or against
 * it. That Sutherland Brown leads a raid of his own is our choice, and would have been his. */
LATER.red = {
  axis: { name: "Douglas MacArthur", rank: "General" },
  commonwealth: { name: "Andrew McNaughton", rank: "Major General" },
  ...all("Major General", {
    us26: "Erland Fish",
    us27: "William Haskell",
    us28: "William Price",
    us29: "Anton Stephan",
    us30: "Ephraim Peyton",
    us33: "Roy Keehn",
    us37: "Benson Hough",
    us43: "Morris Payne",
    uk1: "Wentworth Harman",
    uk2: "Henry Jackson",
    uk3: "Harry Knox",
    uk4: "Charles Bonham-Carter",
  }),
  mech: { name: "Daniel Van Voorhis", rank: "Colonel" },
  rcd: { name: "James Sutherland Brown", rank: "Brigadier" },
};
/** Vietnam, 1972, after Wikipedia. We found no dated ranks for the division commanders of the North, so they are only "Commander". */
LATER.vietnam = {
  axis: { name: "Van Tien Dung", rank: "Colonel General" },
  commonwealth: { name: "Cao Van Vien", rank: "General", under: "Nguyen Van Thieu" },
  ...all("Commander", { pavn320b: "Nguyen Sung Lam", pavn325: "Le Kich" }),
  ...led("Hoang Minh Thao, B-3 Front", "Commander", { pavn320: "Kim Tuan", pavn2: "Nguyen Chon" }),
  ...led("Chu Huy Man, Military Region 5", "Commander", { pavn3: "Huynh Huu Anh" }),
  ...led("Tran Van Tra, B-2 Front", "Commander", {
    vc5: "Bui Thanh Van",
    vc7: "Dam Van Nguy",
    vc9: "Nguyen Thoi Bung",
  }),
  ...led("Hoang Xuan Lam, I Corps", "Colonel", {
    mar147: "Nguyen Nang Bao",
    mar258: "Ngo Van Dinh",
    arm1: "Nguyen Trong Luat",
  }),
  ...led("Hoang Xuan Lam, I Corps", "Brigadier General", { arvn2: "Phan Hoa Hiep" }),
  arvn1: { name: "Pham Van Phu", rank: "Major General", under: "Hoang Xuan Lam, I Corps" },
  arvn56: { name: "Pham Van Dinh", rank: "Lieutenant Colonel", under: "Vu Van Giai, 3rd Division" },
  ...led("Ngo Dzu, II Corps", "Colonel", { arvn22f: "Le Duc Dat", arvn23: "Ly Tong Ba" }),
  ...led("Nguyen Van Minh, III Corps", "Brigadier General", { arvn5: "Le Van Hung", arvn25: "Le Van Tu" }),
  ...led("Nguyen Van Minh, III Corps", "Colonel", { arvn18: "Le Minh Dao", abn1: "Le Quang Luong" }),
  arvn9r: { name: "Nguyen Cong Vinh", rank: "Colonel", under: "Le Van Hung, 5th Division" },
  arvn21: { name: "Nguyen Vinh Nghi", rank: MAJOR },
  arvn7: { name: "Nguyen Khoa Nam", rank: "Brigadier General" },
  abn1h: { name: "Le Quang Luong", rank: "Colonel", under: "Ngo Quang Truong, I Corps" },
  ...led("Creighton Abrams", "Brigadier General", { us196: "Joseph McDonough", cav3us: "James Hamlet" }),
};
{
  // Thieu sent for the commander of the delta after the fall of Quang Tri.
  const hue = (name: string, rank: string) => [next("1972-05-03", name, rank, "Ngo Quang Truong, I Corps")];
  const highlands = "Nguyen Van Toan, II Corps";
  AFTER.vietnam = {
    arvn1: hue("Pham Van Phu", MAJOR),
    arvn2: hue("Phan Hoa Hiep", "Brigadier General"),
    mar147: hue("Nguyen Nang Bao", "Colonel"),
    mar258: hue("Ngo Van Dinh", "Colonel"),
    arm1: hue("Nguyen Trong Luat", "Colonel"),
    arvn23: [next("1972-05-10", "Ly Tong Ba", "Colonel", highlands)],
  };
}
/**
 * Finland, 1939. Soviet generals still had the ranks of 1935. After Wikipedia's articles on each division in Finnish and
 * Russian. A unit is left out when we did not find who led it.
 */
LATER.winter = {
  axis: { name: "Kirill Meretskov", rank: "Komandarm 2nd rank" },
  commonwealth: { name: "Carl Gustaf Mannerheim", rank: "Field Marshal" },
  sd70: { name: "Fyodor Prokhorov", rank: "Colonel" },
  sd123: { name: "Viktor Stenshinsky", rank: "Colonel" },
  tk20: { name: "Semyon Borzilov", rank: "Kombrig" },
  sd100: { name: "Arkady Yermakov", rank: "Kombrig" },
  sd86: { name: "Yuri Novoselsky", rank: "Kombrig" },
  sd168: { name: "Andrei Bondarev", rank: "Colonel" },
  sd18: { name: "Grigory Kondrashov", rank: "Kombrig" },
  tk34: { name: "Stepan Kondratyev", rank: "Kombrig" },
  sd139: { name: "Nikolai Belyaev", rank: "Kombrig" },
  sd155: { name: "Pyotr Aleksandrov", rank: "Kombrig" },
  sd163: { name: "Andrei Zelentsov", rank: "Kombrig" },
  sd44: { name: "Aleksei Vinogradov", rank: "Kombrig" },
  sd54: { name: "Nikolai Gusevsky", rank: "Kombrig" },
  skb: { name: "V. D. Dolin", rank: "Colonel" },
  fd4: { name: "Bjarne Nordenswan", rank: "Colonel" },
  fd5: { name: "Selim Isakson", rank: "Colonel" },
  fd11: { name: "Eino Koskimies", rank: "Colonel" },
  fd8: { name: "Claes Winell", rank: "Colonel" },
  fd10: { name: "Viljo Kauppila", rank: "Colonel" },
  fd1: { name: "Taavetti Laatikainen", rank: "Major General" },
  fd6: { name: "Paavo Paalu", rank: "Colonel" },
  fd21: { name: "Niilo Hersalo", rank: "Colonel" },
  fd23: { name: "Woldemar Oinonen", rank: "Colonel" },
  cavb: { name: "Georg Palmroth", rank: "Major General" },
  cst: { name: "Karl Lennart Oesch", rank: "Lieutenant General" },
  fd13: { name: "Hannu Hannuksela", rank: "Colonel" },
  fd12: { name: "Lauri Tiainen", rank: "Colonel" },
  jr16: { name: "Aaro Pajari", rank: "Lieutenant Colonel" },
  ekh: { name: "Per Ekholm", rank: "Colonel" },
  jr65: { name: "Karl Mandelin", rank: "Lieutenant Colonel" },
  jr27: { name: "Hjalmar Siilasvuo", rank: "Colonel" },
  vuok: { name: "Aksel Vuokko", rank: "Lieutenant Colonel" },
};
AFTER.winter = {
  axis: [next("1940-01-07", "Semyon Timoshenko", "Komandarm 1st rank")],
  sd70: [next("1939-12-25", "Mikhail Kirponos", "Komdiv")],
  // For Alyabushev we know only the month, December.
  sd123: [
    next("1940-01-01", "Filipp Alyabushev", "Colonel"),
    next("1940-02-25", "Sergei Ogurtsov", "Colonel"),
  ],
  sd139: [next("1939-12-15", "Pavel Ponedelin", "Kombrig")],
  fd4: [next("1939-12-06", "Auno Kaila", "Colonel")],
  fd10: [next("1939-12-21", "Aarne Blick", "Colonel"), next("1940-01-09", "Einar Vihma", "Colonel")],
  fd12: [next("1940-02-02", "Antero Svensson", "Colonel")],
};
/** Small fights use the people of spring 1941, but for these. */
const SMALL: Record<string, Record<string, Person | undefined>> = {
  passes: {
    panzer15: { name: "Walter Neumann-Silkow", rank: "Major General" },
    light5: { name: "Johann von Ravenstein", rank: "Major General" },
    halfaya: { name: "Wilhelm Bach", rank: "Captain" },
    trento: undefined,
  },
  derna: {
    ponath: { name: "Gustav Ponath", rank: "Lieutenant Colonel" },
    schwerin: { name: "Gerhard von Schwerin", rank: "Lieutenant Colonel" },
  },
};
/** The photographs of everybody, by name: who has one in one campaign has it in all. */
export const KNOWN: Record<string, Photo> = {
  ...PHOTOS,
  ...Object.fromEntries(Object.values(PEOPLE).flatMap((p) => (p.photo ? [[p.name, p.photo]] : []))),
};

/** Who a key stands for in one scenario, by the scenario's key. With a date, whoever had taken over by then. */
export function personIn(scenario: string, key: string, date = ""): Person | undefined {
  const small = SMALL[scenario];
  // The whole war has its own way to join the changes to the campaigns, but for the two who lead the sides.
  const joined = scenario === "full" && !FULL[key];
  const later = joined ? undefined : AFTER[scenario]?.[key]?.findLast((a) => a.from <= date)?.who;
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
