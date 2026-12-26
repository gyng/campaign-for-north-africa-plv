import { type Tongue, hundreds } from "./names.ts";

const PARTS: Record<string, string> = { Armour: "戰車", Infantry: "步兵", Guns: "砲兵", Recon: "搜索" };
// Written as in the years of the war: 步 and 聯 for today's 歩 and 連.
const JAPANESE: Tongue = {
  lang: "ja",
  write: hundreds,
  group: (part, name) => `${name}（${PARTS[part] ?? part}）`,
  books: {
    japanese: {
      whole: {
        "Hada Detachment": "波田支隊",
        "Suzuki Detachment": "鈴木支隊",
        "1st Formosa Infantry": "臺灣步兵第一聯隊",
        "2nd Formosa Infantry": "臺灣步兵第二聯隊",
        "Guards Field Artillery Regiment": "近衞野砲兵聯隊",
        // Our English name leaves out that it was heavy artillery.
        "1st Field Artillery Regiment": "野戰重砲兵第一聯隊",
        "2nd Battalion, 145th Infantry": "步兵第百四十五聯隊第二大隊",
        "1st Battalion, 145th Infantry": "步兵第百四十五聯隊第一大隊",
        "3rd Battalion, 145th Infantry": "步兵第百四十五聯隊第三大隊",
        "3rd Battalion, 17th Mixed Regiment": "獨立混成第十七聯隊第三大隊",
        "Suribachi Coast Guns": "摺鉢山海岸砲隊",
        "Brigade Artillery Group": "混成旅團砲兵團",
        "Brigade Headquarters and Engineers": "混成旅團司令部及び工兵隊",
        "Machine Gun Battalions": "獨立機關銃大隊",
        "Division Headquarters": "師團司令部",
        "Naval Guard Force": "硫黃島海軍警備隊",
        "Naval Anti-Aircraft Batteries": "海軍高角砲隊",
        "Naval Air Ground Troops": "航空戰隊地上部隊",
        "204th Naval Construction Battalion": "海軍第二百四設營隊",
        "Dummy tanks": "僞戰車",
      },
      kinds: {
        Division: "第#師團",
        "Infantry Regiment": "步兵第#聯隊",
        "Reconnaissance Regiment": "搜索第#聯隊",
        "Tank Regiment": "戰車第#聯隊",
        "Tank Battalion": "戰車第#大隊",
        "Field Artillery Regiment": "野砲兵第#聯隊",
        "Heavy Field Artillery Regiment": "野戰重砲兵第#聯隊",
        "Independent Engineers": "獨立工兵第#聯隊",
        "Heavy Artillery Regiment": "野戰重砲兵第#聯隊",
        "Mountain Artillery Regiment": "山砲兵第#聯隊",
        "Field Heavy Artillery Brigade": "野戰重砲兵第#旅團",
        "Artillery Command": "第#砲兵司令部",
        "Guards Regiment": "近衞步兵第#聯隊",
        "Independent Mixed Brigade": "獨立混成第#旅團",
        "Independent Tank Brigade": "獨立戰車第#旅團",
        "Infantry Battalion": "獨立步兵第#大隊",
        "Mortar Battalion": "迫擊砲第#大隊",
        "Medium Mortar Battalion": "中迫擊砲第#大隊",
      },
    },
  },
};
export default JAPANESE;
