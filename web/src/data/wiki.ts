// Wikipedia articles for what the game names. `node tools/wiki.mjs` asks Wikipedia whether each one is still there.
// The articles are in `data/<country>/page/links.toml`. What has none of its own has no line there.
import type { Nation } from "./look.ts";
import { KITS } from "./made/kit.ts";
import { TOWN_PAGES, UNIT_PAGES } from "./made/links.ts";

export * from "./made/links.ts";

/** `title` is an English article, or "it:", "de:", "fi:", "ru:" or "es:" and the title of one in that language. */
export const wiki = (title: string) => {
  const [, tongue = "en", name] = /^(?:(it|de|fi|ru|es):)?(.+)$/.exec(title) ?? [];
  return `https://${tongue}.wikipedia.org/wiki/${encodeURIComponent((name ?? title).replaceAll(" ", "_"))}`;
};

/** Two armies may have a division of the same number, so a name can have its theatre before it. */
export const unitPage = (theatre: string, name: string) =>
  UNIT_PAGES[`${theatre}: ${name}`] ?? UNIT_PAGES[name];
/** So may two countries have a town of the same name. */
export const townPage = (theatre: string, name: string) =>
  TOWN_PAGES[`${theatre}: ${name}`] ?? TOWN_PAGES[name];
/** The rest of what a unit has, as its miniatures show it. */
type Tools = Record<"guns" | "at" | "cars", readonly [name: string, page: string]>;
export const KIT: Record<Nation, Tools> = {
  german: {
    guns: ["10.5 cm leFH 18", "10.5 cm leFH 18"],
    at: ["5 cm Pak 38", "5 cm Pak 38"],
    cars: ["Sd.Kfz. 222", "Leichter Panzerspähwagen"],
  },
  italian: {
    guns: ["Field guns", "Cannone da 75/27 modello 06"],
    at: ["47/32 gun", "Cannone da 47/32"],
    cars: ["Armoured cars", "Autoblindo Fiat-Ansaldo"],
  },
  commonwealth: {
    guns: ["25-pounder", "Ordnance QF 25-pounder"],
    at: ["2-pounder", "Ordnance QF 2-pounder"],
    cars: ["Marmon-Herrington", "Marmon-Herrington armoured car"],
  },
  japanese: {
    guns: ["75 mm Type 38", "Type 38 75 mm field gun"],
    at: ["37 mm Type 94", "Type 94 37 mm anti-tank gun"],
    cars: ["Type 94 tankette", "Type 94 tankette"],
  },
  american: {
    guns: ["105 mm M2A1", "M101 howitzer"],
    at: ["57 mm M1", "Ordnance QF 6-pounder"],
    cars: ["M8 Greyhound", "M8 Greyhound"],
  },
  chinese: {
    guns: ["Mountain guns", "Type 41 75 mm mountain gun"],
    at: ["3.7 cm Pak 36", "3.7 cm Pak 36"],
    cars: ["Armoured cars", "Leichter Panzerspähwagen"],
  },
  soviet: {
    guns: ["76 mm F-22", "76 mm divisional gun M1936 (F-22)"],
    at: ["45 mm 53-K", "45 mm anti-tank gun M1937 (53-K)"],
    cars: ["BA-10", "BA-10"],
  },
  northkorean: {
    guns: ["76 mm guns", "76 mm divisional gun M1942 (ZiS-3)"],
    at: ["45 mm 53-K", "45 mm anti-tank gun M1937 (53-K)"],
    cars: ["Jeeps", "GAZ-67"],
  },
  northvietnamese: {
    guns: ["130 mm M-46 and 122 mm guns", "130 mm towed field gun M1954 (M-46)"],
    at: ["Recoilless guns and guided missiles", "9M14 Malyutka"],
    cars: ["K-63 and BTR-50", "Type 63 (armoured personnel carrier)"],
  },
  finnish: {
    guns: ["76 K/02", "76 mm divisional gun M1902"],
    at: ["37 PstK/36", "Bofors 37 mm anti-tank gun"],
    cars: ["Armoured cars", "Landsverk L-180"],
  },
  argentine: {
    guns: ["105 mm Mod 56", "OTO Melara Mod 56"],
    at: ["105 mm recoilless guns", "Czekalski recoilless gun"],
    cars: ["Panhard AML-90", "Panhard AML"],
  },
  grenadian: {
    guns: ["ZU-23 guns and 82 mm mortars", "ZU-23-2"],
    at: ["Rocket launchers", "RPG-7"],
    cars: ["BTR-60PB and BRDM-2", "BTR-60"],
  },
  mujahideen: {
    guns: ["82 mm mortars, 107 mm rockets and heavy machine guns", "Type 63 multiple rocket launcher"],
    at: ["Rocket launchers and recoilless guns", "RPG-7"],
    cars: ["Pickup trucks and pack animals", "Mule"],
  },
  // Nothing.
  emu: {
    guns: ["Beaks", "Emu"],
    at: ["Beaks", "Emu"],
    cars: ["Legs", "Emu"],
  },
  iraqi: {
    guns: ["D-30 and M-46 guns", "122 mm howitzer 2A18 (D-30)"],
    at: ["Recoilless guns and guided missiles", "9M14 Malyutka"],
    cars: ["BMP-1 and MT-LB", "BMP-1"],
  },
} as const;
/** What a nation had in one country, there from the start or from a day on. */
export type Kit = { nation: Nation; from?: string } & Tools;
/** What a nation had in this theatre, on this day of the war. */
export const kitOf = (nation: Nation, { key }: { key: string }, date = ""): Tools =>
  KITS[key]?.findLast((k) => k.nation === nation && (k.from ?? "") <= date) ?? KIT[nation];
