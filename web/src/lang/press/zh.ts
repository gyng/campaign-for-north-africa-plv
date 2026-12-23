import { CHINA } from "./china.ts";
import { type Press, from, numeral, units } from "./press.ts";

const PRESS: Press = {
  heads: {
    town: {
      good: [(p) => `我軍克復${p}`, (p) => `${p}已入我手`, (p) => `我軍進駐${p}`],
      bad: [(p) => `我軍撤離${p}`, (p) => `${p}失守`, (p) => `敵陷${p}`],
      plain: [(p) => `${p}易手`],
    },
    surrendered: {
      good: [(p) => `${p}附近敵軍繳械`],
      bad: [(_, w) => `${w}音訊中斷`],
      plain: [(p) => `${p}附近有部隊繳械`],
    },
    destroyed: {
      good: [(p) => `${p}附近殲敵一部`],
      bad: [(_, w) => `${w}傷亡慘重`],
      plain: [(p) => `${p}附近一部被殲`],
    },
    raid: { good: [(p) => `我軍夜襲${p}`], bad: [(p) => `${p}附近起火`] },
    dumpTaken: { good: [(p) => `${p}附近奪獲敵軍倉庫`], bad: [(p) => `${p}附近倉庫失陷`] },
    fleet: { good: [(p) => `我艦砲擊${p}`], bad: [(p) => `敵艦砲擊${p}`] },
    freed: { good: [(p) => `${p}附近我被俘官兵脫險`], bad: [(p) => `${p}附近俘虜逃脫`] },
    arrived: { good: [(_, w) => `${w}開抵前線`], plain: [(_, w) => `${w}開到`] },
    mines: { good: [(p) => `${p}附近敵軍觸雷`], bad: [(p) => `${p}附近遇雷區`] },
    portHit: { good: [(p) => `我機轟炸${p}`], bad: [(p) => `敵機轟炸${p}`] },
    retreat: { good: [(p) => `${p}附近敵軍後退`], bad: [(p) => `${p}附近我軍轉移陣地`] },
    rearmed: { good: [(_, w) => `${w}換裝新戰車`], plain: [(_, w) => `${w}換裝新戰車`] },
    fight: { plain: [(p) => `${p}附近激戰`, (p) => `${p}之戰`] },
  },
  tells: {
    town: {
      good: [(p) => `我軍已佔領${p}。`],
      bad: [(p) => `我軍已撤離${p}。`],
      plain: [(p) => `${p}已易手。`],
    },
    surrendered: { plain: [(p, w) => `${w}在${p}附近停止抵抗。`] },
    destroyed: { plain: [(p, w) => `${w}在${p}附近全部覆沒。`] },
    raid: {
      good: [(p) => `我軍昨夜在${p}附近突襲敵後。`],
      bad: [(p) => `敵軍昨夜在${p}附近偷襲我後方。`],
    },
    dumpTaken: {
      good: [(p) => `${p}附近敵軍倉庫一座，已為我軍奪獲。`],
      bad: [(p) => `${p}附近我軍倉庫一座，落入敵手。`],
    },
    fleet: {
      good: [(p) => `我軍艦艇砲擊${p}附近江岸。`],
      bad: [(p) => `敵軍艦艇砲擊${p}附近江岸。`],
    },
    freed: {
      good: [(p) => `我被俘官兵在${p}附近脫險，即將歸隊。`],
      bad: [(p) => `俘虜在${p}附近逃脫。`],
    },
    arrived: { plain: [(p, w) => `${w}已開抵${p}附近。`] },
    mines: { plain: [(p, w) => `${w}在${p}附近誤入雷區。`] },
    portHit: { plain: [(p) => `轟炸機飛臨${p}碼頭上空。`] },
    retreat: { plain: [(p, w) => `${w}在${p}附近後撤。`] },
    rearmed: { plain: [(p, w) => `${w}在${p}附近接收新戰車。`] },
  },
  adds: {
    good: ["司令部甚為滿意，並以一行電文嘉許。", "弟兄們想吃熱飯，先收到一通電報。", "記者未獲准再向前行。"],
    bad: ["司令部稱，轉移秩序井然。", "司令部稱之為縮短戰線。", "其餘各節，奉命從略。"],
  },
  town: from(CHINA),
  unit: units(
    {
      "Hada Detachment": "敵波田支隊",
      "Suzuki Detachment": "敵鈴木支隊",
      "26th Division": "第二十六師",
      "200th Division": "第二〇〇師",
      "Matang Garrison": "馬當要塞守軍",
      "An enemy unit": "敵軍一部",
      "Dummy tanks": "假戰車",
    },
    {
      Army: "第#軍",
      "Army Group": "第#集團軍",
      Division: "敵第#師團",
      "Tank Battalion": "敵戰車第#大隊",
      "Field Heavy Artillery Brigade": "敵野戰重砲兵第#旅團",
    },
    numeral,
    (g, name) => `${name}（${g}）`,
  ),
  crew: (names, more) => (more ? `${names.join("、")}及其他${numeral(more)}部` : names.join("及")),
  battle: (a, b, [x, y], long) =>
    `${a}進攻，${b}防守。${["短暫交鋒", "激戰", "連日血戰"][long]}之後，攻方損失約百分之${numeral(x)}，守方約百分之${numeral(y)}。`,
  day: (d) => `${numeral(d.getUTCMonth() + 1)}月${numeral(d.getUTCDate())}日電`,
  sums: {
    taken: "克復城鎮",
    lost: "失守城鎮",
    theirs: "殲敵部隊",
    ours: "我軍損失部隊",
    towns: "易手城鎮",
    units: "雙方損失部隊",
    fights: "戰鬥",
  },
  skies: ["晴。不必走路的人如是說。", "酷熱。", "暴風。", "雨。"],
  map: (p) => `${p}附近戰線圖。斜線為敵軍佔領區。`,
  photo: (p, by, who) =>
    `${p}附近${who ? `之${who}` : ""}。${{ reader: "讀者攝影。", air: "空中攝影。", map: "司令部之地圖。", ground: "本報記者攝。" }[by]}`,
  early: "早版",
  foot: "國外消息均為當時真實新聞。",
};
export default PRESS;
