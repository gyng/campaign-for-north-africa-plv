import { CHINA } from "./china.ts";
import { type Press, from, numeral, units } from "./press.ts";

const list = (text: string) =>
  Object.fromEntries(
    text
      .trim()
      .split(/,\s*/)
      .map((t) => [t.slice(0, t.lastIndexOf(" ")), t.slice(t.lastIndexOf(" ") + 1)]),
  );
const KYUSHU =
  list(`Kagoshima 鹿兒島,Kushikino 串木野,Ijuin 伊集院,Sendai 川內,Izaku 伊作,Kaseda 加世田,Makurazaki 枕崎,
Chiran 知覽,Ibusuki 指宿,Akune 阿久根,Izumi 出水,Miyanojo 宮之城,Okuchi 大口,Kajiki 加治木,Kokubu 國分,Yoshimatsu 吉松,
Kobayashi 小林,Miyakonojo 都城,Shibushi 志布志,Kanoya 鹿屋,Koyama 高山,Tarumizu 垂水,Kushima 串間,Aburatsu 油津,
Miyazaki 宮崎,Honjo 本庄,Tsuma 妻,Takanabe 高鍋,Tsuno 都農,Hososhima 細島,Nobeoka 延岡,Hitoyoshi 人吉,Minamata 水俣,
Yatsushiro 八代,Kumamoto 熊本,Takachiho 高千穗,Saiki 佐伯,Oita 大分,Takeda 竹田,Nakatsu 中津,Nagasaki 長崎,Sasebo 佐世保,
Saga 佐賀,Kurume 久留米,Omuta 大牟田,Fukuoka 福岡,Kokura 小倉`);
const MALAYA =
  list(`Singora シンゴラ,Haad Yai ハジャイ,Sadao サダオ,Patani パタニ,Yala ヤラ,Betong ベトン,Jitra ジットラ,
Alor Star アロルスター,Gurun グルン,Sungei Patani スンゲイパタニ,Kroh クロー,Butterworth バタワース,Penang ペナン,Grik グリク,
Taiping タイピン,Kuala Kangsar クアラカンサル,Ipoh イポー,Kampar カンパル,Telok Anson テロクアンソン,Slim River スリムリバー,
Kuala Kubu クアラクブ,Kuala Lumpur クアラルンプール,Port Swettenham ポートスウェッテンハム,Seremban セレンバン,
Port Dickson ポートディクソン,Malacca マラッカ,Gemas ゲマス,Segamat セガマット,Muar ムアル,Yong Peng ヨンペン,
Batu Pahat バトパハ,Kluang クルアン,Ayer Hitam アエルヒタム,Pontian Kechil ポンティアンケチル,Mersing メルシン,
Kota Tinggi コタティンギ,Johore Bahru ジョホールバル,Singapore シンガポール,Kota Bharu コタバル,Kuala Krai クアラクライ,
Kuala Lipis クアラリピス,Raub ラウブ,Jerantut ジェラントゥット,Kuala Trengganu クアラトレンガヌ,Kuantan クアンタン`);
const BURMA =
  list(`Dimapur ディマプール,Kohima コヒマ,Imphal インパール,Kanglatongbi カングラトンビ,Mao Songsang マオソンサン,
Jessami ジェッサミ,Ukhrul ウクルル,Bishenpur ビシェンプール,Palel パレル,Tamu タム,Churachandpur チュラチャンドプール,
Tongzang トンザン,Tiddim ティディム,Fort White フォートホワイト,Kalemyo カレミョウ,Kalewa カレワ,Falam ファラム,Haka ハカ,
Aijal アイジャル,Silchar シルチャール,Lumding ルムディン,Golaghat ゴラガート,Tamanthi タマンティ,Homalin ホマリン,
Thaungdut タウンダット,Sittaung シッタン,Paungbyin パウンビン,Mawlaik モーレイク,Pinlebu ピンレブ,Wuntho ウント,Indaw インドー,
Mawlu モール,Katha カーサ,Bhamo バーモ,Mogaung モガウン,Kamaing カマイン,Myitkyina ミイトキーナ,Ye-U エウ,Shwebo シュウェボ,
Kanbalu カンバル,Monywa モニワ,Gangaw ガンガウ,Sagaing サガイン,Mandalay マンダレー,Maymyo メイミョウ,Lashio ラシオ,
Myingyan ミンギャン,Pakokku パコック,Meiktila メイクテーラ,Thazi タージ,Taunggyi タウンジー,Yenangyaung エナンジョン,
Magwe マグウェ,Pyinmana ピンマナ,Toungoo トングー,Prome プローム,Pegu ペグー,Henzada ヘンザダ,Bassein バセイン,
Rangoon ラングーン,Moulmein モールメン,Akyab アキャブ,Maungdaw モンドウ,Buthidaung ブチドン,Taungup タンガップ`);

const PRESS: Press = {
  heads: {
    town: {
      good: [(p) => `我軍${p}を占領`, (p) => `${p}遂に我が手に`, (p) => `我軍${p}に入る`],
      bad: [(p) => `我軍${p}を撤す`, (p) => `${p}より轉進`, (p) => `敵${p}に入る`],
      plain: [(p) => `${p}の主替る`],
    },
    surrendered: {
      good: [(p) => `${p}附近の敵降る`],
      bad: [(_, w) => `${w}の消息絶ゆ`],
      plain: [(p) => `${p}附近にて降伏`],
    },
    destroyed: {
      good: [(p) => `${p}附近の敵を擊滅`],
      bad: [(_, w) => `${w}の損害大`],
      plain: [(p) => `${p}附近の一部隊壞滅`],
    },
    raid: { good: [(p) => `${p}附近に挺進隊奇襲`], bad: [(p) => `${p}附近に火災`] },
    dumpTaken: { good: [(p) => `${p}附近にて敵の倉庫を鹵獲`], bad: [(p) => `${p}附近の倉庫を失ふ`] },
    fleet: { good: [(p) => `我が艦隊${p}を砲擊`], bad: [(p) => `敵艦${p}を砲擊`] },
    freed: { good: [(p) => `${p}附近の戰友脫出`], bad: [(p) => `${p}附近にて捕虜逃亡`] },
    arrived: { good: [(_, w) => `${w}前線に到着`], plain: [(_, w) => `${w}到着`] },
    mines: { good: [(p) => `${p}附近の敵地雷に阻まる`], bad: [(p) => `${p}附近に地雷原`] },
    portHit: { good: [(p) => `${p}を爆擊`], bad: [(p) => `敵機${p}を爆擊`] },
    retreat: { good: [(p) => `${p}附近の敵後退`], bad: [(p) => `${p}附近の戰線を整理`] },
    rearmed: { good: [(_, w) => `${w}に新戰車`], plain: [(_, w) => `${w}に新戰車`] },
    fight: { plain: [(p) => `${p}附近に激戰`, (p) => `${p}の戰鬪`] },
  },
  tells: {
    town: {
      good: [(p) => `我軍は${p}を占領せり。`],
      bad: [(p) => `我軍は${p}を撤せり。`],
      plain: [(p) => `${p}は主を替へたり。`],
    },
    surrendered: { plain: [(p, w) => `${w}は${p}附近にて抵抗を止めたり。`] },
    destroyed: { plain: [(p, w) => `${w}は${p}附近にて壞滅せり。`] },
    raid: {
      good: [(p) => `我が挺進隊は昨夜${p}附近の敵後方を襲へり。`],
      bad: [(p) => `敵の一隊は昨夜${p}附近の我が後方を襲へり。`],
    },
    dumpTaken: {
      good: [(p) => `${p}附近の敵倉庫一箇所は我が手に入れり。`],
      bad: [(p) => `${p}附近の我が倉庫一箇所は敵手に落ちたり。`],
    },
    fleet: {
      good: [(p) => `我が艦隊は${p}附近の海岸を砲擊中なり。`],
      bad: [(p) => `敵艦隊は${p}附近の海岸を砲擊中なり。`],
    },
    freed: {
      good: [(p) => `捕はれし戰友は${p}附近にて脫出せり。`],
      bad: [(p) => `捕虜の一隊は${p}附近にて逃亡せり。`],
    },
    arrived: { plain: [(p, w) => `${w}は${p}附近に到着せり。`] },
    mines: { plain: [(p, w) => `${w}は${p}附近にて地雷原に入れり。`] },
    portHit: { plain: [(p) => `爆擊機は${p}港の上空に現れたり。`] },
    retreat: { plain: [(p, w) => `${w}は${p}附近にて後退せり。`] },
    rearmed: { plain: [(p, w) => `${w}は${p}附近にて新戰車を受領せり。`] },
  },
  adds: {
    good: [
      "司令部は滿足の意を一行にて表せり。",
      "兵は溫かき飯を望み、電報を受けたり。",
      "記者はこれより前へ進むを許されず。",
    ],
    bad: [
      "司令部曰く、行動は整然たりと。",
      "司令部はこれを戰線の短縮と稱す。",
      "餘は記者に於て省略を求められたり。",
    ],
  },
  town: from({ ...CHINA, ...KYUSHU, ...MALAYA, ...BURMA }),
  unit: units(
    {
      "Hada Detachment": "波田支隊",
      "Suzuki Detachment": "鈴木支隊",
      "Matang Garrison": "敵馬當要塞守備隊",
      "18th Division": "英第十八師團",
      "200th Division": "敵第二〇〇師",
      "26th Division": "敵第二十六師",
      Krohcol: "敵クロー部隊",
      "Lines of Communication Brigade": "敵兵站旅團",
      "Penang Garrison": "敵ペナン守備隊",
      "Kohima Garrison": "敵コヒマ守備隊",
      "Assam Regiment": "敵アッサム聯隊",
      "Subhas Brigade": "印度國民軍スバス旅團",
      "Gandhi Brigade": "印度國民軍ガンヂー旅團",
      "Azad Brigade": "印度國民軍アザード旅團",
      "Americal Division": "米アメリカル師團",
      "149th Regiment RAC": "英機甲第一四九聯隊",
      "3rd Indian Cavalry": "印度騎兵第三聯隊",
      "7th Light Cavalry": "印度輕騎兵第七聯隊",
      "An enemy unit": "敵の一部隊",
      "Dummy tanks": "僞戰車",
    },
    {
      Army: "敵第#軍",
      "Army Group": "敵第#集團軍",
      Division: "第#師團",
      "Infantry Regiment": "步兵第#聯隊",
      "Reconnaissance Regiment": "搜索第#聯隊",
      "Tank Regiment": "戰車第#聯隊",
      "Tank Battalion": "戰車第#大隊",
      "Heavy Artillery Regiment": "野戰重砲兵第#聯隊",
      "Mountain Artillery Regiment": "山砲兵第#聯隊",
      "Field Heavy Artillery Brigade": "野戰重砲兵第#旅團",
      "Artillery Command": "第#砲兵司令部",
      "Guards Regiment": "近衞步兵第#聯隊",
      "Independent Mixed Brigade": "獨立混成第#旅團",
      "Independent Tank Brigade": "獨立戰車第#旅團",
      "Indian Brigade": "印度第#旅團",
      "Indian Parachute Brigade": "印度落下傘第#旅團",
      "Australian Brigade": "濠洲第#旅團",
      "Malaya Brigade": "馬來第#旅團",
      "Infantry Brigade": "英步兵第#旅團",
      Carabiniers: "英龍騎兵第#聯隊",
      "Marine Division": "米海兵第#師團",
      "Cavalry Division": "米騎兵第#師團",
      "Infantry Division": "米步兵第#師團",
      "Airborne Division": "米空挺第#師團",
      "Regimental Combat Team": "米第#聯隊戰鬪團",
    },
    numeral,
    (g, name) => `${name}（${g}隊）`,
  ),
  crew: (names, more) => (more ? `${names.join("、")}外${numeral(more)}隊` : names.join("及び")),
  battle: (a, b, [x, y], long) =>
    `${a}は攻擊し、${b}は防戰せり。${["短き交戰", "激戰", "長時間の激戰"][long]}の後、攻者の損害は約百分の${numeral(x)}、防者は約百分の${numeral(y)}なり。`,
  day: (d) => `${numeral(d.getUTCMonth() + 1)}月${numeral(d.getUTCDate())}日發`,
  sums: {
    taken: "占領せる町",
    lost: "撤せる町",
    theirs: "擊滅せる敵部隊",
    ours: "失へる我が部隊",
    towns: "主の替りし町",
    units: "兩軍の失へる部隊",
    fights: "戰鬪",
  },
  skies: ["晴。步かぬ者の言。", "酷暑。", "暴風。", "雨。"],
  map: (p) => `${p}附近の戰線。斜線は敵の占領地。`,
  photo: (p, by, who) =>
    `${p}附近${who ? `の${who}` : ""}。${{ reader: "讀者撮影。", air: "空中撮影。", map: "司令部の地圖。", ground: "本社特派員撮影。" }[by]}`,
  early: "早版",
  foot: "海外の記事は當時の實際の報道に基く。",
};
export default PRESS;
