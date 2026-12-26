import { type Tongue, numeral } from "./names.ts";

const PARTS: Record<string, string> = { Armour: "戰車", Infantry: "步兵", Guns: "砲兵", Recon: "搜索" };
const CHINESE: Tongue = {
  lang: "zh-Hant",
  write: numeral,
  group: (part, name) => `${name}（${PARTS[part] ?? part}）`,
  books: {
    chinese: {
      whole: {
        "26th Division": "第二十六師",
        "200th Division": "第二〇〇師",
        "Matang Garrison": "馬當要塞守軍",
        "Dummy tanks": "假戰車",
      },
      kinds: { Army: "第#軍", "Army Group": "第#集團軍" },
    },
    // The People's Volunteers in Korea.
    volunteer: { whole: { "Dummy tanks": "假戰車" }, kinds: { Army: "第#軍" } },
  },
};
export default CHINESE;
